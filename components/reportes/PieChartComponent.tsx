import React, { useState, useEffect, useMemo } from 'react';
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
  ArcElement,
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';
import { MdPieChart, MdFilterList, MdLockOutline } from 'react-icons/md';
import { RiLoader4Line } from 'react-icons/ri';
import { GraficoPieChart } from '@/features/types/types';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { useHighQualityChartOptions } from '@/features/hooks/useHighQualityChartOptions';
import { useColorsFromCSS } from '@/features/hooks/useColorsFromCSS';
import { regiones } from '@/fuctions/regiones';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ArcElement
);

const MESES_NOMBRES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

const formatNivelTitle = (nivel: string): string =>
  (nivel || '')
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');

interface PieChartComponentProps {
  monthSelected: number;
  dataGraficoTendenciaNiveles: GraficoPieChart[];
  yearSelected: number;
  filtros?: {
    region: string;
  };
  onFilterChange?: (name: string, value: string) => void;
  canChangeRegion?: boolean;
}

const PieChartComponent = ({
  monthSelected = 0,
  dataGraficoTendenciaNiveles = [],
  yearSelected = 2025,
  filtros = { region: '' },
  onFilterChange,
  canChangeRegion = true,
}: PieChartComponentProps) => {
  const { region: filtroRegion } = filtros;

  const { loaderDataGraficoPieChart, dataGraficoPieChart } = useGlobalContext();
  const { preparePieChartData, getNivelColor } = useColorsFromCSS();

  const datosParaGrafico = useMemo(() => {
    if (filtroRegion) {
      return dataGraficoPieChart || [];
    }
    if (Array.isArray(dataGraficoPieChart) && dataGraficoPieChart.length > 0) {
      return dataGraficoPieChart;
    }
    return dataGraficoTendenciaNiveles;
  }, [dataGraficoPieChart, dataGraficoTendenciaNiveles, filtroRegion]);

  const [dataFiltrada, setDataFiltrada] = useState<GraficoPieChart[]>(datosParaGrafico);

  useEffect(() => {
    setDataFiltrada(datosParaGrafico);
  }, [datosParaGrafico]);

  const handleChangeRegion = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (!canChangeRegion) return;
    if (onFilterChange) onFilterChange('region', e.target.value);
  };

  const datosMesSeleccionado = useMemo(
    () =>
      Array.isArray(dataFiltrada)
        ? dataFiltrada.find((item) => item.mes === monthSelected)
        : undefined,
    [dataFiltrada, monthSelected]
  );

  const nivelesResumen = useMemo(() => {
    const niveles = datosMesSeleccionado?.niveles || [];
    const total = niveles.reduce((sum, n) => sum + (Number(n.cantidadDeEstudiantes) || 0), 0);
    return {
      total,
      items: niveles.map((n) => {
        const count = Number(n.cantidadDeEstudiantes) || 0;
        const pct = total > 0 ? (count / total) * 100 : 0;
        const color = getNivelColor(n.nivel);
        return {
          nivel: n.nivel,
          label: formatNivelTitle(n.nivel),
          count,
          pct,
          bg: color.bg,
          border: color.border,
        };
      }),
    };
  }, [datosMesSeleccionado, getNivelColor]);

  const mesNombre = MESES_NOMBRES[monthSelected] || `Mes ${monthSelected}`;

  const opcionesGraficoPie = useHighQualityChartOptions({
    chartType: 'pie',
    title: '',
    showLegend: false,
    legendPosition: 'bottom',
  });

  const datosChartPie = useMemo(() => {
    if (!datosMesSeleccionado || nivelesResumen.total === 0) {
      return {
        labels: ['Sin datos'],
        datasets: [
          {
            data: [1],
            backgroundColor: ['#e2e8f0'],
            borderColor: '#ffffff',
            borderWidth: 2,
          },
        ],
      };
    }
    const base = preparePieChartData(datosMesSeleccionado.niveles);
    return {
      ...base,
      datasets: base.datasets.map((ds: any) => ({
        ...ds,
        borderColor: '#ffffff',
        borderWidth: 3,
        hoverOffset: 8,
        borderRadius: 4,
      })),
    };
  }, [datosMesSeleccionado, nivelesResumen.total, preparePieChartData]);

  const chartOptions = useMemo(
    () => ({
      ...opcionesGraficoPie,
      responsive: true,
      maintainAspectRatio: false,
      devicePixelRatio: 2,
      cutout: '60%',
      layout: {
        padding: 12,
      },
      plugins: {
        ...opcionesGraficoPie.plugins,
        title: { display: false },
        legend: { display: false },
        tooltip: {
          ...opcionesGraficoPie.plugins?.tooltip,
          backgroundColor: 'rgba(15, 23, 42, 0.95)',
          titleColor: '#ffffff',
          bodyColor: '#f1f5f9',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          cornerRadius: 12,
          padding: 12,
          callbacks: {
            label: (context: any) => {
              if (nivelesResumen.total === 0) return ' Sin datos registrados';
              const value = Number(context.parsed) || 0;
              const pct = ((value / nivelesResumen.total) * 100).toFixed(1);
              return ` ${context.label}: ${value.toLocaleString('es-PE')} est. (${pct}%)`;
            },
          },
        },
      },
    }),
    [opcionesGraficoPie, nivelesResumen.total]
  );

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
            <MdPieChart className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-bold text-slate-800 leading-snug truncate">
              Distribución por Niveles de Logro
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              {mesNombre} {yearSelected} ·{' '}
              <span className="font-semibold text-slate-700">
                {nivelesResumen.total.toLocaleString('es-PE')} estudiantes
              </span>
            </p>
          </div>
        </div>

        {/* Filtro de UGEL */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="relative flex items-center">
            {canChangeRegion ? (
              <MdFilterList className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
            ) : (
              <MdLockOutline className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
            )}
            <select
              value={filtroRegion}
              disabled={!canChangeRegion}
              onChange={handleChangeRegion}
              aria-label={canChangeRegion ? 'Filtrar por UGEL' : 'UGEL asignada'}
              className="pl-8 pr-8 py-2 min-h-[38px] text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl shadow-2xs focus:outline-none focus:ring-2 focus:ring-[var(--eva-500,#3b82f6)]/25 focus:border-[var(--eva-500,#3b82f6)] transition-all disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed cursor-pointer"
            >
              {canChangeRegion && <option value="">Todas las UGELs</option>}
              {regiones
                .filter((region) =>
                  canChangeRegion ? true : String(region.id) === String(filtroRegion)
                )
                .map((region) => (
                  <option key={region.id} value={region.id}>
                    UGEL {region.region}
                  </option>
                ))}
            </select>
          </div>
        </div>
      </div>

      {/* Cuerpo del gráfico */}
      <div className="p-5 flex-1 flex flex-col justify-between gap-5">
        {loaderDataGraficoPieChart ? (
          <div className="flex flex-col items-center justify-center min-h-[280px] gap-2.5 text-slate-500">
            <RiLoader4Line
              className="w-8 h-8 animate-spin"
              style={{ color: 'var(--eva-600, #2563eb)' }}
            />
            <span className="text-xs font-medium">Cargando distribución de niveles...</span>
          </div>
        ) : (
          <>
            {/* Dona con KPI central aprovechando el espacio disponible */}
            <div className="flex-1 flex items-center justify-center w-full py-2">
              <div className="relative w-full max-w-[440px] h-[320px] sm:h-[390px] lg:h-[430px] flex items-center justify-center">
                <Doughnut data={datosChartPie} options={chartOptions as any} />
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-8">
                  <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Evaluados
                  </span>
                  <span className="text-3xl sm:text-4xl font-extrabold text-slate-900 leading-tight mt-0.5 tabular-nums">
                    {nivelesResumen.total.toLocaleString('es-PE')}
                  </span>
                  <span className="text-xs font-medium text-slate-500 mt-1">
                    {filtroRegion
                      ? `UGEL ${regiones.find((r) => String(r.id) === String(filtroRegion))?.region || filtroRegion}`
                      : 'Región Puno'}
                  </span>
                </div>
              </div>
            </div>

            {/* Tarjetas resumen por nivel */}
            {nivelesResumen.items.length > 0 ? (
              <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                {nivelesResumen.items.map((item) => (
                  <div
                    key={item.nivel}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3 py-2.5 flex flex-col gap-1.5 hover:bg-white hover:shadow-2xs transition-all"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: item.bg }}
                        />
                        <span className="text-xs font-semibold text-slate-700 truncate">
                          {item.label}
                        </span>
                      </div>
                      <span className="text-xs font-extrabold text-slate-900 tabular-nums shrink-0">
                        {item.pct.toFixed(1)}%
                      </span>
                    </div>

                    <div className="w-full h-1.5 bg-slate-200/80 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(0, item.pct))}%`,
                          backgroundColor: item.bg,
                        }}
                      />
                    </div>

                    <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                      {item.count.toLocaleString('es-PE')}{' '}
                      {item.count === 1 ? 'estudiante' : 'estudiantes'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-4 text-xs text-slate-500 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                No hay registros para el filtro seleccionado.
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default PieChartComponent;
