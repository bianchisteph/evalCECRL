import { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
} from 'chart.js';
import { EVAL_SCHEDULE, LEVELS, computeAverage, SKILLS, levelToNumeric } from '../../lib/constants.js';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

/**
 * ProgressLine — Graphique linéaire d'évolution sur 3 ans
 * Affiche la moyenne des 5 compétences par évaluation (0 à 6)
 */
export default function ProgressLine({ evaluations = [] }) {
  const data = useMemo(() => {
    const labels = EVAL_SCHEDULE.map(e => `${e.label}\n${e.yearLabel}`);

    // Moyenne globale
    const avgData = EVAL_SCHEDULE.map(e => {
      const ev = evaluations.find(ev => ev.evalNumber === e.number);
      return ev ? computeAverage(ev) : null;
    });

    // Par compétence
    const skillDatasets = SKILLS.map((skill, i) => {
      const colors = [
        'rgba(239, 68, 68, 0.7)',   // Écouter
        'rgba(59, 130, 246, 0.7)',   // Lire
        'rgba(16, 185, 129, 0.7)',   // S'exprimer
        'rgba(245, 158, 11, 0.7)',   // Converser
        'rgba(139, 92, 246, 0.7)',   // Écrire
      ];

      return {
        label: skill.label,
        data: EVAL_SCHEDULE.map(e => {
          const ev = evaluations.find(ev => ev.evalNumber === e.number);
          return ev ? levelToNumeric(ev[skill.key]) : null;
        }),
        borderColor: colors[i],
        backgroundColor: colors[i].replace('0.7', '0.1'),
        borderWidth: 1.5,
        pointRadius: 3,
        pointHoverRadius: 5,
        tension: 0.3,
        fill: false,
        hidden: true, // Masqué par défaut, toggleable via légende
      };
    });

    return {
      labels,
      datasets: [
        {
          label: 'Moyenne globale',
          data: avgData,
          borderColor: 'rgba(99, 102, 241, 1)',
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
          borderWidth: 3,
          pointBackgroundColor: 'rgba(99, 102, 241, 1)',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointRadius: 6,
          pointHoverRadius: 8,
          tension: 0.3,
          fill: true,
        },
        ...skillDatasets
      ]
    };
  }, [evaluations]);

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    spanGaps: true,
    plugins: {
      legend: {
        position: 'bottom',
        labels: {
          color: 'var(--color-text-secondary)',
          font: { family: 'Inter', size: 11 },
          padding: 14,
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
            if (value === null) return '';
            const level = LEVELS.find(l => l.value === Math.round(value));
            return `${context.dataset.label}: ${level?.label || value.toFixed(1)} (${value.toFixed(1)}/10)`;
          }
        }
      }
    },
    scales: {
      x: {
        grid: { color: 'rgba(148, 163, 184, 0.1)' },
        ticks: {
          color: 'var(--color-text-muted)',
          font: { family: 'Inter', size: 10 },
          maxRotation: 0,
        }
      },
      y: {
        min: 0,
        max: 10,
        grid: { color: 'rgba(148, 163, 184, 0.1)' },
        ticks: {
          stepSize: 1,
          color: 'var(--color-text-muted)',
          font: { family: 'Inter', size: 10 },
          callback: (value) => {
            const level = LEVELS.find(l => l.value === value);
            return level?.label || '';
          }
        }
      }
    }
  }), []);

  if (evaluations.length === 0) {
    return (
      <div className="flex items-center justify-center h-[300px] text-[var(--color-text-muted)] text-sm">
        Aucune donnée d'évolution disponible
      </div>
    );
  }

  return (
    <div className="h-[350px]">
      <Line data={data} options={options} />
    </div>
  );
}
