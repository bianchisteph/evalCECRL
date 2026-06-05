/**
 * EvalCECRL — Constantes métier
 * Niveaux CECRL, compétences langagières, calendrier d'évaluations
 */

// ============================================
// Sous-niveaux CECRL (10 niveaux)
// ============================================
export const LEVELS = [
  { key: 'A1',  label: 'A1',  value: 1,  color: '#ef4444', colorVar: '--color-level-a1'  },
  { key: 'A1+', label: 'A1+', value: 2,  color: '#f97316', colorVar: '--color-level-a1p' },
  { key: 'A2-', label: 'A2−', value: 3,  color: '#f59e0b', colorVar: '--color-level-a2m' },
  { key: 'A2',  label: 'A2',  value: 4,  color: '#eab308', colorVar: '--color-level-a2'  },
  { key: 'A2+', label: 'A2+', value: 5,  color: '#84cc16', colorVar: '--color-level-a2p' },
  { key: 'B1-', label: 'B1−', value: 6,  color: '#22c55e', colorVar: '--color-level-b1m' },
  { key: 'B1',  label: 'B1',  value: 7,  color: '#10b981', colorVar: '--color-level-b1'  },
  { key: 'B1+', label: 'B1+', value: 8,  color: '#14b8a6', colorVar: '--color-level-b1p' },
  { key: 'B2-', label: 'B2−', value: 9,  color: '#06b6d4', colorVar: '--color-level-b2m' },
  { key: 'B2',  label: 'B2',  value: 10, color: '#3b82f6', colorVar: '--color-level-b2'  },
];

export const LEVEL_KEYS = LEVELS.map(l => l.key);

// ============================================
// 5 Activités Langagières
// ============================================
export const SKILLS = [
  { key: 'ecouter',   label: 'Écouter',         shortLabel: 'CO',  fullLabel: 'Compréhension de l\'oral',        icon: 'Ear' },
  { key: 'lire',      label: 'Lire',            shortLabel: 'CE',  fullLabel: 'Compréhension de l\'écrit',       icon: 'BookOpen' },
  { key: 'sexprimer', label: 'S\'exprimer',     shortLabel: 'POC', fullLabel: 'Production orale en continu',     icon: 'Mic' },
  { key: 'converser', label: 'Converser',       shortLabel: 'IO',  fullLabel: 'Interaction orale',               icon: 'MessageCircle' },
  { key: 'ecrire',    label: 'Écrire',          shortLabel: 'PE',  fullLabel: 'Production écrite',               icon: 'PenTool' },
];

export const SKILL_KEYS = SKILLS.map(s => s.key);

// ============================================
// Calendrier des évaluations
// ============================================
export const EVAL_SCHEDULE = [
  { number: 0, label: 'Auto-évaluation',    period: 'Septembre',  yearIndex: 0, yearLabel: 'Seconde' },
  { number: 1, label: 'Évaluation 1',       period: 'Janvier',    yearIndex: 0, yearLabel: 'Seconde' },
  { number: 2, label: 'Évaluation 2',       period: 'Juin',       yearIndex: 0, yearLabel: 'Seconde' },
  { number: 3, label: 'Évaluation 3',       period: 'Janvier',    yearIndex: 1, yearLabel: 'Première' },
  { number: 4, label: 'Évaluation 4',       period: 'Juin',       yearIndex: 1, yearLabel: 'Première' },
  { number: 5, label: 'Évaluation 5',       period: 'Janvier',    yearIndex: 2, yearLabel: 'Terminale' },
  { number: 6, label: 'Évaluation 6',       period: 'Juin',       yearIndex: 2, yearLabel: 'Terminale' },
];

// ============================================
// Helpers pour les niveaux
// ============================================

const levelMap = new Map(LEVELS.map(l => [l.key, l]));
const valueToLevel = new Map(LEVELS.map(l => [l.value, l]));

/**
 * Convertit une clé de niveau CECRL (ex: "A2+") en sa valeur numérique correspondante (ex: 5).
 *
 * @param {string} levelKey - La clé du niveau CECRL.
 * @returns {number|null} La valeur numérique associée ou null si non trouvée.
 */
export function levelToNumeric(levelKey) {
  return levelMap.get(levelKey)?.value ?? null;
}

/**
 * Convertit une valeur numérique (ex: 5) en l'objet de niveau CECRL complet.
 *
 * @param {number} value - La valeur numérique du niveau.
 * @returns {Object|null} L'objet niveau contenant key, label, value, color et colorVar, ou null.
 */
export function numericToLevel(value) {
  return valueToLevel.get(value) ?? null;
}

/**
 * Retourne le code couleur hexadécimal associé à une clé de niveau CECRL.
 *
 * @param {string} levelKey - La clé du niveau CECRL.
 * @returns {string} Le code couleur en hexadécimal (ex: "#ef4444") ou une couleur par défaut.
 */
export function getLevelColor(levelKey) {
  return levelMap.get(levelKey)?.color ?? '#64748b';
}

/**
 * Retourne le label d'affichage d'un niveau CECRL.
 *
 * @param {string} levelKey - La clé du niveau CECRL.
 * @returns {string} Le label formaté (ex: "A2−" pour "A2-") ou un tiret "—" par défaut.
 */
export function getLevelLabel(levelKey) {
  return levelMap.get(levelKey)?.label ?? '—';
}

/**
 * Calcule la moyenne numérique des compétences évaluées d'un élève.
 *
 * @param {Object} evaluation - L'objet évaluation contenant les compétences (ecouter, lire, etc.).
 * @returns {number|null} La moyenne numérique (de 1 à 10) ou null si aucune compétence n'est évaluée.
 */
export function computeAverage(evaluation) {
  if (!evaluation) return null;
  const values = SKILL_KEYS
    .map(k => levelToNumeric(evaluation[k]))
    .filter(v => v !== null);
  if (values.length === 0) return null;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Retourne le label d'affichage lisible d'un numéro d'évaluation (ex: "Auto-évaluation" ou "Évaluation 1").
 *
 * @param {number} evalNumber - Le numéro de la période d'évaluation (0 à 6).
 * @returns {string} Le label de l'évaluation ou un libellé par défaut.
 */
export function getEvalLabel(evalNumber) {
  return EVAL_SCHEDULE.find(e => e.number === evalNumber)?.label ?? `Éval ${evalNumber}`;
}

/**
 * Retourne les informations complètes de planification d'une période d'évaluation.
 *
 * @param {number} evalNumber - Le numéro de la période d'évaluation (0 à 6).
 * @returns {Object|null} L'objet calendrier d'évaluation ou null si non trouvé.
 */
export function getEvalInfo(evalNumber) {
  return EVAL_SCHEDULE.find(e => e.number === evalNumber) ?? null;
}

/**
 * Génère une liste de 3 années scolaires successives à partir d'une année de début (ex: 2025 -> ["2025-2026", "2026-2027", "2027-2028"]).
 *
 * @param {number} startYear - L'année civile de départ (ex: 2025).
 * @returns {Array<string>} Liste des chaînes d'années scolaires générées.
 */
export function generateSchoolYears(startYear) {
  return [
    `${startYear}-${startYear + 1}`,
    `${startYear + 1}-${startYear + 2}`,
    `${startYear + 2}-${startYear + 3}`
  ];
}

/**
 * Détermine l'année scolaire courante sous format "AAAA-AAAA" en fonction de la date actuelle.
 * L'année scolaire est considérée comme démarrée à partir du 1er septembre.
 *
 * @returns {string} L'année scolaire courante (ex: "2025-2026").
 */
export function getCurrentSchoolYear() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth(); // 0-indexed
  // L'année scolaire commence en septembre (mois 8)
  if (month >= 8) {
    return `${year}-${year + 1}`;
  }
  return `${year - 1}-${year}`;
}
