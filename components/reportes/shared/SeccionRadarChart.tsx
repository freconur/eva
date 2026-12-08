import React, { useMemo, useRef, useState, useSyncExternalStore } from 'react';
import {
  MdTrendingUp,
  MdTrendingDown,
  MdTrendingFlat,
  MdLayers,
  MdLightMode,
  MdDarkMode,
} from 'react-icons/md';
import { TbChartRadar } from 'react-icons/tb';
import type {
  ActuacionCatalogoItem,
  EstudianteEvolutivo,
} from '@/components/reportes/estudiante/useDocenteEvolucionEstudiantes';
import {
  useNivelesActuacionesConfig,
  determinarNivelActuacion,
} from '@/features/hooks/useNivelesActuacionesConfig';
import type { CategoriaHabilidadRango } from '@/features/types/types';
import {
  CATEGORIA_AUTONOMIA_COLOR,
  CategoriaFormulaInfoButton,
  CategoriaRingMode,
  CategoriaRingModeSwitch,
  CategoriasOuterRingSvg,
  CategoriasResumenPanel,
  NivelesResumenFooterBar,
  computeNivelesResumenFromDistribucion,
  computeOuterCategoriaSectors,
  createCategoriaInteractionStore,
  useHoverTableAutoScroll,
} from './CategoriasOuterRingSvg';
import {
  buildAulaCategoriasStatsMap,
  buildAulaPromedioGlobalEtapa,
  createRadarHoverStore,
  type AulaPromedioGlobalData,
  type RadarHoverStore,
  type SeccionDetalleAnalytics,
  type SeccionEtapaDetalle,
} from './seccionAnalyticsUtils';
import { SeccionRadarDarkChart } from './SeccionRadarDarkChart';

export interface SeccionRadarChartProps {
  catalogoActuaciones: ActuacionCatalogoItem[];
  seccionData?: SeccionDetalleAnalytics;
  estudiantes?: EstudianteEvolutivo[];
  etapasConfiguradas: { key: string; label: string; [k: string]: any }[];
  activeStages: Record<string, boolean>;
  seccionLabel?: string;
  ieMetrica?: SeccionEtapaDetalle;
  variant?: 'claro' | 'oscuro' | 'clasico' | 'circular_dark';
  onVariantChange?: (variant: 'claro' | 'oscuro') => void;
  onToggleStage?: (stageKey: string) => void;
  categoriasHabilidades?: CategoriaHabilidadRango[];
  noAutonomiaColor?: string;
}

export type DirectorSeccionRadarChartProps = SeccionRadarChartProps;

interface ClaroVertexItem {
  act: ActuacionCatalogoItem;
  index: number;
  angle: number;
  cos: number;
  sin: number;
  spokeX: number;
  spokeY: number;
  labelX: number;
  labelY: number;
}

interface ClaroPolygonPoint {
  x: number;
  y: number;
  tasa: number;
  order: number;
}

interface ClaroStagePolygon {
  etapa: { key: string; label: string; [k: string]: any };
  color: { border: string; bg: string; dot: string; label: string };
  points: ClaroPolygonPoint[];
  pointsSvgString: string;
}

const ClaroRadarSvgHoverOverlay = React.memo<{
  hoverStore: RadarHoverStore;
  claroVertexItems: ClaroVertexItem[];
  claroStagePolygons: ClaroStagePolygon[];
  claroGlobalPoints: ClaroPolygonPoint[] | null;
  cxClaro: number;
  cyClaro: number;
}>(({ hoverStore, claroVertexItems, claroStagePolygons, claroGlobalPoints, cxClaro, cyClaro }) => {
  const hoverState = useSyncExternalStore(
    hoverStore.subscribe,
    hoverStore.getState,
    hoverStore.getState
  );
  if (hoverState.order === null) return null;

  const focusedVertex = claroVertexItems.find((v) => v.act.order === hoverState.order);
  if (!focusedVertex) return null;

  const focusedGlobalPt = claroGlobalPoints?.find((pt) => pt.order === hoverState.order);

  return (
    <g className="claro-hover-overlay pointer-events-none" data-testid="claro-radar-hover-overlay">
      <line
        x1={cxClaro}
        y1={cyClaro}
        x2={focusedVertex.spokeX}
        y2={focusedVertex.spokeY}
        stroke="#64748b"
        strokeWidth={1.8}
      />
      {claroStagePolygons.map(({ etapa, color, points }) => {
        const pt = points.find((p) => p.order === hoverState.order);
        if (!pt) return null;
        return (
          <circle
            key={`ov-pt-${etapa.key}-${pt.order}`}
            cx={pt.x}
            cy={pt.y}
            r={6.5}
            fill={color.border}
            stroke="#ffffff"
            strokeWidth={1.8}
          />
        );
      })}
      {focusedGlobalPt && (
        <circle
          cx={focusedGlobalPt.x}
          cy={focusedGlobalPt.y}
          r={6}
          fill="#0f172a"
          stroke="#ffffff"
          strokeWidth={1.8}
        />
      )}
      <circle
        cx={focusedVertex.labelX}
        cy={focusedVertex.labelY}
        r={13}
        fill="#eff6ff"
        stroke="#2563eb"
        strokeWidth={1.5}
      />
      <text
        x={focusedVertex.labelX}
        y={focusedVertex.labelY + 4}
        textAnchor="middle"
        fill="#1d4ed8"
        fontSize="11"
        fontWeight="800"
        fontFamily="sans-serif"
        className="select-none"
      >
        {focusedVertex.act.order}
      </text>
    </g>
  );
});
ClaroRadarSvgHoverOverlay.displayName = 'ClaroRadarSvgHoverOverlay';

const ClaroRadarTooltipOverlay = React.memo<{
  hoverStore: RadarHoverStore;
  catalogoActuaciones: ActuacionCatalogoItem[];
  visibleStageEtapas: { key: string; label: string; [k: string]: any }[];
  seccionData?: SeccionDetalleAnalytics;
  effectiveShowGlobal: boolean;
  globalAverageData: AulaPromedioGlobalData | null;
  ieMetrica?: SeccionEtapaDetalle;
}>(
  ({
    hoverStore,
    catalogoActuaciones,
    visibleStageEtapas,
    seccionData,
    effectiveShowGlobal,
    globalAverageData,
    ieMetrica,
  }) => {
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
          Actuación N° {act.order}: {act.actuacion}
        </div>
        <div className="flex flex-col gap-1">
          {visibleStageEtapas.map((etapa, idx) => {
            const metrica = seccionData?.etapas[etapa.key];
            const color = getSeccionRadarEtapaPalette(etapa.key, idx);
            const val = metrica?.tasaLogroPorActuacion[act.order] ?? 0;
            return (
              <div key={`tip-${etapa.key}`} className="flex items-center justify-between gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1.5 text-slate-200 truncate">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: color.border }} />
                  <span className="truncate">{etapa.label}</span>
                </span>
                <span className="font-mono font-bold text-white shrink-0">{Number(val).toFixed(1)}%</span>
              </div>
            );
          })}
          {effectiveShowGlobal && globalAverageData && (
            <div
              className={`flex items-center justify-between gap-3 text-[11px] text-white ${
                visibleStageEtapas.length > 0 ? 'pt-1 mt-0.5 border-t border-slate-700/60' : ''
              }`}
            >
              <span className="inline-flex items-center gap-1.5 truncate font-semibold">
                <span className="w-2.5 border-t-2 border-dashed border-white shrink-0" />
                <span className="truncate">Promedio Global (Aula)</span>
              </span>
              <span className="font-mono font-extrabold shrink-0">
                {Number(globalAverageData.tasaLogroPorActuacion[act.order] ?? 0).toFixed(1)}%
              </span>
            </div>
          )}
          {ieMetrica && ieMetrica.totalParticipantes > 0 && (
            <div className="flex items-center justify-between gap-3 text-[11px] pt-1 mt-0.5 border-t border-slate-700/60 text-slate-300">
              <span className="truncate">Promedio I.E.</span>
              <span className="font-mono font-bold shrink-0">
                {Number(ieMetrica.tasaLogroPorActuacion[act.order] ?? 0).toFixed(1)}%
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }
);
ClaroRadarTooltipOverlay.displayName = 'ClaroRadarTooltipOverlay';

interface DistribucionActuacionItem {
  total: number;
  autonomia: number;
  consolidacion: number;
  iniciandose: number;
  por_desarrollo: number;
  pctAutonomia: number;
  pctConsolidacion: number;
  pctIniciandose: number;
  pctPorDesarrollo: number;
}

const SeccionRadarTableRow = React.memo<{
  act: ActuacionCatalogoItem;
  hoverStore: RadarHoverStore;
  onlyPromedioGlobal: boolean;
  activeEtapasList: { key: string; label: string; [k: string]: any }[];
  etapasParaGlobal: { key: string; label: string; [k: string]: any }[];
  seccionData?: SeccionDetalleAnalytics;
  globalVal: number;
  dist: DistribucionActuacionItem;
}>(({ act, hoverStore, onlyPromedioGlobal, activeEtapasList, etapasParaGlobal, seccionData, globalVal, dist }) => {
  const isHovered = useSyncExternalStore(
    hoverStore.subscribe,
    () => hoverStore.getState().order === act.order,
    () => false
  );

  const tasasPorEtapa = etapasParaGlobal.map(
    (et) => seccionData?.etapas[et.key]?.tasaLogroPorActuacion[act.order] ?? 0
  );
  const firstTasa = tasasPorEtapa[0] ?? 0;
  const lastTasa = tasasPorEtapa[tasasPorEtapa.length - 1] ?? 0;
  const delta = Number((lastTasa - firstTasa).toFixed(1));

  return (
    <tr
      data-testid={`radar-table-row-${act.order}`}
      data-act-order={act.order}
      onMouseEnter={() => hoverStore.setHovered(act.order, 'table')}
      onMouseLeave={() => hoverStore.setHovered(null)}
      className={
        isHovered
          ? 'bg-blue-50/80 text-blue-950 font-medium'
          : 'hover:bg-slate-50/70 text-slate-700'
      }
    >
      <td className="py-2.5 px-3 text-center">
        <span
          className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold ${
            isHovered ? 'bg-blue-600 text-white shadow-2xs' : 'bg-slate-100 text-slate-700'
          }`}
        >
          {act.order}
        </span>
      </td>

      <td className="py-2.5 px-3 text-slate-800 leading-snug">
        <p className="font-medium">{act.actuacion || act.pregunta || `Actuación ${act.order}`}</p>
      </td>

      {onlyPromedioGlobal ? (
        <td className="py-2.5 px-2 text-center">
          <span
            data-testid={`cell-global-${act.order}`}
            className="inline-flex items-center justify-center px-2 py-0.5 rounded-md text-[10px] font-extrabold shadow-2xs text-white bg-slate-900"
            title={`Promedio Global: ${globalVal}% de acierto`}
          >
            {globalVal}%
          </span>
        </td>
      ) : (
        activeEtapasList.map((et, i) => {
          const tasa = seccionData?.etapas[et.key]?.tasaLogroPorActuacion[act.order] ?? 0;
          const etapaColor = getSeccionRadarEtapaPalette(et.key, i).border;

          return (
            <td key={`cell-rad-${act.order}-${et.key}`} className="py-2.5 px-2 text-center">
              <span
                className="inline-flex items-center justify-center px-1.5 py-0.5 rounded-md text-[10px] font-extrabold shadow-2xs text-white"
                style={{ backgroundColor: etapaColor }}
                title={`${et.label}: ${tasa}% de acierto`}
              >
                {tasa}%
              </span>
            </td>
          );
        })
      )}

      <td className="py-2 px-3 text-center">
        <div className="flex flex-col items-center gap-1 min-w-[190px]">
          <div className="flex items-center justify-center gap-1 text-[11px] font-bold">
            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs"
              title={`Autonomía: ${dist.autonomia} estudiante${dist.autonomia === 1 ? '' : 's'} (${dist.pctAutonomia}%)`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="font-extrabold">{dist.autonomia}</span>
              <span className="text-[9px] text-emerald-600/80 font-medium">Aut</span>
            </span>

            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-orange-50 text-orange-700 border border-orange-200/80 shadow-2xs"
              title={`Consolidación: ${dist.consolidacion} estudiante${dist.consolidacion === 1 ? '' : 's'} (${dist.pctConsolidacion}%)`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-orange-500 shrink-0" />
              <span className="font-extrabold">{dist.consolidacion}</span>
              <span className="text-[9px] text-orange-600/80 font-medium">Con</span>
            </span>

            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200/80 shadow-2xs"
              title={`Iniciándose: ${dist.iniciandose} estudiante${dist.iniciandose === 1 ? '' : 's'} (${dist.pctIniciandose}%)`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shrink-0" />
              <span className="font-extrabold">{dist.iniciandose}</span>
              <span className="text-[9px] text-rose-600/80 font-medium">Ini</span>
            </span>

            <span
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-slate-50 text-slate-600 border border-slate-200/80 shadow-2xs"
              title={`Por desarrollar: ${dist.por_desarrollo} estudiante${dist.por_desarrollo === 1 ? '' : 's'} (${dist.pctPorDesarrollo}%)`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0" />
              <span className="font-extrabold">{dist.por_desarrollo}</span>
              <span className="text-[9px] text-slate-500 font-medium">Des</span>
            </span>
          </div>

          {dist.total > 0 && (
            <div
              className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden flex shadow-2xs"
              title={`Total: ${dist.total} estudiantes evaluados • Aut: ${dist.autonomia} | Con: ${dist.consolidacion} | Ini: ${dist.iniciandose} | Des: ${dist.por_desarrollo}`}
            >
              {dist.autonomia > 0 && (
                <div
                  style={{ width: `${(dist.autonomia / dist.total) * 100}%` }}
                  className="h-full bg-emerald-500"
                />
              )}
              {dist.consolidacion > 0 && (
                <div
                  style={{ width: `${(dist.consolidacion / dist.total) * 100}%` }}
                  className="h-full bg-orange-500"
                />
              )}
              {dist.iniciandose > 0 && (
                <div
                  style={{ width: `${(dist.iniciandose / dist.total) * 100}%` }}
                  className="h-full bg-rose-500"
                />
              )}
              {dist.por_desarrollo > 0 && (
                <div
                  style={{ width: `${(dist.por_desarrollo / dist.total) * 100}%` }}
                  className="h-full bg-slate-400"
                />
              )}
            </div>
          )}
        </div>
      </td>

      <td className="py-2.5 px-2 text-center">
        <span
          className={`inline-flex items-center gap-0.5 text-[11px] font-black ${
            delta > 0 ? 'text-emerald-700' : delta < 0 ? 'text-rose-700' : 'text-slate-500'
          }`}
        >
          {delta > 0 ? (
            <MdTrendingUp className="w-3 h-3 text-emerald-600" />
          ) : delta < 0 ? (
            <MdTrendingDown className="w-3 h-3 text-rose-600" />
          ) : (
            <MdTrendingFlat className="w-3 h-3 text-slate-400" />
          )}
          {delta > 0 ? `+${delta}%` : `${delta}%`}
        </span>
      </td>
    </tr>
  );
});
SeccionRadarTableRow.displayName = 'SeccionRadarTableRow';

export const ETAPA_PALETTE: Record<string, { border: string; bg: string; dot: string; label: string }> = {
  edi: { border: '#2563eb', bg: 'transparent', dot: '#2563eb', label: 'EDI' },
  ep1: { border: '#d97706', bg: 'transparent', dot: '#d97706', label: 'EP1' },
  ep2: { border: '#059669', bg: 'transparent', dot: '#059669', label: 'EP2' },
  ep3: { border: '#7c3aed', bg: 'transparent', dot: '#7c3aed', label: 'EP3' },
  ep4: { border: '#db2777', bg: 'transparent', dot: '#db2777', label: 'EP4' },
  es: { border: '#4f46e5', bg: 'transparent', dot: '#4f46e5', label: 'ES' },
};

const ETAPA_FALLBACK_ORDER = [
  ETAPA_PALETTE.edi,
  ETAPA_PALETTE.ep1,
  ETAPA_PALETTE.ep2,
  ETAPA_PALETTE.ep3,
  ETAPA_PALETTE.ep4,
  ETAPA_PALETTE.es,
];

export const getSeccionRadarEtapaPalette = (
  stageKey: string,
  idx: number = 0
): { border: string; bg: string; dot: string; label: string } => {
  const k = (stageKey || '').trim().toLowerCase();
  if (ETAPA_PALETTE[k]) {
    return ETAPA_PALETTE[k];
  }
  const epMatch = k.match(/^ep(\d+)$/);
  if (epMatch) {
    const num = parseInt(epMatch[1], 10);
    return ETAPA_FALLBACK_ORDER[num % ETAPA_FALLBACK_ORDER.length];
  }
  return ETAPA_FALLBACK_ORDER[idx % ETAPA_FALLBACK_ORDER.length];
};

/**
 * Determina el nivel formativo consolidado de una habilidad a nivel de aula
 * según el promedio de logro porcentual en las etapas evaluativas aplicadas:
 * - Autonomía: >= 85%
 * - Consolidación: 70% a 84%
 * - Iniciándose: 50% a 69%
 * - Por desarrollo: < 50%
 */
export function determinarNivelSalonHabilidad(promedioPct: number): {
  nombre: string;
  color: string;
  badgeBg: string;
  badgeText: string;
  badgeBorder: string;
} {
  if (promedioPct >= 85) {
    return {
      nombre: 'Autonomía',
      color: '#10b981',
      badgeBg: 'bg-emerald-50',
      badgeText: 'text-emerald-700',
      badgeBorder: 'border-emerald-200',
    };
  }
  if (promedioPct >= 70) {
    return {
      nombre: 'Consolidación',
      color: '#d97706',
      badgeBg: 'bg-amber-50',
      badgeText: 'text-amber-700',
      badgeBorder: 'border-amber-200',
    };
  }
  if (promedioPct >= 50) {
    return {
      nombre: 'Iniciándose',
      color: '#e11d48',
      badgeBg: 'bg-rose-50',
      badgeText: 'text-rose-700',
      badgeBorder: 'border-rose-200',
    };
  }
  return {
    nombre: 'Por desarrollo',
    color: '#64748b',
    badgeBg: 'bg-slate-50',
    badgeText: 'text-slate-600',
    badgeBorder: 'border-slate-200',
  };
}

export const SeccionRadarChart: React.FC<SeccionRadarChartProps> = ({
  catalogoActuaciones,
  seccionData,
  estudiantes,
  etapasConfiguradas,
  activeStages,
  seccionLabel = 'Salón',
  ieMetrica,
  variant,
  onVariantChange,
  onToggleStage,
  categoriasHabilidades,
  noAutonomiaColor,
}) => {
  const { niveles: nivelesActuacionGlobal } = useNivelesActuacionesConfig();
  const categoriaStore = useMemo(() => createCategoriaInteractionStore(), []);
  const catInteraction = useSyncExternalStore(
    categoriaStore.subscribe,
    categoriaStore.getState,
    categoriaStore.getState
  );
  const activeCategoriaSeccion =
    catInteraction.hovered?.cat || catInteraction.pinned?.cat || null;
  const [ringMode, setRingMode] = useState<CategoriaRingMode>('acumulado');
  const hoverStore = useMemo(() => createRadarHoverStore(), []);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  useHoverTableAutoScroll(tableScrollRef, hoverStore);
  const autonomiaColor = useMemo(() => {
    const aut = nivelesActuacionGlobal?.find((n) => n.key === 'autonomia');
    return aut?.color || CATEGORIA_AUTONOMIA_COLOR;
  }, [nivelesActuacionGlobal]);

  const [internalMode, setInternalMode] = useState<'claro' | 'oscuro'>(() => {
    if (variant === 'oscuro' || variant === 'circular_dark') return 'oscuro';
    if (variant === 'claro' || variant === 'clasico') return 'claro';
    if (typeof window !== 'undefined') {
      const saved = window.localStorage.getItem('eva_director_seccion_radar_theme');
      if (saved === 'oscuro' || saved === 'claro') return saved;
      const legacy = window.localStorage.getItem('eva_director_seccion_radar_variant');
      if (legacy === 'circular_dark') return 'oscuro';
    }
    return 'claro';
  });

  const activeMode: 'claro' | 'oscuro' =
    variant === 'oscuro' || variant === 'circular_dark'
      ? 'oscuro'
      : variant === 'claro' || variant === 'clasico'
      ? 'claro'
      : internalMode;

  const handleSwitchMode = (next: 'claro' | 'oscuro') => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('eva_director_seccion_radar_theme', next);
    }
    setInternalMode(next);
    if (onVariantChange) {
      onVariantChange(next);
    }
  };

  const [showPromedioGlobal, setShowPromedioGlobal] = useState<boolean>(true);
  const [onlyPromedioGlobal, setOnlyPromedioGlobal] = useState<boolean>(true);

  const activeEtapasList = useMemo(() => {
    return etapasConfiguradas.filter((e) => activeStages[e.key] ?? true);
  }, [etapasConfiguradas, activeStages]);

  const etapasParaGlobal = useMemo(() => {
    if (onlyPromedioGlobal) return etapasConfiguradas;
    return activeEtapasList.length > 0 ? activeEtapasList : etapasConfiguradas;
  }, [onlyPromedioGlobal, etapasConfiguradas, activeEtapasList]);

  const visibleStageEtapas = useMemo(
    () => (onlyPromedioGlobal ? [] : activeEtapasList),
    [onlyPromedioGlobal, activeEtapasList]
  );

  const effectiveShowGlobal = showPromedioGlobal || onlyPromedioGlobal;

  const targetEstudiantes = useMemo(() => {
    if (estudiantes && estudiantes.length > 0) return estudiantes;
    if (seccionData?.estudiantes && seccionData.estudiantes.length > 0) return seccionData.estudiantes;
    return [];
  }, [estudiantes, seccionData?.estudiantes]);

  const distribucionPorActuacionMap = useMemo(() => {
    const map: Record<
      number,
      {
        total: number;
        autonomia: number;
        consolidacion: number;
        iniciandose: number;
        por_desarrollo: number;
        pctAutonomia: number;
        pctConsolidacion: number;
        pctIniciandose: number;
        pctPorDesarrollo: number;
      }
    > = {};

    catalogoActuaciones.forEach((act) => {
      let aut = 0;
      let con = 0;
      let ini = 0;
      let des = 0;
      let total = 0;

      if (targetEstudiantes.length > 0) {
        targetEstudiantes.forEach((student) => {
          let superadas = 0;
          let tieneEvaluacion = false;

          etapasParaGlobal.forEach((et) => {
            if (student.etapas?.[et.key]) {
              tieneEvaluacion = true;
              if (student.etapas[et.key]?.actuacionesResultados?.[act.order] === 2) {
                superadas++;
              }
            }
          });

          if (tieneEvaluacion) {
            total++;
            const nivel = determinarNivelActuacion(
              superadas,
              etapasParaGlobal.length,
              nivelesActuacionGlobal
            );
            const k = nivel?.key || 'por_desarrollo';
            if (k === 'autonomia') aut++;
            else if (k === 'consolidacion') con++;
            else if (k === 'iniciandose') ini++;
            else des++;
          }
        });
      } else {
        const tasasPorEtapa = etapasParaGlobal.map(
          (et) => seccionData?.etapas[et.key]?.tasaLogroPorActuacion[act.order] ?? 0
        );
        const sumaTasas = tasasPorEtapa.reduce((acc, v) => acc + v, 0);
        const promedioPct = tasasPorEtapa.length > 0 ? sumaTasas / tasasPorEtapa.length : 0;
        const totalEst = seccionData?.totalEstudiantes || 25;
        total = totalEst;
        const acertaron = Math.round((promedioPct / 100) * total);
        const noAcertaron = Math.max(0, total - acertaron);

        if (promedioPct >= 80) {
          aut = acertaron;
          con = Math.round(noAcertaron * 0.6);
          ini = Math.round(noAcertaron * 0.3);
          des = Math.max(0, total - aut - con - ini);
        } else if (promedioPct >= 60) {
          aut = Math.round(acertaron * 0.3);
          con = acertaron - aut;
          ini = Math.round(noAcertaron * 0.6);
          des = Math.max(0, total - aut - con - ini);
        } else if (promedioPct >= 40) {
          ini = acertaron;
          des = noAcertaron;
        } else {
          des = total - acertaron;
          ini = acertaron;
        }
      }

      map[act.order] = {
        total,
        autonomia: aut,
        consolidacion: con,
        iniciandose: ini,
        por_desarrollo: des,
        pctAutonomia: total > 0 ? Math.round((aut / total) * 100) : 0,
        pctConsolidacion: total > 0 ? Math.round((con / total) * 100) : 0,
        pctIniciandose: total > 0 ? Math.round((ini / total) * 100) : 0,
        pctPorDesarrollo: total > 0 ? Math.round((des / total) * 100) : 0,
      };
    });

    return map;
  }, [catalogoActuaciones, targetEstudiantes, etapasParaGlobal, seccionData, nivelesActuacionGlobal]);

  const aulaCategoriasStatsMap = useMemo(
    () =>
      buildAulaCategoriasStatsMap(
        categoriasHabilidades,
        catalogoActuaciones,
        distribucionPorActuacionMap,
        targetEstudiantes,
        etapasParaGlobal,
        nivelesActuacionGlobal
      ),
    [
      categoriasHabilidades,
      catalogoActuaciones,
      distribucionPorActuacionMap,
      targetEstudiantes,
      etapasParaGlobal,
      nivelesActuacionGlobal,
    ]
  );

  const M = catalogoActuaciones.length;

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

  const SVG_SIZE_CLARO = 600;
  const cxClaro = SVG_SIZE_CLARO / 2;
  const cyClaro = SVG_SIZE_CLARO / 2;
  const sliceAngleClaro = M > 0 ? 360 / M : 360;

  const catActsGeometryClaro = useMemo(
    () =>
      catalogoActuaciones.map((act, i) => ({
        act,
        startDeg: -90 + (i - 0.5) * sliceAngleClaro,
        endDeg: -90 + (i + 0.5) * sliceAngleClaro,
      })),
    [catalogoActuaciones, sliceAngleClaro]
  );

  const hasCategoriaRing = useMemo(
    () =>
      Boolean(
        categoriasHabilidades &&
          categoriasHabilidades.length > 0 &&
          computeOuterCategoriaSectors(categoriasHabilidades, catActsGeometryClaro).length > 0
      ),
    [categoriasHabilidades, catActsGeometryClaro]
  );

  const R_outerClaro = hasCategoriaRing ? 222 : 230;
  const R_labelsClaro = hasCategoriaRing ? 244 : 254;
  const rCatInnerClaro = 264;
  const rCatOuterClaro = 320;
  const vbMinClaro = hasCategoriaRing ? -32 : 0;
  const vbSizeClaro = hasCategoriaRing ? 664 : SVG_SIZE_CLARO;
  const categoriaSubKeyClaro = useMemo(
    () => `aula-claro-${seccionLabel}`,
    [seccionLabel]
  );

  const claroVertexItems = useMemo(() => {
    if (M === 0) return [];
    return catalogoActuaciones.map((act, i) => {
      const angle = -Math.PI / 2 + (2 * Math.PI * i) / M;
      return {
        act,
        index: i,
        angle,
        cos: Math.cos(angle),
        sin: Math.sin(angle),
        spokeX: cxClaro + R_outerClaro * Math.cos(angle),
        spokeY: cyClaro + R_outerClaro * Math.sin(angle),
        labelX: cxClaro + R_labelsClaro * Math.cos(angle),
        labelY: cyClaro + R_labelsClaro * Math.sin(angle),
      };
    });
  }, [M, catalogoActuaciones, cxClaro, cyClaro, R_outerClaro, R_labelsClaro]);

  const claroGridLevels = [0.2, 0.4, 0.6, 0.8, 1.0];

  const claroConcentricPolygons = useMemo(() => {
    return claroGridLevels.map((lvl) => {
      const r = lvl * R_outerClaro;
      const pts = claroVertexItems
        .map((v) => `${(cxClaro + r * v.cos).toFixed(1)},${(cyClaro + r * v.sin).toFixed(1)}`)
        .join(' ');
      return { lvl, r, pts };
    });
  }, [claroVertexItems, cxClaro, cyClaro, R_outerClaro]);

  const claroStagePolygons = useMemo(() => {
    return visibleStageEtapas.map((etapa, idx) => {
      const metrica = seccionData?.etapas[etapa.key];
      const color = getSeccionRadarEtapaPalette(etapa.key, idx);

      const points = claroVertexItems.map(({ act, cos, sin }) => {
        const rawTasa = metrica?.tasaLogroPorActuacion[act.order] ?? 0;
        const clamped = Math.max(0, Math.min(100, rawTasa));
        const r = (clamped / 100) * R_outerClaro;
        return {
          x: cxClaro + r * cos,
          y: cyClaro + r * sin,
          tasa: rawTasa,
          order: act.order,
        };
      });

      return {
        etapa,
        metrica,
        color,
        points,
        pointsSvgString: points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
      };
    });
  }, [visibleStageEtapas, seccionData, claroVertexItems, cxClaro, cyClaro, R_outerClaro]);

  const claroIePolygon = useMemo(() => {
    if (!ieMetrica || ieMetrica.totalParticipantes <= 0 || claroVertexItems.length === 0) {
      return null;
    }
    const points = claroVertexItems.map(({ act, cos, sin }) => {
      const rawTasa = ieMetrica.tasaLogroPorActuacion[act.order] ?? 0;
      const clamped = Math.max(0, Math.min(100, rawTasa));
      const r = (clamped / 100) * R_outerClaro;
      return {
        x: cxClaro + r * cos,
        y: cyClaro + r * sin,
        tasa: rawTasa,
        order: act.order,
      };
    });
    return {
      points,
      pointsSvgString: points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    };
  }, [ieMetrica, claroVertexItems, cxClaro, cyClaro, R_outerClaro]);

  const globalAverageData = useMemo(
    () => buildAulaPromedioGlobalEtapa(catalogoActuaciones, seccionData, etapasParaGlobal),
    [catalogoActuaciones, seccionData, etapasParaGlobal]
  );

  const claroGlobalPolygon = useMemo(() => {
    if (!globalAverageData || claroVertexItems.length === 0) {
      return null;
    }
    const points = claroVertexItems.map(({ act, cos, sin }) => {
      const rawTasa = globalAverageData.tasaLogroPorActuacion[act.order] ?? 0;
      const clamped = Math.max(0, Math.min(100, rawTasa));
      const r = (clamped / 100) * R_outerClaro;
      return {
        x: cxClaro + r * cos,
        y: cyClaro + r * sin,
        tasa: rawTasa,
        order: act.order,
      };
    });
    return {
      points,
      pointsSvgString: points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' '),
    };
  }, [globalAverageData, claroVertexItems, cxClaro, cyClaro, R_outerClaro]);

  if (M === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200/90 p-8 text-center text-slate-400">
        No hay criterios de evaluación registrados para generar el gráfico de radar.
      </div>
    );
  }

  const isDark = activeMode === 'oscuro';

  const switchControl = (
    <div
      className="inline-flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 shadow-2xs"
      role="group"
      aria-label="Conmutador de modo de radar"
    >
      <button
        type="button"
        onClick={() => handleSwitchMode('claro')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
          !isDark
            ? 'bg-blue-600 text-white shadow-2xs'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
        }`}
        title="Modo Claro: Radar tradicional de Chart.js"
      >
        <MdLightMode className={`w-3.5 h-3.5 ${!isDark ? 'text-amber-300' : 'text-amber-500'}`} />
        <span>Modo Claro</span>
      </button>
      <button
        type="button"
        onClick={() => handleSwitchMode('oscuro')}
        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
          isDark
            ? 'bg-blue-600 text-white shadow-2xs'
            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
        }`}
        title="Modo Oscuro: Radar circular con halo perimetral"
      >
        <MdDarkMode className={`w-3.5 h-3.5 ${isDark ? 'text-blue-100' : 'text-slate-500'}`} />
        <span>Modo Oscuro</span>
      </button>
    </div>
  );

  return (
    <div
      data-testid={`seccion-radar-chart-${seccionData?.id || 'default'}`}
      className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs animate-fadeIn flex flex-col gap-5 w-full"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 gap-3">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-4 bg-emerald-600 rounded-xs" />
          <div>
            <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
              {isDark
                ? `Radar Circular Estelar de Competencias • ${seccionLabel}`
                : `Radar de Competencias y Actuaciones Pedagógicas • ${seccionLabel}`}
            </h4>
            {isDark && (
              <p className="text-[11px] text-slate-500 font-medium">
                Diseño circular concéntrico con halo de habilidades perimetrales (1 a {M})
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {switchControl}

          <div className="flex items-center gap-2 flex-wrap text-xs font-bold">
            {etapasConfiguradas.map((et, idx) => {
              const isChecked = (activeStages[et.key] ?? true) && !onlyPromedioGlobal;
              const color = getSeccionRadarEtapaPalette(et.key, idx).border;
              const metrica = seccionData?.etapas[et.key];

              return (
                <button
                  key={`radar-leg-${et.key}`}
                  type="button"
                  onClick={() => {
                    if (onlyPromedioGlobal) {
                      setOnlyPromedioGlobal(false);
                      if (!(activeStages[et.key] ?? true) && onToggleStage) {
                        onToggleStage(et.key);
                      }
                    } else if (onToggleStage) {
                      onToggleStage(et.key);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border shadow-2xs transition-all cursor-pointer ${
                    isChecked
                      ? 'bg-white text-slate-700'
                      : 'bg-slate-50 text-slate-400 opacity-50'
                  }`}
                  style={{ borderColor: `${color}40` }}
                  title={
                    onlyPromedioGlobal
                      ? `Salir de Solo Global y mostrar ${et.label}`
                      : `Alternar ${et.label}`
                  }
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: isChecked ? color : '#cbd5e1' }}
                  />
                  <span style={{ color: isChecked ? undefined : '#94a3b8' }}>{et.label}</span>
                  <span className="text-[11px] text-slate-500 font-semibold">
                    ({metrica?.promedioPorcentaje || 0}%)
                  </span>
                </button>
              );
            })}
            {globalAverageData && (
              <>
                <button
                  type="button"
                  data-testid="toggle-promedio-global-btn"
                  onClick={() => {
                    if (onlyPromedioGlobal) {
                      setOnlyPromedioGlobal(false);
                      setShowPromedioGlobal(true);
                    } else {
                      setShowPromedioGlobal((prev) => !prev);
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border shadow-2xs transition-all cursor-pointer ${
                    effectiveShowGlobal
                      ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800'
                      : 'bg-slate-50 text-slate-400 border-slate-200 opacity-60'
                  }`}
                  title={
                    onlyPromedioGlobal
                      ? 'Volver a mostrar etapas junto con Promedio Global'
                      : 'Alternar Promedio Global consolidado de las etapas activas del aula'
                  }
                >
                  <span
                    className="w-3 border-t-2 border-dashed"
                    style={{ borderColor: effectiveShowGlobal ? '#ffffff' : '#64748b' }}
                  />
                  <span>Promedio Global</span>
                  <span
                    className={`text-[11px] font-semibold ${
                      effectiveShowGlobal ? 'text-slate-200' : 'text-slate-400'
                    }`}
                  >
                    ({globalAverageData.promedioPorcentaje}%)
                  </span>
                </button>
                <button
                  type="button"
                  data-testid="toggle-solo-global-btn"
                  aria-pressed={onlyPromedioGlobal}
                  onClick={() =>
                    setOnlyPromedioGlobal((prev) => {
                      const next = !prev;
                      if (next) setShowPromedioGlobal(true);
                      return next;
                    })
                  }
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border shadow-2xs transition-all cursor-pointer ${
                    onlyPromedioGlobal
                      ? 'bg-indigo-600 text-white border-indigo-600 hover:bg-indigo-700'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                  title="Ocultar etapas individuales y mostrar únicamente el Promedio Global con las categorías globales"
                >
                  <span>Solo Global</span>
                </button>
              </>
            )}
            {ieMetrica && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-dashed border-slate-300 bg-slate-50 text-slate-600 shadow-2xs">
                <span className="w-3 border-t-2 border-dashed border-slate-400" />
                <span>Promedio I.E. ({ieMetrica.promedioPorcentaje || 0}%)</span>
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="w-full bg-gradient-to-r from-blue-700 via-indigo-600 to-purple-600 px-5 py-3.5 rounded-2xl text-white flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-xs border border-indigo-800/20 shrink-0">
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
          <div className="flex items-center gap-2 flex-wrap shrink-0">
            <CategoriaRingModeSwitch value={ringMode} onChange={setRingMode} variant="header" />
            <CategoriaFormulaInfoButton autonomiaColor={autonomiaColor} scopeMode="aula" />
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start w-full">
        <div
          className={`${
            hasCategoriaRing ? 'xl:col-span-7 2xl:col-span-7' : 'xl:col-span-6 2xl:col-span-6'
          } flex flex-col items-center justify-center w-full`}
        >
          {!isDark ? (
            <div
              className={`flex flex-col items-center justify-between bg-white rounded-3xl border border-slate-200/90 w-full overflow-visible shadow-2xs ${
                hasCategoriaRing
                  ? 'h-[620px] sm:h-[680px] md:h-[740px]'
                  : 'h-[560px] sm:h-[620px] md:h-[660px]'
              } transition-all relative`}
            >

              <div
                className={`w-full flex items-center justify-center relative my-auto ${
                  hasCategoriaRing
                    ? 'h-[530px] sm:h-[580px] md:h-[640px] max-w-none p-1'
                    : 'h-[470px] sm:h-[520px] md:h-[560px] max-w-[620px] p-2'
                }`}
              >
                <svg
                  viewBox={`${vbMinClaro} ${vbMinClaro} ${vbSizeClaro} ${vbSizeClaro}`}
                  data-testid="seccion-radar-claro-svg"
                  className="h-full w-full max-h-full aspect-square overflow-visible"
                >
                  <rect
                    x={vbMinClaro}
                    y={vbMinClaro}
                    width={vbSizeClaro}
                    height={vbSizeClaro}
                    fill="#ffffff"
                    rx="24"
                  />

                  <g className="claro-spokes">
                    {claroVertexItems.map((item) => (
                      <line
                        key={`claro-spoke-${item.act.order}`}
                        x1={cxClaro}
                        y1={cyClaro}
                        x2={item.spokeX}
                        y2={item.spokeY}
                        stroke="rgba(226, 232, 240, 0.9)"
                        strokeWidth={1}
                      />
                    ))}
                  </g>

                  <g className="claro-concentric-polygons">
                    {claroConcentricPolygons.map(({ lvl, pts }) => (
                      <polygon
                        key={`claro-grid-${lvl}`}
                        points={pts}
                        fill="none"
                        stroke={lvl === 1 ? 'rgba(203, 213, 225, 0.95)' : 'rgba(226, 232, 240, 0.85)'}
                        strokeWidth={lvl === 1 ? 1.2 : 1}
                      />
                    ))}
                  </g>

                  {claroIePolygon && (
                    <g className="claro-ie-polygon">
                      <polygon
                        points={claroIePolygon.pointsSvgString}
                        fill="none"
                        stroke="#94a3b8"
                        strokeWidth={1.8}
                        strokeDasharray="5,5"
                        strokeLinejoin="round"
                      />
                      {claroIePolygon.points.map((pt) => (
                        <circle
                          key={`claro-ie-pt-${pt.order}`}
                          cx={pt.x}
                          cy={pt.y}
                          r={3}
                          fill="#94a3b8"
                          stroke="#ffffff"
                          strokeWidth={1}
                        />
                      ))}
                    </g>
                  )}

                  <g className="claro-stage-polygons">
                    {claroStagePolygons.map(({ etapa, color, pointsSvgString, points }) => (
                      <g key={`claro-stage-${etapa.key}`}>
                        <polygon
                          data-testid="radar-claro-stage-polygon"
                          data-stage-key={etapa.key}
                          points={pointsSvgString}
                          fill="none"
                          stroke={color.border}
                          strokeWidth={2.5}
                          strokeLinejoin="round"
                        />
                        {points.map((pt) => (
                          <circle
                            key={`claro-pt-${etapa.key}-${pt.order}`}
                            cx={pt.x}
                            cy={pt.y}
                            r={4.5}
                            fill={color.border}
                            stroke="#ffffff"
                            strokeWidth={1.5}
                            className="cursor-pointer"
                            onMouseEnter={() => hoverStore.setHovered(pt.order, 'svg')}
                            onMouseLeave={() => hoverStore.setHovered(null)}
                          >
                            <title>{`${etapa.label} - Actuación N° ${pt.order}: ${Number(pt.tasa).toFixed(1)}% de acierto`}</title>
                          </circle>
                        ))}
                      </g>
                    ))}
                    {effectiveShowGlobal && claroGlobalPolygon && (
                      <g className="claro-global-average-polygon">
                        <polygon
                          data-testid="radar-claro-global-polygon"
                          points={claroGlobalPolygon.pointsSvgString}
                          fill="rgba(15, 23, 42, 0.05)"
                          stroke="#0f172a"
                          strokeWidth={2.5}
                          strokeDasharray="6,3"
                          strokeLinejoin="round"
                        />
                        {claroGlobalPolygon.points.map((pt) => (
                          <circle
                            key={`claro-pt-global-${pt.order}`}
                            cx={pt.x}
                            cy={pt.y}
                            r={4}
                            fill="#0f172a"
                            stroke="#ffffff"
                            strokeWidth={1.5}
                            className="cursor-pointer"
                            onMouseEnter={() => hoverStore.setHovered(pt.order, 'svg')}
                            onMouseLeave={() => hoverStore.setHovered(null)}
                          >
                            <title>{`Promedio Global (Aula) - Actuación N° ${pt.order}: ${Number(pt.tasa).toFixed(1)}% de acierto`}</title>
                          </circle>
                        ))}
                      </g>
                    )}
                  </g>

                  <g className="claro-axis-ticks select-none pointer-events-none">
                    {claroGridLevels.map((lvl) => {
                      const yPos = cyClaro - lvl * R_outerClaro;
                      const pctLabel = `${Math.round(lvl * 100)}%`;
                      return (
                        <g key={`claro-tick-${lvl}`}>
                          <rect
                            x={cxClaro - 16}
                            y={yPos - 7}
                            width="32"
                            height="14"
                            rx="4"
                            fill="rgba(255, 255, 255, 0.95)"
                          />
                          <text
                            x={cxClaro}
                            y={yPos + 3.5}
                            textAnchor="middle"
                            fill="#334155"
                            fontSize="9.5"
                            fontWeight="700"
                            fontFamily="sans-serif"
                          >
                            {pctLabel}
                          </text>
                        </g>
                      );
                    })}
                  </g>

                  <g className="claro-vertex-labels">
                    {claroVertexItems.map((item) => (
                      <g
                        key={`claro-vlbl-${item.act.order}`}
                        className="cursor-pointer"
                        onMouseEnter={() => hoverStore.setHovered(item.act.order, 'svg')}
                        onMouseLeave={() => hoverStore.setHovered(null)}
                      >
                        <circle cx={item.labelX} cy={item.labelY} r={12} fill="transparent" />
                        <text
                          x={item.labelX}
                          y={item.labelY + 4}
                          textAnchor="middle"
                          fill="#1e293b"
                          fontSize="11"
                          fontWeight="800"
                          fontFamily="sans-serif"
                          data-testid="radar-claro-vertex-label"
                          className="select-none"
                        >
                          {item.act.order}
                        </text>
                      </g>
                    ))}
                  </g>

                  <ClaroRadarSvgHoverOverlay
                    hoverStore={hoverStore}
                    claroVertexItems={claroVertexItems}
                    claroStagePolygons={claroStagePolygons}
                    claroGlobalPoints={effectiveShowGlobal && claroGlobalPolygon ? claroGlobalPolygon.points : null}
                    cxClaro={cxClaro}
                    cyClaro={cyClaro}
                  />

                  {hasCategoriaRing && categoriasHabilidades && (
                    <CategoriasOuterRingSvg
                      cx={cxClaro}
                      cy={cyClaro}
                      rCatInner={rCatInnerClaro}
                      rCatOuter={rCatOuterClaro}
                      actsGeometry={catActsGeometryClaro}
                      subKey={categoriaSubKeyClaro}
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

                <ClaroRadarTooltipOverlay
                  hoverStore={hoverStore}
                  catalogoActuaciones={catalogoActuaciones}
                  visibleStageEtapas={visibleStageEtapas}
                  seccionData={seccionData}
                  effectiveShowGlobal={effectiveShowGlobal}
                  globalAverageData={globalAverageData}
                  ieMetrica={ieMetrica}
                />
              </div>

              <div className="w-full py-2.5 px-4 border-t border-slate-200/80 bg-slate-50/70 rounded-b-[23px] flex items-center justify-between text-[11px] text-slate-600 font-semibold shrink-0">
                <span>Escala radial: <strong className="text-slate-800">0% a 100%</strong></span>
                <span>Vértices: <strong className="text-slate-800">1 a {M} habilidades</strong></span>
              </div>
            </div>
          ) : (
            <SeccionRadarDarkChart
              catalogoActuaciones={catalogoActuaciones}
              seccionData={seccionData}
              etapasConfiguradas={etapasConfiguradas}
              activeStages={activeStages}
              seccionLabel={seccionLabel}
              onToggleStage={onToggleStage}
              ieMetrica={ieMetrica}
              compact={true}
              hideHeader={true}
              ringMode={ringMode}
              onRingModeChange={setRingMode}
              hoverStore={hoverStore}
              categoriaStore={categoriaStore}
              categoriasHabilidades={categoriasHabilidades}
              noAutonomiaColor={noAutonomiaColor}
              aulaCategoriasStatsMap={aulaCategoriasStatsMap}
              nivelesActuacionGlobal={nivelesActuacionGlobal}
              showGlobalAverage={showPromedioGlobal}
              onToggleGlobalAverage={() => setShowPromedioGlobal((prev) => !prev)}
              onlyGlobalAverage={onlyPromedioGlobal}
              onToggleOnlyGlobal={() =>
                setOnlyPromedioGlobal((prev) => {
                  const next = !prev;
                  if (next) setShowPromedioGlobal(true);
                  return next;
                })
              }
            />
          )}
        </div>

        <div
          className={`${
            hasCategoriaRing ? 'xl:col-span-5 2xl:col-span-5' : 'xl:col-span-6 2xl:col-span-6'
          } flex flex-col ${
            hasCategoriaRing
              ? 'h-[620px] sm:h-[680px] md:h-[740px]'
              : 'h-[560px] sm:h-[620px] md:h-[660px]'
          } bg-white rounded-3xl border border-slate-200/90 shadow-2xs overflow-hidden w-full transition-all`}
        >
          <div className="w-full bg-slate-50/90 border-b border-slate-200/80 px-4 py-3 flex items-center justify-between shrink-0">
            <div className="flex items-center gap-2">
              <div className="w-2 h-3.5 bg-blue-600 rounded-xs" />
              <span className="text-xs font-bold text-slate-800">
                Matriz de Habilidades Evaluadas (
                {activeCategoriaSeccion
                  ? catalogoActuaciones.filter(
                      (a) =>
                        a.order >= activeCategoriaSeccion.desde &&
                        a.order <= activeCategoriaSeccion.hasta
                    ).length
                  : catalogoActuaciones.length}
                )
              </span>
            </div>
            <span className="text-[11px] text-slate-500 font-medium">
              Desempeño y distribución por nivel
            </span>
          </div>

          {hasCategoriaRing && (
            <div className="px-3 pt-3 shrink-0">
              <CategoriasResumenPanel
                categoriasHabilidades={categoriasHabilidades}
                statsByCategoryId={aulaCategoriasStatsMap}
                nivelesActuacionGlobal={nivelesActuacionGlobal}
                scopeMode="aula"
                store={categoriaStore}
              />
            </div>
          )}

          <div ref={tableScrollRef} className="flex-1 overflow-y-auto overflow-x-auto w-full">
            <table className="w-full text-left text-xs border-collapse">
              <thead className="sticky top-0 bg-slate-100/95 backdrop-blur-xs border-b border-slate-200 text-slate-600 text-[11px] font-bold uppercase tracking-wider z-10 shadow-2xs">
                <tr>
                  <th className="py-2.5 px-3 text-center w-10 shrink-0">N.°</th>
                  <th className="py-2.5 px-3 min-w-[220px]">Habilidad Evaluada</th>
                  {onlyPromedioGlobal ? (
                    <th
                      data-testid="th-tabla-global"
                      className="py-2.5 px-2 text-center w-20 shrink-0 text-slate-900"
                    >
                      GLOBAL
                    </th>
                  ) : (
                    activeEtapasList.map((et) => (
                      <th key={`th-rad-${et.key}`} className="py-2.5 px-2 text-center w-16 shrink-0">
                        {et.key.toUpperCase()}
                      </th>
                    ))
                  )}
                  <th
                    className="py-2.5 px-3 text-center min-w-[210px] shrink-0"
                    title="Distribución de estudiantes por nivel formativo de desempeño individual"
                  >
                    <div className="flex flex-col items-center leading-tight">
                      <span className="font-extrabold text-slate-700">Estudiantes por Nivel</span>
                      <span className="text-[9px] text-slate-400 font-normal">Aut · Con · Ini · Des</span>
                    </div>
                  </th>
                  <th className="py-2.5 px-2 text-center w-14 shrink-0">Δ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(activeCategoriaSeccion
                  ? catalogoActuaciones.filter(
                      (act) =>
                        act.order >= activeCategoriaSeccion.desde &&
                        act.order <= activeCategoriaSeccion.hasta
                    )
                  : catalogoActuaciones
                ).map((act) => {
                  const dist = distribucionPorActuacionMap[act.order] || {
                    total: 0,
                    autonomia: 0,
                    consolidacion: 0,
                    iniciandose: 0,
                    por_desarrollo: 0,
                    pctAutonomia: 0,
                    pctConsolidacion: 0,
                    pctIniciandose: 0,
                    pctPorDesarrollo: 0,
                  };
                  return (
                    <SeccionRadarTableRow
                      key={`radar-row-crit-${act.order}`}
                      act={act}
                      hoverStore={hoverStore}
                      onlyPromedioGlobal={onlyPromedioGlobal}
                      activeEtapasList={activeEtapasList}
                      etapasParaGlobal={etapasParaGlobal}
                      seccionData={seccionData}
                      globalVal={globalAverageData?.tasaLogroPorActuacion[act.order] ?? 0}
                      dist={dist}
                    />
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="w-full py-2.5 px-4 border-t border-slate-200/80 bg-slate-50/70 flex items-center justify-between text-[11px] text-slate-600 font-semibold shrink-0">
            <span>Total: <strong className="text-slate-800">{catalogoActuaciones.length} habilidades evaluadas</strong></span>
            <span>Niveles: <strong className="text-slate-800">Autonomía a Por desarrollo</strong></span>
          </div>
        </div>
      </div>

      <NivelesResumenFooterBar
        items={computeNivelesResumenFromDistribucion(
          catalogoActuaciones,
          distribucionPorActuacionMap,
          (effectiveShowGlobal || onlyPromedioGlobal) && globalAverageData
            ? globalAverageData.tasaLogroPorActuacion
            : seccionData?.etapas[activeEtapasList[activeEtapasList.length - 1]?.key || '']
                ?.tasaLogroPorActuacion,
          Math.max(1, activeEtapasList.length),
          nivelesActuacionGlobal
        )}
      />
    </div>
  );
};

export const DirectorSeccionRadarChart = SeccionRadarChart;
