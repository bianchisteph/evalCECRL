# Architecture Logicielle — EvalCECRL

Ce document décrit l'organisation technique, l'infrastructure locale et le fonctionnement interne de l'application **EvalCECRL**.

---

## 🏗️ Vue d'Ensemble du Système

EvalCECRL est conçue selon un paradigme **Client-Only (Sans Serveur)**. Toutes les opérations de calcul, de rendu de graphes, de chiffrement et de stockage se déroulent directement dans le navigateur de l'utilisateur.

```mermaid
graph TD
    subgraph Client [Navigateur de l'enseignant]
        UI[Interface React Components & Pages]
        Contexts[React Contexts: Mapping, Mode Étudiant, Toast, Thème]
        Crypto[Module Crypto: Web Crypto API]
        CSV[Module CSV Parser: PapaParse]
        DB[(IndexedDB / Dexie.js)]
        
        UI --> Contexts
        UI --> CSV
        Contexts --> DB
        Contexts --> Crypto
        CSV -- "Correspondance ID/Noms (RAM)" --> Contexts
        Crypto -- "Données Chiffrées (Disque)" --> UI
    end
    
    LocalFS[(Fichier .evalcecrl de Sauvegarde)]
    ImportCSV[(Fichier CSV de correspondance)]
    
    UI -- "Exporter / Importer" --> LocalFS
    UI -- "Charger" --> ImportCSV
```

### Avantages de l'architecture locale
1.  **Indépendance** : Pas besoin de serveur cloud, de base de données hébergée ou d'abonnement.
2.  **Performance** : Les requêtes d'accès aux données (IndexedDB) s'exécutent en moins de 5ms.
3.  **Confidentialité** : Les données personnelles ne quittent jamais le poste de l'utilisateur.
4.  **Disponibilité** : L'application fonctionne sans connexion réseau (PWA).

---

## 📦 Organisation de l'État et des Contextes

L'état global de l'application est partagé via des Contextes React pour découpler l'interface utilisateur de la logique métier :

```mermaid
graph TD
    App[App.jsx] --> ThemeProvider[ThemeContext]
    ThemeProvider --> ToastProvider[ToastContext]
    ToastProvider --> CsvMappingProvider[CsvMappingContext]
    CsvMappingProvider --> StudentModeProvider[StudentModeContext]
    StudentModeProvider --> Layout[Layout.jsx]
```

*   **`ThemeContext`** : Gère la préférence d'affichage (Sombre / Clair) en injectant les classes globales au document.
*   **`ToastContext`** : Permet de déclencher des alertes visuelles (succès, avertissement, erreur) depuis n'importe quel composant.
*   **`CsvMappingContext`** : Conserve la table de correspondance en RAM. C'est le pilier de la conformité RGPD. Les composants consomment `getDisplayName(studentId)` pour afficher les noms de famille en clair de manière transparente sans qu'ils ne soient inscrits en base de données.
*   **`StudentModeContext`** : Gère la session temporaire d'un élève. Il stocke les codes à 6 chiffres associés aux IDs anonymes et offre les fonctions de déverrouillage / verrouillage automatique après l'auto-évaluation.

---

## 🔄 Flux de Données et Processus Métier

### 1. Cycle de vie de la correspondance d'identité
Pour garantir la confidentialité des données, l'identité réelle des élèves (Noms, Prénoms) est découplée de leurs résultats d'évaluation. 

```mermaid
sequenceDiagram
    participant Enseignant
    participant UI as Interface Utilisateur
    participant Context as CsvMappingContext
    participant DB as IndexedDB (Dexie)
    
    Enseignant->>UI: Charge le fichier CSV
    UI->>Context: loadCsv(file)
    Note over Context: PapaParse extrait les colonnes : id, nom, prenom
    Context->>Context: Stocke le mapping en RAM (Ref + State)
    Context-->>UI: Succès (Nombre d'élèves mappés)
    UI->>DB: getAllStudents()
    DB-->>UI: IDs anonymes (ex: STU-a7f3)
    UI->>Context: getDisplayName(STU-a7f3)
    Context-->>UI: Retourne "DUPONT Marie" (RAM)
    UI-->>Enseignant: Affiche les élèves avec leurs vrais noms
    
    Note over Enseignant, Context: Si l'onglet est fermé ou rafraîchi :
    Context->>Context: Nettoyage (Ref = null, State = null)
    Note over Context: Les noms réels s'effacent de la mémoire
```

### 2. Flux du Mode Auto-Évaluation (Élève)
Le mode élève permet à un enseignant de laisser sa tablette ou son ordinateur à un élève pour qu'il s'évalue en toute autonomie.

```mermaid
sequenceDiagram
    participant Enseignant
    participant Élève
    participant UI as Interface Utilisateur
    participant Context as StudentModeContext
    participant DB as IndexedDB
    
    Enseignant->>UI: Active le mode élève (saisie du mot de passe maître)
    UI->>Context: activateStudentMode(pwd)
    Context->>DB: Récupère le Hash/Salt maître
    DB-->>Context: Données de vérification
    Context->>Context: Valide le hash (PBKDF2)
    Context-->>UI: Mode activé
    Enseignant->>UI: Génère les codes d'accès éphémères
    UI->>Context: generateCodes(studentIds)
    Context->>Context: Crée une Map locale [code_6_chiffres => studentId]
    UI-->>Enseignant: Affiche les codes à distribuer aux élèves
    
    Note over Élève, Context: L'élève s'approche de l'appareil
    Élève->>UI: Saisit son code à 6 chiffres
    UI->>Context: selectStudentByCode(code)
    Context-->>UI: Sélectionne studentId (ex: STU-a7f3)
    UI->>DB: Charge l'historique de l'élève (sans les autres élèves)
    DB-->>UI: Historique de l'élève
    UI-->>Élève: Affiche l'écran d'évaluation personnalisé
    Élève->>UI: Valide son auto-évaluation
    UI->>DB: putEvaluation(...)
    UI->>Context: lockAfterEval()
    Context->>Context: Réinitialise currentStudentId à null
    UI-->>Élève: Écran de verrouillage (Code requis pour l'élève suivant)
```

---

## 📶 Mode Hors-Ligne (PWA)

L'application intègre le plugin `vite-plugin-pwa` configuré pour une mise à jour automatique (`registerType: 'autoUpdate'`).

### Fonctionnement du Cache de Production
1.  **Service Worker** : Généré par Workbox à la compilation de production.
2.  **Ressources pré-mises en cache (Pre-caching)** : Tous les assets essentiels (HTML, CSS, JS, icônes, fontes Web) sont téléchargés en tâche de fond au premier chargement.
3.  **Mode déconnecté** : Lors des accès ultérieurs, le Service Worker intercepte les requêtes réseau et sert les fichiers directement depuis le cache du navigateur, permettant un démarrage instantané sans réseau.
