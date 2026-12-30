import React, { useMemo, useCallback, useState } from 'react';
import { RiErrorWarningLine, RiCheckDoubleLine, RiArrowUpCircleLine, RiArrowDownCircleLine } from 'react-icons/ri';
import { MdHelpOutline, MdAssignment } from 'react-icons/md';
import { DataEstadisticas, PreguntasRespuestas } from '@/features/types/types';
import { useColorsFromCSS } from '@/features/hooks/useColorsFromCSS';
import FiltrosReporte from './FiltrosReporte';
import SvgQuestionBarChart, { SvgBarItem } from './SvgQuestionBarChart';

export interface ReporteEvaluacionPorPreguntaProps {
  dataEstadisticasOrdenadas?: DataEstadisticas[];
  reporteDirectorOrdenado?: DataEstadisticas[];
  preguntasMap: Map<string, PreguntasRespuestas>;
  detectarNumeroOpciones?: number;
  warningEvaEstudianteSinRegistro?: string;
  convertirGraficoAImagen?: (idPregunta: string, canvasRef: HTMLCanvasElement | null) => void;
  forceOneColumn?: boolean;

  // Visualización y Control de Columnas
  columns?: number;
  onColumnsChange?: (val: number) => void;
  title?: string;
  subtitle?: string;

  // Estados de Carga
  loading?: boolean;

  // Filtros (Admin o específicos)
  filtrosSlot?: React.ReactNode;
  filtros?: {
    region: string;
    distrito: string;
    genero: string;
    area: string;
  };
  distritosDisponibles?: string[];
  handleChangeFiltros?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  handleRestablecerFiltros?: () => void;
  handleFiltrar?: () => void;
  mostrarDistrito?: boolean;
  hideUgelSelect?: boolean;

  // Render prop personalizada para el encabezado de la pregunta (opcional)
  iterarPregunta?: (idPregunta: string) => React.ReactNode;
}

const ReporteEvaluacionPorPregunta: React.FC<ReporteEvaluacionPorPreguntaProps> = ({
  dataEstadisticasOrdenadas,
  reporteDirectorOrdenado,
  preguntasMap,
  warningEvaEstudianteSinRegistro,
  convertirGraficoAImagen,
  forceOneColumn = false,
  columns,
  onColumnsChange,
  title = 'Análisis de Respuestas por Pregunta',
  subtitle = 'Frecuencia de respuesta por alternativa y tasa porcentual de elección de los estudiantes',
  loading = false,
  filtrosSlot,
  filtros,
  distritosDisponibles = [],
  handleChangeFiltros,
  handleRestablecerFiltros,
  handleFiltrar,
  mostrarDistrito = false,
  hideUgelSelect = false,
  iterarPregunta,
}) => {
  // Manejo de columnas (controlado o no controlado)
  const [internalColumnas, setInternalColumnas] = useState<number>(columns || 2);
  const numeroColumnas = columns !== undefined ? columns : internalColumnas;

  const handleSelectColumns = (val: number) => {
    setInternalColumnas(val);
    if (onColumnsChange) {
      onColumnsChange(val);
    }
  };

  const { getAlternativaColor } = useColorsFromCSS();

  // Lista unificada de datos: omitir IDs huérfanos sin pregunta y ordenar por order ascendente
  const datosParaReporte = useMemo(() => {
    const list = dataEstadisticasOrdenadas || reporteDirectorOrdenado;
    if (!Array.isArray(list)) return [];
    if (preguntasMap.size === 0) return list;

    return list
      .filter((item) => preguntasMap.has(item.id || ''))
      .sort((a, b) => {
        const orderA = Number(preguntasMap.get(a.id || '')?.order ?? Number.MAX_SAFE_INTEGER);
        const orderB = Number(preguntasMap.get(b.id || '')?.order ?? Number.MAX_SAFE_INTEGER);
        return orderA - orderB;
      });
  }, [dataEstadisticasOrdenadas, reporteDirectorOrdenado, preguntasMap]);

  // Función para obtener la alternativa correcta (A, B, C, D)
  const obtenerRespuestaPorId = useCallback(
    (idPregunta: string): string => {
      const pregunta = preguntasMap.get(idPregunta);
      const rawRespuesta = pregunta?.respuesta || '';
      if (!rawRespuesta) return '';
      if (!pregunta?.alternativas) return rawRespuesta;

      // 1. Coincidencia directa por clave
      const matchByKey = pregunta.alternativas.find(
        (alt) => alt.alternativa?.toLowerCase() === rawRespuesta.toLowerCase()
      );
      if (matchByKey) return matchByKey.alternativa || rawRespuesta;

      // 2. Coincidencia por texto/descripción
      const matchByDesc = pregunta.alternativas.find(
        (alt) => alt.descripcion?.toLowerCase() === rawRespuesta.toLowerCase()
      );
      if (matchByDesc) return matchByDesc.alternativa || rawRespuesta;

      return rawRespuesta;
    },
    [preguntasMap]
  );

  // Procesamiento unificado de datos por pregunta para el gráfico SVG
  const processQuestionData = useCallback(
    (data: DataEstadisticas, respuesta: string, pregunta?: PreguntasRespuestas) => {
      let alternativas = pregunta?.alternativas;
      if (!alternativas || alternativas.length === 0) {
        if (Array.isArray(data.alternativas) && data.alternativas.length > 0) {
          alternativas = data.alternativas.map((alt: any) => ({
            alternativa: alt.id || alt.alternativa,
            descripcion: alt.descripcion || '',
            selected: false,
          }));
        } else {
          alternativas = [
            { alternativa: 'A', descripcion: '', selected: false },
            { alternativa: 'B', descripcion: '', selected: false },
            { alternativa: 'C', descripcion: '', selected: false },
            { alternativa: 'D', descripcion: '', selected: false },
          ];
        }
      }

      const getCountForAlt = (altObj: any) => {
        const key = (altObj.alternativa || '').toLowerCase();
        if (Array.isArray(data.alternativas)) {
          const found = data.alternativas.find(
            (a: any) =>
              (a.id || '').toLowerCase() === key ||
              (altObj.descripcion && (a.descripcion || '').toLowerCase() === altObj.descripcion.toLowerCase())
          );
          if (found && found.cantidad !== undefined) return Number(found.cantidad);
        }
        return Number(data[key] || 0);
      };

      // Filtrar 'no respondio' si su cantidad es 0
      alternativas = alternativas.filter((alt) => {
        const descLower = alt.descripcion?.toLowerCase();
        const altLower = (alt.alternativa || '').toLowerCase();
        if (descLower === 'no respondio' || altLower === 'nr') {
          const count = getCountForAlt(alt);
          return count > 0;
        }
        return true;
      });

      // Calcular porcentajes redondeados (sin inflar la última alternativa si tiene 0 respuestas o si faltan conteos)
      const roundedPercentages: number[] = [];
      const total = Number(data.total || 0);
      const visibleCounts = alternativas.map((alt) => getCountForAlt(alt));
      const sumVisibleCounts = visibleCounts.reduce((acc, c) => acc + c, 0);

      if (total <= 0) {
        alternativas.forEach(() => {
          roundedPercentages.push(0);
        });
      } else {
        let sumOfRounded = 0;
        const canBalanceLast =
          sumVisibleCounts === total &&
          visibleCounts.length > 0 &&
          visibleCounts[visibleCounts.length - 1] > 0;

        for (let i = 0; i < alternativas.length; i++) {
          const count = visibleCounts[i];
          const rawPct = (100 * count) / total;
          if (i < alternativas.length - 1 || !canBalanceLast) {
            const rounded = Math.round(rawPct);
            roundedPercentages.push(rounded);
            sumOfRounded += rounded;
          } else {
            const rounded = Math.max(0, 100 - sumOfRounded);
            roundedPercentages.push(rounded);
          }
        }
      }

      // Estructurar items para el componente SVG
      const svgItems: SvgBarItem[] = alternativas.map((alt, idx) => {
        const altLetter = (alt.alternativa || '').toLowerCase();
        const isCorrect = respuesta.toLowerCase() === altLetter;
        const count = getCountForAlt(alt);
        const percentage = roundedPercentages[idx] || 0;
        const color = isCorrect ? '#22c55e' : getAlternativaColor(altLetter);
        const label =
          alt.descripcion?.toLowerCase() === 'no respondio' || altLetter === 'nr'
            ? 'NR'
            : (alt.alternativa || '').toUpperCase();

        return {
          id: altLetter,
          label,
          count,
          percentage,
          isCorrect,
          color,
          description: alt.descripcion || '',
        };
      });

      return {
        svgItems,
        alternativas,
        roundedPercentages,
        getCountForAlt,
      };
    },
    [getAlternativaColor]
  );

  // Resumen psicométrico agregado (promedio de acierto, ítem más fácil y más difícil)
  const resumenPsicometrico = useMemo(() => {
    if (datosParaReporte.length === 0) return null;
    const stats = datosParaReporte.map((dat, idx) => {
      const pregunta = preguntasMap.get(dat.id || '');
      const resp = obtenerRespuestaPorId(`${dat.id}`);
      const { svgItems } = processQuestionData(dat, resp, pregunta);
      const correctItem = svgItems.find((it) => it.isCorrect);
      return {
        numero: idx + 1,
        aciertoPct: correctItem ? correctItem.percentage : null,
      };
    }).filter((s) => s.aciertoPct !== null) as Array<{ numero: number; aciertoPct: number }>;

    if (stats.length === 0) return null;
    const avg = stats.reduce((sum, s) => sum + s.aciertoPct, 0) / stats.length;
    const easiest = stats.reduce((best, cur) => (cur.aciertoPct > best.aciertoPct ? cur : best), stats[0]);
    const hardest = stats.reduce((worst, cur) => (cur.aciertoPct < worst.aciertoPct ? cur : worst), stats[0]);
    return { avg, easiest, hardest };
  }, [datosParaReporte, preguntasMap, obtenerRespuestaPorId, processQuestionData]);

  return (
    <div className="w-full">
      {/* Sección Opcional de Filtros (FiltrosSlot o FiltrosReporte automático) */}
      {filtrosSlot ? (
        <div className="mb-6">{filtrosSlot}</div>
      ) : filtros && handleChangeFiltros ? (
        <div className="mb-6">
          <FiltrosReporte
            filtros={filtros}
            distritosDisponibles={distritosDisponibles}
            handleChangeFiltros={handleChangeFiltros}
            handleRestablecerFiltros={handleRestablecerFiltros || (() => {})}
            handleFiltrar={handleFiltrar}
            loading={loading}
            soloUgel={true}
            mostrarDistrito={mostrarDistrito}
            hideUgelSelect={hideUgelSelect}
          />
        </div>
      ) : null}

      {/* Cabecera y Selector de Columnas */}
      {!forceOneColumn && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-5 pb-4 border-b border-slate-200/80">
          <div className="flex items-start gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border"
              style={{
                backgroundColor: 'var(--eva-50, #eff6ff)',
                borderColor: 'var(--eva-200, #bfdbfe)',
                color: 'var(--eva-700, #1d4ed8)',
              }}
            >
              <MdAssignment className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold text-slate-800 tracking-tight">
                  {title}
                </h2>
                <span
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border"
                  style={{
                    backgroundColor: 'var(--eva-50, #eff6ff)',
                    color: 'var(--eva-700, #1d4ed8)',
                    borderColor: 'var(--eva-200, #bfdbfe)',
                  }}
                >
                  {datosParaReporte.length} ítems
                </span>
              </div>
              {subtitle && (
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-end sm:self-auto">
            <span className="text-xs font-medium text-slate-500 hidden sm:inline">Visualización:</span>
            <div
              className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200/80 shadow-2xs"
              role="group"
              aria-label="Selector de columnas"
            >
              {[1, 2, 3].map((colCount) => {
                const isActive = numeroColumnas === colCount;
                return (
                  <button
                    key={colCount}
                    type="button"
                    onClick={() => handleSelectColumns(colCount)}
                    style={isActive ? { color: 'var(--eva-700, #1d4ed8)' } : undefined}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150 cursor-pointer ${
                      isActive
                        ? 'bg-white shadow-xs font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/50'
                    }`}
                    title={`Ver en ${colCount} ${colCount === 1 ? 'columna' : 'columnas'}`}
                    aria-pressed={isActive}
                  >
                    {colCount === 1 && (
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                        <rect x="3" y="6" width="18" height="4" rx="1.5" />
                        <rect x="3" y="14" width="18" height="4" rx="1.5" />
                      </svg>
                    )}
                    {colCount === 2 && (
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                        <rect x="3" y="4" width="8" height="7" rx="1.5" />
                        <rect x="13" y="4" width="8" height="7" rx="1.5" />
                        <rect x="3" y="13" width="8" height="7" rx="1.5" />
                        <rect x="13" y="13" width="8" height="7" rx="1.5" />
                      </svg>
                    )}
                    {colCount === 3 && (
                      <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="currentColor">
                        <rect x="2" y="4" width="5.5" height="16" rx="1.5" />
                        <rect x="9.25" y="4" width="5.5" height="16" rx="1.5" />
                        <rect x="16.5" y="4" width="5.5" height="16" rx="1.5" />
                      </svg>
                    )}
                    <span>{colCount === 1 ? '1 col' : `${colCount} cols`}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Resumen Psicométrico Rápido */}
      {!loading && resumenPsicometrico && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
          <div
            className="rounded-xl border px-4 py-3 flex items-center gap-3 bg-white shadow-2xs"
            style={{ borderColor: 'rgba(var(--eva-200-rgb, 226, 232, 240), 0.9)' }}
          >
            <div
              className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--eva-50, #eff6ff)',
                color: 'var(--eva-700, #1d4ed8)',
              }}
            >
              <RiCheckDoubleLine className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Acierto Promedio
              </span>
              <span className="text-lg font-extrabold text-slate-900 tabular-nums">
                {resumenPsicometrico.avg.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 px-4 py-3 flex items-center gap-3 shadow-2xs">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <RiArrowUpCircleLine className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-emerald-700/80">
                Mayor Acierto
              </span>
              <span className="text-lg font-extrabold text-emerald-800 tabular-nums">
                P{resumenPsicometrico.easiest.numero} · {resumenPsicometrico.easiest.aciertoPct}%
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-rose-200/80 bg-rose-50/40 px-4 py-3 flex items-center gap-3 shadow-2xs">
            <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
              <RiArrowDownCircleLine className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-[11px] font-semibold uppercase tracking-wider text-rose-700/80">
                Mayor Dificultad
              </span>
              <span className="text-lg font-extrabold text-rose-800 tabular-nums">
                P{resumenPsicometrico.hardest.numero} · {resumenPsicometrico.hardest.aciertoPct}%
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Estados de Carga (Skeleton) o Vacío */}
      {loading ? (
        <div
          role="status"
          aria-live="polite"
          className={`grid gap-5 sm:gap-6 ${
            forceOneColumn || numeroColumnas === 1
              ? 'grid-cols-1'
              : numeroColumnas === 2
              ? 'grid-cols-1 lg:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
          }`}
        >
          {Array.from({ length: numeroColumnas === 3 ? 6 : 4 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden animate-pulse"
            >
              <div
                className="p-4 sm:p-5 border-b border-slate-100 flex items-start justify-between gap-3"
                style={{ backgroundColor: 'rgba(var(--eva-50-rgb, 248, 250, 252), 0.6)' }}
              >
                <div className="flex items-start gap-3 flex-1">
                  <div className="w-8 h-8 rounded-xl bg-slate-200 shrink-0" />
                  <div className="space-y-2 flex-1">
                    <div className="h-4 w-3/4 rounded bg-slate-200" />
                    <div className="h-3 w-1/2 rounded bg-slate-100" />
                  </div>
                </div>
                <div className="h-6 w-16 rounded-full bg-slate-200 shrink-0" />
              </div>
              <div className="p-5 space-y-4">
                <div className="h-[220px] w-full rounded-xl bg-slate-100/80" />
                <div className="flex justify-center gap-3 pt-2 border-t border-slate-100">
                  <div className="h-6 w-20 rounded-full bg-slate-100" />
                  <div className="h-6 w-20 rounded-full bg-slate-100" />
                  <div className="h-6 w-20 rounded-full bg-slate-100" />
                  <div className="h-6 w-20 rounded-full bg-slate-100" />
                </div>
              </div>
            </div>
          ))}
          <span className="sr-only">Procesando estadísticas por pregunta...</span>
        </div>
      ) : warningEvaEstudianteSinRegistro ? (
        <div
          role="alert"
          className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200/80 rounded-2xl text-amber-800 text-sm"
        >
          <RiErrorWarningLine className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
          <span>{warningEvaEstudianteSinRegistro}</span>
        </div>
      ) : datosParaReporte.length === 0 ? (
        <div className="flex flex-col items-center justify-center p-12 bg-white rounded-2xl border border-slate-200/80 text-center">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-full mb-3">
            <MdHelpOutline className="w-8 h-8" />
          </div>
          <h4 className="text-base font-semibold text-slate-800 mb-1">
            No hay estadísticas de preguntas disponibles
          </h4>
          <p className="text-sm text-slate-500 max-w-md">
            Aún no se registran respuestas de estudiantes para las preguntas de esta evaluación o para los filtros seleccionados.
          </p>
        </div>
      ) : (
        /* Grilla de Tarjetas de Preguntas */
        <div
          className={`grid gap-5 sm:gap-6 ${
            forceOneColumn || numeroColumnas === 1
              ? 'grid-cols-1'
              : numeroColumnas === 2
              ? 'grid-cols-1 lg:grid-cols-2'
              : 'grid-cols-1 md:grid-cols-2 xl:grid-cols-3'
          }`}
        >
          {datosParaReporte.map((dat, index) => {
            const pregunta = preguntasMap.get(dat.id || '');
            const numeroOrden = index + 1;
            const respuestaCorrecta = obtenerRespuestaPorId(`${dat.id}`);
            const { svgItems, alternativas, roundedPercentages, getCountForAlt } = processQuestionData(
              dat,
              respuestaCorrecta,
              pregunta
            );
            const correctItem = svgItems.find((it) => it.isCorrect);
            const aciertoPct = correctItem ? correctItem.percentage : null;
            const aciertoBadgeClass =
              aciertoPct === null
                ? ''
                : aciertoPct >= 70
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : aciertoPct >= 40
                ? 'bg-amber-50 text-amber-700 border-amber-200'
                : 'bg-rose-50 text-rose-700 border-rose-200';

            return (
              <div
                key={dat.id || index}
                className="bg-white rounded-2xl border border-slate-200/90 shadow-xs hover:shadow-md transition-all duration-200 flex flex-col justify-between overflow-hidden"
              >
                {/* Cabecera de la Pregunta */}
                <div
                  className="p-4 sm:p-5 border-b border-slate-100 flex items-start justify-between gap-3"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(var(--eva-50-rgb, 239, 246, 255), 0.65) 0%, #ffffff 100%)',
                  }}
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className="shrink-0 flex items-center justify-center w-8 h-8 rounded-xl font-extrabold text-xs border shadow-2xs"
                      style={{
                        backgroundColor: 'var(--eva-50, #eff6ff)',
                        color: 'var(--eva-700, #1d4ed8)',
                        borderColor: 'var(--eva-200, #bfdbfe)',
                      }}
                    >
                      {numeroOrden}
                    </span>
                    <div className="min-w-0">
                      {iterarPregunta ? (
                        iterarPregunta(dat.id || '')
                      ) : (
                        <>
                          <h3 className="text-sm sm:text-base font-semibold text-slate-800 leading-snug tracking-tight">
                            {pregunta?.pregunta || `Pregunta N° ${numeroOrden}`}
                          </h3>
                          {pregunta?.preguntaDocente && (
                            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                              <strong className="text-slate-700 font-semibold">Actuación / Criterio:</strong>{' '}
                              {pregunta.preguntaDocente}
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {aciertoPct !== null && (
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border tabular-nums ${aciertoBadgeClass}`}
                        title="Porcentaje de aciertos en esta pregunta"
                      >
                        {aciertoPct}% acierto
                      </span>
                    )}
                    {dat.total !== undefined && (
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold text-slate-600 bg-slate-100 border border-slate-200/80 tabular-nums">
                        {Number(dat.total).toLocaleString('es-PE')} resp.
                      </span>
                    )}
                  </div>
                </div>

                {/* Contenedor del Gráfico SVG Vectorial y Leyenda Inferior */}
                <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between">
                  <div className="w-full">
                    <SvgQuestionBarChart
                      questionId={dat.id || `${index}`}
                      items={svgItems}
                      totalResponses={Number(dat.total || 0)}
                      onCanvasReady={(canvas) => {
                        if (convertirGraficoAImagen) {
                          convertirGraficoAImagen(dat.id || '', canvas);
                        }
                      }}
                    />
                  </div>

                  {/* Leyenda Horizontal Inferior en chips */}
                  <div className="flex flex-wrap items-center justify-center gap-2 mt-4 pt-3.5 border-t border-slate-100/90">
                    {alternativas.map((alt, altIdx) => {
                      const altLetter = (alt.alternativa || '').toLowerCase();
                      const isCorrect = respuestaCorrecta.toLowerCase() === altLetter;
                      const count = getCountForAlt(alt);
                      const pct = roundedPercentages[altIdx] || 0;
                      const color = isCorrect ? '#22c55e' : getAlternativaColor(altLetter);
                      const labelLegend =
                        alt.descripcion?.toLowerCase() === 'no respondio' || altLetter === 'nr'
                          ? 'No respondió'
                          : `Opción ${(alt.alternativa || '').toUpperCase()}`;

                      return (
                        <div
                          key={altIdx}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border select-none ${
                            isCorrect
                              ? 'bg-emerald-50/80 border-emerald-200 text-emerald-800'
                              : 'bg-slate-50 border-slate-200/80 text-slate-600'
                          }`}
                          title={alt.descripcion ? `${labelLegend}: ${alt.descripcion}` : labelLegend}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: color }}
                            aria-hidden="true"
                          />
                          <span>{labelLegend}</span>
                          <span className="font-normal opacity-80 tabular-nums">
                            {count.toLocaleString('es-PE')} ({pct}%)
                          </span>
                          {isCorrect && (
                            <span className="text-emerald-600 font-bold" title="Respuesta Correcta">
                              <span aria-hidden="true">✓</span>
                              <span className="sr-only">(Respuesta correcta)</span>
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default ReporteEvaluacionPorPregunta;
