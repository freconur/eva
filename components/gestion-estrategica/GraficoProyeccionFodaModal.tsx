import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartData,
  ChartOptions,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { MdClose } from 'react-icons/md';
import { RiLineChartLine } from 'react-icons/ri';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export interface HitoColumnChart {
  index: number;
  nombre: string;
  mesLabel?: string;
}

export interface ChartFodaRow {
  rowKey: string;
  areaNombre: string;
  gradoLabel: string;
  seccion: string;
  isGradoPromedio?: boolean;
  hitos: Record<number, { puntaje: number; totalEstudiantes: number; nivel: string }>;
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  hitoColumns: HitoColumnChart[];
  rows: ChartFodaRow[];
  initialRowKey: string | null;
  proyeccionesByRow: Record<string, Record<number, string>>;
  campanaNombre?: string;
}

export const GraficoProyeccionFodaModal: React.FC<Props> = ({
  isOpen,
  onClose,
  hitoColumns,
  rows,
  initialRowKey,
  proyeccionesByRow,
  campanaNombre,
}) => {
  const [mounted, setMounted] = useState(false);
  const [selectedRowKey, setSelectedRowKey] = useState<string>('');

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSelectedRowKey(initialRowKey || rows[0]?.rowKey || '');
    }
  }, [isOpen, initialRowKey, rows]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const activeRow = useMemo(
    () => rows.find((r) => r.rowKey === selectedRowKey) || rows[0] || null,
    [rows, selectedRowKey]
  );

  const chartData = useMemo<ChartData<'line'>>(() => {
    const labels = hitoColumns.map((h) =>
      h.mesLabel ? `${h.nombre} (${h.mesLabel})` : h.nombre
    );

    const realData = hitoColumns.map((h) => {
      const stat = activeRow?.hitos[h.index];
      return stat ? stat.puntaje : null;
    });

    const rowProys = activeRow ? proyeccionesByRow[activeRow.rowKey] || {} : {};
    const proyData = hitoColumns.map((h) => {
      const raw = rowProys[h.index];
      if (raw === undefined || raw === null || String(raw).trim() === '') return null;
      const num = Number(raw);
      return Number.isFinite(num) ? num : null;
    });

    return {
      labels,
      datasets: [
        {
          label: 'Resultado Real (Campaña)',
          data: realData,
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79, 70, 229, 0.12)',
          pointBackgroundColor: '#4f46e5',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 5,
          borderWidth: 3,
          tension: 0.25,
          fill: true,
          spanGaps: true,
        },
        {
          label: 'Proyección (Meta por Hito)',
          data: proyData,
          borderColor: '#0d9488',
          backgroundColor: 'rgba(13, 148, 136, 0.08)',
          pointBackgroundColor: '#0d9488',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 5,
          borderWidth: 2.5,
          borderDash: [6, 5],
          tension: 0.25,
          fill: false,
          spanGaps: true,
        },
      ],
    };
  }, [hitoColumns, activeRow, proyeccionesByRow]);

  const chartOptions = useMemo<ChartOptions<'line'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top',
          labels: {
            usePointStyle: true,
            padding: 16,
            font: { size: 12, weight: 'bold' },
          },
        },
        tooltip: {
          backgroundColor: '#0f172a',
          padding: 10,
          cornerRadius: 10,
        },
      },
      scales: {
        y: {
          beginAtZero: false,
          grid: {
            color: 'rgba(148, 163, 184, 0.18)',
          },
          ticks: {
            font: { size: 11 },
          },
        },
        x: {
          grid: {
            display: false,
          },
          ticks: {
            font: { size: 11, weight: 'bold' },
          },
        },
      },
    }),
    []
  );

  if (!isOpen || !mounted || !activeRow) return null;

  const rowProys = proyeccionesByRow[activeRow.rowKey] || {};

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-grafico-tendencia-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/80 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
              <RiLineChartLine className="text-xl" />
            </div>
            <div className="min-w-0">
              <h2
                id="modal-grafico-tendencia-title"
                className="text-base sm:text-lg font-bold text-slate-800 truncate"
              >
                Tendencia: Resultado Real vs Proyección
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {campanaNombre ? `${campanaNombre} · ` : ''}
                {activeRow.areaNombre} · {activeRow.gradoLabel} ·{' '}
                {activeRow.isGradoPromedio ? 'Promedio del Grado' : `Sección ${activeRow.seccion}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar gráfico"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <MdClose className="text-xl" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {/* Selector rápido de fila para comparar grados/secciones */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label
              htmlFor="select-row-chart"
              className="text-xs font-bold text-slate-500 uppercase tracking-wider"
            >
              Área / Grado / Sección:
            </label>
            <select
              id="select-row-chart"
              value={activeRow.rowKey}
              onChange={(e) => setSelectedRowKey(e.target.value)}
              className="sm:w-80 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {rows.map((r) => (
                <option key={r.rowKey} value={r.rowKey}>
                  {r.areaNombre} — {r.gradoLabel}{' '}
                  {r.isGradoPromedio ? '(Promedio del Grado)' : `Sección ${r.seccion}`}
                </option>
              ))}
            </select>
          </div>

          {/* Gráfico de Líneas */}
          <div className="h-72 w-full bg-slate-50/50 p-4 rounded-2xl border border-slate-200/70">
            <Line data={chartData} options={chartOptions} />
          </div>

          {/* Tabla resumen por hito */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-600 uppercase font-bold">
                  <th className="py-2.5 px-3">Hito / Fecha</th>
                  <th className="py-2.5 px-3 text-center">Resultado Real</th>
                  <th className="py-2.5 px-3 text-center">Proyección</th>
                  <th className="py-2.5 px-3 text-center">Diferencia</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {hitoColumns.map((h) => {
                  const realVal = activeRow.hitos[h.index]?.puntaje;
                  const rawProy = rowProys[h.index];
                  const proyVal =
                    rawProy !== undefined && String(rawProy).trim() !== ''
                      ? Number(rawProy)
                      : null;
                  const diff =
                    realVal !== undefined && proyVal !== null && Number.isFinite(proyVal)
                      ? realVal - proyVal
                      : null;

                  return (
                    <tr key={h.index} className="bg-white">
                      <td className="py-2.5 px-3 font-semibold text-slate-700">
                        {h.nombre} {h.mesLabel ? `(${h.mesLabel})` : ''}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-indigo-700">
                        {realVal !== undefined ? `${realVal} pts` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center font-bold text-teal-700">
                        {proyVal !== null ? `${proyVal} pts` : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {diff !== null ? (
                          <span
                            className={`px-2 py-0.5 rounded-full font-bold ${
                              diff >= 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {diff > 0 ? `+${diff}` : diff} pts
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
