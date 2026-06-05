# Guide de l'Utilisateur — EvalCECRL

Ce guide vous accompagne pas à pas dans la prise en main de l'application **EvalCECRL** pour suivre l'acquisition des compétences en anglais de vos classes de Lycée Professionnel.

---

## 🚀 1. Configuration Initiale

Lors de la première utilisation de l'application, vous serez invité à configurer les éléments de sécurité de base pour protéger l'accès au **Mode Élève** et chiffrer vos sauvegardes.

1.  **Définissez un mot de passe maître** : Choisissez un mot de passe robuste. Ce mot de passe est stocké localement de manière sécurisée dans votre navigateur. Il vous sera demandé pour :
    *   Activer le **Mode Élève** (auto-évaluation).
    *   Désactiver le Mode Élève et revenir à l'interface enseignant.
    *   Générer un fichier de sauvegarde exportable et chiffré.
2.  **Configurez une question de secours** : Choisissez une question secrète (ex: *Le nom de mon premier animal de compagnie*) et saisissez sa réponse. **Attention : la réponse est sensible à la casse.** Cette question est l'unique moyen de réinitialiser votre mot de passe maître si vous l'oubliez.

---

## 📁 2. Gestion des Classes et des Élèves

### Création d'une Classe
1.  Rendez-vous dans l'onglet **Classes** depuis le menu latéral.
2.  Cliquez sur **Créer une classe**.
3.  Saisissez le **nom de la classe** (ex: *2PRO1*, *1LOG*) et vérifiez **l'année scolaire** en cours (ex: *2025-2026*).
4.  Validez. La classe apparaît dans votre tableau de bord.

### Inscription des Élèves
1.  Cliquez sur le nom d'une classe pour l'ouvrir.
2.  Dans la section **Ajouter des élèves**, vous avez deux choix :
    *   **Ajouter individuellement** : Saisissez un commentaire optionnel et validez. L'application génère un profil avec un ID anonyme (ex: `STU-c4d5e6f7`).
    *   **Créer en lot** : Saisissez le nombre d'élèves à inscrire d'un coup (ex: *24*). L'application génère automatiquement 24 IDs anonymes.

---

## 👥 3. Masquage des Noms : La table de correspondance CSV

Pour respecter le RGPD, EvalCECRL ne stocke jamais les noms réels de vos élèves en base de données. Pour voir leurs vrais noms à l'écran, vous devez lier temporairement les IDs anonymes à leurs identités à l'aide d'un fichier CSV.

```
Fichier CSV (id, nom, prenom)  ➔  Glissé-déposé dans l'application  ➔  Noms affichés en RAM
```

### Étape 1 : Générer le template CSV
1.  Rendez-vous dans l'onglet **Données**.
2.  Dans la section *Correspondance des Élèves*, cliquez sur **Télécharger le modèle de correspondance (CSV)**.
3.  L'application télécharge un fichier nommé `correspondance-eleves.csv` contenant déjà la liste de tous vos IDs anonymes (ex: `STU-a7f3b2e1`).

### Étape 2 : Remplir le fichier sur votre ordinateur
1.  Ouvrez le fichier CSV téléchargé dans un tableur (Excel, LibreOffice Calc, ou Numbers).
2.  Remplissez uniquement les colonnes `nom` et `prenom` pour chaque ID. **Ne modifiez jamais la colonne `id` !**
3.  Enregistrez le fichier au format **CSV (séparateur virgule, encodage UTF-8)**.

### Étape 3 : Charger la correspondance (à chaque début de session)
1.  Dans l'onglet **Données** ou via le bouton **Charger le CSV** dans l'en-tête, importez votre fichier CSV complété.
2.  **Succès** : Les noms de vos élèves remplacent instantanément les IDs anonymes dans toute l'application.
3.  > [!IMPORTANT]
    > **Sécurité** : Cette table de correspondance est conservée uniquement en **mémoire vive (RAM)**. Si vous fermez l'onglet, actualisez la page (F5) ou fermez le navigateur, les noms en clair sont effacés de la mémoire. Vous devrez simplement re-glisser votre fichier CSV lors de votre prochaine utilisation.

---

## 📝 4. Évaluation des Compétences

L'application suit 5 activités langagières sur 10 sous-niveaux CECRL (de A1 à B2). Les évaluations sont planifiées sur un cursus de 3 ans :
*   **Seconde** : Auto-évaluation (Septembre), Évaluation 1 (Janvier), Évaluation 2 (Juin).
*   **Première** : Évaluation 3 (Janvier), Évaluation 4 (Juin).
*   **Terminale** : Évaluation 5 (Janvier), Évaluation 6 (Juin).

### Saisie en Grille de Masse (Recommandé)
1.  Allez sur l'onglet **Évaluation**.
2.  Sélectionnez la **Classe** et la **Période d'évaluation** désirée.
3.  Dans le tableau de saisie rapide, vous pouvez :
    *   Sélectionner rapidement le niveau CECRL pour chaque élève et chaque compétence.
    *   Laisser des cases vides si une compétence n'a pas été évaluée.
4.  Les modifications sont enregistrées automatiquement à chaque clic (sauvegarde automatique en tâche de fond dans IndexedDB).

### Fiche Élève Individuelle
En cliquant sur le nom d'un élève, vous accédez à sa fiche complète :
*   **Graphique Radar** : Visualisation des compétences acquises par rapport aux niveaux cibles.
*   **Moyenne générale** : Calculée à partir des valeurs numériques associées aux niveaux CECRL.
*   **Historique et Courbe de progression** : Évolution de sa moyenne au fil des ans.
*   **Notes d'observations** : Espace texte libre (ex: *Absence répétée, gros progrès à l'oral...*).

---

## 🚪 5. Le Mode Auto-Évaluation (Élève)

Vous pouvez laisser les élèves saisir eux-mêmes leur auto-évaluation (souvent en début d'année de Seconde) sur votre tablette ou ordinateur de classe en toute sécurité.

### Étape 1 : Activer le mode élève
1.  Rendez-vous sur l'onglet **Mode Élève**.
2.  Saisissez votre **mot de passe maître** enseignant.
3.  L'application affiche la liste des élèves de la classe sélectionnée.

### Étape 2 : Générer les codes temporaires
1.  Cliquez sur **Générer les codes éphémères**.
2.  L'application génère un code unique à 6 chiffres pour chaque élève.
3.  Cliquez sur **Lancer la session d'auto-évaluation**.
4.  **Verrouillage** : L'écran devient verrouillé et demande un code d'accès à 6 chiffres.

### Étape 3 : Passage des élèves
1.  Distribuez à chaque élève son code à 6 chiffres.
2.  L'élève saisit son code. Il accède uniquement à sa fiche personnelle et peut cocher son niveau estimé sur les 5 compétences.
3.  L'élève clique sur **Enregistrer mon auto-évaluation**.
4.  **Verrouillage automatique** : La session élève se ferme immédiatement. L'appareil affiche de nouveau la demande de code à 6 chiffres pour l'élève suivant. Les élèves ne peuvent en aucun cas naviguer dans le reste de l'application ou voir les notes de leurs camarades.

### Étape 4 : Quitter le mode élève
1.  Sur l'écran d'accueil du mode élève, cliquez sur le bouton de sortie en haut à droite.
2.  Saisissez votre **mot de passe maître** enseignant.
3.  Vous retrouvez l'interface d'administration complète.

---

## 💾 6. Sauvegarde et Restauration

L'ensemble de vos données étant stocké localement dans votre navigateur, **il est impératif de faire des sauvegardes régulières** (par exemple en fin de trimestre) pour parer à un nettoyage automatique des données par le navigateur ou à une panne d'ordinateur.

### Exporter une sauvegarde chiffrée
1.  Allez dans l'onglet **Données**.
2.  Dans la section *Exportation chiffrée*, cliquez sur **Exporter toutes les données (.evalcecrl)**.
3.  Saisissez votre **mot de passe maître**.
4.  Le navigateur télécharge un fichier chiffré contenant toutes vos classes, élèves et notes d'évaluation. Rangez ce fichier en lieu sûr (clé USB, espace de stockage académique, etc.).

### Importer une sauvegarde
1.  Dans l'onglet **Données**, section *Importation*, sélectionnez votre fichier de sauvegarde `.evalcecrl`.
2.  Saisissez le **mot de passe maître** qui a servi à créer cette sauvegarde.
3.  Choisissez le mode d'importation :
    *   **Fusionner** (Recommandé) : Conserve vos données actuelles et y ajoute les données du fichier importé (en gardant la version la plus récente en cas de doublon).
    *   **Remplacer** : Efface complètement la base de données actuelle pour la remplacer par le contenu du fichier de sauvegarde.
