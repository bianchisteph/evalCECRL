import { useLiveQuery } from 'dexie-react-hooks';
import { LayoutDashboard, Users, GraduationCap, ClipboardList, TrendingUp, Shield, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import db from '../db/database.js';
import { LEVELS, computeAverage, getCurrentSchoolYear } from '../lib/constants.js';

export default function HomePage() {
  const currentYear = getCurrentSchoolYear();

  const students = useLiveQuery(() => db.students.count());
  const classes = useLiveQuery(() => db.classes.count());
  const evaluations = useLiveQuery(() => db.evaluations.count());
  const currentClasses = useLiveQuery(() =>
    db.classes.where('schoolYear').equals(currentYear).toArray()
  );

  // Recent evaluations
  const recentEvals = useLiveQuery(async () => {
    const evals = await db.evaluations.toArray();
    return evals.sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt)).slice(0, 10);
  }, []);

  const stats = [
    { label: 'Élèves', value: students ?? 0, icon: Users, color: 'var(--color-primary-500)', link: '/students' },
    { label: 'Classes', value: classes ?? 0, icon: GraduationCap, color: 'var(--color-accent-500)', link: '/classes' },
    { label: 'Évaluations', value: evaluations ?? 0, icon: ClipboardList, color: 'var(--color-success)', link: '/evaluation' },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-[var(--color-text-primary)]">
          Tableau de bord
        </h1>
        <p className="text-sm text-[var(--color-text-secondary)] mt-1">
          Année scolaire {currentYear} — Suivi des compétences CECRL
        </p>
      </div>

      {/* RGPD Banner */}
      <div className="glass rounded-xl p-4 flex items-start gap-3">
        <div className="w-8 h-8 rounded-lg bg-[var(--color-success)]/15 flex items-center justify-center shrink-0 mt-0.5">
          <Shield size={16} className="text-[var(--color-success)]" />
        </div>
        <div>
          <p className="text-sm font-semibold text-[var(--color-text-primary)]">
            🔒 Application 100% locale — Conforme RGPD
          </p>
          <p className="text-xs text-[var(--color-text-muted)] mt-1">
            Aucune donnée ne transite sur Internet. Stockage local chiffré (IndexedDB).
            Les noms des élèves ne sont jamais persistés — uniquement en RAM via le CSV.
          </p>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {stats.map((stat, i) => (
          <Link
            key={stat.label}
            to={stat.link}
            className="card p-5 group"
            style={{ animationDelay: `${i * 0.1}s` }}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-[var(--color-text-muted)] uppercase tracking-wider">
                  {stat.label}
                </p>
                <p className="text-3xl font-bold mt-1" style={{ color: stat.color }}>
                  {stat.value}
                </p>
              </div>
              <div
                className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-110"
                style={{ backgroundColor: `${stat.color}15` }}
              >
                <stat.icon size={22} style={{ color: stat.color }} />
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="card-static p-5">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3 flex items-center gap-2">
            <TrendingUp size={16} className="text-[var(--color-primary-400)]" />
            Actions rapides
          </h2>
          <div className="space-y-2">
            <Link to="/classes" className="flex items-center justify-between p-3 rounded-lg hover:bg-[var(--color-surface-elevated)] transition-colors group">
              <span className="text-sm text-[var(--color-text-secondary)]">Gérer les classes</span>
              <ArrowRight size={14} className="text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-400)] transition-colors" />
            </Link>
            <Link to="/evaluation" className="flex items-center justify-between p-3 rounded-lg hover:bg-[var(--color-surface-elevated)] transition-colors group">
              <span className="text-sm text-[var(--color-text-secondary)]">Saisir des évaluations</span>
              <ArrowRight size={14} className="text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-400)] transition-colors" />
            </Link>
            <Link to="/data" className="flex items-center justify-between p-3 rounded-lg hover:bg-[var(--color-surface-elevated)] transition-colors group">
              <span className="text-sm text-[var(--color-text-secondary)]">Exporter / Importer</span>
              <ArrowRight size={14} className="text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-400)] transition-colors" />
            </Link>
          </div>
        </div>

        <div className="card-static p-5">
          <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3 flex items-center gap-2">
            <GraduationCap size={16} className="text-[var(--color-accent-400)]" />
            Classes {currentYear}
          </h2>
          {currentClasses && currentClasses.length > 0 ? (
            <div className="space-y-2">
              {currentClasses.map(cls => (
                <Link
                  key={cls.id}
                  to={`/evaluation?classId=${cls.id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-[var(--color-surface-elevated)] transition-colors group"
                >
                  <span className="text-sm font-medium text-[var(--color-text-primary)]">{cls.name}</span>
                  <ArrowRight size={14} className="text-[var(--color-text-muted)] group-hover:text-[var(--color-primary-400)] transition-colors" />
                </Link>
              ))}
            </div>
          ) : (
            <p className="text-sm text-[var(--color-text-muted)] italic">
              Aucune classe pour {currentYear}
            </p>
          )}
        </div>
      </div>

      {/* CECRL Level Scale */}
      <div className="card-static p-5">
        <h2 className="text-sm font-semibold text-[var(--color-text-primary)] mb-3">
          Échelle CECRL — Sous-niveaux
        </h2>
        <div className="flex flex-wrap gap-2">
          {LEVELS.map(level => (
            <div
              key={level.key}
              className="px-3 py-2 rounded-lg text-center min-w-[52px]"
              style={{
                backgroundColor: `${level.color}15`,
                border: `1px solid ${level.color}30`,
              }}
            >
              <div className="text-xs font-bold" style={{ color: level.color }}>
                {level.label}
              </div>
              <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5">
                {level.value}/10
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
