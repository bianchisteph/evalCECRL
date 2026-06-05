import { LEVELS, getLevelColor } from '../../lib/constants.js';

/**
 * Sélecteur de niveau CECRL — Dropdown ultra-rapide
 * Supporte la navigation clavier et la saisie directe
 */
export default function LevelSelect({ value, onChange, disabled = false, className = '' }) {
  const handleKeyDown = (e) => {
    // Raccourcis clavier rapides
    const key = e.key.toUpperCase();
    const currentIndex = LEVELS.findIndex(l => l.key === value);

    if (e.key === 'ArrowUp' && currentIndex > 0) {
      e.preventDefault();
      onChange(LEVELS[currentIndex - 1].key);
    } else if (e.key === 'ArrowDown' && currentIndex < LEVELS.length - 1) {
      e.preventDefault();
      onChange(LEVELS[currentIndex + 1].key);
    }
  };

  return (
    <select
      value={value || ''}
      onChange={(e) => onChange(e.target.value || null)}
      onKeyDown={handleKeyDown}
      disabled={disabled}
      className={`level-select ${className}`}
      style={{
        color: value ? getLevelColor(value) : 'var(--color-text-muted)',
        borderColor: value ? `${getLevelColor(value)}30` : 'transparent'
      }}
    >
      <option value="">—</option>
      {LEVELS.map(level => (
        <option key={level.key} value={level.key} style={{ color: level.color }}>
          {level.label}
        </option>
      ))}
    </select>
  );
}

/**
 * Badge coloré d'un niveau CECRL
 */
export function LevelBadge({ level, size = 'md' }) {
  if (!level) {
    return (
      <span className={`inline-flex items-center justify-center rounded-md font-semibold text-[var(--color-text-muted)] bg-[var(--color-surface-elevated)] ${
        size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : size === 'lg' ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-xs'
      }`}>
        —
      </span>
    );
  }

  const color = getLevelColor(level);

  return (
    <span
      className={`inline-flex items-center justify-center rounded-md font-bold ${
        size === 'sm' ? 'px-1.5 py-0.5 text-[10px]' : size === 'lg' ? 'px-3 py-1.5 text-sm' : 'px-2 py-1 text-xs'
      }`}
      style={{
        color: color,
        backgroundColor: `${color}18`,
        border: `1px solid ${color}30`
      }}
    >
      {level}
    </span>
  );
}
