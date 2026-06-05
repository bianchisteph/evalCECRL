import { useState, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ClipboardList } from 'lucide-react';
import db from '../db/database.js';
import { EVAL_SCHEDULE } from '../lib/constants.js';
import MassEntryGrid from '../components/evaluation/MassEntryGrid.jsx';

export default function EvaluationPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const classIdParam = searchParams.get('classId');

  const [selectedClass, setSelectedClass] = useState(classIdParam || '');
  const [selectedEval, setSelectedEval] = useState('');

  const classes = useLiveQuery(() => db.classes.toArray());

  const handleClassChange = (value) => {
    setSelectedClass(value);
    setSearchParams(value ? { classId: value } : {});
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h1 className="text-2xl font-bold">Saisie des évaluations</h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
          Grille de saisie de masse — sélectionnez une classe et une évaluation
        </p>
      </div>

      {/* Selectors */}
      <div className="flex flex-wrap gap-4">
        <div className="min-w-[200px]">
          <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
            Classe
          </label>
          <select
            value={selectedClass}
            onChange={e => handleClassChange(e.target.value)}
            className="input"
          >
            <option value="">— Sélectionner une classe —</option>
            {(classes || []).map(cls => (
              <option key={cls.id} value={cls.id}>
                {cls.name} ({cls.schoolYear})
              </option>
            ))}
          </select>
        </div>

        <div className="min-w-[200px]">
          <label className="block text-xs font-medium text-[var(--color-text-secondary)] mb-1.5">
            Évaluation
          </label>
          <select
            value={selectedEval}
            onChange={e => setSelectedEval(e.target.value)}
            className="input"
            disabled={!selectedClass}
          >
            <option value="">— Sélectionner une évaluation —</option>
            {EVAL_SCHEDULE.map(ev => (
              <option key={ev.number} value={ev.number}>
                {ev.label} — {ev.period} ({ev.yearLabel})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid */}
      {selectedClass && selectedEval !== '' ? (
        <MassEntryGrid classId={selectedClass} evalNumber={selectedEval} />
      ) : (
        <div className="card-static p-12 text-center">
          <ClipboardList size={48} className="mx-auto text-[var(--color-text-muted)] mb-4" />
          <p className="text-[var(--color-text-muted)]">
            Sélectionnez une classe et une évaluation pour commencer la saisie
          </p>
        </div>
      )}
    </div>
  );
}
