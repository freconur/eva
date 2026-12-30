import React, { useMemo } from 'react';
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
import { MdBarChart } from 'react-icons/md';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface BucketData {
  rango: string;
  cantidad: number;
  color: string;
}

interface BarChartDocentesBucketsProps {
  data: BucketData[];
  totalDocentes?: number;
  onBarClick?: (range: string) => void;
}

const BarChartDocentesBuckets = ({
  data = [],
  totalDocentes = 0,
  onBarClick,
}: BarChartDocentesBucketsProps) => {
  const chartData = useMemo(() => {
    return {
      labels: data.map((item) => item.rango),
      datasets: [
        {
          label: 'Cantidad de Docentes',
          data: data.map((item) => item.cantidad),
          backgroundColor: data.map((item) => item.color),
          borderColor: data.map((item) => item.color.replace('0.8', '1')),
          borderWidth: 0,
          borderRadius: { topLeft: 8, topRight: 8, bottomLeft: 0, bottomRight: 0 },
          borderSkipped: 'bottom' as const,
          maxBarThickness: 56,
          barPercentage: 0.65,
        },
      ],
    };
  }, [data]);

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    devicePixelRatio: 2,
    interaction: {
      mode: 'index' as const,
      intersect: false,
    },
    onClick: (_event: any, elements: any) => {
      if (elements && elements.length > 0 && onBarClick) {
        const index = elements[0].index;
        if (data[index]?.rango) {
          onBarClick(data[index].rango);
        }
      }
    },
    onHover: (event: any, elements: any) => {
      if (event.native?.target) {
        event.native.target.style.cursor = elements && elements.length > 0 ? 'pointer' : 'default';
      }
    },
    plugins: {
      legend: { display: false },
      title: { display: false },
      tooltip: {
        backgroundColor: 'rgba(15, 23, 42, 0.96)',
        titleColor: '#ffffff',
        bodyColor: '#f1f5f9',
        borderColor: 'rgba(148, 163, 184, 0.25)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 12,
        callbacks: {
          title: (context: any) =>
            context?.[0]?.label ? `Rango Satisfactorio: ${context[0].label}` : '',
          label: (context: any) => {
            const value = Number(context.raw) || 0;
            const percentage =
              totalDocentes > 0 ? ((value / totalDocentes) * 100).toFixed(1) : '0.0';
            return ` Docentes: ${value.toLocaleString('es-PE')} (${percentage}%)`;
          },
        },
      },
    },
    scales: {
      y: {
        beginAtZero: true,
        grid: {
          color: 'rgba(148, 163, 184, 0.18)',
          drawBorder: false,
        },
        border: { display: false },
        ticks: {
          color: '#64748b',
          font: { size: 11, weight: '600' as const },
          precision: 0,
        },
        title: {
          display: true,
          text: 'Cantidad de Docentes',
          color: '#64748b',
          font: { size: 11, weight: '600' as const },
        },
      },
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: '#1e293b',
          font: { size: 12, weight: '700' as const },
        },
      },
    },
  };

  if (!data || data.length === 0) return null;

  return (
    <div className="w-full h-full bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-shadow duration-200 flex flex-col overflow-hidden">
      {/* Cabecera */}
      <div
        className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3"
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
            <h3 className="text-base font-bold text-slate-800 leading-snug">
              Distribución de Docentes por Rango
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Basado en el % de estudiantes en nivel <strong className="text-slate-700">Satisfactorio</strong> · Haz clic para ver el detalle
            </p>
          </div>
        </div>

        {totalDocentes > 0 && (
          <span
            className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 tabular-nums"
            style={{
              backgroundColor: 'var(--eva-50, #eff6ff)',
              color: 'var(--eva-700, #1d4ed8)',
              borderColor: 'var(--eva-200, #bfdbfe)',
            }}
          >
            {totalDocentes.toLocaleString('es-PE')} docentes
          </span>
        )}
      </div>

      {/* Gráfico vertical */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-4">
        <div className="flex-1 w-full min-h-[300px] sm:min-h-[350px] relative">
          <Bar data={chartData} options={options as any} />
        </div>

        {/* Rangos interactivos clicables */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-3 border-t border-slate-100">
          {data.map((item, idx) => {
            const pct =
              totalDocentes > 0 ? ((item.cantidad / totalDocentes) * 100).toFixed(0) : '0';
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onBarClick && onBarClick(item.rango)}
                className="flex flex-col items-start gap-1 rounded-xl border border-slate-200/80 bg-slate-50/70 hover:bg-white hover:border-slate-300 hover:shadow-2xs px-2.5 py-2 text-left transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eva-500,#3b82f6)]"
                title={`Ver docentes en el rango ${item.rango}`}
              >
                <div className="flex items-center gap-1.5 w-full">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="text-[11px] font-bold text-slate-700 truncate">
                    {item.rango}
                  </span>
                </div>
                <div className="flex items-baseline justify-between w-full">
                  <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                    {item.cantidad.toLocaleString('es-PE')}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                    {pct}%
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default BarChartDocentesBuckets;
