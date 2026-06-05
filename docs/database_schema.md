# Schéma de la Base de Données — EvalCECRL

L'application stocke ses données localement dans le navigateur de l'enseignant via l'API standard **IndexedDB**, gérée par la bibliothèque **Dexie.js**.

---

## 📊 Modèle Entité-Association (ERD)

Voici le schéma des relations entre les différentes tables de la base de données `EvalCECRL` :

```mermaid
erDiagram
    students ||--o{ enrollments : "est inscrit dans"
    classes ||--o{ enrollments : "contient"
    students ||--o{ evaluations : "obtient"
    
    students {
        string id PK "STU-xxxxxxxx (ID anonyme généré)"
        string createdAt "Date de création (ISO)"
        string notes "Commentaires de l'enseignant"
    }

    classes {
        int id PK "Auto-incrémenté"
        string name "Nom de la classe (ex: 2PRO1)"
        string schoolYear "Année scolaire (ex: 2025-2026)"
        string createdAt "Date de création (ISO)"
    }

    enrollments {
        int id PK "Auto-incrémenté"
        string studentId FK "ID anonyme de l'élève"
        int classId FK "ID de la classe"
        int sortOrder "Ordre d'affichage de l'élève"
    }

    evaluations {
        int id PK "Auto-incrémenté"
        string studentId FK "ID anonyme de l'élève"
        int evalNumber "Numéro de l'évaluation (0 à 6)"
        string schoolYear "Année scolaire"
        string ecouter "Niveau CECRL ou null"
        string lire "Niveau CECRL ou null"
        string sexprimer "Niveau CECRL ou null"
        string converser "Niveau CECRL ou null"
        string ecrire "Niveau CECRL ou null"
        string updatedAt "Date de mise à jour (ISO)"
    }
    
    settings {
        string key PK "Clé de configuration unique"
        any value "Valeur associée"
    }
```

---

## 🗄️ Tables et Indexations Dexie.js

La base de données est initialisée et versionnée dans [database.js](file:///c:/Source2/EvalCECRL/src/db/database.js) avec la configuration suivante :

```javascript
db.version(1).stores({
  students:    'id, createdAt',
  classes:     '++id, name, schoolYear, [name+schoolYear]',
  enrollments: '++id, studentId, classId, [studentId+classId]',
  evaluations: '++id, studentId, evalNumber, schoolYear, [studentId+evalNumber+schoolYear], [studentId+schoolYear]',
  settings:    'key'
});
```

### Table `students`
*   **Clé primaire** : `id` (fournie explicitement sous la forme `STU-xxxxxxxx`).
*   **Index** : `createdAt` (permet de trier les élèves par date de création si nécessaire).

### Table `classes`
*   **Clé primaire** : `id` (auto-incrémenté `++id`).
*   **Index simples** : `name`, `schoolYear`.
*   **Index composé** : `[name+schoolYear]` (permet d'assurer l'unicité et d'accélérer les recherches d'une classe spécifique pour une année donnée).

### Table `enrollments`
*   **Clé primaire** : `id` (auto-incrémenté).
*   **Index simples** : `studentId`, `classId`.
*   **Index composé** : `[studentId+classId]` (permet de retrouver rapidement si un élève est déjà inscrit dans une classe spécifique et d'éviter les doublons).

### Table `evaluations`
*   **Clé primaire** : `id` (auto-incrémenté).
*   **Index composés** :
    *   `[studentId+evalNumber+schoolYear]` : Garantit qu'un élève n'a qu'une seule fiche d'évaluation pour une période donnée (`evalNumber`) durant une année scolaire. Utilisé pour les mises à jour (méthode `put`).
    *   `[studentId+schoolYear]` : Permet de récupérer en une seule requête toutes les évaluations d'un élève pour une année scolaire spécifique afin de construire sa courbe de progression.

### Table `settings`
*   **Clé primaire** : `key`.
*   Cette table stocke des couples clé/valeur simples de configuration de l'application.
*   **Clés majeures stockées** :
    *   `masterPasswordHash` : Hash du mot de passe enseignant (PBKDF2/SHA-256).
    *   `masterPasswordSalt` : Grain de sel du mot de passe enseignant.
    *   `recoveryQuestion` : Question secrète de secours en texte brut.
    *   `recoveryAnswerHash` : Hash de la réponse secrète de secours.
    *   `recoveryAnswerSalt` : Grain de sel de la réponse secrète.

---

## 🛠️ Opérations CRUD Clés

### Saisie ou mise à jour d'une évaluation
La fonction `putEvaluation` utilise l'index composé `[studentId+evalNumber+schoolYear]` pour identifier s'il existe déjà une évaluation existante afin de la modifier, ou d'en créer une nouvelle dans le cas contraire (comportement d'upsert) :

```javascript
export async function putEvaluation(studentId, evalNumber, schoolYear, skills) {
  const existing = await db.evaluations
    .where('[studentId+evalNumber+schoolYear]')
    .equals([studentId, evalNumber, schoolYear])
    .first();

  const data = {
    studentId,
    evalNumber,
    schoolYear,
    ecouter: skills.ecouter || null,
    lire: skills.lire || null,
    sexprimer: skills.sexprimer || null,
    converser: skills.converser || null,
    ecrire: skills.ecrire || null,
    updatedAt: new Date().toISOString()
  };

  if (existing) {
    return db.evaluations.update(existing.id, data);
  }
  return db.evaluations.add(data);
}
```

### Suppression en cascade
IndexedDB ne gérant pas nativement les suppressions en cascade (Foreign Keys), elles sont gérées manuellement dans les services de suppression :
*   **`deleteStudent(id)`** : Supprime d'abord toutes les évaluations associées à l'élève dans `evaluations` ainsi que ses inscriptions dans `enrollments` avant de supprimer l'élève de la table `students`.
*   **`deleteClass(id)`** : Supprime toutes les inscriptions de la classe dans `enrollments` avant de supprimer la classe de la table `classes`. Les fiches d'évaluations et les fiches élèves restent préservées pour ne pas perdre l'historique de l'élève (ce dernier pourra être réinscrit dans une autre classe).
