import { useState, useEffect, useCallback, useRef } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Save, CheckCircle } from 'lucide-react';
import db, { putEvaluation, getEnrollmentsByClass, getClass } from '../../db/database.js';
import { SKILLS, LEVELS, EVAL_SCHEDULE, getLevelColor, getCurrentSchoolYear } from '../../lib/constants.js';
import { useCsvMapping } from '../../contexts/CsvMappingContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import LevelSelect, { LevelBadge } from '../common/LevelSelect.jsx';
import { debounce } from '../../lib/utils.js';

/**
 * MassEntryGrid — Grille matricielle de saisie de masse (type Excel)
 * Élèves en lignes × Compétences en colonnes
 * Sauvegarde automatique instantanée
 */
export default function MassEntryGrid({ classId, evalNumber }) {
  const [localData, setLocalData] = useState({});
  const [savedCells, setSavedCells] = useState(new Set());
  const { getDisplayName } = useCsvMapping();
  const { success } = useToast();
  const savingRef = useRef(new Set());

  // Live query: enrollments for this class
  const enrollments = useLiveQuery(
    () => classId ? getEnrollmentsByClass(Number(classId)) : [],
    [classId]
  );

  // Live query: class info
  const classInfo = useLiveQuery(
    () => classId ? getClass(Number(classId)) : null,
    [classId]
  );

  // Live query: existing evaluations for these students
  const evaluations = useLiveQuery(
    async () => {
      if (!enrollments?.length) return [];
      const studentIds = enrollments.map(e => e.studentId);
      const evals = await db.evaluations
        .where('evalNumber')
        .equals(Number(evalNumber))
        .toArray();
      return evals.filter(ev => studentIds.includes(ev.studentId));
    },
    [enrollments, evalNumber]
  );

  // Initialize local data from DB
  useEffect(() => {
    if (!evaluations || !enrollments) return;
    const data = {};
    for (const enrollment of enrollments) {
      const ev = evaluations.find(e => e.studentId === enrollment.studentId);
      data[enrollment.studentId] = {};
      for (const skill of SKILLS) {
        data[enrollment.studentId][skill.key] = ev?.[skill.key] || null;
      }
    }
    setLocalData(data);
  }, [evaluations, enrollments]);

  // Debounced save to IndexedDB
  const saveCell = useCallback(
    debounce(async (studentId, skillKey, value) => {
      if (!classInfo) return;
      const currentSkills = localData[studentId] || {};
      const skills = { ...currentSkills, [skillKey]: value };

      await putEvaluation(studentId, Number(evalNumber), classInfo.schoolYear, skills);

      // Visual feedback
      const cellKey = `${studentId}-${skillKey}`;
      setSavedCells(prev => new Set(prev).add(cellKey));
      setTimeout(() => {
        setSavedCells(prev => {
          const next = new Set(prev);
          next.delete(cellKey);
          return next;
        });
      }, 800);
    }, 100),
    [localData, classInfo, evalNumber]
  );

  const handleCellChange = useCallback((studentId, skillKey, value) => {
    setLocalData(prev => ({
      ...prev,
      [studentId]: {
        ...(prev[studentId] || {}),
        [skillKey]: value
      }
    }));
    saveCell(studentId, skillKey, value);
  }, [saveCell]);

  if (!enrollments || !classInfo) {
    return (
      <div className="card-static p-8 text-center">
        <p className="text-[var(--color-text-muted)]">Chargement...</p>
      </div>
    );
  }

  if (enrollments.length === 0) {
    return (
      <div className="card-static p-8 text-center">
        <p className="text-[var(--color-text-muted)]">Aucun élève inscrit dans cette classe.</p>
        <p className="text-xs text-[var(--color-text-muted)] mt-2">
          Ajoutez des élèves depuis la page "Classes".
        </p>
      </div>
    );
  }

  const evalInfo = EVAL_SCHEDULE.find(e => e.number === Number(evalNumber));

  return (
    <div className="animate-fade-in">
      {/* Header info */}
      <div className="flex items-center gap-3 mb-4">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--color-primary-500)]/10 border border-[var(--color-primary-500)]/20">
          <span className="text-xs font-semibold text-[var(--color-primary-400)]">
            {classInfo.name}
          </span>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[var(--color-accent-500)]/10 border border-[var(--color-accent-500)]/20">
          <span className="text-xs font-semibold text-[var(--color-accent-400)]">
            {evalInfo?.label || `Éval ${evalNumber}`} — {evalInfo?.period}
          </span>
        </div>
        <div className="flex items-center gap-1.5 ml-auto text-xs text-[var(--color-text-muted)]">
          <Save size={12} />
          <span>Sauvegarde automatique</span>
        </div>
      </div>

      {/* Grid */}
      <div className="card-static overflow-x-auto">
        <table className="w-full border-collapse min-w-[700px]">
          <thead>
            <tr className="border-b border-[var(--color-surface-border)]">
              <th className="text-left px-4 py-3 text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider w-[200px] sticky left-0 bg-[var(--color-surface-card)] z-10">
                Élève
              </th>
              {SKILLS.map(skill => (
                <th
                  key={skill.key}
                  className="text-center px-3 py-3 text-xs font-semibold text-[var(--color-text-muted)] uppercase tracking-wider"
                  title={skill.fullLabel}
                >
                  <div>{skill.shortLabel}</div>
                  <div className="text-[10px] font-normal normal-case opacity-60">
                    {skill.label}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {enrollments
              .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))
              .map((enrollment, idx) => (
                <tr
                  key={enrollment.studentId}
                  className={`border-b border-[var(--color-surface-border)]/50 hover:bg-[var(--color-surface-elevated)]/50 transition-colors ${
                    idx % 2 === 0 ? '' : 'bg-[var(--color-surface-bg)]/30'
                  }`}
                >
                  <td className="px-4 py-2 text-sm font-medium sticky left-0 bg-[var(--color-surface-card)] z-10">
                    <span className="truncate block max-w-[180px]" title={enrollment.studentId}>
                      {getDisplayName(enrollment.studentId)}
                    </span>
                  </td>
                  {SKILLS.map(skill => {
                    const cellKey = `${enrollment.studentId}-${skill.key}`;
                    const isSaved = savedCells.has(cellKey);

                    return (
                      <td
                        key={skill.key}
                        className={`text-center px-2 py-1 grid-cell ${isSaved ? 'just-saved' : ''}`}
                      >
                        <div className="relative">
                          <LevelSelect
                            value={localData[enrollment.studentId]?.[skill.key]}
                            onChange={(val) => handleCellChange(enrollment.studentId, skill.key, val)}
                          />
                          {isSaved && (
                            <CheckCircle
                              size={12}
                              className="absolute -top-1 -right-1 text-[var(--color-success)] animate-fade-in"
                            />
                          )}
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
          </tbody>
        </table>
      </div>

      {/* Legend */}
      <div className="mt-4 flex flex-wrap gap-2">
        {LEVELS.map(level => (
          <LevelBadge key={level.key} level={level.key} size="sm" />
        ))}
      </div>
    </div>
  );
}
