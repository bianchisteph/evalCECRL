import { useMemo } from 'react';
import { Radar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';
import { SKILLS, LEVELS, levelToNumeric, getLevelLabel } from '../../lib/constants.js';

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

/**
 * RadarChart — Graphique radar 5 axes (compétences CECRL)
 * Superpose l'auto-évaluation (Éval 0) et l'évaluation en cours
 */
export default function RadarChart({ autoEval, currentEval, autoLabel = 'Auto-évaluation', currentLabel = 'Évaluation actuelle' }) {
  const data = useMemo(() => {
    const labels = SKILLS.map(s => s.label);

    const datasets = [];

    if (autoEval) {
      datasets.push({
        label: autoLabel,
        data: SKILLS.map(s => levelToNumeric(autoEval[s.key]) || 0),
        backgroundColor: 'rgba(139, 92, 246, 0.15)',
        borderColor: 'rgba(139, 92, 246, 0.8)',
        borderWidth: 2,
        borderDash: [5, 5],
        pointBackgroundColor: 'rgba(139, 92, 246, 1)',
        pointBorderColor: '#fff',
        pointBorderWidth: 1,
        pointRadius: 4,
        pointHoverRadius: 6,
        fill: true,
      });
    }

    if (currentEval) {
      datasets.push({
        label: currentLabel,
        data: SKILLS.map(s => levelToNumeric(currentEval[s.key]) || 0),
        backgroundColor: 'rgba(99, 102, 241, 0.2)',
        borderColor: 'rgba(99, 102, 241, 1)',
        borderWidth: 2.5,
        pointBackgroundColor: 'rgba(99, 102, 241, 1)',
        pointBorderColor: '#fff',
        pointBorderWidth: 1,
        pointRadius: 5,
        pointHoverRadius: 7,
        fill: true,
      });
    }

    return { labels, datasets };
  }, [autoEval, currentEval, autoLabel, currentLabel]);

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: 'var(--color-text-secondary)',
          font: { family: 'Inter', size: 12 },
          padding: 16,
          usePointStyle: true,
          pointStyleWidth: 10,
        }
      },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleFont: { family: 'Inter', size: 13 },
        bodyFont: { family: 'Inter', size: 12 },
        padding: 12,
        cornerRadius: 8,
        callbacks: {
          label: (context) => {
            const value = context.raw;
            const level = LEVELS.find(l => l.value === value);
            return `${context.dataset.label}: ${level?.label || '—'} (${value}/10)`;
          }
        }
      }
    },
    scales: {
      r: {
        min: 0,
        max: 10,
        ticks: {
          stepSize: 1,
          display: true,
          color: 'var(--color-text-muted)',
          font: { size: 9 },
          backdropColor: 'transparent',
          callback: (value) => {
            const level = LEVELS.find(l => l.value === value);
            return level?.label || '';
          }
        },
        grid: {
          color: 'rgba(148, 163, 184, 0.15)',
        },
        angleLines: {
          color: 'rgba(148, 163, 184, 0.15)',
        },
        pointLabels: {
          color: 'var(--color-text-primary)',
          font: { family: 'Inter', size: 12, weight: '500' },
          padding: 12,
        }
      }
    }
  }), []);

  if (!autoEval && !currentEval) {
    return (
      <div className="flex items-center justify-center h-[300px] text-[var(--color-text-muted)] text-sm">
        Aucune donnée d'évaluation disponible
      </div>
    );
  }

  return <Radar data={data} options={options} />;
}
