/**
 * EvalCECRL — Parsing CSV de correspondance (RAM uniquement)
 * 
 * Format attendu du CSV :
 * id,nom,prenom
 * STU-a7f3b2e1,DUPONT,Marie
 * STU-c4d5e6f7,MARTIN,Lucas
 */
import Papa from 'papaparse';

/**
 * Parse un fichier CSV de correspondance et retourne une Map.
 * La Map résultante est stockée EN RAM uniquement (session volatile).
 *
 * @param {File} file - Fichier CSV à parser contenant les colonnes (id, nom, prenom).
 * @returns {Promise<Map<string, {nom: string, prenom: string}>>} Promesse résolvant sur une Map associant l'identifiant anonyme à l'identité réelle.
 * @throws {Error} Si aucune correspondance n'est trouvée ou s'il y a une erreur de parsing.
 */
export function parseCsvFile(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      encoding: 'UTF-8',
      transformHeader: (header) => header.trim().toLowerCase(),
      complete: (results) => {
        const mapping = new Map();
        
        for (const row of results.data) {
          const id = row.id?.trim();
          const nom = row.nom?.trim() || '';
          const prenom = row.prenom?.trim() || '';

          if (id && (nom || prenom)) {
            mapping.set(id, { nom, prenom });
          }
        }

        if (mapping.size === 0) {
          reject(new Error(
            'Aucune correspondance trouvée. Vérifiez que le CSV contient les colonnes : id, nom, prenom'
          ));
          return;
        }

        resolve(mapping);
      },
      error: (error) => {
        reject(new Error(`Erreur de parsing CSV : ${error.message}`));
      }
    });
  });
}

/**
 * Génère et télécharge un template CSV vide pré-rempli avec les IDs anonymes existants.
 *
 * @param {Array<string>} [studentIds=[]] - Liste des IDs anonymes d'élèves à inclure.
 * @returns {void}
 */
export function generateCsvTemplate(studentIds = []) {
  const header = 'id,nom,prenom';
  const rows = studentIds.map(id => `${id},,`);
  const content = [header, ...rows].join('\n');

  const blob = new Blob(['\uFEFF' + content], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'correspondance-eleves.csv';
  document.body.appendChild(a);
  a.click();
  
  // Use a short delay before cleanup to let the browser process the download
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
}

/**
 * Formate un nom d'affichage convivial à partir de la Map de correspondance et de l'ID anonyme.
 * Si l'ID n'est pas trouvé dans la Map, retourne l'ID anonyme brut.
 *
 * @param {Map<string, {nom: string, prenom: string}>|null} mapping - La Map de correspondance en RAM.
 * @param {string} studentId - L'ID anonyme de l'élève (ex: STU-xxxxxxxx).
 * @returns {string} Le nom formaté (ex: "DUPONT Marie") ou l'ID anonyme si non trouvé.
 */
export function getDisplayName(mapping, studentId) {
  if (!mapping || !mapping.has(studentId)) {
    return studentId;
  }
  const { nom, prenom } = mapping.get(studentId);
  if (nom && prenom) {
    return `${nom.toUpperCase()} ${prenom.charAt(0).toUpperCase()}${prenom.slice(1).toLowerCase()}`;
  }
  return nom || prenom || studentId;
}
