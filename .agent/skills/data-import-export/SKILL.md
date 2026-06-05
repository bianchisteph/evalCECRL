---
name: data-import-export
description: Standards et méthodes pour l'importation de fichiers CSV (via PapaParse) et l'export/import de sauvegardes JSON dans EvalCECRL.
license: MIT
compatibility: PapaParse, React Context (CsvMappingContext), Dexie.js
metadata:
  author: Antigravity
  version: 1.0
---

# Skill : Data Import / Export Procedures

Cette compétence doit être chargée dès qu'il est nécessaire de lire, parser, valider, transformer ou exporter des données élèves et évaluations sous forme de fichiers (CSV, JSON).

---

## Instructions

1. **Parsing CSV (PapaParse)** :
   - Toujours parser de manière asynchrone pour éviter de geler l'interface utilisateur.
   - Activer la détection automatique du délimiteur (`skipEmptyLines: true` ou `header: true` selon le cas).
   - Exploiter le contexte de correspondance globale [CsvMappingContext.jsx](file:///c:/Source2/EvalCECRL/src/contexts/CsvMappingContext.jsx) si l'importation implique des correspondances de colonnes dynamiques définies par l'utilisateur.

2. **Validation des En-têtes et Données** :
   - Vérifier la présence des colonnes obligatoires (ex: identifiant élève, notes ou compétences) avant de lancer l'écriture en base.
   - Nettoyer et valider le format des données lues (par exemple, forcer la conversion des compétences CECRL en nombres entiers compris entre 0 et 6).

3. **Stratégies d'Import (Merge vs Replace)** :
   - Offrir systématiquement le choix à l'utilisateur :
     - **Replace (Remplacement)** : Efface la base locale et réinjecte tout. Demander une confirmation explicite à l'utilisateur.
     - **Merge (Fusion)** : Ajoute les nouvelles lignes et met à jour uniquement les lignes existantes si la date de mise à jour (`updatedAt`) est plus récente.

---

## Contraintes

- **Sécurité et RGPD** : Si les fichiers importés contiennent des données nominatives (Noms, Prénoms), s'assurer de générer un ID anonymisé stable `STU-xxxxxxxx` à la volée, et de NE PAS écrire les noms ou prénoms en base.
- **Taille de Fichier** : Prévoir des seuils d'avertissement si le fichier CSV dépasse un nombre élevé d'enregistrements (ex: > 1000 élèves) pour avertir l'utilisateur d'un temps de traitement plus long.

---

## Exemples d'Usage

- **Parsing de base avec PapaParse** :
  ```javascript
  import Papa from 'papaparse';

  export function parseCsvFile(file, onComplete, onError) {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => onComplete(results.data),
      error: (error) => onError(error)
    });
  }
  ```
- **Génération d'ID Anonyme stable** :
  - Générer un hash non réversible ou une clé aléatoire cryptographique pour identifier l'élève de manière unique (voir l'implémentation dans le gestionnaire d'import).
