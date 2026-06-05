import Dexie from 'dexie';

/**
 * EvalCECRL — Base de données locale (IndexedDB via Dexie.js)
 * 
 * Tables :
 * - students    : Élèves avec IDs anonymes (STU-xxxxxxxx)
 * - classes     : Classes par année scolaire
 * - enrollments : Association élève ↔ classe (par année)
 * - evaluations : Évaluations CECRL (0-6) par élève
 * - settings    : Paramètres de l'application (mot de passe, récupération)
 */
const db = new Dexie('EvalCECRL');

db.version(1).stores({
  students:    'id, createdAt',
  classes:     '++id, name, schoolYear, [name+schoolYear]',
  enrollments: '++id, studentId, classId, [studentId+classId]',
  evaluations: '++id, studentId, evalNumber, schoolYear, [studentId+evalNumber+schoolYear], [studentId+schoolYear]',
  settings:    'key'
});

// ============================================
// CRUD — Students
// ============================================

/**
 * Crée un nouvel élève anonyme dans la base de données.
 *
 * @param {string} id - L'identifiant unique anonyme (ex: STU-xxxxxxxx).
 * @param {string} [notes=''] - Notes ou observations facultatives sur l'élève.
 * @returns {Promise<string>} Promesse résolvant sur l'ID de l'élève ajouté.
 */
export async function addStudent(id, notes = '') {
  return db.students.add({
    id,
    createdAt: new Date().toISOString(),
    notes
  });
}

/**
 * Récupère les informations d'un élève par son identifiant unique.
 *
 * @param {string} id - L'identifiant unique anonyme de l'élève.
 * @returns {Promise<Object|undefined>} Les données de l'élève ou undefined si non trouvé.
 */
export async function getStudent(id) {
  return db.students.get(id);
}

/**
 * Récupère la liste de tous les élèves enregistrés en base.
 *
 * @returns {Promise<Array<Object>>} Liste des objets élèves.
 */
export async function getAllStudents() {
  return db.students.toArray();
}

/**
 * Met à jour les informations d'un élève existant.
 *
 * @param {string} id - L'identifiant unique anonyme de l'élève.
 * @param {Object} changes - Objet contenant les champs à modifier (ex: { notes: 'Nouveau commentaire' }).
 * @returns {Promise<number>} Nombre de lignes affectées (1 si succès).
 */
export async function updateStudent(id, changes) {
  return db.students.update(id, changes);
}

/**
 * Supprime un élève de la base de données, ainsi que ses évaluations et inscriptions associées (cascade manuelle).
 *
 * @param {string} id - L'identifiant unique anonyme de l'élève à supprimer.
 * @returns {Promise<void>}
 */
export async function deleteStudent(id) {
  await db.evaluations.where('studentId').equals(id).delete();
  await db.enrollments.where('studentId').equals(id).delete();
  return db.students.delete(id);
}

// ============================================
// CRUD — Classes
// ============================================

/**
 * Crée une nouvelle classe pour une année scolaire donnée.
 *
 * @param {string} name - Nom de la classe (ex: "2PRO1").
 * @param {string} schoolYear - Année scolaire (ex: "2025-2026").
 * @returns {Promise<number>} Promesse résolvant sur l'identifiant auto-incrémenté de la classe créée.
 */
export async function addClass(name, schoolYear) {
  return db.classes.add({
    name,
    schoolYear,
    createdAt: new Date().toISOString()
  });
}

/**
 * Récupère les informations d'une classe par son identifiant.
 *
 * @param {number} id - L'identifiant de la classe.
 * @returns {Promise<Object|undefined>} Les données de la classe ou undefined si non trouvée.
 */
export async function getClass(id) {
  return db.classes.get(id);
}

/**
 * Récupère la liste de toutes les classes enregistrées.
 *
 * @returns {Promise<Array<Object>>} Liste des objets classes.
 */
export async function getAllClasses() {
  return db.classes.toArray();
}

/**
 * Récupère la liste des classes associées à une année scolaire spécifique.
 *
 * @param {string} schoolYear - L'année scolaire filtrée (ex: "2025-2026").
 * @returns {Promise<Array<Object>>} Liste des classes de cette année.
 */
export async function getClassesByYear(schoolYear) {
  return db.classes.where('schoolYear').equals(schoolYear).toArray();
}

/**
 * Met à jour les attributs d'une classe.
 *
 * @param {number} id - L'identifiant de la classe.
 * @param {Object} changes - Objet contenant les propriétés à modifier.
 * @returns {Promise<number>} Nombre de lignes affectées.
 */
export async function updateClass(id, changes) {
  return db.classes.update(id, changes);
}

/**
 * Supprime une classe et supprime toutes les inscriptions des élèves à cette classe (cascade manuelle).
 * Les élèves inscrits et leurs évaluations ne sont pas supprimés individuellement.
 *
 * @param {number} id - L'identifiant de la classe à supprimer.
 * @returns {Promise<void>}
 */
export async function deleteClass(id) {
  await db.enrollments.where('classId').equals(id).delete();
  return db.classes.delete(id);
}

// ============================================
// CRUD — Enrollments
// ============================================

/**
 * Inscrit un élève dans une classe. Si l'élève y est déjà inscrit, retourne son identifiant d'inscription existant.
 *
 * @param {string} studentId - L'identifiant anonyme de l'élève.
 * @param {number} classId - L'identifiant de la classe.
 * @param {number} [sortOrder=0] - L'ordre d'affichage de l'élève dans la liste de la classe.
 * @returns {Promise<number>} L'identifiant de la ligne d'inscription.
 */
export async function enrollStudent(studentId, classId, sortOrder = 0) {
  const existing = await db.enrollments
    .where('[studentId+classId]')
    .equals([studentId, classId])
    .first();
  if (existing) return existing.id;
  return db.enrollments.add({ studentId, classId, sortOrder });
}

/**
 * Récupère toutes les inscriptions associées à une classe donnée.
 *
 * @param {number} classId - L'identifiant de la classe.
 * @returns {Promise<Array<Object>>} Liste des inscriptions de la classe.
 */
export async function getEnrollmentsByClass(classId) {
  return db.enrollments.where('classId').equals(classId).toArray();
}

/**
 * Récupère toutes les inscriptions d'un élève donné (historique de ses classes).
 *
 * @param {string} studentId - L'identifiant anonyme de l'élève.
 * @returns {Promise<Array<Object>>} Liste des inscriptions pour cet élève.
 */
export async function getEnrollmentsByStudent(studentId) {
  return db.enrollments.where('studentId').equals(studentId).toArray();
}

/**
 * Supprime une inscription d'élève par son identifiant unique d'association.
 *
 * @param {number} id - L'identifiant de l'inscription à retirer.
 * @returns {Promise<void>}
 */
export async function removeEnrollment(id) {
  return db.enrollments.delete(id);
}

/**
 * Désinscrit un élève d'une classe spécifique.
 *
 * @param {string} studentId - L'identifiant anonyme de l'élève.
 * @param {number} classId - L'identifiant de la classe.
 * @returns {Promise<number>} Nombre de suppressions effectuées.
 */
export async function unenrollStudent(studentId, classId) {
  return db.enrollments
    .where('[studentId+classId]')
    .equals([studentId, classId])
    .delete();
}

// ============================================
// CRUD — Evaluations
// ============================================

/**
 * Crée ou met à jour une évaluation (upsert) pour un élève, une période et une année scolaire données.
 *
 * @param {string} studentId - L'identifiant anonyme de l'élève.
 * @param {number} evalNumber - Le numéro de l'évaluation (0-6).
 * @param {string} schoolYear - L'année scolaire (ex: "2025-2026").
 * @param {Object} skills - Les niveaux de compétences évalués (ex: { ecouter: "A2", lire: "B1-" }).
 * @returns {Promise<number>} L'identifiant de la fiche d'évaluation créée ou mise à jour.
 */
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

/**
 * Récupère l'évaluation d'un élève pour une période et une année scolaire données.
 *
 * @param {string} studentId - L'identifiant anonyme de l'élève.
 * @param {number} evalNumber - Le numéro de l'évaluation (0-6).
 * @param {string} schoolYear - L'année scolaire (ex: "2025-2026").
 * @returns {Promise<Object|undefined>} Fiche d'évaluation correspondante ou undefined.
 */
export async function getEvaluation(studentId, evalNumber, schoolYear) {
  return db.evaluations
    .where('[studentId+evalNumber+schoolYear]')
    .equals([studentId, evalNumber, schoolYear])
    .first();
}

/**
 * Récupère l'historique complet de toutes les évaluations d'un élève, trié par numéro d'évaluation.
 *
 * @param {string} studentId - L'identifiant anonyme de l'élève.
 * @returns {Promise<Array<Object>>} Liste des évaluations de l'élève triée.
 */
export async function getStudentEvaluations(studentId) {
  return db.evaluations
    .where('studentId')
    .equals(studentId)
    .sortBy('evalNumber');
}

/**
 * Récupère toutes les fiches d'évaluations d'une classe pour une période d'évaluation spécifique.
 *
 * @param {number} classId - L'identifiant de la classe.
 * @param {number} evalNumber - Le numéro de la période d'évaluation (0-6).
 * @returns {Promise<Array<Object>>} Liste des fiches d'évaluation associées.
 */
export async function getEvaluationsByClassAndEval(classId, evalNumber) {
  const enrollments = await getEnrollmentsByClass(classId);
  const studentIds = enrollments.map(e => e.studentId);
  
  const classData = await db.classes.get(classId);
  if (!classData) return [];

  const evals = await db.evaluations
    .where('evalNumber')
    .equals(evalNumber)
    .toArray();

  return evals.filter(e => studentIds.includes(e.studentId));
}

/**
 * Supprime une fiche d'évaluation par son identifiant unique.
 *
 * @param {number} id - L'identifiant de l'évaluation à supprimer.
 * @returns {Promise<void>}
 */
export async function deleteEvaluation(id) {
  return db.evaluations.delete(id);
}

// ============================================
// Settings
// ============================================

/**
 * Récupère la valeur d'une clé de paramètre d'application.
 *
 * @param {string} key - La clé de configuration unique.
 * @returns {Promise<any|null>} La valeur stockée, ou null si la clé n'existe pas.
 */
export async function getSetting(key) {
  const setting = await db.settings.get(key);
  return setting ? setting.value : null;
}

/**
 * Enregistre ou met à jour la valeur d'un paramètre.
 *
 * @param {string} key - La clé de configuration unique.
 * @param {any} value - La valeur du paramètre à stocker.
 * @returns {Promise<string>} Promesse résolvant sur la clé du paramètre mis à jour.
 */
export async function putSetting(key, value) {
  return db.settings.put({ key, value });
}

// ============================================
// Bulk Export / Import
// ============================================

/**
 * Récupère l'intégralité des données locales de l'application sous forme d'objet structuré pour l'export.
 *
 * @returns {Promise<Object>} Objet d'export contenant la version, la date et les listes (élèves, classes, inscriptions, évaluations).
 */
export async function exportAllData() {
  const [students, classes, enrollments, evaluations] = await Promise.all([
    db.students.toArray(),
    db.classes.toArray(),
    db.enrollments.toArray(),
    db.evaluations.toArray()
  ]);
  return {
    version: 1,
    exportedAt: new Date().toISOString(),
    data: { students, classes, enrollments, evaluations }
  };
}

/**
 * Importe des données dans la base de données locale IndexedDB.
 *
 * @param {Object} payload - Le payload contenant les données à importer.
 * @param {string} [mode='replace'] - Le mode d'importation ('replace' pour tout vider d'abord, ou 'merge' pour fusionner avec l'existant).
 * @returns {Promise<void>}
 */
export async function importAllData(payload, mode = 'replace') {
  if (mode === 'replace') {
    await db.transaction('rw', db.students, db.classes, db.enrollments, db.evaluations, async () => {
      await db.students.clear();
      await db.classes.clear();
      await db.enrollments.clear();
      await db.evaluations.clear();

      if (payload.data.students?.length) await db.students.bulkAdd(payload.data.students);
      if (payload.data.classes?.length) await db.classes.bulkAdd(payload.data.classes);
      if (payload.data.enrollments?.length) await db.enrollments.bulkAdd(payload.data.enrollments);
      if (payload.data.evaluations?.length) await db.evaluations.bulkAdd(payload.data.evaluations);
    });
  } else {
    // Merge mode: add new records, skip existing
    await db.transaction('rw', db.students, db.classes, db.enrollments, db.evaluations, async () => {
      for (const s of payload.data.students || []) {
        const exists = await db.students.get(s.id);
        if (!exists) await db.students.add(s);
      }
      for (const c of payload.data.classes || []) {
        await db.classes.put(c);
      }
      for (const e of payload.data.enrollments || []) {
        await db.enrollments.put(e);
      }
      for (const ev of payload.data.evaluations || []) {
        const existing = await db.evaluations
          .where('[studentId+evalNumber+schoolYear]')
          .equals([ev.studentId, ev.evalNumber, ev.schoolYear])
          .first();
        if (!existing) {
          await db.evaluations.add(ev);
        } else {
          // Keep the newest
          if (ev.updatedAt > existing.updatedAt) {
            await db.evaluations.update(existing.id, ev);
          }
        }
      }
    });
  }
}

/**
 * Supprime la totalité des données enregistrées dans l'application (vidage complet de toutes les tables).
 *
 * @returns {Promise<void>}
 */
export async function clearAllData() {
  await db.transaction('rw', db.students, db.classes, db.enrollments, db.evaluations, db.settings, async () => {
    await db.students.clear();
    await db.classes.clear();
    await db.enrollments.clear();
    await db.evaluations.clear();
    await db.settings.clear();
  });
}

export { db };
export default db;
