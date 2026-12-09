import React, { useMemo, useState, useSyncExternalStore } from 'react';
import { MdLightMode, MdDarkMode } from 'react-icons/md';
import type { ActuacionCatalogoItem } from '@/components/reportes/estudiante/useDocenteEvolucionEstudiantes';
import type { CategoriaHabilidadRango } from '@/features/types/types';
import {
  useNivelesActuacionesConfig,
  type NivelActuacionItem,
} from '@/features/hooks/useNivelesActuacionesConfig';
import {
  CATEGORIA_AUTONOMIA_COLOR,
  CategoriaFormulaInfoButton,
  CategoriaRingMode,
  CategoriaRingModeSwitch,
  CategoriasOuterRingSvg,
  NivelesResumenFooterBar,
  computeNivelesResumenFromDistribucion,
  computeOuterCategoriaSectors,
  createCategoriaInteractionStore,
  type CategoriaInteractionStore,
  type OuterCategoriaAutonomiaStats,
} from '@/components/reportes/shared/CategoriasOuterRingSvg';
import {
  createRadarHoverStore,
  type RadarHoverStore,
} from '@/components/reportes/shared/seccionAnalyticsUtils';

export interface ComparativaRadarSeriesItem {
  id: string;
  label: string;
  color: string;
  tasaLogroPorActuacion: Record<number, number>;
}

export interface DirectorComparativaRadarChartProps {
  catalogoActuaciones: ActuacionCatalogoItem[];
  series: ComparativaRadarSeriesItem[];
  ieSeries?: {
    label: string;
    tasaLogroPorActuacion: Record<number, number>;
  };
  etapaLabel: string;
  seriesCountLabel?: string;
  etapasEvaluadas: { key: string; label?: string }[];
  totalEtapasCount: number;
  categoriasHabilidades?: CategoriaHabilidadRango[];
  noAutonomiaColor?: string;
  aulaCategoriasStatsMap?: Record<string, OuterCategoriaAutonomiaStats>;
  nivelesActuacionGlobal?: NivelActuacionItem[];
  hoverStore?: RadarHoverStore;
  categoriaStore?: CategoriaInteractionStore;
  initialMode?: 'claro' | 'oscuro';
  rightContent?: React.ReactNode;
  distribucionPorActuacionMap?: Record<
    number,
    {
      total: number;
      autonomia: number;
      consolidacion: number;
      iniciandose: number;
      por_desarrollo: number;
    }
  >;
}

const COMP_DARK_BADGE_COLORS = ['#ffcf33', '#ff499e', '#4ce0b3'];
const COMPARATIVA_THEME_STORAGE_KEY = 'eva_director_comparativa_radar_theme';

interface VertexGeometryItem {
  act: ActuacionCatalogoItem;
  index: number;
  angle: number;
  cos: number;
  sin: number;
  spokeX: number;
  spokeY: number;
  labelX: number;
  labelY: number;
  badgeColor: string;
}

interface ComputedSeriesPolygon {
  id: string;
  label: string;
  color: string;
  points: { x: number; y: number; tasa: number; order: number }[];
  pointsSvgString: string;
}

const ComparativaHoverOverlaySvg = React.memo<{
  hoverStore: RadarHoverStore;
  vertices: VertexGeometryItem[];
  seriesPolygons: ComputedSeriesPolygon[];
  iePoints: { x: number; y: number; tasa: number; order: number }[] | null;
  cx: number;
  cy: number;
  isDark: boolean;
}>(({ hoverStore, vertices, seriesPolygons, iePoints, cx, cy, isDark }) => {
  const hoverState = useSyncExternalStore(
    hoverStore.subscribe,
    hoverStore.getState,
    hoverStore.getState
  );
  if (hoverState.order === null) return null;

  const focusedVertex = vertices.find((v) => v.act.order === hoverState.order);
  if (!focusedVertex) return null;

  const focusedIe = iePoints?.find((p) => p.order === hoverState.order);

  return (
    <g
      className="comparativa-hover-overlay pointer-events-none"
      data-testid="comparativa-radar-hover-overlay"
    >
      <line
        x1={cx}
        y1={cy}
        x2={focusedVertex.spokeX}
        y2={focusedVertex.spokeY}
        stroke="#64748b"
        strokeWidth={1.8}
      />
      {seriesPolygons.map((ser) => {
        const pt = ser.points.find((p) => p.order === hoverState.order);
        if (!pt) return null;
        return (
          <circle
            key={`ov-comp-pt-${ser.id}-${pt.order}`}
            cx={pt.x}
            cy={pt.y}
            r={6.5}
            fill={ser.color}
            stroke="#ffffff"
            strokeWidth={1.8}
          />
        );
      })}
      {focusedIe && (
        <circle
          cx={focusedIe.x}
          cy={focusedIe.y}
          r={5.5}
          fill="#475569"
          stroke="#ffffff"
          strokeWidth={1.6}
        />
      )}
      {isDark ? (
        <>
          <circle
            cx={focusedVertex.labelX}
            cy={focusedVertex.labelY}
            r={16}
            fill="none"
            stroke="#3b82f6"
            strokeWidth={2}
            strokeDasharray="3,3"
          />
          <circle
            cx={focusedVertex.labelX}
            cy={focusedVertex.labelY}
            r={14}
            fill={focusedVertex.badgeColor}
            stroke="#ffffff"
            strokeWidth={1.6}
          />
          <text
            x={focusedVertex.labelX}
            y={focusedVertex.labelY + 3.5}
            textAnchor="middle"
            fill="#0f172a"
            fontSize={focusedVertex.act.order > 99 ? '9' : '10'}
            fontWeight="800"
            fontFamily="sans-serif"
            className="select-none"
          >
            {focusedVertex.act.order}
          </text>
        </>
      ) : (
        <>
          <circle
            cx={focusedVertex.labelX}
            cy={focusedVertex.labelY}
            r={13}
            fill="#eef2ff"
            stroke="#4f46e5"
            strokeWidth={1.5}
          />
          <text
            x={focusedVertex.labelX}
            y={focusedVertex.labelY + 4}
            textAnchor="middle"
            fill="#3730a3"
            fontSize="11"
            fontWeight="800"
            fontFamily="sans-serif"
            className="select-none"
          >
            {focusedVertex.act.order}
          </text>
        </>
      )}
    </g>
  );
});
ComparativaHoverOverlaySvg.displayName = 'ComparativaHoverOverlaySvg';

const ComparativaTooltipOverlay = React.memo<{
  hoverStore: RadarHoverStore;
  catalogoActuaciones: ActuacionCatalogoItem[];
  series: ComparativaRadarSeriesItem[];
  ieSeries?: { label: string; tasaLogroPorActuacion: Record<number, number> };
}>(({ hoverStore, catalogoActuaciones, series, ieSeries }) => {
  const hoverState = useSyncExternalStore(
    hoverStore.subscribe,
    hoverStore.getState,
    hoverStore.getState
  );
  if (hoverState.source !== 'svg' || hoverState.order === null) return null;

  const act = catalogoActuaciones.find((a) => a.order === hoverState.order);
  if (!act) return null;

  return (
    <div
      role="tooltip"
      className="pointer-events-none absolute top-3 left-3 z-20 max-w-[340px] sm:max-w-[380px] rounded-xl bg-slate-900/95 px-3 py-2.5 text-white shadow-lg border border-slate-700/60"
    >
      <div className="text-[11px] font-bold text-slate-100 leading-snug mb-1.5 whitespace-normal break-words">
        Actuación N° {act.order}: {act.actuacion || act.pregunta}
      </div>
      <div className="flex flex-col gap-1">
        {series.map((ser) => {
          const val = ser.tasaLogroPorActuacion[act.order] ?? 0;
          return (
            <div key={`ctip-${ser.id}`} className="flex items-center justify-between gap-3 text-[11px]">
              <span className="inline-flex items-center gap-1.5 text-slate-200 truncate">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: ser.color }}
                />
                <span className="truncate">{ser.label}</span>
              </span>
              <span className="font-mono font-bold text-white shrink-0">
                {Number(val).toFixed(1)}%
              </span>
            </div>
          );
        })}
        {ieSeries && (
          <div className="flex items-center justify-between gap-3 text-[11px] pt-1 mt-0.5 border-t border-slate-700/60 text-slate-300">
            <span className="inline-flex items-center gap-1.5 truncate">
              <span className="w-2.5 border-t-2 border-dashed border-slate-400 shrink-0" />
              <span className="truncate">{ieSeries.label}</span>
            </span>
            <span className="font-mono font-bold shrink-0">
              {Number(ieSeries.tasaLogroPorActuacion[act.order] ?? 0).toFixed(1)}%
            </span>
          </div>
        )}
      </div>
    </div>
  );
});
ComparativaTooltipOverlay.displayName = 'ComparativaTooltipOverlay';

export const DirectorComparativaRadarChart: React.FC<DirectorComparativaRadarChartProps> = ({
  catalogoActuaciones,
  series,
  ieSeries,
  etapaLabel,
  seriesCountLabel,
  etapasEvaluadas,
  totalEtapasCount,
  categoriasHabilidades,
  noAutonomiaColor,
  aulaCategoriasStatsMap,
  nivelesActuacionGlobal: externalNiveles,
  hoverStore: externalHoverStore,
  categoriaStore: externalCategoriaStore,
  initialMode,
  rightContent,
  distribucionPorActuacionMap,
}) => {
  const { niveles: hookNiveles } = useNivelesActuacionesConfig();
  const nivelesActuacionGlobal = externalNiveles ?? hookNiveles;
  const internalCategoriaStore = useMemo(() => createCategoriaInteractionStore(), []);
  const categoriaStore = externalCategoriaStore ?? internalCategoriaStore;
  const internalHoverStore = useMemo(() => createRadarHoverStore(), []);
  const hoverStore = externalHoverStore ?? internalHoverStore;

  const [mode, setMode] = useState<'claro' | 'oscuro'>(() => {
    if (initialMode) return initialMode;
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem(COMPARATIVA_THEME_STORAGE_KEY);
      if (saved === 'claro' || saved === 'oscuro') return saved;
    }
    return 'claro';
  });
  const [ringMode, setRingMode] = useState<CategoriaRingMode>('acumulado');

  const handleModeChange = (next: 'claro' | 'oscuro') => {
    setMode(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(COMPARATIVA_THEME_STORAGE_KEY, next);
    }
  };

  const isDark = mode === 'oscuro';
  const autonomiaColor = useMemo(() => {
    const aut = nivelesActuacionGlobal?.find((n) => n.key === 'autonomia');
    return aut?.color || CATEGORIA_AUTONOMIA_COLOR;
  }, [nivelesActuacionGlobal]);

  const M = catalogoActuaciones.length;
  const SVG_SIZE = 600;
  const cx = SVG_SIZE / 2;
  const cy = SVG_SIZE / 2;
  const sliceAngle = M > 0 ? 360 / M : 360;

  const catActsGeometry = useMemo(
    () =>
      catalogoActuaciones.map((act, i) => ({
        act,
        startDeg: -90 + (i - 0.5) * sliceAngle,
        endDeg: -90 + (i + 0.5) * sliceAngle,
      })),
    [catalogoActuaciones, sliceAngle]
  );

  const hasCategoriaRing = useMemo(
    () =>
      Boolean(
        categoriasHabilidades &&
          categoriasHabilidades.length > 0 &&
          computeOuterCategoriaSectors(categoriasHabilidades, catActsGeometry).length > 0
      ),
    [categoriasHabilidades, catActsGeometry]
  );

  const R_outer = hasCategoriaRing ? (isDark ? 216 : 222) : isDark ? 228 : 230;
  const R_labels = hasCategoriaRing ? (isDark ? 242 : 244) : isDark ? 264 : 254;
  const rCatInner = isDark ? 266 : 264;
  const rCatOuter = isDark ? 322 : 320;
  const vbMin = hasCategoriaRing ? -32 : 0;
  const vbSize = hasCategoriaRing ? 664 : SVG_SIZE;
  const categoriaSubKey = 'director-comparativa-radar';

  const vertices = useMemo<VertexGeometryItem[]>(() => {
    if (M === 0) return [];
    return catalogoActuaciones.map((act, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / M;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      return {
        act,
        index: i,
        angle,
        cos,
        sin,
        spokeX: cx + R_outer * cos,
        spokeY: cy + R_outer * sin,
        labelX: cx + R_labels * cos,
        labelY: cy + R_labels * sin,
        badgeColor: COMP_DARK_BADGE_COLORS[i % COMP_DARK_BADGE_COLORS.length],
      };
    });
  }, [M, catalogoActuaciones, cx, cy, R_outer, R_labels]);

  const gridLevels = [0.2, 0.4, 0.6, 0.8, 1.0];

  const concentricPolygons = useMemo(
    () =>
      gridLevels.map((lvl) => {
        const r = lvl * R_outer;
        const pts = vertices
          .map((v) => `${(cx + r * v.cos).toFixed(1)},${(cy + r * v.sin).toFixed(1)}`)
          .join(' ');
        return { lvl, r, pts };
      }),
    [vertices, cx, cy, R_outer]
  );

  const seriesPolygons = useMemo<ComputedSeriesPolygon[]>(() => {
    return series.map((ser) => {
      const points = vertices.map(({ act, cos, sin }) => {
        const raw = ser.tasaLogroPorActuacion[act.order] ?? 0;
        const clamped = isDark
          ? Math.max(4, Math.min(100, raw))
          : Math.max(0, Math.min(100, raw));
        const r = (clamped / 100) * R_outer;
        return {
          x: cx + r * cos,
          y: cy + r * sin,
          tasa: raw,
          order: act.order,
        };
      });
      return {
        id: ser.id,
        label: ser.label,
        color: ser.color,
        points,
        pointsSvgString: points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
      };
    });
  }, [series, vertices, cx, cy, R_outer, isDark]);

  const iePolygon = useMemo(() => {
    if (!ieSeries || vertices.length === 0) return null;
    const points = vertices.map(({ act, cos, sin }) => {
      const raw = ieSeries.tasaLogroPorActuacion[act.order] ?? 0;
      const clamped = isDark
        ? Math.max(4, Math.min(100, raw))
        : Math.max(0, Math.min(100, raw));
      const r = (clamped / 100) * R_outer;
      return {
        x: cx + r * cos,
        y: cy + r * sin,
        tasa: raw,
        order: act.order,
      };
    });
    return {
      points,
      pointsSvgString: points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    };
  }, [ieSeries, vertices, cx, cy, R_outer, isDark]);

  const nivelesFooterItems = useMemo(() => {
    const tasaMap: Record<number, number> = {};
    if (ieSeries?.tasaLogroPorActuacion) {
      catalogoActuaciones.forEach((act) => {
        tasaMap[act.order] = ieSeries.tasaLogroPorActuacion[act.order] ?? 0;
      });
    } else if (series.length > 0) {
      catalogoActuaciones.forEach((act) => {
        const sum = series.reduce(
          (acc, s) => acc + (s.tasaLogroPorActuacion[act.order] ?? 0),
          0
        );
        tasaMap[act.order] = sum / series.length;
      });
    }
    return computeNivelesResumenFromDistribucion(
      catalogoActuaciones,
      distribucionPorActuacionMap,
      tasaMap,
      Math.max(1, etapasEvaluadas.length || totalEtapasCount),
      nivelesActuacionGlobal
    );
  }, [
    catalogoActuaciones,
    distribucionPorActuacionMap,
    ieSeries,
    series,
    totalEtapasCount,
    etapasEvaluadas.length,
    nivelesActuacionGlobal,
  ]);

  if (M === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/90 p-8 text-center text-slate-400">
        No hay habilidades configuradas para generar el gráfico comparativo.
      </div>
    );
  }

  const headerContent = (
    <div
      className={`w-full bg-gradient-to-r from-indigo-700 via-blue-700 to-purple-600 px-5 py-3.5 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-xs border-b border-indigo-800/20 shrink-0 ${
        rightContent ? 'rounded-2xl' : 'rounded-t-[23px]'
      }`}
    >
      <div className="flex flex-col gap-0.5 min-w-0">
        <div className="flex items-center gap-2">
          <span className="text-amber-300 text-base font-bold select-none">✦</span>
          <h3 className="text-sm sm:text-base font-bold text-white tracking-wide truncate">
            Comparativa Institucional · {M} habilidades
          </h3>
        </div>
        <p className="text-[11px] sm:text-xs text-blue-100 font-normal truncate">
          {etapaLabel} ·{' '}
          {seriesCountLabel ||
            `${series.length} ${series.length === 1 ? 'sección activa' : 'secciones activas'}`}
        </p>
      </div>

      <div className="flex items-center gap-2 flex-wrap shrink-0">
        <div
          className="inline-flex items-center p-0.5 bg-white/15 rounded-xl border border-white/25"
          role="group"
          aria-label="Conmutador de modo de radar comparativo"
        >
          <button
            type="button"
            onClick={() => handleModeChange('claro')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              !isDark
                ? 'bg-white text-indigo-800 shadow-2xs'
                : 'text-white/85 hover:text-white hover:bg-white/10'
            }`}
            title="Modo Claro: Polígono comparativo limpio"
          >
            <MdLightMode className="w-3.5 h-3.5 text-amber-400" />
            <span>Claro</span>
          </button>
          <button
            type="button"
            onClick={() => handleModeChange('oscuro')}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
              isDark
                ? 'bg-white text-indigo-800 shadow-2xs'
                : 'text-white/85 hover:text-white hover:bg-white/10'
            }`}
            title="Modo Oscuro: Diana circular con insignias perimetrales"
          >
            <MdDarkMode className="w-3.5 h-3.5" />
            <span>Oscuro</span>
          </button>
        </div>

        {hasCategoriaRing && (
          <>
            <CategoriaRingModeSwitch value={ringMode} onChange={setRingMode} variant="header" />
            <CategoriaFormulaInfoButton autonomiaColor={autonomiaColor} scopeMode="aula" />
          </>
        )}
      </div>
    </div>
  );

  const radarCardBody = (
    <div
      data-testid={rightContent ? undefined : 'director-comparativa-radar-container'}
      className={`flex flex-col items-center justify-between bg-white rounded-3xl border border-slate-200/90 w-full overflow-visible shadow-2xs ${
        hasCategoriaRing
          ? 'h-[620px] sm:h-[680px] md:h-[740px]'
          : 'h-[500px] sm:h-[560px]'
      } relative`}
    >
      {!rightContent && headerContent}

      <div
        className={`w-full flex items-center justify-center relative my-auto ${
          hasCategoriaRing
            ? 'h-[530px] sm:h-[580px] md:h-[640px] max-w-none p-1'
            : 'h-[410px] sm:h-[460px] max-w-[540px] p-2'
        }`}
      >
        <svg
          viewBox={`${vbMin} ${vbMin} ${vbSize} ${vbSize}`}
          data-testid={isDark ? 'director-comparativa-oscuro-svg' : 'director-comparativa-claro-svg'}
          className="h-full w-full max-h-full aspect-square overflow-visible"
        >
          <rect x={vbMin} y={vbMin} width={vbSize} height={vbSize} fill="#ffffff" rx="24" />

          <g className="comp-spokes">
            {vertices.map((item) => (
              <line
                key={`comp-spoke-${item.act.order}`}
                x1={cx}
                y1={cy}
                x2={item.spokeX}
                y2={item.spokeY}
                stroke="rgba(226, 232, 240, 0.9)"
                strokeWidth={1}
              />
            ))}
          </g>

          <g className="comp-grid">
            {isDark
              ? gridLevels.map((lvl) => (
                  <circle
                    key={`comp-circle-${lvl}`}
                    cx={cx}
                    cy={cy}
                    r={lvl * R_outer}
                    fill="none"
                    stroke={lvl === 1 ? '#64748b' : '#e2e8f0'}
                    strokeWidth={lvl === 1 ? 1.8 : 1}
                  />
                ))
              : concentricPolygons.map(({ lvl, pts }) => (
                  <polygon
                    key={`comp-poly-grid-${lvl}`}
                    points={pts}
                    fill="none"
                    stroke={lvl === 1 ? 'rgba(203, 213, 225, 0.95)' : 'rgba(226, 232, 240, 0.85)'}
                    strokeWidth={lvl === 1 ? 1.2 : 1}
                  />
                ))}
          </g>

          {iePolygon && (
            <g className="comp-ie-polygon">
              <polygon
                data-testid="comparativa-ie-polygon"
                points={iePolygon.pointsSvgString}
                fill="none"
                stroke="#475569"
                strokeWidth={2}
                strokeDasharray="5,5"
                strokeLinejoin="round"
              />
              {iePolygon.points.map((pt) => (
                <circle
                  key={`comp-ie-pt-${pt.order}`}
                  cx={pt.x}
                  cy={pt.y}
                  r={3.5}
                  fill="#475569"
                  stroke="#ffffff"
                  strokeWidth={1.2}
                  className="cursor-pointer"
                  onMouseEnter={() => hoverStore.setHovered(pt.order, 'svg')}
                  onMouseLeave={() => hoverStore.setHovered(null)}
                >
                  <title>{`${ieSeries?.label || 'Promedio I.E.'} - Actuación N° ${pt.order}: ${Number(pt.tasa).toFixed(1)}%`}</title>
                </circle>
              ))}
            </g>
          )}

          <g className="comp-series-polygons">
            {seriesPolygons.map((ser) => (
              <g key={`comp-ser-${ser.id}`}>
                <polygon
                  data-testid="comparativa-section-polygon"
                  data-section-id={ser.id}
                  points={ser.pointsSvgString}
                  fill={ser.color}
                  fillOpacity={isDark ? 0.22 : 0.12}
                  stroke={ser.color}
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                />
                {ser.points.map((pt) => (
                  <circle
                    key={`comp-pt-${ser.id}-${pt.order}`}
                    cx={pt.x}
                    cy={pt.y}
                    r={4}
                    fill={ser.color}
                    stroke="#ffffff"
                    strokeWidth={1.5}
                    className="cursor-pointer"
                    onMouseEnter={() => hoverStore.setHovered(pt.order, 'svg')}
                    onMouseLeave={() => hoverStore.setHovered(null)}
                  >
                    <title>{`${ser.label} - Actuación N° ${pt.order}: ${Number(pt.tasa).toFixed(1)}% de acierto`}</title>
                  </circle>
                ))}
              </g>
            ))}
          </g>

          <g className="comp-axis-ticks select-none pointer-events-none">
            {gridLevels.map((lvl) => {
              const yPos = cy - lvl * R_outer;
              const txt = isDark ? lvl.toFixed(1) : `${Math.round(lvl * 100)}%`;
              return (
                <g key={`comp-tick-${lvl}`}>
                  <rect
                    x={cx - 15}
                    y={yPos - 7}
                    width="30"
                    height="13"
                    rx="4"
                    fill="rgba(255, 255, 255, 0.95)"
                  />
                  <text
                    x={cx}
                    y={yPos + 3}
                    textAnchor="middle"
                    fill="#334155"
                    fontSize="9.5"
                    fontWeight="700"
                    fontFamily="sans-serif"
                  >
                    {txt}
                  </text>
                </g>
              );
            })}
          </g>

          <g className="comp-vertex-labels">
            {vertices.map((item) => (
              <g
                key={`comp-vlbl-${item.act.order}`}
                className="cursor-pointer"
                onMouseEnter={() => hoverStore.setHovered(item.act.order, 'svg')}
                onMouseLeave={() => hoverStore.setHovered(null)}
              >
                {isDark ? (
                  <circle
                    cx={item.labelX}
                    cy={item.labelY}
                    r={12}
                    fill={item.badgeColor}
                    stroke="#ffffff"
                    strokeWidth={1.6}
                  />
                ) : (
                  <circle cx={item.labelX} cy={item.labelY} r={12} fill="transparent" />
                )}
                <text
                  x={item.labelX}
                  y={item.labelY + (isDark ? 3.5 : 4)}
                  textAnchor="middle"
                  fill={isDark ? '#0f172a' : '#1e293b'}
                  fontSize={isDark ? (item.act.order > 99 ? '9' : '10') : '11'}
                  fontWeight="800"
                  fontFamily="sans-serif"
                  data-testid="comparativa-vertex-label"
                  className="select-none"
                >
                  {item.act.order}
                </text>
              </g>
            ))}
          </g>

          <ComparativaHoverOverlaySvg
            hoverStore={hoverStore}
            vertices={vertices}
            seriesPolygons={seriesPolygons}
            iePoints={iePolygon ? iePolygon.points : null}
            cx={cx}
            cy={cy}
            isDark={isDark}
          />

          {hasCategoriaRing && categoriasHabilidades && (
            <CategoriasOuterRingSvg
              cx={cx}
              cy={cy}
              rCatInner={rCatInner}
              rCatOuter={rCatOuter}
              actsGeometry={catActsGeometry}
              subKey={categoriaSubKey}
              categoriasHabilidades={categoriasHabilidades}
              etapasEvaluadas={etapasEvaluadas}
              totalEtapasCount={totalEtapasCount}
              statsByCategoryId={aulaCategoriasStatsMap}
              nivelesActuacionGlobal={nivelesActuacionGlobal}
              noAutonomiaColor={noAutonomiaColor}
              ringMode={ringMode}
              store={categoriaStore}
            />
          )}
        </svg>

        <ComparativaTooltipOverlay
          hoverStore={hoverStore}
          catalogoActuaciones={catalogoActuaciones}
          series={series}
          ieSeries={ieSeries}
        />
      </div>

      <div className="w-full py-2.5 px-4 border-t border-slate-200/80 bg-slate-50/70 rounded-b-[23px] flex items-center justify-between text-[11px] text-slate-600 font-semibold shrink-0">
        <span>Escala radial: <strong className="text-slate-800">0% a 100%</strong></span>
        <span>Vértices: <strong className="text-slate-800">1 a {M} habilidades</strong></span>
      </div>
    </div>
  );

  if (!rightContent) {
    return (
      <div className="w-full flex flex-col gap-4">
        {radarCardBody}
        <NivelesResumenFooterBar items={nivelesFooterItems} />
      </div>
    );
  }

  return (
    <div
      data-testid="director-comparativa-radar-container"
      className="w-full flex flex-col gap-5"
    >
      {headerContent}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start w-full">
        <div
          className={`${
            hasCategoriaRing ? 'xl:col-span-7' : 'xl:col-span-5'
          } flex flex-col items-center justify-center w-full`}
        >
          {radarCardBody}
        </div>
        <div
          className={`${
            hasCategoriaRing ? 'xl:col-span-5' : 'xl:col-span-7'
          } flex flex-col gap-3 w-full`}
        >
          {rightContent}
        </div>
      </div>
      <NivelesResumenFooterBar items={nivelesFooterItems} />
    </div>
  );
};
