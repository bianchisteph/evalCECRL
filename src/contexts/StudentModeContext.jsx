import { createContext, useContext, useState, useCallback, useRef } from 'react';
import { hashPassword, verifyPassword } from '../lib/crypto.js';
import { generateEphemeralCode } from '../lib/utils.js';
import { getSetting, putSetting } from '../db/database.js';

const StudentModeContext = createContext(null);

export function StudentModeProvider({ children }) {
  const [isActive, setIsActive] = useState(false);
  const [currentStudentId, setCurrentStudentId] = useState(null);
  const [ephemeralCodes, setEphemeralCodes] = useState(new Map());
  const lockTimerRef = useRef(null);

  /**
   * Configure le mot de passe maître (première utilisation)
   */
  const setupMasterPassword = useCallback(async (password, recoveryQuestion, recoveryAnswer) => {
    const { hash, salt } = await hashPassword(password);
    const recoveryHash = await hashPassword(recoveryAnswer.toLowerCase().trim());

    await putSetting('masterPasswordHash', hash);
    await putSetting('masterPasswordSalt', salt);
    await putSetting('recoveryQuestion', recoveryQuestion);
    await putSetting('recoveryAnswerHash', recoveryHash.hash);
    await putSetting('recoveryAnswerSalt', recoveryHash.salt);
  }, []);

  /**
   * Vérifie si un mot de passe maître est configuré
   */
  const isMasterPasswordSet = useCallback(async () => {
    const hash = await getSetting('masterPasswordHash');
    return !!hash;
  }, []);

  /**
   * Valide le mot de passe maître et active le mode élève
   */
  const activateStudentMode = useCallback(async (password) => {
    const storedHash = await getSetting('masterPasswordHash');
    const storedSalt = await getSetting('masterPasswordSalt');

    if (!storedHash || !storedSalt) {
      throw new Error('Mot de passe maître non configuré');
    }

    const valid = await verifyPassword(password, storedHash, storedSalt);
    if (!valid) {
      throw new Error('Mot de passe incorrect');
    }

    setIsActive(true);
    return true;
  }, []);

  /**
   * Désactive le mode élève
   */
  const deactivateStudentMode = useCallback(() => {
    setIsActive(false);
    setCurrentStudentId(null);
    setEphemeralCodes(new Map());
    if (lockTimerRef.current) {
      clearTimeout(lockTimerRef.current);
    }
  }, []);

  /**
   * Génère des codes éphémères pour une liste d'élèves
   */
  const generateCodes = useCallback((studentIds) => {
    const codes = new Map();
    const usedCodes = new Set();

    for (const id of studentIds) {
      let code;
      do {
        code = generateEphemeralCode();
      } while (usedCodes.has(code));
      usedCodes.add(code);
      codes.set(code, id);
    }

    setEphemeralCodes(codes);
    return codes;
  }, []);

  /**
   * Vérifie un code éphémère et sélectionne l'élève
   */
  const selectStudentByCode = useCallback((code) => {
    const studentId = ephemeralCodes.get(code);
    if (!studentId) {
      throw new Error('Code invalide');
    }
    setCurrentStudentId(studentId);
    return studentId;
  }, [ephemeralCodes]);

  /**
   * Verrouille après validation de l'auto-évaluation
   */
  const lockAfterEval = useCallback(() => {
    setCurrentStudentId(null);
  }, []);

  /**
   * Récupération du mot de passe via question secrète
   */
  const recoverPassword = useCallback(async (answer, newPassword) => {
    const storedHash = await getSetting('recoveryAnswerHash');
    const storedSalt = await getSetting('recoveryAnswerSalt');

    if (!storedHash || !storedSalt) {
      throw new Error('Aucune question de récupération configurée');
    }

    const valid = await verifyPassword(answer.toLowerCase().trim(), storedHash, storedSalt);
    if (!valid) {
      throw new Error('Réponse incorrecte');
    }

    // Reset le mot de passe
    const { hash, salt } = await hashPassword(newPassword);
    await putSetting('masterPasswordHash', hash);
    await putSetting('masterPasswordSalt', salt);

    return true;
  }, []);

  /**
   * Récupère la question de récupération
   */
  const getRecoveryQuestion = useCallback(async () => {
    return await getSetting('recoveryQuestion');
  }, []);

  const value = {
    isActive,
    currentStudentId,
    ephemeralCodes,
    setupMasterPassword,
    isMasterPasswordSet,
    activateStudentMode,
    deactivateStudentMode,
    generateCodes,
    selectStudentByCode,
    lockAfterEval,
    recoverPassword,
    getRecoveryQuestion,
  };

  return (
    <StudentModeContext.Provider value={value}>
      {children}
    </StudentModeContext.Provider>
  );
}

export function useStudentMode() {
  const ctx = useContext(StudentModeContext);
  if (!ctx) throw new Error('useStudentMode must be used within StudentModeProvider');
  return ctx;
}

export default StudentModeContext;
