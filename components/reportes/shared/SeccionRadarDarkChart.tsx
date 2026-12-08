import React, { useMemo, useState, useSyncExternalStore } from 'react';
import {
  MdCheck,
  MdSearch,
  MdClose,
  MdTrendingUp,
  MdTrendingDown,
  MdTrendingFlat,
  MdLayers,
  MdVisibility,
  MdVisibilityOff,
} from 'react-icons/md';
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
  computeOuterCategoriaSectors,
  createCategoriaInteractionStore,
  type CategoriaInteractionStore,
  type OuterCategoriaAutonomiaStats,
} from './CategoriasOuterRingSvg';
import {
  buildAulaPromedioGlobalEtapa,
  createRadarHoverStore,
  type AulaPromedioGlobalData,
  type RadarHoverStore,
  type SeccionDetalleAnalytics,
  type SeccionEtapaDetalle,
} from './seccionAnalyticsUtils';

export interface SeccionRadarDarkChartProps {
  catalogoActuaciones: ActuacionCatalogoItem[];
  seccionData?: SeccionDetalleAnalytics;
  etapasConfiguradas: { key: string; label: string; [k: string]: any }[];
  activeStages: Record<string, boolean>;
  seccionLabel?: string;
  onToggleStage?: (stageKey: string) => void;
  ieMetrica?: SeccionEtapaDetalle;
  headerSlot?: React.ReactNode;
  compact?: boolean;
  highlightedOrder?: number | null;
  onHoverOrder?: (order: number | null) => void;
  hoverStore?: RadarHoverStore;
  categoriaStore?: CategoriaInteractionStore;
  categoriasHabilidades?: CategoriaHabilidadRango[];
  noAutonomiaColor?: string;
  aulaCategoriasStatsMap?: Record<string, OuterCategoriaAutonomiaStats>;
  nivelesActuacionGlobal?: NivelActuacionItem[];
  showGlobalAverage?: boolean;
  onToggleGlobalAverage?: () => void;
  onlyGlobalAverage?: boolean;
  onToggleOnlyGlobal?: () => void;
  hideHeader?: boolean;
  ringMode?: CategoriaRingMode;
  onRingModeChange?: (mode: CategoriaRingMode) => void;
}

export type DirectorSeccionRadarDarkChartProps = SeccionRadarDarkChartProps;

export const EVALUACION_PALETTE: Record<string, { border: string; bg: string; dot: string; label: string }> = {
  edi: { border: '#2563eb', bg: 'rgba(37, 99, 235, 0.32)', dot: '#2563eb', label: 'EDI' },
  ep1: { border: '#f59e0b', bg: 'rgba(245, 158, 11, 0.32)', dot: '#f59e0b', label: 'EP1' },
  ep2: { border: '#10b981', bg: 'rgba(16, 185, 129, 0.32)', dot: '#10b981', label: 'EP2' },
  ep3: { border: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.32)', dot: '#8b5cf6', label: 'EP3' },
  es: { border: '#ec4899', bg: 'rgba(236, 72, 153, 0.32)', dot: '#ec4899', label: 'ES' },
};

export const getEvaluacionColor = (stageKey: string, idx: number = 0): { border: string; bg: string; dot: string } => {
  const k = (stageKey || '').toLowerCase();
  if (EVALUACION_PALETTE[k]) {
    return EVALUACION_PALETTE[k];
  }
  const fallback = [
    { border: '#2563eb', bg: 'rgba(37, 99, 235, 0.32)', dot: '#2563eb' },
    { border: '#f59e0b', bg: 'rgba(245, 158, 11, 0.32)', dot: '#f59e0b' },
    { border: '#10b981', bg: 'rgba(16, 185, 129, 0.32)', dot: '#10b981' },
    { border: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.32)', dot: '#8b5cf6' },
    { border: '#ec4899', bg: 'rgba(236, 72, 153, 0.32)', dot: '#ec4899' },
  ];
  return fallback[idx % fallback.length];
};

const PERIMETER_BADGE_COLORS = [
  '#ffcf33',
  '#ff499e',
  '#4ce0b3',
];

interface DarkPerimetroItem {
  act: ActuacionCatalogoItem;
  index: number;
  angle: number;
  spokeX: number;
  spokeY: number;
  badgeX: number;
  badgeY: number;
  badgeColor: string;
}

interface DarkPolygonPoint {
  x: number;
  y: number;
  tasa: number;
  order: number;
}

interface DarkStagePolygon {
  etapa: { key: string; label: string; [k: string]: any };
  colorCfg: { border: string; bg: string; dot: string };
  points: DarkPolygonPoint[];
  pointsSvgString: string;
}

const DarkRadarSvgHoverOverlay = React.memo<{
  hoverStore: RadarHoverStore;
  externalHighlightedOrder?: number | null;
  selectedOrder: number | null;
  perimetroItems: DarkPerimetroItem[];
  stagePolygons: DarkStagePolygon[];
  globalPoints: DarkPolygonPoint[] | null;
  cx: number;
  cy: number;
  compact: boolean;
}>(
  ({
    hoverStore,
    externalHighlightedOrder,
    selectedOrder,
    perimetroItems,
    stagePolygons,
    globalPoints,
    cx,
    cy,
    compact,
  }) => {
    const hoverState = useSyncExternalStore(
      hoverStore.subscribe,
      hoverStore.getState,
      hoverStore.getState
    );
    const focusOrder =
      externalHighlightedOrder !== undefined && externalHighlightedOrder !== null
        ? externalHighlightedOrder
        : hoverState.order ?? selectedOrder ?? null;

    if (focusOrder === null) return null;
    const item = perimetroItems.find((p) => p.act.order === focusOrder);
    if (!item) return null;

    const focusedGlobalPt = globalPoints?.find((pt) => pt.order === focusOrder);
    const ringR = compact ? 16 : 18;
    const ringStroke = compact ? '#3b82f6' : '#ffffff';
    const badgeR = compact ? 14 : 15.5;
    const ptR = compact ? 6 : 6.5;

    return (
      <g className="dark-radar-hover-overlay pointer-events-none" data-testid="dark-radar-hover-overlay">
        <line
          x1={cx}
          y1={cy}
          x2={item.spokeX}
          y2={item.spokeY}
          stroke="#64748b"
          strokeWidth={compact ? 1.6 : 1.5}
        />
        {stagePolygons.map(({ etapa, colorCfg, points }) => {
          const pt = points.find((p) => p.order === focusOrder);
          if (!pt) return null;
          return (
            <circle
              key={`ov-dark-pt-${etapa.key}-${pt.order}`}
              cx={pt.x}
              cy={pt.y}
              r={ptR}
              fill={colorCfg.border}
              stroke="#ffffff"
              strokeWidth={2}
            />
          );
        })}
        {focusedGlobalPt && (
          <circle
            cx={focusedGlobalPt.x}
            cy={focusedGlobalPt.y}
            r={ptR}
            fill="#0f172a"
            stroke="#ffffff"
            strokeWidth={2}
          />
        )}
        <circle
          cx={item.badgeX}
          cy={item.badgeY}
          r={ringR}
          fill="none"
          stroke={ringStroke}
          strokeWidth={2}
          strokeDasharray="3,3"
        />
        <circle
          cx={item.badgeX}
          cy={item.badgeY}
          r={badgeR}
          fill={item.badgeColor}
          stroke="#ffffff"
          strokeWidth={1.6}
        />
        <text
          x={item.badgeX}
          y={item.badgeY + (compact ? 3.5 : 4)}
          textAnchor="middle"
          fill="#0f172a"
          fontSize={item.act.order > 99 ? (compact ? '9' : '9.5') : compact ? '10' : '11'}
          fontWeight="800"
          fontFamily="sans-serif"
          className="select-none"
        >
          {item.act.order}
        </text>
      </g>
    );
  }
);
DarkRadarSvgHoverOverlay.displayName = 'DarkRadarSvgHoverOverlay';

const DarkCompactFooterFocusBar = React.memo<{
  hoverStore: RadarHoverStore;
  externalHighlightedOrder?: number | null;
  selectedOrder: number | null;
  catalogoActuaciones: ActuacionCatalogoItem[];
  visibleStageEtapas: { key: string; label: string; [k: string]: any }[];
  seccionData?: SeccionDetalleAnalytics;
  showGlobal: boolean;
  globalAverageData: AulaPromedioGlobalData | null;
  M: number;
}>(
  ({
    hoverStore,
    externalHighlightedOrder,
    selectedOrder,
    catalogoActuaciones,
    visibleStageEtapas,
    seccionData,
    showGlobal,
    globalAverageData,
    M,
  }) => {
    const hoverState = useSyncExternalStore(
      hoverStore.subscribe,
      hoverStore.getState,
      hoverStore.getState
    );
    const focusOrder =
      externalHighlightedOrder !== undefined && externalHighlightedOrder !== null
        ? externalHighlightedOrder
        : hoverState.order ?? selectedOrder ?? null;
    const activeFocusItem =
      focusOrder !== null
        ? catalogoActuaciones.find((a) => a.order === focusOrder) || null
        : null;

    if (!activeFocusItem) {
      return (
        <>
          <span>
            Escala: <strong className="text-slate-800">0% a 100%</strong>
          </span>
          <span>
            Vértices: <strong className="text-slate-800">1 a {M} habilidades</strong>
          </span>
        </>
      );
    }

    return (
      <div className="flex items-center justify-between w-full">
        <span className="truncate">
          N.° {activeFocusItem.order}:{' '}
          <strong className="text-slate-900">
            {activeFocusItem.actuacion?.slice(0, 24)}...
          </strong>
        </span>
        <span className="font-mono text-blue-600 font-bold shrink-0 ml-2">
          {visibleStageEtapas
            .map(
              (e) =>
                `${e.key.toUpperCase()}: ${
                  seccionData?.etapas[e.key]?.tasaLogroPorActuacion[activeFocusItem.order] ?? 0
                }%`
            )
            .join(' · ')}
          {showGlobal && globalAverageData && (
            <span className="text-slate-900">
              {visibleStageEtapas.length > 0 ? ' · ' : ''}GLOBAL:{' '}
              {globalAverageData.tasaLogroPorActuacion[activeFocusItem.order] ?? 0}%
            </span>
          )}
        </span>
      </div>
    );
  }
);
DarkCompactFooterFocusBar.displayName = 'DarkCompactFooterFocusBar';

export const SeccionRadarDarkChart: React.FC<SeccionRadarDarkChartProps> = ({
  catalogoActuaciones,
  seccionData,
  etapasConfiguradas,
  activeStages,
  seccionLabel = 'Salón',
  onToggleStage,
  ieMetrica,
  headerSlot,
  compact = false,
  highlightedOrder: externalHighlightedOrder,
  onHoverOrder,
  hoverStore: externalHoverStore,
  categoriaStore: externalCategoriaStore,
  categoriasHabilidades,
  noAutonomiaColor,
  aulaCategoriasStatsMap,
  nivelesActuacionGlobal: externalNivelesActuacionGlobal,
  showGlobalAverage,
  onToggleGlobalAverage,
  onlyGlobalAverage,
  onToggleOnlyGlobal,
  hideHeader = false,
  ringMode: externalRingMode,
  onRingModeChange,
}) => {
  const { niveles: hookNiveles } = useNivelesActuacionesConfig();
  const nivelesActuacionGlobal = externalNivelesActuacionGlobal ?? hookNiveles;
  const internalCategoriaStore = useMemo(() => createCategoriaInteractionStore(), []);
  const categoriaStore = externalCategoriaStore ?? internalCategoriaStore;
  const [internalRingMode, setInternalRingMode] = useState<CategoriaRingMode>('acumulado');
  const ringMode = externalRingMode ?? internalRingMode;
  const setRingMode = onRingModeChange ?? setInternalRingMode;
  const internalHoverStore = useMemo(() => createRadarHoverStore(), []);
  const hoverStore = externalHoverStore ?? internalHoverStore;
  const autonomiaColor = useMemo(() => {
    const aut = nivelesActuacionGlobal?.find((n) => n.key === 'autonomia');
    return aut?.color || CATEGORIA_AUTONOMIA_COLOR;
  }, [nivelesActuacionGlobal]);

  const [selectedOrder, setSelectedOrder] = useState<number | null>(null);
  const [showTable, setShowTable] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [internalShowGlobal, setInternalShowGlobal] = useState<boolean>(true);
  const [internalOnlyGlobal, setInternalOnlyGlobal] = useState<boolean>(true);

  const onlyGlobal = onlyGlobalAverage !== undefined ? onlyGlobalAverage : internalOnlyGlobal;
  const showGlobal =
    (showGlobalAverage !== undefined ? showGlobalAverage : internalShowGlobal) || onlyGlobal;

  const handleToggleOnlyGlobal = () => {
    if (onToggleOnlyGlobal) {
      onToggleOnlyGlobal();
    } else {
      setInternalOnlyGlobal((prev) => {
        const next = !prev;
        if (next) setInternalShowGlobal(true);
        return next;
      });
    }
  };

  const handleToggleGlobal = () => {
    if (onlyGlobal) {
      handleToggleOnlyGlobal();
      return;
    }
    if (onToggleGlobalAverage) {
      onToggleGlobalAverage();
    } else {
      setInternalShowGlobal((prev) => !prev);
    }
  };

  const activeEtapasList = useMemo(() => {
    return etapasConfiguradas.filter((e) => activeStages[e.key] ?? true);
  }, [etapasConfiguradas, activeStages]);

  const etapasParaGlobal = useMemo(() => {
    if (onlyGlobal) return etapasConfiguradas;
    return activeEtapasList.length > 0 ? activeEtapasList : etapasConfiguradas;
  }, [onlyGlobal, etapasConfiguradas, activeEtapasList]);

  const visibleStageEtapas = useMemo(
    () => (onlyGlobal ? [] : activeEtapasList),
    [onlyGlobal, activeEtapasList]
  );

  const M = catalogoActuaciones.length;

  const setHoveredOrder = (order: number | null) => {
    hoverStore.setHovered(order, 'svg');
    if (onHoverOrder) {
      onHoverOrder(order);
    }
  };

  const activeFocusOrder =
    externalHighlightedOrder !== undefined && externalHighlightedOrder !== null
      ? externalHighlightedOrder
      : selectedOrder ?? null;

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

  const SVG_SIZE = 600;
  const cx = SVG_SIZE / 2;
  const cy = SVG_SIZE / 2;
  const R_outer = hasCategoriaRing ? (compact ? 216 : 220) : (compact ? 228 : 236);
  const R_badges = hasCategoriaRing ? (compact ? 242 : 246) : (compact ? 264 : 272);
  const rCatInner = compact ? 266 : 268;
  const rCatOuter = compact ? 322 : 324;
  const vbMin = hasCategoriaRing ? -32 : 0;
  const vbSize = hasCategoriaRing ? 664 : SVG_SIZE;
  const categoriaSubKey = useMemo(
    () => `aula-dark-${seccionLabel}-${compact ? 'compact' : 'full'}`,
    [seccionLabel, compact]
  );

  const vertexAngles = useMemo(() => {
    if (M === 0) return [];
    return catalogoActuaciones.map((_, i) => -Math.PI / 2 + (2 * Math.PI * i) / M);
  }, [M, catalogoActuaciones]);

  const perimetroItems = useMemo(() => {
    return catalogoActuaciones.map((act, i) => {
      const angle = vertexAngles[i];
      const spokeX = cx + R_outer * Math.cos(angle);
      const spokeY = cy + R_outer * Math.sin(angle);
      const badgeX = cx + R_badges * Math.cos(angle);
      const badgeY = cy + R_badges * Math.sin(angle);
      const badgeColor = PERIMETER_BADGE_COLORS[i % PERIMETER_BADGE_COLORS.length];

      return {
        act,
        index: i,
        angle,
        spokeX,
        spokeY,
        badgeX,
        badgeY,
        badgeColor,
      };
    });
  }, [catalogoActuaciones, vertexAngles, cx, cy, R_outer, R_badges]);

  const stagePolygons = useMemo(() => {
    return visibleStageEtapas.map((etapa, idx) => {
      const metrica = seccionData?.etapas[etapa.key];
      const colorCfg = getEvaluacionColor(etapa.key, idx);

      const points = perimetroItems.map(({ act, angle }) => {
        const tasa = metrica?.tasaLogroPorActuacion[act.order] ?? 0;
        const val = Math.max(0.04, Math.min(1.0, tasa / 100));
        const r = val * R_outer;
        const x = cx + r * Math.cos(angle);
        const y = cy + r * Math.sin(angle);
        return { x, y, tasa, order: act.order };
      });

      const pointsSvgString = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

      return {
        etapa,
        colorCfg,
        metrica,
        points,
        pointsSvgString,
      };
    });
  }, [visibleStageEtapas, seccionData, perimetroItems, cx, cy, R_outer]);

  const globalAverageData = useMemo(
    () => buildAulaPromedioGlobalEtapa(catalogoActuaciones, seccionData, etapasParaGlobal),
    [catalogoActuaciones, seccionData, etapasParaGlobal]
  );

  const globalAveragePolygon = useMemo(() => {
    if (!globalAverageData || perimetroItems.length === 0) return null;
    const points = perimetroItems.map(({ act, angle }) => {
      const tasa = globalAverageData.tasaLogroPorActuacion[act.order] ?? 0;
      const val = Math.max(0.04, Math.min(1.0, tasa / 100));
      const r = val * R_outer;
      return {
        x: cx + r * Math.cos(angle),
        y: cy + r * Math.sin(angle),
        tasa,
        order: act.order,
      };
    });
    return {
      points,
      pointsSvgString: points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    };
  }, [globalAverageData, perimetroItems, cx, cy, R_outer]);

  const activeFocusItem = useMemo(() => {
    if (activeFocusOrder === null) return null;
    return catalogoActuaciones.find((a) => a.order === activeFocusOrder) || null;
  }, [activeFocusOrder, catalogoActuaciones]);

  const filteredActuaciones = useMemo(() => {
    if (!searchQuery.trim()) return catalogoActuaciones;
    const q = searchQuery.toLowerCase().trim();
    return catalogoActuaciones.filter((act) => {
      const txt = (act.actuacion || act.pregunta || '').toLowerCase();
      const num = String(act.order);
      return txt.includes(q) || num === q;
    });
  }, [catalogoActuaciones, searchQuery]);

  const momentosTexto = useMemo(() => {
    const count = etapasConfiguradas.length || activeEtapasList.length || 4;
    const NUM_PALABRAS: Record<number, string> = {
      1: 'Un momento',
      2: 'Dos momentos',
      3: 'Tres momentos',
      4: 'Cuatro momentos',
      5: 'Cinco momentos',
      6: 'Seis momentos',
    };
    return `${NUM_PALABRAS[count] || `${count} momentos`} de aprendizaje`;
  }, [etapasConfiguradas.length, activeEtapasList.length]);

  if (M === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200/90 p-8 text-center text-slate-400">
        No hay criterios de evaluación registrados para generar el gráfico radar.
      </div>
    );
  }

  const concentricLevels = [0.2, 0.4, 0.6, 0.8, 1.0];

  if (compact) {
    return (
      <div
        className={`bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-visible flex flex-col items-center justify-between w-full ${
          hasCategoriaRing
            ? 'h-[620px] sm:h-[680px] md:h-[740px]'
            : 'h-[560px] sm:h-[620px] md:h-[660px]'
        } relative`}
      >
        {!hideHeader && (
          <div className="w-full bg-gradient-to-r from-blue-700 via-indigo-600 to-purple-600 px-5 py-3.5 rounded-t-[23px] text-white flex items-center justify-between gap-2 shadow-xs border-b border-indigo-800/20 shrink-0">
            <div className="flex flex-col gap-0.5 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-amber-300 text-base font-bold select-none">✦</span>
                <h3 className="text-sm sm:text-base font-bold text-white tracking-wide truncate">
                  Radar del Aprendizaje · {M} habilidades
                </h3>
              </div>
              <p className="text-[11px] sm:text-xs text-blue-100 font-normal truncate">
                {momentosTexto}, {M} caminos de progreso. Selecciona un número para descubrir su historia.
              </p>
            </div>
            {hasCategoriaRing && (
              <div className="flex items-center gap-2 flex-wrap">
                <CategoriaRingModeSwitch value={ringMode} onChange={setRingMode} variant="header" />
                <CategoriaFormulaInfoButton autonomiaColor={autonomiaColor} scopeMode="aula" />
              </div>
            )}
          </div>
        )}

        <div
          className={`w-full flex items-center justify-center relative my-auto ${
            hasCategoriaRing
              ? 'h-[530px] sm:h-[580px] md:h-[640px] max-w-none p-1'
              : 'h-[470px] sm:h-[520px] md:h-[560px] max-w-[620px] p-2'
          }`}
        >
          <svg
            viewBox={`${vbMin} ${vbMin} ${vbSize} ${vbSize}`}
            data-testid="seccion-radar-oscuro-svg"
            className="h-full w-full max-h-full aspect-square overflow-visible"
          >
            <rect x={vbMin} y={vbMin} width={vbSize} height={vbSize} fill="#ffffff" rx="24" />

            <g className="spokes">
              {perimetroItems.map((item) => (
                <line
                  key={`spoke-c-${item.act.order}`}
                  x1={cx}
                  y1={cy}
                  x2={item.spokeX}
                  y2={item.spokeY}
                  stroke="#e2e8f0"
                  strokeWidth={1}
                />
              ))}
            </g>

            <g className="concentric-circles">
              {concentricLevels.map((lvl) => {
                const r = lvl * R_outer;
                return (
                  <circle
                    key={`circle-lvl-c-${lvl}`}
                    cx={cx}
                    cy={cy}
                    r={r}
                    fill="none"
                    stroke={lvl === 1.0 ? '#64748b' : '#e2e8f0'}
                    strokeWidth={lvl === 1.0 ? 1.8 : 1}
                  />
                );
              })}
            </g>

            <g className="axis-labels select-none pointer-events-none">
              <text
                x={cx}
                y={cy + 13}
                textAnchor="middle"
                fill="#64748b"
                fontSize="10"
                fontWeight="600"
                fontFamily="sans-serif"
              >
                0.0
              </text>
              {concentricLevels.map((lvl) => {
                const yPos = cy - lvl * R_outer;
                return (
                  <g key={`lbl-txt-c-${lvl}`}>
                    <rect
                      x={cx - 13}
                      y={yPos - 11}
                      width="26"
                      height="11"
                      rx="3"
                      fill="#ffffff"
                      stroke="#e2e8f0"
                      strokeWidth="0.8"
                    />
                    <text
                      x={cx}
                      y={yPos - 2}
                      textAnchor="middle"
                      fill="#334155"
                      fontSize="9.5"
                      fontWeight="700"
                      fontFamily="sans-serif"
                    >
                      {lvl.toFixed(1)}
                    </text>
                  </g>
                );
              })}
            </g>

            <g className="evaluation-polygons">
                {stagePolygons.map(({ etapa, colorCfg, pointsSvgString, points }) => (
                  <g key={`poly-group-c-${etapa.key}`}>
                    <polygon
                      data-testid="radar-oscuro-stage-polygon"
                      data-stage-key={etapa.key}
                      points={pointsSvgString}
                      fill={colorCfg.border}
                      fillOpacity={0.22}
                      stroke={colorCfg.border}
                      strokeWidth={2.4}
                      strokeLinejoin="round"
                    />
                  {points.map((pt) => (
                    <circle
                      key={`pt-c-${etapa.key}-${pt.order}`}
                      cx={pt.x}
                      cy={pt.y}
                      r={3.8}
                      fill={colorCfg.border}
                      stroke="#ffffff"
                      strokeWidth={1.4}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredOrder(pt.order)}
                      onMouseLeave={() => setHoveredOrder(null)}
                      onClick={() => setSelectedOrder((prev) => (prev === pt.order ? null : pt.order))}
                    >
                      <title>{`${etapa.label} - Pregunta N° ${pt.order}: ${pt.tasa}% de acierto`}</title>
                    </circle>
                  ))}
                </g>
              ))}
              {showGlobal && globalAveragePolygon && (
                <g className="global-average-polygon-compact">
                  <polygon
                    data-testid="radar-oscuro-global-polygon"
                    points={globalAveragePolygon.pointsSvgString}
                    fill="rgba(15, 23, 42, 0.05)"
                    stroke="#0f172a"
                    strokeWidth={2.5}
                    strokeDasharray="6,3"
                    strokeLinejoin="round"
                  />
                  {globalAveragePolygon.points.map((pt) => (
                    <circle
                      key={`pt-c-global-${pt.order}`}
                      cx={pt.x}
                      cy={pt.y}
                      r={3.8}
                      fill="#0f172a"
                      stroke="#ffffff"
                      strokeWidth={1.4}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredOrder(pt.order)}
                      onMouseLeave={() => setHoveredOrder(null)}
                      onClick={() =>
                        setSelectedOrder((prev) => (prev === pt.order ? null : pt.order))
                      }
                    >
                      <title>{`Promedio Global (Aula) - Pregunta N° ${pt.order}: ${pt.tasa}% de acierto`}</title>
                    </circle>
                  ))}
                </g>
              )}
            </g>

            <g className="perimeter-badges">
              {perimetroItems.map((item) => (
                <g
                  key={`badge-c-${item.act.order}`}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredOrder(item.act.order)}
                  onMouseLeave={() => setHoveredOrder(null)}
                  onClick={() => setSelectedOrder((prev) => (prev === item.act.order ? null : item.act.order))}
                >
                  <circle
                    cx={item.badgeX}
                    cy={item.badgeY}
                    r={12}
                    fill={item.badgeColor}
                    stroke="#ffffff"
                    strokeWidth={1.6}
                  />
                  <text
                    x={item.badgeX}
                    y={item.badgeY + 3.5}
                    textAnchor="middle"
                    fill="#0f172a"
                    fontSize={item.act.order > 99 ? '9' : '10'}
                    fontWeight="800"
                    fontFamily="sans-serif"
                    className="select-none pointer-events-none"
                  >
                    {item.act.order}
                  </text>
                </g>
              ))}
            </g>

            <DarkRadarSvgHoverOverlay
              hoverStore={hoverStore}
              externalHighlightedOrder={externalHighlightedOrder}
              selectedOrder={selectedOrder}
              perimetroItems={perimetroItems}
              stagePolygons={stagePolygons}
              globalPoints={showGlobal && globalAveragePolygon ? globalAveragePolygon.points : null}
              cx={cx}
              cy={cy}
              compact={true}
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
                etapasEvaluadas={etapasParaGlobal}
                totalEtapasCount={etapasConfiguradas.length}
                statsByCategoryId={aulaCategoriasStatsMap}
                nivelesActuacionGlobal={nivelesActuacionGlobal}
                noAutonomiaColor={noAutonomiaColor}
                ringMode={ringMode}
                store={categoriaStore}
              />
            )}
          </svg>
        </div>

        <div className="w-full py-2.5 px-4 border-t border-slate-200/80 bg-slate-50/70 rounded-b-[23px] flex items-center justify-between text-[11px] text-slate-600 font-semibold shrink-0">
          <DarkCompactFooterFocusBar
            hoverStore={hoverStore}
            externalHighlightedOrder={externalHighlightedOrder}
            selectedOrder={selectedOrder}
            catalogoActuaciones={catalogoActuaciones}
            visibleStageEtapas={visibleStageEtapas}
            seccionData={seccionData}
            showGlobal={showGlobal}
            globalAverageData={globalAverageData}
            M={M}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-slate-200/90 shadow-xl p-4 sm:p-6 text-slate-900 flex flex-col gap-4 w-full transition-all">
      <div className="flex flex-col gap-3 pb-3 border-b border-slate-100">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-4 bg-gradient-to-b from-blue-600 to-indigo-600 rounded-xs shadow-xs" />
            <div>
              <h4 className="text-sm sm:text-base font-extrabold text-slate-900 tracking-wide">
                Radar Circular Estelar de Competencias • {seccionLabel}
              </h4>
              <p className="text-[11px] text-slate-500 font-medium">
                Diseño circular concéntrico con halo de habilidades perimetrales (1 a {M})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {headerSlot}
            {hasCategoriaRing && (
              <div className="flex items-center gap-2 flex-wrap">
                <CategoriaRingModeSwitch value={ringMode} onChange={setRingMode} variant="header" />
                <CategoriaFormulaInfoButton autonomiaColor={autonomiaColor} scopeMode="aula" />
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowTable((prev) => !prev)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 transition-colors cursor-pointer shadow-xs"
              title={showTable ? 'Ocultar tabla de habilidades' : 'Ver tabla de habilidades'}
            >
              {showTable ? <MdVisibilityOff className="w-4 h-4" /> : <MdVisibility className="w-4 h-4" />}
              <span>{showTable ? 'Ocultar Tabla' : 'Ver Tabla'}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-center gap-3 sm:gap-4 flex-wrap pt-1 select-none">
          {etapasConfiguradas.map((etapa, idx) => {
            const isChecked = (activeStages[etapa.key] ?? true) && !onlyGlobal;
            const colorCfg = getEvaluacionColor(etapa.key, idx);
            const metrica = seccionData?.etapas[etapa.key];

            return (
              <button
                key={`dark-radar-stage-${etapa.key}`}
                type="button"
                onClick={() => {
                  if (onlyGlobal) {
                    handleToggleOnlyGlobal();
                    if (!(activeStages[etapa.key] ?? true) && onToggleStage) {
                      onToggleStage(etapa.key);
                    }
                  } else if (onToggleStage) {
                    onToggleStage(etapa.key);
                  }
                }}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all cursor-pointer shadow-xs ${
                  isChecked
                    ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50'
                    : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600'
                }`}
                title={
                  onlyGlobal
                    ? `Salir de Solo Global y mostrar ${etapa.label}`
                    : `Alternar ${etapa.label}`
                }
              >
                <span
                  className={`w-4 h-4 rounded-md flex items-center justify-center transition-all ${
                    isChecked
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'border border-slate-300 bg-transparent'
                  }`}
                >
                  {isChecked && <MdCheck className="w-3.5 h-3.5 stroke-[1]" />}
                </span>

                <span
                  className="w-3 h-3 rounded-full shrink-0 shadow-xs ring-1 ring-slate-300"
                  style={{ backgroundColor: colorCfg.border }}
                />

                <span className="text-xs font-bold tracking-wide">
                  {etapa.label}
                </span>

                {metrica && (
                  <span className="text-[11px] text-slate-500 font-mono font-bold">
                    ({metrica.promedioPorcentaje || 0}%)
                  </span>
                )}
              </button>
            );
          })}
          {globalAverageData && (
            <>
              <button
                type="button"
                data-testid="toggle-promedio-global-dark-btn"
                onClick={handleToggleGlobal}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border transition-all cursor-pointer shadow-xs ${
                  showGlobal
                    ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                    : 'bg-slate-50 border-slate-200 text-slate-400 hover:text-slate-600'
                }`}
                title="Alternar Promedio Global del aula"
              >
                <span
                  className={`w-4 h-4 rounded-md flex items-center justify-center transition-all ${
                    showGlobal
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'border border-slate-300 bg-transparent'
                  }`}
                >
                  {showGlobal && <MdCheck className="w-3.5 h-3.5 stroke-[1]" />}
                </span>
                <span
                  className="w-3.5 border-t-2 border-dashed shrink-0"
                  style={{ borderColor: showGlobal ? '#ffffff' : '#64748b' }}
                />
                <span className="text-xs font-bold tracking-wide">Promedio Global</span>
                <span
                  className={`text-[11px] font-mono font-bold ${
                    showGlobal ? 'text-slate-200' : 'text-slate-500'
                  }`}
                >
                  ({globalAverageData.promedioPorcentaje}%)
                </span>
              </button>
              <button
                type="button"
                data-testid="toggle-solo-global-dark-btn"
                onClick={handleToggleOnlyGlobal}
                aria-pressed={onlyGlobal}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shadow-xs ${
                  onlyGlobal
                    ? 'bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700'
                    : 'bg-white border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
                title="Ocultar etapas individuales y mostrar únicamente el Promedio Global con las categorías globales"
              >
                <span>Solo Global</span>
              </button>
            </>
          )}
        </div>
      </div>

      <div className={`grid grid-cols-1 ${showTable ? 'xl:grid-cols-12' : ''} gap-6 items-start w-full`}>
        <div className={`${showTable ? 'xl:col-span-7 2xl:col-span-7' : 'w-full'} flex flex-col items-center justify-center relative`}>
          <div
            className={`w-full ${
              hasCategoriaRing ? 'max-w-[700px]' : 'max-w-[620px]'
            } aspect-square flex items-center justify-center relative`}
          >
            <svg
              viewBox={`${vbMin} ${vbMin} ${vbSize} ${vbSize}`}
              data-testid="seccion-radar-oscuro-svg"
              className="w-full h-full overflow-visible"
            >
              <rect x={vbMin} y={vbMin} width={vbSize} height={vbSize} fill="#ffffff" rx="32" />

              <g className="spokes">
                {perimetroItems.map((item) => (
                  <line
                    key={`spoke-${item.act.order}`}
                    x1={cx}
                    y1={cy}
                    x2={item.spokeX}
                    y2={item.spokeY}
                    stroke="#e2e8f0"
                    strokeWidth={0.9}
                  />
                ))}
              </g>

              <g className="concentric-circles">
                {concentricLevels.map((lvl) => {
                  const r = lvl * R_outer;
                  return (
                    <circle
                      key={`circle-lvl-${lvl}`}
                      cx={cx}
                      cy={cy}
                      r={r}
                      fill="none"
                      stroke={lvl === 1.0 ? '#64748b' : '#e2e8f0'}
                      strokeWidth={lvl === 1.0 ? 1.8 : 1}
                    />
                  );
                })}
              </g>

              <g className="axis-labels select-none pointer-events-none">
                <text
                  x={cx}
                  y={cy + 13}
                  textAnchor="middle"
                  fill="#64748b"
                  fontSize="10"
                  fontWeight="600"
                  fontFamily="sans-serif"
                >
                  0.0
                </text>
                {concentricLevels.map((lvl) => {
                  const yPos = cy - lvl * R_outer;
                  return (
                    <g key={`lbl-txt-${lvl}`}>
                      <rect
                        x={cx - 14}
                        y={yPos - 12}
                        width="28"
                        height="12"
                        rx="4"
                        fill="#ffffff"
                        stroke="#e2e8f0"
                        strokeWidth="0.8"
                      />
                      <text
                        x={cx}
                        y={yPos - 2}
                        textAnchor="middle"
                        fill="#334155"
                        fontSize="10.5"
                        fontWeight="700"
                        fontFamily="sans-serif"
                      >
                        {lvl.toFixed(1)}
                      </text>
                    </g>
                  );
                })}
              </g>

              <g className="evaluation-polygons">
                {stagePolygons.map(({ etapa, colorCfg, pointsSvgString, points }) => (
                  <g key={`poly-group-${etapa.key}`}>
                    <polygon
                      data-testid="radar-oscuro-stage-polygon"
                      data-stage-key={etapa.key}
                      points={pointsSvgString}
                      fill={colorCfg.border}
                      fillOpacity={0.28}
                      stroke={colorCfg.border}
                      strokeWidth={2.4}
                      strokeLinejoin="round"
                    />

                    {points.map((pt) => (
                      <circle
                        key={`pt-${etapa.key}-${pt.order}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={4}
                        fill={colorCfg.border}
                        stroke="#ffffff"
                        strokeWidth={1.5}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredOrder(pt.order)}
                        onMouseLeave={() => setHoveredOrder(null)}
                        onClick={() => setSelectedOrder((prev) => (prev === pt.order ? null : pt.order))}
                      >
                        <title>{`${etapa.label} - Pregunta N° ${pt.order}: ${pt.tasa}% de acierto`}</title>
                      </circle>
                    ))}
                  </g>
                ))}
                {showGlobal && globalAveragePolygon && (
                  <g className="global-average-polygon-full">
                    <polygon
                      data-testid="radar-oscuro-global-polygon"
                      points={globalAveragePolygon.pointsSvgString}
                      fill="rgba(15, 23, 42, 0.05)"
                      stroke="#0f172a"
                      strokeWidth={2.5}
                      strokeDasharray="6,3"
                      strokeLinejoin="round"
                    />
                    {globalAveragePolygon.points.map((pt) => (
                      <circle
                        key={`pt-global-${pt.order}`}
                        cx={pt.x}
                        cy={pt.y}
                        r={4}
                        fill="#0f172a"
                        stroke="#ffffff"
                        strokeWidth={1.5}
                        className="cursor-pointer"
                        onMouseEnter={() => setHoveredOrder(pt.order)}
                        onMouseLeave={() => setHoveredOrder(null)}
                        onClick={() =>
                          setSelectedOrder((prev) => (prev === pt.order ? null : pt.order))
                        }
                      >
                        <title>{`Promedio Global (Aula) - Pregunta N° ${pt.order}: ${pt.tasa}% de acierto`}</title>
                      </circle>
                    ))}
                  </g>
                )}
              </g>

              <g className="perimeter-badges">
                {perimetroItems.map((item) => (
                  <g
                    key={`badge-${item.act.order}`}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredOrder(item.act.order)}
                    onMouseLeave={() => setHoveredOrder(null)}
                    onClick={() => setSelectedOrder((prev) => (prev === item.act.order ? null : item.act.order))}
                  >
                    <circle
                      cx={item.badgeX}
                      cy={item.badgeY}
                      r={13.5}
                      fill={item.badgeColor}
                      stroke="#ffffff"
                      strokeWidth={1.5}
                    />

                    <text
                      x={item.badgeX}
                      y={item.badgeY + 4}
                      textAnchor="middle"
                      fill="#0f172a"
                      fontSize={item.act.order > 99 ? '9.5' : '11'}
                      fontWeight="800"
                      fontFamily="sans-serif"
                      className="select-none pointer-events-none"
                    >
                      {item.act.order}
                    </text>
                  </g>
                ))}
              </g>

              <DarkRadarSvgHoverOverlay
                hoverStore={hoverStore}
                externalHighlightedOrder={externalHighlightedOrder}
                selectedOrder={selectedOrder}
                perimetroItems={perimetroItems}
                stagePolygons={stagePolygons}
                globalPoints={showGlobal && globalAveragePolygon ? globalAveragePolygon.points : null}
                cx={cx}
                cy={cy}
                compact={false}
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
                  etapasEvaluadas={etapasParaGlobal}
                  totalEtapasCount={etapasConfiguradas.length}
                  statsByCategoryId={aulaCategoriasStatsMap}
                  nivelesActuacionGlobal={nivelesActuacionGlobal}
                  noAutonomiaColor={noAutonomiaColor}
                  ringMode={ringMode}
                  store={categoriaStore}
                />
              )}
            </svg>
          </div>

          {activeFocusItem && (
            <div className="w-full max-w-[560px] bg-purple-950/90 backdrop-blur-md rounded-2xl border border-purple-500/40 p-4 shadow-xl mt-2 animate-fadeIn flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2 border-b border-purple-800/60 pb-2">
                <div className="flex items-center gap-2">
                  <span
                    className="w-6 h-6 rounded-full flex items-center justify-center font-black text-xs text-slate-900"
                    style={{
                      backgroundColor:
                        PERIMETER_BADGE_COLORS[(activeFocusItem.order - 1) % PERIMETER_BADGE_COLORS.length],
                    }}
                  >
                    {activeFocusItem.order}
                  </span>
                  <span className="text-xs font-bold text-white whitespace-normal break-words">
                    {activeFocusItem.actuacion || `Actuación N° ${activeFocusItem.order}`}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrder(null);
                    setHoveredOrder(null);
                  }}
                  className="p-1 text-purple-300 hover:text-white rounded-lg hover:bg-purple-900/60"
                  title="Cerrar detalle"
                >
                  <MdClose className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 text-xs">
                {visibleStageEtapas.map((etapa, idx) => {
                  const metrica = seccionData?.etapas[etapa.key];
                  const colorCfg = getEvaluacionColor(etapa.key, idx);
                  const tasa = metrica?.tasaLogroPorActuacion[activeFocusItem.order] ?? 0;

                  return (
                    <div
                      key={`hud-et-${etapa.key}`}
                      className="bg-purple-900/40 border border-purple-700/30 rounded-xl p-2 flex flex-col gap-0.5"
                    >
                      <div className="flex items-center gap-1.5 text-[11px] text-purple-200">
                        <span className="w-2 h-2 rounded-full" style={{ backgroundColor: colorCfg.border }} />
                        <span className="font-semibold truncate">{etapa.label}</span>
                      </div>
                      <span className="text-base font-black text-white">{tasa}%</span>
                    </div>
                  );
                })}
                {showGlobal && globalAverageData && (
                  <div className="bg-slate-900/70 border border-slate-400/40 rounded-xl p-2 flex flex-col gap-0.5">
                    <div className="flex items-center gap-1.5 text-[11px] text-slate-200">
                      <span className="w-3 border-t-2 border-dashed border-white shrink-0" />
                      <span className="font-semibold truncate">Promedio Global</span>
                    </div>
                    <span className="text-base font-black text-white">
                      {globalAverageData.tasaLogroPorActuacion[activeFocusItem.order] ?? 0}%
                    </span>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {showTable && (
          <div className="xl:col-span-5 2xl:col-span-5 flex flex-col gap-3 w-full bg-purple-950/40 rounded-2xl border border-purple-800/40 p-4 shadow-xl animate-fadeIn">
            <div className="flex items-center justify-between pb-2 border-b border-purple-800/40">
              <h5 className="text-xs font-extrabold text-white uppercase tracking-wider">
                Desglose de Habilidades ({catalogoActuaciones.length})
              </h5>
              <span className="text-[11px] text-purple-300 font-medium">
                {onlyGlobal
                  ? 'Vista Solo Promedio Global'
                  : `${visibleStageEtapas.length} evaluaciones activas`}
              </span>
            </div>

            <div className="relative w-full">
              <MdSearch className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-purple-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por número o descripción..."
                className="w-full pl-9 pr-8 py-1.5 text-xs rounded-xl border border-purple-700/50 bg-purple-900/30 text-white placeholder-purple-300/40 focus:outline-none focus:ring-2 focus:ring-pink-500/40 shadow-xs"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-purple-400 hover:text-white p-0.5"
                >
                  <MdClose className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="max-h-[460px] overflow-y-auto space-y-1.5 pr-1">
              {filteredActuaciones.map((act) => {
                const isSelected = activeFocusOrder === act.order;
                const badgeColor = PERIMETER_BADGE_COLORS[(act.order - 1) % PERIMETER_BADGE_COLORS.length];

                return (
                  <div
                    key={`dark-row-act-${act.order}`}
                    onClick={() => setSelectedOrder((prev) => (prev === act.order ? null : act.order))}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer flex flex-col gap-1.5 ${
                      isSelected
                        ? 'bg-purple-900/80 border-pink-400/60 shadow-md ring-1 ring-pink-400/30'
                        : 'bg-purple-950/50 border-purple-800/30 hover:bg-purple-900/40 text-purple-100'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      <span
                        className="w-5 h-5 rounded-full flex items-center justify-center font-black text-[11px] text-slate-900 shrink-0 mt-0.5"
                        style={{ backgroundColor: badgeColor }}
                      >
                        {act.order}
                      </span>
                      <span className="text-xs font-semibold leading-tight line-clamp-2">
                        {act.actuacion}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 pt-1 border-t border-purple-800/30 text-[11px] flex-wrap">
                      {visibleStageEtapas.map((et, idx) => {
                        const tasa = seccionData?.etapas[et.key]?.tasaLogroPorActuacion[act.order] ?? 0;
                        const colorCfg = getEvaluacionColor(et.key, idx);

                        return (
                          <span key={`dr-et-${act.order}-${et.key}`} className="inline-flex items-center gap-1 font-mono">
                            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: colorCfg.border }} />
                            <span className="text-purple-300 font-semibold">{et.key.toUpperCase()}:</span>
                            <strong className="text-white font-bold">{tasa}%</strong>
                          </span>
                        );
                      })}
                      {showGlobal && globalAverageData && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <span className="w-2.5 border-t-2 border-dashed border-white" />
                          <span className="text-slate-300 font-semibold">GLOBAL:</span>
                          <strong className="text-white font-bold">
                            {globalAverageData.tasaLogroPorActuacion[act.order] ?? 0}%
                          </strong>
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export const DirectorSeccionRadarDarkChart = SeccionRadarDarkChart;
