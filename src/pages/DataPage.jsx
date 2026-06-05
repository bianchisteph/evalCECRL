import { useState, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Download, Upload, FileSpreadsheet, Trash2, Shield,
  Lock, Unlock, AlertTriangle, CheckCircle, FileText, Key
} from 'lucide-react';
import db, { exportAllData, importAllData, clearAllData, getAllStudents } from '../db/database.js';
import { encryptData, decryptData, downloadEncryptedFile, readEncryptedFile } from '../lib/crypto.js';
import { generateCsvTemplate } from '../lib/csvParser.js';
import { useCsvMapping } from '../contexts/CsvMappingContext.jsx';
import { useStudentMode } from '../contexts/StudentModeContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import Modal from '../components/common/Modal.jsx';

export default function DataPage() {
  const [exportPassword, setExportPassword] = useState('');
  const [importPassword, setImportPassword] = useState('');
  const [importMode, setImportMode] = useState('replace');
  const [importFile, setImportFile] = useState(null);
  const [isExporting, setIsExporting] = useState(false);
  const [isImporting, setIsImporting] = useState(false);
  const [showMasterSetup, setShowMasterSetup] = useState(false);
  const [masterPwd, setMasterPwd] = useState('');
  const [masterPwdConfirm, setMasterPwdConfirm] = useState('');
  const [recoveryQ, setRecoveryQ] = useState('');
  const [recoveryA, setRecoveryA] = useState('');
  const [showClearConfirm, setShowClearConfirm] = useState(false);

  const fileInputRef = useRef(null);
  const csvInputRef = useRef(null);

  const { loadCsv, isLoaded: csvLoaded, clearMapping, fileName: csvFile } = useCsvMapping();
  const { setupMasterPassword, isMasterPasswordSet } = useStudentMode();
  const { success, error: showError } = useToast();

  const studentCount = useLiveQuery(() => db.students.count());
  const classCount = useLiveQuery(() => db.classes.count());
  const evalCount = useLiveQuery(() => db.evaluations.count());

  // ============ EXPORT ============
  const handleExport = async () => {
    if (!exportPassword || exportPassword.length < 4) {
      showError('Le mot de passe doit contenir au moins 4 caractères');
      return;
    }
    setIsExporting(true);
    try {
      const data = await exportAllData();
      const encrypted = await encryptData(data, exportPassword);
      const timestamp = new Date().toISOString().slice(0, 10);
      downloadEncryptedFile(encrypted, `evalcecrl-${timestamp}.evalcecrl`);
      success('Export chiffré téléchargé avec succès');
      setExportPassword('');
    } catch (err) {
      showError(`Erreur d'export : ${err.message}`);
    } finally {
      setIsExporting(false);
    }
  };

  // ============ IMPORT ============
  const handleImport = async () => {
    if (!importFile || !importPassword) {
      showError('Sélectionnez un fichier et entrez le mot de passe');
      return;
    }
    setIsImporting(true);
    try {
      const encrypted = await readEncryptedFile(importFile);
      const data = await decryptData(encrypted, importPassword);
      await importAllData(data, importMode);
      success(`Import réussi (mode ${importMode === 'replace' ? 'remplacement' : 'fusion'})`);
      setImportFile(null);
      setImportPassword('');
    } catch (err) {
      showError(`Erreur d'import : ${err.message}`);
    } finally {
      setIsImporting(false);
    }
  };

  // ============ CSV ============
  const handleCsvLoad = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const count = await loadCsv(file);
      success(`CSV chargé : ${count} correspondances en mémoire`);
    } catch (err) {
      showError(err.message);
    }
    // Reset l'input pour pouvoir recharger le même fichier
    e.target.value = '';
  };

  const handleDownloadTemplate = async () => {
    const students = await getAllStudents();
    generateCsvTemplate(students.map(s => s.id));
    success('Template CSV téléchargé');
  };

  // ============ MASTER PASSWORD ============
  const handleSetupMaster = async () => {
    if (masterPwd.length < 4) {
      showError('Le mot de passe doit contenir au moins 4 caractères');
      return;
    }
    if (masterPwd !== masterPwdConfirm) {
      showError('Les mots de passe ne correspondent pas');
      return;
    }
    if (!recoveryQ.trim() || !recoveryA.trim()) {
      showError('Remplissez la question et la réponse de récupération');
      return;
    }
    try {
      await setupMasterPassword(masterPwd, recoveryQ.trim(), recoveryA.trim());
      success('Mot de passe maître configuré');
      setShowMasterSetup(false);
      setMasterPwd('');
      setMasterPwdConfirm('');
      setRecoveryQ('');
      setRecoveryA('');
    } catch (err) {
      showError(err.message);
    }
  };

  // ============ CLEAR ============
  const handleClear = async () => {
    try {
      await clearAllData();
      success('Toutes les données ont été supprimées');
      setShowClearConfirm(false);
    } catch (err) {
      showError(err.message);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Gestion des données</h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
          Export/Import chiffré, fichier CSV de correspondance, mot de passe maître
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card-static p-4 text-center">
          <p className="text-2xl font-bold text-[var(--color-primary-400)]">{studentCount ?? 0}</p>
          <p className="text-xs text-[var(--color-text-muted)]">Élèves</p>
        </div>
        <div className="card-static p-4 text-center">
          <p className="text-2xl font-bold text-[var(--color-accent-400)]">{classCount ?? 0}</p>
          <p className="text-xs text-[var(--color-text-muted)]">Classes</p>
        </div>
        <div className="card-static p-4 text-center">
          <p className="text-2xl font-bold text-[var(--color-success)]">{evalCount ?? 0}</p>
          <p className="text-xs text-[var(--color-text-muted)]">Évaluations</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* EXPORT */}
        <div className="card-static p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Download size={18} className="text-[var(--color-primary-400)]" />
            <h2 className="text-sm font-semibold">Export chiffré</h2>
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Exporte toutes les données dans un fichier .evalcecrl chiffré avec AES-256-GCM.
            Sauvegardez-le sur votre clé USB ou espace académique.
          </p>
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
              Mot de passe de chiffrement
            </label>
            <input
              type="password"
              value={exportPassword}
              onChange={e => setExportPassword(e.target.value)}
              placeholder="Minimum 4 caractères"
              className="input"
            />
          </div>
          <button
            onClick={handleExport}
            disabled={isExporting || !exportPassword}
            className="btn btn-primary w-full"
          >
            {isExporting ? 'Chiffrement...' : (
              <><Lock size={16} /> Exporter et chiffrer</>
            )}
          </button>
        </div>

        {/* IMPORT */}
        <div className="card-static p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Upload size={18} className="text-[var(--color-accent-400)]" />
            <h2 className="text-sm font-semibold">Import chiffré</h2>
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Importez un fichier .evalcecrl précédemment exporté.
          </p>
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
              Fichier .evalcecrl
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".evalcecrl,.json"
              onChange={e => setImportFile(e.target.files?.[0] || null)}
              className="input text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
              Mot de passe
            </label>
            <input
              type="password"
              value={importPassword}
              onChange={e => setImportPassword(e.target.value)}
              placeholder="Mot de passe utilisé lors de l'export"
              className="input"
            />
          </div>
          <div className="flex gap-2">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                value="replace"
                checked={importMode === 'replace'}
                onChange={e => setImportMode(e.target.value)}
                className="accent-[var(--color-primary-500)]"
              />
              <span className="text-xs">Remplacer</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                value="merge"
                checked={importMode === 'merge'}
                onChange={e => setImportMode(e.target.value)}
                className="accent-[var(--color-primary-500)]"
              />
              <span className="text-xs">Fusionner</span>
            </label>
          </div>
          <button
            onClick={handleImport}
            disabled={isImporting || !importFile || !importPassword}
            className="btn btn-primary w-full"
          >
            {isImporting ? 'Déchiffrement...' : (
              <><Unlock size={16} /> Importer et déchiffrer</>
            )}
          </button>
        </div>

        {/* CSV */}
        <div className="card-static p-5 space-y-4">
          <div className="flex items-center gap-2">
            <FileSpreadsheet size={18} className="text-[var(--color-success)]" />
            <h2 className="text-sm font-semibold">Fichier CSV de correspondance</h2>
          </div>
          <div className="p-3 rounded-lg bg-[var(--color-info)]/10 border border-[var(--color-info)]/20">
            <p className="text-xs text-[var(--color-info)]">
              <strong>RGPD :</strong> Le CSV est chargé uniquement en mémoire (RAM).
              Aucune donnée nominative n'est stockée dans l'application.
              Fermez l'onglet pour purger les noms.
            </p>
          </div>

          {csvLoaded ? (
            <div className="flex items-center gap-2 p-3 rounded-lg bg-[var(--color-success)]/10 border border-[var(--color-success)]/20">
              <CheckCircle size={16} className="text-[var(--color-success)]" />
              <span className="text-sm text-[var(--color-success)]">CSV actif : {csvFile}</span>
              <button onClick={clearMapping} className="ml-auto btn btn-ghost btn-sm text-[var(--color-danger)]">
                Décharger
              </button>
            </div>
          ) : (
            <div>
              <input
                ref={csvInputRef}
                type="file"
                accept=".csv"
                onChange={handleCsvLoad}
                className="hidden"
              />
              <button
                onClick={() => csvInputRef.current?.click()}
                className="btn btn-secondary w-full"
              >
                <FileSpreadsheet size={16} /> Charger un fichier CSV
              </button>
            </div>
          )}

          <button onClick={handleDownloadTemplate} className="btn btn-ghost btn-sm w-full">
            <FileText size={14} /> Télécharger le template CSV
          </button>
        </div>

        {/* Master Password */}
        <div className="card-static p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Key size={18} className="text-[var(--color-warning)]" />
            <h2 className="text-sm font-semibold">Mot de passe maître</h2>
          </div>
          <p className="text-xs text-[var(--color-text-muted)]">
            Protège le mode auto-évaluation élève. Configurez-le avant d'utiliser le mode élève.
          </p>
          <button
            onClick={() => setShowMasterSetup(true)}
            className="btn btn-secondary w-full"
          >
            <Key size={16} /> Configurer / Modifier
          </button>
        </div>
      </div>

      {/* Danger Zone */}
      <div className="card-static p-5 border-[var(--color-danger)]/30">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle size={18} className="text-[var(--color-danger)]" />
          <h2 className="text-sm font-semibold text-[var(--color-danger)]">Zone de danger</h2>
        </div>
        <p className="text-xs text-[var(--color-text-muted)] mb-3">
          Supprime définitivement toutes les données de l'application (élèves, classes, évaluations).
          Exportez vos données avant de procéder.
        </p>
        <button
          onClick={() => setShowClearConfirm(true)}
          className="btn btn-danger btn-sm"
        >
          <Trash2 size={14} /> Effacer toutes les données
        </button>
      </div>

      {/* Master Password Setup Modal */}
      <Modal isOpen={showMasterSetup} onClose={() => setShowMasterSetup(false)} title="Mot de passe maître">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
              Nouveau mot de passe
            </label>
            <input
              type="password"
              value={masterPwd}
              onChange={e => setMasterPwd(e.target.value)}
              className="input"
              placeholder="Minimum 4 caractères"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
              Confirmer le mot de passe
            </label>
            <input
              type="password"
              value={masterPwdConfirm}
              onChange={e => setMasterPwdConfirm(e.target.value)}
              className="input"
            />
          </div>
          <div className="border-t border-[var(--color-surface-border)] pt-4">
            <p className="text-xs text-[var(--color-text-muted)] mb-3">
              <Shield size={12} className="inline mr-1" />
              Question de récupération (en cas d'oubli du mot de passe)
            </p>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                  Question secrète
                </label>
                <input
                  type="text"
                  value={recoveryQ}
                  onChange={e => setRecoveryQ(e.target.value)}
                  className="input"
                  placeholder="ex: Nom de mon premier animal de compagnie ?"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
                  Réponse
                </label>
                <input
                  type="text"
                  value={recoveryA}
                  onChange={e => setRecoveryA(e.target.value)}
                  className="input"
                  placeholder="Réponse secrète"
                />
              </div>
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowMasterSetup(false)} className="btn btn-secondary">Annuler</button>
            <button onClick={handleSetupMaster} className="btn btn-primary">
              <Lock size={16} /> Enregistrer
            </button>
          </div>
        </div>
      </Modal>

      {/* Clear Confirm Modal */}
      <Modal isOpen={showClearConfirm} onClose={() => setShowClearConfirm(false)} title="Confirmer la suppression">
        <div className="space-y-4">
          <div className="p-3 rounded-lg bg-[var(--color-danger)]/10 border border-[var(--color-danger)]/20">
            <p className="text-sm text-[var(--color-danger)] font-semibold">
              ⚠️ Cette action est irréversible !
            </p>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              Toutes les données seront supprimées : {studentCount} élèves, {classCount} classes, {evalCount} évaluations.
            </p>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowClearConfirm(false)} className="btn btn-secondary">Annuler</button>
            <button onClick={handleClear} className="btn btn-danger">
              <Trash2 size={16} /> Tout supprimer
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
