import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import Image from 'next/image';
import dynamic from 'next/dynamic';
import heroShapeSvg from '@/assets/shape_1.svg';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  where,
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { db } from '@/firebase/firebase.config';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { useGestionEstrategicaConfig } from '@/features/hooks/useGestionEstrategicaConfig';
import { getEtapasFromConfig } from '@/components/modals/ConfigurarMatrizModal';
import { currentYear } from '@/fuctions/dates';
import { getSeccionTexto, regiones } from '@/fuctions/regiones';
import { categoriaTransform } from '@/fuctions/categorias';
import { toast } from 'react-toastify';
import {
  MdCompareArrows,
  MdDeleteOutline,
  MdDescription,
  MdDownload,
  MdEdit,
  MdFullscreen,
  MdFullscreenExit,
  MdHelpOutline,
  MdPictureAsPdf,
  MdTableView,
} from 'react-icons/md';
import {
  getGestionEstrategicaPalette,
  getHitoStageColorTheme,
} from '@/components/gestion-estrategica/gestionEstrategicaPalettes';
import BannerPaletteControl, {
  PaletteRoleOption,
} from '@/components/common/BannerPaletteControl';
import {
  exportGestionEstrategicaToExcel,
  exportGestionEstrategicaToPDF,
  exportGestionEstrategicaToWord,
  ExportMatricesPayload,
} from '@/components/gestion-estrategica/exportGestionEstrategicaMatrices';
import {
  RiCompass3Line,
  RiSave2Line,
  RiRefreshLine,
  RiFilter3Line,
  RiInformationLine,
  RiCalendarLine,
  RiFileList3Line,
  RiHistoryLine,
  RiLineChartLine,
  RiLockLine,
  RiSendPlaneLine,
  RiShieldCheckLine,
  RiTeamLine,
  RiUser3Line,
} from 'react-icons/ri';
import SegmentedFilterBar, { FilterItem } from '@/components/common/SegmentedFilterBar';
import {
  DIRECTOR_GESTION_ESTRATEGICA_TAB_ORDER,
  ESPECIALISTA_GESTION_ESTRATEGICA_TAB_ORDER,
  GestionEstrategicaHeroRole,
  useGestionEstrategicaTabsConfig,
} from '@/features/hooks/useGestionEstrategicaTabsConfig';
import {
  GestionEstrategicaTabsNav,
  GestionEstrategicaTabKey,
  GESTION_ESTRATEGICA_TAB_ORDER,
} from '@/components/gestion-estrategica/GestionEstrategicaTabsNav';
import { HeroTitlesByRoleModal } from '@/components/gestion-estrategica/HeroTitlesByRoleModal';
import {
  CameAxisEntry,
  CameAxisKey,
  CameFodaSummaryInput,
  MatrizCameCell,
  MatrizCameData,
} from '@/components/gestion-estrategica/MatrizCameCell';
import tabAnimStyles from '@/components/gestion-estrategica/GestionEstrategicaTabs.module.css';
import {
  GestionEstrategicaSpotlightTour,
  getGestionEstrategicaTourStorageKey,
} from '@/components/gestion-estrategica/GestionEstrategicaSpotlightTour';

const GraficoProyeccionFodaModal = dynamic(
  () =>
    import('@/components/gestion-estrategica/GraficoProyeccionFodaModal').then(
      (mod) => mod.GraficoProyeccionFodaModal
    ),
  { ssr: false }
);
const RevisionPropuestasModal = dynamic(
  () =>
    import('@/components/gestion-estrategica/RevisionPropuestasModal').then(
      (mod) => mod.RevisionPropuestasModal
    ),
  { ssr: false }
);
const HistorialVersionesModal = dynamic(
  () =>
    import('@/components/gestion-estrategica/HistorialVersionesModal').then(
      (mod) => mod.HistorialVersionesModal
    ),
  { ssr: false }
);
const MisPropuestasModal = dynamic(
  () =>
    import('@/components/gestion-estrategica/MisPropuestasModal').then(
      (mod) => mod.MisPropuestasModal
    ),
  { ssr: false }
);
const InspectorCambioPropuestoDock = dynamic(
  () =>
    import('@/components/gestion-estrategica/InspectorCambioPropuestoDock').then(
      (mod) => mod.InspectorCambioPropuestoDock
    ),
  { ssr: false }
);
const ConfirmarEnvioDefinitivoModal = dynamic(
  () =>
    import('@/components/gestion-estrategica/ConfirmarEnvioDefinitivoModal').then(
      (mod) => mod.ConfirmarEnvioDefinitivoModal
    ),
  { ssr: false }
);
import {
  DetalleIngresoPrimerGradoModal,
  DocenteIngresoPrimerGradoSubmission,
} from '@/components/gestion-estrategica/DetalleIngresoPrimerGradoModal';
const BusquedaMatricesEnviadasPanel = dynamic(
  () =>
    import('@/components/gestion-estrategica/BusquedaMatricesEnviadasPanel').then(
      (mod) => mod.BusquedaMatricesEnviadasPanel
    ),
  { ssr: false }
);
import {
  applyFodaFieldChanges,
  applyTeamDraftOverlay,
  AREA_ACTION_ROW_PREFIX,
  AREA_FODA_ROW_PREFIX,
  AREA_NIVEL_ACTION_ROW_PREFIX,
  AREA_OBJETIVO_ROW_PREFIX,
  buildAreaActionRowKey,
  buildAreaFodaRowKey,
  buildAreaObjetivoRowKey,
  buildCompactedRowsForSave,
  buildHitoColumnsWithVirtualMonths,
  buildIngresoPrimerGradoRowKey,
  buildTeamDraftIncrementalPayload,
  buildTeamFieldKey,
  computeFodaFieldDiffs,
  filterEffectiveGradosEntries,
  FODA_COLLECTION,
  FodaLastChangeMeta,
  FodaPropuesta,
  FodaTeamDraftMeta,
  FodaTeamFieldAuthor,
  FodaVersionSnapshot,
  formatAuditDateTime,
  formatShortAuthorName,
  formatUserFullName,
  getDraftFirestoreDocId,
  getDraftStorageScopeKey,
  getFodaDocScopeId,
  getLatestTeamAuthorForScope,
  getValueAtPath,
  GLOBAL_FODA_ROW_KEY,
  GLOBAL_FODA_ROW_LABEL,
  HISTORIAL_SUBCOLLECTION,
  HitoColumnBase,
  INGRESO_PRIMER_GRADO_ROW_PREFIX,
  INSTITUCIONAL_META_KEY,
  isSubdirectorRol,
  LEGACY_INSTITUCIONAL_META_KEY,
  normalizeClearedFieldsMap,
  normalizeTeamFieldAuthorsMap,
  PROPUESTAS_COLLECTION,
  resolveDirectorEquipoDni,
  resolveHitoDisplayMeta,
  resolveRowNivelInfo,
  resolveUgelName,
  stripEmptyFodaRows,
  summarizeChanges,
  TEAM_DRAFTS_COLLECTION,
} from '@/components/gestion-estrategica/ugelGovernanceUtils';
import {
  ArbolObjetivosCell,
  ArbolObjetivosData,
  ArbolProblemasCell,
  ArbolProblemasData,
  EMPTY_ARBOL_OBJETIVOS,
  EMPTY_ARBOL_PROBLEMAS,
} from '@/components/gestion-estrategica/ArbolesMatriz';

interface DocenteSectionMetaReflected {
  cantidad: string;
  porcentaje?: string;
  autorNombre: string;
  autorDni?: string;
  fechaIso?: string;
}

interface FodaEntry {
  objetivo?: string;
  fortalezas: string;
  oportunidades: string;
  debilidades: string;
  amenazas: string;
  metaProyectada?: string;
  proyeccionesPorHito?: Record<number, string>;
  metasProximoAnio?: Record<number, { cantidad?: string; porcentaje?: string }>;
  metasDirectorPorSeccion?: Record<
    string,
    Record<number, { cantidad?: string; porcentaje?: string }>
  >;
  actividadesProximoAnio?: string;
  accionEstrategica?: string;
  actividadesOperativas?: string;
  cronogramaResponsable?: string;
  arbolProblemas?: ArbolProblemasData;
  arbolObjetivos?: ArbolObjetivosData;
  matrizCame?: MatrizCameData;
}

type HitoColumn = HitoColumnBase;

const VERT_SNAP_STYLE: React.CSSProperties = { scrollSnapAlign: 'start none' };
const HORIZ_SNAP_STYLE: React.CSSProperties = { scrollSnapAlign: 'none start' };

interface HitoStat {
  puntaje: number;
  puntajeMaximo?: number | null;
  totalEstudiantes: number;
  nivel: string;
  satisfactorioCount?: number;
  satisfactorioPct?: number;
}

interface NivelBreakdownItem {
  nivel: string;
  color?: string;
  count: number;
  percentage: number;
}

interface MatrizFodaRow {
  rowKey: string;
  gradoCatKey: string;
  areaKey: string;
  areaNombre: string;
  nivelKey: string;
  nivelLabel: string;
  nivelOrder: number;
  gradoKey: string;
  gradoLabel: string;
  gradoOrder: number;
  seccion: string;
  isGradoPromedio?: boolean;
  seccionesData?: Array<{
    seccion: string;
    hitos: Record<number, HitoStat>;
  }>;
  hitos: Record<number, HitoStat>;
  tendenciaDelta: number | null;
  proyeccionSugerida: number | null;
  nivel: string;
  nivelColor?: string;
  nivelBreakdown: NivelBreakdownItem[];
  puntaje: number;
  puntajeMaximo?: number | null;
  totalEstudiantes: number;
  etapaNombre: string;
  evaluacionNombre: string;
}

const MESES_CORTOS = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Oct',
  'Nov',
  'Dic',
];

const formatMesCorto = (mes?: number | string): string | undefined => {
  const m = Number(mes);
  if (!Number.isFinite(m)) return undefined;
  // soporta tanto 0-11 como 1-12 si existiera, en el proyecto currentMonth es 0-11 o 1-12
  if (m >= 0 && m <= 11) return MESES_CORTOS[m];
  if (m === 12) return MESES_CORTOS[11];
  return undefined;
};

const EMPTY_FODA: FodaEntry = {
  objetivo: '',
  fortalezas: '',
  oportunidades: '',
  debilidades: '',
  amenazas: '',
};

const NIVEL_COLOR_TOKEN_MAP: Record<string, string> = {
  nivelsatisfactorio: '#9bbb58',
  nivelenproceso: '#f89646',
  niveleninicio: '#a64e4d',
  nivelprevioinicio: '#a5a5a5',
  nivelprevioalinicio: '#a5a5a5',
};

const TAILWIND_COLOR_HEX_MAP: Array<[string, string]> = [
  ['emerald', '#10b981'],
  ['green', '#10b981'],
  ['teal', '#14b8a6'],
  ['amber', '#f59e0b'],
  ['yellow', '#eab308'],
  ['orange', '#f97316'],
  ['rose', '#f43f5e'],
  ['red', '#ef4444'],
  ['violet', '#8b5cf6'],
  ['purple', '#a855f7'],
  ['indigo', '#6366f1'],
  ['blue', '#3b82f6'],
  ['sky', '#0ea5e9'],
];

const normalizeNivelBgColor = (customColor: unknown, nivel: string): string => {
  const raw = typeof customColor === 'string' ? customColor.trim() : '';
  const lowerRaw = raw.toLowerCase();

  const isWhiteOrTransparent =
    !raw ||
    lowerRaw === '#fff' ||
    lowerRaw === '#ffffff' ||
    lowerRaw === 'white' ||
    lowerRaw === 'transparent' ||
    lowerRaw.replace(/\s+/g, '') === 'rgb(255,255,255)';

  if (!isWhiteOrTransparent) {
    if (NIVEL_COLOR_TOKEN_MAP[lowerRaw]) {
      return NIVEL_COLOR_TOKEN_MAP[lowerRaw];
    }
    if (/^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/.test(raw)) {
      return raw;
    }
    if (/^(rgb|hsl)a?\([^)]+\)$/i.test(raw)) {
      return raw;
    }
    const matchedTw = TAILWIND_COLOR_HEX_MAP.find(([token]) => lowerRaw.includes(token));
    if (matchedTw) {
      return matchedTw[1];
    }
  }

  const lower = (nivel || '').toLowerCase();
  if (lower.includes('satisfactorio') || lower.includes('logrado') || lower.includes('destacado')) {
    return '#9bbb58';
  }
  if (lower.includes('proceso')) return '#f89646';
  if (lower.includes('previo')) return '#a5a5a5';
  if (lower.includes('inicio')) return '#a64e4d';
  return '#64748b';
};

const getContrastTextColor = (bgColor: string): string => {
  const hex = bgColor.trim().replace('#', '');
  if (/^[0-9a-fA-F]{3}$/.test(hex) || /^[0-9a-fA-F]{6}$/.test(hex)) {
    const fullHex =
      hex.length === 3
        ? hex
            .split('')
            .map((c) => c + c)
            .join('')
        : hex;
    const r = parseInt(fullHex.slice(0, 2), 16);
    const g = parseInt(fullHex.slice(2, 4), 16);
    const b = parseInt(fullHex.slice(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.68 ? '#0f172a' : '#ffffff';
  }
  return '#ffffff';
};

const resolveNivelStyle = (nivel: string, customColor?: string) => {
  const bg = normalizeNivelBgColor(customColor, nivel);
  return {
    backgroundColor: bg,
    color: getContrastTextColor(bg),
    borderColor: bg,
  };
};

const getNivelFromPuntaje = (
  puntaje: number,
  nivelYPuntaje?: Array<{ nivel?: string; min?: number; max?: number; color?: string }>
): { nivel: string; color?: string } => {
  if (!Array.isArray(nivelYPuntaje) || nivelYPuntaje.length === 0) {
    return { nivel: 'Sin escala' };
  }

  const exact = nivelYPuntaje.find((n) => {
    const min = Number(n.min ?? -Infinity);
    const max = Number(n.max ?? Infinity);
    return puntaje >= min && puntaje <= max;
  });

  if (exact && exact.nivel) {
    return { nivel: exact.nivel, color: exact.color };
  }

  // Fallback al nivel más cercano por límite
  let closest = nivelYPuntaje[0];
  let bestDist = Infinity;
  for (const n of nivelYPuntaje) {
    const mid = (Number(n.min ?? 0) + Number(n.max ?? 0)) / 2;
    const dist = Math.abs(puntaje - mid);
    if (dist < bestDist) {
      bestDist = dist;
      closest = n;
    }
  }
  return { nivel: closest?.nivel || 'Sin definir', color: closest?.color };
};

const TAB_DESCRIPTIONS: Record<
  GestionEstrategicaTabKey,
  { title: string; description: string }
> = {
  general: {
    title: 'Matriz General',
    description: 'Vista consolidada con todas las secciones estratégicas.',
  },
  'evaluacion-cierre': {
    title: 'Evaluación de Cierre',
    description: 'Distribución por niveles de logro, cantidad de estudiantes y porcentajes.',
  },
  foda: {
    title: 'Matriz FODA',
    description: 'Análisis de fortalezas, debilidades, amenazas y oportunidades por aula.',
  },
  'arbol-problemas': {
    title: 'Árbol de Problemas',
    description: 'Identificación de efectos, problema central y causas directas e indirectas.',
  },
  'arbol-objetivos': {
    title: 'Árbol de Objetivos',
    description: 'Definición de fines, objetivo central y estrategias de solución.',
  },
  'matriz-came': {
    title: 'Matriz CAME Puente',
    description: 'Cruce estratégico entre el FODA y los árboles de problemas y objetivos.',
  },
  proyeccion: {
    title: 'Hitos y Proyección',
    description: 'Seguimiento por hitos, metas proyectadas y gráfico comparativo de tendencia.',
  },
  busqueda: {
    title: 'Búsqueda',
    description: 'Consulta en solo lectura de matrices definitivas enviadas.',
  },
};

const SIN_ESPECIFICAR_LABEL = 'Sin especificar';

interface PendingProyeccionStage {
  gradoCatKey: string;
  gradoPart: string;
  catPart: string;
  stageIdx: number;
  etapa: any;
  evalId: string;
}

async function runWithConcurrencyLimit<T, R>(
  items: T[],
  limit: number,
  worker: (item: T, index: number) => Promise<R>
): Promise<R[]> {
  if (items.length === 0) return [];
  const results: R[] = new Array(items.length);
  let cursor = 0;
  const runners = Array.from(
    { length: Math.min(Math.max(1, limit), items.length) },
    async () => {
      while (cursor < items.length) {
        const idx = cursor++;
        results[idx] = await worker(items[idx], idx);
      }
    }
  );
  await Promise.all(runners);
  return results;
}

interface CompactEspecialistaStage {
  gradoCatKey: string;
  gradoPart: string;
  catPart: string;
  stageIdx: number;
  etapa: any;
  evalId: string;
  evalData: Record<string, any>;
  alumnos: Array<{
    regionId?: string;
    puntaje: number;
    seccion: string;
    distrito: string;
    caracteristica: string;
    _bucketCount?: number;
    _bucketSum?: number;
    _bucketSatCount?: number;
    _bucketNivelCounts?: Record<string, number>;
  }>;
}

const getMaxPuntajeFromNivelesCfg = (
  niveles?: Array<{ max?: number }>
): number | null => {
  if (!Array.isArray(niveles) || niveles.length === 0) return null;
  const maxVals = niveles
    .map((n) => Number(n?.max))
    .filter((v) => Number.isFinite(v) && v > 0);
  return maxVals.length > 0 ? Math.max(...maxVals) : null;
};

const computeTrendAndProjectionFromHitos = (hitosMap: Record<number, HitoStat>) => {
  const indices = Object.keys(hitosMap)
    .map(Number)
    .sort((a, b) => a - b);
  if (indices.length < 2) {
    return { tendenciaDelta: null, proyeccionSugerida: null };
  }
  const first = hitosMap[indices[0]].puntaje;
  const last = hitosMap[indices[indices.length - 1]].puntaje;
  const delta = last - first;
  const avgStep = delta / (indices.length - 1);
  const proy = Math.max(0, Math.round(last + avgStep));
  return { tendenciaDelta: delta, proyeccionSugerida: proy };
};

const buildNivelBreakdownFromAlumnos = (
  alumnosList: any[],
  nivelesConfig?: Array<{ nivel?: string; min?: number; max?: number; color?: string }>,
  fallbackNivel?: string,
  fallbackColor?: string
): NivelBreakdownItem[] => {
  const total = alumnosList.reduce(
    (acc, al) => acc + (typeof al._bucketCount === 'number' ? al._bucketCount : 1),
    0
  );
  if (!Array.isArray(nivelesConfig) || nivelesConfig.length === 0) {
    return [
      {
        nivel: fallbackNivel || 'Sin escala',
        color: fallbackColor,
        count: total,
        percentage: total > 0 ? 100 : 0,
      },
    ];
  }

  const sortedNiveles = [...nivelesConfig].sort(
    (a, b) => Number(b.max ?? b.min ?? 0) - Number(a.max ?? a.min ?? 0)
  );
  const counts = new Map<string, number>();
  sortedNiveles.forEach((n) => {
    const label = (n.nivel || 'Sin definir').trim();
    if (!counts.has(label)) counts.set(label, 0);
  });

  alumnosList.forEach((al) => {
    if (al._bucketNivelCounts && typeof al._bucketNivelCounts === 'object') {
      Object.entries(al._bucketNivelCounts as Record<string, number>).forEach(
        ([lbl, cnt]) => {
          const cleanLbl = String(lbl || 'Sin definir').trim();
          counts.set(cleanLbl, (counts.get(cleanLbl) || 0) + Number(cnt || 0));
        }
      );
      return;
    }
    const pVal = Number(al.puntaje ?? al.nota ?? 0);
    const safeVal = Number.isFinite(pVal) ? pVal : 0;
    const resolved = getNivelFromPuntaje(safeVal, nivelesConfig);
    const label = (resolved.nivel || 'Sin definir').trim();
    counts.set(label, (counts.get(label) || 0) + 1);
  });

  return sortedNiveles.map((n) => {
    const label = (n.nivel || 'Sin definir').trim();
    const count = counts.get(label) || 0;
    return {
      nivel: label,
      color: n.color,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0,
    };
  });
};

export { filterEffectiveGradosEntries };

const buildStageBatchKey = (
  evalId: string,
  year: number | string,
  month: number | string
): string => `${evalId}__${year}__${month}`;

const mapDirectorStageResponseToAlumnos = (
  itemResp: any,
  formatSeccionFn: (raw: unknown) => string
): any[] => {
  if (!itemResp?.success) return [];
  const buckets = Array.isArray(itemResp.buckets) ? itemResp.buckets : [];
  if (buckets.length > 0) {
    return buckets.flatMap((b: any) => {
      const cnt = Number(b.count || 0);
      if (cnt <= 0) return [];
      const avgScore = Math.round(Number(b.sumPuntaje || 0) / cnt);
      return [
        {
          puntaje: avgScore,
          seccion: formatSeccionFn(b.seccion),
          _bucketCount: cnt,
          _bucketSum: Number(b.sumPuntaje || 0),
          _bucketSatCount: Number(b.satCount || 0),
          _bucketNivelCounts: b.nivelCounts || {},
        },
      ];
    });
  }
  return Array.isArray(itemResp.estudiantes) ? itemResp.estudiantes : [];
};

const extractDirectorBatchResult = (
  batchRespData: any,
  batchKey: string
): any => {
  if (!batchRespData?.success) return null;
  if (batchRespData.results && typeof batchRespData.results === 'object') {
    return batchRespData.results[batchKey] || null;
  }
  // Fallback de compatibilidad para mocks o respuestas de ítem único
  return batchRespData;
};

const parseRosterGradoNumber = (val?: string | number | null): number | null => {
  if (val === undefined || val === null || val === '') return null;
  const num = Number(val);
  if (Number.isFinite(num) && num > 0) return num;
  const match = String(val).match(/\d+/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
};

const computeMetaPctFromCantidad = (
  rawCantidad: string,
  totalBase: number
): string => {
  const trimmed = rawCantidad.trim();
  if (trimmed === '') return '';
  const numVal = Number(trimmed);
  if (!Number.isFinite(numVal) || numVal < 0 || totalBase <= 0) return '';
  return String(Math.min(100, Math.round((numVal / totalBase) * 100)));
};

const resolveProtectedMetaPctDisplay = (
  cantidad: string | undefined,
  storedPorcentaje: string | undefined,
  effectiveDenominator: number
): string => {
  const trimmedCant = (cantidad ?? '').trim();
  if (trimmedCant !== '' && effectiveDenominator > 0) {
    const computed = computeMetaPctFromCantidad(trimmedCant, effectiveDenominator);
    return computed ? `${computed}%` : '';
  }
  const trimmedPct = (storedPorcentaje ?? '').trim().replace(/%$/, '');
  return trimmedPct ? `${trimmedPct}%` : '';
};

const renderProtectedMetaPctCell = ({
  displayValue,
  placeholder = '%',
  ariaLabel,
  bodyTintClass,
  paddingClass = 'p-1',
  dataFodaCell,
}: {
  displayValue: string;
  placeholder?: string;
  ariaLabel: string;
  bodyTintClass: string;
  paddingClass?: string;
  dataFodaCell?: string;
}) => (
  <div className={`${paddingClass} flex items-center justify-center ${bodyTintClass}`}>
    <input
      type="text"
      readOnly
      tabIndex={-1}
      aria-readonly="true"
      data-foda-cell={dataFodaCell}
      value={displayValue}
      placeholder={placeholder}
      aria-label={ariaLabel}
      title="Porcentaje protegido: se calcula automáticamente según la cantidad (N°)"
      className="w-14 mx-auto block px-1 py-1 rounded-lg border border-slate-200/90 bg-slate-100/90 text-center text-xs font-bold text-slate-700 placeholder-slate-400 cursor-not-allowed select-none focus:outline-none"
    />
  </div>
);

const resolveDirectorStudentCounts = (
  row: MatrizFodaRow,
  rosterByGradoSeccion: Record<string, Record<string, number>>
): {
  gradoEvaluadosTotal: number;
  gradoRosterTotal: number;
  gradoEffectiveDenominator: number;
  bySeccion: Record<
    string,
    { evaluados: number; rosterTotal: number; effectiveDenominator: number }
  >;
} => {
  const gradoKey =
    Number.isFinite(row.gradoOrder) && row.gradoOrder > 0 && row.gradoOrder < 999
      ? String(row.gradoOrder)
      : String(parseRosterGradoNumber(row.gradoLabel) ?? '');
  const gradeRosterMap = gradoKey ? rosterByGradoSeccion[gradoKey] || {} : {};
  const bySeccion: Record<
    string,
    { evaluados: number; rosterTotal: number; effectiveDenominator: number }
  > = {};

  let sumSecEvaluados = 0;
  let sumSecRoster = 0;

  (row.seccionesData || []).forEach((secItem) => {
    const secIndices = Object.keys(secItem.hitos)
      .map(Number)
      .sort((a, b) => a - b);
    const lastSecIdx = secIndices.length > 0 ? secIndices[secIndices.length - 1] : -1;
    const evaluados =
      lastSecIdx >= 0 ? Number(secItem.hitos[lastSecIdx]?.totalEstudiantes ?? 0) : 0;
    const rosterTotal = Number(gradeRosterMap[secItem.seccion] ?? 0);
    const effectiveDenominator = rosterTotal > 0 ? rosterTotal : evaluados;

    bySeccion[secItem.seccion] = {
      evaluados,
      rosterTotal,
      effectiveDenominator,
    };
    sumSecEvaluados += evaluados;
    sumSecRoster += rosterTotal;
  });

  const allGradeRosterSum = Object.values(gradeRosterMap).reduce(
    (acc, val) => acc + (Number.isFinite(val) && val > 0 ? val : 0),
    0
  );
  const gradoRosterTotal = allGradeRosterSum > 0 ? allGradeRosterSum : sumSecRoster;
  const gradoEvaluadosTotal =
    sumSecEvaluados > 0 ? sumSecEvaluados : Number(row.totalEstudiantes ?? 0);
  const gradoEffectiveDenominator =
    gradoRosterTotal > 0 ? gradoRosterTotal : gradoEvaluadosTotal;

  return {
    gradoEvaluadosTotal,
    gradoRosterTotal,
    gradoEffectiveDenominator,
    bySeccion,
  };
};

const resolveDocenteStudentCounts = (
  row: MatrizFodaRow,
  rosterByGradoSeccion: Record<string, Record<string, number>>
): { evaluados: number; rosterTotal: number; effectiveDenominator: number } => {
  const gradoKey =
    Number.isFinite(row.gradoOrder) && row.gradoOrder > 0 && row.gradoOrder < 999
      ? String(row.gradoOrder)
      : String(parseRosterGradoNumber(row.gradoLabel) ?? '');
  const secKey = row.seccion || '';
  const rosterTotal =
    gradoKey && secKey ? Number(rosterByGradoSeccion[gradoKey]?.[secKey] ?? 0) : 0;
  const evaluados = Number(row.totalEstudiantes ?? 0);
  return {
    evaluados,
    rosterTotal,
    effectiveDenominator: rosterTotal > 0 ? rosterTotal : evaluados,
  };
};

const renderDocenteCountsBlock = (
  row: MatrizFodaRow,
  rosterByGradoSeccion: Record<string, Record<string, number>>,
  extraClassName = ''
) => {
  const docCounts = resolveDocenteStudentCounts(row, rosterByGradoSeccion);
  return (
    <div
      data-testid={`doc-sec-counts-${row.rowKey}`}
      className={`flex flex-col items-center gap-0.5 text-[11px] leading-tight font-medium text-slate-600 ${extraClassName}`.trim()}
    >
      <span className="whitespace-nowrap">
        Evaluados:{' '}
        <strong className="font-bold text-slate-800">{docCounts.evaluados}</strong>
      </span>
      <span className="whitespace-nowrap">
        Estudiantes:{' '}
        <strong className="font-bold text-slate-800">{docCounts.rosterTotal}</strong>
      </span>
    </div>
  );
};

const aggregateRosterSnapsByGradoSeccion = (
  rosterSnaps: Array<{ docs: Array<{ id: string; data: () => Record<string, any> }> } | null>,
  formatSeccionFn: (raw: unknown) => string
): Record<string, Record<string, number>> => {
  const seenPerGradoSeccion = new Map<string, Set<string>>();
  rosterSnaps.forEach((snap) => {
    if (!snap) return;
    snap.docs.forEach((docSnap) => {
      const dat = docSnap.data() || {};
      const gradoNum = parseRosterGradoNumber(dat.grado);
      if (gradoNum === null) return;
      const secLabel = formatSeccionFn(dat.seccion);
      const bucketKey = `${gradoNum}__${secLabel}`;
      const studentKey = String(dat.dni || docSnap.id || '').trim();
      if (!studentKey) return;
      let seenSet = seenPerGradoSeccion.get(bucketKey);
      if (!seenSet) {
        seenSet = new Set<string>();
        seenPerGradoSeccion.set(bucketKey, seenSet);
      }
      seenSet.add(studentKey);
    });
  });

  const nextRoster: Record<string, Record<string, number>> = {};
  seenPerGradoSeccion.forEach((seenSet, bucketKey) => {
    const splitIdx = bucketKey.indexOf('__');
    if (splitIdx < 0) return;
    const gradoKey = bucketKey.slice(0, splitIdx);
    const secLabel = bucketKey.slice(splitIdx + 2);
    if (!nextRoster[gradoKey]) nextRoster[gradoKey] = {};
    nextRoster[gradoKey][secLabel] = seenSet.size;
  });
  return nextRoster;
};

const buildConsolidatedRowFromValidStages = ({
  gradoCatKey,
  gradoPart,
  catPart,
  validStages,
  getAreaNameFn,
  formatSeccionFn,
}: {
  gradoCatKey: string;
  gradoPart: string;
  catPart: string;
  validStages: Array<{
    stageIdx: number;
    etapa: any;
    evalId: string;
    evalData: Record<string, any>;
    alumnos: any[];
  }>;
  getAreaNameFn: (catId: string, evalCategoria?: string | number) => string;
  formatSeccionFn: (rawSeccion: unknown) => string;
}): MatrizFodaRow | null => {
  if (validStages.length === 0) return null;
  const refEval = validStages[validStages.length - 1];
  const parsedGradoPart = Number(gradoPart);
  const gradoNum =
    Number.isFinite(parsedGradoPart) && parsedGradoPart > 0
      ? parsedGradoPart
      : Number(refEval.evalData.grado ?? 0);
  const areaNombre = getAreaNameFn(catPart || '', refEval.evalData.categoria ?? gradoCatKey);
  const gradoLabel = gradoNum > 0 ? `${gradoNum}°` : gradoPart || '-';
  const rowNivelInfo = resolveRowNivelInfo(gradoNum, refEval.evalData.nivel);

  const gradoHitos: Record<number, HitoStat> = {};
  const seccionesHitos = new Map<string, Record<number, HitoStat>>();

  validStages.forEach(({ stageIdx, evalData, alumnos }) => {
    const seccionStageMap = new Map<string, { sum: number; count: number; satCount: number }>();
    let stageSum = 0;
    let stageCount = 0;
    let stageSatCount = 0;

    const nivelesCfg = Array.isArray(evalData.nivelYPuntaje) ? evalData.nivelYPuntaje : [];
    const satNivelObj =
      nivelesCfg.find((n: any) =>
        (n.nivel || '').toLowerCase().includes('satisfactorio')
      ) ||
      [...nivelesCfg].sort(
        (a: any, b: any) => Number(b.max ?? b.min ?? 0) - Number(a.max ?? a.min ?? 0)
      )[0];
    const satNivelName = (satNivelObj?.nivel || '').trim().toLowerCase();

    alumnos.forEach((al) => {
      const sec = formatSeccionFn(al.seccion);
      const cur = seccionStageMap.get(sec) || { sum: 0, count: 0, satCount: 0 };
      if (typeof al._bucketCount === 'number') {
        const bCount = al._bucketCount;
        const bSum = Number(al._bucketSum ?? 0);
        const bSat = Number(al._bucketSatCount ?? 0);
        cur.sum += bSum;
        cur.count += bCount;
        cur.satCount += bSat;
        seccionStageMap.set(sec, cur);
        stageSum += bSum;
        stageCount += bCount;
        stageSatCount += bSat;
        return;
      }
      const puntajeVal = Number(al.puntaje ?? al.nota ?? 0);
      const safeVal = Number.isFinite(puntajeVal) ? puntajeVal : 0;
      const alNivel = getNivelFromPuntaje(safeVal, evalData.nivelYPuntaje)
        .nivel.trim()
        .toLowerCase();
      const isSat = satNivelName !== '' && alNivel === satNivelName;

      cur.sum += safeVal;
      cur.count += 1;
      if (isSat) cur.satCount += 1;
      seccionStageMap.set(sec, cur);

      stageSum += safeVal;
      stageCount += 1;
      if (isSat) stageSatCount += 1;
    });

    if (stageCount > 0) {
      const promGradoStage = Math.round(stageSum / stageCount);
      const nivelGradoStage = getNivelFromPuntaje(promGradoStage, evalData.nivelYPuntaje);
      gradoHitos[stageIdx] = {
        puntaje: promGradoStage,
        totalEstudiantes: stageCount,
        nivel: nivelGradoStage.nivel,
        satisfactorioCount: stageSatCount,
        satisfactorioPct: Math.round((stageSatCount / stageCount) * 100),
      };
    }

    seccionStageMap.forEach((stat, sec) => {
      const promSec = stat.count > 0 ? Math.round(stat.sum / stat.count) : 0;
      const nivelSec = getNivelFromPuntaje(promSec, evalData.nivelYPuntaje);
      const existingSecHitos = seccionesHitos.get(sec) || {};
      existingSecHitos[stageIdx] = {
        puntaje: promSec,
        totalEstudiantes: stat.count,
        nivel: nivelSec.nivel,
        satisfactorioCount: stat.satCount,
        satisfactorioPct:
          stat.count > 0 ? Math.round((stat.satCount / stat.count) * 100) : 0,
      };
      seccionesHitos.set(sec, existingSecHitos);
    });
  });

  const gradoIndices = Object.keys(gradoHitos).map(Number).sort((a, b) => a - b);
  if (gradoIndices.length === 0) return null;

  const lastIdx = gradoIndices[gradoIndices.length - 1];
  const lastStat = gradoHitos[lastIdx];
  const lastStageRef = validStages.find((s) => s.stageIdx === lastIdx) || refEval;
  const nivelInfo = getNivelFromPuntaje(lastStat.puntaje, lastStageRef.evalData.nivelYPuntaje);
  const { tendenciaDelta, proyeccionSugerida } = computeTrendAndProjectionFromHitos(gradoHitos);
  const puntajeMaximo = getMaxPuntajeFromNivelesCfg(lastStageRef.evalData.nivelYPuntaje);
  const nivelBreakdown = buildNivelBreakdownFromAlumnos(
    lastStageRef.alumnos,
    lastStageRef.evalData.nivelYPuntaje,
    nivelInfo.nivel,
    nivelInfo.color
  );

  const sortedSeccionesData = Array.from(seccionesHitos.entries())
    .sort(([a], [b]) => a.localeCompare(b, 'es'))
    .map(([sec, secHitos]) => ({ seccion: sec, hitos: secHitos }));

  return {
    rowKey: `${gradoCatKey}__PROMEDIO_GRADO`,
    gradoCatKey,
    areaKey: `${catPart || areaNombre}`,
    areaNombre,
    nivelKey: rowNivelInfo.nivelKey,
    nivelLabel: rowNivelInfo.nivelLabel,
    nivelOrder: rowNivelInfo.nivelOrder,
    gradoKey: `${catPart || areaNombre}__${gradoLabel}`,
    gradoLabel,
    gradoOrder: Number.isFinite(gradoNum) ? gradoNum : 999,
    seccion: '',
    isGradoPromedio: false,
    seccionesData: sortedSeccionesData,
    hitos: gradoHitos,
    tendenciaDelta,
    proyeccionSugerida,
    nivel: nivelInfo.nivel,
    nivelColor: nivelInfo.color,
    nivelBreakdown,
    puntaje: lastStat.puntaje,
    puntajeMaximo,
    totalEstudiantes: lastStat.totalEstudiantes,
    etapaNombre: lastStageRef.etapa.nombre || 'Última etapa',
    evaluacionNombre: lastStageRef.evalData.nombre || lastStageRef.evalId,
  };
};

export interface DirectorMatrizFodaTourContext {
  canEditHeroTitle: boolean;
  hasSaveControls: boolean;
  hasHistorialBtn: boolean;
}

export interface DirectorMatrizFodaProps {
  role?: 'director' | 'docente' | 'especialista' | 'admin';
  /** Habilita personalización de UI exclusiva de DREP/Admin (títulos del hero, nombres de pestañas y paleta) */
  canCustomizeUi?: boolean;
  onOpenTour?: () => void;
  tourStorageKey?: string;
  disableInternalTour?: boolean;
  onTourContextChange?: (context: DirectorMatrizFodaTourContext) => void;
}

export const DirectorMatrizFoda: React.FC<DirectorMatrizFodaProps> = ({
  role = 'director',
  canCustomizeUi,
  onOpenTour,
  tourStorageKey,
  disableInternalTour = false,
  onTourContextChange,
}) => {
  const isDocente = role === 'docente';
  const isEspecialista = role === 'especialista';
  const isAdminRole = role === 'admin';
  const isTerritorialRole = isEspecialista || isAdminRole;
  const isDirectorRole = !isDocente && !isTerritorialRole;
  const visibleTabs = isEspecialista
    ? ESPECIALISTA_GESTION_ESTRATEGICA_TAB_ORDER
    : isAdminRole
      ? ESPECIALISTA_GESTION_ESTRATEGICA_TAB_ORDER.filter((t) => t !== 'busqueda')
      : isDirectorRole
        ? DIRECTOR_GESTION_ESTRATEGICA_TAB_ORDER
        : GESTION_ESTRATEGICA_TAB_ORDER;
  const { currentUserData, categorias: contextCategorias } = useGlobalContext();
  const isSubdirector = isDirectorRole && isSubdirectorRol(currentUserData);
  const directorEquipoDni = isDirectorRole
    ? resolveDirectorEquipoDni(currentUserData)
    : '';
  const isSubdirectorSinDirector =
    isSubdirector &&
    !String(currentUserData?.dniDirectorTitular || '').trim();
  const isTeamCollaborativeRole = isEspecialista || isDirectorRole;
  const isTwoStepSaveRole = isTeamCollaborativeRole || isDocente;
  const isDefinitivePublishRole = isDirectorRole || isDocente;
  const directorCargoLabel = isSubdirector ? 'Sub-director' : 'Director';
  const {
    campanas,
    campanasHabilitadasParaDirector,
    campanasHabilitadasParaEspecialista,
    campanasHabilitadasParaDocente,
    indicadoresPorCampana,
    mesesVirtualesPorCampana = {},
    loading: loadingConfig,
  } = useGestionEstrategicaConfig();

  const campanasHabilitadasParaRol = useMemo(() => {
    if (isAdminRole) {
      return campanas ?? campanasHabilitadasParaDirector;
    }
    if (isDocente) {
      return campanasHabilitadasParaDocente ?? campanasHabilitadasParaDirector;
    }
    if (isEspecialista) {
      return campanasHabilitadasParaEspecialista ?? campanasHabilitadasParaDirector;
    }
    return campanasHabilitadasParaDirector;
  }, [
    isAdminRole,
    isDocente,
    isEspecialista,
    campanas,
    campanasHabilitadasParaDirector,
    campanasHabilitadasParaDocente,
    campanasHabilitadasParaEspecialista,
  ]);
  const {
    tabLabels,
    heroTitle,
    heroTitles,
    paletteId,
    paletteIds,
    customColor,
    customColors,
    saveTabLabel,
    saveHeroTitles,
    savePaletteForRole,
    saveCustomColorForRole,
    isSaving: isSavingTabLabel,
  } = useGestionEstrategicaTabsConfig(role);
  const [livePreviewColor, setLivePreviewColor] = useState<{
    roleKey: string;
    hexColor: string;
  } | null>(null);
  const effectivePaletteId =
    livePreviewColor && livePreviewColor.roleKey === role ? 'custom' : paletteId;
  const effectiveCustomColor =
    livePreviewColor && livePreviewColor.roleKey === role
      ? livePreviewColor.hexColor
      : customColor;
  const palette = useMemo(
    () => getGestionEstrategicaPalette(effectivePaletteId, effectiveCustomColor),
    [effectivePaletteId, effectiveCustomColor]
  );
  const paletteRoleOptions: readonly PaletteRoleOption[] = useMemo(
    () => [
      { key: 'admin', label: 'Admin' },
      { key: 'especialista', label: 'Especialistas' },
      { key: 'director', label: 'Director' },
      { key: 'docente', label: 'Docentes' },
    ],
    []
  );
  const [exportMenuOpen, setExportMenuOpen] = useState(false);
  const [exportingFormat, setExportingFormat] = useState<'excel' | 'pdf' | 'word' | null>(null);
  const exportMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!exportMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (
        exportMenuOpen &&
        exportMenuRef.current &&
        !exportMenuRef.current.contains(e.target as Node)
      ) {
        setExportMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExportMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [exportMenuOpen]);
  const [heroTitlesModalOpen, setHeroTitlesModalOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const canCustomize = canCustomizeUi !== undefined ? canCustomizeUi : isAdminRole;
  const canEditHeroTitle = canCustomize;

  const [selectedCampanaId, setSelectedCampanaId] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [campaignYear, setCampaignYear] = useState<number | null>(null);
  const [filterArea, setFilterArea] = useState<string>('all');
  const [filterUgel, setFilterUgel] = useState<string>(() =>
    role === 'admin' ? '' : 'all'
  );
  const isAdminSelectionIncomplete = isAdminRole && !filterUgel;
  const [filterCaracteristica, setFilterCaracteristica] = useState<string>('all');
  const [filterDistrito, setFilterDistrito] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<GestionEstrategicaTabKey>('general');
  const [tabDirection, setTabDirection] = useState<'initial' | 'forward' | 'backward'>('initial');
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [showEvaluacionCierre, setShowEvaluacionCierre] = useState<boolean>(true);
  const [showFoda, setShowFoda] = useState<boolean>(true);
  const [showArbolProblemas, setShowArbolProblemas] = useState<boolean>(true);
  const [showArbolObjetivos, setShowArbolObjetivos] = useState<boolean>(true);
  const [showMatrizCame, setShowMatrizCame] = useState<boolean>(true);
  const [showProyeccion, setShowProyeccion] = useState<boolean>(true);

  const [hitoColumns, setHitoColumns] = useState<HitoColumn[]>([]);
  const [rows, setRows] = useState<MatrizFodaRow[]>([]);
  const [directorRosterByGradoSeccion, setDirectorRosterByGradoSeccion] = useState<
    Record<string, Record<string, number>>
  >({});
  const [territorialRosterBuckets, setTerritorialRosterBuckets] = useState<
    Array<{
      regionId: string;
      grado: number;
      seccion: string;
      distrito: string;
      caracteristica: string;
      count: number;
    }>
  >([]);
  const territorialPadronCacheRef = useRef<
    Map<
      string,
      Array<{
        regionId: string;
        grado: number;
        seccion: string;
        distrito: string;
        caracteristica: string;
        count: number;
      }>
    >
  >(new Map());
  const [especialistaRawStages, setEspecialistaRawStages] = useState<CompactEspecialistaStage[]>([]);
  const especialistaRawStagesRef = useRef<CompactEspecialistaStage[]>([]);
  const hitoColumnsRef = useRef<HitoColumn[]>([]);
  const realHitosRef = useRef<HitoColumn[]>([]);
  const [caracteristicaCatalog, setCaracteristicaCatalog] = useState<
    Array<{ id: string; name: string }>
  >([]);
  const caracteristicaCatalogRef = useRef<Array<{ id: string; name: string }>>([]);
  const [loadingRows, setLoadingRows] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === 'undefined' || loadingConfig || loadingRows) return;
    try {
      const storageKey =
        tourStorageKey || getGestionEstrategicaTourStorageKey(role, 'matriz');
      if (window.localStorage.getItem(storageKey)) return;
      const timer = window.setTimeout(() => {
        if (onOpenTour) {
          onOpenTour();
        } else if (!disableInternalTour) {
          setIsTourOpen(true);
        }
      }, 500);
      return () => window.clearTimeout(timer);
    } catch {
      return undefined;
    }
  }, [loadingConfig, loadingRows, role, tourStorageKey, onOpenTour, disableInternalTour]);
  const [hasPendingProyeccionStages, setHasPendingProyeccionStages] = useState<boolean>(false);
  const [loadingProyeccionStages, setLoadingProyeccionStages] = useState<boolean>(false);
  const [loadingProgressiveAreas, setLoadingProgressiveAreas] = useState<{
    completed: number;
    total: number;
    pendingAreas: string[];
  } | null>(null);
  const pendingProyeccionStagesRef = useRef<PendingProyeccionStage[]>([]);
  const inFlightProyeccionRef = useRef<Promise<{
    rows: MatrizFodaRow[];
    hitoColumns: HitoColumn[];
  } | null> | null>(null);
  const activeScopeCacheKeyRef = useRef<string>('');
  const proySentinelRef = useRef<HTMLTableCellElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const theadRef = useRef<HTMLTableSectionElement | null>(null);
  const stickyGradoThRef = useRef<HTMLTableCellElement | null>(null);
  const [theadHeight, setTheadHeight] = useState<number>(0);
  const [stickyLeftWidth, setStickyLeftWidth] = useState<number>(0);
  const [tableScrollHeight, setTableScrollHeight] = useState<number>(0);

  const [fodaValues, setFodaValues] = useState<Record<string, FodaEntry>>({});
  const [savedFodaValues, setSavedFodaValues] = useState<Record<string, FodaEntry>>({});
  const [officialFodaValues, setOfficialFodaValues] = useState<Record<string, FodaEntry>>({});
  const [teamDraftRows, setTeamDraftRows] = useState<Record<string, FodaEntry>>({});
  const [teamDraftClearedFields, setTeamDraftClearedFields] = useState<Record<string, boolean>>({});
  const [teamDraftAuthors, setTeamDraftAuthors] = useState<Record<string, FodaTeamFieldAuthor>>({});
  const [teamDraftMeta, setTeamDraftMeta] = useState<FodaTeamDraftMeta | null>(null);
  const [teamDraftVersion, setTeamDraftVersion] = useState<number>(0);
  const [savingDraft, setSavingDraft] = useState<boolean>(false);
  const savingDraftLockRef = useRef<boolean>(false);
  const [draftRestored, setDraftRestored] = useState<boolean>(false);
  const draftReadyKeyRef = useRef<string | null>(null);
  const evalDocCacheRef = useRef<Map<string, Record<string, any> | null>>(new Map());
  const directorMetaCacheRef = useRef<
    Map<string, { distrito: string; caracteristica: string }>
  >(new Map());
  const campaignCacheRef = useRef<
    Map<
      string,
      {
        rows: MatrizFodaRow[];
        especialistaRawStages?: CompactEspecialistaStage[];
        pendingProyeccionStages?: PendingProyeccionStage[];
        hitoColumns: HitoColumn[];
        resolvedCampaignYear: number | null;
      }
    >
  >(new Map());
  const [saving, setSaving] = useState<boolean>(false);
  const savingLockRef = useRef<boolean>(false);
  const [confirmDefinitivoOpen, setConfirmDefinitivoOpen] = useState<boolean>(false);
  const [chartModalOpen, setChartModalOpen] = useState<boolean>(false);
  const [chartRowKey, setChartRowKey] = useState<string | null>(null);

  // Gobernanza UGEL / Aprobación DREP / Historial de versiones
  const [fodaVersion, setFodaVersion] = useState<number>(0);
  const [lastChangeMeta, setLastChangeMeta] = useState<FodaLastChangeMeta | null>(null);
  // Proyecciones definitivas enviadas por docentes (solo lectura en la matriz del director por sección)
  const [docenteMetasBySection, setDocenteMetasBySection] = useState<
    Record<string, Record<number, DocenteSectionMetaReflected>>
  >({});
  const [docenteIngresoByKey, setDocenteIngresoByKey] = useState<
    Record<string, DocenteIngresoPrimerGradoSubmission[]>
  >({});
  const [ingresoModalCtx, setIngresoModalCtx] = useState<{
    incomingKey: string;
    areaNombre: string;
    targetYear: number;
    seccionesDelGrado: string[];
  } | null>(null);
  const [hasPersistedFodaDoc, setHasPersistedFodaDoc] = useState<boolean>(false);
  const [propuestasList, setPropuestasList] = useState<FodaPropuesta[]>([]);
  const [loadingPropuestas, setLoadingPropuestas] = useState<boolean>(false);
  const [revisionModalOpen, setRevisionModalOpen] = useState<boolean>(false);
  const [misPropuestasModalOpen, setMisPropuestasModalOpen] = useState<boolean>(false);
  const [historialModalOpen, setHistorialModalOpen] = useState<boolean>(false);
  const [historialVersiones, setHistorialVersiones] = useState<FodaVersionSnapshot[]>([]);
  const [loadingHistorial, setLoadingHistorial] = useState<boolean>(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState<boolean>(false);
  const [deletingUgelDoc, setDeletingUgelDoc] = useState<boolean>(false);
  const [pendingFocusTarget, setPendingFocusTarget] = useState<{
    propuesta: FodaPropuesta;
    changeIndex: number;
  } | null>(null);
  const [activeInspector, setActiveInspector] = useState<{
    propuesta: FodaPropuesta;
    changeIndex: number;
  } | null>(null);
  const savedFodaValuesRef = useRef<Record<string, FodaEntry>>({});
  const fodaValuesRef = useRef<Record<string, FodaEntry>>({});
  const officialFodaValuesRef = useRef<Record<string, FodaEntry>>({});
  const teamDraftRowsRef = useRef<Record<string, FodaEntry>>({});
  const teamDraftClearedFieldsRef = useRef<Record<string, boolean>>({});
  const teamDraftAuthorsRef = useRef<Record<string, FodaTeamFieldAuthor>>({});
  const hasPersistedFodaDocRef = useRef<boolean>(false);
  const lastSeenDocSigRef = useRef<string>('');
  const lastSeenTeamDraftSigRef = useRef<string>('');
  const prevCampanaIdRef = useRef<string>('');
  savedFodaValuesRef.current = savedFodaValues;
  fodaValuesRef.current = fodaValues;
  officialFodaValuesRef.current = officialFodaValues;
  teamDraftRowsRef.current = teamDraftRows;
  teamDraftClearedFieldsRef.current = teamDraftClearedFields;
  teamDraftAuthorsRef.current = teamDraftAuthors;
  hasPersistedFodaDocRef.current = hasPersistedFodaDoc;

  // Limpiar estado de campaña anterior al cambiar de campaña para evitar mezclar año/borrador en memoria
  useEffect(() => {
    const prev = prevCampanaIdRef.current;
    prevCampanaIdRef.current = selectedCampanaId;
    if (prev && prev !== selectedCampanaId) {
      setCampaignYear(null);
      setFodaValues({});
      setSavedFodaValues({});
      setOfficialFodaValues({});
      setTeamDraftRows({});
      setTeamDraftClearedFields({});
      setTeamDraftAuthors({});
      setTeamDraftMeta(null);
      setTeamDraftVersion(0);
      setDraftRestored(false);
      lastSeenDocSigRef.current = '';
      lastSeenTeamDraftSigRef.current = '';
      draftReadyKeyRef.current = null;
    }
  }, [selectedCampanaId]);

  // Seleccionar primera campaña habilitada por defecto
  useEffect(() => {
    if (campanasHabilitadasParaRol.length === 0) {
      setSelectedCampanaId('');
      return;
    }
    const exists = campanasHabilitadasParaRol.some((c) => c.id === selectedCampanaId);
    if (!exists) {
      setSelectedCampanaId(campanasHabilitadasParaRol[0].id);
    }
  }, [campanasHabilitadasParaRol, selectedCampanaId]);

  const selectedCampana = useMemo(
    () => campanasHabilitadasParaRol.find((c) => c.id === selectedCampanaId) || null,
    [campanasHabilitadasParaRol, selectedCampanaId]
  );

  const selectedCampanaVirtualMonths = useMemo(
    () => (selectedCampana?.id ? mesesVirtualesPorCampana[selectedCampana.id] || [] : []),
    [selectedCampana?.id, mesesVirtualesPorCampana]
  );
  const isUnifiedFodaDiagnostico = true;
  const isFodaPorArea = isTerritorialRole;
  const isAccionPorArea = !isDocente;
  const isObjetivoUnificadoGlobal = true;
  const isUnifiedMatrizCame = isTerritorialRole;
  const selectedCampanaVirtualMonthsRef = useRef<number[]>([]);
  selectedCampanaVirtualMonthsRef.current = selectedCampanaVirtualMonths;

  useEffect(() => {
    if (realHitosRef.current.length === 0) return;
    const updated = buildHitoColumnsWithVirtualMonths(
      realHitosRef.current,
      selectedCampanaVirtualMonths
    );
    hitoColumnsRef.current = updated;
    setHitoColumns(updated);
  }, [selectedCampanaVirtualMonths]);

  const effectiveYear = campaignYear ?? selectedYear;

  const getIndicadorForRow = useCallback(
    (gradoCatKey: string, areaKey: string): string => {
      if (!selectedCampana) return '';
      const campInd = indicadoresPorCampana?.[selectedCampana.id];
      if (!campInd) return '';
      const lookupRole: 'director' | 'docente' = isDocente ? 'docente' : 'director';
      const resolveDirectRole = (entry?: Record<string, any>): string => {
        if (!entry) return '';
        const direct = entry[role];
        if (typeof direct === 'string' && direct.trim() !== '') return direct.trim();
        if (isTerritorialRole) {
          const espVal = entry.especialista;
          if (typeof espVal === 'string' && espVal.trim() !== '') return espVal.trim();
        }
        return '';
      };
      const resolveFallbackRole = (entry?: Record<string, any>): string => {
        if (!entry) return '';
        const fallback = entry[lookupRole];
        return typeof fallback === 'string' ? fallback.trim() : '';
      };

      const catEntry = campInd.porCategoria?.[areaKey] as any;
      const gcEntry = campInd.porGradoCategoria?.[gradoCatKey] as any;
      const areaLegacyEntry = Object.entries(campInd.porGradoCategoria || {}).find(
        ([k, v]) =>
          k.endsWith(`_${areaKey}`) &&
          Boolean(resolveDirectRole(v as any) || resolveFallbackRole(v as any))
      )?.[1] as any;

      return (
        resolveDirectRole(catEntry) ||
        resolveDirectRole(gcEntry) ||
        resolveDirectRole(areaLegacyEntry) ||
        resolveFallbackRole(catEntry) ||
        resolveFallbackRole(gcEntry) ||
        resolveFallbackRole(areaLegacyEntry) ||
        resolveDirectRole(campInd as any) ||
        resolveFallbackRole(campInd as any)
      );
    },
    [selectedCampana, indicadoresPorCampana, role, isDocente, isTerritorialRole]
  );

  const getAreaName = useCallback(
    (catId: string, evalCategoria?: string | number) => {
      const hasExplicitCatId = Boolean(catId && !catId.includes('_'));
      const rawCat = hasExplicitCatId ? catId : (evalCategoria ?? catId);
      const transformed = categoriaTransform(rawCat, contextCategorias);
      if (transformed && !transformed.toLowerCase().includes('no encontrado')) {
        return transformed.charAt(0).toUpperCase() + transformed.slice(1);
      }
      if (hasExplicitCatId && evalCategoria !== undefined) {
        const fallbackTransformed = categoriaTransform(evalCategoria, contextCategorias);
        if (
          fallbackTransformed &&
          !fallbackTransformed.toLowerCase().includes('no encontrado')
        ) {
          return (
            fallbackTransformed.charAt(0).toUpperCase() + fallbackTransformed.slice(1)
          );
        }
      }
      if (evalCategoria && typeof evalCategoria === 'string' && isNaN(Number(evalCategoria))) {
        return evalCategoria;
      }
      return `Área ${catId || evalCategoria || '-'}`;
    },
    [contextCategorias]
  );

  const formatSeccionLabel = useCallback((rawSeccion: unknown): string => {
    const str = String(rawSeccion ?? '').trim();
    if (!str) return 'ÚNICA';
    const num = Number(str);
    if (Number.isFinite(num) && num > 0) {
      const letter = getSeccionTexto(num);
      if (letter && letter !== '-') {
        return letter.toUpperCase();
      }
    }
    return str.toUpperCase();
  }, []);

  // Cargar datos de última etapa de cada grado/área de la campaña + FODA guardado
  const loadMatrizData = useCallback(async (forceRefresh = false) => {
    if (!selectedCampana || !currentUserData?.dni) {
      setRows([]);
      setEspecialistaRawStages([]);
      realHitosRef.current = [];
      return;
    }

    // Para DREP/Admin: exige elegir UGEL específica o Regional (Todas las UGELs)
    if (isAdminSelectionIncomplete) {
      setRows([]);
      setEspecialistaRawStages([]);
      especialistaRawStagesRef.current = [];
      setHitoColumns([]);
      hitoColumnsRef.current = [];
      realHitosRef.current = [];
      pendingProyeccionStagesRef.current = [];
      setHasPendingProyeccionStages(false);
      setLoadingProgressiveAreas(null);
      return;
    }

    const dniStr = String(currentUserData.dni).trim();
    const isAdminRegional = isAdminRole && filterUgel === 'all';
    const adminAreaScope = isAdminRole ? filterArea || 'all' : '';
    const regionKey = isAdminRole
      ? `_a${adminAreaScope}_u${filterUgel}`
      : isEspecialista
        ? `_r${currentUserData.region ?? ''}`
        : '';
    const campaignCacheKey = `${role}_${dniStr}${regionKey}_${selectedCampana.id}_${selectedYear}_c${contextCategorias.length}`;
    const allUgelAreasCacheKey =
      isAdminRole && filterUgel && filterUgel !== 'all'
        ? `${role}_${dniStr}_aall_u${filterUgel}_${selectedCampana.id}_${selectedYear}_c${contextCategorias.length}`
        : '';
    const allRegionalCacheKey = isAdminRole
      ? `${role}_${dniStr}_a${adminAreaScope}_uall_${selectedCampana.id}_${selectedYear}_c${contextCategorias.length}`
      : '';
    const allRegionalFullCacheKey = isAdminRole
      ? `${role}_${dniStr}_aall_uall_${selectedCampana.id}_${selectedYear}_c${contextCategorias.length}`
      : '';
    activeScopeCacheKeyRef.current = campaignCacheKey;
    if (forceRefresh) {
      const scopeSuffix = `_${selectedCampana.id}_${selectedYear}_c${contextCategorias.length}`;
      Array.from(campaignCacheRef.current.keys()).forEach((k) => {
        if (k.startsWith(`${role}_${dniStr}_`) && k.endsWith(scopeSuffix)) {
          campaignCacheRef.current.delete(k);
        }
      });
    }

    setLoadingProgressiveAreas(null);
    setLoadingRows(true);
    try {
      const sortMatrizRows = (list: MatrizFodaRow[]) =>
        [...list].sort((a, b) => {
          const areaCmp = a.areaNombre.localeCompare(b.areaNombre, 'es');
          if (areaCmp !== 0) return areaCmp;
          if (a.nivelOrder !== b.nivelOrder) return a.nivelOrder - b.nivelOrder;
          if (a.gradoOrder !== b.gradoOrder) return a.gradoOrder - b.gradoOrder;
          if (a.isGradoPromedio && !b.isGradoPromedio) return -1;
          if (!a.isGradoPromedio && b.isGradoPromedio) return 1;
          return a.seccion.localeCompare(b.seccion, 'es');
        });

      const loadSavedFodaAndDraftOnce = async (fodaYear: number) => {
        if (activeScopeCacheKeyRef.current !== campaignCacheKey) return;
        const fodaDocId = getFodaDocScopeId({
          role,
          dni: dniStr,
          regionId: currentUserData.region,
          filterUgel,
          campanaId: selectedCampana.id,
          year: fodaYear,
          directorEquipoDni,
        });
        const draftKey = getDraftStorageScopeKey({
          role,
          dni: dniStr,
          regionId: currentUserData.region,
          filterUgel,
          campanaId: selectedCampana.id,
          year: fodaYear,
          directorEquipoDni,
        });
        draftReadyKeyRef.current = null;

        const teamDraftDocId = getDraftFirestoreDocId({ role, fodaDocId });
        const [fodaSnap, teamDraftSnap] = isTwoStepSaveRole
          ? await Promise.all([
              getDoc(doc(db, FODA_COLLECTION, fodaDocId)),
              getDoc(doc(db, TEAM_DRAFTS_COLLECTION, teamDraftDocId)).catch((draftReadErr) => {
                console.warn(
                  'No se pudo leer el borrador (verifica que firestore.rules esté desplegado):',
                  draftReadErr
                );
                return null;
              }),
            ])
          : [await getDoc(doc(db, FODA_COLLECTION, fodaDocId)), null];
        if (activeScopeCacheKeyRef.current !== campaignCacheKey) return;
        const fodaData = fodaSnap.exists() ? fodaSnap.data() : null;
        const officialRows: Record<string, FodaEntry> = fodaData
          ? ((fodaData.rows || {}) as Record<string, FodaEntry>)
          : {};
        const loadedVersion = fodaData ? Number(fodaData.version || 1) : 0;
        const loadedMeta =
          (fodaData?.lastChangeMeta as FodaLastChangeMeta | undefined) || null;
        const loadedHasDoc = Boolean(
          fodaSnap.exists() && Object.keys(stripEmptyFodaRows(officialRows)).length > 0
        );

        let savedRows: Record<string, FodaEntry> = officialRows;
        if (isTwoStepSaveRole) {
          const draftData = teamDraftSnap?.exists() ? teamDraftSnap.data() : null;
          const loadedDraftRows: Record<string, FodaEntry> = draftData
            ? ((draftData.rows || {}) as Record<string, FodaEntry>)
            : {};
          const loadedCleared = normalizeClearedFieldsMap(draftData?.clearedFields);
          const loadedAuthors = normalizeTeamFieldAuthorsMap(draftData?.fieldAuthors);
          const loadedDraftVersion = draftData ? Number(draftData.version || 1) : 0;
          const loadedDraftMeta =
            (draftData?.lastEditMeta as FodaTeamDraftMeta | undefined) || null;

          officialFodaValuesRef.current = officialRows;
          teamDraftRowsRef.current = loadedDraftRows;
          teamDraftClearedFieldsRef.current = loadedCleared;
          teamDraftAuthorsRef.current = loadedAuthors;
          setOfficialFodaValues(officialRows);
          setTeamDraftRows(loadedDraftRows);
          setTeamDraftClearedFields(loadedCleared);
          setTeamDraftAuthors(loadedAuthors);
          setTeamDraftVersion(loadedDraftVersion);
          setTeamDraftMeta(loadedDraftMeta);

          lastSeenTeamDraftSigRef.current = JSON.stringify({
            exists: Boolean(teamDraftSnap?.exists()),
            version: loadedDraftVersion,
            rows: stripEmptyFodaRows(loadedDraftRows),
            clearedFields: loadedCleared,
            fechaIso: loadedDraftMeta?.fechaIso || '',
          });

          savedRows = applyTeamDraftOverlay(
            officialRows,
            loadedDraftRows,
            loadedCleared
          ) as Record<string, FodaEntry>;
        } else {
          setOfficialFodaValues(officialRows);
          officialFodaValuesRef.current = officialRows;
        }

        lastSeenDocSigRef.current = JSON.stringify({
          exists: fodaSnap.exists(),
          version: loadedVersion,
          rows: stripEmptyFodaRows(officialRows),
          fechaIso: loadedMeta?.fechaIso || '',
        });
        setSavedFodaValues(savedRows);
        setFodaVersion(loadedVersion);
        setLastChangeMeta(loadedMeta);
        setHasPersistedFodaDoc(loadedHasDoc);

        let restoredRows: Record<string, FodaEntry> | null = null;
        if (typeof window !== 'undefined') {
          try {
            const rawDraft = window.localStorage.getItem(draftKey);
            if (rawDraft) {
              const parsed = JSON.parse(rawDraft) as {
                rows?: Record<string, FodaEntry>;
              };
              if (parsed?.rows && typeof parsed.rows === 'object') {
                const cleanedDraft = stripEmptyFodaRows(parsed.rows);
                const cleanedSaved = stripEmptyFodaRows(savedRows);
                if (JSON.stringify(cleanedDraft) !== JSON.stringify(cleanedSaved)) {
                  restoredRows = parsed.rows;
                } else {
                  window.localStorage.removeItem(draftKey);
                }
              }
            }
          } catch (draftErr) {
            console.warn('No se pudo leer el borrador local:', draftErr);
          }
        }

        if (restoredRows) {
          setFodaValues(restoredRows);
          setDraftRestored(true);
          toast.info(
            'Se recuperó tu borrador local sin guardar para que puedas continuar.',
            { toastId: `draft-restored-${draftKey}` }
          );
        } else {
          setFodaValues(savedRows);
          setDraftRestored(false);
        }
        draftReadyKeyRef.current = draftKey;
      };

      const cachedCampaign =
        campaignCacheRef.current.get(campaignCacheKey) ||
        (allUgelAreasCacheKey ? campaignCacheRef.current.get(allUgelAreasCacheKey) : undefined) ||
        (allRegionalCacheKey ? campaignCacheRef.current.get(allRegionalCacheKey) : undefined) ||
        (allRegionalFullCacheKey ? campaignCacheRef.current.get(allRegionalFullCacheKey) : undefined);
      if (cachedCampaign) {
        const cachedReal = cachedCampaign.hitoColumns.filter((h) => !h.isVirtual);
        realHitosRef.current = cachedReal;
        const orderedHitos = buildHitoColumnsWithVirtualMonths(
          cachedReal,
          selectedCampanaVirtualMonthsRef.current
        );
        const resolvedCampaignYear = cachedCampaign.resolvedCampaignYear;
        const nextEspecialistaRaw = cachedCampaign.especialistaRawStages || [];
        const nextPendingProyStages = cachedCampaign.pendingProyeccionStages || [];

        hitoColumnsRef.current = orderedHitos;
        especialistaRawStagesRef.current = nextEspecialistaRaw;
        pendingProyeccionStagesRef.current = nextPendingProyStages;
        setHasPendingProyeccionStages(nextPendingProyStages.length > 0);
        setHitoColumns(orderedHitos);
        setRows(cachedCampaign.rows);
        setEspecialistaRawStages(nextEspecialistaRaw);
        setCampaignYear(resolvedCampaignYear);
        await loadSavedFodaAndDraftOnce(resolvedCampaignYear ?? selectedYear);
        return;
      }
      // Para especialista / DREP: asegurar catálogo de característica curricular (Polidocente, Multigrado, Unidocente)
      const carLookupMap = new Map<string, string>();
      if (isTerritorialRole) {
        let catalogToUse = caracteristicaCatalogRef.current;
        if (catalogToUse.length === 0) {
          try {
            const carSnap = await getDocs(collection(db, 'caracteristica-curricular'));
            catalogToUse = carSnap.docs
              .map((d) => ({
                id: d.id,
                name: String(d.data()?.name || d.data()?.descripcion || d.id).trim(),
              }))
              .filter((c) => c.name);
            if (catalogToUse.length > 0) {
              caracteristicaCatalogRef.current = catalogToUse;
              setCaracteristicaCatalog(catalogToUse);
            }
          } catch (carErr) {
            console.warn('No se pudo cargar caracteristica-curricular:', carErr);
          }
        }
        catalogToUse.forEach((c) => {
          carLookupMap.set(c.id.toLowerCase(), c.name);
          carLookupMap.set(c.name.toLowerCase(), c.name);
        });
      }

      const resolveCaracteristicaLabel = (rawCar: unknown): string => {
        const clean = String(rawCar ?? '').trim();
        if (!clean) return SIN_ESPECIFICAR_LABEL;
        const mapped = carLookupMap.get(clean.toLowerCase());
        if (mapped) return mapped;
        return clean.charAt(0).toUpperCase() + clean.slice(1);
      };

      const gradosMap = selectedCampana.grados || {};
      const allEntries = filterEffectiveGradosEntries(gradosMap);
      const entries =
        isAdminRole && adminAreaScope && adminAreaScope !== 'all'
          ? allEntries.filter(([gradoCatKey]) => {
              const parts = gradoCatKey.split('_');
              const catPart = parts.length > 1 ? parts.slice(1).join('_') : gradoCatKey;
              return getAreaName(catPart || gradoCatKey) === adminAreaScope;
            })
          : allEntries;

      const functions = getFunctions();
      const getResumenDirectorMatriz =
        !isDocente && !isTerritorialRole
          ? httpsCallable(functions, 'getResumenDirectorMatriz', { timeout: 300000 })
          : null;
      const getReporteEspecialista = isTerritorialRole
        ? httpsCallable(functions, 'getReporteEspecialista', { timeout: 300000 })
        : null;

      const globalHitosMap = new Map<number, HitoColumn>();
      const detectedYears: number[] = [];
      const collectedEspStages: CompactEspecialistaStage[] = [];
      const collectedPendingProy: PendingProyeccionStage[] = [];

      // Planificar etapas iniciales (Fase 1: última etapa para Director/Especialista/DREP; todas para Docente)
      const plannedEntries = entries
        .map(([gradoCatKey, asgn]) => {
          const etapas = getEtapasFromConfig(asgn as any);
          const etapasConEval = etapas
            .map((etapa, originalIdx) => ({ etapa, originalIdx }))
            .filter(({ etapa }) => (etapa.evaluacionId || '').trim() !== '');
          if (etapasConEval.length === 0) return null;

          const parts = gradoCatKey.split('_');
          const gradoPart = parts[0] || '';
          const catPart = parts.length > 1 ? parts.slice(1).join('_') : '';

          // Registrar nombres de todos los hitos en el encabezado sin consultar aún las etapas previas
          etapasConEval.forEach(({ etapa, originalIdx }) => {
            if (!globalHitosMap.has(originalIdx)) {
              globalHitosMap.set(originalIdx, {
                index: originalIdx,
                nombre: etapa.nombre || `Hito ${originalIdx + 1}`,
                codigo: etapa.codigo || '',
                mesLabel: '',
              });
            }
          });

          const stagesToFetchNow =
            !isDocente && etapasConEval.length > 1
              ? [etapasConEval[etapasConEval.length - 1]]
              : etapasConEval;

          if (!isDocente && etapasConEval.length > 1) {
            etapasConEval.slice(0, -1).forEach(({ etapa, originalIdx }) => {
              const evalId = (etapa.evaluacionId || '').trim();
              if (evalId) {
                collectedPendingProy.push({
                  gradoCatKey,
                  gradoPart,
                  catPart,
                  stageIdx: originalIdx,
                  etapa,
                  evalId,
                });
              }
            });
          }

          return {
            gradoCatKey,
            gradoPart,
            catPart,
            stagesToFetchNow,
          };
        })
        .filter(Boolean) as Array<{
        gradoCatKey: string;
        gradoPart: string;
        catPart: string;
        stagesToFetchNow: Array<{ etapa: any; originalIdx: number }>;
      }>;

      // Prefetch en paralelo de documentos /evaluaciones únicos necesarios en Fase 1
      const uniqueInitialEvalIds = Array.from(
        new Set(
          plannedEntries.flatMap((entry) =>
            entry.stagesToFetchNow
              .map(({ etapa }) => (etapa.evaluacionId || '').trim())
              .filter(Boolean)
          )
        )
      );
      await Promise.all(
        uniqueInitialEvalIds.map(async (evalId) => {
          let evalData = forceRefresh
            ? undefined
            : evalDocCacheRef.current.get(evalId);
          if (evalData === undefined) {
            const evalSnap = await getDoc(doc(db, 'evaluaciones', evalId));
            evalData = evalSnap.exists()
              ? (evalSnap.data() as Record<string, any>)
              : null;
            evalDocCacheRef.current.set(evalId, evalData);
          }
        })
      );

      // Para Director: resolver todas las etapas de Fase 1 en una sola llamada batch liviana
      let directorBatchData: any = null;
      if (getResumenDirectorMatriz) {
        const batchItemsMap = new Map<
          string,
          { key: string; idEvaluacion: string; year: number; month: number }
        >();
        plannedEntries.forEach((entry) => {
          entry.stagesToFetchNow.forEach(({ etapa }) => {
            const evalId = (etapa.evaluacionId || '').trim();
            const evalData = evalId ? evalDocCacheRef.current.get(evalId) : null;
            if (!evalData) return;
            const parsedEvalYear = Number(
              evalData.añoDelExamen ?? evalData.year ?? evalData.anio
            );
            const stageYear =
              Number.isFinite(parsedEvalYear) && parsedEvalYear > 2000
                ? parsedEvalYear
                : selectedYear;
            const targetMonth =
              evalData.mesDelExamen !== undefined && evalData.mesDelExamen !== ''
                ? Number(evalData.mesDelExamen)
                : 0;
            const batchKey = buildStageBatchKey(evalId, stageYear, targetMonth);
            if (!batchItemsMap.has(batchKey)) {
              batchItemsMap.set(batchKey, {
                key: batchKey,
                idEvaluacion: evalId,
                year: stageYear,
                month: targetMonth,
              });
            }
          });
        });

        const batchItems = Array.from(batchItemsMap.values());
        if (batchItems.length > 0) {
          const resp: any = await getResumenDirectorMatriz({
            dniDirector: directorEquipoDni || currentUserData.dni,
            dniDirectorPredecesor: currentUserData.dniDirectorPredecesor || '',
            forceRefresh,
            items: batchItems,
          });
          directorBatchData = resp?.data || null;
        }
      }

      const buildStagesFn = async (
        planned: {
          gradoCatKey: string;
          gradoPart: string;
          catPart: string;
          stagesToFetchNow: Array<{ etapa: any; originalIdx: number }>;
        },
        targetEspStages: CompactEspecialistaStage[] = collectedEspStages,
        targetDetectedYears: number[] = detectedYears,
        targetHitosMap: Map<number, HitoColumn> = globalHitosMap
      ) => {
        const { gradoCatKey, gradoPart, catPart, stagesToFetchNow } = planned;

        const stageResults = await Promise.all(
          stagesToFetchNow.map(async ({ etapa, originalIdx: stageIdx }) => {
            const evalId = (etapa.evaluacionId || '').trim();
            if (!evalId) return null;

            const evalData = evalDocCacheRef.current.get(evalId);
            if (!evalData) return null;

            const parsedEvalYear = Number(
              evalData.añoDelExamen ?? evalData.year ?? evalData.anio
            );
            const stageYear =
              Number.isFinite(parsedEvalYear) && parsedEvalYear > 2000
                ? parsedEvalYear
                : selectedYear;
            if (Number.isFinite(parsedEvalYear) && parsedEvalYear > 2000) {
              targetDetectedYears.push(parsedEvalYear);
            }

            const mesLabel = formatMesCorto(evalData.mesDelExamen);
            if (!targetHitosMap.has(stageIdx)) {
              targetHitosMap.set(stageIdx, {
                index: stageIdx,
                nombre: etapa.nombre || `Hito ${stageIdx + 1}`,
                codigo: etapa.codigo || '',
                mesLabel,
              });
            } else if (mesLabel && !targetHitosMap.get(stageIdx)?.mesLabel) {
              const existing = targetHitosMap.get(stageIdx)!;
              targetHitosMap.set(stageIdx, { ...existing, mesLabel });
            }

            let alumnos: any[] = [];
            let stageBuckets: any[] = [];
            if (isDocente) {
              const targetMonth =
                evalData.mesDelExamen !== undefined && evalData.mesDelExamen !== ''
                  ? Number(evalData.mesDelExamen)
                  : 0;
              const evalStudentsRef = collection(
                db,
                `evaluaciones/${evalId}/estudiantes-evaluados/${stageYear}/${targetMonth}`
              );
              const dniStr = String(currentUserData.dni).trim();
              let snap = await getDocs(
                query(evalStudentsRef, where('dniDocente', '==', dniStr))
              );
              if (snap.empty && !Number.isNaN(Number(dniStr))) {
                snap = await getDocs(
                  query(evalStudentsRef, where('dniDocente', '==', Number(dniStr)))
                );
              }
              alumnos = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
            } else if (isTerritorialRole && getReporteEspecialista) {
              const targetMonth =
                evalData.mesDelExamen !== undefined && evalData.mesDelExamen !== ''
                  ? Number(evalData.mesDelExamen)
                  : 0;
              const resp: any = await getReporteEspecialista({
                idEvaluacion: evalId,
                month: targetMonth,
                year: stageYear,
                region: isAdminRole ? filterUgel : currentUserData.region,
                forceRefresh,
              });
              stageBuckets = resp?.data?.success ? resp.data.buckets || [] : [];
              if (stageBuckets.length > 0) {
                alumnos = stageBuckets.flatMap((b: any) => {
                  const cnt = Number(b.count || 0);
                  if (cnt <= 0) return [];
                  const avgScore = Math.round(Number(b.sumPuntaje || 0) / cnt);
                  return [
                    {
                      regionId: String(b.regionId || (isAdminRole ? '' : currentUserData.region ?? '')),
                      puntaje: avgScore,
                      seccion: formatSeccionLabel(b.seccion),
                      distrito: String(b.distrito || SIN_ESPECIFICAR_LABEL),
                      caracteristica: resolveCaracteristicaLabel(b.caracteristica),
                      _bucketCount: cnt,
                      _bucketSum: Number(b.sumPuntaje || 0),
                      _bucketSatCount: Number(b.satCount || 0),
                      _bucketNivelCounts: b.nivelCounts || {},
                    },
                  ];
                });
                targetEspStages.push({
                  gradoCatKey,
                  gradoPart,
                  catPart,
                  stageIdx,
                  etapa,
                  evalId,
                  evalData,
                  alumnos,
                });
              }
            } else if (getResumenDirectorMatriz) {
              const targetMonth =
                evalData.mesDelExamen !== undefined && evalData.mesDelExamen !== ''
                  ? Number(evalData.mesDelExamen)
                  : 0;
              const batchKey = buildStageBatchKey(evalId, stageYear, targetMonth);
              const itemResp = extractDirectorBatchResult(directorBatchData, batchKey);
              alumnos = mapDirectorStageResponseToAlumnos(itemResp, formatSeccionLabel);
              if (alumnos.length > 0) {
                targetEspStages.push({
                  gradoCatKey,
                  gradoPart,
                  catPart,
                  stageIdx,
                  etapa,
                  evalId,
                  evalData,
                  alumnos,
                });
              }
            }
            if (alumnos.length === 0) return null;

            return { stageIdx, etapa, evalId, evalData, alumnos };
          })
        );

        const validStages = stageResults.filter(Boolean) as Array<{
          stageIdx: number;
          etapa: any;
          evalId: string;
          evalData: Record<string, any>;
          alumnos: any[];
        }>;

        if (validStages.length === 0) return [];

        const builtRows: MatrizFodaRow[] = [];
        if (!isDocente) {
          const consolidatedRow = buildConsolidatedRowFromValidStages({
            gradoCatKey,
            gradoPart,
            catPart,
            validStages,
            getAreaNameFn: getAreaName,
            formatSeccionFn: formatSeccionLabel,
          });
          if (consolidatedRow) {
            builtRows.push(consolidatedRow);
          }
          return builtRows;
        }

        const refEval = validStages[validStages.length - 1];
        const parsedGradoPart = Number(gradoPart);
        const gradoNum =
          Number.isFinite(parsedGradoPart) && parsedGradoPart > 0
            ? parsedGradoPart
            : Number(refEval.evalData.grado ?? 0);
        const areaNombre = getAreaName(catPart || '', refEval.evalData.categoria ?? gradoCatKey);
        const gradoLabel = gradoNum > 0 ? `${gradoNum}°` : gradoPart || '-';
        const seccionesHitos = new Map<string, Record<number, HitoStat>>();

        validStages.forEach(({ stageIdx, evalData, alumnos }) => {
          const seccionStageMap = new Map<string, { sum: number; count: number; satCount: number }>();
          const nivelesCfg = Array.isArray(evalData.nivelYPuntaje) ? evalData.nivelYPuntaje : [];
          const satNivelObj =
            nivelesCfg.find((n: any) =>
              (n.nivel || '').toLowerCase().includes('satisfactorio')
            ) ||
            [...nivelesCfg].sort(
              (a: any, b: any) => Number(b.max ?? b.min ?? 0) - Number(a.max ?? a.min ?? 0)
            )[0];
          const satNivelName = (satNivelObj?.nivel || '').trim().toLowerCase();

          alumnos.forEach((al) => {
            const sec = formatSeccionLabel(al.seccion);
            const puntajeVal = Number(al.puntaje ?? al.nota ?? 0);
            const safeVal = Number.isFinite(puntajeVal) ? puntajeVal : 0;
            const alNivel = getNivelFromPuntaje(safeVal, evalData.nivelYPuntaje)
              .nivel.trim()
              .toLowerCase();
            const isSat = satNivelName !== '' && alNivel === satNivelName;

            const cur = seccionStageMap.get(sec) || { sum: 0, count: 0, satCount: 0 };
            cur.sum += safeVal;
            cur.count += 1;
            if (isSat) cur.satCount += 1;
            seccionStageMap.set(sec, cur);
          });

          seccionStageMap.forEach((stat, sec) => {
            const promSec = stat.count > 0 ? Math.round(stat.sum / stat.count) : 0;
            const nivelSec = getNivelFromPuntaje(promSec, evalData.nivelYPuntaje);
            const existingSecHitos = seccionesHitos.get(sec) || {};
            existingSecHitos[stageIdx] = {
              puntaje: promSec,
              totalEstudiantes: stat.count,
              nivel: nivelSec.nivel,
              satisfactorioCount: stat.satCount,
              satisfactorioPct:
                stat.count > 0 ? Math.round((stat.satCount / stat.count) * 100) : 0,
            };
            seccionesHitos.set(sec, existingSecHitos);
          });
        });

        Array.from(seccionesHitos.entries())
          .sort(([a], [b]) => a.localeCompare(b, 'es'))
          .forEach(([sec, secHitos]) => {
            const secIndices = Object.keys(secHitos).map(Number).sort((a, b) => a - b);
            if (secIndices.length === 0) return;
            const lastIdx = secIndices[secIndices.length - 1];
            const lastStat = secHitos[lastIdx];
            const lastStageRef = validStages.find((s) => s.stageIdx === lastIdx) || refEval;
            const nivelInfo = getNivelFromPuntaje(lastStat.puntaje, lastStageRef.evalData.nivelYPuntaje);
            const { tendenciaDelta, proyeccionSugerida } = computeTrendAndProjectionFromHitos(secHitos);
            const puntajeMaximo = getMaxPuntajeFromNivelesCfg(lastStageRef.evalData.nivelYPuntaje);
            const secAlumnos = lastStageRef.alumnos.filter(
              (al) => formatSeccionLabel(al.seccion) === sec
            );
            const nivelBreakdown = buildNivelBreakdownFromAlumnos(
              secAlumnos,
              lastStageRef.evalData.nivelYPuntaje,
              nivelInfo.nivel,
              nivelInfo.color
            );

            const docRowNivelInfo = resolveRowNivelInfo(
              gradoNum,
              lastStageRef.evalData.nivel
            );

            builtRows.push({
              rowKey: `${gradoCatKey}__${sec}`,
              gradoCatKey,
              areaKey: `${catPart || areaNombre}`,
              areaNombre,
              nivelKey: docRowNivelInfo.nivelKey,
              nivelLabel: docRowNivelInfo.nivelLabel,
              nivelOrder: docRowNivelInfo.nivelOrder,
              gradoKey: `${catPart || areaNombre}__${gradoLabel}`,
              gradoLabel,
              gradoOrder: Number.isFinite(gradoNum) ? gradoNum : 999,
              seccion: sec,
              isGradoPromedio: false,
              hitos: secHitos,
              tendenciaDelta,
              proyeccionSugerida,
              nivel: nivelInfo.nivel,
              nivelColor: nivelInfo.color,
              nivelBreakdown,
              puntaje: lastStat.puntaje,
              puntajeMaximo,
              totalEstudiantes: lastStat.totalEstudiantes,
              etapaNombre: lastStageRef.etapa.nombre || 'Última etapa',
              evaluacionNombre: lastStageRef.evalData.nombre || lastStageRef.evalId,
            });
          });

        return builtRows;
      };

      // Agrupar por área para DREP Regional + Todas las áreas: ejecución independiente en paralelo y renderizado progresivo
      const entriesByAreaMap = new Map<string, typeof plannedEntries>();
      if (isAdminRegional && adminAreaScope === 'all') {
        plannedEntries.forEach((planned) => {
          const sampleEvalId = (planned.stagesToFetchNow[0]?.etapa?.evaluacionId || '').trim();
          const sampleEvalData = sampleEvalId ? evalDocCacheRef.current.get(sampleEvalId) : null;
          const areaName = getAreaName(
            planned.catPart || '',
            sampleEvalData?.categoria ?? planned.gradoCatKey
          );
          const list = entriesByAreaMap.get(areaName) || [];
          list.push(planned);
          entriesByAreaMap.set(areaName, list);
        });
      }

      if (isAdminRegional && adminAreaScope === 'all' && entriesByAreaMap.size > 1) {
        const areaGroups = Array.from(entriesByAreaMap.entries())
          .sort(([a], [b]) => a.localeCompare(b, 'es'))
          .map(([areaNombre, groupEntries]) => ({ areaNombre, groupEntries }));

        const earlyDetectedYears: number[] = [];
        uniqueInitialEvalIds.forEach((evalId) => {
          const ev = evalDocCacheRef.current.get(evalId);
          if (!ev) return;
          const py = Number(ev.añoDelExamen ?? ev.year ?? ev.anio);
          if (Number.isFinite(py) && py > 2000) earlyDetectedYears.push(py);
        });
        const earlyResolvedYear =
          earlyDetectedYears.length > 0 ? Math.max(...earlyDetectedYears) : null;

        // Cargar FODA guardado y borrador local ANTES de mostrar la primera área, para no pisar ediciones mientras llega el resto
        const fodaLoadPromise = loadSavedFodaAndDraftOnce(earlyResolvedYear ?? selectedYear);

        setLoadingProgressiveAreas({
          completed: 0,
          total: areaGroups.length,
          pendingAreas: areaGroups.map((g) => g.areaNombre),
        });

        const completedAreaNames = new Set<string>();
        const accumulatedRows: MatrizFodaRow[] = [];
        const accumulatedRawStages: CompactEspecialistaStage[] = [];
        const accumulatedPending: PendingProyeccionStage[] = [];
        const accumulatedHitosMap = new Map<number, HitoColumn>(globalHitosMap);
        const accumulatedYears: number[] = [...earlyDetectedYears];

        await Promise.all(
          areaGroups.map(async ({ areaNombre, groupEntries }) => {
            const areaCacheKey = `${role}_${dniStr}_a${areaNombre}_uall_${selectedCampana.id}_${selectedYear}_c${contextCategorias.length}`;
            const cachedArea = !forceRefresh ? campaignCacheRef.current.get(areaCacheKey) : undefined;

            let areaRows: MatrizFodaRow[];
            let areaRawStages: CompactEspecialistaStage[];
            let areaPending: PendingProyeccionStage[];
            let areaRealHitos: HitoColumn[];
            let areaResolvedYear: number | null;

            if (cachedArea) {
              areaRows = cachedArea.rows;
              areaRawStages = cachedArea.especialistaRawStages || [];
              areaPending = cachedArea.pendingProyeccionStages || [];
              areaRealHitos = cachedArea.hitoColumns.filter((h) => !h.isVirtual);
              areaResolvedYear = cachedArea.resolvedCampaignYear;
            } else {
              const areaEspStages: CompactEspecialistaStage[] = [];
              const areaDetectedYears: number[] = [];
              const areaHitosMap = new Map<number, HitoColumn>();
              const areaGroupKeys = new Set(groupEntries.map((g) => g.gradoCatKey));
              areaPending = collectedPendingProy.filter((p) => areaGroupKeys.has(p.gradoCatKey));

              areaRows = sortMatrizRows(
                (
                  await runWithConcurrencyLimit(groupEntries, 2, (planned) =>
                    buildStagesFn(planned, areaEspStages, areaDetectedYears, areaHitosMap)
                  )
                ).flat()
              );
              areaRawStages = areaEspStages;
              areaRealHitos = Array.from(areaHitosMap.values())
                .filter((h) => !h.isVirtual)
                .sort((a, b) => a.index - b.index);
              areaResolvedYear =
                areaDetectedYears.length > 0 ? Math.max(...areaDetectedYears) : earlyResolvedYear;

              campaignCacheRef.current.set(areaCacheKey, {
                rows: areaRows,
                especialistaRawStages: areaRawStages,
                pendingProyeccionStages: areaPending,
                hitoColumns: areaRealHitos,
                resolvedCampaignYear: areaResolvedYear,
              });
            }

            await fodaLoadPromise;
            if (activeScopeCacheKeyRef.current !== campaignCacheKey) return;

            accumulatedRows.push(...areaRows);
            accumulatedRawStages.push(...areaRawStages);
            accumulatedPending.push(...areaPending);
            areaRealHitos.forEach((h) => {
              const prev = accumulatedHitosMap.get(h.index);
              if (!prev || (h.mesLabel && !prev.mesLabel)) {
                accumulatedHitosMap.set(h.index, h);
              }
            });
            if (areaResolvedYear) accumulatedYears.push(areaResolvedYear);

            const sortedAccumulated = sortMatrizRows(accumulatedRows);
            const nextRealHitos = Array.from(accumulatedHitosMap.values())
              .filter((h) => !h.isVirtual)
              .sort((a, b) => a.index - b.index);
            const nextOrderedHitos = buildHitoColumnsWithVirtualMonths(
              nextRealHitos,
              selectedCampanaVirtualMonthsRef.current
            );
            const nextResolvedYear =
              accumulatedYears.length > 0 ? Math.max(...accumulatedYears) : null;

            realHitosRef.current = nextRealHitos;
            hitoColumnsRef.current = nextOrderedHitos;
            especialistaRawStagesRef.current = [...accumulatedRawStages];
            pendingProyeccionStagesRef.current = [...accumulatedPending];
            setHasPendingProyeccionStages(accumulatedPending.length > 0);
            setHitoColumns(nextOrderedHitos);
            setRows(sortedAccumulated);
            setEspecialistaRawStages([...accumulatedRawStages]);
            setCampaignYear(nextResolvedYear);
            if (sortedAccumulated.length > 0) {
              setLoadingRows(false);
            }

            completedAreaNames.add(areaNombre);
            const remainingAreas = areaGroups
              .map((g) => g.areaNombre)
              .filter((name) => !completedAreaNames.has(name));
            setLoadingProgressiveAreas(
              remainingAreas.length > 0
                ? {
                    completed: completedAreaNames.size,
                    total: areaGroups.length,
                    pendingAreas: remainingAreas,
                  }
                : null
            );
          })
        );

        await fodaLoadPromise;
        if (activeScopeCacheKeyRef.current === campaignCacheKey) {
          const finalRows = sortMatrizRows(accumulatedRows);
          const finalRealHitos = Array.from(accumulatedHitosMap.values())
            .filter((h) => !h.isVirtual)
            .sort((a, b) => a.index - b.index);
          const finalResolvedYear =
            accumulatedYears.length > 0 ? Math.max(...accumulatedYears) : null;
          campaignCacheRef.current.set(campaignCacheKey, {
            rows: finalRows,
            especialistaRawStages: [...accumulatedRawStages],
            pendingProyeccionStages: [...accumulatedPending],
            hitoColumns: finalRealHitos,
            resolvedCampaignYear: finalResolvedYear,
          });
          setLoadingProgressiveAreas(null);
        }
        return;
      }

      const allBuilt = sortMatrizRows(
        (await runWithConcurrencyLimit(plannedEntries, 3, (planned) => buildStagesFn(planned))).flat()
      );

      const realHitos = Array.from(globalHitosMap.values())
        .filter((h) => !h.isVirtual)
        .sort((a, b) => a.index - b.index);
      realHitosRef.current = realHitos;
      const orderedHitos = buildHitoColumnsWithVirtualMonths(
        realHitos,
        selectedCampanaVirtualMonthsRef.current
      );
      const resolvedCampaignYear =
        detectedYears.length > 0 ? Math.max(...detectedYears) : null;
      const nextEspecialistaRaw = collectedEspStages;
      const nextPendingProyStages = collectedPendingProy;

      campaignCacheRef.current.set(campaignCacheKey, {
        rows: allBuilt,
        especialistaRawStages: nextEspecialistaRaw,
        pendingProyeccionStages: nextPendingProyStages,
        hitoColumns: realHitos,
        resolvedCampaignYear,
      });

      hitoColumnsRef.current = orderedHitos;
      especialistaRawStagesRef.current = nextEspecialistaRaw;
      pendingProyeccionStagesRef.current = nextPendingProyStages;
      setHasPendingProyeccionStages(nextPendingProyStages.length > 0);
      setHitoColumns(orderedHitos);
      setRows(allBuilt);
      setEspecialistaRawStages(nextEspecialistaRaw);
      setCampaignYear(resolvedCampaignYear);
      await loadSavedFodaAndDraftOnce(resolvedCampaignYear ?? selectedYear);
    } catch (error) {
      console.error('Error al cargar Matriz FODA:', error);
      toast.error('No se pudieron cargar los resultados de la campaña');
    } finally {
      setLoadingProgressiveAreas(null);
      setLoadingRows(false);
    }
  }, [
    isDocente,
    isEspecialista,
    isAdminRole,
    isTerritorialRole,
    selectedCampana,
    selectedYear,
    currentUserData?.dni,
    currentUserData?.region,
    currentUserData?.dniDirectorPredecesor,
    getAreaName,
    role,
    formatSeccionLabel,
    filterUgel,
    isAdminSelectionIncomplete,
    ...(isAdminRole ? [filterArea] : []),
  ]);

  useEffect(() => {
    loadMatrizData();
  }, [loadMatrizData]);

  // Para Especialista / DREP: obtener padrón territorial cacheado por UGEL / Regional
  useEffect(() => {
    if (!isTerritorialRole || !currentUserData?.dni) {
      setTerritorialRosterBuckets([]);
      return;
    }
    if (isAdminSelectionIncomplete) {
      setTerritorialRosterBuckets([]);
      return;
    }

    const targetRegion = isAdminRole
      ? filterUgel
      : String(currentUserData.region ?? '').trim();
    if (!targetRegion) {
      setTerritorialRosterBuckets([]);
      return;
    }

    const cached = territorialPadronCacheRef.current.get(targetRegion);
    if (cached) {
      setTerritorialRosterBuckets(cached);
      return;
    }

    let cancelled = false;

    const loadTerritorialPadron = async () => {
      try {
        const functions = getFunctions();
        const getPadronTerritorial = httpsCallable(
          functions,
          'getPadronEstudiantesTerritorial',
          { timeout: 540000 }
        );
        const resp: any = await getPadronTerritorial({ region: targetRegion });
        const rawBuckets = Array.isArray(resp?.data?.buckets) ? resp.data.buckets : [];
        const validBuckets = rawBuckets.filter(
          (b: any) =>
            b &&
            typeof b.grado === 'number' &&
            Number.isFinite(b.grado) &&
            typeof b.count === 'number'
        );
        territorialPadronCacheRef.current.set(targetRegion, validBuckets);
        if (!cancelled) {
          setTerritorialRosterBuckets(validBuckets);
        }
      } catch (err) {
        console.warn('No se pudo cargar el padrón territorial de estudiantes:', err);
      }
    };

    loadTerritorialPadron();
    return () => {
      cancelled = true;
    };
  }, [
    isTerritorialRole,
    isAdminRole,
    filterUgel,
    isAdminSelectionIncomplete,
    currentUserData?.dni,
    currentUserData?.region,
  ]);

  // Para Director y Docente: cargar el padrón real de estudiantes por grado y sección (usuarios/{docente}/estudiantes-docentes)
  useEffect(() => {
    if ((!isDirectorRole && !isDocente) || !currentUserData?.dni) {
      setDirectorRosterByGradoSeccion({});
      return;
    }

    let cancelled = false;

    const loadRosterCounts = async () => {
      try {
        if (isDocente) {
          const docDni = String(currentUserData.dni).trim();
          if (!docDni) return;
          const docSnap = await getDocs(
            collection(db, 'usuarios', docDni, 'estudiantes-docentes')
          );
          if (!cancelled) {
            setDirectorRosterByGradoSeccion(
              aggregateRosterSnapsByGradoSeccion([docSnap], formatSeccionLabel)
            );
          }
          return;
        }

        const dirDnis = new Set<string>([
          directorEquipoDni || String(currentUserData.dni).trim(),
        ]);
        if (
          currentUserData.dniDirectorPredecesor &&
          typeof currentUserData.dniDirectorPredecesor === 'string'
        ) {
          const clean = currentUserData.dniDirectorPredecesor.trim();
          if (clean) dirDnis.add(clean);
        }
        if (Array.isArray(currentUserData.directoresPredecesores)) {
          currentUserData.directoresPredecesores.forEach((d: unknown) => {
            const clean = String(d || '').trim();
            if (clean) dirDnis.add(clean);
          });
        }

        const dirDnisList = Array.from(dirDnis).filter(Boolean);
        if (dirDnisList.length === 0) return;

        const dirChunks: string[][] = [];
        for (let i = 0; i < dirDnisList.length; i += 30) {
          dirChunks.push(dirDnisList.slice(i, i + 30));
        }

        const teacherSnaps = await Promise.all(
          dirChunks.map((chunk) =>
            getDocs(
              chunk.length === 1
                ? query(collection(db, 'usuarios'), where('dniDirector', '==', chunk[0]))
                : query(collection(db, 'usuarios'), where('dniDirector', 'in', chunk))
            )
          )
        );

        const teacherDnisSet = new Set<string>();
        teacherSnaps.forEach((snap) => {
          snap.docs.forEach((docSnap) => {
            const data = docSnap.data() || {};
            const docenteDni = String(data.dni || docSnap.id || '').trim();
            if (docenteDni) {
              teacherDnisSet.add(docenteDni);
            }
          });
        });

        const teacherDnis = Array.from(teacherDnisSet);
        if (teacherDnis.length === 0) {
          if (!cancelled) setDirectorRosterByGradoSeccion({});
          return;
        }

        const rosterSnaps = await runWithConcurrencyLimit(teacherDnis, 6, async (docenteDni) => {
          try {
            return await getDocs(collection(db, 'usuarios', docenteDni, 'estudiantes-docentes'));
          } catch {
            return null;
          }
        });

        if (!cancelled) {
          setDirectorRosterByGradoSeccion(
            aggregateRosterSnapsByGradoSeccion(rosterSnaps, formatSeccionLabel)
          );
        }
      } catch (err) {
        console.warn('No se pudo cargar el padrón de estudiantes:', err);
      }
    };

    loadRosterCounts();
    return () => {
      cancelled = true;
    };
  }, [
    isDirectorRole,
    isDocente,
    currentUserData?.dni,
    currentUserData?.dniDirectorPredecesor,
    currentUserData?.directoresPredecesores,
    formatSeccionLabel,
  ]);

  // Fase 2 (Lazy): cargar etapas anteriores solo cuando se abre Proyecciones, scrollea hasta allí o exporta
  const loadPendingProyeccionStages = useCallback(async (): Promise<{
    rows: MatrizFodaRow[];
    hitoColumns: HitoColumn[];
  } | null> => {
    if (isDocente || !currentUserData?.dni || !selectedCampana) return null;
    const pending = pendingProyeccionStagesRef.current;
    if (pending.length === 0) return null;
    if (inFlightProyeccionRef.current) {
      return inFlightProyeccionRef.current;
    }

    const scopeKeySnapshot = activeScopeCacheKeyRef.current;
    const runPromise = (async () => {
      setLoadingProyeccionStages(true);
      try {
        const carLookupMap = new Map<string, string>();
        caracteristicaCatalogRef.current.forEach((c) => {
          carLookupMap.set(c.id.toLowerCase(), c.name);
          carLookupMap.set(c.name.toLowerCase(), c.name);
        });
        const resolveCarFn = (rawCar: unknown): string => {
          const clean = String(rawCar ?? '').trim();
          if (!clean) return SIN_ESPECIFICAR_LABEL;
          return (
            carLookupMap.get(clean.toLowerCase()) ||
            clean.charAt(0).toUpperCase() + clean.slice(1)
          );
        };

        const functions = getFunctions();
        const getReporteEspecialista = isTerritorialRole
          ? httpsCallable(functions, 'getReporteEspecialista', { timeout: 300000 })
          : null;
        const getResumenDirectorMatriz = !isTerritorialRole
          ? httpsCallable(functions, 'getResumenDirectorMatriz', { timeout: 300000 })
          : null;

        const nextHitoMap = new Map<number, HitoColumn>();
        hitoColumnsRef.current.forEach((h) => nextHitoMap.set(h.index, { ...h }));

        // Prefetch en paralelo de documentos /evaluaciones únicos de las etapas históricas
        const uniquePendingEvalIds = Array.from(
          new Set(pending.map((item) => item.evalId).filter(Boolean))
        );
        await Promise.all(
          uniquePendingEvalIds.map(async (evalId) => {
            let evalData = evalDocCacheRef.current.get(evalId);
            if (evalData === undefined) {
              const evalSnap = await getDoc(doc(db, 'evaluaciones', evalId));
              evalData = evalSnap.exists()
                ? (evalSnap.data() as Record<string, any>)
                : null;
              evalDocCacheRef.current.set(evalId, evalData);
            }
          })
        );

        let directorBatchData: any = null;
        if (getResumenDirectorMatriz) {
          const batchItemsMap = new Map<
            string,
            { key: string; idEvaluacion: string; year: number; month: number }
          >();
          pending.forEach((item) => {
            const evalData = evalDocCacheRef.current.get(item.evalId);
            if (!evalData) return;
            const parsedEvalYear = Number(
              evalData.añoDelExamen ?? evalData.year ?? evalData.anio
            );
            const stageYear =
              Number.isFinite(parsedEvalYear) && parsedEvalYear > 2000
                ? parsedEvalYear
                : selectedYear;
            const targetMonth =
              evalData.mesDelExamen !== undefined && evalData.mesDelExamen !== ''
                ? Number(evalData.mesDelExamen)
                : 0;
            const batchKey = buildStageBatchKey(item.evalId, stageYear, targetMonth);
            if (!batchItemsMap.has(batchKey)) {
              batchItemsMap.set(batchKey, {
                key: batchKey,
                idEvaluacion: item.evalId,
                year: stageYear,
                month: targetMonth,
              });
            }
          });
          const batchItems = Array.from(batchItemsMap.values());
          if (batchItems.length > 0) {
            const resp: any = await getResumenDirectorMatriz({
              dniDirector: directorEquipoDni || currentUserData.dni,
              dniDirectorPredecesor: currentUserData.dniDirectorPredecesor || '',
              forceRefresh: false,
              items: batchItems,
            });
            directorBatchData = resp?.data || null;
          }
        }

        const fetchedEarlierStages = await runWithConcurrencyLimit(
          pending,
          3,
          async (item): Promise<CompactEspecialistaStage | null> => {
            const evalData = evalDocCacheRef.current.get(item.evalId);
            if (!evalData) return null;

            const parsedEvalYear = Number(
              evalData.añoDelExamen ?? evalData.year ?? evalData.anio
            );
            const stageYear =
              Number.isFinite(parsedEvalYear) && parsedEvalYear > 2000
                ? parsedEvalYear
                : selectedYear;
            const targetMonth =
              evalData.mesDelExamen !== undefined && evalData.mesDelExamen !== ''
                ? Number(evalData.mesDelExamen)
                : 0;
            const mesLabel = formatMesCorto(evalData.mesDelExamen);
            const prevH = nextHitoMap.get(item.stageIdx);
            if (prevH) {
              if (mesLabel && !prevH.mesLabel) prevH.mesLabel = mesLabel;
              if (item.etapa?.codigo && !prevH.codigo) prevH.codigo = item.etapa.codigo;
            } else {
              nextHitoMap.set(item.stageIdx, {
                index: item.stageIdx,
                nombre: item.etapa?.nombre || `Hito ${item.stageIdx + 1}`,
                codigo: item.etapa?.codigo || '',
                mesLabel,
              });
            }

            let alumnos: any[] = [];
            if (isTerritorialRole && getReporteEspecialista) {
              const resp: any = await getReporteEspecialista({
                idEvaluacion: item.evalId,
                month: targetMonth,
                year: stageYear,
                region: isAdminRole ? filterUgel : currentUserData.region,
                forceRefresh: false,
              });
              const stageBuckets = resp?.data?.success ? resp.data.buckets || [] : [];
              if (stageBuckets.length === 0) return null;

              alumnos = stageBuckets.flatMap((b: any) => {
                const cnt = Number(b.count || 0);
                if (cnt <= 0) return [];
                const avgScore = Math.round(Number(b.sumPuntaje || 0) / cnt);
                return [
                  {
                    regionId: String(
                      b.regionId || (isAdminRole ? '' : currentUserData.region ?? '')
                    ),
                    puntaje: avgScore,
                    seccion: formatSeccionLabel(b.seccion),
                    distrito: String(b.distrito || SIN_ESPECIFICAR_LABEL),
                    caracteristica: resolveCarFn(b.caracteristica),
                    _bucketCount: cnt,
                    _bucketSum: Number(b.sumPuntaje || 0),
                    _bucketSatCount: Number(b.satCount || 0),
                    _bucketNivelCounts: b.nivelCounts || {},
                  },
                ];
              });
            } else if (getResumenDirectorMatriz) {
              const batchKey = buildStageBatchKey(item.evalId, stageYear, targetMonth);
              const itemResp = extractDirectorBatchResult(directorBatchData, batchKey);
              alumnos = mapDirectorStageResponseToAlumnos(itemResp, formatSeccionLabel);
            }

            if (alumnos.length === 0) return null;

            return {
              gradoCatKey: item.gradoCatKey,
              gradoPart: item.gradoPart,
              catPart: item.catPart,
              stageIdx: item.stageIdx,
              etapa: item.etapa,
              evalId: item.evalId,
              evalData,
              alumnos,
            };
          }
        );

        // Si el usuario cambió de filtro mientras cargaba, abortar aplicación
        if (activeScopeCacheKeyRef.current !== scopeKeySnapshot) return null;

        const mergedRawMap = new Map<string, CompactEspecialistaStage>();
        especialistaRawStagesRef.current.forEach((st) => {
          mergedRawMap.set(`${st.gradoCatKey}__${st.stageIdx}`, st);
        });
        fetchedEarlierStages.forEach((st) => {
          if (st) mergedRawMap.set(`${st.gradoCatKey}__${st.stageIdx}`, st);
        });
        const mergedRawStages = Array.from(mergedRawMap.values());

        const grouped = new Map<
          string,
          {
            gradoCatKey: string;
            gradoPart: string;
            catPart: string;
            stages: CompactEspecialistaStage[];
          }
        >();
        mergedRawStages.forEach((st) => {
          const grp = grouped.get(st.gradoCatKey) || {
            gradoCatKey: st.gradoCatKey,
            gradoPart: st.gradoPart,
            catPart: st.catPart,
            stages: [],
          };
          grp.stages.push(st);
          grouped.set(st.gradoCatKey, grp);
        });

        const rebuiltRows: MatrizFodaRow[] = [];
        grouped.forEach((grp) => {
          const orderedStages = [...grp.stages].sort((a, b) => a.stageIdx - b.stageIdx);
          const row = buildConsolidatedRowFromValidStages({
            gradoCatKey: grp.gradoCatKey,
            gradoPart: grp.gradoPart,
            catPart: grp.catPart,
            validStages: orderedStages,
            getAreaNameFn: getAreaName,
            formatSeccionFn: formatSeccionLabel,
          });
          if (row) rebuiltRows.push(row);
        });
        rebuiltRows.sort((a, b) => {
          const areaCmp = a.areaNombre.localeCompare(b.areaNombre, 'es');
          if (areaCmp !== 0) return areaCmp;
          if (a.nivelOrder !== b.nivelOrder) return a.nivelOrder - b.nivelOrder;
          return a.gradoOrder - b.gradoOrder;
        });

        const nextRealHitos = Array.from(nextHitoMap.values())
          .filter((h) => !h.isVirtual)
          .sort((a, b) => a.index - b.index);
        realHitosRef.current = nextRealHitos;
        const nextHitoCols = buildHitoColumnsWithVirtualMonths(
          nextRealHitos,
          selectedCampanaVirtualMonthsRef.current
        );

        hitoColumnsRef.current = nextHitoCols;
        especialistaRawStagesRef.current = mergedRawStages;
        pendingProyeccionStagesRef.current = [];
        setHasPendingProyeccionStages(false);
        setHitoColumns(nextHitoCols);
        setEspecialistaRawStages(mergedRawStages);
        setRows(rebuiltRows);

        const prevCached = campaignCacheRef.current.get(scopeKeySnapshot);
        campaignCacheRef.current.set(scopeKeySnapshot, {
          rows: rebuiltRows,
          especialistaRawStages: mergedRawStages,
          pendingProyeccionStages: [],
          hitoColumns: nextRealHitos,
          resolvedCampaignYear: prevCached?.resolvedCampaignYear ?? null,
        });

        return { rows: rebuiltRows, hitoColumns: nextHitoCols };
      } catch (err) {
        console.error('Error al cargar etapas históricas de proyección:', err);
        toast.error('No se pudieron cargar los hitos históricos de proyección.');
        return null;
      } finally {
        setLoadingProyeccionStages(false);
        inFlightProyeccionRef.current = null;
      }
    })();

    inFlightProyeccionRef.current = runPromise;
    return runPromise;
  }, [
    isDocente,
    isTerritorialRole,
    currentUserData?.dni,
    currentUserData?.dniDirectorPredecesor,
    currentUserData?.region,
    selectedCampana,
    selectedYear,
    isAdminRole,
    filterUgel,
    formatSeccionLabel,
    getAreaName,
  ]);

  // Disparar carga lazy al abrir la pestaña Hitos y Proyección
  useEffect(() => {
    if (
      !isDocente &&
      activeTab === 'proyeccion' &&
      hasPendingProyeccionStages &&
      !loadingRows
    ) {
      loadPendingProyeccionStages();
    }
  }, [
    isDocente,
    activeTab,
    hasPendingProyeccionStages,
    loadingRows,
    loadPendingProyeccionStages,
  ]);

  const ugelOptions = useMemo(() => {
    if (!isAdminRole) return [];
    const baseMap = new Map<string, string>();
    regiones.forEach((r) => baseMap.set(String(r.id), r.region));
    especialistaRawStages.forEach((st) => {
      st.alumnos.forEach((al) => {
        const rid = String(al.regionId || '').trim();
        if (rid && rid !== 'all' && !baseMap.has(rid)) {
          baseMap.set(rid, `UGEL ${rid}`);
        }
      });
    });
    return Array.from(baseMap.entries()).map(([value, label]) => ({ value, label }));
  }, [isAdminRole, especialistaRawStages]);

  const territorioShortLabel = useMemo(() => {
    if (!isAdminRole) return 'UGEL';
    if (filterUgel === 'all') return 'Regional';
    const found = ugelOptions.find((u) => u.value === filterUgel);
    return found ? `UGEL ${found.label}` : `UGEL ${filterUgel}`;
  }, [isAdminRole, filterUgel, ugelOptions]);

  // Opciones dinámicas de Característica y Distrito (Especialista / DREP) + recálculo instantáneo en memoria
  const caracteristicaOptions = useMemo(() => {
    if (!isTerritorialRole) return [];
    const set = new Set<string>(caracteristicaCatalog.map((c) => c.name));
    let hasSinEsp = false;
    especialistaRawStages.forEach((st) => {
      st.alumnos.forEach((al) => {
        if (isAdminRole && filterUgel !== 'all' && al.regionId !== filterUgel) return;
        if (al.caracteristica === SIN_ESPECIFICAR_LABEL) hasSinEsp = true;
        else if (al.caracteristica) set.add(al.caracteristica);
      });
    });
    const list = Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
    if (hasSinEsp) list.push(SIN_ESPECIFICAR_LABEL);
    return list;
  }, [isTerritorialRole, isAdminRole, filterUgel, caracteristicaCatalog, especialistaRawStages]);

  const distritoOptions = useMemo(() => {
    if (!isTerritorialRole) return [];
    const set = new Set<string>();
    let hasSinEsp = false;
    especialistaRawStages.forEach((st) => {
      st.alumnos.forEach((al) => {
        if (isAdminRole && filterUgel !== 'all' && al.regionId !== filterUgel) return;
        if (al.distrito === SIN_ESPECIFICAR_LABEL) hasSinEsp = true;
        else if (al.distrito) set.add(al.distrito);
      });
    });
    const list = Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
    if (hasSinEsp) list.push(SIN_ESPECIFICAR_LABEL);
    return list;
  }, [isTerritorialRole, isAdminRole, filterUgel, especialistaRawStages]);

  const activeRows = useMemo(() => {
    if (!isTerritorialRole) return rows;
    if (
      (!isAdminRole || filterUgel === 'all') &&
      filterCaracteristica === 'all' &&
      filterDistrito === 'all'
    ) {
      return rows;
    }

    const grouped = new Map<
      string,
      {
        gradoCatKey: string;
        gradoPart: string;
        catPart: string;
        stages: CompactEspecialistaStage[];
      }
    >();
    especialistaRawStages.forEach((st) => {
      const filteredAlumnos = st.alumnos.filter(
        (al) =>
          (!isAdminRole || filterUgel === 'all' || al.regionId === filterUgel) &&
          (filterCaracteristica === 'all' || al.caracteristica === filterCaracteristica) &&
          (filterDistrito === 'all' || al.distrito === filterDistrito)
      );
      if (filteredAlumnos.length === 0) return;
      const existing = grouped.get(st.gradoCatKey) || {
        gradoCatKey: st.gradoCatKey,
        gradoPart: st.gradoPart,
        catPart: st.catPart,
        stages: [],
      };
      existing.stages.push({ ...st, alumnos: filteredAlumnos });
      grouped.set(st.gradoCatKey, existing);
    });

    const built: MatrizFodaRow[] = [];
    grouped.forEach((grp) => {
      const r = buildConsolidatedRowFromValidStages({
        gradoCatKey: grp.gradoCatKey,
        gradoPart: grp.gradoPart,
        catPart: grp.catPart,
        validStages: grp.stages,
        getAreaNameFn: getAreaName,
        formatSeccionFn: formatSeccionLabel,
      });
      if (r) built.push(r);
    });
    built.sort((a, b) => {
      const areaCmp = a.areaNombre.localeCompare(b.areaNombre, 'es');
      if (areaCmp !== 0) return areaCmp;
      if (a.nivelOrder !== b.nivelOrder) return a.nivelOrder - b.nivelOrder;
      return a.gradoOrder - b.gradoOrder;
    });
    return built;
  }, [
    isTerritorialRole,
    isAdminRole,
    rows,
    especialistaRawStages,
    filterUgel,
    filterCaracteristica,
    filterDistrito,
    getAreaName,
    formatSeccionLabel,
  ]);

  const areaOptions = useMemo(() => {
    if (isAdminRole && selectedCampana?.grados) {
      const set = new Set<string>();
      filterEffectiveGradosEntries(selectedCampana.grados).forEach(([gradoCatKey]) => {
        const parts = gradoCatKey.split('_');
        const catPart = parts.length > 1 ? parts.slice(1).join('_') : '';
        const resolved = catPart ? getAreaName(catPart) : getAreaName(gradoCatKey);
        if (resolved) set.add(resolved);
      });
      return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
    }
    const set = new Set(activeRows.map((r) => r.areaNombre));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [isAdminRole, selectedCampana, getAreaName, activeRows]);

  const filteredRows = useMemo(() => {
    if (!filterArea || filterArea === 'all') return activeRows;
    return activeRows.filter((r) => r.areaNombre === filterArea);
  }, [activeRows, filterArea]);

  // Calcular rowSpan para Área, Nivel+Área y Grado
  const rowsWithSpans = useMemo(() => {
    return filteredRows.map((row, index) => {
      const prevRow = index > 0 ? filteredRows[index - 1] : null;
      const showArea = !prevRow || prevRow.areaNombre !== row.areaNombre;
      const showAreaNivel =
        !prevRow ||
        prevRow.areaNombre !== row.areaNombre ||
        prevRow.nivelKey !== row.nivelKey;
      const showGrado =
        showAreaNivel || !prevRow || prevRow.gradoLabel !== row.gradoLabel;

      let areaSpan = 0;
      if (showArea) {
        for (let i = index; i < filteredRows.length; i++) {
          if (filteredRows[i].areaNombre === row.areaNombre) areaSpan++;
          else break;
        }
      }

      let areaNivelSpan = 0;
      if (showAreaNivel) {
        for (let i = index; i < filteredRows.length; i++) {
          if (
            filteredRows[i].areaNombre === row.areaNombre &&
            filteredRows[i].nivelKey === row.nivelKey
          ) {
            areaNivelSpan++;
          } else {
            break;
          }
        }
      }

      let gradoSpan = 0;
      if (showGrado) {
        for (let i = index; i < filteredRows.length; i++) {
          if (
            filteredRows[i].areaNombre === row.areaNombre &&
            filteredRows[i].nivelKey === row.nivelKey &&
            filteredRows[i].gradoLabel === row.gradoLabel
          ) {
            gradoSpan++;
          } else {
            break;
          }
        }
      }

      return {
        ...row,
        showArea,
        areaSpan,
        showAreaNivel,
        areaNivelSpan,
        showGrado,
        gradoSpan,
      };
    });
  }, [filteredRows]);

  const handleFodaChange = (
    rowKey: string,
    field: keyof Omit<FodaEntry, 'proyeccionesPorHito'>,
    value: string
  ) => {
    setFodaValues((prev) => ({
      ...prev,
      [rowKey]: {
        ...(prev[rowKey] || EMPTY_FODA),
        [field]: value,
      },
    }));
  };

  const handleHitoProyeccionChange = (
    rowKey: string,
    hitoIndex: number,
    value: string
  ) => {
    setFodaValues((prev) => {
      const currentEntry = prev[rowKey] || EMPTY_FODA;
      return {
        ...prev,
        [rowKey]: {
          ...currentEntry,
          proyeccionesPorHito: {
            ...(currentEntry.proyeccionesPorHito || {}),
            [hitoIndex]: value,
          },
        },
      };
    });
  };

  const handleMetaProximoAnioChange = (
    rowKey: string,
    hitoIndex: number,
    subField: 'cantidad' | 'porcentaje',
    value: string
  ) => {
    if (subField === 'porcentaje') return;
    let autoCalculatedPorcentaje: string | undefined;
    if (isDocente && subField === 'cantidad') {
      const targetRow = rows.find((r) => r.rowKey === rowKey);
      const counts = targetRow
        ? resolveDocenteStudentCounts(targetRow, directorRosterByGradoSeccion)
        : null;
      autoCalculatedPorcentaje = computeMetaPctFromCantidad(
        value,
        counts?.effectiveDenominator ?? 0
      );
    }

    setFodaValues((prev) => {
      const currentEntry = prev[rowKey] || EMPTY_FODA;
      const currentHitoMeta = currentEntry.metasProximoAnio?.[hitoIndex] || {
        cantidad: '',
        porcentaje: '',
      };
      return {
        ...prev,
        [rowKey]: {
          ...currentEntry,
          metasProximoAnio: {
            ...(currentEntry.metasProximoAnio || {}),
            [hitoIndex]: {
              ...currentHitoMeta,
              [subField]: value,
              ...(autoCalculatedPorcentaje !== undefined
                ? { porcentaje: autoCalculatedPorcentaje }
                : {}),
            },
          },
        },
      };
    });
  };

  const effectiveRosterByGradoSeccion = useMemo(() => {
    if (!isTerritorialRole) return directorRosterByGradoSeccion;
    if (territorialRosterBuckets.length === 0) return {};

    const next: Record<string, Record<string, number>> = {};
    territorialRosterBuckets.forEach((b) => {
      if (isAdminRole && filterUgel !== 'all' && String(b.regionId || '') !== filterUgel) {
        return;
      }
      if (filterCaracteristica !== 'all' && b.caracteristica !== filterCaracteristica) {
        return;
      }
      if (filterDistrito !== 'all' && b.distrito !== filterDistrito) {
        return;
      }
      const gradoKey = String(b.grado);
      const secLabel = formatSeccionLabel(b.seccion);
      if (!next[gradoKey]) next[gradoKey] = {};
      next[gradoKey][secLabel] = (next[gradoKey][secLabel] || 0) + Number(b.count || 0);
    });
    return next;
  }, [
    isTerritorialRole,
    isAdminRole,
    directorRosterByGradoSeccion,
    territorialRosterBuckets,
    filterUgel,
    filterCaracteristica,
    filterDistrito,
    formatSeccionLabel,
  ]);

  const handleIngresoPrimerGradoMetaChange = (
    incomingRowKey: string,
    hitoIndex: number,
    subField: 'cantidad' | 'porcentaje',
    rawValue: string
  ) => {
    let nextValue = rawValue;
    if (subField === 'porcentaje') {
      const cleaned = rawValue.replace(/%/g, '').trim();
      if (cleaned === '') {
        nextValue = '';
      } else {
        const numVal = Number(cleaned);
        if (!Number.isFinite(numVal)) return;
        nextValue = String(Math.min(100, Math.max(0, Math.round(numVal))));
      }
    }
    setFodaValues((prev) => {
      const currentEntry = prev[incomingRowKey] || EMPTY_FODA;
      const currentHitoMeta = currentEntry.metasProximoAnio?.[hitoIndex] || {
        cantidad: '',
        porcentaje: '',
      };
      return {
        ...prev,
        [incomingRowKey]: {
          ...currentEntry,
          metasProximoAnio: {
            ...(currentEntry.metasProximoAnio || {}),
            [hitoIndex]: {
              ...currentHitoMeta,
              [subField]: nextValue,
            },
          },
        },
      };
    });
  };

  const handleMetaDirectorSeccionChange = (
    rowKey: string,
    seccionKey: string,
    hitoIndex: number,
    subField: 'cantidad' | 'porcentaje',
    value: string
  ) => {
    if (subField === 'porcentaje') return;
    let autoCalculatedPorcentaje: string | undefined;
    if (!isDocente && subField === 'cantidad') {
      const targetRow = activeRows.find((r) => r.rowKey === rowKey);
      if (
        isDirectorRole &&
        targetRow &&
        seccionKey !== INSTITUCIONAL_META_KEY &&
        seccionKey !== LEGACY_INSTITUCIONAL_META_KEY &&
        docenteMetasBySection[`${targetRow.gradoCatKey}__${seccionKey}`]?.[hitoIndex]
      ) {
        return;
      }
      const counts = targetRow
        ? resolveDirectorStudentCounts(targetRow, effectiveRosterByGradoSeccion)
        : null;
      const totalBase =
        seccionKey === INSTITUCIONAL_META_KEY || seccionKey === LEGACY_INSTITUCIONAL_META_KEY
          ? counts?.gradoEffectiveDenominator ?? 0
          : counts?.bySeccion[seccionKey]?.effectiveDenominator ?? 0;
      autoCalculatedPorcentaje = computeMetaPctFromCantidad(value, totalBase);
    }

    setFodaValues((prev) => {
      const currentEntry = prev[rowKey] || EMPTY_FODA;
      const currentSecMap = currentEntry.metasDirectorPorSeccion?.[seccionKey] || {};
      const currentHitoMeta = currentSecMap[hitoIndex] || {
        cantidad: '',
        porcentaje: '',
      };
      return {
        ...prev,
        [rowKey]: {
          ...currentEntry,
          metasDirectorPorSeccion: {
            ...(currentEntry.metasDirectorPorSeccion || {}),
            [seccionKey]: {
              ...currentSecMap,
              [hitoIndex]: {
                ...currentHitoMeta,
                [subField]: value,
                ...(autoCalculatedPorcentaje !== undefined
                  ? { porcentaje: autoCalculatedPorcentaje }
                  : {}),
              },
            },
          },
        },
      };
    });
  };

  const handleActividadesProximoAnioChange = (rowKey: string, value: string) => {
    setFodaValues((prev) => {
      const currentEntry = prev[rowKey] || EMPTY_FODA;
      return {
        ...prev,
        [rowKey]: {
          ...currentEntry,
          actividadesProximoAnio: value,
        },
      };
    });
  };

  const handleArbolProblemasChange = useCallback(
    (rowKey: string, field: keyof ArbolProblemasData, value: string) => {
      setFodaValues((prev) => {
        const currentEntry = prev[rowKey] || EMPTY_FODA;
        return {
          ...prev,
          [rowKey]: {
            ...currentEntry,
            arbolProblemas: {
              ...EMPTY_ARBOL_PROBLEMAS,
              ...(currentEntry.arbolProblemas || {}),
              [field]: value,
            },
          },
        };
      });
    },
    []
  );

  const handleArbolProblemasReplace = useCallback(
    (rowKey: string, nextValue: ArbolProblemasData) => {
      setFodaValues((prev) => {
        const currentEntry = prev[rowKey] || EMPTY_FODA;
        return {
          ...prev,
          [rowKey]: {
            ...currentEntry,
            arbolProblemas: nextValue,
          },
        };
      });
    },
    []
  );

  const handleArbolObjetivosChange = useCallback(
    (rowKey: string, field: keyof ArbolObjetivosData, value: string) => {
      setFodaValues((prev) => {
        const currentEntry = prev[rowKey] || EMPTY_FODA;
        return {
          ...prev,
          [rowKey]: {
            ...currentEntry,
            arbolObjetivos: {
              ...EMPTY_ARBOL_OBJETIVOS,
              ...(currentEntry.arbolObjetivos || {}),
              [field]: value,
            },
          },
        };
      });
    },
    []
  );

  const handleArbolObjetivosReplace = useCallback(
    (rowKey: string, nextValue: ArbolObjetivosData) => {
      setFodaValues((prev) => {
        const currentEntry = prev[rowKey] || EMPTY_FODA;
        return {
          ...prev,
          [rowKey]: {
            ...currentEntry,
            arbolObjetivos: nextValue,
          },
        };
      });
    },
    []
  );

  const handleMatrizCameChange = useCallback(
    (rowKey: string, axis: CameAxisKey, field: keyof CameAxisEntry, value: string) => {
      setFodaValues((prev) => {
        const currentEntry = prev[rowKey] || EMPTY_FODA;
        const currentCame = currentEntry.matrizCame || {};
        const currentAxis = currentCame[axis] || {};
        return {
          ...prev,
          [rowKey]: {
            ...currentEntry,
            matrizCame: {
              ...currentCame,
              [axis]: {
                ...currentAxis,
                [field]: value,
              },
            },
          },
        };
      });
    },
    []
  );

  const proyeccionesByRow = useMemo(() => {
    const map: Record<string, Record<number, string>> = {};
    Object.entries(fodaValues).forEach(([rowKey, entry]) => {
      if (entry?.proyeccionesPorHito) {
        map[rowKey] = entry.proyeccionesPorHito;
      }
    });
    return map;
  }, [fodaValues]);

  const hasUnsavedChanges = useMemo(() => {
    return (
      JSON.stringify(stripEmptyFodaRows(fodaValues)) !==
      JSON.stringify(stripEmptyFodaRows(savedFodaValues))
    );
  }, [fodaValues, savedFodaValues]);

  const pendingDrepChangesCount = useMemo(() => {
    if (!isTwoStepSaveRole) return 0;
    return computeFodaFieldDiffs(officialFodaValues, fodaValues).length;
  }, [isTwoStepSaveRole, officialFodaValues, fodaValues]);

  const hasSavedTeamDraftChanges = useMemo(() => {
    if (!isTwoStepSaveRole) return false;
    return computeFodaFieldDiffs(officialFodaValues, savedFodaValues).length > 0;
  }, [isTwoStepSaveRole, officialFodaValues, savedFodaValues]);

  // Respaldo automático en localStorage para no perder avances si cierra o recarga
  useEffect(() => {
    if (typeof window === 'undefined' || !currentUserData?.dni || !selectedCampana) {
      return;
    }
    const draftKey = getDraftStorageScopeKey({
      role,
      dni: currentUserData.dni,
      regionId: currentUserData.region,
      filterUgel,
      campanaId: selectedCampana.id,
      year: effectiveYear,
      directorEquipoDni,
    });
    if (draftReadyKeyRef.current !== draftKey) return;

    const cleanedCurrent = stripEmptyFodaRows(fodaValues);
    const cleanedSaved = stripEmptyFodaRows(savedFodaValues);
    const hasDiff = JSON.stringify(cleanedCurrent) !== JSON.stringify(cleanedSaved);

    if (!hasDiff) {
      window.localStorage.removeItem(draftKey);
      setDraftRestored(false);
      return;
    }

    try {
      window.localStorage.setItem(
        draftKey,
        JSON.stringify({
          updatedAt: Date.now(),
          rows: cleanedCurrent,
        })
      );
    } catch (err) {
      console.warn('No se pudo guardar el borrador local:', err);
    }
  }, [
    fodaValues,
    savedFodaValues,
    currentUserData?.dni,
    currentUserData?.region,
    selectedCampana,
    effectiveYear,
    role,
    filterUgel,
  ]);

  const handleDiscardDraft = () => {
    setFodaValues(savedFodaValues);
    setDraftRestored(false);
    if (typeof window !== 'undefined' && currentUserData?.dni && selectedCampana) {
      const draftKey = getDraftStorageScopeKey({
        role,
        dni: currentUserData.dni,
        regionId: currentUserData.region,
        filterUgel,
        campanaId: selectedCampana.id,
        year: effectiveYear,
        directorEquipoDni,
      });
      window.localStorage.removeItem(draftKey);
    }
    toast.info('Borrador local descartado. Se restauraron los últimos datos guardados.');
  };

  const unifiedDiagnosticoEntry = fodaValues[GLOBAL_FODA_ROW_KEY] || EMPTY_FODA;

  const resolveAreaFodaEntry = useCallback(
    (areaKey: string): FodaEntry => {
      const areaDocKey = buildAreaFodaRowKey(areaKey);
      const areaEntry = fodaValues[areaDocKey];
      const globalEntry = fodaValues[GLOBAL_FODA_ROW_KEY];
      const legacyAreaRow = activeRows.find(
        (r) =>
          r.areaKey === areaKey &&
          Boolean(
            fodaValues[r.rowKey]?.fortalezas?.trim() ||
              fodaValues[r.rowKey]?.debilidades?.trim() ||
              fodaValues[r.rowKey]?.amenazas?.trim() ||
              fodaValues[r.rowKey]?.oportunidades?.trim()
          )
      );
      const legacyRowEntry = legacyAreaRow ? fodaValues[legacyAreaRow.rowKey] : undefined;
      const pickField = (
        field: 'fortalezas' | 'debilidades' | 'amenazas' | 'oportunidades'
      ): string => {
        if (areaEntry && areaEntry[field] !== undefined) return areaEntry[field] || '';
        if (legacyRowEntry && legacyRowEntry[field] !== undefined) {
          return legacyRowEntry[field] || '';
        }
        if (globalEntry && globalEntry[field] !== undefined) {
          return globalEntry[field] || '';
        }
        return '';
      };
      return {
        ...EMPTY_FODA,
        ...(areaEntry || {}),
        fortalezas: pickField('fortalezas'),
        debilidades: pickField('debilidades'),
        amenazas: pickField('amenazas'),
        oportunidades: pickField('oportunidades'),
      };
    },
    [activeRows, fodaValues]
  );

  const resolveAreaActionEntry = useCallback(
    (areaKey: string): FodaEntry => {
      const areaDocKey = buildAreaActionRowKey(areaKey);
      const areaEntry = fodaValues[areaDocKey];
      const legacyNivelKeys = Object.keys(fodaValues).filter((key) =>
        key.startsWith(`${AREA_NIVEL_ACTION_ROW_PREFIX}${areaKey}__`)
      );
      const legacyAreaRows = activeRows.filter((r) => r.areaKey === areaKey);
      const pickField = (
        field: 'accionEstrategica' | 'actividadesOperativas' | 'cronogramaResponsable'
      ): string => {
        if (areaEntry && areaEntry[field] !== undefined) return areaEntry[field] || '';
        const nivelKey = legacyNivelKeys.find(
          (k) => typeof fodaValues[k]?.[field] === 'string' && fodaValues[k]![field]!.trim() !== ''
        );
        if (nivelKey) return fodaValues[nivelKey]![field] || '';
        const legacyRow = legacyAreaRows.find(
          (r) =>
            typeof fodaValues[r.rowKey]?.[field] === 'string' &&
            fodaValues[r.rowKey]![field]!.trim() !== ''
        );
        if (legacyRow) return fodaValues[legacyRow.rowKey]![field] || '';
        return '';
      };
      return {
        ...EMPTY_FODA,
        ...(areaEntry || {}),
        accionEstrategica: pickField('accionEstrategica'),
        actividadesOperativas: pickField('actividadesOperativas'),
        cronogramaResponsable: pickField('cronogramaResponsable'),
      };
    },
    [activeRows, fodaValues]
  );

  const resolveGlobalObjetivoValue = useCallback((): string => {
    const globalEntry = fodaValues[GLOBAL_FODA_ROW_KEY];
    if (globalEntry && globalEntry.objetivo !== undefined) {
      return globalEntry.objetivo;
    }
    const legacyAreaKey = Object.keys(fodaValues).find(
      (key) =>
        key.startsWith(AREA_OBJETIVO_ROW_PREFIX) &&
        typeof fodaValues[key]?.objetivo === 'string' &&
        fodaValues[key].objetivo!.trim() !== ''
    );
    if (legacyAreaKey) {
      return fodaValues[legacyAreaKey].objetivo || '';
    }
    const legacyRow = activeRows.find(
      (r) =>
        typeof fodaValues[r.rowKey]?.objetivo === 'string' &&
        fodaValues[r.rowKey].objetivo!.trim() !== ''
    );
    if (legacyRow) {
      return fodaValues[legacyRow.rowKey].objetivo || '';
    }
    const anyLegacyEntry = Object.values(fodaValues).find(
      (entry) => typeof entry?.objetivo === 'string' && entry.objetivo.trim() !== ''
    );
    return anyLegacyEntry?.objetivo || '';
  }, [activeRows, fodaValues]);

  const resolveGlobalMatrizCameValue = useCallback((): MatrizCameData => {
    const globalEntry = fodaValues[GLOBAL_FODA_ROW_KEY];
    if (globalEntry && globalEntry.matrizCame !== undefined) {
      return globalEntry.matrizCame;
    }
    const hasNonEmptyCame = (came?: MatrizCameData): boolean =>
      Boolean(
        came &&
          (['corregir', 'afrontar', 'mantener', 'explotar'] as const).some((ax) => {
            const item = came[ax];
            return Boolean(
              item && (item.estrategias?.trim() || item.accion?.trim())
            );
          })
      );
    const legacyRow = activeRows.find((r) => hasNonEmptyCame(fodaValues[r.rowKey]?.matrizCame));
    if (legacyRow) {
      return fodaValues[legacyRow.rowKey].matrizCame || {};
    }
    const anyLegacyCame = Object.values(fodaValues).find((entry) =>
      hasNonEmptyCame(entry?.matrizCame)
    );
    return anyLegacyCame?.matrizCame || {};
  }, [activeRows, fodaValues]);

  const buildExportPayload = (
    overrideRows?: MatrizFodaRow[],
    overrideHitos?: HitoColumn[]
  ): ExportMatricesPayload => {
    const sourceRows = overrideRows || filteredRows;
    const sourceHitos = overrideHitos || hitoColumns;
    const resolvedGlobalObjetivo = resolveGlobalObjetivoValue();
    const resolvedGlobalCame = resolveGlobalMatrizCameValue();
    const exportRoleLabel = isDocente
      ? 'Docente'
      : isAdminRole
        ? 'DREP'
        : isEspecialista
          ? 'Especialista UGEL'
          : 'Director';
    const exportInstitucion = isAdminRole
      ? filterUgel === 'all'
        ? 'DREP - Consolidado Regional'
        : `DREP - ${activeUgelDisplayName}`
      : isEspecialista
        ? activeUgelDisplayName || currentUserData?.institucion
        : currentUserData?.institucion;
    return {
      heroTitle,
      roleLabel: exportRoleLabel,
      institucion: exportInstitucion,
      campanaNombre: selectedCampana?.nombre || 'Campaña',
      year: effectiveYear,
      isDocente,
      isEspecialista: isTerritorialRole,
      unifiedFodaDiagnostico: isUnifiedFodaDiagnostico,
      unifiedFodaPorArea: isFodaPorArea,
      unifiedAccionPorArea: isAccionPorArea,
      unifiedObjetivoGlobal: isObjetivoUnificadoGlobal,
      unifiedObjetivoPorArea: isObjetivoUnificadoGlobal,
      unifiedIndicadorPorArea: true,
      unifiedMatrizCame: isUnifiedMatrizCame,
      territorioLabel: territorioShortLabel,
      tabLabels,
      palette,
      hitoColumns: sourceHitos.map((h, idx) => ({
        ...h,
        nombre: resolveHitoDisplayMeta(h, sourceHitos, idx).acronym,
      })),
      rows: sourceRows.map((row) => {
        const entry = fodaValues[row.rowKey] || EMPTY_FODA;
        const diagEntry = isUnifiedFodaDiagnostico ? unifiedDiagnosticoEntry : entry;
        const fodaAreaEntry = isFodaPorArea ? resolveAreaFodaEntry(row.areaKey) : diagEntry;
        const actionEntry = isAccionPorArea ? resolveAreaActionEntry(row.areaKey) : entry;
        const resolvedObjetivo = isObjetivoUnificadoGlobal
          ? resolvedGlobalObjetivo
          : entry.objetivo || '';
        const docExportCounts =
          isDocente && !row.isGradoPromedio
            ? resolveDocenteStudentCounts(row, directorRosterByGradoSeccion)
            : null;
        const dirExportCounts = !isDocente
          ? resolveDirectorStudentCounts(row, effectiveRosterByGradoSeccion)
          : null;
        const rawLevels =
          row.nivelBreakdown && row.nivelBreakdown.length > 0
            ? row.nivelBreakdown
            : [
                {
                  nivel: row.nivel,
                  color: row.nivelColor,
                  count: row.totalEstudiantes,
                  percentage: row.totalEstudiantes > 0 ? 100 : 0,
                },
              ];

        return {
          rowKey: row.rowKey,
          areaKey: row.areaKey,
          areaNombre: row.areaNombre,
          nivelKey: row.nivelKey,
          nivelLabel: row.nivelLabel,
          etapaNombre: row.etapaNombre,
          indicador: getIndicadorForRow(row.gradoCatKey, row.areaKey),
          gradoText: row.isGradoPromedio || !row.seccion
            ? `${row.gradoLabel}`
            : `${row.gradoLabel} ${row.seccion}`,
          gradoLabel: row.gradoLabel,
          seccion: row.seccion,
          evaluadosCount: docExportCounts
            ? docExportCounts.evaluados
            : dirExportCounts?.gradoEvaluadosTotal,
          rosterTotalCount: docExportCounts
            ? docExportCounts.rosterTotal
            : dirExportCounts?.gradoRosterTotal,
          isGradoPromedio: row.isGradoPromedio,
          puntajeMaximo: row.puntajeMaximo,
          seccionesData: row.seccionesData?.map((secItem) => {
            const secCounts = dirExportCounts?.bySeccion[secItem.seccion];
            return {
              ...secItem,
              ...(secCounts
                ? {
                    evaluadosCount: secCounts.evaluados,
                    rosterTotalCount: secCounts.rosterTotal,
                  }
                : {}),
            };
          }),
          objetivo: resolvedObjetivo,
          fortalezas: fodaAreaEntry.fortalezas || '',
          debilidades: fodaAreaEntry.debilidades || '',
          amenazas: fodaAreaEntry.amenazas || '',
          oportunidades: fodaAreaEntry.oportunidades || '',
          arbolProblemas: {
            ...EMPTY_ARBOL_PROBLEMAS,
            ...(diagEntry.arbolProblemas || {}),
          },
          arbolObjetivos: {
            ...EMPTY_ARBOL_OBJETIVOS,
            ...(diagEntry.arbolObjetivos || {}),
          },
          matrizCame: isUnifiedMatrizCame ? resolvedGlobalCame : entry.matrizCame || {},
          levels: rawLevels.map((lvl) => {
            const bgHex = normalizeNivelBgColor(lvl.color, lvl.nivel);
            return {
              nivel: lvl.nivel,
              count: lvl.count,
              percentage: lvl.percentage,
              bgHex,
              textHex: getContrastTextColor(bgHex),
            };
          }),
          hitos: row.hitos,
          metasProximoAnio: entry.metasProximoAnio || {},
          metasDirectorPorSeccion: isDirectorRole
            ? (() => {
                const merged: Record<
                  string,
                  Record<number, { cantidad?: string; porcentaje?: string }>
                > = { ...(entry.metasDirectorPorSeccion || {}) };
                (row.seccionesData || []).forEach((secItem) => {
                  const docSecMap =
                    docenteMetasBySection[`${row.gradoCatKey}__${secItem.seccion}`];
                  if (!docSecMap) return;
                  const nextSec: Record<number, { cantidad?: string; porcentaje?: string }> = {
                    ...(merged[secItem.seccion] || {}),
                  };
                  Object.entries(docSecMap).forEach(([rawHitoIdx, dm]) => {
                    const hIdx = Number(rawHitoIdx);
                    const effDenom =
                      dirExportCounts?.bySeccion[secItem.seccion]?.effectiveDenominator ?? 0;
                    const pct =
                      effDenom > 0
                        ? computeMetaPctFromCantidad(dm.cantidad, effDenom)
                        : dm.porcentaje || '';
                    nextSec[hIdx] = { cantidad: dm.cantidad, porcentaje: pct };
                  });
                  merged[secItem.seccion] = nextSec;
                });
                return merged;
              })()
            : entry.metasDirectorPorSeccion || {},
          proyeccionesPorHito: entry.proyeccionesPorHito || {},
          actividadesProximoAnio: entry.actividadesProximoAnio || '',
          accionEstrategica: actionEntry.accionEstrategica || '',
          actividadesOperativas: actionEntry.actividadesOperativas || '',
          cronogramaResponsable: actionEntry.cronogramaResponsable || '',
          tendenciaDelta: row.tendenciaDelta,
        };
      }),
    };
  };

  const handleExport = async (format: 'excel' | 'pdf' | 'word') => {
    if (filteredRows.length === 0) {
      toast.warning('No hay filas para exportar.');
      return;
    }
    setExportMenuOpen(false);
    setExportingFormat(format);
    try {
      let exportRows: MatrizFodaRow[] | undefined;
      let exportHitos: HitoColumn[] | undefined;
      if (!isDocente && hasPendingProyeccionStages) {
        const loaded = await loadPendingProyeccionStages();
        if (loaded) {
          exportHitos = loaded.hitoColumns;
          const hasTerrFilter =
            isTerritorialRole &&
            ((isAdminRole && filterUgel !== 'all') ||
              filterCaracteristica !== 'all' ||
              filterDistrito !== 'all');
          if (hasTerrFilter) {
            const grouped = new Map<
              string,
              {
                gradoCatKey: string;
                gradoPart: string;
                catPart: string;
                stages: CompactEspecialistaStage[];
              }
            >();
            especialistaRawStagesRef.current.forEach((st) => {
              const fa = st.alumnos.filter(
                (al) =>
                  (!isAdminRole || filterUgel === 'all' || al.regionId === filterUgel) &&
                  (filterCaracteristica === 'all' || al.caracteristica === filterCaracteristica) &&
                  (filterDistrito === 'all' || al.distrito === filterDistrito)
              );
              if (fa.length === 0) return;
              const existing = grouped.get(st.gradoCatKey) || {
                gradoCatKey: st.gradoCatKey,
                gradoPart: st.gradoPart,
                catPart: st.catPart,
                stages: [],
              };
              existing.stages.push({ ...st, alumnos: fa });
              grouped.set(st.gradoCatKey, existing);
            });
            const rebuilt: MatrizFodaRow[] = [];
            grouped.forEach((grp) => {
              const r = buildConsolidatedRowFromValidStages({
                gradoCatKey: grp.gradoCatKey,
                gradoPart: grp.gradoPart,
                catPart: grp.catPart,
                validStages: grp.stages,
                getAreaNameFn: getAreaName,
                formatSeccionFn: formatSeccionLabel,
              });
              if (r) rebuilt.push(r);
            });
            exportRows =
              filterArea && filterArea !== 'all'
                ? rebuilt.filter((r) => r.areaNombre === filterArea)
                : rebuilt;
          } else {
            exportRows =
              filterArea && filterArea !== 'all'
                ? loaded.rows.filter((r) => r.areaNombre === filterArea)
                : loaded.rows;
          }
        }
      }
      const payload = buildExportPayload(exportRows, exportHitos);
      if (format === 'excel') {
        await exportGestionEstrategicaToExcel(payload);
        toast.success('Excel (.xlsx) exportado por pestañas correctamente.');
      } else if (format === 'pdf') {
        await exportGestionEstrategicaToPDF(payload);
        toast.success('PDF horizontal exportado correctamente.');
      } else {
        await exportGestionEstrategicaToWord(payload);
        toast.success('Documento Word (.docx) horizontal exportado correctamente.');
      }
    } catch (err) {
      console.error(`Error al exportar a ${format}:`, err);
      toast.error(`No se pudo exportar en formato ${format.toUpperCase()}.`);
    } finally {
      setExportingFormat(null);
    }
  };

  const activeFodaDocId = useMemo(() => {
    if (!selectedCampana || !currentUserData?.dni) return null;
    if (isAdminSelectionIncomplete) return null;
    return getFodaDocScopeId({
      role,
      dni: currentUserData.dni,
      regionId: currentUserData.region,
      filterUgel,
      campanaId: selectedCampana.id,
      year: effectiveYear,
      directorEquipoDni,
    });
  }, [
    selectedCampana,
    currentUserData?.dni,
    currentUserData?.region,
    isAdminSelectionIncomplete,
    filterUgel,
    role,
    effectiveYear,
  ]);

  useEffect(() => {
    onTourContextChange?.({
      canEditHeroTitle,
      hasSaveControls: rowsWithSpans.length > 0,
      hasHistorialBtn: Boolean(activeFodaDocId),
    });
  }, [onTourContextChange, canEditHeroTitle, rowsWithSpans.length, activeFodaDocId]);

  const activeUgelDisplayName = useMemo(() => {
    if (isAdminRole) {
      return filterUgel === 'all' ? 'Regional' : territorioShortLabel;
    }
    if (isEspecialista) {
      const name = resolveUgelName(currentUserData?.region);
      return name.startsWith('UGEL') || name === 'Sin UGEL' ? name : `UGEL ${name}`;
    }
    return currentUserData?.institucion || '';
  }, [
    isAdminRole,
    isEspecialista,
    filterUgel,
    territorioShortLabel,
    currentUserData?.region,
    currentUserData?.institucion,
  ]);

  const getTabForChangePath = useCallback(
    (path: string[]): GestionEstrategicaTabKey => {
      const root = path[0] || '';
      if (['fortalezas', 'debilidades', 'amenazas', 'oportunidades'].includes(root)) {
        return 'foda';
      }
      if (root === 'arbolProblemas') return 'arbol-problemas';
      if (root === 'arbolObjetivos') return 'arbol-objetivos';
      if (root === 'matrizCame') return 'matriz-came';
      if (
        [
          'objetivo',
          'proyeccionesPorHito',
          'metasProximoAnio',
          'metasDirectorPorSeccion',
          'actividadesProximoAnio',
          'accionEstrategica',
          'actividadesOperativas',
          'cronogramaResponsable',
        ].includes(root)
      ) {
        return 'proyeccion';
      }
      return 'general';
    },
    []
  );

  const resolveProposalTargetRowKey = useCallback(
    (chg: FodaPropuesta['changes'][number]): string => {
      const rawRk = chg.rowKey || '';
      const rootField = chg.path[0] || '';
      if (isObjetivoUnificadoGlobal && rootField === 'objetivo') {
        return GLOBAL_FODA_ROW_KEY;
      }
      if (isUnifiedMatrizCame && rootField === 'matrizCame') {
        return GLOBAL_FODA_ROW_KEY;
      }
      if (
        isFodaPorArea &&
        (rootField === 'fortalezas' ||
          rootField === 'oportunidades' ||
          rootField === 'debilidades' ||
          rootField === 'amenazas')
      ) {
        if (rawRk.startsWith(AREA_FODA_ROW_PREFIX)) {
          return rawRk;
        }
        const matchedRow = activeRows.find((r) => r.rowKey === rawRk);
        return matchedRow ? buildAreaFodaRowKey(matchedRow.areaKey) : rawRk;
      }
      if (
        isAccionPorArea &&
        (rootField === 'accionEstrategica' ||
          rootField === 'actividadesOperativas' ||
          rootField === 'cronogramaResponsable')
      ) {
        if (rawRk.startsWith(AREA_ACTION_ROW_PREFIX)) {
          return rawRk;
        }
        if (rawRk.startsWith(AREA_NIVEL_ACTION_ROW_PREFIX)) {
          const areaKeyFromLegacy = rawRk
            .slice(AREA_NIVEL_ACTION_ROW_PREFIX.length)
            .split('__')[0];
          return areaKeyFromLegacy ? buildAreaActionRowKey(areaKeyFromLegacy) : rawRk;
        }
        const matchedRow = activeRows.find((r) => r.rowKey === rawRk);
        return matchedRow ? buildAreaActionRowKey(matchedRow.areaKey) : rawRk;
      }
      if (
        isUnifiedFodaDiagnostico &&
        (rootField === 'fortalezas' ||
          rootField === 'oportunidades' ||
          rootField === 'debilidades' ||
          rootField === 'amenazas' ||
          rootField === 'arbolProblemas' ||
          rootField === 'arbolObjetivos')
      ) {
        return GLOBAL_FODA_ROW_KEY;
      }
      return rawRk;
    },
    [
      activeRows,
      isAccionPorArea,
      isFodaPorArea,
      isObjetivoUnificadoGlobal,
      isUnifiedFodaDiagnostico,
      isUnifiedMatrizCame,
    ]
  );

  const inspectedCell = useMemo(() => {
    if (!activeInspector) return null;
    const chg = activeInspector.propuesta.changes[activeInspector.changeIndex];
    if (!chg) return null;
    return {
      cellKey: `${resolveProposalTargetRowKey(chg)}::${chg.path.join('.')}`,
      afterText: chg.afterText,
    };
  }, [activeInspector, resolveProposalTargetRowKey]);

  const navigateToProposalChange = useCallback(
    (prop: FodaPropuesta, changeIndex: number) => {
      const chg = prop.changes[changeIndex];
      if (!chg) return;
      const rawRk = chg.rowKey || '';
      let catIdFromKey = '';
      if (rawRk.startsWith(AREA_OBJETIVO_ROW_PREFIX)) {
        catIdFromKey = rawRk.slice(AREA_OBJETIVO_ROW_PREFIX.length);
      } else if (rawRk.startsWith(AREA_ACTION_ROW_PREFIX)) {
        catIdFromKey = rawRk.slice(AREA_ACTION_ROW_PREFIX.length);
      } else if (rawRk.startsWith(AREA_FODA_ROW_PREFIX)) {
        catIdFromKey = rawRk.slice(AREA_FODA_ROW_PREFIX.length);
      } else if (rawRk.startsWith(AREA_NIVEL_ACTION_ROW_PREFIX)) {
        catIdFromKey = rawRk
          .slice(AREA_NIVEL_ACTION_ROW_PREFIX.length)
          .split('__')[0] || '';
      } else {
        const gradoCatPart = rawRk.split('__')[0] || '';
        const keyParts = gradoCatPart.split('_');
        catIdFromKey = keyParts.length > 1 ? keyParts.slice(1).join('_') : '';
      }
      const resolvedArea =
        (catIdFromKey ? getAreaName(catIdFromKey) : '') ||
        areaOptions.find((a) => chg.rowLabel?.includes(a)) ||
        filterArea ||
        areaOptions[0] ||
        '';

      setSelectedCampanaId(prop.campanaId);
      setSelectedYear(prop.year);
      if (resolvedArea) setFilterArea(resolvedArea);
      setFilterUgel(prop.ugelId);
      setFilterCaracteristica('all');
      setFilterDistrito('all');

      const targetTab = getTabForChangePath(chg.path);
      setActiveTab(targetTab);
      setActiveInspector({ propuesta: prop, changeIndex });
      setPendingFocusTarget({ propuesta: prop, changeIndex });
    },
    [areaOptions, filterArea, getAreaName, getTabForChangePath]
  );

  // Efecto para desplazar y enfocar la celda exacta al usar "Ver en matriz" desde Revisiones DREP
  useEffect(() => {
    if (!pendingFocusTarget || loadingRows) return;
    const { propuesta, changeIndex } = pendingFocusTarget;
    if (activeFodaDocId !== propuesta.fodaDocId) return;
    const chg = propuesta.changes[changeIndex];
    if (!chg) {
      setPendingFocusTarget(null);
      return;
    }

    const targetCellKey = `${resolveProposalTargetRowKey(chg)}::${chg.path.join('.')}`;
    let cancelled = false;
    let attempts = 0;

    const tryFocusCell = () => {
      if (cancelled) return;
      const selector = `[data-foda-cell="${targetCellKey.replace(/"/g, '\\"')}"]`;
      const el = document.querySelector(selector) as HTMLElement | null;
      if (el) {
        if (typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
        }
        if (typeof el.focus === 'function') {
          try {
            el.focus({ preventScroll: true });
          } catch {
            el.focus();
          }
        }
        setPendingFocusTarget(null);
        return;
      }

      attempts += 1;
      if (attempts < 15) {
        window.setTimeout(tryFocusCell, 120);
      } else {
        toast.info(`Se abrió la vista en "${chg.fieldLabel}" (${chg.rowLabel}).`);
        setPendingFocusTarget(null);
      }
    };

    const timer = window.setTimeout(tryFocusCell, 60);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [
    pendingFocusTarget,
    loadingRows,
    activeFodaDocId,
    activeTab,
    rowsWithSpans.length,
    resolveProposalTargetRowKey,
  ]);

  // Suscripción en tiempo real del documento oficial y borrador (Especialista / DREP / Equipo Directivo / Docente)
  useEffect(() => {
    if ((!isTerritorialRole && !isDirectorRole && !isDocente) || !activeFodaDocId) {
      return;
    }

    const applyMergedIncomingState = (
      nextOfficialRows: Record<string, FodaEntry>,
      nextDraftRows: Record<string, FodaEntry>,
      nextClearedFields: Record<string, boolean>,
      isTeamDraftEvent: boolean
    ): { userHasLocalEdits: boolean; conflictCount: number } => {
      const incomingEffective = (
        isTwoStepSaveRole
          ? applyTeamDraftOverlay(nextOfficialRows, nextDraftRows, nextClearedFields)
          : stripEmptyFodaRows(nextOfficialRows)
      ) as Record<string, FodaEntry>;

      const prevSavedCleaned = stripEmptyFodaRows(savedFodaValuesRef.current);
      const currCleaned = stripEmptyFodaRows(fodaValuesRef.current);
      const userHasLocalEdits =
        JSON.stringify(currCleaned) !== JSON.stringify(prevSavedCleaned);

      setSavedFodaValues(incomingEffective);
      savedFodaValuesRef.current = incomingEffective;

      let conflictCount = 0;
      if (!userHasLocalEdits) {
        setFodaValues(incomingEffective);
        fodaValuesRef.current = incomingEffective;
        setDraftRestored(false);
      } else {
        const localDiffs = computeFodaFieldDiffs(prevSavedCleaned, currCleaned);
        if (isTeamDraftEvent && localDiffs.length > 0) {
          const remoteDiffs = computeFodaFieldDiffs(prevSavedCleaned, incomingEffective);
          const remoteKeys = new Set(
            remoteDiffs.map((d) => `${d.rowKey}::${(d.path || []).join('.')}`)
          );
          conflictCount = localDiffs.filter((d) =>
            remoteKeys.has(`${d.rowKey}::${(d.path || []).join('.')}`)
          ).length;
        }
        const merged = applyFodaFieldChanges(incomingEffective, localDiffs) as Record<
          string,
          FodaEntry
        >;
        setFodaValues(merged);
        fodaValuesRef.current = merged;
      }

      return { userHasLocalEdits, conflictCount };
    };

    const docRef = doc(db, FODA_COLLECTION, activeFodaDocId);
    const unsubscribeOfficial = onSnapshot(
      docRef,
      (snap: any) => {
        if (!snap || typeof snap.exists !== 'function') return;
        const exists = Boolean(snap.exists());
        // Ignorar stubs vacíos sin metadata (evita limpiar datos recién cargados al re-suscribir por cambio de año)
        if (!exists && snap.metadata === undefined) {
          return;
        }

        const rawData = exists ? snap.data() || {} : {};
        const incomingRows = (rawData.rows || {}) as Record<string, FodaEntry>;
        const incomingCleaned = stripEmptyFodaRows(incomingRows) as Record<string, FodaEntry>;
        const incomingVersion = exists ? Number(rawData.version || 1) : 0;
        const incomingMeta = (exists ? rawData.lastChangeMeta || null : null) as
          | FodaLastChangeMeta
          | null;

        const nextSig = JSON.stringify({
          exists,
          version: incomingVersion,
          rows: incomingCleaned,
          fechaIso: incomingMeta?.fechaIso || '',
        });
        if (nextSig === lastSeenDocSigRef.current) {
          return;
        }

        const hadLoadedBefore = lastSeenDocSigRef.current !== '';
        lastSeenDocSigRef.current = nextSig;

        setOfficialFodaValues(incomingCleaned);
        officialFodaValuesRef.current = incomingCleaned;
        setFodaVersion(incomingVersion);
        setLastChangeMeta(incomingMeta);
        setHasPersistedFodaDoc(Boolean(exists && Object.keys(incomingCleaned).length > 0));

        const { userHasLocalEdits } = applyMergedIncomingState(
          incomingCleaned,
          teamDraftRowsRef.current,
          teamDraftClearedFieldsRef.current,
          false
        );

        if (hadLoadedBefore && !snap.metadata?.hasPendingWrites) {
          if (!exists) {
            toast.info('Los datos oficiales de esta UGEL fueron eliminados por el DREP.', {
              toastId: `rt-del-${activeFodaDocId}`,
            });
          } else if (userHasLocalEdits) {
            toast.info(
              'La matriz oficial fue actualizada en tiempo real. Se conservaron tus cambios locales sin enviar.',
              { toastId: `rt-upd-${activeFodaDocId}-${incomingVersion}` }
            );
          } else {
            toast.info('La matriz oficial fue actualizada en tiempo real.', {
              toastId: `rt-upd-${activeFodaDocId}-${incomingVersion}`,
            });
          }
        }
      },
      (err) => {
        console.warn('No se pudo escuchar actualizaciones en tiempo real de la UGEL:', err);
      }
    );

    let unsubscribeTeamDraft: (() => void) | null = null;
    if (isTwoStepSaveRole) {
      const teamDraftDocId = getDraftFirestoreDocId({ role, fodaDocId: activeFodaDocId });
      const teamDraftRef = doc(db, TEAM_DRAFTS_COLLECTION, teamDraftDocId);
      unsubscribeTeamDraft = onSnapshot(
        teamDraftRef,
        (snap: any) => {
          if (!snap || typeof snap.exists !== 'function') return;
          const exists = Boolean(snap.exists());
          if (!exists && snap.metadata === undefined) {
            return;
          }

          const rawData = exists ? snap.data() || {} : {};
          const incomingDraftRows = stripEmptyFodaRows(
            (rawData.rows || {}) as Record<string, FodaEntry>
          ) as Record<string, FodaEntry>;
          const incomingCleared = normalizeClearedFieldsMap(rawData.clearedFields);
          const incomingAuthors = normalizeTeamFieldAuthorsMap(rawData.fieldAuthors);
          const incomingVersion = exists ? Number(rawData.version || 1) : 0;
          const incomingMeta = (exists ? rawData.lastEditMeta || null : null) as
            | FodaTeamDraftMeta
            | null;

          const nextSig = JSON.stringify({
            exists,
            version: incomingVersion,
            rows: incomingDraftRows,
            clearedFields: incomingCleared,
            fechaIso: incomingMeta?.fechaIso || '',
          });
          if (nextSig === lastSeenTeamDraftSigRef.current) {
            return;
          }

          const hadLoadedBefore = lastSeenTeamDraftSigRef.current !== '';
          lastSeenTeamDraftSigRef.current = nextSig;

          setTeamDraftRows(incomingDraftRows);
          teamDraftRowsRef.current = incomingDraftRows;
          setTeamDraftClearedFields(incomingCleared);
          teamDraftClearedFieldsRef.current = incomingCleared;
          setTeamDraftAuthors(incomingAuthors);
          teamDraftAuthorsRef.current = incomingAuthors;
          setTeamDraftVersion(incomingVersion);
          setTeamDraftMeta(incomingMeta);

          const { userHasLocalEdits, conflictCount } = applyMergedIncomingState(
            officialFodaValuesRef.current,
            incomingDraftRows,
            incomingCleared,
            true
          );

          const myDni = String(currentUserData?.dni || '').trim();
          const isOtherAuthor =
            Boolean(incomingMeta?.autorDni) && incomingMeta?.autorDni !== myDni;

          if (hadLoadedBefore && !snap.metadata?.hasPendingWrites && exists && isOtherAuthor) {
            const editorLabel = formatShortAuthorName(incomingMeta?.autorNombre);
            if (conflictCount > 0) {
              toast.warning(
                `${editorLabel} actualizó el borrador del equipo. Se conservó tu edición local en ${conflictCount} ${
                  conflictCount === 1 ? 'campo' : 'campos'
                } en conflicto; revísalo antes de guardar.`,
                { toastId: `team-draft-conflict-${activeFodaDocId}-${incomingVersion}` }
              );
            } else if (userHasLocalEdits) {
              toast.info(
                `${editorLabel} guardó cambios en el borrador del equipo. Se conservaron tus ediciones locales sin guardar.`,
                { toastId: `team-draft-merge-${activeFodaDocId}-${incomingVersion}` }
              );
            } else {
              toast.info(
                `${editorLabel} actualizó el borrador compartido del equipo.`,
                { toastId: `team-draft-upd-${activeFodaDocId}-${incomingVersion}` }
              );
            }
          }
        },
        (err) => {
          console.warn('No se pudo escuchar actualizaciones del borrador del equipo:', err);
        }
      );
    }

    return () => {
      if (typeof unsubscribeOfficial === 'function') unsubscribeOfficial();
      if (typeof unsubscribeTeamDraft === 'function') unsubscribeTeamDraft();
    };
  }, [
    isTerritorialRole,
    isDirectorRole,
    isDocente,
    isEspecialista,
    isTwoStepSaveRole,
    role,
    activeFodaDocId,
    currentUserData?.dni,
  ]);

  // Suscripción en tiempo real a proyecciones definitivas enviadas por docentes (solo para Director / Sub-director)
  useEffect(() => {
    const targetDirectorDni = String(
      directorEquipoDni || currentUserData?.dni || ''
    ).trim();
    if (!isDirectorRole || !targetDirectorDni || !selectedCampana?.id || !effectiveYear) {
      setDocenteMetasBySection({});
      setDocenteIngresoByKey({});
      return;
    }

    let cancelled = false;
    let activeUnsub: (() => void) | null = null;
    let usedFallback = false;

    const mapDocenteSnap = (docsArr: any[]) => {
      const next: Record<string, Record<number, DocenteSectionMetaReflected>> = {};
      const nextIngreso: Record<string, DocenteIngresoPrimerGradoSubmission[]> = {};
      docsArr.forEach((d: any) => {
        const data = typeof d.data === 'function' ? d.data() || {} : {};
        if (String(data.rol || '') !== 'docente') return;
        if (String(data.dniDirector || '').trim() !== targetDirectorDni) return;
        if (String(data.campanaId || '') !== selectedCampana.id) return;
        if (Number(data.year) !== Number(effectiveYear)) return;

        const autorNombre =
          String(data.lastChangeMeta?.autorNombre || '').trim() ||
          `Docente DNI ${String(data.dniDocente || '').trim() || '—'}`;
        const autorDni = data.dniDocente
          ? String(data.dniDocente).trim()
          : data.lastChangeMeta?.autorDni
            ? String(data.lastChangeMeta.autorDni).trim()
            : undefined;
        const fechaIso = data.lastChangeMeta?.fechaIso
          ? String(data.lastChangeMeta.fechaIso)
          : undefined;

        const rowsObj =
          data.rows && typeof data.rows === 'object'
            ? (data.rows as Record<string, any>)
            : {};

        Object.entries(rowsObj).forEach(([docRowKey, rawEntry]) => {
          const metas = rawEntry?.metasProximoAnio;
          if (!metas || typeof metas !== 'object') return;
          Object.entries(metas as Record<string, any>).forEach(([rawHitoIdx, m]) => {
            const hitoIdx = Number(rawHitoIdx);
            if (!Number.isFinite(hitoIdx)) return;
            const cantidad =
              m?.cantidad !== undefined && m?.cantidad !== null
                ? String(m.cantidad).trim()
                : '';
            if (cantidad === '') return;

            const existing = next[docRowKey]?.[hitoIdx];
            if (existing && existing.fechaIso && fechaIso && existing.fechaIso >= fechaIso) {
              return;
            }
            if (!next[docRowKey]) next[docRowKey] = {};
            next[docRowKey][hitoIdx] = {
              cantidad,
              porcentaje:
                m?.porcentaje !== undefined && m?.porcentaje !== null
                  ? String(m.porcentaje).trim()
                  : undefined,
              autorNombre,
              autorDni,
              fechaIso,
            };
          });
        });

        // Recopilar envíos definitivos de proyección 1° ingreso (ej. 2027 (1°)) por área/nivel
        Object.entries(rowsObj).forEach(([docRowKey, rawEntry]) => {
          if (!docRowKey.startsWith(INGRESO_PRIMER_GRADO_ROW_PREFIX)) return;
          const metas = rawEntry?.metasProximoAnio;
          if (!metas || typeof metas !== 'object') return;
          const cleanedMetas: Record<number, { cantidad?: string; porcentaje?: string }> = {};
          Object.entries(metas as Record<string, any>).forEach(([rawHitoIdx, m]) => {
            const hitoIdx = Number(rawHitoIdx);
            if (!Number.isFinite(hitoIdx)) return;
            const qty =
              m?.cantidad !== undefined && m?.cantidad !== null
                ? String(m.cantidad).trim()
                : '';
            const pct =
              m?.porcentaje !== undefined && m?.porcentaje !== null
                ? String(m.porcentaje).trim()
                : '';
            if (qty === '' && pct === '') return;
            cleanedMetas[hitoIdx] = {
              ...(qty !== '' ? { cantidad: qty } : {}),
              ...(pct !== '' ? { porcentaje: pct } : {}),
            };
          });
          if (Object.keys(cleanedMetas).length === 0) return;

          const rest = docRowKey.slice(INGRESO_PRIMER_GRADO_ROW_PREFIX.length);
          const [areaPart] = rest.split('__');
          const secSet = new Set<string>();
          Object.keys(rowsObj).forEach((rk) => {
            const m = rk.match(/^1_([^_]+)__(.+)$/);
            if (!m) return;
            const [, catPart, suffix] = m;
            if (suffix === 'PROMEDIO_GRADO') return;
            if (!areaPart || catPart === areaPart) {
              secSet.add(suffix);
            }
          });

          if (!nextIngreso[docRowKey]) nextIngreso[docRowKey] = [];
          nextIngreso[docRowKey].push({
            docId: String(d.id || autorDni || Math.random()),
            dniDocente: autorDni || '',
            autorNombre,
            fechaIso,
            secciones: Array.from(secSet).sort((a, b) => a.localeCompare(b, 'es')),
            metas: cleanedMetas,
          });
        });
      });
      if (!cancelled) {
        setDocenteMetasBySection(next);
        setDocenteIngresoByKey(nextIngreso);
      }
    };

    const colRef = collection(db, FODA_COLLECTION);
    const subscribe = (useFallback: boolean) => {
      const q = useFallback
        ? query(
            colRef,
            where('rol', '==', 'docente'),
            where('dniDirector', '==', targetDirectorDni)
          )
        : query(
            colRef,
            where('rol', '==', 'docente'),
            where('dniDirector', '==', targetDirectorDni),
            where('campanaId', '==', selectedCampana.id),
            where('year', '==', effectiveYear)
          );

      activeUnsub = onSnapshot(
        q,
        (snap: any) => {
          if (Array.isArray(snap?.docs)) {
            mapDocenteSnap(snap.docs);
          } else {
            mapDocenteSnap([]);
          }
        },
        (err: any) => {
          if (!cancelled && !useFallback && !usedFallback && err?.code === 'failed-precondition') {
            usedFallback = true;
            if (typeof activeUnsub === 'function') activeUnsub();
            subscribe(true);
            return;
          }
          console.warn('No se pudieron escuchar proyecciones de docentes:', err);
          if (!cancelled) {
            setDocenteMetasBySection({});
            setDocenteIngresoByKey({});
          }
        }
      );
    };

    subscribe(false);

    return () => {
      cancelled = true;
      if (typeof activeUnsub === 'function') activeUnsub();
    };
  }, [isDirectorRole, directorEquipoDni, currentUserData?.dni, selectedCampana?.id, effectiveYear]);

  const effectiveFodaValuesForChart = useMemo<Record<string, FodaEntry>>(() => {
    if (!isDirectorRole || Object.keys(docenteMetasBySection).length === 0) {
      return fodaValues;
    }
    const next: Record<string, FodaEntry> = { ...fodaValues };
    activeRows.forEach((row) => {
      const baseEntry = next[row.rowKey] || EMPTY_FODA;
      let changed = false;
      const mergedSecMap: Record<
        string,
        Record<number, { cantidad?: string; porcentaje?: string }>
      > = { ...(baseEntry.metasDirectorPorSeccion || {}) };
      const counts = resolveDirectorStudentCounts(row, effectiveRosterByGradoSeccion);

      (row.seccionesData || []).forEach((secItem) => {
        const docSecMap = docenteMetasBySection[`${row.gradoCatKey}__${secItem.seccion}`];
        if (!docSecMap) return;
        const secCopy: Record<number, { cantidad?: string; porcentaje?: string }> = {
          ...(mergedSecMap[secItem.seccion] || {}),
        };
        const effDenom = counts?.bySeccion[secItem.seccion]?.effectiveDenominator ?? 0;
        Object.entries(docSecMap).forEach(([rawHitoIdx, dm]) => {
          const hIdx = Number(rawHitoIdx);
          const pct =
            effDenom > 0
              ? computeMetaPctFromCantidad(dm.cantidad, effDenom)
              : dm.porcentaje || '';
          secCopy[hIdx] = { cantidad: dm.cantidad, porcentaje: pct };
          changed = true;
        });
        mergedSecMap[secItem.seccion] = secCopy;
      });

      if (changed) {
        next[row.rowKey] = {
          ...baseEntry,
          metasDirectorPorSeccion: mergedSecMap,
        };
      }
    });
    return next;
  }, [
    isDirectorRole,
    docenteMetasBySection,
    fodaValues,
    activeRows,
    effectiveRosterByGradoSeccion,
  ]);

  // Suscripción en tiempo real a propuestas de cambio (Admin: todas; Especialista: su UGEL/campaña)
  useEffect(() => {
    if (!isTerritorialRole || !currentUserData?.dni) {
      setPropuestasList([]);
      return;
    }
    if (isEspecialista && !activeFodaDocId) {
      setPropuestasList([]);
      return;
    }

    setLoadingPropuestas(true);
    const propRef = isAdminRole
      ? collection(db, PROPUESTAS_COLLECTION)
      : query(
          collection(db, PROPUESTAS_COLLECTION),
          where('fodaDocId', '==', activeFodaDocId)
        );

    const mapDocs = (docsArr: any[]): FodaPropuesta[] => {
      const byId = new Map<string, FodaPropuesta>();
      docsArr.forEach((d) => {
        const data = typeof d.data === 'function' ? d.data() : d;
        const id = data?.id || d.id;
        byId.set(id, {
          ...(data as FodaPropuesta),
          id,
        });
      });
      return Array.from(byId.values()).sort((a, b) =>
        (b.createdAtIso || '').localeCompare(a.createdAtIso || '')
      );
    };

    const unsubscribe = onSnapshot(
      propRef,
      (snap: any) => {
        if (Array.isArray(snap?.docs)) {
          setPropuestasList(mapDocs(snap.docs));
        }
        setLoadingPropuestas(false);
      },
      (err) => {
        console.warn('No se pudieron escuchar propuestas de revisión:', err);
        setLoadingPropuestas(false);
      }
    );

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [isTerritorialRole, isAdminRole, isEspecialista, currentUserData?.dni, activeFodaDocId]);

  const refreshPropuestasFallback = useCallback(async () => {
    if (!isTerritorialRole) return;
    setLoadingPropuestas(true);
    try {
      const qRef = isAdminRole
        ? collection(db, PROPUESTAS_COLLECTION)
        : activeFodaDocId
          ? query(
              collection(db, PROPUESTAS_COLLECTION),
              where('fodaDocId', '==', activeFodaDocId)
            )
          : null;
      if (!qRef) return;
      const snap = await getDocs(qRef);
      const byId = new Map<string, FodaPropuesta>();
      (snap?.docs || []).forEach((d: any) => {
        const data = typeof d.data === 'function' ? d.data() : d;
        const id = data?.id || d.id;
        byId.set(id, { ...(data as FodaPropuesta), id });
      });
      const list = Array.from(byId.values()).sort((a, b) =>
        (b.createdAtIso || '').localeCompare(a.createdAtIso || '')
      );
      setPropuestasList(list);
    } catch (err) {
      console.warn('Error al cargar propuestas:', err);
    } finally {
      setLoadingPropuestas(false);
    }
  }, [isTerritorialRole, isAdminRole, activeFodaDocId]);

  const [confirmCancelBannerOpen, setConfirmCancelBannerOpen] = useState<boolean>(false);
  const [cancelingBannerProp, setCancelingBannerProp] = useState<boolean>(false);

  const pendingPropuestasCount = useMemo(
    () => propuestasList.filter((p) => p.estado === 'pendiente').length,
    [propuestasList]
  );

  const myPendingPropuestas = useMemo(() => {
    if (!isEspecialista || !currentUserData?.dni) return [];
    const myDni = String(currentUserData.dni).trim();
    return propuestasList
      .filter((p) => p.estado === 'pendiente' && String(p.autorDni) === myDni)
      .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  }, [isEspecialista, currentUserData?.dni, propuestasList]);

  useEffect(() => {
    if (myPendingPropuestas.length === 0 && confirmCancelBannerOpen) {
      setConfirmCancelBannerOpen(false);
    }
  }, [myPendingPropuestas.length, confirmCancelBannerOpen]);

  const saveSnapshotToHistorial = useCallback(
    async ({
      fodaDocId,
      version,
      rowsSnapshot,
      tipo,
      autorDni,
      autorNombre,
      aprobadoPorDni,
      aprobadoPorNombre,
      ugelId,
      ugelNombre,
      campanaId,
      campanaNombre,
      year,
      summary,
      restoredFromVersion,
    }: {
      fodaDocId: string;
      version: number;
      rowsSnapshot: Record<string, any>;
      tipo: FodaVersionSnapshot['tipo'];
      autorDni: string;
      autorNombre: string;
      aprobadoPorDni?: string;
      aprobadoPorNombre?: string;
      ugelId: string;
      ugelNombre: string;
      campanaId: string;
      campanaNombre: string;
      year: number;
      summary: string;
      restoredFromVersion?: number;
    }) => {
      const cleanedRows = stripEmptyFodaRows(rowsSnapshot);
      const nowIso = new Date().toISOString();
      const snapshotId = `v${version}_${Date.now()}`;
      const payload: FodaVersionSnapshot = {
        id: snapshotId,
        version,
        fodaDocId,
        ugelId,
        ugelNombre,
        campanaId,
        campanaNombre,
        year,
        rows: cleanedRows,
        tipo,
        autorDni,
        autorNombre,
        aprobadoPorDni,
        aprobadoPorNombre,
        createdAtIso: nowIso,
        summary,
        ...(restoredFromVersion !== undefined ? { restoredFromVersion } : {}),
      };
      await setDoc(
        doc(db, FODA_COLLECTION, fodaDocId, HISTORIAL_SUBCOLLECTION, snapshotId),
        payload
      );
    },
    []
  );

  const handleLoadHistorial = useCallback(async () => {
    if (!activeFodaDocId) return;
    setLoadingHistorial(true);
    try {
      const snap = await getDocs(
        collection(db, FODA_COLLECTION, activeFodaDocId, HISTORIAL_SUBCOLLECTION)
      );
      const list = (snap?.docs || [])
        .map((d: any) => {
          const data = typeof d.data === 'function' ? d.data() : d;
          return { ...(data as FodaVersionSnapshot), id: data?.id || d.id };
        })
        .sort((a, b) => {
          if (b.version !== a.version) return b.version - a.version;
          return (b.createdAtIso || '').localeCompare(a.createdAtIso || '');
        });
      setHistorialVersiones(list);
    } catch (err) {
      console.error('Error al cargar historial de versiones:', err);
      toast.error('No se pudo cargar el historial de versiones.');
    } finally {
      setLoadingHistorial(false);
    }
  }, [activeFodaDocId]);

  const buildRowLabelsMap = useCallback(() => {
    const rowLabelsMap: Record<string, string> = {
      [GLOBAL_FODA_ROW_KEY]: GLOBAL_FODA_ROW_LABEL,
    };
    rows.forEach((r) => {
      rowLabelsMap[r.rowKey] = `${r.areaNombre} · ${r.gradoLabel}${
        r.seccion ? ` ${r.seccion}` : ''
      }`;
      rowLabelsMap[buildAreaFodaRowKey(r.areaKey)] = `FODA · ${r.areaNombre}`;
      rowLabelsMap[buildAreaActionRowKey(r.areaKey)] = `Acción / Actividades / Cronograma · ${r.areaNombre}`;
      rowLabelsMap[buildAreaObjetivoRowKey(r.areaKey)] = `Objetivo único · ${r.areaNombre}`;
      if (r.nivelKey !== 'nivel_0') {
        const incomingKey = buildIngresoPrimerGradoRowKey(
          r.areaKey,
          r.nivelKey,
          effectiveYear + 1
        );
        rowLabelsMap[incomingKey] = `${r.areaNombre}${
          r.nivelLabel ? ` · ${r.nivelLabel}` : ''
        } · 1° (Ingreso ${effectiveYear + 1})`;
      }
    });
    return rowLabelsMap;
  }, [rows, effectiveYear]);

  const persistEspecialistaTeamDraftChanges = useCallback(
    async ({
      localChanges,
      dniStr,
      fullName,
    }: {
      localChanges: ReturnType<typeof computeFodaFieldDiffs>;
      dniStr: string;
      fullName: string;
    }): Promise<boolean> => {
      if (!selectedCampana || localChanges.length === 0) return true;
      const fodaDocId = getFodaDocScopeId({
        role: isEspecialista ? 'especialista' : isDocente ? 'docente' : 'director',
        dni: dniStr,
        regionId: currentUserData?.region,
        campanaId: selectedCampana.id,
        year: effectiveYear,
        directorEquipoDni,
      });
      const draftDocId = getDraftFirestoreDocId({
        role: isEspecialista ? 'especialista' : isDocente ? 'docente' : 'director',
        fodaDocId,
      });
      const nowIso = new Date().toISOString();
      const authorMeta: FodaTeamFieldAuthor = {
        autorDni: dniStr,
        autorNombre: fullName,
        fechaIso: nowIso,
      };
      const { rowsPatch, fieldAuthorsPatch, clearedFieldsPatch } =
        buildTeamDraftIncrementalPayload({
          changes: localChanges,
          officialRows: officialFodaValuesRef.current,
          authorMeta,
        });
      const nextVersion = (teamDraftVersion || 0) + 1;
      const nextMeta: FodaTeamDraftMeta = {
        autorDni: dniStr,
        autorNombre: fullName,
        fechaIso: nowIso,
        summary: summarizeChanges(localChanges),
      };

      const payload: Record<string, unknown> = isEspecialista
        ? {
            fodaDocId: draftDocId,
            ugelId: String(currentUserData?.region ?? '').trim() || 'sin_ugel',
            ugelNombre: (() => {
              const u = resolveUgelName(
                String(currentUserData?.region ?? '').trim() || 'sin_ugel'
              );
              return u.startsWith('UGEL') ? u : `UGEL ${u}`;
            })(),
            campanaId: selectedCampana.id,
            campanaNombre: selectedCampana.nombre,
            year: effectiveYear,
            version: nextVersion,
            lastEditMeta: nextMeta,
            updatedAt: new Date(),
          }
        : isDocente
          ? {
              fodaDocId: draftDocId,
              scopeTipo: 'docente',
              dniDocente: dniStr,
              institucion: currentUserData?.institucion || '',
              campanaId: selectedCampana.id,
              campanaNombre: selectedCampana.nombre,
              year: effectiveYear,
              version: nextVersion,
              lastEditMeta: nextMeta,
              updatedAt: new Date(),
            }
          : {
              fodaDocId: draftDocId,
              scopeTipo: 'ie',
              dniDirector: directorEquipoDni || dniStr,
              institucion: currentUserData?.institucion || '',
              campanaId: selectedCampana.id,
              campanaNombre: selectedCampana.nombre,
              year: effectiveYear,
              version: nextVersion,
              lastEditMeta: nextMeta,
              updatedAt: new Date(),
            };
      if (Object.keys(rowsPatch).length > 0) payload.rows = rowsPatch;
      if (Object.keys(fieldAuthorsPatch).length > 0) payload.fieldAuthors = fieldAuthorsPatch;
      if (Object.keys(clearedFieldsPatch).length > 0) payload.clearedFields = clearedFieldsPatch;

      await setDoc(doc(db, TEAM_DRAFTS_COLLECTION, draftDocId), payload, { merge: true });

      // Actualizar copias locales de borrador de equipo de forma consistente
      const nextDraftRows = JSON.parse(
        JSON.stringify(stripEmptyFodaRows(teamDraftRowsRef.current))
      ) as Record<string, any>;
      const nextCleared = { ...teamDraftClearedFieldsRef.current };
      const nextAuthors = { ...teamDraftAuthorsRef.current };

      localChanges.forEach((chg) => {
        if (!chg.rowKey || !Array.isArray(chg.path) || chg.path.length === 0) return;
        const safeKey = buildTeamFieldKey(chg.rowKey, chg.path);
        const nextVal = chg.afterText || '';
        const officialVal = getValueAtPath(
          officialFodaValuesRef.current,
          chg.rowKey,
          chg.path
        );

        const removeDraftLeaf = () => {
          const rowObj = nextDraftRows[chg.rowKey];
          if (!rowObj || typeof rowObj !== 'object') return;
          let cursor: any = rowObj;
          for (let i = 0; i < chg.path.length - 1; i++) {
            cursor = cursor?.[chg.path[i]];
            if (!cursor || typeof cursor !== 'object') return;
          }
          delete cursor[chg.path[chg.path.length - 1]];
        };

        if (nextVal.trim() === '') {
          removeDraftLeaf();
          if (officialVal.trim() !== '') {
            nextCleared[safeKey] = true;
            nextAuthors[safeKey] = authorMeta;
          } else {
            delete nextCleared[safeKey];
            delete nextAuthors[safeKey];
          }
        } else if (nextVal === officialVal) {
          removeDraftLeaf();
          delete nextCleared[safeKey];
          delete nextAuthors[safeKey];
        } else {
          if (!nextDraftRows[chg.rowKey] || typeof nextDraftRows[chg.rowKey] !== 'object') {
            nextDraftRows[chg.rowKey] = {};
          }
          let cursor: any = nextDraftRows[chg.rowKey];
          for (let i = 0; i < chg.path.length - 1; i++) {
            const seg = chg.path[i];
            if (!cursor[seg] || typeof cursor[seg] !== 'object') cursor[seg] = {};
            cursor = cursor[seg];
          }
          cursor[chg.path[chg.path.length - 1]] = nextVal;
          delete nextCleared[safeKey];
          nextAuthors[safeKey] = authorMeta;
        }
      });

      const cleanedNextDraftRows = stripEmptyFodaRows(nextDraftRows) as Record<
        string,
        FodaEntry
      >;
      const nextEffectiveSaved = applyTeamDraftOverlay(
        officialFodaValuesRef.current,
        cleanedNextDraftRows,
        nextCleared
      ) as Record<string, FodaEntry>;

      lastSeenTeamDraftSigRef.current = JSON.stringify({
        exists: true,
        version: nextVersion,
        rows: cleanedNextDraftRows,
        clearedFields: nextCleared,
        fechaIso: nextMeta.fechaIso,
      });

      setTeamDraftRows(cleanedNextDraftRows);
      teamDraftRowsRef.current = cleanedNextDraftRows;
      setTeamDraftClearedFields(nextCleared);
      teamDraftClearedFieldsRef.current = nextCleared;
      setTeamDraftAuthors(nextAuthors);
      teamDraftAuthorsRef.current = nextAuthors;
      setTeamDraftVersion(nextVersion);
      setTeamDraftMeta(nextMeta);
      setSavedFodaValues(nextEffectiveSaved);
      savedFodaValuesRef.current = nextEffectiveSaved;
      setFodaValues(nextEffectiveSaved);
      fodaValuesRef.current = nextEffectiveSaved;
      setDraftRestored(false);

      if (typeof window !== 'undefined') {
        const draftKey = getDraftStorageScopeKey({
          role: isEspecialista ? 'especialista' : isDocente ? 'docente' : 'director',
          dni: dniStr,
          regionId: currentUserData?.region,
          campanaId: selectedCampana.id,
          year: effectiveYear,
          directorEquipoDni,
        });
        window.localStorage.removeItem(draftKey);
      }

      return true;
    },
    [
      isEspecialista,
      isDocente,
      selectedCampana,
      currentUserData?.region,
      currentUserData?.institucion,
      effectiveYear,
      teamDraftVersion,
      directorEquipoDni,
    ]
  );

  const handleSaveTeamDraft = async () => {
    if (
      !isTwoStepSaveRole ||
      savingDraftLockRef.current ||
      savingLockRef.current ||
      !currentUserData?.dni ||
      !selectedCampana
    ) {
      return;
    }
    const dniStr = String(currentUserData.dni).trim();
    if (!dniStr) return;
    const fullName = formatUserFullName(currentUserData);
    const localChanges = computeFodaFieldDiffs(
      savedFodaValues,
      fodaValues,
      buildRowLabelsMap()
    );
    if (localChanges.length === 0) {
      toast.info(
        isDocente
          ? 'No hay cambios nuevos para guardar en tu borrador.'
          : 'No hay cambios nuevos para guardar en el borrador del equipo.'
      );
      return;
    }

    savingDraftLockRef.current = true;
    setSavingDraft(true);
    try {
      await persistEspecialistaTeamDraftChanges({ localChanges, dniStr, fullName });
      toast.success(
        isEspecialista
          ? 'Cambios guardados en el borrador del equipo. Puedes seguir editando o enviarlos a revisión del DREP cuando decidas.'
          : isDocente
            ? 'Cambios guardados en tu borrador. Cuando estén listos, pulsa Enviar para guardar la versión definitiva.'
            : 'Cambios guardados en el borrador del equipo directivo. Cuando estén listos, pulsa Enviar para guardar la versión definitiva.'
      );
    } catch (error) {
      console.error('Error al guardar borrador:', error);
      toast.error(
        isDocente
          ? 'No se pudieron guardar los cambios en tu borrador.'
          : 'No se pudieron guardar los cambios en el borrador del equipo.'
      );
    } finally {
      savingDraftLockRef.current = false;
      setSavingDraft(false);
    }
  };

  const publishDirectorDefinitiveVersion = async () => {
    if (
      !isDefinitivePublishRole ||
      savingLockRef.current ||
      savingDraftLockRef.current ||
      !currentUserData?.dni ||
      !selectedCampana
    ) {
      return;
    }
    const dniStr = String(currentUserData.dni).trim();
    const teamDirectorDni = isDirectorRole ? directorEquipoDni || dniStr : '';
    const fullName = formatUserFullName(currentUserData);
    const rowLabelsMap = buildRowLabelsMap();
    const localChanges = computeFodaFieldDiffs(savedFodaValues, fodaValues, rowLabelsMap);

    savingLockRef.current = true;
    setSaving(true);
    try {
      if (localChanges.length > 0) {
        try {
          await persistEspecialistaTeamDraftChanges({
            localChanges,
            dniStr,
            fullName,
          });
        } catch (draftErr) {
          console.warn(
            'No se pudo sincronizar el borrador antes de publicar la versión definitiva:',
            draftErr
          );
        }
      }

      const fodaDocId = getFodaDocScopeId({
        role: isDocente ? 'docente' : 'director',
        dni: dniStr,
        campanaId: selectedCampana.id,
        year: effectiveYear,
        directorEquipoDni: teamDirectorDni,
      });
      const compactedRowsPayload = buildCompactedRowsForSave(
        fodaValues,
        officialFodaValuesRef.current
      );
      const nextVersion = (fodaVersion || 0) + 1;
      const nowIso = new Date().toISOString();
      const nextMeta: FodaLastChangeMeta = {
        autorDni: dniStr,
        autorNombre: fullName,
        autorRol: isDocente ? 'docente' : isSubdirector ? 'subdirector' : 'director',
        tipo: 'edicion_directa',
        fechaIso: nowIso,
      };

      const rawUgelId =
        currentUserData.region !== undefined &&
        currentUserData.region !== null &&
        String(currentUserData.region).trim() !== ''
          ? String(currentUserData.region).trim()
          : '';
      const resolvedUgelNombreRaw = rawUgelId ? resolveUgelName(rawUgelId) : '';
      const resolvedUgelNombre = resolvedUgelNombreRaw
        ? resolvedUgelNombreRaw.startsWith('UGEL')
          ? resolvedUgelNombreRaw
          : `UGEL ${resolvedUgelNombreRaw}`
        : '';
      const docenteLinkedDirectorDni = isDocente
        ? String(currentUserData.dniDirector || '').trim()
        : '';

      await setDoc(
        doc(db, FODA_COLLECTION, fodaDocId),
        {
          ...(isDocente
            ? {
                dniDocente: dniStr,
                ...(docenteLinkedDirectorDni
                  ? { dniDirector: docenteLinkedDirectorDni }
                  : {}),
              }
            : { dniDirector: teamDirectorDni }),
          rol: isDocente ? 'docente' : 'director',
          institucion: currentUserData.institucion || '',
          ...(rawUgelId ? { ugelId: rawUgelId } : {}),
          ...(resolvedUgelNombre ? { ugelNombre: resolvedUgelNombre } : {}),
          version: nextVersion,
          lastChangeMeta: nextMeta,
          campanaId: selectedCampana.id,
          campanaNombre: selectedCampana.nombre,
          year: effectiveYear,
          rows: compactedRowsPayload,
          updatedAt: new Date(),
        },
        { merge: true }
      );

      const cleanSaved = stripEmptyFodaRows(fodaValues) as Record<string, FodaEntry>;
      lastSeenDocSigRef.current = JSON.stringify({
        exists: true,
        version: nextVersion,
        rows: cleanSaved,
        fechaIso: nextMeta.fechaIso,
      });
      officialFodaValuesRef.current = cleanSaved;
      setOfficialFodaValues(cleanSaved);
      setSavedFodaValues(cleanSaved);
      savedFodaValuesRef.current = cleanSaved;
      setFodaValues(cleanSaved);
      fodaValuesRef.current = cleanSaved;
      setFodaVersion(nextVersion);
      setLastChangeMeta(nextMeta);
      setHasPersistedFodaDoc(Object.keys(cleanSaved).length > 0);
      setDraftRestored(false);
      setConfirmDefinitivoOpen(false);

      if (typeof window !== 'undefined') {
        const draftKey = getDraftStorageScopeKey({
          role: isDocente ? 'docente' : 'director',
          dni: dniStr,
          campanaId: selectedCampana.id,
          year: effectiveYear,
          directorEquipoDni: teamDirectorDni,
        });
        window.localStorage.removeItem(draftKey);
      }

      toast.success(
        isDocente
          ? `¡Versión definitiva v${nextVersion} guardada! Puedes seguir editando si necesitas hacer ajustes.`
          : `¡Versión definitiva v${nextVersion} guardada! El equipo directivo puede seguir editando si necesita hacer ajustes.`
      );
    } catch (error) {
      console.error('Error al publicar versión definitiva:', error);
      toast.error('Ocurrió un error al guardar la versión definitiva de la campaña.');
    } finally {
      savingLockRef.current = false;
      setSaving(false);
    }
  };

  const handleSaveFoda = async () => {
    if (savingLockRef.current || savingDraftLockRef.current || !currentUserData?.dni || !selectedCampana) return;
    const dniStr = String(currentUserData.dni).trim();
    if (!dniStr) return;
    const fullName = formatUserFullName(currentUserData);

    // Flujo Director, Sub-director y Docente: abre modal de confirmación antes de guardar la versión definitiva
    if (isDefinitivePublishRole) {
      const diffs = computeFodaFieldDiffs(
        officialFodaValues,
        fodaValues,
        buildRowLabelsMap()
      );
      if (diffs.length === 0 && hasPersistedFodaDoc) {
        toast.info('No hay cambios nuevos para guardar como nueva versión definitiva.');
        return;
      }
      setConfirmDefinitivoOpen(true);
      return;
    }

    // Flujo Especialista: no sobrescribe la matriz oficial UGEL directamente;
    // compara todo el avance acumulado (equipo + edición actual) contra la versión oficial vigente
    // y envía una propuesta al DREP sin bloquear el borrador compartido.
    if (isEspecialista) {
      const rowLabelsMap = buildRowLabelsMap();
      const changes = computeFodaFieldDiffs(officialFodaValues, fodaValues, rowLabelsMap);
      if (changes.length === 0) {
        toast.info('No hay cambios pendientes respecto a la matriz oficial para enviar a revisión del DREP.');
        return;
      }

      const localChanges = computeFodaFieldDiffs(savedFodaValues, fodaValues, rowLabelsMap);

      savingLockRef.current = true;
      setSaving(true);
      try {
        // Si hay ediciones aún sin guardar en el borrador del equipo, sincronizarlas primero
        if (localChanges.length > 0) {
          try {
            await persistEspecialistaTeamDraftChanges({ localChanges, dniStr, fullName });
          } catch (draftErr) {
            console.warn('No se pudo sincronizar el borrador de equipo antes de enviar:', draftErr);
          }
        }

        const fodaDocId = getFodaDocScopeId({
          role,
          dni: dniStr,
          regionId: currentUserData.region,
          campanaId: selectedCampana.id,
          year: effectiveYear,
        });
        const ugelId = String(currentUserData.region ?? '').trim() || 'sin_ugel';
        const ugelNombre = resolveUgelName(ugelId);
        const nowIso = new Date().toISOString();
        const propuestaId = `${fodaDocId}_${dniStr}_${Date.now()}`;
        const propuestaPayload: FodaPropuesta = {
          id: propuestaId,
          fodaDocId,
          ugelId,
          ugelNombre: ugelNombre.startsWith('UGEL') ? ugelNombre : `UGEL ${ugelNombre}`,
          campanaId: selectedCampana.id,
          campanaNombre: selectedCampana.nombre,
          year: effectiveYear,
          autorDni: dniStr,
          autorNombre: fullName,
          autorRol: 'especialista',
          createdAtIso: nowIso,
          estado: 'pendiente',
          changes,
          summary: summarizeChanges(changes),
        };

        await setDoc(doc(db, PROPUESTAS_COLLECTION, propuestaId), {
          ...propuestaPayload,
          createdAt: new Date(),
        });

        setPropuestasList((prev) =>
          prev.some((item) => item.id === propuestaPayload.id)
            ? prev
            : [propuestaPayload, ...prev]
        );
        // Mantener en pantalla el borrador del equipo para seguir editando sin bloqueos
        toast.success(
          'Cambios enviados a revisión del DREP. El equipo puede seguir editando el borrador sin bloqueos.'
        );
      } catch (error) {
        console.error('Error al enviar propuesta a revisión:', error);
        toast.error('No se pudieron enviar los cambios a revisión.');
      } finally {
        savingLockRef.current = false;
        setSaving(false);
      }
      return;
    }

    // Flujo Director, Docente y Admin/DREP (guardado directo)
    savingLockRef.current = true;
    setSaving(true);
    try {
      const fodaDocId = getFodaDocScopeId({
        role,
        dni: dniStr,
        regionId: currentUserData.region,
        filterUgel,
        campanaId: selectedCampana.id,
        year: effectiveYear,
      });

      const ugelId = isAdminRole ? String(filterUgel || 'all') : '';
      const ugelNombre = isAdminRole
        ? filterUgel === 'all'
          ? 'DREP - Regional'
          : territorioShortLabel
        : currentUserData.institucion || '';

      // Respaldar versión anterior antes de guardar cambios directos de DREP/Admin
      if (
        isAdminRole &&
        hasPersistedFodaDoc &&
        Object.keys(stripEmptyFodaRows(savedFodaValues)).length > 0
      ) {
        const prevVersion = fodaVersion > 0 ? fodaVersion : 1;
        await saveSnapshotToHistorial({
          fodaDocId,
          version: prevVersion,
          rowsSnapshot: savedFodaValues,
          tipo: 'edicion_directa',
          autorDni: lastChangeMeta?.autorDni || dniStr,
          autorNombre: lastChangeMeta?.autorNombre || fullName,
          aprobadoPorDni: dniStr,
          aprobadoPorNombre: fullName,
          ugelId,
          ugelNombre,
          campanaId: selectedCampana.id,
          campanaNombre: selectedCampana.nombre,
          year: effectiveYear,
          summary: `Versión previa a edición directa de ${fullName}`,
        });
      }

      const compactedRowsPayload = buildCompactedRowsForSave(
        fodaValues,
        savedFodaValues
      );
      const nextVersion = isAdminRole ? (fodaVersion || 0) + 1 : 1;
      const nowIso = new Date().toISOString();
      const nextMeta: FodaLastChangeMeta | undefined = isAdminRole
        ? {
            autorDni: dniStr,
            autorNombre: fullName,
            autorRol: 'admin',
            aprobadoPorDni: dniStr,
            aprobadoPorNombre: fullName,
            tipo: 'edicion_directa',
            fechaIso: nowIso,
          }
        : undefined;

      await setDoc(
        doc(db, FODA_COLLECTION, fodaDocId),
        {
          ...(isDocente ? { dniDocente: dniStr } : { dniDirector: dniStr }),
          rol: role,
          institucion: isAdminRole ? ugelNombre : currentUserData.institucion || '',
          ...(isAdminRole ? { ugelId, ugelNombre, version: nextVersion, lastChangeMeta: nextMeta } : {}),
          campanaId: selectedCampana.id,
          campanaNombre: selectedCampana.nombre,
          year: effectiveYear,
          rows: compactedRowsPayload,
          updatedAt: new Date(),
        },
        { merge: true }
      );
      const cleanSaved = stripEmptyFodaRows(fodaValues) as Record<string, FodaEntry>;
      setSavedFodaValues(cleanSaved);
      if (isAdminRole) {
        lastSeenDocSigRef.current = JSON.stringify({
          exists: true,
          version: nextVersion,
          rows: cleanSaved,
          fechaIso: nextMeta?.fechaIso || '',
        });
        setFodaVersion(nextVersion);
        if (nextMeta) setLastChangeMeta(nextMeta);
        setHasPersistedFodaDoc(Object.keys(cleanSaved).length > 0);
      }
      setDraftRestored(false);
      if (typeof window !== 'undefined') {
        const draftKey = getDraftStorageScopeKey({
          role,
          dni: dniStr,
          regionId: currentUserData.region,
          filterUgel,
          campanaId: selectedCampana.id,
          year: effectiveYear,
        });
        window.localStorage.removeItem(draftKey);
      }
      toast.success('¡Matriz guardada! Puedes continuar editando en cualquier momento.');
    } catch (error) {
      console.error('Error al guardar Matriz FODA:', error);
      toast.error('Ocurrió un error al guardar la Matriz FODA');
    } finally {
      savingLockRef.current = false;
      setSaving(false);
    }
  };

  const handleLoadOfficialRowsForDoc = useCallback(
    async (fodaDocId: string) => {
      const snap = await getDoc(doc(db, FODA_COLLECTION, fodaDocId));
      return snap.exists() ? ((snap.data()?.rows || {}) as Record<string, Partial<FodaEntry>>) : {};
    },
    []
  );

  const handleApprovePropuesta = useCallback(
    async (
      prop: FodaPropuesta,
      selectedChangeIndices?: number[]
    ): Promise<boolean> => {
      if (!isAdminRole || !currentUserData?.dni) return false;
      const changesToApply =
        Array.isArray(selectedChangeIndices) && selectedChangeIndices.length > 0
          ? prop.changes.filter((_, idx) => selectedChangeIndices.includes(idx))
          : prop.changes;
      if (changesToApply.length === 0) return false;
      const isPartialApproval = changesToApply.length < prop.changes.length;
      const adminDni = String(currentUserData.dni).trim();
      const adminNombre = formatUserFullName(currentUserData);
      try {
        const docRef = doc(db, FODA_COLLECTION, prop.fodaDocId);
        const snap = await getDoc(docRef);
        const existingData = snap.exists() ? snap.data() : null;
        const currentRows = (existingData?.rows || {}) as Record<string, FodaEntry>;
        const currentVersion = existingData ? Number(existingData.version || 1) : 0;

        if (snap.exists() && Object.keys(stripEmptyFodaRows(currentRows)).length > 0) {
          const prevMeta = existingData?.lastChangeMeta as FodaLastChangeMeta | undefined;
          await saveSnapshotToHistorial({
            fodaDocId: prop.fodaDocId,
            version: currentVersion || 1,
            rowsSnapshot: currentRows,
            tipo: 'aprobacion',
            autorDni: prevMeta?.autorDni || prop.autorDni,
            autorNombre: prevMeta?.autorNombre || prop.autorNombre,
            aprobadoPorDni: adminDni,
            aprobadoPorNombre: adminNombre,
            ugelId: prop.ugelId,
            ugelNombre: prop.ugelNombre,
            campanaId: prop.campanaId,
            campanaNombre: prop.campanaNombre,
            year: prop.year,
            summary: `Respaldo previo a aprobar cambio de ${prop.autorNombre} (${summarizeChanges(changesToApply)})`,
          });
        }

        const nextRows = applyFodaFieldChanges(currentRows, changesToApply) as Record<
          string,
          FodaEntry
        >;
        const compactedRows = buildCompactedRowsForSave(nextRows, currentRows);
        const nextVersion = currentVersion + 1;
        const nowIso = new Date().toISOString();
        const nextMeta: FodaLastChangeMeta = {
          autorDni: prop.autorDni,
          autorNombre: prop.autorNombre,
          autorRol: 'especialista',
          aprobadoPorDni: adminDni,
          aprobadoPorNombre: adminNombre,
          tipo: 'aprobacion',
          fechaIso: nowIso,
          propuestaId: prop.id,
        };

        await setDoc(
          docRef,
          {
            dniDirector: adminDni,
            rol: 'admin',
            ugelId: prop.ugelId,
            ugelNombre: prop.ugelNombre,
            institucion: prop.ugelNombre,
            campanaId: prop.campanaId,
            campanaNombre: prop.campanaNombre,
            year: prop.year,
            rows: compactedRows,
            version: nextVersion,
            lastChangeMeta: nextMeta,
            updatedAt: new Date(),
          },
          { merge: true }
        );

        await setDoc(
          doc(db, PROPUESTAS_COLLECTION, prop.id),
          {
            estado: 'aprobada',
            revisadoPorDni: adminDni,
            revisadoPorNombre: adminNombre,
            revisadoAtIso: nowIso,
          },
          { merge: true }
        );

        setPropuestasList((prev) =>
          prev.map((p) =>
            p.id === prop.id
              ? {
                  ...p,
                  estado: 'aprobada',
                  revisadoPorDni: adminDni,
                  revisadoPorNombre: adminNombre,
                  revisadoAtIso: nowIso,
                }
              : p
          )
        );

        if (activeFodaDocId === prop.fodaDocId) {
          lastSeenDocSigRef.current = JSON.stringify({
            exists: true,
            version: nextVersion,
            rows: stripEmptyFodaRows(nextRows),
            fechaIso: nextMeta.fechaIso || '',
          });
          setSavedFodaValues(nextRows);
          setFodaValues(nextRows);
          setFodaVersion(nextVersion);
          setLastChangeMeta(nextMeta);
          setHasPersistedFodaDoc(Object.keys(nextRows).length > 0);
        }

        toast.success(
          isPartialApproval
            ? `Se publicaron ${changesToApply.length} de ${prop.changes.length} cambios de ${prop.autorNombre} en ${prop.ugelNombre}.`
            : `Cambios de ${prop.autorNombre} aprobados y publicados en ${prop.ugelNombre}.`
        );
        return true;
      } catch (err) {
        console.error('Error al aprobar propuesta:', err);
        toast.error('No se pudo aprobar la propuesta.');
        return false;
      }
    },
    [isAdminRole, currentUserData, activeFodaDocId, saveSnapshotToHistorial]
  );

  const handleRejectPropuesta = useCallback(
    async (prop: FodaPropuesta, motivo?: string): Promise<boolean> => {
      if (!isAdminRole || !currentUserData?.dni) return false;
      const adminDni = String(currentUserData.dni).trim();
      const adminNombre = formatUserFullName(currentUserData);
      const nowIso = new Date().toISOString();
      try {
        await setDoc(
          doc(db, PROPUESTAS_COLLECTION, prop.id),
          {
            estado: 'rechazada',
            motivoRechazo: motivo || null,
            revisadoPorDni: adminDni,
            revisadoPorNombre: adminNombre,
            revisadoAtIso: nowIso,
          },
          { merge: true }
        );
        setPropuestasList((prev) =>
          prev.map((p) =>
            p.id === prop.id
              ? {
                  ...p,
                  estado: 'rechazada',
                  motivoRechazo: motivo || null,
                  revisadoPorDni: adminDni,
                  revisadoPorNombre: adminNombre,
                  revisadoAtIso: nowIso,
                }
              : p
          )
        );
        toast.info('Propuesta descartada.');
        return true;
      } catch (err) {
        console.error('Error al descartar propuesta:', err);
        toast.error('No se pudo descartar la propuesta.');
        return false;
      }
    },
    [isAdminRole, currentUserData]
  );

  const handleWithdrawPropuesta = useCallback(async (prop: FodaPropuesta): Promise<boolean> => {
    try {
      await deleteDoc(doc(db, PROPUESTAS_COLLECTION, prop.id));
      setPropuestasList((prev) => prev.filter((p) => p.id !== prop.id));
      setConfirmCancelBannerOpen(false);
      toast.info(
        'Envío cancelado. Tus cambios siguen guardados en el borrador del equipo para que puedas rectificarlos y volver a enviarlos.'
      );
      return true;
    } catch (err) {
      console.error('Error al cancelar envío:', err);
      toast.error('No se pudo cancelar el envío.');
      return false;
    }
  }, []);

  const handleRestoreVersion = useCallback(
    async (snap: FodaVersionSnapshot): Promise<boolean> => {
      if (!isAdminRole || !activeFodaDocId || !currentUserData?.dni || !selectedCampana) {
        return false;
      }
      const adminDni = String(currentUserData.dni).trim();
      const adminNombre = formatUserFullName(currentUserData);
      const nowIso = new Date().toISOString();
      try {
        if (
          hasPersistedFodaDoc &&
          Object.keys(stripEmptyFodaRows(savedFodaValues)).length > 0
        ) {
          const prevVersion = fodaVersion > 0 ? fodaVersion : 1;
          await saveSnapshotToHistorial({
            fodaDocId: activeFodaDocId,
            version: prevVersion,
            rowsSnapshot: savedFodaValues,
            tipo: 'restauracion',
            autorDni: lastChangeMeta?.autorDni || adminDni,
            autorNombre: lastChangeMeta?.autorNombre || adminNombre,
            aprobadoPorDni: adminDni,
            aprobadoPorNombre: adminNombre,
            ugelId: String(filterUgel || 'all'),
            ugelNombre: activeUgelDisplayName,
            campanaId: selectedCampana.id,
            campanaNombre: selectedCampana.nombre,
            year: effectiveYear,
            summary: `Respaldo previo a restaurar Versión ${snap.version}`,
            restoredFromVersion: snap.version,
          });
        }

        const restoredRows = stripEmptyFodaRows(snap.rows || {}) as Record<string, FodaEntry>;
        const compacted = buildCompactedRowsForSave(restoredRows, savedFodaValues);
        const nextVersion = (fodaVersion || 0) + 1;
        const nextMeta: FodaLastChangeMeta = {
          autorDni: snap.autorDni,
          autorNombre: snap.autorNombre,
          autorRol: 'admin',
          aprobadoPorDni: adminDni,
          aprobadoPorNombre: adminNombre,
          tipo: 'restauracion',
          fechaIso: nowIso,
        };

        await setDoc(
          doc(db, FODA_COLLECTION, activeFodaDocId),
          {
            dniDirector: adminDni,
            rol: 'admin',
            ugelId: String(filterUgel || 'all'),
            ugelNombre: activeUgelDisplayName,
            institucion: activeUgelDisplayName,
            campanaId: selectedCampana.id,
            campanaNombre: selectedCampana.nombre,
            year: effectiveYear,
            rows: compacted,
            version: nextVersion,
            lastChangeMeta: nextMeta,
            updatedAt: new Date(),
          },
          { merge: true }
        );

        lastSeenDocSigRef.current = JSON.stringify({
          exists: true,
          version: nextVersion,
          rows: restoredRows,
          fechaIso: nextMeta.fechaIso || '',
        });
        setSavedFodaValues(restoredRows);
        setFodaValues(restoredRows);
        setFodaVersion(nextVersion);
        setLastChangeMeta(nextMeta);
        setHasPersistedFodaDoc(Object.keys(restoredRows).length > 0);
        setDraftRestored(false);
        toast.success(`Versión ${snap.version} restaurada correctamente.`);
        return true;
      } catch (err) {
        console.error('Error al restaurar versión:', err);
        toast.error('No se pudo restaurar la versión seleccionada.');
        return false;
      }
    },
    [
      isAdminRole,
      activeFodaDocId,
      currentUserData,
      selectedCampana,
      hasPersistedFodaDoc,
      savedFodaValues,
      fodaVersion,
      lastChangeMeta,
      filterUgel,
      activeUgelDisplayName,
      effectiveYear,
      saveSnapshotToHistorial,
    ]
  );

  const handleDeleteUgelFoda = useCallback(async () => {
    if (!isAdminRole || !activeFodaDocId || !currentUserData?.dni || !selectedCampana) {
      return;
    }
    const adminDni = String(currentUserData.dni).trim();
    const adminNombre = formatUserFullName(currentUserData);
    setDeletingUgelDoc(true);
    try {
      if (Object.keys(stripEmptyFodaRows(savedFodaValues)).length > 0) {
        const prevVersion = fodaVersion > 0 ? fodaVersion : 1;
        await saveSnapshotToHistorial({
          fodaDocId: activeFodaDocId,
          version: prevVersion,
          rowsSnapshot: savedFodaValues,
          tipo: 'eliminacion',
          autorDni: lastChangeMeta?.autorDni || adminDni,
          autorNombre: lastChangeMeta?.autorNombre || adminNombre,
          aprobadoPorDni: adminDni,
          aprobadoPorNombre: adminNombre,
          ugelId: String(filterUgel || 'all'),
          ugelNombre: activeUgelDisplayName,
          campanaId: selectedCampana.id,
          campanaNombre: selectedCampana.nombre,
          year: effectiveYear,
          summary: `Respaldo previo a eliminación en ${activeUgelDisplayName}`,
        });
      }

      await deleteDoc(doc(db, FODA_COLLECTION, activeFodaDocId));
      lastSeenDocSigRef.current = JSON.stringify({
        exists: false,
        version: 0,
        rows: {},
        fechaIso: '',
      });
      setFodaValues({});
      setSavedFodaValues({});
      setHasPersistedFodaDoc(false);
      setLastChangeMeta(null);
      setFodaVersion(0);
      setDraftRestored(false);
      if (typeof window !== 'undefined') {
        const draftKey = getDraftStorageScopeKey({
          role,
          dni: adminDni,
          regionId: currentUserData.region,
          filterUgel,
          campanaId: selectedCampana.id,
          year: effectiveYear,
        });
        window.localStorage.removeItem(draftKey);
      }
      setDeleteConfirmOpen(false);
      toast.success(`Datos estratégicos de ${activeUgelDisplayName} eliminados. Se conservó respaldo en el historial.`);
    } catch (err) {
      console.error('Error al eliminar datos de UGEL:', err);
      toast.error('No se pudieron eliminar los datos de la UGEL.');
    } finally {
      setDeletingUgelDoc(false);
    }
  }, [
    isAdminRole,
    activeFodaDocId,
    currentUserData,
    selectedCampana,
    savedFodaValues,
    fodaVersion,
    lastChangeMeta,
    filterUgel,
    activeUgelDisplayName,
    effectiveYear,
    role,
    saveSnapshotToHistorial,
  ]);

  const yearOptions = useMemo(() => [currentYear, currentYear - 1, currentYear - 2], []);

  useEffect(() => {
    if (!isFullscreen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === 'Escape' &&
        !chartModalOpen &&
        !e.defaultPrevented &&
        document.activeElement?.tagName !== 'INPUT'
      ) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen, chartModalOpen]);

  const handleTabChange = useCallback(
    (nextTab: GestionEstrategicaTabKey) => {
      if (nextTab === activeTab) return;
      const prevIdx = visibleTabs.indexOf(activeTab);
      const nextIdx = visibleTabs.indexOf(nextTab);
      setTabDirection(nextIdx >= prevIdx ? 'forward' : 'backward');
      setActiveTab(nextTab);
    },
    [activeTab, visibleTabs]
  );

  const filterItems: FilterItem<string>[] = useMemo(() => {
    const base: FilterItem<string>[] = [
      {
        id: 'campana',
        label: 'Campaña',
        icon: <RiCompass3Line className="w-4 h-4 text-teal-600 shrink-0" />,
        value: selectedCampanaId,
        onChange: (val) => setSelectedCampanaId(String(val)),
        disabled: loadingConfig || campanasHabilitadasParaRol.length === 0,
        placeholder: isAdminRole ? 'Sin campañas configuradas' : 'Sin campañas habilitadas',
        showSearch: campanasHabilitadasParaRol.length > 4,
        options: campanasHabilitadasParaRol.map((camp) => ({
          value: camp.id,
          label: camp.nombre,
        })),
      },
      {
        id: 'year',
        label: 'Año',
        icon: <RiCalendarLine className="w-4 h-4 text-slate-500 shrink-0" />,
        value: String(selectedYear),
        onChange: (val) => setSelectedYear(Number(val)),
        options: yearOptions.map((y) => ({
          value: String(y),
          label: String(y),
        })),
      },
      {
        id: 'area',
        label: 'Área',
        icon: <RiFilter3Line className="w-4 h-4 text-slate-500 shrink-0" />,
        value: filterArea || 'all',
        onChange: (val) => {
          setFilterArea(String(val));
          if (isAdminRole) setFilterDistrito('all');
        },
        showSearch: areaOptions.length > 4,
        options: [
          { value: 'all', label: `Todas las áreas (${areaOptions.length})` },
          ...areaOptions.map((area) => ({
            value: area,
            label: area,
          })),
        ],
      },
    ];

    if (isAdminRole) {
      base.push({
        id: 'ugel',
        label: 'UGEL',
        icon: <RiCompass3Line className="w-4 h-4 text-teal-600 shrink-0" />,
        value: filterUgel,
        onChange: (val) => {
          const nextUgel = String(val);
          setFilterUgel(nextUgel);
          if (!filterArea) {
            setFilterArea('all');
          }
          setFilterDistrito('all');
        },
        placeholder: 'Selecciona UGEL o Regional',
        showSearch: ugelOptions.length > 5,
        options: [
          { value: 'all', label: 'Regional (Todas las UGELs)' },
          ...ugelOptions,
        ],
      });
    }

    if (isTerritorialRole) {
      base.push(
        {
          id: 'caracteristica',
          label: 'Característica',
          icon: <RiFilter3Line className="w-4 h-4 text-indigo-500 shrink-0" />,
          value: filterCaracteristica,
          onChange: (val) => setFilterCaracteristica(String(val)),
          options: [
            { value: 'all', label: 'Todas las características' },
            ...caracteristicaOptions.map((car) => ({
              value: car,
              label: car,
            })),
          ],
        },
        {
          id: 'distrito',
          label: 'Distrito',
          icon: <RiFilter3Line className="w-4 h-4 text-emerald-600 shrink-0" />,
          value: filterDistrito,
          onChange: (val) => setFilterDistrito(String(val)),
          showSearch: distritoOptions.length > 5,
          options: [
            { value: 'all', label: `Todos los distritos (${distritoOptions.length})` },
            ...distritoOptions.map((dist) => ({
              value: dist,
              label: dist,
            })),
          ],
        }
      );
    }

    return base;
  }, [
    selectedCampanaId,
    loadingConfig,
    campanasHabilitadasParaRol,
    selectedYear,
    yearOptions,
    filterArea,
    areaOptions,
    isAdminRole,
    filterUgel,
    ugelOptions,
    isTerritorialRole,
    filterCaracteristica,
    caracteristicaOptions,
    filterDistrito,
    distritoOptions,
  ]);

  const handleResetFilters = useCallback(() => {
    setFilterArea('all');
    setFilterUgel(isAdminRole ? '' : 'all');
    setFilterCaracteristica('all');
    setFilterDistrito('all');
    setSelectedYear(currentYear);
    if (campanasHabilitadasParaRol.length > 0) {
      setSelectedCampanaId(campanasHabilitadasParaRol[0].id);
    }
  }, [campanasHabilitadasParaRol, isAdminRole]);

  const visEvalCierre =
    activeTab === 'general' ? showEvaluacionCierre : activeTab === 'evaluacion-cierre';
  const visFoda = activeTab === 'general' ? showFoda : activeTab === 'foda';
  const visArbolProblemas =
    activeTab === 'general' ? showArbolProblemas : activeTab === 'arbol-problemas';
  const visArbolObjetivos =
    activeTab === 'general' ? showArbolObjetivos : activeTab === 'arbol-objetivos';
  const visMatrizCame =
    isTerritorialRole &&
    (activeTab === 'general' ? showMatrizCame : activeTab === 'matriz-came');
  const visProyeccion = activeTab === 'general' ? showProyeccion : activeTab === 'proyeccion';
  const isUnifiedDiagnosticoTabOnly =
    (isUnifiedFodaDiagnostico &&
      (activeTab === 'foda' ||
        activeTab === 'arbol-problemas' ||
        activeTab === 'arbol-objetivos')) ||
    (isUnifiedMatrizCame && activeTab === 'matriz-came');

  // Disparar carga lazy en General cuando el cliente hace scroll hasta las columnas de Proyección
  useEffect(() => {
    if (
      isDocente ||
      activeTab !== 'general' ||
      !visProyeccion ||
      !hasPendingProyeccionStages ||
      loadingRows ||
      typeof IntersectionObserver === 'undefined'
    ) {
      return;
    }
    const target = proySentinelRef.current;
    if (!target) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect();
          loadPendingProyeccionStages();
        }
      },
      { threshold: 0.05 }
    );
    observer.observe(target);
    return () => observer.disconnect();
  }, [
    isDocente,
    activeTab,
    visProyeccion,
    hasPendingProyeccionStages,
    loadingRows,
    loadPendingProyeccionStages,
  ]);

  const tableMinWidthClass =
    visFoda && visProyeccion
      ? 'min-w-[1380px]'
      : visArbolProblemas || visArbolObjetivos || visMatrizCame
        ? 'min-w-[960px]'
        : visFoda || visProyeccion
          ? 'min-w-[980px]'
          : 'min-w-[720px]';

  const panelAnimClass =
    tabDirection === 'forward'
      ? tabAnimStyles.tabPanelForward
      : tabDirection === 'backward'
        ? tabAnimStyles.tabPanelBackward
        : tabAnimStyles.tabPanelInitial;

  const activeTabMeta = TAB_DESCRIPTIONS[activeTab];
  const resolvedCameInsumosSource = useMemo<CameFodaSummaryInput>(() => {
    if (!isFodaPorArea) {
      return unifiedDiagnosticoEntry;
    }
    const uniqueAreas: Array<{ areaKey: string; areaNombre: string }> = [];
    const seenAreaKeys = new Set<string>();
    filteredRows.forEach((r) => {
      if (!seenAreaKeys.has(r.areaKey)) {
        seenAreaKeys.add(r.areaKey);
        uniqueAreas.push({ areaKey: r.areaKey, areaNombre: r.areaNombre });
      }
    });
    const combineField = (
      field: 'fortalezas' | 'debilidades' | 'amenazas' | 'oportunidades'
    ): string => {
      const filled = uniqueAreas
        .map((a) => ({
          areaNombre: a.areaNombre,
          text: (resolveAreaFodaEntry(a.areaKey)[field] || '').trim(),
        }))
        .filter((item) => item.text !== '');
      if (filled.length === 0) return '';
      if (uniqueAreas.length <= 1) return filled[0].text;
      return filled.map((item) => `[${item.areaNombre}] ${item.text}`).join('\n');
    };
    return {
      fortalezas: combineField('fortalezas'),
      debilidades: combineField('debilidades'),
      amenazas: combineField('amenazas'),
      oportunidades: combineField('oportunidades'),
      arbolProblemas: unifiedDiagnosticoEntry.arbolProblemas,
      arbolObjetivos: unifiedDiagnosticoEntry.arbolObjetivos,
    };
  }, [filteredRows, isFodaPorArea, resolveAreaFodaEntry, unifiedDiagnosticoEntry]);
  const stickyCameHeight =
    tableScrollHeight > 0
      ? Math.max(
          352,
          Math.floor(tableScrollHeight - theadHeight - (theadHeight > 0 ? 6 : 2))
        )
      : 0;

  // Medir altura real del thead síncronamente tras montar/actualizar para que Row 1 nunca quede oculta debajo del thead
  const useIsomorphicLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect;

  useIsomorphicLayoutEffect(() => {
    const el = theadRef.current;
    const scrollEl = tableScrollRef.current;
    const stickyEl = stickyGradoThRef.current;
    if (!el && !scrollEl && !stickyEl) return;

    const updateHeight = () => {
      if (el) {
        const rectHeight = el.getBoundingClientRect?.().height ?? 0;
        const h = Math.ceil(rectHeight > 0 ? rectHeight : el.offsetHeight);
        if (h > 0) {
          setTheadHeight((prev) => (prev !== h ? h : prev));
        }
      }
      if (scrollEl) {
        const clientH = scrollEl.clientHeight;
        const rectH = scrollEl.getBoundingClientRect?.().height ?? 0;
        const sh = Math.floor(clientH > 0 ? clientH : rectH);
        if (sh > 0) {
          setTableScrollHeight((prev) => (prev !== sh ? sh : prev));
        }
      }
      if (stickyEl && scrollEl) {
        const stickyRect = stickyEl.getBoundingClientRect?.();
        const scrollRect = scrollEl.getBoundingClientRect?.();
        if (stickyRect && scrollRect && stickyRect.width > 0) {
          const rightOffset = Math.ceil(stickyRect.right - scrollRect.left);
          if (rightOffset > 0) {
            setStickyLeftWidth((prev) => (prev !== rightOffset ? rightOffset : prev));
          }
        }
      }
    };

    updateHeight();
    if (typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => {
      updateHeight();
    });
    if (el) ro.observe(el);
    if (scrollEl) ro.observe(scrollEl);
    if (stickyEl) ro.observe(stickyEl);
    return () => ro.disconnect();
  }, [
    loadingConfig,
    loadingRows,
    activeTab,
    hitoColumns.length,
    rowsWithSpans.length,
    visEvalCierre,
    visProyeccion,
    visFoda,
    visArbolProblemas,
    visArbolObjetivos,
    visMatrizCame,
    isFullscreen,
  ]);

  // Asegurar que al cargar la matriz o cambiar de pestaña/filtro la tabla inicie arriba y a la izquierda
  useEffect(() => {
    if (loadingConfig || loadingRows || pendingFocusTarget) return;
    if (tableScrollRef.current) {
      tableScrollRef.current.scrollTop = 0;
      tableScrollRef.current.scrollLeft = 0;
    }
  }, [
    loadingConfig,
    loadingRows,
    activeTab,
    selectedCampana?.id,
    filterUgel,
    filterArea,
    pendingFocusTarget,
  ]);

  return (
    <>
      <Head>
        <title>Gestión Estratégica (Matriz FODA) | EVA</title>
      </Head>

      <div
        className="p-4 sm:p-6 max-w-[1600px] mx-auto min-h-screen space-y-6"
        style={palette.cssVars}
      >
        {/* Cabecera */}
        <header
          className={`relative z-[450] rounded-2xl bg-gradient-to-r ${palette.heroGradient} text-white p-4 sm:p-6 shadow-md border ${palette.heroBorder} flex flex-col gap-4`}
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl"
          >
            <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute right-24 -bottom-16 w-48 h-48 rounded-full bg-cyan-300/15 blur-2xl" />
            <div className="animate-hero-shape-ambient absolute -right-10 sm:-right-8 lg:-right-6 top-1/2 w-56 h-56 sm:w-80 sm:h-80 lg:w-[400px] lg:h-[400px] opacity-20 sm:opacity-25 select-none">
              <Image
                src={heroShapeSvg}
                alt=""
                fill
                sizes="(max-width: 640px) 224px, (max-width: 1024px) 320px, 400px"
                className="object-contain drop-shadow-[0_12px_28px_rgba(0,0,0,0.18)]"
              />
            </div>
          </div>
          <div className="relative z-10 flex items-start gap-3.5 min-w-0">
            <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-white/15 backdrop-blur-sm text-white border border-white/25 flex items-center justify-center shrink-0 shadow-xs">
              <RiCompass3Line className="text-xl sm:text-2xl" />
            </div>
            <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap" data-tour="tour-ge-hero-title">
                  <h1 className="text-lg sm:text-2xl font-extrabold text-white tracking-tight leading-snug">
                    {heroTitle}
                  </h1>
                  {canEditHeroTitle && (
                    <button
                      type="button"
                      onClick={() => setHeroTitlesModalOpen(true)}
                      title="Editar título por rol"
                      aria-label="Editar título por rol"
                      className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                    >
                      <MdEdit className="text-base" />
                    </button>
                  )}
                </div>
                <p className="text-white/90 text-xs sm:text-sm mt-1 leading-relaxed max-w-4xl">
                  {isAdminRole
                    ? `${filterUgel === 'all' ? 'DREP - Consolidado Regional' : `DREP - ${activeUgelDisplayName}`} · `
                    : isEspecialista
                      ? `${activeUgelDisplayName} · `
                      : currentUserData?.institucion
                        ? `${currentUserData.institucion} · `
                        : ''}
                  {isDocente
                    ? 'Resultados de tus estudiantes evaluados y análisis estratégico por área, grado y sección.'
                    : isAdminRole
                      ? 'Consolidado regional y por UGEL por grado, cruce CAME y metas estratégicas de aprendizaje.'
                      : isEspecialista
                        ? 'Consolidado territorial UGEL compartido, cruce CAME y metas estratégicas sujetas a aprobación DREP.'
                        : 'Resultados de la última evaluación de etapa y análisis estratégico por área, grado y sección.'}
                </p>
            </div>
          </div>

          <div className="relative z-10 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 min-w-0">
              {hasUnsavedChanges && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-400/20 text-amber-100 border border-amber-300/40">
                  <span className="w-2 h-2 rounded-full bg-amber-300 animate-pulse shrink-0" />
                  <span>
                    {draftRestored
                      ? 'Borrador recuperado (sin guardar)'
                      : 'Borrador local (sin guardar)'}
                  </span>
                  <button
                    type="button"
                    onClick={handleDiscardDraft}
                    className="ml-1 underline decoration-amber-200/70 hover:text-white transition-colors"
                    title="Descartar cambios no guardados y volver a la última versión en la nube"
                  >
                    Descartar
                  </button>
                </div>
              )}
              {isTwoStepSaveRole && !hasUnsavedChanges && hasSavedTeamDraftChanges && (
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold bg-sky-400/20 text-sky-100 border border-sky-300/40">
                  <RiTeamLine className="text-sm text-sky-200 shrink-0" />
                  <span>
                    {isDocente ? 'Guardado en borrador' : 'Guardado en equipo'} ({pendingDrepChangesCount}{' '}
                    {pendingDrepChangesCount === 1 ? 'cambio listo' : 'cambios listos'} para enviar)
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5 ml-auto">
            {canEditHeroTitle && (
              <BannerPaletteControl
                triggerVariant="hero-pill"
                paletteId={effectivePaletteId}
                roleOptions={paletteRoleOptions}
                defaultRoleKey={role}
                rolePalettes={paletteIds}
                onRolePaletteChange={async (targetRoleKey, nextPalette) => {
                  await savePaletteForRole(
                    targetRoleKey as GestionEstrategicaHeroRole,
                    nextPalette
                  );
                }}
                enableCustomColor={true}
                customColor={effectiveCustomColor}
                roleCustomColors={customColors}
                onRoleCustomColorChange={async (targetRoleKey, hexColor) => {
                  await saveCustomColorForRole(
                    targetRoleKey as GestionEstrategicaHeroRole,
                    hexColor
                  );
                }}
                onLivePreviewColorChange={setLivePreviewColor}
                isSavingPalette={isSavingTabLabel}
              />
            )}
            <div ref={exportMenuRef} className="relative z-30">
              <button
                type="button"
                data-tour="tour-ge-export-btn"
                onClick={() => setExportMenuOpen((prev) => !prev)}
                disabled={filteredRows.length === 0 || !!exportingFormat || !!loadingProgressiveAreas}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-2 disabled:opacity-50 backdrop-blur-sm"
                title={
                  loadingProgressiveAreas
                    ? 'Esperando a que terminen de cargar todas las áreas para exportar'
                    : 'Exportar matrices a Excel, PDF o Word'
                }
              >
                <MdDownload className="text-base" />
                <span>
                  {exportingFormat
                    ? `Exportando ${exportingFormat.toUpperCase()}...`
                    : 'Exportar'}
                </span>
              </button>
              {exportMenuOpen && (
                <div
                  role="menu"
                  aria-label="Opciones de exportación"
                  className="absolute left-0 sm:left-auto sm:right-0 mt-2 w-64 max-w-[calc(100vw-2rem)] rounded-2xl bg-white text-slate-800 shadow-xl border border-slate-200 p-2 z-[600]"
                >
                  <div className="px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 border-b border-slate-100 mb-1">
                    Exportar matrices
                  </div>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleExport('excel')}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-emerald-50 text-slate-800 transition-colors flex items-center gap-2.5"
                  >
                    <MdTableView className="text-lg text-emerald-600 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Excel (.xlsx)</div>
                      <div className="text-[11px] text-slate-500">
                        1 hoja por pestaña con colores
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleExport('pdf')}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-rose-50 text-slate-800 transition-colors flex items-center gap-2.5"
                  >
                    <MdPictureAsPdf className="text-lg text-rose-600 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">PDF Horizontal (.pdf)</div>
                      <div className="text-[11px] text-slate-500">
                        1 matriz por hoja apaisada
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => handleExport('word')}
                    className="w-full text-left px-2.5 py-2 rounded-xl hover:bg-blue-50 text-slate-800 transition-colors flex items-center gap-2.5"
                  >
                    <MdDescription className="text-lg text-blue-600 shrink-0" />
                    <div>
                      <div className="text-xs font-bold">Word Horizontal (.docx)</div>
                      <div className="text-[11px] text-slate-500">
                        1 matriz por hoja apaisada
                      </div>
                    </div>
                  </button>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={() => loadMatrizData(true)}
              disabled={loadingRows || isAdminSelectionIncomplete}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-2 disabled:opacity-50 backdrop-blur-sm"
            >
              <RiRefreshLine className={loadingRows ? 'animate-spin' : ''} />
              <span>Actualizar</span>
            </button>
            {isAdminRole && (
              <>
                <button
                  type="button"
                  data-tour="tour-ge-revisiones-btn"
                  onClick={() => {
                    if (propuestasList.length === 0) refreshPropuestasFallback();
                    setRevisionModalOpen(true);
                  }}
                  className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-2 backdrop-blur-sm"
                  title="Revisar cambios propuestos por especialistas"
                >
                  <MdCompareArrows className="text-base" />
                  <span>Revisiones DREP</span>
                  {pendingPropuestasCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold leading-none">
                      {pendingPropuestasCount}
                    </span>
                  )}
                </button>
                {activeFodaDocId && (
                  <button
                    type="button"
                    data-tour="tour-ge-historial-btn"
                    onClick={() => {
                      handleLoadHistorial();
                      setHistorialModalOpen(true);
                    }}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-2 backdrop-blur-sm"
                    title="Ver versiones anteriores y restaurar"
                  >
                    <RiHistoryLine className="text-base" />
                    <span>Historial</span>
                  </button>
                )}
                {activeFodaDocId && hasPersistedFodaDoc && (
                  <button
                    type="button"
                    onClick={() => setDeleteConfirmOpen(true)}
                    className="min-h-[38px] px-3 py-1.5 rounded-xl border border-rose-300/40 bg-rose-500/25 hover:bg-rose-500/40 text-white font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-1.5 backdrop-blur-sm"
                    title={`Eliminar datos estratégicos guardados de ${activeUgelDisplayName}`}
                  >
                    <MdDeleteOutline className="text-base" />
                    <span>Eliminar UGEL</span>
                  </button>
                )}
              </>
            )}
            {isEspecialista && (
              <button
                type="button"
                data-tour="tour-ge-envios-btn"
                onClick={() => {
                  if (propuestasList.length === 0) refreshPropuestasFallback();
                  setMisPropuestasModalOpen(true);
                }}
                disabled={!activeFodaDocId}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-2 disabled:opacity-50 backdrop-blur-sm"
                title="Ver envíos pendientes y decisiones del DREP para tu UGEL"
              >
                <RiFileList3Line className="text-base" />
                <span>Envíos</span>
                {pendingPropuestasCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-amber-400 text-slate-900 text-xs font-extrabold leading-none">
                    {pendingPropuestasCount}
                  </span>
                )}
              </button>
            )}
            <button
              type="button"
              data-tour="tour-ge-guia-btn"
              onClick={() => {
                if (onOpenTour) {
                  onOpenTour();
                } else {
                  setIsTourOpen(true);
                }
              }}
              className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-1.5 backdrop-blur-sm cursor-pointer"
              title="Ver guía interactiva de este módulo"
            >
              <MdHelpOutline className="text-base" />
              <span>Guía</span>
            </button>
            </div>
          </div>
        </header>

        {/* Barra de Filtros Custom Segmentada: Campaña habilitada, Año y Área */}
        <div data-tour="tour-ge-filtros">
          <SegmentedFilterBar
            title="Filtrar por"
            filters={filterItems}
            onReset={handleResetFilters}
            resetLabel="Restablecer Filtros"
          />
        </div>

        {/* Navegación de Pestañas (Diseño EVA) + Contenido en Folder Card */}
        <div>
          <div data-tour="tour-ge-tabs-nav">
            <GestionEstrategicaTabsNav
              activeTab={activeTab}
              onChangeTab={handleTabChange}
              visibleTabs={visibleTabs}
              tabLabels={tabLabels}
              onSaveTabLabel={canCustomize ? saveTabLabel : undefined}
              isSavingTabLabel={isSavingTabLabel}
              totalRows={rowsWithSpans.length}
              effectiveYear={effectiveYear}
              totalHitos={hitoColumns.length}
            />
          </div>

          <div className="bg-white border-x-2 border-b-2 border-[var(--eva-600,#2563eb)] rounded-b-3xl shadow-xs -mt-[2px] overflow-hidden">
            {loadingConfig || loadingRows ? (
              <div className="p-8 sm:p-10 space-y-4 animate-pulse">
                <div className="h-6 w-64 bg-slate-200 rounded" />
                <div className="h-48 w-full bg-slate-100 rounded-2xl" />
              </div>
            ) : campanasHabilitadasParaRol.length === 0 ? (
              <div className="p-10 text-center max-w-xl mx-auto">
                <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
                  <RiInformationLine className="text-2xl" />
                </div>
                <h2 className="text-lg font-bold text-slate-800">
                  {isAdminRole ? 'No hay campañas configuradas' : 'No hay campañas habilitadas'}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {isAdminRole
                    ? 'Aún no existen campañas registradas en Matriz de Resultados.'
                    : 'El Administrador aún no ha habilitado campañas visibles para Gestión Estratégica. Solicita que las active en Configuración del Sistema.'}
                </p>
              </div>
            ) : isAdminSelectionIncomplete ? (
              <div className="p-10 text-center max-w-xl mx-auto">
                <div className="w-12 h-12 rounded-full bg-[var(--eva-50)] text-[var(--eva-600)] flex items-center justify-center mx-auto mb-3">
                  <RiCompass3Line className="text-2xl" />
                </div>
                <h2 className="text-lg font-bold text-slate-800">
                  Selecciona una UGEL o Regional para comenzar
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  En <strong>{selectedCampana?.nombre}</strong>, elige una <strong>UGEL específica</strong> o <strong>Regional (Todas las UGELs)</strong> para cargar la matriz (puedes ver todas las áreas juntas o filtrar un área).
                </p>
              </div>
            ) : activeTab === 'busqueda' && (isEspecialista || isDirectorRole) ? (
              <section
                key="busqueda"
                role="tabpanel"
                id="ge-panel-busqueda"
                aria-labelledby="ge-tab-busqueda"
                tabIndex={0}
                className={panelAnimClass}
              >
                <BusquedaMatricesEnviadasPanel
                  mode={isEspecialista ? 'especialista' : 'director'}
                  campanaId={selectedCampana?.id || ''}
                  campanaNombre={selectedCampana?.nombre || 'Campaña'}
                  year={effectiveYear}
                  regionId={currentUserData?.region}
                  directorEquipoDni={directorEquipoDni || String(currentUserData?.dni || '').trim()}
                  categorias={contextCategorias || []}
                />
              </section>
            ) : rowsWithSpans.length === 0 ? (
              <div className="p-10 text-center max-w-xl mx-auto">
                <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                  <RiCompass3Line className="text-2xl" />
                </div>
                <h2 className="text-lg font-bold text-slate-800">
                  Sin resultados para esta campaña y año
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  No se encontraron evaluaciones rendidas por estudiantes de tu institución en la última etapa de la campaña <strong>{selectedCampana?.nombre}</strong> ({selectedYear}).
                </p>
              </div>
            ) : (
              <section
                key={activeTab}
                role="tabpanel"
                id={`ge-panel-${activeTab}`}
                aria-labelledby={`ge-tab-${activeTab}`}
                tabIndex={0}
                className={
                  isFullscreen
                    ? 'fixed inset-0 z-[50000] bg-white flex flex-col overflow-hidden'
                    : panelAnimClass
                }
              >
                {/* Barra de estado de gobernanza UGEL / DREP / Equipo Directivo IE / Docente */}
                {(isTerritorialRole || isDirectorRole || isDocente) && (
                  <div className="px-5 py-2.5 bg-teal-50/70 border-b border-teal-200/70 flex flex-wrap items-center justify-between gap-2 text-xs text-teal-900 shrink-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1.5 font-bold text-teal-800">
                        <RiShieldCheckLine className="text-sm text-teal-600" />
                        <span>
                          Ámbito:{' '}
                          {isDirectorRole
                            ? currentUserData?.institucion || 'Institución Educativa'
                            : isDocente
                              ? currentUserData?.institucion
                                ? `${currentUserData.institucion} · Aula`
                                : 'Docente · Aula'
                              : activeUgelDisplayName}
                        </span>
                      </span>
                      {fodaVersion > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-white border border-teal-200 font-bold text-teal-800">
                          {isDefinitivePublishRole
                            ? `Versión definitiva v${fodaVersion}`
                            : `Versión oficial v${fodaVersion}`}
                        </span>
                      ) : (
                        <span className="text-slate-600">
                          {isDefinitivePublishRole
                            ? 'Sin versión definitiva enviada aún'
                            : 'Sin cambios publicados aún para esta UGEL'}
                        </span>
                      )}
                      {lastChangeMeta && (
                        <span className="text-slate-700">
                          <strong>
                            {isDefinitivePublishRole ? 'Último envío:' : 'Última publicación:'}
                          </strong>{' '}
                          {lastChangeMeta.autorNombre} (DNI {lastChangeMeta.autorDni})
                          {lastChangeMeta.aprobadoPorNombre &&
                          lastChangeMeta.aprobadoPorDni !== lastChangeMeta.autorDni
                            ? ' · Aprobado por Administrador'
                            : ''}{' '}
                          · {formatAuditDateTime(lastChangeMeta.fechaIso)}
                        </span>
                      )}
                      {isTwoStepSaveRole && teamDraftVersion > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-sky-50 border border-sky-200 font-bold text-sky-800">
                          <RiTeamLine className="text-sm shrink-0" />
                          <span>
                            {isDocente
                              ? `Borrador v${teamDraftVersion}`
                              : `Borrador de equipo v${teamDraftVersion}`}
                          </span>
                        </span>
                      )}
                      {isTeamCollaborativeRole && teamDraftMeta && (
                        <span className="text-slate-700">
                          <strong>Última edición del equipo:</strong> {teamDraftMeta.autorNombre} (DNI{' '}
                          {teamDraftMeta.autorDni}) · {formatAuditDateTime(teamDraftMeta.fechaIso)}
                        </span>
                      )}
                      {isTwoStepSaveRole && pendingDrepChangesCount > 0 && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 font-bold text-amber-800">
                          {pendingDrepChangesCount}{' '}
                          {isEspecialista
                            ? pendingDrepChangesCount === 1
                              ? 'cambio pendiente de enviar a DREP'
                              : 'cambios pendientes de enviar a DREP'
                            : pendingDrepChangesCount === 1
                              ? 'cambio listo para versión definitiva'
                              : 'cambios listos para versión definitiva'}
                        </span>
                      )}
                      {isEspecialista && myPendingPropuestas.length > 0 && (
                        confirmCancelBannerOpen && myPendingPropuestas.length === 1 ? (
                          <div
                            role="group"
                            aria-label="Confirmar cancelación de tu envío pendiente"
                            className="inline-flex flex-wrap items-center gap-1.5 px-2.5 py-1 rounded-full bg-rose-50 border border-rose-200 text-xs"
                          >
                            <span className="font-semibold text-rose-800">
                              ¿Cancelar tu envío pendiente para rectificar?
                            </span>
                            <button
                              type="button"
                              disabled={cancelingBannerProp}
                              onClick={async () => {
                                setCancelingBannerProp(true);
                                try {
                                  await handleWithdrawPropuesta(myPendingPropuestas[0]);
                                } finally {
                                  setCancelingBannerProp(false);
                                }
                              }}
                              className="px-2.5 py-0.5 rounded-full bg-rose-600 hover:bg-rose-700 text-white font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50"
                            >
                              {cancelingBannerProp ? 'Cancelando...' : 'Sí, cancelar'}
                            </button>
                            <button
                              type="button"
                              disabled={cancelingBannerProp}
                              onClick={() => setConfirmCancelBannerOpen(false)}
                              className="px-2.5 py-0.5 rounded-full bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:opacity-50"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              if (myPendingPropuestas.length === 1) {
                                setConfirmCancelBannerOpen(true);
                              } else {
                                setMisPropuestasModalOpen(true);
                              }
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 hover:bg-rose-100 text-rose-700 font-bold text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer"
                            title="Cancelar un envío pendiente de revisión para rectificar tus matrices"
                          >
                            <MdDeleteOutline className="text-sm shrink-0" />
                            <span>
                              {myPendingPropuestas.length === 1
                                ? 'Cancelar envío pendiente'
                                : `Cancelar envíos (${myPendingPropuestas.length})`}
                            </span>
                          </button>
                        )
                      )}
                    </div>
                    {isEspecialista && (
                      <span className="text-xs font-medium text-teal-800/90">
                        Borrador compartido con tu UGEL: guarda avances en equipo y envíalos a revisión del DREP cuando decidas (sin bloqueos).
                      </span>
                    )}
                    {isDirectorRole && (
                      <span
                        className={`text-xs font-medium ${
                          isSubdirectorSinDirector ? 'text-amber-800 font-semibold' : 'text-teal-800/90'
                        }`}
                      >
                        {isSubdirectorSinDirector
                          ? 'Tu perfil de Sub-director aún no tiene DNI de Director titular vinculado. Tus avances se guardan de forma individual.'
                          : 'Trabajo colaborativo entre Director y Sub-director: guarda avances y pulsa Enviar para publicar la versión definitiva.'}
                      </span>
                    )}
                    {isDocente && (
                      <span className="text-xs font-medium text-teal-800/90">
                        Guarda tus avances en borrador en la nube y pulsa Enviar cuando decidas registrar la versión definitiva.
                      </span>
                    )}
                  </div>
                )}

                <div className="px-5 py-3.5 bg-slate-50/80 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600 shrink-0">
                  <div className="flex flex-wrap items-center gap-2">
                    {activeTab !== 'general' && (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold border border-blue-200">
                        {tabLabels[activeTab] || activeTabMeta.title}
                      </span>
                    )}
                    <span>
                      Mostrando{' '}
                      <strong>
                        {isUnifiedDiagnosticoTabOnly && rowsWithSpans.length > 0
                          ? 1
                          : rowsWithSpans.length}
                      </strong>{' '}
                      {(isUnifiedDiagnosticoTabOnly && rowsWithSpans.length > 0
                        ? 1
                        : rowsWithSpans.length) === 1
                        ? 'fila'
                        : 'filas'}{' '}
                      · <strong>{hitoColumns.length}</strong>{' '}
                      {hitoColumns.length === 1 ? 'hito' : 'hitos'} en{' '}
                      <strong>{selectedCampana?.nombre}</strong>
                    </span>
                    {isUnifiedFodaDiagnostico && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 font-bold border border-indigo-200">
                        Diagnóstico unificado (toda la campaña)
                      </span>
                    )}
                    {loadingProyeccionStages && (
                      <span
                        role="status"
                        aria-live="polite"
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-teal-50 text-teal-700 font-semibold border border-teal-200"
                      >
                        <span className="w-3 h-3 border-2 border-teal-600/30 border-t-teal-600 rounded-full animate-spin" />
                        <span>Cargando hitos históricos...</span>
                      </span>
                    )}
                    {loadingProgressiveAreas && (
                      <span
                        role="status"
                        aria-live="polite"
                        className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-50 text-sky-700 font-semibold border border-sky-200"
                      >
                        <span className="w-3 h-3 border-2 border-sky-600/30 border-t-sky-600 rounded-full animate-spin" />
                        <span>
                          Cargando áreas ({loadingProgressiveAreas.completed}/{loadingProgressiveAreas.total}):{' '}
                          {loadingProgressiveAreas.pendingAreas.join(', ')}...
                        </span>
                      </span>
                    )}
                    {activeTab !== 'general' && (
                      <span className="text-slate-400 hidden sm:inline">
                        · {activeTabMeta.description}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 ml-auto">
                    {/* Selector múltiple tipo check para secciones de la tabla (solo en General) */}
                    {activeTab === 'general' && (
                      <div
                        role="group"
                        aria-label="Secciones visibles de la matriz"
                        className="inline-flex flex-wrap items-center p-1 bg-slate-200/70 rounded-xl gap-1.5"
                      >
                        {[
                          {
                            id: 'chk-eval-cierre',
                            label: tabLabels['evaluacion-cierre'],
                            checked: showEvaluacionCierre,
                            onChange: (next: boolean) => {
                              if (
                                !next &&
                                !showFoda &&
                                !showArbolProblemas &&
                                !showArbolObjetivos &&
                                !showProyeccion
                              )
                                return;
                              setShowEvaluacionCierre(next);
                            },
                          },
                          {
                            id: 'chk-foda',
                            label: tabLabels.foda,
                            checked: showFoda,
                            onChange: (next: boolean) => {
                              if (
                                !next &&
                                !showEvaluacionCierre &&
                                !showArbolProblemas &&
                                !showArbolObjetivos &&
                                !showProyeccion
                              )
                                return;
                              setShowFoda(next);
                            },
                          },
                          {
                            id: 'chk-arbol-problemas',
                            label: tabLabels['arbol-problemas'],
                            checked: showArbolProblemas,
                            onChange: (next: boolean) => {
                              if (
                                !next &&
                                !showEvaluacionCierre &&
                                !showFoda &&
                                !showArbolObjetivos &&
                                !showProyeccion
                              )
                                return;
                              setShowArbolProblemas(next);
                            },
                          },
                          {
                            id: 'chk-arbol-objetivos',
                            label: tabLabels['arbol-objetivos'],
                            checked: showArbolObjetivos,
                            onChange: (next: boolean) => {
                              if (
                                !next &&
                                !showEvaluacionCierre &&
                                !showFoda &&
                                !showArbolProblemas &&
                                (!isTerritorialRole || !showMatrizCame) &&
                                !showProyeccion
                              )
                                return;
                              setShowArbolObjetivos(next);
                            },
                          },
                          ...(isTerritorialRole
                            ? [
                                {
                                  id: 'chk-matriz-came',
                                  label: tabLabels['matriz-came'],
                                  checked: showMatrizCame,
                                  onChange: (next: boolean) => {
                                    if (
                                      !next &&
                                      !showEvaluacionCierre &&
                                      !showFoda &&
                                      !showArbolProblemas &&
                                      !showArbolObjetivos &&
                                      !showProyeccion
                                    )
                                      return;
                                    setShowMatrizCame(next);
                                  },
                                },
                              ]
                            : []),
                          {
                            id: 'chk-proyeccion',
                            label: tabLabels.proyeccion,
                            checked: showProyeccion,
                            onChange: (next: boolean) => {
                              if (
                                !next &&
                                !showEvaluacionCierre &&
                                !showFoda &&
                                !showArbolProblemas &&
                                !showArbolObjetivos &&
                                (!isTerritorialRole || !showMatrizCame)
                              )
                                return;
                              setShowProyeccion(next);
                            },
                          },
                        ].map((opt) => (
                          <label
                            key={opt.id}
                            htmlFor={opt.id}
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer select-none transition-all ${
                              opt.checked
                                ? 'bg-white text-teal-700 shadow-xs'
                                : 'text-slate-600 hover:text-slate-900'
                            }`}
                          >
                            <input
                              id={opt.id}
                              type="checkbox"
                              checked={opt.checked}
                              onChange={(e) => opt.onChange(e.target.checked)}
                              className="w-3.5 h-3.5 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer"
                            />
                            <span>{opt.label}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setIsFullscreen((prev) => !prev)}
                      aria-pressed={isFullscreen}
                      title={isFullscreen ? 'Salir de vista completa (Esc)' : 'Ver solo la matriz en vista completa'}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer shrink-0 ${
                        isFullscreen
                          ? 'border-blue-300 bg-blue-50 text-blue-700 hover:bg-blue-100'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100 hover:border-slate-300 shadow-2xs'
                      }`}
                    >
                      {isFullscreen ? (
                        <>
                          <MdFullscreenExit className="text-base" />
                          <span>Salir vista completa</span>
                        </>
                      ) : (
                        <>
                          <MdFullscreen className="text-base" />
                          <span>Vista completa</span>
                        </>
                      )}
                    </button>

                    {isTwoStepSaveRole && (
                      <button
                        type="button"
                        data-tour="tour-ge-save-draft-btn"
                        onClick={handleSaveTeamDraft}
                        disabled={savingDraft || saving || rows.length === 0 || !!loadingProgressiveAreas}
                        aria-label={
                          isDocente
                            ? 'Guardar cambios en borrador'
                            : 'Guardar cambios en el borrador del equipo'
                        }
                        className={`relative group inline-flex items-center justify-center gap-1.5 rounded-xl px-3 min-h-[34px] text-xs font-bold transition-colors duration-150 shadow-xs cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${
                          hasUnsavedChanges
                            ? 'bg-sky-600 hover:bg-sky-700 text-white ring-2 ring-sky-200'
                            : 'bg-white border border-slate-300 hover:bg-slate-100 text-slate-700'
                        }`}
                      >
                        {savingDraft ? (
                          <span className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin shrink-0" />
                        ) : (
                          <RiSave2Line className="text-base shrink-0" />
                        )}
                        <span className="whitespace-nowrap">
                          {savingDraft ? 'Guardando...' : 'Guardar'}
                        </span>
                        <span
                          role="tooltip"
                          className="pointer-events-none absolute right-0 top-full mt-2 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-lg opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150 z-40"
                        >
                          {loadingProgressiveAreas
                            ? 'Esperando a que terminen de cargar todas las áreas para guardar...'
                            : savingDraft
                              ? isDocente
                                ? 'Guardando borrador...'
                                : 'Guardando avances del equipo...'
                              : isEspecialista
                                ? 'Guardar cambios en el borrador compartido de tu UGEL'
                                : isDocente
                                  ? 'Guardar avances en tu borrador personal en la nube'
                                  : 'Guardar avances en el borrador compartido de tu IE'}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      data-tour="tour-ge-save-btn"
                      onClick={handleSaveFoda}
                      disabled={
                        saving ||
                        savingDraft ||
                        rows.length === 0 ||
                        !!loadingProgressiveAreas
                      }
                      aria-label={
                        isEspecialista
                          ? 'Enviar cambios a revisión (DREP)'
                          : isDefinitivePublishRole
                            ? 'Enviar versión definitiva de la campaña'
                            : 'Guardar Matriz FODA'
                      }
                      className={`relative group inline-flex items-center justify-center rounded-xl ${
                        isTwoStepSaveRole ? 'px-3 gap-1.5' : 'w-9'
                      } min-h-[34px] text-xs font-bold transition-colors duration-150 shadow-xs cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${
                        isTwoStepSaveRole
                          ? pendingDrepChangesCount > 0
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-200'
                            : 'bg-teal-600 hover:bg-teal-700 text-white'
                          : hasUnsavedChanges
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-200'
                            : 'bg-teal-600 hover:bg-teal-700 text-white'
                      }`}
                    >
                      {saving ? (
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                      ) : isTwoStepSaveRole ? (
                        <RiSendPlaneLine className="text-base shrink-0" />
                      ) : (
                        <RiSave2Line className="text-base shrink-0" />
                      )}
                      {isTwoStepSaveRole && (
                        <span className="whitespace-nowrap">
                          {saving
                            ? 'Enviando...'
                            : pendingDrepChangesCount > 0
                              ? `Enviar (${pendingDrepChangesCount})`
                              : isEspecialista
                                ? 'Enviar a revisión'
                                : 'Enviar'}
                        </span>
                      )}
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute right-0 top-full mt-2 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-lg opacity-0 -translate-y-1 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0 transition-all duration-150 z-40"
                      >
                        {loadingProgressiveAreas
                          ? 'Esperando a que terminen de cargar todas las áreas para guardar...'
                          : saving
                            ? isTwoStepSaveRole
                              ? 'Enviando...'
                              : 'Guardando...'
                            : isEspecialista
                              ? pendingDrepChangesCount > 0
                                ? `Enviar ${pendingDrepChangesCount} cambio(s) a revisión (DREP)`
                                : 'Enviar cambios a revisión (DREP)'
                              : isDefinitivePublishRole
                                ? pendingDrepChangesCount > 0
                                  ? `Guardar ${pendingDrepChangesCount} cambio(s) como versión definitiva`
                                  : 'Guardar como versión definitiva de la campaña'
                                : 'Guardar Matriz FODA'}
                      </span>
                    </button>
                  </div>
                </div>

                <div
                  ref={tableScrollRef}
                  style={{
                    scrollPaddingTop: theadHeight > 0 ? `${theadHeight + 2}px` : undefined,
                    scrollPaddingLeft: `${
                      (stickyLeftWidth > 0 ? stickyLeftWidth : visProyeccion ? 562 : 362) + 2
                    }px`,
                  }}
                  className={
                    isFullscreen
                      ? `flex-1 overflow-auto ${theadHeight > 0 ? 'snap-both snap-proximity' : 'snap-x snap-proximity'}`
                      : `max-h-[75vh] overflow-auto ${theadHeight > 0 ? 'snap-both snap-proximity' : 'snap-x snap-proximity'}`
                  }
                >
                  <table className={`w-full h-px border-collapse text-left ${tableMinWidthClass}`}>
                    <thead
                      ref={theadRef}
                      className="sticky top-0 z-30 bg-white shadow-[0_2px_6px_-2px_rgba(15,23,42,0.12)]"
                    >
                      {(() => {
                        const useDocenteProy = isDocente && visProyeccion;
                        const useDirectorProy = !isDocente && visProyeccion;
                        const topRowSpan = visProyeccion ? 3 : visEvalCierre ? 2 : 1;
                        const evalSubRowSpan = visProyeccion ? 2 : 1;

                        return (
                          <>
                            <tr className="bg-slate-100 border-b border-slate-200 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                              {visProyeccion && (
                                <th
                                  rowSpan={topRowSpan}
                                  className={`sticky left-0 z-50 py-3 px-4 border-r border-slate-200 w-[200px] min-w-[200px] max-w-[200px] ${palette.objetivoTh} shadow-[inset_-1px_0_0_0_#e2e8f0]`}
                                >
                                  Objetivo
                                </th>
                              )}
                              <th
                                rowSpan={topRowSpan}
                                className={`sticky ${
                                  visProyeccion ? 'left-[200px]' : 'left-0'
                                } z-50 py-3 px-4 border-r border-slate-200 w-[250px] min-w-[250px] max-w-[250px] ${palette.indicadoresTh} shadow-[inset_-1px_0_0_0_#e2e8f0]`}
                              >
                                Indicadores
                              </th>
                              <th
                                ref={stickyGradoThRef}
                                rowSpan={topRowSpan}
                                className={`sticky ${
                                  visProyeccion ? 'left-[450px]' : 'left-[250px]'
                                } z-50 py-3 px-3 border-r border-slate-200 text-center w-[112px] min-w-[112px] max-w-[112px] ${palette.gradoTh} shadow-[inset_-1px_0_0_0_#e2e8f0,2px_0_6px_-2px_rgba(15,23,42,0.12)]`}
                              >
                                Grado
                              </th>
                              {visEvalCierre && (
                                <th
                                  colSpan={3}
                                  style={HORIZ_SNAP_STYLE}
                                  className={`py-2 px-3 border-r border-b border-slate-200 text-center ${palette.evalHeaderTh}`}
                                >
                                  Evaluación de cierre {effectiveYear}
                                </th>
                              )}
                              {visFoda && (
                                <>
                                  <th
                                    rowSpan={topRowSpan}
                                    style={HORIZ_SNAP_STYLE}
                                    className={`py-3 px-3 border-r border-slate-200 ${palette.fodaFortalezasTh}`}
                                  >
                                    Fortalezas
                                  </th>
                                  <th
                                    rowSpan={topRowSpan}
                                    style={HORIZ_SNAP_STYLE}
                                    className={`py-3 px-3 border-r border-slate-200 ${palette.fodaDebilidadesTh}`}
                                  >
                                    Debilidades
                                  </th>
                                  <th
                                    rowSpan={topRowSpan}
                                    style={HORIZ_SNAP_STYLE}
                                    className={`py-3 px-3 border-r border-slate-200 ${palette.fodaAmenazasTh}`}
                                  >
                                    Amenazas
                                  </th>
                                  <th
                                    rowSpan={topRowSpan}
                                    style={HORIZ_SNAP_STYLE}
                                    className={`py-3 px-3 border-r border-slate-200 ${palette.fodaOportunidadesTh}`}
                                  >
                                    Oportunidades
                                  </th>
                                </>
                              )}
                              {visArbolProblemas && (
                                <th
                                  rowSpan={topRowSpan}
                                  style={HORIZ_SNAP_STYLE}
                                  className={`py-3 px-3 border-r border-slate-200 text-center ${palette.arbolProblemasTh} min-w-[660px]`}
                                >
                                  Árbol de Problemas
                                </th>
                              )}
                              {visArbolObjetivos && (
                                <th
                                  rowSpan={topRowSpan}
                                  style={HORIZ_SNAP_STYLE}
                                  className={`py-3 px-3 border-r border-slate-200 text-center ${palette.arbolObjetivosTh} min-w-[660px]`}
                                >
                                  Árbol de Objetivos
                                </th>
                              )}
                              {visMatrizCame && (
                                <th
                                  rowSpan={topRowSpan}
                                  style={HORIZ_SNAP_STYLE}
                                  className={`p-0 border-r border-slate-200 text-center align-bottom ${palette.matrizCameTh} min-w-[680px]`}
                                >
                                  <div className="flex flex-col h-full min-w-[680px]">
                                    <div className="flex-1 flex items-center justify-center py-2.5 px-3">
                                      Matriz CAME Puente (Cruce FODA y Árboles)
                                    </div>
                                    <div
                                      data-testid="came-subheader-row"
                                      className="grid grid-cols-[6.5rem_14.5rem_1fr_1fr] divide-x divide-slate-300/70 border-t border-slate-300/70 bg-white/45 text-xs font-extrabold uppercase tracking-wider"
                                    >
                                      <span className="px-2 py-2 flex items-center justify-center text-center leading-tight">
                                        Eje CAME
                                      </span>
                                      <span className="px-2 py-2 flex items-center justify-center text-center leading-tight">
                                        Insumos que articula
                                      </span>
                                      <span className="px-2 py-2 flex items-center justify-center text-center leading-tight">
                                        Estrategias institucionales
                                      </span>
                                      <span className="px-2 py-2 flex items-center justify-center text-center leading-tight">
                                        Acción estratégica
                                      </span>
                                    </div>
                                  </div>
                                </th>
                              )}
                              {visProyeccion &&
                                (useDocenteProy ? (
                                  <>
                                    <th
                                      rowSpan={topRowSpan}
                                      style={HORIZ_SNAP_STYLE}
                                      className={`py-2.5 px-2 border-r border-slate-200 text-center w-[7.5rem] min-w-[7.5rem] ${palette.proyHeaderTh}`}
                                    >
                                      Sección
                                    </th>
                                    <th
                                      rowSpan={topRowSpan}
                                      style={HORIZ_SNAP_STYLE}
                                      className={`py-2.5 px-3 border-r border-slate-200 text-center w-36 ${palette.proyHeaderTh} leading-snug`}
                                    >
                                      Proyección por grado y sección
                                    </th>
                                    <th
                                      rowSpan={topRowSpan}
                                      style={HORIZ_SNAP_STYLE}
                                      className={`py-3 px-3 border-r border-slate-200 text-center w-32 ${palette.proyTendenciaTh}`}
                                    >
                                      Tendencia / Gráfico
                                    </th>
                                    <th
                                      ref={proySentinelRef}
                                      colSpan={Math.max(1, hitoColumns.length) * 2}
                                      className={`py-2 px-3 border-b border-slate-200 text-center ${palette.proyMetasHeaderTh}`}
                                    >
                                      Metas de nivel satisfactorio {effectiveYear}-{effectiveYear + 1}
                                    </th>
                                  </>
                                ) : (
                                  <>
                                    {!isTerritorialRole && (
                                      <th
                                        rowSpan={topRowSpan}
                                        style={HORIZ_SNAP_STYLE}
                                        className={`py-2.5 px-2 border-r border-slate-200 text-center w-[7.5rem] min-w-[7.5rem] ${palette.proyHeaderTh}`}
                                      >
                                        Sección
                                      </th>
                                    )}
                                    <th
                                      rowSpan={topRowSpan}
                                      style={HORIZ_SNAP_STYLE}
                                      className={`py-2.5 px-3 border-r border-slate-200 text-center w-44 ${palette.proyHeaderTh} leading-snug`}
                                    >
                                      {isTerritorialRole
                                        ? `Proyección por grado / ${isAdminRole && filterUgel === 'all' ? 'Regional' : 'UGEL'}`
                                        : 'Proyección por sección / institución'}
                                    </th>
                                    <th
                                      rowSpan={topRowSpan}
                                      style={HORIZ_SNAP_STYLE}
                                      className={`py-3 px-3 border-r border-slate-200 text-center w-28 ${palette.proyTendenciaTh}`}
                                    >
                                      Tendencia / Gráfico
                                    </th>
                                    <th
                                      ref={proySentinelRef}
                                      colSpan={Math.max(1, hitoColumns.length) * 2}
                                      className={`py-2 px-3 border-r border-b border-slate-200 text-center ${palette.proyMetasHeaderTh}`}
                                    >
                                      Metas de nivel satisfactorio {effectiveYear}-{effectiveYear + 1}
                                    </th>
                                    <th
                                      rowSpan={topRowSpan}
                                      style={HORIZ_SNAP_STYLE}
                                      className={`py-3 px-3 border-r border-slate-200 text-center min-w-[200px] ${palette.proyHeaderTh}`}
                                    >
                                      Acción estratégica
                                    </th>
                                    <th
                                      rowSpan={topRowSpan}
                                      style={HORIZ_SNAP_STYLE}
                                      className={`py-3 px-3 border-r border-slate-200 text-center min-w-[200px] ${palette.proyHeaderTh}`}
                                    >
                                      Actividades operativas
                                    </th>
                                    <th
                                      rowSpan={topRowSpan}
                                      style={HORIZ_SNAP_STYLE}
                                      className={`py-3 px-3 text-center min-w-[190px] ${palette.proyHeaderTh}`}
                                    >
                                      Cronograma / Responsable
                                    </th>
                                  </>
                                ))}
                            </tr>
                            {(visEvalCierre || visProyeccion) && (
                              <tr className="bg-slate-100 border-b border-slate-200 text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                                {visEvalCierre && (
                                  <>
                                    <th
                                      rowSpan={evalSubRowSpan}
                                      className={`py-2 px-3 border-r border-slate-200 text-center min-w-[125px] ${palette.evalSubTh}`}
                                    >
                                      Nivel
                                    </th>
                                    <th
                                      rowSpan={evalSubRowSpan}
                                      className={`py-2 px-2.5 border-r border-slate-200 text-center w-28 leading-tight ${palette.evalSubTh}`}
                                    >
                                      Cantidad de estudiantes
                                    </th>
                                    <th
                                      rowSpan={evalSubRowSpan}
                                      className={`py-2 px-2.5 border-r border-slate-200 text-center w-16 ${palette.evalSubTh}`}
                                    >
                                      %
                                    </th>
                                  </>
                                )}
                            {(useDocenteProy || useDirectorProy) &&
                              (hitoColumns.length > 0 ? (
                                hitoColumns.map((hito, hitoIdx) => {
                                  const { acronym, fullTitle } = resolveHitoDisplayMeta(
                                    hito,
                                    hitoColumns,
                                    hitoIdx
                                  );
                                  const stageTheme = getHitoStageColorTheme(hitoIdx);
                                  return (
                                    <th
                                      key={`th-doc-hito-${hito.index}`}
                                      colSpan={2}
                                      data-stage-color-idx={hitoIdx}
                                      style={HORIZ_SNAP_STYLE}
                                      className={`py-1.5 px-2 border-r border-b border-slate-200 text-center ${stageTheme.headerClass}`}
                                    >
                                      <div className="leading-tight whitespace-nowrap" title={fullTitle}>
                                        {acronym}
                                      </div>
                                      {hito.mesLabel && (
                                        <div className={`text-[10px] font-semibold ${stageTheme.mesTextClass}`}>
                                          {hito.mesLabel}
                                        </div>
                                      )}
                                    </th>
                                  );
                                })
                              ) : (
                                <th
                                  colSpan={2}
                                  style={HORIZ_SNAP_STYLE}
                                  className={`py-1.5 px-2 border-r border-b border-slate-200 text-center ${getHitoStageColorTheme(0).headerClass}`}
                                >
                                  Hito
                                </th>
                              ))}
                          </tr>
                        )}
                        {(useDocenteProy || useDirectorProy) && (
                          <tr className="border-b border-slate-200 text-[11px] font-extrabold">
                            {(hitoColumns.length > 0
                              ? hitoColumns
                              : [{ index: 0, nombre: 'Hito' }]
                            ).map((hito, hitoIdx) => {
                              const stageTheme = getHitoStageColorTheme(hitoIdx);
                              return (
                                <React.Fragment key={`th-doc-sub-${hito.index}`}>
                                  <th className={`py-1.5 px-2 border-r border-slate-200 text-center w-14 ${stageTheme.subHeaderClass}`}>
                                    N°
                                  </th>
                                  <th className={`py-1.5 px-2 border-r border-slate-200 text-center w-16 ${stageTheme.subHeaderClass}`}>
                                    %
                                  </th>
                                </React.Fragment>
                              );
                            })}
                          </tr>
                        )}
                      </>
                    );
                  })()}
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {(() => {
                    const renderTeamAuthorChip = (
                      rowKeys: string[],
                      pathPrefix?: string,
                      exactField?: string
                    ) => {
                      if (!isTeamCollaborativeRole) return null;
                      let authorMeta: FodaTeamFieldAuthor | null = null;
                      if (exactField && rowKeys.length === 1) {
                        const exactKey = buildTeamFieldKey(rowKeys[0], [exactField]);
                        authorMeta = teamDraftAuthors[exactKey] || null;
                      } else {
                        authorMeta = getLatestTeamAuthorForScope(
                          teamDraftAuthors,
                          rowKeys,
                          pathPrefix
                        );
                      }
                      if (!authorMeta) return null;
                      return (
                        <div
                          title={`Última edición en equipo por ${authorMeta.autorNombre} (DNI ${authorMeta.autorDni}) · ${formatAuditDateTime(authorMeta.fechaIso)}`}
                          className="inline-flex items-center gap-1 max-w-full px-2 py-0.5 m-1.5 rounded-full bg-sky-50 border border-sky-200/90 text-xs font-medium text-sky-800 truncate self-start"
                        >
                          <RiUser3Line className="text-xs shrink-0 text-sky-600" />
                          <span className="truncate">
                            {formatShortAuthorName(authorMeta.autorNombre)}
                          </span>
                        </div>
                      );
                    };

                    const renderFodaTdGroup = (
                      targetKey: string,
                      targetEntry: FodaEntry,
                      mergeSpan?: number
                    ) => {
                      const isMergedSpan = Boolean(mergeSpan && mergeSpan > 1);
                      const fodaCols: Array<{
                        field: 'fortalezas' | 'debilidades' | 'amenazas' | 'oportunidades';
                        placeholder: string;
                        tdClass: string;
                      }> = [
                        {
                          field: 'fortalezas',
                          placeholder: 'Fortalezas internas...',
                          tdClass: palette.fodaFortalezasTd,
                        },
                        {
                          field: 'debilidades',
                          placeholder: 'Debilidades internas...',
                          tdClass: palette.fodaDebilidadesTd,
                        },
                        {
                          field: 'amenazas',
                          placeholder: 'Amenazas externas...',
                          tdClass: palette.fodaAmenazasTd,
                        },
                        {
                          field: 'oportunidades',
                          placeholder: 'Oportunidades externas...',
                          tdClass: palette.fodaOportunidadesTd,
                        },
                      ];

                      return (
                        <>
                          {fodaCols.map((col) => {
                            const val = targetEntry[col.field];
                            const cellKey = `${targetKey}::${col.field}`;
                            const isCellInspected = inspectedCell?.cellKey === cellKey;
                            const textareaEl = (
                              <textarea
                                rows={isMergedSpan ? 6 : 4}
                                data-foda-cell={cellKey}
                                value={val}
                                onChange={(e) =>
                                  handleFodaChange(targetKey, col.field, e.target.value)
                                }
                                placeholder={col.placeholder}
                                className={`w-full ${
                                  isMergedSpan ? 'min-h-[200px]' : 'h-full min-h-[120px]'
                                } min-w-[160px] block p-2.5 border-0 ${
                                  col.tdClass
                                } text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:bg-white resize-y ${
                                  isCellInspected
                                    ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                                    : ''
                                }`}
                              />
                            );

                            return (
                              <td
                                key={col.field}
                                rowSpan={mergeSpan}
                                className={`relative p-0 ${
                                  isMergedSpan ? col.tdClass : 'h-px'
                                } border-r border-slate-200 align-top`}
                              >
                                {isMergedSpan ? (
                                  <div
                                    className="sticky z-10 flex flex-col"
                                    style={{
                                      top: theadHeight > 0 ? `${theadHeight + 4}px` : '0px',
                                    }}
                                  >
                                    {textareaEl}
                                    {renderTeamAuthorChip([targetKey], undefined, col.field)}
                                  </div>
                                ) : (
                                  <div className="flex flex-col h-full">
                                    {textareaEl}
                                    {renderTeamAuthorChip([targetKey], undefined, col.field)}
                                  </div>
                                )}
                                {isCellInspected && !(val ?? '').trim() && (
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 p-2.5 bg-emerald-50/90 border-2 border-dashed border-emerald-500 text-xs text-emerald-950 overflow-y-auto"
                                  >
                                    <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold uppercase mr-1.5">
                                      Propuesto
                                    </span>
                                    <span className="whitespace-pre-wrap">
                                      {inspectedCell.afterText || '(Vacío)'}
                                    </span>
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </>
                      );
                    };

                    const renderArbolTds = (
                      targetKey: string,
                      targetEntry: FodaEntry,
                      idPrefix: string,
                      mergeSpan?: number
                    ) => {
                      const isMergedSpan = Boolean(mergeSpan && mergeSpan > 1);
                      const wrapMerged = (node: React.ReactNode) =>
                        isMergedSpan ? (
                          <div
                            className="sticky z-10"
                            style={{
                              top: theadHeight > 0 ? `${theadHeight + 4}px` : '0px',
                            }}
                          >
                            {node}
                          </div>
                        ) : (
                          node
                        );

                      return (
                        <>
                          {visArbolProblemas && (
                            <td
                              rowSpan={mergeSpan}
                              className="p-0 border-r border-slate-200 align-top bg-white"
                            >
                              {wrapMerged(
                                <div className="flex flex-col">
                                  {renderTeamAuthorChip([targetKey], 'arbolProblemas')}
                                  <ArbolProblemasCell
                                    value={targetEntry.arbolProblemas}
                                    rowKey={targetKey}
                                    onChangeByRow={handleArbolProblemasChange}
                                    onReplaceByRow={handleArbolProblemasReplace}
                                    idPrefix={idPrefix}
                                    inspectedCell={inspectedCell}
                                    colors={palette.treeProblemas}
                                  />
                                </div>
                              )}
                            </td>
                          )}
                          {visArbolObjetivos && (
                            <td
                              rowSpan={mergeSpan}
                              className="p-0 border-r border-slate-200 align-top bg-white"
                            >
                              {wrapMerged(
                                <div className="flex flex-col">
                                  {renderTeamAuthorChip([targetKey], 'arbolObjetivos')}
                                  <ArbolObjetivosCell
                                    value={targetEntry.arbolObjetivos}
                                    rowKey={targetKey}
                                    onChangeByRow={handleArbolObjetivosChange}
                                    onReplaceByRow={handleArbolObjetivosReplace}
                                    idPrefix={idPrefix}
                                    inspectedCell={inspectedCell}
                                    colors={palette.treeObjetivos}
                                  />
                                </div>
                              )}
                            </td>
                          )}
                        </>
                      );
                    };

                    const renderMatrizCameTd = (
                      cameEl: React.ReactNode,
                      spanCount?: number
                    ) => {
                      const isMergedSpan = Boolean(spanCount && spanCount > 1);
                      return (
                        <td
                          rowSpan={isMergedSpan ? spanCount : undefined}
                          className={`p-0 ${
                            isMergedSpan ? '' : 'h-full'
                          } border-r border-slate-200 align-top bg-white`}
                        >
                          {isMergedSpan ? (
                            <div
                              data-testid="came-sticky-wrapper"
                              className="sticky z-10 flex flex-col w-full"
                              style={{
                                top: theadHeight > 0 ? `${theadHeight + 4}px` : '0px',
                                minHeight:
                                  stickyCameHeight > 0 ? `${stickyCameHeight}px` : undefined,
                              }}
                            >
                              {cameEl}
                            </div>
                          ) : (
                            cameEl
                          )}
                        </td>
                      );
                    };

                    if (isUnifiedDiagnosticoTabOnly && rowsWithSpans.length > 0) {
                      const groupedAreas = new Map<
                        string,
                        {
                          areaKey: string;
                          areaNombre: string;
                          indicador: string;
                          grados: string[];
                          gradosSecciones: string[];
                        }
                      >();
                      rowsWithSpans.forEach((r) => {
                        const ind = getIndicadorForRow(r.gradoCatKey, r.areaKey);
                        const gsLabel = r.seccion
                          ? `${r.gradoLabel} ${r.seccion}`
                          : r.gradoLabel;
                        const existing = groupedAreas.get(r.areaNombre);
                        if (!existing) {
                          groupedAreas.set(r.areaNombre, {
                            areaKey: r.areaKey,
                            areaNombre: r.areaNombre,
                            indicador: ind,
                            grados: r.gradoLabel ? [r.gradoLabel] : [],
                            gradosSecciones: gsLabel ? [gsLabel] : [],
                          });
                        } else {
                          if (!existing.indicador && ind) existing.indicador = ind;
                          if (r.gradoLabel && !existing.grados.includes(r.gradoLabel)) {
                            existing.grados.push(r.gradoLabel);
                          }
                          if (gsLabel && !existing.gradosSecciones.includes(gsLabel)) {
                            existing.gradosSecciones.push(gsLabel);
                          }
                        }
                      });
                      const unifiedAreaItems = Array.from(groupedAreas.values()).map((item) => ({
                        ...item,
                        gradoRangeLabel:
                          item.grados.length > 1
                            ? `${item.grados[0]} - ${item.grados[item.grados.length - 1]}`
                            : isDocente && item.gradosSecciones.length > 1
                              ? item.gradosSecciones.join(', ')
                              : item.gradosSecciones[0] || item.grados[0] || 'Todos',
                      }));
                      const unifiedAreaSpan =
                        unifiedAreaItems.length > 1 ? unifiedAreaItems.length : undefined;

                      return unifiedAreaItems.map((areaItem, areaIdx) => (
                        <tr
                          key={`unified-area-row-${areaItem.areaKey}-${areaItem.areaNombre}`}
                          data-testid={
                            areaIdx === 0 ? 'unified-diagnostico-single-row' : undefined
                          }
                          style={VERT_SNAP_STYLE}
                          className="align-top hover:bg-slate-50/50"
                        >
                          <td
                            className={`sticky left-0 z-20 py-3 px-3.5 border-r border-slate-200 text-xs text-slate-700 align-middle text-center w-[250px] min-w-[250px] max-w-[250px] shadow-[inset_-1px_0_0_0_#e2e8f0] ${palette.indicadoresTd}`}
                          >
                            <div className="mb-1.5 font-extrabold uppercase tracking-wide text-slate-900">
                              {areaItem.areaNombre}
                            </div>
                            {areaItem.indicador ? (
                              <p className="whitespace-pre-line leading-relaxed font-medium text-slate-700">
                                {areaItem.indicador}
                              </p>
                            ) : (
                              <span className="text-slate-400 italic">
                                Sin indicador configurado
                              </span>
                            )}
                          </td>
                          <td
                            className={`sticky left-[250px] z-20 py-3 px-2.5 border-r border-slate-200 text-center font-extrabold text-slate-800 ${palette.gradoTd} align-middle w-[112px] min-w-[112px] max-w-[112px] shadow-[inset_-1px_0_0_0_#e2e8f0,2px_0_6px_-2px_rgba(15,23,42,0.12)]`}
                          >
                            <div className="text-sm">{areaItem.gradoRangeLabel}</div>
                          </td>
                          {visFoda &&
                            (isFodaPorArea
                              ? renderFodaTdGroup(
                                  buildAreaFodaRowKey(areaItem.areaKey),
                                  resolveAreaFodaEntry(areaItem.areaKey)
                                )
                              : areaIdx === 0 &&
                                renderFodaTdGroup(
                                  GLOBAL_FODA_ROW_KEY,
                                  unifiedDiagnosticoEntry,
                                  unifiedAreaSpan
                                ))}
                          {areaIdx === 0 && (
                            <>
                              {renderArbolTds(
                                GLOBAL_FODA_ROW_KEY,
                                unifiedDiagnosticoEntry,
                                'Campaña completa',
                                unifiedAreaSpan
                              )}
                              {visMatrizCame &&
                                renderMatrizCameTd(
                                  <div className="w-full flex-1 h-full flex flex-col">
                                    {renderTeamAuthorChip([GLOBAL_FODA_ROW_KEY], 'matrizCame')}
                                    <MatrizCameCell
                                      value={resolveGlobalMatrizCameValue()}
                                      insumosSource={resolvedCameInsumosSource}
                                      rowKey={GLOBAL_FODA_ROW_KEY}
                                      onChangeByRow={handleMatrizCameChange}
                                      idPrefix="Campaña completa"
                                      focusRingClass={palette.objetivoFocusRing}
                                      inspectedCell={inspectedCell}
                                    />
                                  </div>,
                                  unifiedAreaSpan
                                )}
                            </>
                          )}
                        </tr>
                      ));
                    }

                    return rowsWithSpans.map((row, rowIndex) => {
                      const entry = fodaValues[row.rowKey] || EMPTY_FODA;
                      const levels =
                        row.nivelBreakdown && row.nivelBreakdown.length > 0
                          ? row.nivelBreakdown
                          : [
                              {
                                nivel: row.nivel,
                                color: row.nivelColor,
                                count: row.totalEstudiantes,
                                percentage: row.totalEstudiantes > 0 ? 100 : 0,
                              },
                            ];
                      const useDocenteProy = isDocente && visProyeccion;
                      const indicador = getIndicadorForRow(row.gradoCatKey, row.areaKey);
                      const hitosToRender =
                        hitoColumns.length > 0 ? hitoColumns : [{ index: 0, nombre: 'Hito' }];
                      const proyMetasColSpan = hitosToRender.length * 2;
                      const proyMetasGridCols = `repeat(${hitosToRender.length}, 3.5rem 4rem)`;
                      const renderTendenciaTd = () => (
                        <td
                          className={`py-2.5 px-2.5 border-r border-slate-200 text-center align-middle ${palette.proyTendenciaTd}`}
                        >
                          <div className="flex flex-col items-center gap-1.5">
                            {row.tendenciaDelta !== null ? (
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold border ${
                                  row.tendenciaDelta > 0
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : row.tendenciaDelta < 0
                                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                                      : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                {row.tendenciaDelta > 0
                                  ? `+${row.tendenciaDelta} ↗`
                                  : row.tendenciaDelta < 0
                                    ? `${row.tendenciaDelta} ↘`
                                    : '0 →'}
                              </span>
                            ) : loadingProyeccionStages ? (
                              <span
                                aria-hidden="true"
                                className="inline-block h-5 w-14 rounded-full bg-slate-200/90 animate-pulse"
                              />
                            ) : (
                              <span className="text-[11px] text-slate-400">1 hito</span>
                            )}
                            <button
                              type="button"
                              onClick={async () => {
                                if (!isDocente && hasPendingProyeccionStages) {
                                  await loadPendingProyeccionStages();
                                }
                                setChartRowKey(row.rowKey);
                                setChartModalOpen(true);
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg ${palette.proyChartBtn} text-[11px] font-semibold transition-colors shadow-xs`}
                            >
                              <RiLineChartLine className="text-xs" />
                              <span>Gráfico</span>
                            </button>
                          </div>
                        </td>
                      );
                      const shouldRenderFodaCells = isFodaPorArea
                        ? row.showArea
                        : !isUnifiedFodaDiagnostico || rowIndex === 0;
                      const fodaSpanCount = isFodaPorArea
                        ? row.areaSpan > 1
                          ? row.areaSpan
                          : undefined
                        : isUnifiedFodaDiagnostico
                          ? rowsWithSpans.length
                          : undefined;
                      const fodaTargetKey = isFodaPorArea
                        ? buildAreaFodaRowKey(row.areaKey)
                        : isUnifiedFodaDiagnostico
                          ? GLOBAL_FODA_ROW_KEY
                          : row.rowKey;
                      const fodaTargetEntry = isFodaPorArea
                        ? resolveAreaFodaEntry(row.areaKey)
                        : isUnifiedFodaDiagnostico
                          ? unifiedDiagnosticoEntry
                          : entry;

                      const shouldRenderUnifiedSpanCells =
                        !isUnifiedFodaDiagnostico || rowIndex === 0;
                      const unifiedSpanCount = isUnifiedFodaDiagnostico
                        ? rowsWithSpans.length
                        : undefined;
                      const diagTargetKey = isUnifiedFodaDiagnostico
                        ? GLOBAL_FODA_ROW_KEY
                        : row.rowKey;
                      const diagTargetEntry = isUnifiedFodaDiagnostico
                        ? unifiedDiagnosticoEntry
                        : entry;
                      const diagIdPrefix = isUnifiedFodaDiagnostico
                        ? 'Campaña completa'
                        : `${row.areaNombre} ${row.gradoLabel} ${row.seccion}`;
                      const cameInsumosSource = isUnifiedFodaDiagnostico
                        ? resolvedCameInsumosSource
                        : entry;

                      const showIncomingFirstGradeSubrow =
                        visProyeccion &&
                        row.gradoOrder === 1 &&
                        row.nivelKey !== 'nivel_0' &&
                        (!useDocenteProy || row.showGrado);
                      const incomingNextYear = effectiveYear + 1;
                      const incomingKey = buildIngresoPrimerGradoRowKey(
                        row.areaKey,
                        row.nivelKey,
                        incomingNextYear
                      );
                      const renderIncomingMetasSubrow = (rowHeightClass: string) => {
                        const incomingEntry = fodaValues[incomingKey] || EMPTY_FODA;
                        return (
                          <div
                            data-testid={`incoming-grade-metas-${row.areaKey}-${row.nivelKey}`}
                            className={`${rowHeightClass} shrink-0 grid divide-x divide-slate-200`}
                            style={{ gridTemplateColumns: proyMetasGridCols }}
                          >
                            {hitosToRender.map((hito, hitoIdx) => {
                              const meta =
                                incomingEntry.metasProximoAnio?.[hito.index] || {
                                  cantidad: '',
                                  porcentaje: '',
                                };
                              const stageTheme = getHitoStageColorTheme(hitoIdx);
                              const cellQtyKey = `${incomingKey}::metasProximoAnio.${hito.index}.cantidad`;
                              const cellPctKey = `${incomingKey}::metasProximoAnio.${hito.index}.porcentaje`;
                              const ingresoSubs = isDirectorRole
                                ? docenteIngresoByKey[incomingKey] || []
                                : [];
                              const autoIngresoSumN = ingresoSubs.reduce((acc, sub) => {
                                const v = Number(sub.metas[hito.index]?.cantidad);
                                return Number.isFinite(v) && v > 0 ? acc + v : acc;
                              }, 0);
                              return (
                                <React.Fragment
                                  key={`inc-${incomingKey}-${hito.index}`}
                                >
                                  <div className={`p-1 flex items-center justify-center ${stageTheme.bodyTintClass}`}>
                                    <input
                                      type="number"
                                      min={0}
                                      data-foda-cell={cellQtyKey}
                                      value={meta.cantidad ?? ''}
                                      onChange={(e) =>
                                        handleIngresoPrimerGradoMetaChange(
                                          incomingKey,
                                          hito.index,
                                          'cantidad',
                                          e.target.value
                                        )
                                      }
                                      placeholder={
                                        autoIngresoSumN > 0 ? String(autoIngresoSumN) : 'N°'
                                      }
                                      aria-label={`Meta N° ${incomingNextYear} 1° ${row.areaNombre} ${hito.nombre}`}
                                      className={`w-12 mx-auto block px-1 py-1 rounded-lg border ${stageTheme.inputBorderClass} bg-white text-center text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2`}
                                    />
                                  </div>
                                  <div className={`p-1 flex items-center justify-center ${stageTheme.bodyTintClass}`}>
                                    <input
                                      type="number"
                                      min={0}
                                      max={100}
                                      data-foda-cell={cellPctKey}
                                      value={meta.porcentaje ?? ''}
                                      onChange={(e) =>
                                        handleIngresoPrimerGradoMetaChange(
                                          incomingKey,
                                          hito.index,
                                          'porcentaje',
                                          e.target.value
                                        )
                                      }
                                      placeholder="%"
                                      aria-label={`Meta % ${incomingNextYear} 1° ${row.areaNombre} ${hito.nombre}`}
                                      className={`w-12 mx-auto block px-1 py-1 rounded-lg border ${stageTheme.inputBorderClass} bg-white text-center text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2`}
                                    />
                                  </div>
                                </React.Fragment>
                              );
                            })}
                          </div>
                        );
                      };

                      return (
                        <tr
                          key={row.rowKey}
                          style={VERT_SNAP_STYLE}
                          className={`align-top ${
                            row.isGradoPromedio
                              ? 'bg-indigo-50/30 hover:bg-indigo-50/50'
                              : 'hover:bg-slate-50/50'
                          }`}
                        >
                        {visProyeccion &&
                          (!isObjetivoUnificadoGlobal || rowIndex === 0) &&
                          (() => {
                            const objSpan = isObjetivoUnificadoGlobal
                              ? rowsWithSpans.length
                              : undefined;
                            const isMergedObj = Boolean(
                              isObjetivoUnificadoGlobal && objSpan && objSpan > 1
                            );
                            const objTargetKey = isObjetivoUnificadoGlobal
                              ? GLOBAL_FODA_ROW_KEY
                              : row.rowKey;
                            const objValue = isObjetivoUnificadoGlobal
                              ? resolveGlobalObjetivoValue()
                              : entry.objetivo ?? '';
                            const objCellKey = `${objTargetKey}::objetivo`;
                            const isObjInspected = inspectedCell?.cellKey === objCellKey;
                            const objetivoLines = objValue
                              ? objValue
                                  .split('\n')
                                  .reduce(
                                    (acc, line) => acc + Math.max(1, Math.ceil(line.length / 24)),
                                    0
                                  )
                              : 2;
                            const objetivoRows = Math.min(18, Math.max(3, objetivoLines));
                            const textareaEl = (
                              <textarea
                                rows={objetivoRows}
                                data-foda-cell={objCellKey}
                                value={objValue}
                                onChange={(e) =>
                                  handleFodaChange(objTargetKey, 'objetivo', e.target.value)
                                }
                                placeholder="Escribe el objetivo de aprendizaje..."
                                aria-label={
                                  isObjetivoUnificadoGlobal
                                    ? 'Objetivo para todas las áreas'
                                    : `Objetivo para ${row.areaNombre} ${row.gradoLabel} ${row.seccion}`
                                }
                                className={`w-full block p-2.5 border-0 text-xs text-center text-slate-700 placeholder-slate-400 leading-relaxed focus:outline-none focus:ring-2 focus:ring-inset ${palette.objetivoFocusRing} focus:bg-white resize-none ${
                                  isObjInspected
                                    ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                                    : 'bg-transparent'
                                }`}
                              />
                            );

                            return (
                              <td
                                rowSpan={isMergedObj ? objSpan : undefined}
                                className={`sticky left-0 z-20 p-0 h-full border-r border-slate-200 align-top w-[200px] min-w-[200px] max-w-[200px] shadow-[inset_-1px_0_0_0_#e2e8f0] ${
                                  row.isGradoPromedio && !isMergedObj
                                    ? 'bg-indigo-50'
                                    : palette.objetivoTd
                                }`}
                              >
                                {isMergedObj ? (
                                  <div
                                    className="sticky z-10 flex flex-col items-center justify-center w-full cursor-text"
                                    style={{
                                      top: theadHeight > 0 ? `${theadHeight + 4}px` : '0px',
                                      minHeight:
                                        stickyCameHeight > 0
                                          ? `min(100%, ${stickyCameHeight}px)`
                                          : '100%',
                                    }}
                                    onClick={(e) =>
                                      e.currentTarget.querySelector('textarea')?.focus()
                                    }
                                  >
                                    {textareaEl}
                                    {renderTeamAuthorChip([objTargetKey], undefined, 'objetivo')}
                                  </div>
                                ) : (
                                  <div
                                    className="h-full flex flex-col items-center justify-center w-full cursor-text"
                                    onClick={(e) =>
                                      e.currentTarget.querySelector('textarea')?.focus()
                                    }
                                  >
                                    {textareaEl}
                                    {renderTeamAuthorChip([objTargetKey], undefined, 'objetivo')}
                                  </div>
                                )}
                                {isObjInspected && !objValue.trim() && (
                                  <div
                                    aria-hidden="true"
                                    className="pointer-events-none absolute inset-0 p-2.5 bg-emerald-50/90 border-2 border-dashed border-emerald-500 text-xs text-emerald-950 overflow-y-auto"
                                  >
                                    <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold uppercase mr-1.5">
                                      Propuesto
                                    </span>
                                    <span className="whitespace-pre-wrap">
                                      {inspectedCell.afterText || '(Vacío)'}
                                    </span>
                                  </div>
                                )}
                              </td>
                            );
                          })()}

                        {row.showArea && (
                          <td
                            rowSpan={row.areaSpan > 1 ? row.areaSpan : undefined}
                            className={`sticky ${
                              visProyeccion ? 'left-[200px]' : 'left-0'
                            } z-20 p-0 h-full border-r border-slate-200 text-xs text-slate-700 align-top w-[250px] min-w-[250px] max-w-[250px] shadow-[inset_-1px_0_0_0_#e2e8f0] ${
                              row.isGradoPromedio && row.areaSpan <= 1
                                ? 'bg-indigo-50'
                                : palette.indicadoresTd
                            }`}
                          >
                            <div
                              className="sticky py-3 px-3.5 flex flex-col items-center justify-center text-center"
                              style={{
                                top: theadHeight > 0 ? `${theadHeight + 4}px` : '0px',
                                minHeight:
                                  stickyCameHeight > 0 && row.areaSpan > 1
                                    ? `min(100%, ${stickyCameHeight}px)`
                                    : '100%',
                              }}
                            >
                              <div className="mb-1.5 font-extrabold uppercase tracking-wide text-slate-900">
                                {row.areaNombre}
                              </div>
                              {indicador ? (
                                <p className="whitespace-pre-line leading-relaxed font-medium text-slate-700">
                                  {indicador}
                                </p>
                              ) : (
                                <span className="text-slate-400 italic">
                                  Sin indicador configurado
                                </span>
                              )}
                            </div>
                          </td>
                        )}

                        {(!useDocenteProy || row.showGrado) && (
                          <td
                            rowSpan={
                              useDocenteProy && row.gradoSpan > 1
                                ? row.gradoSpan
                                : undefined
                            }
                            className={`sticky ${
                              visProyeccion ? 'left-[450px]' : 'left-[250px]'
                            } z-20 py-3 px-2.5 border-r border-slate-200 text-center font-extrabold text-slate-800 ${
                              row.isGradoPromedio ? 'bg-indigo-50' : palette.gradoTd
                            } align-middle w-[112px] min-w-[112px] max-w-[112px] shadow-[inset_-1px_0_0_0_#e2e8f0,2px_0_6px_-2px_rgba(15,23,42,0.12)]`}
                          >
                            <div
                              className="sticky"
                              style={{ top: theadHeight > 0 ? `${theadHeight + 12}px` : '0px' }}
                            >
                              <div className="text-sm">
                                {useDocenteProy || row.isGradoPromedio || !row.seccion
                                  ? `${row.gradoLabel}`
                                  : `${row.gradoLabel} ${row.seccion}`}
                              </div>
                              {isDocente &&
                                !useDocenteProy &&
                                !row.isGradoPromedio &&
                                renderDocenteCountsBlock(
                                  row,
                                  directorRosterByGradoSeccion,
                                  'mt-1.5'
                                )}
                              {row.isGradoPromedio && (
                                <div className="mt-1">
                                  <span
                                    className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-extrabold uppercase tracking-wide ${palette.gradoBadge}`}
                                  >
                                    Promedio
                                  </span>
                                </div>
                              )}
                              {row.puntajeMaximo !== null &&
                                row.puntajeMaximo !== undefined && (
                                  <div className="mt-1.5 inline-block px-2 py-0.5 rounded-md bg-white border border-slate-200 text-[10px] font-bold text-slate-600">
                                    Máx: {row.puntajeMaximo}
                                  </div>
                                )}
                            </div>
                          </td>
                        )}

                        {visEvalCierre && (
                          <td colSpan={3} className="p-0 h-px border-r border-slate-200 align-top">
                            <div
                              className="grid h-full divide-y divide-slate-200"
                              style={{
                                gridTemplateRows: `repeat(${levels.length}, minmax(0, 1fr))`,
                              }}
                            >
                              {levels.map((lvlItem, lvlIdx) => {
                                const lvlStyle = resolveNivelStyle(lvlItem.nivel, lvlItem.color);
                                return (
                                  <div
                                    key={`${row.rowKey}__lvl-${lvlIdx}`}
                                    className="grid grid-cols-[minmax(125px,1fr)_7rem_4rem] divide-x divide-slate-200"
                                  >
                                    <div
                                      className="py-2 px-3 text-xs font-bold capitalize flex items-center"
                                      style={lvlStyle}
                                    >
                                      {lvlItem.nivel}
                                    </div>
                                    <div className="py-2 px-2.5 text-center text-xs font-extrabold text-slate-800 flex items-center justify-center">
                                      {lvlItem.count}
                                    </div>
                                    <div className="py-2 px-2.5 text-center text-xs font-bold text-slate-700 flex items-center justify-center">
                                      {lvlItem.percentage}%
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        )}

                        {visFoda &&
                          shouldRenderFodaCells &&
                          renderFodaTdGroup(
                            fodaTargetKey,
                            fodaTargetEntry,
                            fodaSpanCount
                          )}

                        {shouldRenderUnifiedSpanCells &&
                          renderArbolTds(
                            diagTargetKey,
                            diagTargetEntry,
                            diagIdPrefix,
                            unifiedSpanCount
                          )}

                        {visMatrizCame &&
                          (!isUnifiedMatrizCame || rowIndex === 0) &&
                          (() => {
                            const cameSpan = isUnifiedMatrizCame
                              ? rowsWithSpans.length
                              : undefined;
                            const cameTargetKey = isUnifiedMatrizCame
                              ? GLOBAL_FODA_ROW_KEY
                              : row.rowKey;
                            const cameValue = isUnifiedMatrizCame
                              ? resolveGlobalMatrizCameValue()
                              : entry.matrizCame;
                            const cameIdPrefix = isUnifiedMatrizCame
                              ? 'Campaña completa'
                              : `${row.areaNombre} ${row.gradoLabel}`;
                            const cameEl = (
                              <div className="w-full flex-1 h-full flex flex-col">
                                {renderTeamAuthorChip([cameTargetKey], 'matrizCame')}
                                <MatrizCameCell
                                  value={cameValue}
                                  insumosSource={cameInsumosSource}
                                  rowKey={cameTargetKey}
                                  onChangeByRow={handleMatrizCameChange}
                                  idPrefix={cameIdPrefix}
                                  focusRingClass={palette.objetivoFocusRing}
                                  inspectedCell={inspectedCell}
                                />
                              </div>
                            );
                            return renderMatrizCameTd(cameEl, cameSpan);
                          })()}

                        {visProyeccion &&
                          (useDocenteProy ? (() => {
                            const docCounts = resolveDocenteStudentCounts(
                              row,
                              directorRosterByGradoSeccion
                            );
                            return (
                            <>
                              <td
                                className={`w-[7.5rem] min-w-[7.5rem] border-r border-slate-200 px-2 py-2 text-center align-middle ${palette.proyYear1Bg}`}
                              >
                                <div className="flex flex-col items-center justify-center gap-1">
                                  <span className="font-extrabold text-xs text-slate-900">
                                    {row.seccion || '—'}
                                  </span>
                                  {renderDocenteCountsBlock(
                                    row,
                                    directorRosterByGradoSeccion
                                  )}
                                </div>
                              </td>
                              <td className="w-36 min-w-[9rem] p-0 h-px border-r border-slate-200 align-top">
                                <div className="flex flex-col h-full divide-y divide-slate-200">
                                  {showIncomingFirstGradeSubrow && (
                                    <div
                                      data-testid={`incoming-grade-subrow-${row.areaKey}-${row.nivelKey}`}
                                      className={`h-11 shrink-0 px-3 font-bold ${palette.proyYear2Text} text-xs flex items-center ${palette.proyYear2Bg}`}
                                    >
                                      {incomingNextYear} (1°)
                                    </div>
                                  )}
                                  <div
                                    className={`h-10 shrink-0 px-3 font-bold text-slate-800 text-xs flex items-center ${palette.proyYear1Bg}`}
                                  >
                                    {effectiveYear}
                                  </div>
                                  <div
                                    className={`h-11 shrink-0 px-3 font-bold ${palette.proyYear2Text} text-xs flex items-center ${palette.proyYear2Bg}`}
                                  >
                                    {effectiveYear + 1}
                                  </div>
                                  <div className={`flex-1 ${palette.proyActividadesBg}`} />
                                </div>
                              </td>
                              {renderTendenciaTd()}
                              <td
                                colSpan={proyMetasColSpan}
                                className="p-0 h-px align-top"
                              >
                                <div className="flex flex-col h-full divide-y divide-slate-200">
                                  {showIncomingFirstGradeSubrow &&
                                    renderIncomingMetasSubrow('h-11')}
                                  {/* Fila año vigente */}
                                  <div
                                    className="h-10 grid divide-x divide-slate-200 shrink-0"
                                    style={{ gridTemplateColumns: proyMetasGridCols }}
                                  >
                                    {hitosToRender.map((hito, hitoIdx) => {
                                      const stat = row.hitos[hito.index];
                                      const stageTheme = getHitoStageColorTheme(hitoIdx);
                                      return (
                                        <React.Fragment
                                          key={`doc-y1-${row.rowKey}-${hito.index}`}
                                        >
                                          <div className={`py-2 px-2 text-center text-xs font-extrabold text-slate-800 flex items-center justify-center ${stageTheme.bodyTintClass}`}>
                                            {stat ? stat.satisfactorioCount ?? 0 : '—'}
                                          </div>
                                          <div className={`py-2 px-2 text-center text-xs font-bold text-slate-700 flex items-center justify-center ${stageTheme.bodyTintClass}`}>
                                            {stat ? `${stat.satisfactorioPct ?? 0}%` : '—'}
                                          </div>
                                        </React.Fragment>
                                      );
                                    })}
                                  </div>

                                  {/* Fila próximo año (metas) */}
                                  <div
                                    className="h-11 grid divide-x divide-slate-200 shrink-0"
                                    style={{ gridTemplateColumns: proyMetasGridCols }}
                                  >
                                    {hitosToRender.map((hito, hitoIdx) => {
                                      const meta = entry.metasProximoAnio?.[hito.index] || {
                                        cantidad: '',
                                        porcentaje: '',
                                      };
                                      const stageTheme = getHitoStageColorTheme(hitoIdx);
                                      const protectedPctDisplay = resolveProtectedMetaPctDisplay(
                                        meta.cantidad,
                                        meta.porcentaje,
                                        docCounts.effectiveDenominator
                                      );
                                      return (
                                        <React.Fragment
                                          key={`doc-y2-${row.rowKey}-${hito.index}`}
                                        >
                                          <div className={`p-1.5 flex items-center justify-center ${stageTheme.bodyTintClass}`}>
                                            <input
                                              type="number"
                                              min={0}
                                              value={meta.cantidad ?? ''}
                                              onChange={(e) =>
                                                handleMetaProximoAnioChange(
                                                  row.rowKey,
                                                  hito.index,
                                                  'cantidad',
                                                  e.target.value
                                                )
                                              }
                                              placeholder="N°"
                                              aria-label={`Meta N° ${effectiveYear + 1} ${hito.nombre} ${row.areaNombre} ${row.gradoLabel} ${row.seccion}`}
                                              className={`w-12 mx-auto block px-1 py-1 rounded-lg border ${stageTheme.inputBorderClass} bg-white text-center text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2`}
                                            />
                                          </div>
                                          {renderProtectedMetaPctCell({
                                            displayValue: protectedPctDisplay,
                                            ariaLabel: `Meta % ${effectiveYear + 1} ${hito.nombre} ${row.areaNombre} ${row.gradoLabel} ${row.seccion}`,
                                            bodyTintClass: stageTheme.bodyTintClass,
                                            paddingClass: 'p-1.5',
                                          })}
                                        </React.Fragment>
                                      );
                                    })}
                                  </div>

                                  {/* Actividades a implementar */}
                                  <div className={`flex-1 flex flex-col p-2.5 min-w-[240px] ${palette.proyActividadesBg}`}>
                                    <label
                                      htmlFor={`act-${row.rowKey}`}
                                      className="block text-[11px] font-extrabold uppercase tracking-wide text-slate-700 mb-1.5 shrink-0"
                                    >
                                      Actividades a implementar para incrementar el nivel satisfactorio el año {effectiveYear + 1}:
                                    </label>
                                    <textarea
                                      id={`act-${row.rowKey}`}
                                      rows={2}
                                      value={entry.actividadesProximoAnio || ''}
                                      onChange={(e) =>
                                        handleActividadesProximoAnioChange(
                                          row.rowKey,
                                          e.target.value
                                        )
                                      }
                                      placeholder="Describe las actividades estratégicas..."
                                      className={`w-full flex-1 min-h-[72px] p-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 ${palette.objetivoFocusRing} resize-y`}
                                    />
                                  </div>
                                </div>
                              </td>
                            </>
                            );
                          })() : (
                            <>
                              {(() => {
                                const seccionesList = row.seccionesData || [];
                                const showSeccionSubcol = !isTerritorialRole;
                                const seccionesToRender = showSeccionSubcol ? seccionesList : [];
                                const gradoNumMatch = parseInt(row.gradoLabel, 10);
                                const nextGradoSuffix =
                                  Number.isFinite(gradoNumMatch) && gradoNumMatch > 0 && gradoNumMatch < 6
                                    ? ` (${gradoNumMatch + 1}°)`
                                    : '';
                                const dirProyLeftColSpan = showSeccionSubcol ? 2 : 1;
                                const secGridColClass = 'grid-cols-[7.5rem_11rem]';
                                const directorCounts = resolveDirectorStudentCounts(
                                  row,
                                  effectiveRosterByGradoSeccion
                                );
                                const showEstudiantesInSection =
                                  isDirectorRole || territorialRosterBuckets.length > 0;
                                const consolidatedY1MinH = showSeccionSubcol
                                  ? 'min-h-[2.5rem]'
                                  : 'min-h-[3.5rem]';

                                const consolidatedLabelBlock = (
                                  <div className="flex-1 flex flex-col divide-y divide-slate-200">
                                    {!showSeccionSubcol && showIncomingFirstGradeSubrow && (
                                      <div
                                        data-testid={`incoming-grade-subrow-${row.areaKey}-${row.nivelKey}`}
                                        className={`h-11 shrink-0 px-2.5 font-extrabold ${palette.proyYear2Text} ${palette.proyYear2Bg} text-xs flex items-center`}
                                      >
                                        {incomingNextYear} (1°)
                                      </div>
                                    )}
                                    <div
                                      className={`flex-1 ${consolidatedY1MinH} py-2 px-2.5 font-extrabold text-slate-800 text-[11px] flex flex-col justify-center gap-0.5 ${palette.proyYear2Bg}`}
                                    >
                                      <span>
                                        {isTerritorialRole
                                          ? `${territorioShortLabel} ${effectiveYear} (${row.gradoLabel})`
                                          : `Institución al ${effectiveYear} (${row.gradoLabel})`}
                                      </span>
                                      {!showSeccionSubcol && (
                                        <div
                                          data-testid={`dir-sec-counts-${row.rowKey}-Proy`}
                                          className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] font-medium text-slate-600"
                                        >
                                          <span className="whitespace-nowrap">
                                            Evaluados:{' '}
                                            <strong className="font-bold text-slate-800">
                                              {directorCounts?.gradoEvaluadosTotal ?? 0}
                                            </strong>
                                          </span>
                                          {showEstudiantesInSection && (
                                            <span className="whitespace-nowrap">
                                              Estudiantes:{' '}
                                              <strong className="font-bold text-slate-800">
                                                {directorCounts?.gradoRosterTotal ?? 0}
                                              </strong>
                                            </span>
                                          )}
                                        </div>
                                      )}
                                    </div>
                                    <div
                                      className={`flex-1 min-h-[2.75rem] py-1.5 px-2.5 font-extrabold ${palette.proyYear2Text} ${palette.proyYear2Bg} text-[11px] flex items-center`}
                                    >
                                      {isTerritorialRole
                                        ? `${territorioShortLabel} ${effectiveYear + 1}${nextGradoSuffix}`
                                        : `Institución al ${effectiveYear + 1}${nextGradoSuffix}`}
                                    </div>
                                  </div>
                                );

                                const consolidatedMetasBlock = (
                                  <div className="flex-1 flex flex-col divide-y divide-slate-200">
                                    {!showSeccionSubcol &&
                                      showIncomingFirstGradeSubrow &&
                                      renderIncomingMetasSubrow('h-11')}
                                    <div
                                      className={`flex-1 ${consolidatedY1MinH} grid divide-x divide-slate-200 ${palette.proyYear2Bg}`}
                                      style={{ gridTemplateColumns: proyMetasGridCols }}
                                    >
                                      {hitosToRender.map((hito, hitoIdx) => {
                                        const stat = row.hitos[hito.index];
                                        const stageTheme = getHitoStageColorTheme(hitoIdx);
                                        return (
                                          <React.Fragment
                                            key={`dir-inst-y1-${row.rowKey}-${hito.index}`}
                                          >
                                            <div className={`py-2 px-1.5 text-center text-xs font-extrabold text-slate-900 flex items-center justify-center ${stageTheme.bodyTintClass}`}>
                                              {stat ? (
                                                stat.satisfactorioCount ?? 0
                                              ) : !hito.isVirtual && loadingProyeccionStages ? (
                                                <span
                                                  aria-hidden="true"
                                                  className="inline-block h-3.5 w-8 rounded bg-slate-200/90 animate-pulse"
                                                />
                                              ) : (
                                                '—'
                                              )}
                                            </div>
                                            <div className={`py-2 px-1.5 text-center text-xs font-extrabold text-slate-800 flex items-center justify-center ${stageTheme.bodyTintClass}`}>
                                              {stat ? (
                                                `${stat.satisfactorioPct ?? 0}%`
                                              ) : !hito.isVirtual && loadingProyeccionStages ? (
                                                <span
                                                  aria-hidden="true"
                                                  className="inline-block h-3.5 w-9 rounded bg-slate-200/90 animate-pulse"
                                                />
                                              ) : (
                                                '—'
                                              )}
                                            </div>
                                          </React.Fragment>
                                        );
                                      })}
                                    </div>
                                    <div
                                      className="flex-1 min-h-[2.75rem] grid divide-x divide-slate-200"
                                      style={{ gridTemplateColumns: proyMetasGridCols }}
                                    >
                                      {hitosToRender.map((hito, hitoIdx) => {
                                        const instMeta =
                                          entry.metasDirectorPorSeccion?.[INSTITUCIONAL_META_KEY]?.[
                                            hito.index
                                          ] ||
                                          entry.metasDirectorPorSeccion?.[LEGACY_INSTITUCIONAL_META_KEY]?.[
                                            hito.index
                                          ] ||
                                          {};
                                        const stageTheme = getHitoStageColorTheme(hitoIdx);
                                        const autoSumN = showSeccionSubcol
                                          ? seccionesList.reduce((acc, s) => {
                                              const docMeta = isDirectorRole
                                                ? docenteMetasBySection[
                                                    `${row.gradoCatKey}__${s.seccion}`
                                                  ]?.[hito.index]
                                                : undefined;
                                              const rawQty = docMeta
                                                ? docMeta.cantidad
                                                : entry.metasDirectorPorSeccion?.[s.seccion]?.[
                                                    hito.index
                                                  ]?.cantidad;
                                              const v = Number(rawQty);
                                              return Number.isFinite(v) && v > 0 ? acc + v : acc;
                                            }, 0)
                                          : 0;
                                        const autoSumPct =
                                          autoSumN > 0 &&
                                          (directorCounts?.gradoEffectiveDenominator ?? 0) > 0
                                            ? computeMetaPctFromCantidad(
                                                String(autoSumN),
                                                directorCounts!.gradoEffectiveDenominator
                                              )
                                            : '';
                                        return (
                                          <React.Fragment
                                            key={`dir-inst-y2-${row.rowKey}-${hito.index}`}
                                          >
                                            <div className={`p-1 flex items-center justify-center ${stageTheme.bodyTintClass}`}>
                                              <input
                                                type="number"
                                                min={0}
                                                data-foda-cell={`${row.rowKey}::metasDirectorPorSeccion.${INSTITUCIONAL_META_KEY}.${hito.index}.cantidad`}
                                                value={instMeta.cantidad ?? ''}
                                                onChange={(e) =>
                                                  handleMetaDirectorSeccionChange(
                                                    row.rowKey,
                                                    INSTITUCIONAL_META_KEY,
                                                    hito.index,
                                                    'cantidad',
                                                    e.target.value
                                                  )
                                                }
                                                placeholder={autoSumN > 0 ? String(autoSumN) : 'N°'}
                                                aria-label={`Meta N° Institucional ${effectiveYear + 1} ${row.gradoLabel} ${hito.nombre}`}
                                                className={`w-12 mx-auto block px-1 py-1 rounded-lg border ${stageTheme.inputBorderClass} bg-white text-center text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2`}
                                              />
                                            </div>
                                            {renderProtectedMetaPctCell({
                                              displayValue: resolveProtectedMetaPctDisplay(
                                                instMeta.cantidad,
                                                instMeta.porcentaje,
                                                directorCounts?.gradoEffectiveDenominator ?? 0
                                              ),
                                              placeholder: autoSumPct ? `${autoSumPct}%` : '%',
                                              ariaLabel: `Meta % Institucional ${effectiveYear + 1} ${row.gradoLabel} ${hito.nombre}`,
                                              bodyTintClass: stageTheme.bodyTintClass,
                                              dataFodaCell: `${row.rowKey}::metasDirectorPorSeccion.${INSTITUCIONAL_META_KEY}.${hito.index}.porcentaje`,
                                            })}
                                          </React.Fragment>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );

                                return (
                                  <>
                                    <td
                                      colSpan={dirProyLeftColSpan}
                                      className="p-0 h-px border-r border-slate-200 align-top"
                                    >
                                      <div className="flex flex-col h-full divide-y divide-slate-200">
                                        {showSeccionSubcol && showIncomingFirstGradeSubrow && (() => {
                                          const ingresoSubs = isDirectorRole
                                            ? docenteIngresoByKey[incomingKey] || []
                                            : [];
                                          const secNames = seccionesToRender.map((s) => s.seccion);
                                          const coveredSecs = new Set<string>();
                                          ingresoSubs.forEach((sub) =>
                                            sub.secciones.forEach((s) => coveredSecs.add(s))
                                          );
                                          const totalSecs = Math.max(secNames.length, coveredSecs.size);
                                          const countLabel =
                                            ingresoSubs.length > 0
                                              ? totalSecs > 0
                                                ? `${coveredSecs.size}/${totalSecs}`
                                                : String(ingresoSubs.length)
                                              : null;
                                          return (
                                            <button
                                              type="button"
                                              data-testid={`incoming-grade-subrow-${row.areaKey}-${row.nivelKey}`}
                                              onClick={() =>
                                                setIngresoModalCtx({
                                                  incomingKey,
                                                  areaNombre: row.areaNombre,
                                                  targetYear: incomingNextYear,
                                                  seccionesDelGrado: secNames,
                                                })
                                              }
                                              title={`Ver proyecciones ${incomingNextYear} (1°) enviadas por docentes de cada sección`}
                                              className={`w-full h-11 shrink-0 grid ${secGridColClass} divide-x divide-slate-200 text-left hover:bg-teal-100/70 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-500 ${palette.proyYear2Bg}`}
                                            >
                                              <span className={`px-2 flex items-center justify-center gap-1 text-xs font-extrabold ${palette.proyYear2Text}`}>
                                                <span>Proy.</span>
                                                {countLabel && (
                                                  <span
                                                    data-testid={`incoming-grade-count-${row.areaKey}-${row.nivelKey}`}
                                                    className="px-1.5 py-0.5 rounded-full bg-emerald-100 border border-emerald-300 text-emerald-900 text-xs font-bold leading-none"
                                                  >
                                                    {countLabel}
                                                  </span>
                                                )}
                                              </span>
                                              <span className={`px-2.5 flex items-center justify-between gap-1 text-xs font-extrabold ${palette.proyYear2Text} underline decoration-dotted underline-offset-2`}>
                                                <span>{incomingNextYear} (1°)</span>
                                                <RiTeamLine className="text-sm shrink-0 opacity-80" />
                                              </span>
                                            </button>
                                          );
                                        })()}
                                        {seccionesToRender.map((secItem) => {
                                          const secCounts = directorCounts?.bySeccion[secItem.seccion];
                                          const docSecMetaMap = isDirectorRole
                                            ? docenteMetasBySection[
                                                `${row.gradoCatKey}__${secItem.seccion}`
                                              ]
                                            : undefined;
                                          const firstDocMeta = docSecMetaMap
                                            ? Object.values(docSecMetaMap)[0]
                                            : undefined;
                                          return (
                                            <div
                                              key={`dir-sec-left-${row.rowKey}-${secItem.seccion}`}
                                              className={`flex-1 grid ${secGridColClass} divide-x divide-slate-200`}
                                            >
                                              <div
                                                className={`flex flex-col items-center justify-center gap-1 px-2 py-2 text-center ${palette.proyYear1Bg}`}
                                              >
                                                <span className="font-extrabold text-xs text-slate-900">
                                                  {secItem.seccion}
                                                </span>
                                                <div
                                                  data-testid={`dir-sec-counts-${row.rowKey}-${secItem.seccion}`}
                                                  className="flex flex-col items-center gap-0.5 text-[11px] leading-tight font-medium text-slate-600"
                                                >
                                                  <span className="whitespace-nowrap">
                                                    Evaluados:{' '}
                                                    <strong className="font-bold text-slate-800">
                                                      {secCounts?.evaluados ?? 0}
                                                    </strong>
                                                  </span>
                                                  {showEstudiantesInSection && (
                                                    <span className="whitespace-nowrap">
                                                      Estudiantes:{' '}
                                                      <strong className="font-bold text-slate-800">
                                                        {secCounts?.rosterTotal ?? 0}
                                                      </strong>
                                                    </span>
                                                  )}
                                                </div>
                                                {firstDocMeta && (
                                                  <span
                                                    data-testid={`dir-sec-docente-badge-${row.rowKey}-${secItem.seccion}`}
                                                    title={`Proyección enviada por ${firstDocMeta.autorNombre}${firstDocMeta.fechaIso ? ` · ${formatAuditDateTime(firstDocMeta.fechaIso)}` : ''}. Solo lectura.`}
                                                    className="inline-flex items-center gap-0.5 max-w-full px-1.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-xs font-bold text-emerald-800"
                                                  >
                                                    <RiLockLine className="shrink-0 text-xs" />
                                                    <span className="truncate">Docente</span>
                                                  </span>
                                                )}
                                              </div>
                                              <div className="flex flex-col h-full divide-y divide-slate-200">
                                                <div
                                                  className={`flex-1 min-h-[2.5rem] py-2 px-2.5 font-bold text-slate-800 text-xs flex items-center ${palette.proyYear1Bg}`}
                                                >
                                                  {effectiveYear} ({row.gradoLabel})
                                                </div>
                                                <div
                                                  className={`flex-1 min-h-[2.75rem] py-1.5 px-2.5 font-bold ${palette.proyYear2Text} text-xs flex items-center ${palette.proyYear2Bg}`}
                                                >
                                                  {effectiveYear + 1}{nextGradoSuffix}
                                                </div>
                                              </div>
                                            </div>
                                          );
                                        })}

                                        {showSeccionSubcol ? (
                                          <div className={`flex-1 grid ${secGridColClass} divide-x divide-slate-200`}>
                                            <div
                                              className={`flex flex-col items-center justify-center gap-1 px-2 py-2 text-center ${palette.proyYear2Bg}`}
                                              title="Proyección consolidada institucional del grado"
                                            >
                                              <span className="font-extrabold text-xs underline text-slate-900">
                                                Proy.
                                              </span>
                                              <div
                                                data-testid={`dir-sec-counts-${row.rowKey}-Proy`}
                                                className="flex flex-col items-center gap-0.5 text-[11px] leading-tight font-medium text-slate-600"
                                              >
                                                <span className="whitespace-nowrap">
                                                  Evaluados:{' '}
                                                  <strong className="font-bold text-slate-800">
                                                    {directorCounts?.gradoEvaluadosTotal ?? 0}
                                                  </strong>
                                                </span>
                                                {showEstudiantesInSection && (
                                                  <span className="whitespace-nowrap">
                                                    Estudiantes:{' '}
                                                    <strong className="font-bold text-slate-800">
                                                      {directorCounts?.gradoRosterTotal ?? 0}
                                                    </strong>
                                                  </span>
                                                )}
                                              </div>
                                            </div>
                                            {consolidatedLabelBlock}
                                          </div>
                                        ) : (
                                          consolidatedLabelBlock
                                        )}
                                      </div>
                                    </td>
                                    {renderTendenciaTd()}
                                    <td
                                      colSpan={proyMetasColSpan}
                                      className="p-0 h-px border-r border-slate-200 align-top"
                                    >
                                      <div className="flex flex-col h-full divide-y divide-slate-200">
                                        {showSeccionSubcol &&
                                          showIncomingFirstGradeSubrow &&
                                          renderIncomingMetasSubrow('h-11')}
                                        {seccionesToRender.map((secItem) => (
                                          <div
                                            key={`dir-sec-metas-${row.rowKey}-${secItem.seccion}`}
                                            className="flex-1 flex flex-col divide-y divide-slate-200"
                                          >
                                            {/* Año vigente (resultados reales por sección) */}
                                            <div
                                              className="flex-1 min-h-[2.5rem] grid divide-x divide-slate-200"
                                              style={{ gridTemplateColumns: proyMetasGridCols }}
                                            >
                                              {hitosToRender.map((hito, hitoIdx) => {
                                                const stat = secItem.hitos[hito.index];
                                                const stageTheme = getHitoStageColorTheme(hitoIdx);
                                                return (
                                                  <React.Fragment
                                                    key={`dir-y1-${row.rowKey}-${secItem.seccion}-${hito.index}`}
                                                  >
                                                    <div className={`py-2 px-1.5 text-center text-xs font-extrabold text-slate-800 flex items-center justify-center ${stageTheme.bodyTintClass}`}>
                                                      {stat ? (
                                                        stat.satisfactorioCount ?? 0
                                                      ) : !hito.isVirtual && loadingProyeccionStages ? (
                                                        <span
                                                          aria-hidden="true"
                                                          className="inline-block h-3.5 w-8 rounded bg-slate-200/90 animate-pulse"
                                                        />
                                                      ) : (
                                                        '—'
                                                      )}
                                                    </div>
                                                    <div className={`py-2 px-1.5 text-center text-xs font-bold text-slate-700 flex items-center justify-center ${stageTheme.bodyTintClass}`}>
                                                      {stat ? (
                                                        `${stat.satisfactorioPct ?? 0}%`
                                                      ) : !hito.isVirtual && loadingProyeccionStages ? (
                                                        <span
                                                          aria-hidden="true"
                                                          className="inline-block h-3.5 w-9 rounded bg-slate-200/90 animate-pulse"
                                                        />
                                                      ) : (
                                                        '—'
                                                      )}
                                                    </div>
                                                  </React.Fragment>
                                                );
                                              })}
                                            </div>

                                            {/* Próximo año (metas editables por sección) */}
                                            <div
                                              className="flex-1 min-h-[2.75rem] grid divide-x divide-slate-200"
                                              style={{ gridTemplateColumns: proyMetasGridCols }}
                                            >
                                              {hitosToRender.map((hito, hitoIdx) => {
                                                const secMeta =
                                                  entry.metasDirectorPorSeccion?.[secItem.seccion]?.[
                                                    hito.index
                                                  ] || {};
                                                const docenteHitoMeta = isDirectorRole
                                                  ? docenteMetasBySection[
                                                      `${row.gradoCatKey}__${secItem.seccion}`
                                                    ]?.[hito.index]
                                                  : undefined;
                                                const isDocenteLocked = Boolean(docenteHitoMeta);
                                                const effectiveSecCantidad = isDocenteLocked
                                                  ? docenteHitoMeta!.cantidad
                                                  : secMeta.cantidad ?? '';
                                                const effectiveSecPorcentaje = isDocenteLocked
                                                  ? docenteHitoMeta!.porcentaje
                                                  : secMeta.porcentaje;
                                                const stageTheme = getHitoStageColorTheme(hitoIdx);
                                                const docenteLockTitle = docenteHitoMeta
                                                  ? `Proyección definitiva enviada por ${docenteHitoMeta.autorNombre}${docenteHitoMeta.fechaIso ? ` (${formatAuditDateTime(docenteHitoMeta.fechaIso)})` : ''}. Solo lectura.`
                                                  : undefined;
                                                return (
                                                  <React.Fragment
                                                    key={`dir-y2-${row.rowKey}-${secItem.seccion}-${hito.index}`}
                                                  >
                                                    <div className={`p-1 flex items-center justify-center ${stageTheme.bodyTintClass}`}>
                                                      <input
                                                        type="number"
                                                        min={0}
                                                        readOnly={isDocenteLocked}
                                                        aria-readonly={isDocenteLocked ? 'true' : undefined}
                                                        title={docenteLockTitle}
                                                        data-foda-cell={`${row.rowKey}::metasDirectorPorSeccion.${secItem.seccion}.${hito.index}.cantidad`}
                                                        data-docente-reflected={isDocenteLocked ? 'true' : undefined}
                                                        value={effectiveSecCantidad}
                                                        onChange={
                                                          isDocenteLocked
                                                            ? undefined
                                                            : (e) =>
                                                                handleMetaDirectorSeccionChange(
                                                                  row.rowKey,
                                                                  secItem.seccion,
                                                                  hito.index,
                                                                  'cantidad',
                                                                  e.target.value
                                                                )
                                                        }
                                                        placeholder="N°"
                                                        aria-label={`Meta N° ${effectiveYear + 1} ${row.gradoLabel} ${secItem.seccion} ${hito.nombre}`}
                                                        className={`w-12 mx-auto block px-1 py-1 rounded-lg border text-center text-xs font-bold placeholder-slate-400 focus:outline-none focus:ring-2 ${
                                                          isDocenteLocked
                                                            ? 'border-emerald-300 bg-emerald-50/85 text-emerald-950 cursor-not-allowed'
                                                            : `${stageTheme.inputBorderClass} bg-white text-slate-800`
                                                        }`}
                                                      />
                                                    </div>
                                                    {renderProtectedMetaPctCell({
                                                      displayValue: resolveProtectedMetaPctDisplay(
                                                        effectiveSecCantidad,
                                                        effectiveSecPorcentaje,
                                                        directorCounts?.bySeccion[secItem.seccion]
                                                          ?.effectiveDenominator ?? 0
                                                      ),
                                                      ariaLabel: `Meta % ${effectiveYear + 1} ${row.gradoLabel} ${secItem.seccion} ${hito.nombre}`,
                                                      bodyTintClass: stageTheme.bodyTintClass,
                                                      dataFodaCell: `${row.rowKey}::metasDirectorPorSeccion.${secItem.seccion}.${hito.index}.porcentaje`,
                                                    })}
                                                  </React.Fragment>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        ))}

                                        {consolidatedMetasBlock}
                                      </div>
                                    </td>
                                  </>
                                );
                              })()}

                              {(!isAccionPorArea || row.showArea) &&
                                (() => {
                                  const actionSpan =
                                    isAccionPorArea && row.areaSpan > 1
                                      ? row.areaSpan
                                      : undefined;
                                  const isMergedAction = Boolean(
                                    isAccionPorArea && actionSpan && actionSpan > 1
                                  );
                                  const actionTargetKey = isAccionPorArea
                                    ? buildAreaActionRowKey(row.areaKey)
                                    : row.rowKey;
                                  const actionTargetEntry = isAccionPorArea
                                    ? resolveAreaActionEntry(row.areaKey)
                                    : entry;
                                  const actionScopeSuffix = isAccionPorArea
                                    ? row.areaNombre
                                    : `${row.areaNombre} ${row.gradoLabel}`;
                                  const actionCols: Array<{
                                    field:
                                      | 'accionEstrategica'
                                      | 'actividadesOperativas'
                                      | 'cronogramaResponsable';
                                    placeholder: string;
                                    ariaPrefix: string;
                                    minW: string;
                                    hasRightBorder: boolean;
                                  }> = [
                                    {
                                      field: 'accionEstrategica',
                                      placeholder: 'Acción estratégica...',
                                      ariaPrefix: 'Acción estratégica para',
                                      minW: 'min-w-[190px]',
                                      hasRightBorder: true,
                                    },
                                    {
                                      field: 'actividadesOperativas',
                                      placeholder: 'Actividades operativas...',
                                      ariaPrefix: 'Actividades operativas para',
                                      minW: 'min-w-[190px]',
                                      hasRightBorder: true,
                                    },
                                    {
                                      field: 'cronogramaResponsable',
                                      placeholder: 'Cronograma y responsable...',
                                      ariaPrefix: 'Cronograma y responsable para',
                                      minW: 'min-w-[180px]',
                                      hasRightBorder: false,
                                    },
                                  ];

                                  return actionCols.map((col) => {
                                    const val = actionTargetEntry[col.field] ?? '';
                                    const cellKey = `${actionTargetKey}::${col.field}`;
                                    const isCellInspected = inspectedCell?.cellKey === cellKey;
                                    const textareaEl = (
                                      <textarea
                                        rows={isMergedAction ? 6 : 4}
                                        data-foda-cell={cellKey}
                                        value={val}
                                        onChange={(e) =>
                                          handleFodaChange(
                                            actionTargetKey,
                                            col.field,
                                            e.target.value
                                          )
                                        }
                                        placeholder={col.placeholder}
                                        aria-label={`${col.ariaPrefix} ${actionScopeSuffix}`}
                                        className={`w-full ${
                                          isMergedAction ? 'min-h-[200px]' : 'h-full min-h-[120px]'
                                        } ${col.minW} block p-2.5 border-0 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset ${palette.objetivoFocusRing} resize-y ${
                                          isCellInspected
                                            ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                                            : 'bg-white'
                                        }`}
                                      />
                                    );

                                    return (
                                      <td
                                        key={col.field}
                                        rowSpan={actionSpan}
                                        className={`relative p-0 ${
                                          isMergedAction ? 'bg-white' : 'h-px'
                                        } ${col.hasRightBorder ? 'border-r border-slate-200' : ''} align-top`}
                                      >
                                        {isMergedAction ? (
                                          <div
                                            className="sticky z-10 flex flex-col bg-white"
                                            style={{
                                              top:
                                                theadHeight > 0
                                                  ? `${theadHeight + 4}px`
                                                  : '0px',
                                            }}
                                          >
                                            {textareaEl}
                                            {renderTeamAuthorChip([actionTargetKey], undefined, col.field)}
                                          </div>
                                        ) : (
                                          <div className="flex flex-col h-full bg-white">
                                            {textareaEl}
                                            {renderTeamAuthorChip([actionTargetKey], undefined, col.field)}
                                          </div>
                                        )}
                                        {isCellInspected && !(val ?? '').trim() && (
                                          <div
                                            aria-hidden="true"
                                            className="pointer-events-none absolute inset-0 p-2.5 bg-emerald-50/90 border-2 border-dashed border-emerald-500 text-xs text-emerald-950 overflow-y-auto"
                                          >
                                            <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold uppercase mr-1.5">
                                              Propuesto
                                            </span>
                                            <span className="whitespace-pre-wrap">
                                              {inspectedCell.afterText || '(Vacío)'}
                                            </span>
                                          </div>
                                        )}
                                      </td>
                                    );
                                  });
                                })()}
                            </>
                          ))}
                      </tr>
                    );
                  });
                  })()}
                </tbody>
              </table>
            </div>
          </section>
        )}
          </div>
        </div>
      </div>

      {chartModalOpen && (
        <GraficoProyeccionFodaModal
          isOpen={chartModalOpen}
          onClose={() => setChartModalOpen(false)}
          hitoColumns={hitoColumns}
          rows={activeRows}
          initialRowKey={chartRowKey}
          proyeccionesByRow={proyeccionesByRow}
          fodaValuesByRow={effectiveFodaValuesForChart}
          effectiveYear={effectiveYear}
          campanaNombre={selectedCampana?.nombre}
          hideSecciones={isTerritorialRole}
          roleLabel={
            isDocente
              ? 'Docente'
              : isAdminRole
                ? `Regional DREP (${territorioShortLabel})`
                : isEspecialista
                  ? 'Especialista UGEL'
                  : 'Director'
          }
        />
      )}

      {isAdminRole && (
        <>
          <RevisionPropuestasModal
            isOpen={revisionModalOpen}
            onClose={() => setRevisionModalOpen(false)}
            propuestas={propuestasList}
            loading={loadingPropuestas}
            currentFodaDocId={activeFodaDocId}
            currentOfficialRows={savedFodaValues}
            onLoadOfficialRowsForDoc={handleLoadOfficialRowsForDoc}
            onApprove={handleApprovePropuesta}
            onReject={handleRejectPropuesta}
            onNavigateToPropuesta={(prop) => {
              setSelectedCampanaId(prop.campanaId);
              setSelectedYear(prop.year);
              if (!filterArea && areaOptions.length > 0) {
                setFilterArea(areaOptions[0]);
              }
              setFilterUgel(prop.ugelId);
              setRevisionModalOpen(false);
            }}
            onNavigateToChange={(prop, changeIndex) => {
              navigateToProposalChange(prop, changeIndex);
              setRevisionModalOpen(false);
            }}
          />

          {activeInspector &&
            activeInspector.propuesta.changes[activeInspector.changeIndex] && (
              <InspectorCambioPropuestoDock
                propuesta={activeInspector.propuesta}
                changeIndex={activeInspector.changeIndex}
                currentOfficialValue={getValueAtPath(
                  savedFodaValues,
                  activeInspector.propuesta.changes[activeInspector.changeIndex].rowKey,
                  activeInspector.propuesta.changes[activeInspector.changeIndex].path
                )}
                onSelectChangeIndex={(nextIdx) =>
                  navigateToProposalChange(activeInspector.propuesta, nextIdx)
                }
                onApprove={handleApprovePropuesta}
                onReject={handleRejectPropuesta}
                onBackToModal={() => {
                  setActiveInspector(null);
                  setRevisionModalOpen(true);
                }}
                onClose={() => setActiveInspector(null)}
              />
            )}

          <HistorialVersionesModal
            isOpen={historialModalOpen}
            onClose={() => setHistorialModalOpen(false)}
            scopeLabel={`${activeUgelDisplayName} · ${selectedCampana?.nombre || ''} (${effectiveYear})`}
            versiones={historialVersiones}
            loading={loadingHistorial}
            onRestore={handleRestoreVersion}
          />

          {deleteConfirmOpen && (
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="delete-ugel-modal-title"
              className="fixed inset-0 z-[55000] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm"
            >
              <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-md p-6 space-y-4">
                <h3
                  id="delete-ugel-modal-title"
                  className="text-lg font-extrabold text-slate-900"
                >
                  Eliminar datos de {activeUgelDisplayName}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Se eliminarán los objetivos y matrices guardados de{' '}
                  <strong>{activeUgelDisplayName}</strong> para{' '}
                  <strong>
                    {selectedCampana?.nombre} ({effectiveYear})
                  </strong>
                  . Se conservará un respaldo automático en el historial por si necesitas restaurarlos después.
                </p>
                <div className="flex items-center justify-end gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={deletingUgelDoc}
                    onClick={() => setDeleteConfirmOpen(false)}
                    className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={deletingUgelDoc}
                    onClick={handleDeleteUgelFoda}
                    className="min-h-[40px] px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <MdDeleteOutline className="text-base" />
                    <span>{deletingUgelDoc ? 'Eliminando...' : 'Sí, eliminar datos'}</span>
                  </button>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {isDefinitivePublishRole && (
        <ConfirmarEnvioDefinitivoModal
          isOpen={confirmDefinitivoOpen}
          onClose={() => {
            if (!saving) setConfirmDefinitivoOpen(false);
          }}
          onConfirm={publishDirectorDefinitiveVersion}
          campanaNombre={selectedCampana?.nombre || 'Campaña'}
          year={effectiveYear}
          institucion={currentUserData?.institucion || undefined}
          nextVersion={(fodaVersion || 0) + 1}
          changesCount={pendingDrepChangesCount}
          isSubmitting={saving}
          isIndividual={isDocente}
          autorCargoLabel={`${formatUserFullName(currentUserData)} (${
            isDocente ? 'Docente' : directorCargoLabel
          })`}
        />
      )}

      {isDirectorRole && ingresoModalCtx && (
        <DetalleIngresoPrimerGradoModal
          isOpen={Boolean(ingresoModalCtx)}
          onClose={() => setIngresoModalCtx(null)}
          areaNombre={ingresoModalCtx.areaNombre}
          targetYear={ingresoModalCtx.targetYear}
          hitoColumns={hitoColumns.length > 0 ? hitoColumns : [{ index: 0, nombre: 'Hito' }]}
          submissions={docenteIngresoByKey[ingresoModalCtx.incomingKey] || []}
          seccionesDelGrado={ingresoModalCtx.seccionesDelGrado}
        />
      )}

      {isEspecialista && (
        <MisPropuestasModal
          isOpen={misPropuestasModalOpen}
          onClose={() => setMisPropuestasModalOpen(false)}
          ugelNombre={activeUgelDisplayName}
          currentUserDni={String(currentUserData?.dni || '')}
          propuestas={propuestasList}
          loading={loadingPropuestas}
          onWithdraw={handleWithdrawPropuesta}
        />
      )}

      {canEditHeroTitle && (
        <HeroTitlesByRoleModal
          isOpen={canEditHeroTitle && heroTitlesModalOpen}
          onClose={() => setHeroTitlesModalOpen(false)}
          heroTitles={heroTitles}
          isSaving={isSavingTabLabel}
          onSave={saveHeroTitles}
        />
      )}

      {!disableInternalTour && (
        <GestionEstrategicaSpotlightTour
          isOpen={isTourOpen}
          onClose={() => setIsTourOpen(false)}
          role={role}
          mode="matriz"
          canEditHeroTitle={canEditHeroTitle}
          hasSaveControls={rowsWithSpans.length > 0}
          hasHistorialBtn={Boolean(activeFodaDocId)}
        />
      )}
    </>
  );
};
