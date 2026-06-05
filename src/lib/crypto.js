/**
 * EvalCECRL — Module de chiffrement / déchiffrement
 * Utilise exclusivement la Web Crypto API native (AES-256-GCM + PBKDF2)
 * Zéro dépendance externe
 */

const PBKDF2_ITERATIONS = 100_000;
const SALT_LENGTH = 16; // 128 bits
const IV_LENGTH = 12;   // 96 bits (recommandé pour GCM)
const KEY_LENGTH = 256;

/**
 * Dérive une clé AES-256 à partir d'un mot de passe via PBKDF2.
 *
 * @param {string} password - Le mot de passe maître en clair.
 * @param {Uint8Array} salt - Le sel cryptographique aléatoire.
 * @returns {Promise<CryptoKey>} La clé AES-256 dérivée prête pour AES-GCM.
 */
async function deriveKey(password, salt) {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );
}

/**
 * Encode un ArrayBuffer en chaîne de caractères Base64 standard.
 *
 * @param {ArrayBuffer} buffer - Le buffer binaire à encoder.
 * @returns {string} La chaîne encodée en Base64.
 */
function bufferToBase64(buffer) {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Décode une chaîne Base64 en Uint8Array binaire.
 *
 * @param {string} base64 - La chaîne encodée en Base64.
 * @returns {Uint8Array} Le tableau d'octets décodés.
 */
function base64ToBuffer(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Chiffre des données JSON avec un mot de passe
 * @param {Object} data - Données à chiffrer
 * @param {string} password - Mot de passe maître
 * @returns {Object} - { ciphertext, iv, salt } encodés en Base64
 */
export async function encryptData(data, password) {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

  const key = await deriveKey(password, salt);
  const plaintext = encoder.encode(JSON.stringify(data));

  const ciphertext = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    plaintext
  );

  return {
    format: 'evalcecrl-v1',
    algorithm: 'AES-256-GCM',
    iterations: PBKDF2_ITERATIONS,
    salt: bufferToBase64(salt),
    iv: bufferToBase64(iv),
    ciphertext: bufferToBase64(ciphertext)
  };
}

/**
 * Déchiffre des données chiffrées avec un mot de passe
 * @param {Object} encryptedPayload - { ciphertext, iv, salt } en Base64
 * @param {string} password - Mot de passe maître
 * @returns {Object} - Données JSON déchiffrées
 * @throws {Error} - Si le mot de passe est incorrect ou les données corrompues
 */
export async function decryptData(encryptedPayload, password) {
  const salt = base64ToBuffer(encryptedPayload.salt);
  const iv = base64ToBuffer(encryptedPayload.iv);
  const ciphertext = base64ToBuffer(encryptedPayload.ciphertext);

  const key = await deriveKey(password, salt);

  try {
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      key,
      ciphertext
    );

    const decoder = new TextDecoder();
    return JSON.parse(decoder.decode(decrypted));
  } catch (err) {
    throw new Error('Mot de passe incorrect ou données corrompues');
  }
}

/**
 * Hache un mot de passe avec PBKDF2-SHA256 pour le stockage sécurisé.
 * Utilisé principalement pour verrouiller le mode élève et valider le mot de passe maître.
 *
 * @param {string} password - Le mot de passe maître en clair.
 * @returns {Promise<{hash: string, salt: string}>} Objet contenant le hash et le sel encodés en Base64.
 */
export async function hashPassword(password) {
  const encoder = new TextEncoder();
  const salt = crypto.getRandomValues(new Uint8Array(SALT_LENGTH));
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const hash = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );

  return {
    hash: bufferToBase64(hash),
    salt: bufferToBase64(salt)
  };
}

/**
 * Vérifie un mot de passe par rapport à un hash et un sel stockés.
 *
 * @param {string} password - Le mot de passe en clair à tester.
 * @param {string} storedHash - Le hash attendu en Base64.
 * @param {string} storedSalt - Le sel associé en Base64.
 * @returns {Promise<boolean>} True si le mot de passe correspond au hash, sinon False.
 */
export async function verifyPassword(password, storedHash, storedSalt) {
  const encoder = new TextEncoder();
  const salt = base64ToBuffer(storedSalt);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );

  const hash = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  );

  return bufferToBase64(hash) === storedHash;
}

/**
 * Déclenche le téléchargement du fichier JSON chiffré dans le navigateur.
 *
 * @param {Object} encryptedPayload - Le payload de données chiffrées (contenant salt, iv, ciphertext).
 * @param {string} [filename='evalcecrl-backup.evalcecrl'] - Le nom du fichier téléchargé.
 */
export function downloadEncryptedFile(encryptedPayload, filename = 'evalcecrl-backup.evalcecrl') {
  const blob = new Blob([JSON.stringify(encryptedPayload, null, 2)], {
    type: 'application/json'
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  
  // Use a short delay before cleanup to let the browser process the download
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 100);
}

/**
 * Lit et parse un fichier de sauvegarde chiffré (.evalcecrl).
 *
 * @param {File} file - L'objet fichier obtenu via un input HTML.
 * @returns {Promise<Object>} Promesse résolvant sur le payload chiffré parsé (contenant ciphertext, salt, iv).
 * @throws {Error} Si le format est incorrect ou si la lecture échoue.
 */
export function readEncryptedFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const payload = JSON.parse(reader.result);
        if (payload.format !== 'evalcecrl-v1') {
          reject(new Error('Format de fichier non reconnu'));
          return;
        }
        resolve(payload);
      } catch {
        reject(new Error('Fichier invalide ou corrompu'));
      }
    };
    reader.onerror = () => reject(new Error('Erreur de lecture du fichier'));
    reader.readAsText(file);
  });
}
