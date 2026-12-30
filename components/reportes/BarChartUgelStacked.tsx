import React, { useMemo, useState } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';
import { MdBarChart, MdEmojiEvents } from 'react-icons/md';
import { useHighQualityChartOptions } from '@/features/hooks/useHighQualityChartOptions';
import { useColorsFromCSS } from '@/features/hooks/useColorsFromCSS';
import { GraficoUgelStacked } from '@/features/types/types';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface BarChartUgelStackedProps {
  data: GraficoUgelStacked[];
}

const getLevelOrderWeight = (levelName: string): number => {
  const lower = (levelName || '').toLowerCase();
  if (lower.includes('satisfactorio')) return 1;
  if (lower.includes('proceso')) return 2;
  if (lower.includes('inicio') && !lower.includes('previo')) return 3;
  if (lower.includes('previo')) return 4;
  return 5;
};

const formatLevelLabel = (levelName: string): string =>
  (levelName || '')
    .split(' ')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');

const BarChartUgelStacked = ({ data = [] }: BarChartUgelStackedProps) => {
  const { getNivelColor } = useColorsFromCSS();
  const [displayMode, setDisplayMode] = useState<'count' | 'percent'>('count');

  const options = useHighQualityChartOptions({
    chartType: 'bar',
    title: '',
    showLegend: true,
    legendPosition: 'bottom',
  });

  // Ordenar UGELs por porcentaje del nivel satisfactorio (Descendente)
  const sortedData = useMemo(() => {
    if (!data || !Array.isArray(data)) return [];
    return [...data].sort((a, b) => {
      const getSatPerc = (ugel: GraficoUgelStacked) => {
        const niveles = ugel?.niveles || [];
        const total = niveles.reduce((sum, n) => sum + (n.cantidadDeEstudiantes || 0), 0);
        if (total === 0) return 0;
        const satData = niveles.find((n) =>
          (n.nivel || '').toLowerCase().includes('satisfactorio')
        );
        return (satData?.cantidadDeEstudiantes || 0) / total;
      };
      return getSatPerc(b) - getSatPerc(a);
    });
  }, [data]);

  const summaryStats = useMemo(() => {
    if (sortedData.length === 0) {
      return { totalEstudiantes: 0, topUgelName: '', topUgelSatPct: 0 };
    }
    let totalEstudiantes = 0;
    sortedData.forEach((u) => {
      (u?.niveles || []).forEach((n) => {
        totalEstudiantes += Number(n.cantidadDeEstudiantes) || 0;
      });
    });

    const top = sortedData[0];
    const topTotal = (top?.niveles || []).reduce(
      (sum, n) => sum + (Number(n.cantidadDeEstudiantes) || 0),
      0
    );
    const topSat = (top?.niveles || []).find((n) =>
      (n.nivel || '').toLowerCase().includes('satisfactorio')
    );
    const topUgelSatPct =
      topTotal > 0 ? (((Number(topSat?.cantidadDeEstudiantes) || 0) / topTotal) * 100) : 0;

    return {
      totalEstudiantes,
      topUgelName: (top?.ugel || '').toUpperCase(),
      topUgelSatPct,
    };
  }, [sortedData]);

  const chartData = useMemo(() => {
    if (sortedData.length === 0) return { labels: [], datasets: [] };

    const uniqueLevelsSet = new Set<string>();
    sortedData.forEach((ugel) => {
      if (ugel?.niveles && Array.isArray(ugel.niveles)) {
        ugel.niveles.forEach((n) => {
          if (n?.nivel) uniqueLevelsSet.add(n.nivel);
        });
      }
    });

    const orderedLevels = Array.from(uniqueLevelsSet).sort(
      (a, b) => getLevelOrderWeight(a) - getLevelOrderWeight(b)
    );

    const labels = sortedData.map((u) => (u?.ugel || '').toUpperCase());

    const datasets = orderedLevels.map((levelName, levelIdx) => {
      const colorData = getNivelColor(levelName);
      return {
        label: formatLevelLabel(levelName),
        rawLevel: levelName,
        data: sortedData.map((ugel) => {
          const niveles = ugel?.niveles || [];
          const nivelData = niveles.find((n) => n.nivel === levelName);
          const count = Number(nivelData?.cantidadDeEstudiantes) || 0;
          if (displayMode === 'percent') {
            const total = niveles.reduce(
              (sum, n) => sum + (Number(n.cantidadDeEstudiantes) || 0),
              0
            );
            return total > 0 ? Number(((count / total) * 100).toFixed(1)) : 0;
          }
          return count;
        }),
        backgroundColor: colorData.bg,
        borderColor: '#ffffff',
        borderWidth: { top: 0, bottom: 0, left: 0, right: 1.5 },
        borderSkipped: false as const,
        borderRadius: (ctx: any) => {
          const ugel = sortedData[ctx.dataIndex];
          if (!ugel?.niveles) return 0;
          // Verificar si existe algún nivel posterior con estudiantes > 0 en esta UGEL
          const hasLaterSegment = orderedLevels.slice(levelIdx + 1).some((laterLevel) => {
            const found = ugel.niveles.find((n) => n.nivel === laterLevel);
            return (Number(found?.cantidadDeEstudiantes) || 0) > 0;
          });
          if (!hasLaterSegment) {
            return { topLeft: 0, bottomLeft: 0, topRight: 6, bottomRight: 6 };
          }
          return 0;
        },
        barThickness: 22,
        maxBarThickness: 26,
      };
    });

    return {
      labels,
      datasets,
    };
  }, [sortedData, getNivelColor, displayMode]);

  const customOptions = useMemo(() => {
    return {
      ...options,
      responsive: true,
      maintainAspectRatio: false,
      devicePixelRatio: 2,
      indexAxis: 'y' as const,
      interaction: {
        mode: 'index' as const,
        intersect: false,
        axis: 'y' as const,
      },
      plugins: {
        ...options.plugins,
        title: { display: false },
        legend: {
          display: true,
          position: 'top' as const,
          align: 'start' as const,
          labels: {
            usePointStyle: true,
            pointStyle: 'circle',
            boxWidth: 8,
            boxHeight: 8,
            padding: 16,
            color: '#475569',
            font: {
              size: 12,
              weight: '600' as const,
              family: "'Inter', 'Helvetica', 'Arial', sans-serif",
            },
          },
        },
        tooltip: {
          ...options.plugins?.tooltip,
          backgroundColor: 'rgba(15, 23, 42, 0.96)',
          titleColor: '#ffffff',
          bodyColor: '#e2e8f0',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          cornerRadius: 12,
          padding: 12,
          footerFont: {
            size: 12,
            weight: 'bold',
          },
          footerColor: '#cbd5e1',
          footerSpacing: 6,
          footerMarginTop: 8,
          callbacks: {
            label: (context: any) => {
              const datasetLabel = context.dataset.label || '';
              const rawLevel = context.dataset.rawLevel;
              const ugelIndex = context.dataIndex;
              const ugelData = sortedData[ugelIndex];
              if (!ugelData || !ugelData.niveles) return null;

              const nivelObj = ugelData.niveles.find((n) => n.nivel === rawLevel);
              const count = Number(nivelObj?.cantidadDeEstudiantes) || 0;
              if (count === 0) return null;

              const total = ugelData.niveles.reduce(
                (sum, n) => sum + (Number(n.cantidadDeEstudiantes) || 0),
                0
              );
              const percentage = total > 0 ? ((count / total) * 100).toFixed(1) : '0.0';
              return ` ${datasetLabel}: ${count.toLocaleString('es-PE')} (${percentage}%)`;
            },
            footer: (context: any) => {
              if (!context?.[0]) return '';
              const ugelIndex = context[0].dataIndex;
              const ugelData = sortedData[ugelIndex];
              if (!ugelData || !ugelData.niveles) return '';
              const total = ugelData.niveles.reduce(
                (sum, n) => sum + (Number(n.cantidadDeEstudiantes) || 0),
                0
              );
              return `Total Evaluados: ${total.toLocaleString('es-PE')}`;
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          beginAtZero: true,
          max: displayMode === 'percent' ? 100 : undefined,
          grid: {
            color: 'rgba(148, 163, 184, 0.18)',
            drawBorder: false,
          },
          border: {
            display: false,
          },
          ticks: {
            color: '#64748b',
            font: { size: 11, weight: '500' as const },
            callback: (val: any) =>
              displayMode === 'percent' ? `${val}%` : Number(val).toLocaleString('es-PE'),
          },
          title: {
            display: true,
            text:
              displayMode === 'percent'
                ? 'Distribución porcentual (%)'
                : 'Cantidad de Estudiantes',
            color: '#64748b',
            font: { size: 11, weight: '600' as const },
            padding: { top: 8 },
          },
        },
        y: {
          stacked: true,
          grid: {
            display: false,
          },
          border: {
            display: false,
          },
          ticks: {
            color: '#1e293b',
            font: { size: 11, weight: '600' as const },
            padding: 6,
          },
        },
      },
    };
  }, [options, sortedData, displayMode]);

  if (!data || data.length === 0) return null;

  const dynamicHeight = Math.max(360, data.length * 38 + 110);

  return (
    <div className="w-full h-full bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow duration-200 flex flex-col overflow-hidden">
      {/* Cabecera de tarjeta */}
      <div
        className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        style={{
          background:
            'linear-gradient(180deg, rgba(var(--eva-50-rgb, 239, 246, 255), 0.7) 0%, #ffffff 100%)',
        }}
      >
        <div className="flex items-start gap-3 min-w-0">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: 'var(--eva-50, #eff6ff)',
              borderColor: 'var(--eva-200, #bfdbfe)',
              color: 'var(--eva-700, #1d4ed8)',
            }}
          >
            <MdBarChart className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-base font-bold text-slate-800 leading-snug">
                Comparativa de Niveles por UGEL
              </h3>
              <span
                className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border"
                style={{
                  backgroundColor: 'var(--eva-50, #eff6ff)',
                  color: 'var(--eva-700, #1d4ed8)',
                  borderColor: 'var(--eva-200, #bfdbfe)',
                }}
              >
                {sortedData.length} {sortedData.length === 1 ? 'UGEL' : 'UGELs'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Ordenado por mayor logro Satisfactorio ·{' '}
              <span className="font-semibold text-slate-700">
                {summaryStats.totalEstudiantes.toLocaleString('es-PE')} evaluados
              </span>
            </p>
          </div>
        </div>

        {/* Conmutador Cantidad vs 100% */}
        <div
          className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200/80 shrink-0 self-start sm:self-center"
          role="group"
          aria-label="Modo de visualización del gráfico"
        >
          <button
            type="button"
            onClick={() => setDisplayMode('count')}
            style={
              displayMode === 'count'
                ? { color: 'var(--eva-700, #1d4ed8)' }
                : undefined
            }
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              displayMode === 'count'
                ? 'bg-white shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Cantidad
          </button>
          <button
            type="button"
            onClick={() => setDisplayMode('percent')}
            style={
              displayMode === 'percent'
                ? { color: 'var(--eva-700, #1d4ed8)' }
                : undefined
            }
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
              displayMode === 'percent'
                ? 'bg-white shadow-2xs font-bold'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Porcentaje %
          </button>
        </div>
      </div>

      {/* Cinta de destaque de UGEL líder */}
      {summaryStats.topUgelName && (
        <div className="px-5 py-2.5 bg-slate-50/70 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap text-xs">
          <div className="inline-flex items-center gap-1.5 text-slate-600">
            <MdEmojiEvents className="w-4 h-4 text-amber-500 shrink-0" />
            <span>Mayor logro Satisfactorio:</span>
            <strong className="text-slate-800">UGEL {summaryStats.topUgelName}</strong>
          </div>
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
            {summaryStats.topUgelSatPct.toFixed(1)}% Satisfactorio
          </span>
        </div>
      )}

      {/* Contenedor del gráfico */}
      <div className="p-4 sm:p-5 flex-1">
        <div className="w-full relative" style={{ height: `${dynamicHeight}px` }}>
          <Bar data={chartData} options={customOptions as any} />
        </div>
      </div>
    </div>
  );
};

export default BarChartUgelStacked;
