# Sécurité et Conformité RGPD — EvalCECRL

L'application **EvalCECRL** a été conçue dès sa première ligne de code selon les principes du **Privacy by Design** (protection de la vie privée dès la conception). Elle offre aux enseignants une solution 100 % conforme au Règlement Général sur la Protection des Données (RGPD) sans aucune contrainte administrative complexe.

---

## 🔒 Le Défi du RGPD à l'École

Dans le cadre scolaire français, manipuler des données d'élèves mineurs (noms, prénoms, évaluations) sur des outils numériques exige le respect de règles strictes :
*   Déclarations administratives (DPO).
*   Hébergement des données de santé/scolaires sur des serveurs agréés en Europe.
*   Sécurisation des accès.

**EvalCECRL contourne ces contraintes en éliminant le besoin de serveurs externes et en anonymisant les données persistantes.**

---

## 🧼 1. Anonymisation et Minimisation des Données

La base de données locale (IndexedDB) stocke les informations de manière persistante sur le disque dur de la machine de l'enseignant, mais elle ne contient **aucune information nominative**.

*   **Identifiants anonymes** : Chaque élève créé se voit attribuer un identifiant unique aléatoire généré via une méthode cryptographique sécurisée :
    ```javascript
    // src/lib/utils.js
    export function generateStudentId() {
      const bytes = crypto.getRandomValues(new Uint8Array(4));
      const hex = Array.from(bytes)
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');
      return `STU-${hex}`; // Exemple: STU-a7f3b2e1
    }
    ```
*   **Contenu de la base** : Les tables contiennent uniquement des relations entre identifiants anonymes (par exemple, `STU-a7f3b2e1` a obtenu le niveau `A2` à la compétence `Écrire` lors de l'évaluation 3 de l'année scolaire `2025-2026`).

---

## 🧠 2. Table de Correspondance en Mémoire Vive (RAM)

Pour que l'enseignant puisse travailler confortablement, il a besoin de voir les vrais noms des élèves à l'écran. EvalCECRL résout ce problème grâce au **chargement temporaire en RAM** :

```
[ Fichier CSV de correspondance ]
          │ (Chargement par l'enseignant)
          ▼
   ┌──────────────┐
   │ PapaParse    │
   └──────┬───────┘
          │ (Parsing en RAM uniquement)
          ▼
   ┌──────────────────────────────────────────────┐
   │ CsvMappingContext (useRef / RAM)             │
   │ Map: STU-a7f3b2e1 ➔ DUPONT Marie             │
   └──────┬───────────────────────────────────────┘
          │ (Affichage dynamique dans l'UI)
          ▼
   ┌──────────────────────────────────────────────┐
   │ Écran Enseignant (Noms réels affichés)       │
   └──────────────────────────────────────────────┘
```

### Règles de fonctionnement de la correspondance :
1.  Le fichier CSV associe un identifiant anonyme à un nom et prénom (ex : `STU-a7f3b2e1,DUPONT,Marie`).
2.  Ce fichier est lu par le navigateur et stocké dans une variable Javascript en mémoire (dans le contexte `CsvMappingContext`).
3.  **Aucune écriture disque** : Les données du CSV ne sont jamais écrites dans IndexedDB, dans le `localStorage` ou dans les cookies.
4.  **Effacement automatique** : Dès que l'enseignant ferme l'onglet du navigateur ou recharge la page, la mémoire vive est libérée et la correspondance est définitivement détruite. L'enseignant devra re-glisser le fichier CSV lors de sa prochaine session de travail.

---

## 🔑 3. Chiffrement Local des Sauvegardes

L'enseignant peut avoir besoin d'exporter ses données pour les sauvegarder ou les transférer sur un autre poste. Bien que la base de données soit anonyme, les évaluations d'un élève restent des données sensibles.

L'application chiffre le fichier d'export au format `.evalcecrl` en utilisant la **Web Crypto API** native du navigateur.

```mermaid
graph LR
    PlainData[Données Anonymes JSON] --> derivation[PBKDF2 SHA-256 <br> 100 000 itérations]
    pwd[Mot de passe maître] --> derivation
    derivation --> Key[Clé AES-256]
    PlainData --> Encrypt[Chiffrement AES-GCM-256]
    Key --> Encrypt
    Encrypt --> Export[Fichier .evalcecrl <br> Base64: Salt + IV + Ciphertext]
```

### Détails techniques (voir `src/lib/crypto.js`) :
*   **Algorithme de chiffrement** : AES-256-GCM (Authenticated Encryption) garantissant la confidentialité et l'intégrité des données.
*   **Dérivation de clé** : PBKDF2 avec 100 000 itérations et un sel (salt) cryptographique aléatoire de 128 bits pour résister aux attaques par force brute.
*   **Vecteur d'initialisation (IV)** : 96 bits générés aléatoirement pour chaque opération de chiffrement.

---

## 🚪 4. Sécurité du Mode Élève

Le mode élève permet à plusieurs élèves de s'évaluer successivement sur la même machine. La sécurité de ce mode repose sur plusieurs barrières :

### Le Mot de passe Maître
*   Pour activer le mode élève (et pour en sortir pour revenir au mode enseignant), un mot de passe maître est exigé.
*   Ce mot de passe n'est pas stocké en clair. Il est hashé via PBKDF2 avec un sel unique de 128 bits et 100 000 itérations de SHA-256, puis stocké dans la table `settings`.

### Les Codes Éphémères d'Accès
*   Pour éviter qu'un élève ne doive entrer son identifiant complexe (ex: `STU-a7f3b2e1`) ou ne voie la liste des autres élèves, l'enseignant génère des **codes à 6 chiffres à la volée** (ex: `482910`).
*   Cette table d'association `[Code à 6 chiffres] ➔ [ID anonyme]` est conservée uniquement en RAM.
*   Dès qu'un élève valide son évaluation ou clique sur "Retour", sa session se ferme, son identifiant est supprimé de l'état actif, et l'écran de verrouillage réapparaît, masquant tout l'historique de l'élève aux yeux du suivant.
