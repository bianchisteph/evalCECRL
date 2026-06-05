/**
 * EvalCECRL — Utilitaires généraux
 */

/**
 * Génère un identifiant unique anonyme pour un élève (format: STU-xxxxxxxx).
 * Utilise l'API cryptographique sécurisée crypto.getRandomValues pour assurer l'unicité et le hasard.
 *
 * @returns {string} L'ID élève généré sous la forme "STU-a1b2c3d4".
 */
export function generateStudentId() {
  const bytes = crypto.getRandomValues(new Uint8Array(4));
  const hex = Array.from(bytes)
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return `STU-${hex}`;
}

/**
 * Génère un code éphémère sécurisé à 6 chiffres pour l'identification en mode élève.
 *
 * @returns {string} Un code numérique à 6 caractères (ex: "048291").
 */
export function generateEphemeralCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(3));
  const num = (bytes[0] << 16 | bytes[1] << 8 | bytes[2]) % 1000000;
  return num.toString().padStart(6, '0');
}

/**
 * Limite le taux d'exécution d'une fonction (debounce) pour optimiser les performances.
 *
 * @param {Function} fn - La fonction à exécuter après le délai d'attente.
 * @param {number} [delay=150] - Le délai d'attente en millisecondes.
 * @returns {Function} La fonction debouncée.
 */
export function debounce(fn, delay = 150) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

/**
 * Formate une chaîne de date au format ISO en date au format français court (JJ/MM/AAAA).
 *
 * @param {string|null} isoString - La chaîne de date au format ISO.
 * @returns {string} La date formatée ou un tiret "—" en cas d'absence de valeur.
 */
export function formatDate(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

/**
 * Formate une chaîne de date au format ISO en date et heure au format français (JJ/MM/AAAA à HH:MM).
 *
 * @param {string|null} isoString - La chaîne de date au format ISO.
 * @returns {string} La date et l'heure formatées ou un tiret "—" en cas d'absence de valeur.
 */
export function formatDateTime(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

/**
 * Concatène conditionnellement des noms de classe CSS (utilitaire mini-clsx).
 *
 * @param {...(string|boolean|null|undefined)} classes - Liste des classes CSS potentielles.
 * @returns {string} La chaîne finale de classes CSS concaténées par des espaces.
 */
export function cn(...classes) {
  return classes.filter(Boolean).join(' ');
}
