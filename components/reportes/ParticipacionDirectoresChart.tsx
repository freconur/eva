import React, { useMemo } from 'react';
import { Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip as ChartTooltip,
  Legend as ChartLegend,
} from 'chart.js';
import { RiUserFollowLine, RiUserUnfollowLine, RiBuilding4Line, RiArrowRightSLine } from 'react-icons/ri';

ChartJS.register(ArcElement, ChartTooltip, ChartLegend);

interface ParticipacionDirectoresChartProps {
  data: any[];
  onSegmentClick?: (status: 'participo' | 'no_participo') => void;
}

const ParticipacionDirectoresChart = ({
  data = [],
  onSegmentClick,
}: ParticipacionDirectoresChartProps) => {
  const { participaron, total, noParticiparon, porcentaje } = useMemo(() => {
    const part = data.filter((d) => !!d.participo || d.totalEstudiantes > 0).length;
    const tot = data.length;
    return {
      participaron: part,
      total: tot,
      noParticiparon: tot - part,
      porcentaje: tot > 0 ? Math.round((part / tot) * 100) : 0,
    };
  }, [data]);

  const porcentajePendiente = total > 0 ? 100 - porcentaje : 0;

  if (total === 0) {
    return (
      <div className="w-full h-full bg-white rounded-2xl border border-slate-200/90 shadow-xs flex flex-col overflow-hidden">
        <div
          className="px-5 py-4 border-b border-slate-100 flex items-center gap-3"
          style={{
            background:
              'linear-gradient(180deg, rgba(var(--eva-50-rgb, 239, 246, 255), 0.7) 0%, #ffffff 100%)',
          }}
        >
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
            style={{
              backgroundColor: 'var(--eva-50, #eff6ff)',
              borderColor: 'var(--eva-200, #bfdbfe)',
              color: 'var(--eva-700, #1d4ed8)',
            }}
          >
            <RiBuilding4Line className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-800 leading-snug">
              Participación de Directores
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Cobertura institucional</p>
          </div>
        </div>
        <div className="flex-1 flex items-center justify-center p-10 text-sm text-slate-400">
          Sin datos de participación registrados
        </div>
      </div>
    );
  }

  const chartData = {
    labels: ['Participaron', 'No Participaron'],
    datasets: [
      {
        data: [participaron, noParticiparon],
        backgroundColor: ['#10b981', '#e2e8f0'],
        hoverBackgroundColor: ['#059669', '#cbd5e1'],
        borderColor: '#ffffff',
        borderWidth: 3,
        cutout: '72%',
        hoverOffset: 6,
        borderRadius: participaron === 0 || noParticiparon === 0 ? 0 : 8,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    devicePixelRatio: 2,
    layout: {
      padding: 10,
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        enabled: true,
        backgroundColor: 'rgba(15, 23, 42, 0.95)',
        titleColor: '#ffffff',
        bodyColor: '#f1f5f9',
        borderColor: 'rgba(148, 163, 184, 0.25)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 12,
        callbacks: {
          label: (context: any) =>
            ` ${context.label}: ${Number(context.parsed).toLocaleString('es-PE')} (${(
              (context.parsed / total) *
              100
            ).toFixed(1)}%)`,
        },
      },
    },
    onClick: (_event: any, elements: any) => {
      if (elements && elements.length > 0 && onSegmentClick) {
        onSegmentClick(elements[0].index === 0 ? 'participo' : 'no_participo');
      }
    },
    onHover: (event: any, elements: any) => {
      if (event.native?.target) {
        event.native.target.style.cursor = elements && elements.length > 0 ? 'pointer' : 'default';
      }
    },
  };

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
            <RiBuilding4Line className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-800 leading-snug">
              Participación de Directores
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Haz clic en un segmento o tarjeta para ver el detalle
            </p>
          </div>
        </div>

        <span
          className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border shrink-0 tabular-nums"
          style={{
            backgroundColor: 'var(--eva-50, #eff6ff)',
            color: 'var(--eva-700, #1d4ed8)',
            borderColor: 'var(--eva-200, #bfdbfe)',
          }}
        >
          {total.toLocaleString('es-PE')} directores
        </span>
      </div>

      {/* Cuerpo con Dona ampliada + KPI central */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-5">
        <div className="flex-1 flex items-center justify-center py-2">
          <div className="relative w-full max-w-[320px] h-[250px] sm:h-[290px] flex items-center justify-center">
            <Doughnut data={chartData} options={options as any} />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Cobertura
              </span>
              <span className="text-4xl font-extrabold text-slate-900 leading-tight mt-0.5 tabular-nums">
                {porcentaje}%
              </span>
              <span className="text-xs font-medium text-emerald-600 mt-0.5 tabular-nums">
                {participaron.toLocaleString('es-PE')} de {total.toLocaleString('es-PE')}
              </span>
            </div>
          </div>
        </div>

        {/* Tarjetas interactivas */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => onSegmentClick && onSegmentClick('participo')}
            className="group text-left rounded-xl border border-emerald-200/80 bg-emerald-50/50 hover:bg-emerald-50 hover:border-emerald-300 px-3.5 py-3 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                <RiUserFollowLine className="w-4 h-4 text-emerald-600" />
                Participaron
              </span>
              <RiArrowRightSLine className="w-4 h-4 text-emerald-500 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-2xl font-extrabold text-emerald-700 tabular-nums">
                {participaron.toLocaleString('es-PE')}
              </span>
              <span className="text-xs font-bold text-emerald-700 bg-white px-2 py-0.5 rounded-full border border-emerald-200 tabular-nums">
                {porcentaje}%
              </span>
            </div>
            <div className="w-full h-1.5 bg-emerald-100 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-emerald-500 rounded-full transition-all duration-500"
                style={{ width: `${porcentaje}%` }}
              />
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSegmentClick && onSegmentClick('no_participo')}
            className="group text-left rounded-xl border border-amber-200/80 bg-amber-50/50 hover:bg-amber-50 hover:border-amber-300 px-3.5 py-3 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <RiUserUnfollowLine className="w-4 h-4 text-amber-600" />
                No Participaron
              </span>
              <RiArrowRightSLine className="w-4 h-4 text-amber-500 group-hover:translate-x-0.5 transition-transform" />
            </div>
            <div className="flex items-baseline justify-between mt-1.5">
              <span className="text-2xl font-extrabold text-amber-700 tabular-nums">
                {noParticiparon.toLocaleString('es-PE')}
              </span>
              <span className="text-xs font-bold text-amber-700 bg-white px-2 py-0.5 rounded-full border border-amber-200 tabular-nums">
                {porcentajePendiente}%
              </span>
            </div>
            <div className="w-full h-1.5 bg-amber-100 rounded-full overflow-hidden mt-2">
              <div
                className="h-full bg-amber-500 rounded-full transition-all duration-500"
                style={{ width: `${porcentajePendiente}%` }}
              />
            </div>
          </button>
        </div>
      </div>

      {/* Pie de resumen */}
      <div className="px-5 py-3 bg-slate-50/80 border-t border-slate-100 flex items-center justify-between text-xs">
        <span className="font-semibold text-slate-500 uppercase tracking-wider">
          Universo Directores
        </span>
        <span className="font-extrabold text-slate-800 text-sm tabular-nums">
          {total.toLocaleString('es-PE')}
        </span>
      </div>
    </div>
  );
};

export default ParticipacionDirectoresChart;
