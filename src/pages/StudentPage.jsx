import { useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { User, ArrowLeft, ChevronDown } from 'lucide-react';
import db, { getStudentEvaluations } from '../db/database.js';
import { SKILLS, EVAL_SCHEDULE, getLevelLabel, getLevelColor, getEvalLabel, computeAverage, numericToLevel } from '../lib/constants.js';
import { useCsvMapping } from '../contexts/CsvMappingContext.jsx';
import { LevelBadge } from '../components/common/LevelSelect.jsx';
import RadarChart from '../components/dashboard/RadarChart.jsx';
import ProgressLine from '../components/dashboard/ProgressLine.jsx';

export default function StudentPage() {
  const [searchParams] = useSearchParams();
  const studentId = searchParams.get('id');
  const [selectedEval, setSelectedEval] = useState(null);
  const { getDisplayName } = useCsvMapping();

  const student = useLiveQuery(
    () => studentId ? db.students.get(studentId) : null,
    [studentId]
  );

  const evaluations = useLiveQuery(
    () => studentId ? getStudentEvaluations(studentId) : [],
    [studentId]
  );

  const enrollments = useLiveQuery(async () => {
    if (!studentId) return [];
    const enrs = await db.enrollments.where('studentId').equals(studentId).toArray();
    const classIds = enrs.map(e => e.classId);
    const classes = await db.classes.where('id').anyOf(classIds).toArray();
    return enrs.map(e => ({
      ...e,
      className: classes.find(c => c.id === e.classId)?.name || '—',
      schoolYear: classes.find(c => c.id === e.classId)?.schoolYear || '—',
    }));
  }, [studentId]);

  if (!studentId) {
    return (
      <div className="space-y-6 animate-fade-in">
        <h1 className="text-2xl font-bold">Élèves</h1>
        <StudentList />
      </div>
    );
  }

  if (!student) {
    return (
      <div className="card-static p-12 text-center animate-fade-in">
        <p className="text-[var(--color-text-muted)]">Élève non trouvé</p>
      </div>
    );
  }

  const autoEval = evaluations?.find(e => e.evalNumber === 0) || null;
  const latestEval = evaluations?.length > 0
    ? evaluations.reduce((a, b) => a.evalNumber > b.evalNumber ? a : b)
    : null;
  const currentEval = selectedEval !== null
    ? evaluations?.find(e => e.evalNumber === selectedEval)
    : latestEval;

  const avg = currentEval ? computeAverage(currentEval) : null;
  const avgLevel = avg !== null ? numericToLevel(Math.round(avg)) : null;

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link to="/students" className="btn btn-ghost p-2">
          <ArrowLeft size={18} />
        </Link>
        <div>
          <h1 className="text-2xl font-bold">{getDisplayName(studentId)}</h1>
          <p className="text-xs text-[var(--color-text-muted)] mt-0.5 font-mono">{studentId}</p>
        </div>
        {avgLevel && (
          <div className="ml-auto text-right">
            <p className="text-xs text-[var(--color-text-muted)]">Niveau moyen</p>
            <LevelBadge level={avgLevel.key} size="lg" />
          </div>
        )}
      </div>

      {/* Classes history */}
      {enrollments && enrollments.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {enrollments.map(e => (
            <span
              key={e.id}
              className="px-2.5 py-1 rounded-md text-xs font-medium bg-[var(--color-surface-elevated)] text-[var(--color-text-secondary)] border border-[var(--color-surface-border)]"
            >
              {e.className} — {e.schoolYear}
            </span>
          ))}
        </div>
      )}

      {/* Eval selector for radar */}
      <div className="flex items-center gap-3">
        <span className="text-xs text-[var(--color-text-muted)]">Comparer avec :</span>
        <select
          value={selectedEval ?? ''}
          onChange={e => setSelectedEval(e.target.value === '' ? null : Number(e.target.value))}
          className="input w-auto"
        >
          <option value="">Dernière évaluation</option>
          {EVAL_SCHEDULE.map(ev => (
            <option key={ev.number} value={ev.number}>
              {ev.label} — {ev.period} ({ev.yearLabel})
            </option>
          ))}
        </select>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-static p-5">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">
            Radar — Compétences CECRL
          </h2>
          <RadarChart
            autoEval={autoEval}
            currentEval={currentEval}
            currentLabel={currentEval ? getEvalLabel(currentEval.evalNumber) : 'Évaluation'}
          />
        </div>

        <div className="card-static p-5">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">
            Progression — 3 ans
          </h2>
          <ProgressLine evaluations={evaluations || []} />
        </div>
      </div>

      {/* Detailed Evaluation History */}
      <div className="card-static p-5">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-4">
          Historique des évaluations
        </h2>
        {evaluations && evaluations.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse min-w-[600px]">
              <thead>
                <tr className="border-b border-[var(--color-surface-border)]">
                  <th className="text-left px-3 py-2 text-xs font-semibold text-[var(--color-text-muted)]">Évaluation</th>
                  {SKILLS.map(s => (
                    <th key={s.key} className="text-center px-3 py-2 text-xs font-semibold text-[var(--color-text-muted)]">
                      {s.shortLabel}
                    </th>
                  ))}
                  <th className="text-center px-3 py-2 text-xs font-semibold text-[var(--color-text-muted)]">Moy.</th>
                </tr>
              </thead>
              <tbody>
                {evaluations.map(ev => {
                  const avg = computeAverage(ev);
                  const avgLvl = avg !== null ? numericToLevel(Math.round(avg)) : null;
                  return (
                    <tr key={ev.id} className="border-b border-[var(--color-surface-border)]/50 hover:bg-[var(--color-surface-elevated)]/50">
                      <td className="px-3 py-2 text-sm font-medium">
                        {getEvalLabel(ev.evalNumber)}
                        <span className="text-xs text-[var(--color-text-muted)] ml-2">{ev.schoolYear}</span>
                      </td>
                      {SKILLS.map(s => (
                        <td key={s.key} className="text-center px-3 py-2">
                          <LevelBadge level={ev[s.key]} size="sm" />
                        </td>
                      ))}
                      <td className="text-center px-3 py-2">
                        {avgLvl ? <LevelBadge level={avgLvl.key} size="sm" /> : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="text-sm text-[var(--color-text-muted)] italic">Aucune évaluation enregistrée</p>
        )}
      </div>
    </div>
  );
}

/**
 * Liste de tous les élèves avec lien vers leur tableau de bord
 */
function StudentList() {
  const students = useLiveQuery(() => db.students.toArray());
  const { getDisplayName } = useCsvMapping();

  if (!students || students.length === 0) {
    return (
      <div className="card-static p-12 text-center">
        <User size={48} className="mx-auto text-[var(--color-text-muted)] mb-4" />
        <p className="text-[var(--color-text-muted)]">Aucun élève enregistré</p>
        <p className="text-xs text-[var(--color-text-muted)] mt-1">
          Ajoutez des élèves depuis la page "Classes"
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
      {students.map(student => (
        <Link
          key={student.id}
          to={`/students?id=${student.id}`}
          className="card p-4 flex items-center gap-3 group"
        >
          <div className="w-9 h-9 rounded-lg bg-[var(--color-primary-500)]/10 flex items-center justify-center shrink-0">
            <User size={16} className="text-[var(--color-primary-400)]" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{getDisplayName(student.id)}</p>
            <p className="text-[10px] text-[var(--color-text-muted)] font-mono">{student.id}</p>
          </div>
        </Link>
      ))}
    </div>
  );
}
