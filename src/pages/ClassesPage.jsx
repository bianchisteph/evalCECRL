import { useState, useCallback } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { GraduationCap, Plus, Trash2, Users, Edit3, UserPlus, X } from 'lucide-react';
import db, { addClass, deleteClass, updateClass, enrollStudent, getEnrollmentsByClass, removeEnrollment, addStudent } from '../db/database.js';
import { getCurrentSchoolYear } from '../lib/constants.js';
import { generateStudentId } from '../lib/utils.js';
import { useCsvMapping } from '../contexts/CsvMappingContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import Modal from '../components/common/Modal.jsx';

export default function ClassesPage() {
  const [showAddClass, setShowAddClass] = useState(false);
  const [editClass, setEditClass] = useState(null);
  const [manageStudents, setManageStudents] = useState(null);
  const [newClassName, setNewClassName] = useState('');
  const [newClassYear, setNewClassYear] = useState(getCurrentSchoolYear());
  const [addCount, setAddCount] = useState(1);
  const { getDisplayName } = useCsvMapping();
  const { success, error: showError } = useToast();

  const classes = useLiveQuery(() => db.classes.toArray());
  const allStudents = useLiveQuery(() => db.students.toArray());

  // Enrollments for managed class
  const managedEnrollments = useLiveQuery(
    () => manageStudents ? getEnrollmentsByClass(manageStudents.id) : [],
    [manageStudents?.id]
  );

  const handleAddClass = useCallback(async () => {
    if (!newClassName.trim()) return;
    try {
      await addClass(newClassName.trim(), newClassYear);
      success(`Classe "${newClassName}" créée`);
      setNewClassName('');
      setShowAddClass(false);
    } catch (err) {
      showError(err.message);
    }
  }, [newClassName, newClassYear, success, showError]);

  const handleDeleteClass = useCallback(async (cls) => {
    if (!confirm(`Supprimer la classe "${cls.name}" (${cls.schoolYear}) ?\nLes inscriptions seront supprimées, mais les élèves et leurs évaluations seront conservés.`)) return;
    try {
      await deleteClass(cls.id);
      success(`Classe "${cls.name}" supprimée`);
    } catch (err) {
      showError(err.message);
    }
  }, [success, showError]);

  const handleAddStudents = useCallback(async () => {
    if (!manageStudents || addCount < 1) return;
    try {
      for (let i = 0; i < addCount; i++) {
        const id = generateStudentId();
        await addStudent(id);
        await enrollStudent(id, manageStudents.id, (managedEnrollments?.length || 0) + i);
      }
      success(`${addCount} élève(s) ajouté(s)`);
      setAddCount(1);
    } catch (err) {
      showError(err.message);
    }
  }, [manageStudents, addCount, managedEnrollments, success, showError]);

  const handleEnrollExisting = useCallback(async (studentId) => {
    if (!manageStudents) return;
    try {
      await enrollStudent(studentId, manageStudents.id, managedEnrollments?.length || 0);
      success('Élève inscrit');
    } catch (err) {
      showError(err.message);
    }
  }, [manageStudents, managedEnrollments, success, showError]);

  const handleUnenroll = useCallback(async (enrollmentId) => {
    try {
      await removeEnrollment(enrollmentId);
      success('Élève désinscrit');
    } catch (err) {
      showError(err.message);
    }
  }, [success, showError]);

  // Group classes by school year
  const classesByYear = {};
  (classes || []).forEach(cls => {
    if (!classesByYear[cls.schoolYear]) classesByYear[cls.schoolYear] = [];
    classesByYear[cls.schoolYear].push(cls);
  });

  const enrolledStudentIds = new Set((managedEnrollments || []).map(e => e.studentId));
  const unenrolledStudents = (allStudents || []).filter(s => !enrolledStudentIds.has(s.id));

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Classes</h1>
          <p className="text-sm text-[var(--color-text-secondary)] mt-1">
            Gérez vos classes et inscriptions par année scolaire
          </p>
        </div>
        <button onClick={() => setShowAddClass(true)} className="btn btn-primary">
          <Plus size={16} /> Nouvelle classe
        </button>
      </div>

      {/* Classes grouped by year */}
      {Object.keys(classesByYear).sort().reverse().map(year => (
        <div key={year}>
          <h2 className="text-sm font-semibold text-[var(--color-text-muted)] uppercase tracking-wider mb-3">
            {year}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {classesByYear[year].map(cls => (
              <div key={cls.id} className="card p-5 group">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-[var(--color-primary-500)]/10 flex items-center justify-center">
                      <GraduationCap size={18} className="text-[var(--color-primary-400)]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-[var(--color-text-primary)]">{cls.name}</h3>
                      <p className="text-xs text-[var(--color-text-muted)]">{cls.schoolYear}</p>
                    </div>
                  </div>
                  <button
                    onClick={() => handleDeleteClass(cls)}
                    className="btn-ghost p-1.5 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                    title="Supprimer"
                  >
                    <Trash2 size={14} className="text-[var(--color-danger)]" />
                  </button>
                </div>
                <div className="mt-4 flex gap-2">
                  <button
                    onClick={() => setManageStudents(cls)}
                    className="btn btn-secondary btn-sm flex-1"
                  >
                    <Users size={14} /> Élèves
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}

      {(!classes || classes.length === 0) && (
        <div className="card-static p-12 text-center">
          <GraduationCap size={48} className="mx-auto text-[var(--color-text-muted)] mb-4" />
          <p className="text-[var(--color-text-muted)]">Aucune classe créée</p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">
            Commencez par créer une classe pour l'année scolaire en cours
          </p>
        </div>
      )}

      {/* Add Class Modal */}
      <Modal isOpen={showAddClass} onClose={() => setShowAddClass(false)} title="Nouvelle classe">
        <div className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
              Nom de la classe
            </label>
            <input
              type="text"
              value={newClassName}
              onChange={e => setNewClassName(e.target.value)}
              placeholder="ex: 2BPM1"
              className="input"
              autoFocus
              onKeyDown={e => e.key === 'Enter' && handleAddClass()}
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
              Année scolaire
            </label>
            <input
              type="text"
              value={newClassYear}
              onChange={e => setNewClassYear(e.target.value)}
              placeholder="ex: 2025-2026"
              className="input"
            />
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowAddClass(false)} className="btn btn-secondary">Annuler</button>
            <button onClick={handleAddClass} className="btn btn-primary" disabled={!newClassName.trim()}>
              <Plus size={16} /> Créer
            </button>
          </div>
        </div>
      </Modal>

      {/* Manage Students Modal */}
      <Modal
        isOpen={!!manageStudents}
        onClose={() => setManageStudents(null)}
        title={`Élèves — ${manageStudents?.name || ''}`}
        maxWidth="640px"
      >
        <div className="space-y-4">
          {/* Current students */}
          <div>
            <h3 className="text-xs font-semibold text-[var(--color-text-muted)] uppercase mb-2">
              Inscrits ({managedEnrollments?.length || 0})
            </h3>
            {managedEnrollments && managedEnrollments.length > 0 ? (
              <div className="space-y-1 max-h-[250px] overflow-y-auto">
                {managedEnrollments.map((enrollment, idx) => (
                  <div
                    key={enrollment.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[var(--color-surface-elevated)] transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[var(--color-text-muted)] w-6">{idx + 1}.</span>
                      <span className="text-sm font-medium">{getDisplayName(enrollment.studentId)}</span>
                      <span className="text-[10px] text-[var(--color-text-muted)]">{enrollment.studentId}</span>
                    </div>
                    <button
                      onClick={() => handleUnenroll(enrollment.id)}
                      className="btn-ghost p-1 rounded"
                      title="Désinscrire"
                    >
                      <X size={14} className="text-[var(--color-danger)]" />
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-[var(--color-text-muted)] italic px-3 py-2">
                Aucun élève inscrit
              </p>
            )}
          </div>

          {/* Add new students */}
          <div className="border-t border-[var(--color-surface-border)] pt-4">
            <h3 className="text-xs font-semibold text-[var(--color-text-muted)] uppercase mb-2">
              Ajouter de nouveaux élèves
            </h3>
            <div className="flex gap-2 items-center">
              <input
                type="number"
                value={addCount}
                onChange={e => setAddCount(Math.max(1, parseInt(e.target.value) || 1))}
                min="1"
                max="30"
                className="input w-20"
              />
              <button onClick={handleAddStudents} className="btn btn-primary btn-sm flex-1">
                <UserPlus size={14} /> Créer et inscrire {addCount} élève(s)
              </button>
            </div>
          </div>

          {/* Enroll existing students */}
          {unenrolledStudents.length > 0 && (
            <div className="border-t border-[var(--color-surface-border)] pt-4">
              <h3 className="text-xs font-semibold text-[var(--color-text-muted)] uppercase mb-2">
                Inscrire un élève existant
              </h3>
              <div className="space-y-1 max-h-[150px] overflow-y-auto">
                {unenrolledStudents.map(student => (
                  <div
                    key={student.id}
                    className="flex items-center justify-between px-3 py-2 rounded-lg hover:bg-[var(--color-surface-elevated)] transition-colors cursor-pointer"
                    onClick={() => handleEnrollExisting(student.id)}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-sm">{getDisplayName(student.id)}</span>
                      <span className="text-[10px] text-[var(--color-text-muted)]">{student.id}</span>
                    </div>
                    <Plus size={14} className="text-[var(--color-primary-400)]" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}
