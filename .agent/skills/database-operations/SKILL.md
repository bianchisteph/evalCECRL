---
name: database-operations
description: Directives et bonnes pratiques pour manipuler le schéma, les transactions et les requêtes Dexie.js (IndexedDB) de l'application EvalCECRL.
license: MIT
compatibility: Dexie.js, Dexie-React-Hooks, React 19
metadata:
  author: Antigravity
  version: 1.0
---

# Skill : Database Operations (Dexie.js)

Cette compétence doit être chargée dès que l'agent intervient sur la persistance locale, les requêtes de données, la définition de schémas ou la synchronisation/nettoyage de données.

---

## Instructions

1. **Définition et centralisation** :
   - Toute modification de schéma doit être effectuée uniquement dans le fichier [database.js](file:///c:/Source2/EvalCECRL/src/db/database.js).
   - Incrémenter le numéro de version de la base de données (`db.version(x)`) uniquement si des index ou des tables sont modifiés.

2. **Écritures et Transactions** :
   - Pour toute opération d'écriture groupée (`bulkAdd`, `bulkPut`, etc.) ou modifications en cascade, utiliser systématiquement une transaction en lecture-écriture :
     ```javascript
     await db.transaction('rw', db.table1, db.table2, async () => {
       // Code de transaction
     });
     ```
   - Gérer correctement les cas d'échec de transaction pour éviter de laisser la base de données locale dans un état incohérent.

3. **Consommation React (Hooks)** :
   - Utiliser `useLiveQuery` de `dexie-react-hooks` pour observer en temps réel les changements de base de données dans les composants React.
   - S'assurer que le hook est nettoyé ou réagit correctement aux changements d'identifiants (par ex. changement d'élève actif ou de classe active).

---

## Contraintes

- **Pas d'IndexedDB brut** : Ne jamais utiliser directement l'API de bas niveau `window.indexedDB`. Passer uniquement par l'instance globale de `db` exportée depuis [database.js](file:///c:/Source2/EvalCECRL/src/db/database.js).
- **Intégrité Référentielle Manuelle** : IndexedDB ne gérant pas les clés étrangères avec suppression en cascade de manière native, coder explicitement ces nettoyages lors de la suppression d'entités parentes (par exemple, supprimer toutes les évaluations et inscriptions d'un élève quand cet élève est supprimé).
- **Anonymat Strict** : L'ID d'un élève est sa seule clé d'identification. Ne jamais stocker de données d'identification nominatives en clair dans la table `students`.

---

## Exemples d'Usage

- **Ajout d'une méthode CRUD** :
  ```javascript
  export async function updateStudentNotes(studentId, notes) {
    return db.students.update(studentId, { notes });
  }
  ```
- **Transaction complexes (par exemple import avec fusion)** :
  ```javascript
  await db.transaction('rw', db.students, db.enrollments, async () => {
    // opérations d'écriture imbriquées
  });
  ```
