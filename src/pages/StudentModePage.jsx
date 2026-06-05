import { useState, useCallback, useEffect } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { UserCheck, Lock, Unlock, ArrowRight, Check, Shield, KeyRound, HelpCircle } from 'lucide-react';
import db, { putEvaluation, getEnrollmentsByClass, getClass } from '../db/database.js';
import { useStudentMode } from '../contexts/StudentModeContext.jsx';
import { useCsvMapping } from '../contexts/CsvMappingContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { SKILLS, LEVELS, EVAL_SCHEDULE, getCurrentSchoolYear } from '../lib/constants.js';
import Modal from '../components/common/Modal.jsx';

export default function StudentModePage() {
  const {
    isActive,
    currentStudentId,
    ephemeralCodes,
    activateStudentMode,
    deactivateStudentMode,
    generateCodes,
    selectStudentByCode,
    lockAfterEval,
    isMasterPasswordSet,
    recoverPassword,
    getRecoveryQuestion,
  } = useStudentMode();

  const { getDisplayName } = useCsvMapping();
  const { success, error: showError } = useToast();

  const [password, setPassword] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [code, setCode] = useState('');
  const [selfEval, setSelfEval] = useState({});
  const [isMasterSet, setIsMasterSet] = useState(false);
  const [showRecovery, setShowRecovery] = useState(false);
  const [recoveryQuestion, setRecoveryQuestion] = useState('');
  const [recoveryAnswer, setRecoveryAnswer] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showCodes, setShowCodes] = useState(false);

  const classes = useLiveQuery(() => db.classes.toArray());

  const enrollments = useLiveQuery(
    () => selectedClass ? getEnrollmentsByClass(Number(selectedClass)) : [],
    [selectedClass]
  );

  useEffect(() => {
    isMasterPasswordSet().then(setIsMasterSet);
  }, [isMasterPasswordSet]);

  // ============ ACTIVATE ============
  const handleActivate = async () => {
    try {
      await activateStudentMode(password);
      setPassword('');
      success('Mode élève activé');
    } catch (err) {
      showError(err.message);
    }
  };

  // ============ GENERATE CODES ============
  const handleGenerateCodes = () => {
    if (!enrollments?.length) {
      showError('Aucun élève dans cette classe');
      return;
    }
    const ids = enrollments.map(e => e.studentId);
    generateCodes(ids);
    setShowCodes(true);
  };

  // ============ STUDENT LOGIN ============
  const handleStudentLogin = () => {
    try {
      selectStudentByCode(code);
      setSelfEval({});
      setCode('');
      success('Bienvenue ! Remplissez votre auto-évaluation');
    } catch (err) {
      showError(err.message);
    }
  };

  // ============ SUBMIT SELF-EVAL ============
  const handleSubmitSelfEval = async () => {
    const filledCount = SKILLS.filter(s => selfEval[s.key]).length;
    if (filledCount < SKILLS.length) {
      showError('Veuillez évaluer toutes les compétences');
      return;
    }

    try {
      const schoolYear = getCurrentSchoolYear();
      await putEvaluation(currentStudentId, 0, schoolYear, selfEval);
      success('Auto-évaluation enregistrée ! 🎉');
      lockAfterEval();
      setSelfEval({});
    } catch (err) {
      showError(err.message);
    }
  };

  // ============ RECOVERY ============
  const handleShowRecovery = async () => {
    const q = await getRecoveryQuestion();
    if (!q) {
      showError('Aucune question de récupération configurée. Configurez-la dans "Données".');
      return;
    }
    setRecoveryQuestion(q);
    setShowRecovery(true);
  };

  const handleRecovery = async () => {
    try {
      await recoverPassword(recoveryAnswer, newPassword);
      success('Mot de passe réinitialisé avec succès');
      setShowRecovery(false);
      setRecoveryAnswer('');
      setNewPassword('');
    } catch (err) {
      showError(err.message);
    }
  };

  // ============ NOT ACTIVE — LOGIN SCREEN ============
  if (!isActive) {
    return (
      <div className="max-w-md mx-auto mt-12 animate-fade-in">
        <div className="card-static p-8 text-center">
          <div className="w-16 h-16 rounded-2xl gradient-primary flex items-center justify-center mx-auto mb-6">
            <UserCheck size={28} className="text-white" />
          </div>
          <h1 className="text-xl font-bold mb-2">Mode Auto-Évaluation</h1>
          <p className="text-sm text-[var(--color-text-muted)] mb-6">
            Entrez votre mot de passe maître pour activer le mode élève
          </p>

          {!isMasterSet && (
            <div className="p-3 rounded-lg bg-[var(--color-warning)]/10 border border-[var(--color-warning)]/20 mb-4">
              <p className="text-xs text-[var(--color-warning)]">
                ⚠️ Mot de passe maître non configuré. Allez dans "Données" pour le configurer.
              </p>
            </div>
          )}

          <div className="space-y-3">
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              placeholder="Mot de passe maître"
              className="input text-center"
              onKeyDown={e => e.key === 'Enter' && handleActivate()}
              disabled={!isMasterSet}
            />
            <button
              onClick={handleActivate}
              className="btn btn-primary w-full btn-lg"
              disabled={!password || !isMasterSet}
            >
              <Unlock size={18} /> Activer le mode élève
            </button>
            <button
              onClick={handleShowRecovery}
              className="btn btn-ghost btn-sm w-full"
            >
              <HelpCircle size={14} /> Mot de passe oublié ?
            </button>
          </div>
        </div>

        {/* Recovery Modal */}
        <Modal isOpen={showRecovery} onClose={() => setShowRecovery(false)} title="Récupération du mot de passe">
          <div className="space-y-4">
            <div className="p-3 rounded-lg bg-[var(--color-info)]/10 border border-[var(--color-info)]/20">
              <p className="text-sm font-medium text-[var(--color-info)]">{recoveryQuestion}</p>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">Réponse</label>
              <input
                type="text"
                value={recoveryAnswer}
                onChange={e => setRecoveryAnswer(e.target.value)}
                className="input"
                placeholder="Votre réponse secrète"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">Nouveau mot de passe</label>
              <input
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                className="input"
                placeholder="Nouveau mot de passe"
              />
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setShowRecovery(false)} className="btn btn-secondary">Annuler</button>
              <button onClick={handleRecovery} className="btn btn-primary" disabled={!recoveryAnswer || !newPassword}>
                <KeyRound size={16} /> Réinitialiser
              </button>
            </div>
          </div>
        </Modal>
      </div>
    );
  }

  // ============ ACTIVE — STUDENT SELECTION ============
  if (!currentStudentId) {
    return (
      <div className="max-w-lg mx-auto mt-8 space-y-6 animate-fade-in">
        {/* Control bar */}
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-bold flex items-center gap-2">
            <Shield size={20} className="text-[var(--color-success)]" />
            Mode Élève Actif
          </h1>
          <button onClick={deactivateStudentMode} className="btn btn-danger btn-sm">
            <Lock size={14} /> Désactiver
          </button>
        </div>

        {/* Step 1: Select class */}
        <div className="card-static p-5 space-y-3">
          <h2 className="text-sm font-semibold">1. Sélectionner la classe</h2>
          <select
            value={selectedClass}
            onChange={e => setSelectedClass(e.target.value)}
            className="input"
          >
            <option value="">— Choisir une classe —</option>
            {(classes || []).map(cls => (
              <option key={cls.id} value={cls.id}>{cls.name} ({cls.schoolYear})</option>
            ))}
          </select>
          {selectedClass && (
            <button onClick={handleGenerateCodes} className="btn btn-primary w-full">
              Générer les codes éphémères
            </button>
          )}
        </div>

        {/* Step 2: Show codes (for teacher only) */}
        {showCodes && ephemeralCodes.size > 0 && (
          <div className="card-static p-5 space-y-3">
            <h2 className="text-sm font-semibold">2. Codes éphémères (afficher brièvement)</h2>
            <p className="text-xs text-[var(--color-text-muted)]">
              Montrez le code à chaque élève, puis masquez cette section.
            </p>
            <div className="grid grid-cols-2 gap-2 max-h-[300px] overflow-y-auto">
              {Array.from(ephemeralCodes.entries()).map(([codeVal, studentId]) => (
                <div key={codeVal} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[var(--color-surface-elevated)]">
                  <span className="text-xs">{getDisplayName(studentId)}</span>
                  <span className="font-mono font-bold text-[var(--color-primary-400)]">{codeVal}</span>
                </div>
              ))}
            </div>
            <button onClick={() => setShowCodes(false)} className="btn btn-secondary w-full btn-sm">
              Masquer les codes
            </button>
          </div>
        )}

        {/* Step 3: Student enters code */}
        <div className="card-static p-5 space-y-3">
          <h2 className="text-sm font-semibold">
            {showCodes ? '3' : '2'}. L'élève entre son code
          </h2>
          <input
            type="text"
            value={code}
            onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            placeholder="Code à 6 chiffres"
            className="input text-center text-2xl font-mono tracking-[0.3em]"
            maxLength={6}
            onKeyDown={e => e.key === 'Enter' && code.length === 6 && handleStudentLogin()}
          />
          <button
            onClick={handleStudentLogin}
            disabled={code.length !== 6}
            className="btn btn-primary w-full btn-lg"
          >
            <ArrowRight size={18} /> Commencer l'auto-évaluation
          </button>
        </div>
      </div>
    );
  }

  // ============ ACTIVE — SELF EVALUATION FORM ============
  return (
    <div className="max-w-lg mx-auto mt-8 space-y-6 animate-fade-in">
      <div className="text-center">
        <h1 className="text-xl font-bold">Auto-évaluation</h1>
        <p className="text-sm text-[var(--color-text-muted)] mt-1">
          Évaluez votre niveau dans chaque compétence
        </p>
      </div>

      <div className="space-y-4">
        {SKILLS.map(skill => (
          <div key={skill.key} className="card-static p-4">
            <div className="mb-3">
              <h3 className="text-sm font-semibold">{skill.label}</h3>
              <p className="text-xs text-[var(--color-text-muted)]">{skill.fullLabel}</p>
            </div>
            <div className="grid grid-cols-5 sm:grid-cols-10 gap-1">
              {LEVELS.map(level => (
                <button
                  key={level.key}
                  onClick={() => setSelfEval(prev => ({ ...prev, [skill.key]: level.key }))}
                  className={`py-2 px-1 rounded-lg text-xs font-bold transition-all ${
                    selfEval[skill.key] === level.key
                      ? 'ring-2 ring-offset-1 ring-offset-[var(--color-surface-bg)] scale-105'
                      : 'hover:scale-105'
                  }`}
                  style={{
                    backgroundColor: selfEval[skill.key] === level.key ? `${level.color}30` : `${level.color}10`,
                    color: level.color,
                    borderColor: selfEval[skill.key] === level.key ? level.color : 'transparent',
                    border: `1px solid ${selfEval[skill.key] === level.key ? level.color : 'transparent'}`,
                    ringColor: selfEval[skill.key] === level.key ? level.color : 'transparent',
                  }}
                >
                  {level.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <button
        onClick={handleSubmitSelfEval}
        className="btn btn-primary w-full btn-lg"
      >
        <Check size={18} /> Valider mon auto-évaluation
      </button>
    </div>
  );
}
