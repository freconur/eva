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
import { getGestionEstrategicaPalette } from '@/components/gestion-estrategica/gestionEstrategicaPalettes';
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
  RiSendPlaneLine,
  RiShieldCheckLine,
} from 'react-icons/ri';
import SegmentedFilterBar, { FilterItem } from '@/components/common/SegmentedFilterBar';
import {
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
import {
  applyFodaFieldChanges,
  buildCompactedRowsForSave,
  buildHitoColumnsWithVirtualMonths,
  computeFodaFieldDiffs,
  filterEffectiveGradosEntries,
  FODA_COLLECTION,
  FodaLastChangeMeta,
  FodaPropuesta,
  FodaVersionSnapshot,
  formatAuditDateTime,
  formatUserFullName,
  getDraftStorageScopeKey,
  getFodaDocScopeId,
  getValueAtPath,
  HISTORIAL_SUBCOLLECTION,
  HitoColumnBase,
  PROPUESTAS_COLLECTION,
  resolveHitoDisplayMeta,
  resolveUgelName,
  stripEmptyFodaRows,
  summarizeChanges,
} from '@/components/gestion-estrategica/ugelGovernanceUtils';
import {
  ArbolObjetivosCell,
  ArbolObjetivosData,
  ArbolProblemasCell,
  ArbolProblemasData,
  EMPTY_ARBOL_OBJETIVOS,
  EMPTY_ARBOL_PROBLEMAS,
} from '@/components/gestion-estrategica/ArbolesMatriz';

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
  onOpenTour?: () => void;
  tourStorageKey?: string;
  disableInternalTour?: boolean;
  onTourContextChange?: (context: DirectorMatrizFodaTourContext) => void;
}

export const DirectorMatrizFoda: React.FC<DirectorMatrizFodaProps> = ({
  role = 'director',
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
  const visibleTabs = isTerritorialRole
    ? ESPECIALISTA_GESTION_ESTRATEGICA_TAB_ORDER
    : GESTION_ESTRATEGICA_TAB_ORDER;
  const { currentUserData, categorias: contextCategorias } = useGlobalContext();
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
  const canEditHeroTitle = isAdminRole;

  const [selectedCampanaId, setSelectedCampanaId] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [campaignYear, setCampaignYear] = useState<number | null>(null);
  const [filterArea, setFilterArea] = useState<string>(() =>
    role === 'admin' ? '' : 'all'
  );
  const [filterUgel, setFilterUgel] = useState<string>(() =>
    role === 'admin' ? '' : 'all'
  );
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
  const pendingProyeccionStagesRef = useRef<PendingProyeccionStage[]>([]);
  const inFlightProyeccionRef = useRef<Promise<{
    rows: MatrizFodaRow[];
    hitoColumns: HitoColumn[];
  } | null> | null>(null);
  const activeScopeCacheKeyRef = useRef<string>('');
  const proySentinelRef = useRef<HTMLTableCellElement | null>(null);
  const tableScrollRef = useRef<HTMLDivElement | null>(null);
  const theadRef = useRef<HTMLTableSectionElement | null>(null);
  const [theadHeight, setTheadHeight] = useState<number>(0);

  const [fodaValues, setFodaValues] = useState<Record<string, FodaEntry>>({});
  const [savedFodaValues, setSavedFodaValues] = useState<Record<string, FodaEntry>>({});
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
  const [chartModalOpen, setChartModalOpen] = useState<boolean>(false);
  const [chartRowKey, setChartRowKey] = useState<string | null>(null);

  // Gobernanza UGEL / Aprobación DREP / Historial de versiones
  const [fodaVersion, setFodaVersion] = useState<number>(0);
  const [lastChangeMeta, setLastChangeMeta] = useState<FodaLastChangeMeta | null>(null);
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
  const hasPersistedFodaDocRef = useRef<boolean>(false);
  const lastSeenDocSigRef = useRef<string>('');
  savedFodaValuesRef.current = savedFodaValues;
  fodaValuesRef.current = fodaValues;
  hasPersistedFodaDocRef.current = hasPersistedFodaDoc;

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
      const resolveFromEntry = (entry?: Record<string, any>): string => {
        if (!entry) return '';
        const direct = entry[role];
        if (typeof direct === 'string' && direct.trim() !== '') return direct.trim();
        if (isTerritorialRole) {
          const espVal = entry.especialista;
          if (typeof espVal === 'string' && espVal.trim() !== '') return espVal.trim();
        }
        const fallback = entry[lookupRole];
        return typeof fallback === 'string' ? fallback.trim() : '';
      };

      const gcInd = resolveFromEntry(campInd.porGradoCategoria?.[gradoCatKey] as any);
      if (gcInd) return gcInd;

      const catInd = resolveFromEntry(campInd.porCategoria?.[areaKey] as any);
      if (catInd) return catInd;

      return resolveFromEntry(campInd as any);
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

    // Para DREP/Admin: no consumir lecturas ni Cloud Functions hasta elegir Área y UGEL/Regional
    if (isAdminRole && (!filterArea || !filterUgel)) {
      setRows([]);
      setEspecialistaRawStages([]);
      especialistaRawStagesRef.current = [];
      setHitoColumns([]);
      hitoColumnsRef.current = [];
      realHitosRef.current = [];
      pendingProyeccionStagesRef.current = [];
      setHasPendingProyeccionStages(false);
      return;
    }

    const dniStr = String(currentUserData.dni).trim();
    const adminAreaScope = isAdminRole ? filterArea : '';
    const regionKey = isAdminRole
      ? `_a${adminAreaScope}_u${filterUgel}`
      : isEspecialista
        ? `_r${currentUserData.region ?? ''}`
        : '';
    const campaignCacheKey = `${role}_${dniStr}${regionKey}_${selectedCampana.id}_${selectedYear}_c${contextCategorias.length}`;
    const allRegionalCacheKey = isAdminRole
      ? `${role}_${dniStr}_a${adminAreaScope}_uall_${selectedCampana.id}_${selectedYear}_c${contextCategorias.length}`
      : '';
    activeScopeCacheKeyRef.current = campaignCacheKey;
    if (forceRefresh) {
      campaignCacheRef.current.delete(campaignCacheKey);
      if (allRegionalCacheKey) {
        campaignCacheRef.current.delete(allRegionalCacheKey);
      }
    }

    setLoadingRows(true);
    try {
      let allBuilt: MatrizFodaRow[];
      let orderedHitos: HitoColumn[];
      let resolvedCampaignYear: number | null;
      let nextEspecialistaRaw: CompactEspecialistaStage[] = [];
      let nextPendingProyStages: PendingProyeccionStage[] = [];

      const cachedCampaign =
        campaignCacheRef.current.get(campaignCacheKey) ||
        (allRegionalCacheKey ? campaignCacheRef.current.get(allRegionalCacheKey) : undefined);
      if (cachedCampaign) {
        allBuilt = cachedCampaign.rows;
        const cachedReal = cachedCampaign.hitoColumns.filter((h) => !h.isVirtual);
        realHitosRef.current = cachedReal;
        orderedHitos = buildHitoColumnsWithVirtualMonths(
          cachedReal,
          selectedCampanaVirtualMonthsRef.current
        );
        resolvedCampaignYear = cachedCampaign.resolvedCampaignYear;
        nextEspecialistaRaw = cachedCampaign.especialistaRawStages || [];
        nextPendingProyStages = cachedCampaign.pendingProyeccionStages || [];
      } else {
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
        isAdminRole && adminAreaScope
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
            dniDirector: currentUserData.dni,
            dniDirectorPredecesor: currentUserData.dniDirectorPredecesor || '',
            forceRefresh,
            items: batchItems,
          });
          directorBatchData = resp?.data || null;
        }
      }

      const buildStagesFn = async (planned: {
        gradoCatKey: string;
        gradoPart: string;
        catPart: string;
        stagesToFetchNow: Array<{ etapa: any; originalIdx: number }>;
      }) => {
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
              detectedYears.push(parsedEvalYear);
            }

            const mesLabel = formatMesCorto(evalData.mesDelExamen);
            if (!globalHitosMap.has(stageIdx)) {
              globalHitosMap.set(stageIdx, {
                index: stageIdx,
                nombre: etapa.nombre || `Hito ${stageIdx + 1}`,
                codigo: etapa.codigo || '',
                mesLabel,
              });
            } else if (mesLabel && !globalHitosMap.get(stageIdx)?.mesLabel) {
              const existing = globalHitosMap.get(stageIdx)!;
              globalHitosMap.set(stageIdx, { ...existing, mesLabel });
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
                collectedEspStages.push({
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
                collectedEspStages.push({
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

            builtRows.push({
              rowKey: `${gradoCatKey}__${sec}`,
              gradoCatKey,
              areaKey: `${catPart || areaNombre}`,
              areaNombre,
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

      allBuilt = (await runWithConcurrencyLimit(plannedEntries, 3, buildStagesFn)).flat();
      allBuilt.sort((a, b) => {
        const areaCmp = a.areaNombre.localeCompare(b.areaNombre, 'es');
        if (areaCmp !== 0) return areaCmp;
        if (a.gradoOrder !== b.gradoOrder) return a.gradoOrder - b.gradoOrder;
        if (a.isGradoPromedio && !b.isGradoPromedio) return -1;
        if (!a.isGradoPromedio && b.isGradoPromedio) return 1;
        return a.seccion.localeCompare(b.seccion, 'es');
      });

      const realHitos = Array.from(globalHitosMap.values())
        .filter((h) => !h.isVirtual)
        .sort((a, b) => a.index - b.index);
      realHitosRef.current = realHitos;
      orderedHitos = buildHitoColumnsWithVirtualMonths(
        realHitos,
        selectedCampanaVirtualMonthsRef.current
      );
      resolvedCampaignYear =
        detectedYears.length > 0 ? Math.max(...detectedYears) : null;
      nextEspecialistaRaw = collectedEspStages;
      nextPendingProyStages = collectedPendingProy;

      campaignCacheRef.current.set(campaignCacheKey, {
        rows: allBuilt,
        especialistaRawStages: nextEspecialistaRaw,
        pendingProyeccionStages: nextPendingProyStages,
        hitoColumns: realHitos,
        resolvedCampaignYear,
      });
      }

      hitoColumnsRef.current = orderedHitos;
      especialistaRawStagesRef.current = nextEspecialistaRaw;
      pendingProyeccionStagesRef.current = nextPendingProyStages;
      setHasPendingProyeccionStages(nextPendingProyStages.length > 0);
      setHitoColumns(orderedHitos);
      setRows(allBuilt);
      setEspecialistaRawStages(nextEspecialistaRaw);
      setCampaignYear(resolvedCampaignYear);
      const fodaYear = resolvedCampaignYear ?? selectedYear;

      // Cargar FODA guardado para esta campaña y año vigente (compartido por UGEL para Especialista/DREP)
      const fodaDocId = getFodaDocScopeId({
        role,
        dni: currentUserData.dni,
        regionId: currentUserData.region,
        filterUgel,
        campanaId: selectedCampana.id,
        year: fodaYear,
      });
      const draftKey = getDraftStorageScopeKey({
        role,
        dni: currentUserData.dni,
        regionId: currentUserData.region,
        filterUgel,
        campanaId: selectedCampana.id,
        year: fodaYear,
      });
      draftReadyKeyRef.current = null;

      const fodaSnap = await getDoc(doc(db, FODA_COLLECTION, fodaDocId));
      const fodaData = fodaSnap.exists() ? fodaSnap.data() : null;
      const savedRows: Record<string, FodaEntry> = fodaData
        ? ((fodaData.rows || {}) as Record<string, FodaEntry>)
        : {};
      const loadedVersion = fodaData ? Number(fodaData.version || 1) : 0;
      const loadedMeta =
        (fodaData?.lastChangeMeta as FodaLastChangeMeta | undefined) || null;
      const loadedHasDoc = Boolean(
        fodaSnap.exists() && Object.keys(stripEmptyFodaRows(savedRows)).length > 0
      );
      lastSeenDocSigRef.current = JSON.stringify({
        exists: fodaSnap.exists(),
        version: loadedVersion,
        rows: stripEmptyFodaRows(savedRows),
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
    } catch (error) {
      console.error('Error al cargar Matriz FODA:', error);
      toast.error('No se pudieron cargar los resultados de la campaña');
    } finally {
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
    if (isAdminRole && (!filterArea || !filterUgel)) {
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
    filterArea,
    filterUgel,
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

        const dirDnis = new Set<string>([String(currentUserData.dni).trim()]);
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
              dniDirector: currentUserData.dni,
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

  // Calcular rowSpan para Área y Grado
  const rowsWithSpans = useMemo(() => {
    return filteredRows.map((row, index) => {
      const prevRow = index > 0 ? filteredRows[index - 1] : null;
      const showArea = !prevRow || prevRow.areaNombre !== row.areaNombre;
      const showGrado =
        showArea || !prevRow || prevRow.gradoLabel !== row.gradoLabel;

      let areaSpan = 0;
      if (showArea) {
        for (let i = index; i < filteredRows.length; i++) {
          if (filteredRows[i].areaNombre === row.areaNombre) areaSpan++;
          else break;
        }
      }

      let gradoSpan = 0;
      if (showGrado) {
        for (let i = index; i < filteredRows.length; i++) {
          if (
            filteredRows[i].areaNombre === row.areaNombre &&
            filteredRows[i].gradoLabel === row.gradoLabel
          ) {
            gradoSpan++;
          } else {
            break;
          }
        }
      }

      return { ...row, showArea, areaSpan, showGrado, gradoSpan };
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

  const handleMetaDirectorSeccionChange = (
    rowKey: string,
    seccionKey: string,
    hitoIndex: number,
    subField: 'cantidad' | 'porcentaje',
    value: string
  ) => {
    let autoCalculatedPorcentaje: string | undefined;
    if (!isDocente && subField === 'cantidad') {
      const targetRow = activeRows.find((r) => r.rowKey === rowKey);
      const counts = targetRow
        ? resolveDirectorStudentCounts(targetRow, effectiveRosterByGradoSeccion)
        : null;
      const totalBase =
        seccionKey === '__INSTITUCIONAL__'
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
      });
      window.localStorage.removeItem(draftKey);
    }
    toast.info('Borrador local descartado. Se restauraron los últimos datos guardados.');
  };

  const buildExportPayload = (
    overrideRows?: MatrizFodaRow[],
    overrideHitos?: HitoColumn[]
  ): ExportMatricesPayload => {
    const sourceRows = overrideRows || filteredRows;
    const sourceHitos = overrideHitos || hitoColumns;
    return {
      heroTitle,
      institucion: isAdminRole ? 'DREP - Consolidado Regional' : currentUserData?.institucion,
      campanaNombre: selectedCampana?.nombre || 'Campaña',
      year: effectiveYear,
      isDocente,
      isEspecialista: isTerritorialRole,
      territorioLabel: territorioShortLabel,
      tabLabels,
      palette,
      hitoColumns: sourceHitos.map((h, idx) => ({
        ...h,
        nombre: resolveHitoDisplayMeta(h, sourceHitos, idx).acronym,
      })),
      rows: sourceRows.map((row) => {
        const entry = fodaValues[row.rowKey] || EMPTY_FODA;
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
          areaNombre: row.areaNombre,
          etapaNombre: row.etapaNombre,
          indicador: getIndicadorForRow(row.gradoCatKey, row.areaKey),
          gradoText: row.isGradoPromedio || !row.seccion
            ? `${row.gradoLabel}`
            : `${row.gradoLabel} ${row.seccion}`,
          gradoLabel: row.gradoLabel,
          isGradoPromedio: row.isGradoPromedio,
          puntajeMaximo: row.puntajeMaximo,
          seccionesData: row.seccionesData,
          objetivo: entry.objetivo || '',
          fortalezas: entry.fortalezas || '',
          debilidades: entry.debilidades || '',
          amenazas: entry.amenazas || '',
          oportunidades: entry.oportunidades || '',
          arbolProblemas: {
            ...EMPTY_ARBOL_PROBLEMAS,
            ...(entry.arbolProblemas || {}),
          },
          arbolObjetivos: {
            ...EMPTY_ARBOL_OBJETIVOS,
            ...(entry.arbolObjetivos || {}),
          },
          matrizCame: entry.matrizCame || {},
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
          metasDirectorPorSeccion: entry.metasDirectorPorSeccion || {},
          proyeccionesPorHito: entry.proyeccionesPorHito || {},
          actividadesProximoAnio: entry.actividadesProximoAnio || '',
          accionEstrategica: entry.accionEstrategica || '',
          actividadesOperativas: entry.actividadesOperativas || '',
          cronogramaResponsable: entry.cronogramaResponsable || '',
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
    if (isAdminRole && (!filterArea || !filterUgel)) return null;
    return getFodaDocScopeId({
      role,
      dni: currentUserData.dni,
      regionId: currentUserData.region,
      filterUgel,
      campanaId: selectedCampana.id,
      year: effectiveYear,
    });
  }, [
    selectedCampana,
    currentUserData?.dni,
    currentUserData?.region,
    isAdminRole,
    filterArea,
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

  const inspectedCell = useMemo(() => {
    if (!activeInspector) return null;
    const chg = activeInspector.propuesta.changes[activeInspector.changeIndex];
    if (!chg) return null;
    return {
      cellKey: `${chg.rowKey}::${chg.path.join('.')}`,
      afterText: chg.afterText,
    };
  }, [activeInspector]);

  const navigateToProposalChange = useCallback(
    (prop: FodaPropuesta, changeIndex: number) => {
      const chg = prop.changes[changeIndex];
      if (!chg) return;
      const gradoCatPart = (chg.rowKey || '').split('__')[0] || '';
      const keyParts = gradoCatPart.split('_');
      const catIdFromKey = keyParts.length > 1 ? keyParts.slice(1).join('_') : '';
      const resolvedArea =
        (catIdFromKey ? getAreaName(catIdFromKey) : '') ||
        areaOptions.find((a) => chg.rowLabel?.startsWith(a)) ||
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

    const targetCellKey = `${chg.rowKey}::${chg.path.join('.')}`;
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
  }, [pendingFocusTarget, loadingRows, activeFodaDocId, activeTab, rowsWithSpans.length]);

  // Suscripción en tiempo real del documento oficial compartido por UGEL (Especialista / DREP)
  useEffect(() => {
    if (!isTerritorialRole || !activeFodaDocId) {
      return;
    }

    const docRef = doc(db, FODA_COLLECTION, activeFodaDocId);
    const unsubscribe = onSnapshot(
      docRef,
      (snap: any) => {
        if (!snap || typeof snap.exists !== 'function') return;
        const exists = Boolean(snap.exists());
        // Ignorar stubs vacíos iniciales sin metadata cuando aún no existe documento cargado
        if (!exists && !hasPersistedFodaDocRef.current && snap.metadata === undefined) {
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

        const prevSavedCleaned = stripEmptyFodaRows(savedFodaValuesRef.current);
        const currCleaned = stripEmptyFodaRows(fodaValuesRef.current);
        const userHasLocalEdits =
          JSON.stringify(currCleaned) !== JSON.stringify(prevSavedCleaned);

        setSavedFodaValues(incomingCleaned);
        setFodaVersion(incomingVersion);
        setLastChangeMeta(incomingMeta);
        setHasPersistedFodaDoc(Boolean(exists && Object.keys(incomingCleaned).length > 0));

        if (!userHasLocalEdits) {
          setFodaValues(incomingCleaned);
          setDraftRestored(false);
        } else {
          const localDiffs = computeFodaFieldDiffs(prevSavedCleaned, currCleaned);
          const merged = applyFodaFieldChanges(incomingCleaned, localDiffs) as Record<
            string,
            FodaEntry
          >;
          setFodaValues(merged);
        }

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

    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
  }, [isTerritorialRole, activeFodaDocId]);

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

  const pendingPropuestasCount = useMemo(
    () => propuestasList.filter((p) => p.estado === 'pendiente').length,
    [propuestasList]
  );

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

  const handleSaveFoda = async () => {
    if (savingLockRef.current || !currentUserData?.dni || !selectedCampana) return;
    const dniStr = String(currentUserData.dni).trim();
    if (!dniStr) return;
    const fullName = formatUserFullName(currentUserData);

    // Flujo Especialista: no sobrescribe la matriz oficial UGEL directamente; envía propuesta al DREP
    if (isEspecialista) {
      const rowLabelsMap: Record<string, string> = {};
      rows.forEach((r) => {
        rowLabelsMap[r.rowKey] = `${r.areaNombre} · ${r.gradoLabel}${
          r.seccion ? ` ${r.seccion}` : ''
        }`;
      });
      const changes = computeFodaFieldDiffs(savedFodaValues, fodaValues, rowLabelsMap);
      if (changes.length === 0) {
        toast.info('No hay cambios nuevos para enviar a revisión del DREP.');
        return;
      }

      savingLockRef.current = true;
      setSaving(true);
      try {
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
        // Mantener en pantalla la versión oficial vigente hasta que el DREP acepte
        setFodaValues(savedFodaValues);
        setDraftRestored(false);
        if (typeof window !== 'undefined') {
          const draftKey = getDraftStorageScopeKey({
            role,
            dni: dniStr,
            regionId: currentUserData.region,
            campanaId: selectedCampana.id,
            year: effectiveYear,
          });
          window.localStorage.removeItem(draftKey);
        }
        toast.success(
          'Cambios enviados a revisión del DREP. Se publicarán cuando el administrador los apruebe.'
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
      toast.info('Propuesta retirada.');
      return true;
    } catch (err) {
      console.error('Error al retirar propuesta:', err);
      toast.error('No se pudo retirar el envío.');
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
        value: filterArea,
        onChange: (val) => {
          setFilterArea(String(val));
          if (isAdminRole) setFilterDistrito('all');
        },
        placeholder: isAdminRole ? 'Selecciona un área...' : undefined,
        showSearch: areaOptions.length > 4,
        options: isAdminRole
          ? areaOptions.map((area) => ({
              value: area,
              label: area,
            }))
          : [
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
        disabled: !filterArea,
        onChange: (val) => {
          setFilterUgel(String(val));
          setFilterDistrito('all');
        },
        placeholder: filterArea ? 'Selecciona UGEL o Regional' : 'Elige un área primero',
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
    setFilterArea(isAdminRole ? '' : 'all');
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

  // Medir altura real del thead síncronamente tras montar/actualizar para que Row 1 nunca quede oculta debajo del thead
  const useIsomorphicLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect;

  useIsomorphicLayoutEffect(() => {
    const el = theadRef.current;
    if (!el) return;

    const updateHeight = () => {
      const rectHeight = el.getBoundingClientRect?.().height ?? 0;
      const h = Math.ceil(rectHeight > 0 ? rectHeight : el.offsetHeight);
      if (h > 0) {
        setTheadHeight((prev) => (prev !== h ? h : prev));
      }
    };

    updateHeight();
    if (typeof ResizeObserver === 'undefined') return;

    const ro = new ResizeObserver(() => {
      updateHeight();
    });
    ro.observe(el);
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

  // Asegurar que al cargar la matriz o cambiar de pestaña/filtro la primera fila inicie visible desde arriba
  useEffect(() => {
    if (loadingConfig || loadingRows || pendingFocusTarget) return;
    if (tableScrollRef.current) {
      tableScrollRef.current.scrollTop = 0;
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
                  {isEspecialista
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
                disabled={filteredRows.length === 0 || !!exportingFormat}
                className="min-h-[38px] px-3 py-1.5 rounded-xl border border-white/25 bg-white/15 hover:bg-white/25 text-white font-semibold text-xs sm:text-sm transition-all inline-flex items-center gap-2 disabled:opacity-50 backdrop-blur-sm"
                title="Exportar matrices a Excel, PDF o Word"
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
              disabled={loadingRows || (isAdminRole && (!filterArea || !filterUgel))}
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
              onSaveTabLabel={isAdminRole ? saveTabLabel : undefined}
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
            ) : isAdminRole && (!filterArea || !filterUgel) ? (
              <div className="p-10 text-center max-w-xl mx-auto">
                <div className="w-12 h-12 rounded-full bg-[var(--eva-50)] text-[var(--eva-600)] flex items-center justify-center mx-auto mb-3">
                  <RiCompass3Line className="text-2xl" />
                </div>
                <h2 className="text-lg font-bold text-slate-800">
                  {!filterArea
                    ? 'Paso 1: Selecciona un área para comenzar'
                    : 'Paso 2: Selecciona una UGEL o Regional'}
                </h2>
                <p className="text-sm text-slate-500 mt-1">
                  {!filterArea ? (
                    <>
                      Para optimizar lecturas en <strong>{selectedCampana?.nombre}</strong>, elige primero el <strong>Área</strong> en el filtro superior y luego selecciona una UGEL o <strong>Regional (Todas las UGELs)</strong>.
                    </>
                  ) : (
                    <>
                      Área seleccionada: <strong>{filterArea}</strong>. Ahora elige una UGEL específica o <strong>Regional (Todas las UGELs)</strong> en el filtro superior para cargar sus resultados.
                    </>
                  )}
                </p>
              </div>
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
                {/* Barra de estado de gobernanza UGEL / DREP */}
                {isTerritorialRole && (
                  <div className="px-5 py-2.5 bg-teal-50/70 border-b border-teal-200/70 flex flex-wrap items-center justify-between gap-2 text-xs text-teal-900 shrink-0">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="inline-flex items-center gap-1.5 font-bold text-teal-800">
                        <RiShieldCheckLine className="text-sm text-teal-600" />
                        <span>Ámbito: {activeUgelDisplayName}</span>
                      </span>
                      {fodaVersion > 0 ? (
                        <span className="px-2 py-0.5 rounded-full bg-white border border-teal-200 font-bold text-teal-800">
                          Versión oficial v{fodaVersion}
                        </span>
                      ) : (
                        <span className="text-slate-600">
                          Sin cambios publicados aún para esta UGEL
                        </span>
                      )}
                      {lastChangeMeta && (
                        <span className="text-slate-700">
                          <strong>Última publicación:</strong> {lastChangeMeta.autorNombre} (DNI{' '}
                          {lastChangeMeta.autorDni})
                          {lastChangeMeta.aprobadoPorNombre &&
                          lastChangeMeta.aprobadoPorDni !== lastChangeMeta.autorDni
                            ? ` · Aprobado por ${lastChangeMeta.aprobadoPorNombre}`
                            : ''}{' '}
                          · {formatAuditDateTime(lastChangeMeta.fechaIso)}
                        </span>
                      )}
                    </div>
                    {isEspecialista && (
                      <span className="text-[11px] font-medium text-teal-800/90">
                        Los cambios enviados pasan a revisión del DREP antes de publicarse en la matriz oficial.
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
                      Mostrando <strong>{rowsWithSpans.length}</strong>{' '}
                      {rowsWithSpans.length === 1 ? 'fila' : 'filas'} ·{' '}
                      <strong>{hitoColumns.length}</strong>{' '}
                      {hitoColumns.length === 1 ? 'hito' : 'hitos'} en{' '}
                      <strong>{selectedCampana?.nombre}</strong>
                    </span>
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

                    <button
                      type="button"
                      data-tour="tour-ge-save-btn"
                      onClick={handleSaveFoda}
                      disabled={saving || rows.length === 0}
                      aria-label={
                        isEspecialista
                          ? 'Enviar cambios a revisión (DREP)'
                          : 'Guardar Matriz FODA'
                      }
                      className={`relative group inline-flex items-center justify-center rounded-xl w-9 h-[34px] text-xs font-bold transition-colors duration-150 shadow-xs cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed ${
                        hasUnsavedChanges
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-200'
                          : 'bg-teal-600 hover:bg-teal-700 text-white'
                      }`}
                    >
                      {saving ? (
                        <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin shrink-0" />
                      ) : isEspecialista ? (
                        <RiSendPlaneLine className="text-base shrink-0" />
                      ) : (
                        <RiSave2Line className="text-base shrink-0" />
                      )}
                      <span
                        role="tooltip"
                        className="pointer-events-none absolute right-full mr-2 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-slate-900 text-white text-xs font-semibold whitespace-nowrap shadow-lg opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-all duration-150 z-40"
                      >
                        {saving
                          ? isEspecialista
                            ? 'Enviando...'
                            : 'Guardando...'
                          : isEspecialista
                            ? 'Enviar cambios a revisión (DREP)'
                            : 'Guardar Matriz FODA'}
                      </span>
                    </button>
                  </div>
                </div>

                <div
                  ref={tableScrollRef}
                  style={{
                    scrollPaddingTop: theadHeight > 0 ? `${theadHeight + 2}px` : undefined,
                  }}
                  className={
                    isFullscreen
                      ? `flex-1 overflow-auto ${theadHeight > 0 ? 'snap-y snap-proximity' : ''}`
                      : `max-h-[75vh] overflow-auto ${theadHeight > 0 ? 'snap-y snap-proximity' : ''}`
                  }
                >
                  <table className={`w-full border-collapse text-left ${tableMinWidthClass}`}>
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
                                  className={`py-2 px-3 border-r border-b border-slate-200 text-center ${palette.evalHeaderTh}`}
                                >
                                  Evaluación de cierre {effectiveYear}
                                </th>
                              )}
                              {visFoda && (
                                <>
                                  <th
                                    rowSpan={topRowSpan}
                                    className={`py-3 px-3 border-r border-slate-200 ${palette.fodaFortalezasTh}`}
                                  >
                                    Fortalezas
                                  </th>
                                  <th
                                    rowSpan={topRowSpan}
                                    className={`py-3 px-3 border-r border-slate-200 ${palette.fodaDebilidadesTh}`}
                                  >
                                    Debilidades
                                  </th>
                                  <th
                                    rowSpan={topRowSpan}
                                    className={`py-3 px-3 border-r border-slate-200 ${palette.fodaAmenazasTh}`}
                                  >
                                    Amenazas
                                  </th>
                                  <th
                                    rowSpan={topRowSpan}
                                    className={`py-3 px-3 border-r border-slate-200 ${palette.fodaOportunidadesTh}`}
                                  >
                                    Oportunidades
                                  </th>
                                </>
                              )}
                              {visArbolProblemas && (
                                <th
                                  rowSpan={topRowSpan}
                                  className={`py-3 px-3 border-r border-slate-200 text-center ${palette.arbolProblemasTh} min-w-[660px]`}
                                >
                                  Árbol de Problemas
                                </th>
                              )}
                              {visArbolObjetivos && (
                                <th
                                  rowSpan={topRowSpan}
                                  className={`py-3 px-3 border-r border-slate-200 text-center ${palette.arbolObjetivosTh} min-w-[660px]`}
                                >
                                  Árbol de Objetivos
                                </th>
                              )}
                              {visMatrizCame && (
                                <th
                                  rowSpan={topRowSpan}
                                  className={`py-3 px-3 border-r border-slate-200 text-center ${palette.matrizCameTh} min-w-[680px]`}
                                >
                                  Matriz CAME Puente (Cruce FODA y Árboles)
                                </th>
                              )}
                              {visProyeccion &&
                                (useDocenteProy ? (
                                  <>
                                    <th
                                      rowSpan={topRowSpan}
                                      className={`py-2.5 px-3 border-r border-slate-200 text-center w-36 ${palette.proyHeaderTh} leading-snug`}
                                    >
                                      Proyección por institución y sección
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
                                      className={`py-3 px-3 text-center w-32 ${palette.proyTendenciaTh}`}
                                    >
                                      Tendencia / Gráfico
                                    </th>
                                  </>
                                ) : (
                                  <>
                                    <th
                                      rowSpan={topRowSpan}
                                      className={`py-2.5 px-2 border-r border-slate-200 text-center w-[7.5rem] min-w-[7.5rem] ${palette.proyHeaderTh}`}
                                    >
                                      Sección
                                    </th>
                                    <th
                                      rowSpan={topRowSpan}
                                      className={`py-2.5 px-3 border-r border-slate-200 text-center w-44 ${palette.proyHeaderTh} leading-snug`}
                                    >
                                      {isTerritorialRole
                                        ? `Proyección por sección / ${isAdminRole && filterUgel === 'all' ? 'Regional' : 'UGEL'}`
                                        : 'Proyección por sección / institución'}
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
                                      className={`py-3 px-3 border-r border-slate-200 text-center min-w-[200px] ${palette.proyHeaderTh}`}
                                    >
                                      Acción estratégica
                                    </th>
                                    <th
                                      rowSpan={topRowSpan}
                                      className={`py-3 px-3 border-r border-slate-200 text-center min-w-[200px] ${palette.proyHeaderTh}`}
                                    >
                                      Actividades operativas
                                    </th>
                                    <th
                                      rowSpan={topRowSpan}
                                      className={`py-3 px-3 border-r border-slate-200 text-center min-w-[190px] ${palette.proyHeaderTh}`}
                                    >
                                      Cronograma / Responsable
                                    </th>
                                    <th
                                      rowSpan={topRowSpan}
                                      className={`py-3 px-3 text-center w-28 ${palette.proyTendenciaTh}`}
                                    >
                                      Tendencia / Gráfico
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
                                  return (
                                    <th
                                      key={`th-doc-hito-${hito.index}`}
                                      colSpan={2}
                                      className={`py-1.5 px-2 border-r border-b border-slate-200 text-center ${palette.proyHitoSubTh}`}
                                    >
                                      <div className="leading-tight whitespace-nowrap" title={fullTitle}>
                                        {acronym}
                                      </div>
                                      {hito.mesLabel && (
                                        <div className={`text-[10px] font-semibold ${palette.proyHitoMesText}`}>
                                          {hito.mesLabel}
                                        </div>
                                      )}
                                    </th>
                                  );
                                })
                              ) : (
                                <th
                                  colSpan={2}
                                  className={`py-1.5 px-2 border-r border-b border-slate-200 text-center ${palette.proyHitoSubTh}`}
                                >
                                  Hito
                                </th>
                              ))}
                          </tr>
                        )}
                        {(useDocenteProy || useDirectorProy) && (
                          <tr className={`${palette.proySubRowTh} border-b border-slate-200 text-[11px] font-extrabold`}>
                            {(hitoColumns.length > 0
                              ? hitoColumns
                              : [{ index: 0, nombre: 'Hito' }]
                            ).map((hito) => (
                              <React.Fragment key={`th-doc-sub-${hito.index}`}>
                                <th className="py-1.5 px-2 border-r border-slate-200 text-center w-14">
                                  N°
                                </th>
                                <th className="py-1.5 px-2 border-r border-slate-200 text-center w-16">
                                  %
                                </th>
                              </React.Fragment>
                            ))}
                          </tr>
                        )}
                      </>
                    );
                  })()}
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {rowsWithSpans.map((row) => {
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
                    const proyColSpan = 1 + hitosToRender.length * 2;
                    const proyGridCols = `9rem repeat(${hitosToRender.length}, 3.5rem 4rem)`;

                    return (
                      <tr
                        key={row.rowKey}
                        className={`align-top snap-start ${
                          row.isGradoPromedio
                            ? 'bg-indigo-50/30 hover:bg-indigo-50/50'
                            : 'hover:bg-slate-50/50'
                        }`}
                      >
                        {visProyeccion && (
                          <td
                            className={`sticky left-0 z-20 p-0 h-px border-r border-slate-200 align-top w-[200px] min-w-[200px] max-w-[200px] shadow-[inset_-1px_0_0_0_#e2e8f0] ${
                              row.isGradoPromedio ? 'bg-indigo-50' : palette.objetivoTd
                            }`}
                          >
                            <textarea
                              rows={4}
                              data-foda-cell={`${row.rowKey}::objetivo`}
                              value={entry.objetivo ?? ''}
                              onChange={(e) =>
                                handleFodaChange(row.rowKey, 'objetivo', e.target.value)
                              }
                              placeholder="Escribe el objetivo de aprendizaje..."
                              aria-label={`Objetivo para ${row.areaNombre} ${row.gradoLabel} ${row.seccion}`}
                              className={`w-full h-full min-h-[120px] block p-2.5 border-0 text-xs text-slate-700 placeholder-slate-400 leading-relaxed focus:outline-none focus:ring-2 focus:ring-inset ${palette.objetivoFocusRing} focus:bg-white resize-y ${
                                inspectedCell?.cellKey === `${row.rowKey}::objetivo`
                                  ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                                  : 'bg-transparent'
                              }`}
                            />
                            {inspectedCell?.cellKey === `${row.rowKey}::objetivo` &&
                              !(entry.objetivo ?? '').trim() && (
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
                        )}

                        <td
                          className={`sticky ${
                            visProyeccion ? 'left-[200px]' : 'left-0'
                          } z-20 py-3 px-3.5 border-r border-slate-200 text-xs text-slate-700 align-top w-[250px] min-w-[250px] max-w-[250px] shadow-[inset_-1px_0_0_0_#e2e8f0] ${
                            row.isGradoPromedio ? 'bg-indigo-50' : palette.indicadoresTd
                          }`}
                        >
                          <div
                            className="sticky"
                            style={{ top: theadHeight > 0 ? `${theadHeight + 12}px` : '0px' }}
                          >
                            <div className="mb-1.5 flex items-center gap-1.5 flex-wrap">
                              <span className="font-extrabold uppercase tracking-wide text-slate-900">
                                {row.areaNombre}:
                              </span>
                              {(() => {
                                const matchedIdx = hitoColumns.findIndex(
                                  (h) => h.nombre === row.etapaNombre
                                );
                                const matchedHito =
                                  matchedIdx >= 0
                                    ? hitoColumns[matchedIdx]
                                    : { index: 0, nombre: row.etapaNombre };
                                const effectiveIdx =
                                  matchedIdx >= 0
                                    ? matchedIdx
                                    : Math.max(0, hitoColumns.length - 1);
                                const { acronym, fullTitle } = resolveHitoDisplayMeta(
                                  matchedHito,
                                  hitoColumns,
                                  effectiveIdx
                                );
                                return (
                                  <span
                                    title={fullTitle}
                                    className="text-[10px] font-bold text-slate-500"
                                  >
                                    {acronym}
                                  </span>
                                );
                              })()}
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

                        <td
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
                              {row.isGradoPromedio || !row.seccion
                                ? `${row.gradoLabel}`
                                : `${row.gradoLabel} ${row.seccion}`}
                            </div>
                            {isDocente && !row.isGradoPromedio && (() => {
                              const docCounts = resolveDocenteStudentCounts(
                                row,
                                directorRosterByGradoSeccion
                              );
                              return (
                                <div
                                  data-testid={`doc-sec-counts-${row.rowKey}`}
                                  className="mt-1.5 flex flex-col items-center gap-0.5 text-[11px] leading-tight font-medium text-slate-600"
                                >
                                  <span className="whitespace-nowrap">
                                    Evaluados:{' '}
                                    <strong className="font-bold text-slate-800">
                                      {docCounts.evaluados}
                                    </strong>
                                  </span>
                                  <span className="whitespace-nowrap">
                                    Estudiantes:{' '}
                                    <strong className="font-bold text-slate-800">
                                      {docCounts.rosterTotal}
                                    </strong>
                                  </span>
                                </div>
                              );
                            })()}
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

                        {visFoda && (
                          <>
                            <td className="relative p-0 h-px border-r border-slate-200 align-top">
                              <textarea
                                rows={4}
                                data-foda-cell={`${row.rowKey}::fortalezas`}
                                value={entry.fortalezas}
                                onChange={(e) =>
                                  handleFodaChange(row.rowKey, 'fortalezas', e.target.value)
                                }
                                placeholder="Fortalezas internas..."
                                className={`w-full h-full min-h-[120px] min-w-[160px] block p-2.5 border-0 ${palette.fodaFortalezasTd} text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:bg-white resize-y ${
                                  inspectedCell?.cellKey === `${row.rowKey}::fortalezas`
                                    ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                                    : ''
                                }`}
                              />
                              {inspectedCell?.cellKey === `${row.rowKey}::fortalezas` &&
                                !(entry.fortalezas ?? '').trim() && (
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

                            <td className="relative p-0 h-px border-r border-slate-200 align-top">
                              <textarea
                                rows={4}
                                data-foda-cell={`${row.rowKey}::debilidades`}
                                value={entry.debilidades}
                                onChange={(e) =>
                                  handleFodaChange(row.rowKey, 'debilidades', e.target.value)
                                }
                                placeholder="Debilidades internas..."
                                className={`w-full h-full min-h-[120px] min-w-[160px] block p-2.5 border-0 ${palette.fodaDebilidadesTd} text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:bg-white resize-y ${
                                  inspectedCell?.cellKey === `${row.rowKey}::debilidades`
                                    ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                                    : ''
                                }`}
                              />
                              {inspectedCell?.cellKey === `${row.rowKey}::debilidades` &&
                                !(entry.debilidades ?? '').trim() && (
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

                            <td className="relative p-0 h-px border-r border-slate-200 align-top">
                              <textarea
                                rows={4}
                                data-foda-cell={`${row.rowKey}::amenazas`}
                                value={entry.amenazas}
                                onChange={(e) =>
                                  handleFodaChange(row.rowKey, 'amenazas', e.target.value)
                                }
                                placeholder="Amenazas externas..."
                                className={`w-full h-full min-h-[120px] min-w-[160px] block p-2.5 border-0 ${palette.fodaAmenazasTd} text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:bg-white resize-y ${
                                  inspectedCell?.cellKey === `${row.rowKey}::amenazas`
                                    ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                                    : ''
                                }`}
                              />
                              {inspectedCell?.cellKey === `${row.rowKey}::amenazas` &&
                                !(entry.amenazas ?? '').trim() && (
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

                            <td className="relative p-0 h-px border-r border-slate-200 align-top">
                              <textarea
                                rows={4}
                                data-foda-cell={`${row.rowKey}::oportunidades`}
                                value={entry.oportunidades}
                                onChange={(e) =>
                                  handleFodaChange(row.rowKey, 'oportunidades', e.target.value)
                                }
                                placeholder="Oportunidades externas..."
                                className={`w-full h-full min-h-[120px] min-w-[160px] block p-2.5 border-0 ${palette.fodaOportunidadesTd} text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset focus:bg-white resize-y ${
                                  inspectedCell?.cellKey === `${row.rowKey}::oportunidades`
                                    ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                                    : ''
                                }`}
                              />
                              {inspectedCell?.cellKey === `${row.rowKey}::oportunidades` &&
                                !(entry.oportunidades ?? '').trim() && (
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
                          </>
                        )}

                        {visArbolProblemas && (
                          <td className="p-0 border-r border-slate-200 align-top bg-white">
                            <ArbolProblemasCell
                              value={entry.arbolProblemas}
                              rowKey={row.rowKey}
                              onChangeByRow={handleArbolProblemasChange}
                              idPrefix={`${row.areaNombre} ${row.gradoLabel} ${row.seccion}`}
                              inspectedCell={inspectedCell}
                              colors={palette.treeProblemas}
                            />
                          </td>
                        )}

                        {visArbolObjetivos && (
                          <td className="p-0 border-r border-slate-200 align-top bg-white">
                            <ArbolObjetivosCell
                              value={entry.arbolObjetivos}
                              rowKey={row.rowKey}
                              onChangeByRow={handleArbolObjetivosChange}
                              idPrefix={`${row.areaNombre} ${row.gradoLabel} ${row.seccion}`}
                              inspectedCell={inspectedCell}
                              colors={palette.treeObjetivos}
                            />
                          </td>
                        )}

                        {visMatrizCame && (
                          <td className="p-0 border-r border-slate-200 align-top bg-white">
                            <MatrizCameCell
                              value={entry.matrizCame}
                              insumosSource={entry}
                              rowKey={row.rowKey}
                              onChangeByRow={handleMatrizCameChange}
                              idPrefix={`${row.areaNombre} ${row.gradoLabel}`}
                              focusRingClass={palette.objetivoFocusRing}
                              inspectedCell={inspectedCell}
                            />
                          </td>
                        )}

                        {visProyeccion &&
                          (useDocenteProy ? (
                            <>
                              <td
                                colSpan={proyColSpan}
                                className="p-0 h-px border-r border-slate-200 align-top"
                              >
                                <div className="flex flex-col h-full divide-y divide-slate-200">
                                  {/* Fila año vigente */}
                                  <div
                                    className="grid divide-x divide-slate-200 shrink-0"
                                    style={{ gridTemplateColumns: proyGridCols }}
                                  >
                                    <div className={`py-2 px-3 font-bold text-slate-800 text-xs flex items-center ${palette.proyYear1Bg}`}>
                                      {effectiveYear}
                                    </div>
                                    {hitosToRender.map((hito) => {
                                      const stat = row.hitos[hito.index];
                                      return (
                                        <React.Fragment
                                          key={`doc-y1-${row.rowKey}-${hito.index}`}
                                        >
                                          <div className="py-2 px-2 text-center text-xs font-extrabold text-slate-800 flex items-center justify-center">
                                            {stat ? stat.satisfactorioCount ?? 0 : '—'}
                                          </div>
                                          <div className="py-2 px-2 text-center text-xs font-bold text-slate-700 flex items-center justify-center">
                                            {stat ? `${stat.satisfactorioPct ?? 0}%` : '—'}
                                          </div>
                                        </React.Fragment>
                                      );
                                    })}
                                  </div>

                                  {/* Fila próximo año (metas) */}
                                  <div
                                    className="grid divide-x divide-slate-200 shrink-0"
                                    style={{ gridTemplateColumns: proyGridCols }}
                                  >
                                    <div className={`py-2 px-3 font-bold ${palette.proyYear2Text} text-xs flex items-center ${palette.proyYear2Bg}`}>
                                      {effectiveYear + 1}
                                    </div>
                                    {hitosToRender.map((hito) => {
                                      const meta = entry.metasProximoAnio?.[hito.index] || {
                                        cantidad: '',
                                        porcentaje: '',
                                      };
                                      return (
                                        <React.Fragment
                                          key={`doc-y2-${row.rowKey}-${hito.index}`}
                                        >
                                          <div className="p-1.5 flex items-center justify-center">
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
                                              className={`w-12 mx-auto block px-1 py-1 rounded-lg border ${palette.proyInputClass} bg-white text-center text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2`}
                                            />
                                          </div>
                                          <div className="p-1.5 flex items-center justify-center">
                                            <input
                                              type="number"
                                              min={0}
                                              max={100}
                                              value={meta.porcentaje ?? ''}
                                              onChange={(e) =>
                                                handleMetaProximoAnioChange(
                                                  row.rowKey,
                                                  hito.index,
                                                  'porcentaje',
                                                  e.target.value
                                                )
                                              }
                                              placeholder="%"
                                              aria-label={`Meta % ${effectiveYear + 1} ${hito.nombre} ${row.areaNombre} ${row.gradoLabel} ${row.seccion}`}
                                              className={`w-12 mx-auto block px-1 py-1 rounded-lg border ${palette.proyInputClass} bg-white text-center text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2`}
                                            />
                                          </div>
                                        </React.Fragment>
                                      );
                                    })}
                                  </div>

                                  {/* Actividades a implementar */}
                                  <div className={`flex-1 flex flex-col p-2.5 ${palette.proyActividadesBg}`}>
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

                              <td className={`py-2.5 px-2.5 text-center align-middle ${palette.proyTendenciaTd}`}>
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
                                    onClick={() => {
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
                            </>
                          ) : (
                            <>
                              {(() => {
                                const seccionesList = row.seccionesData || [];
                                const gradoNumMatch = parseInt(row.gradoLabel, 10);
                                const nextGradoSuffix =
                                  Number.isFinite(gradoNumMatch) && gradoNumMatch > 0 && gradoNumMatch < 6
                                    ? ` (${gradoNumMatch + 1}°)`
                                    : '';
                                const dirProyColSpan = 2 + hitosToRender.length * 2;
                                const dirRowGridCols = `11rem repeat(${hitosToRender.length}, 3.5rem 4rem)`;
                                const secGridColClass = 'grid-cols-[7.5rem_1fr]';
                                const directorCounts = resolveDirectorStudentCounts(
                                  row,
                                  effectiveRosterByGradoSeccion
                                );
                                const showEstudiantesInSection =
                                  isDirectorRole || territorialRosterBuckets.length > 0;

                                return (
                                  <td
                                    colSpan={dirProyColSpan}
                                    className="p-0 h-px border-r border-slate-200 align-top"
                                  >
                                    <div className="flex flex-col h-full divide-y divide-slate-200">
                                      {seccionesList.map((secItem) => {
                                        const secCounts = directorCounts?.bySeccion[secItem.seccion];
                                        return (
                                        <div
                                          key={`dir-sec-${row.rowKey}-${secItem.seccion}`}
                                          className={`grid ${secGridColClass} divide-x divide-slate-200`}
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
                                          </div>
                                          <div className="divide-y divide-slate-200">
                                            {/* Año vigente (resultados reales por sección) */}
                                            <div
                                              className="grid divide-x divide-slate-200"
                                              style={{ gridTemplateColumns: dirRowGridCols }}
                                            >
                                              <div className={`py-2 px-2.5 font-bold text-slate-800 text-xs flex items-center ${palette.proyYear1Bg}`}>
                                                {effectiveYear} ({row.gradoLabel})
                                              </div>
                                              {hitosToRender.map((hito) => {
                                                const stat = secItem.hitos[hito.index];
                                                return (
                                                  <React.Fragment
                                                    key={`dir-y1-${row.rowKey}-${secItem.seccion}-${hito.index}`}
                                                  >
                                                    <div className="py-2 px-1.5 text-center text-xs font-extrabold text-slate-800 flex items-center justify-center">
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
                                                    <div className="py-2 px-1.5 text-center text-xs font-bold text-slate-700 flex items-center justify-center">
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
                                              className="grid divide-x divide-slate-200"
                                              style={{ gridTemplateColumns: dirRowGridCols }}
                                            >
                                              <div className={`py-1.5 px-2.5 font-bold ${palette.proyYear2Text} text-xs flex items-center ${palette.proyYear2Bg}`}>
                                                {effectiveYear + 1}{nextGradoSuffix}
                                              </div>
                                              {hitosToRender.map((hito) => {
                                                const secMeta =
                                                  entry.metasDirectorPorSeccion?.[secItem.seccion]?.[
                                                    hito.index
                                                  ] || {};
                                                return (
                                                  <React.Fragment
                                                    key={`dir-y2-${row.rowKey}-${secItem.seccion}-${hito.index}`}
                                                  >
                                                    <div className="p-1 flex items-center justify-center">
                                                      <input
                                                        type="number"
                                                        min={0}
                                                        data-foda-cell={`${row.rowKey}::metasDirectorPorSeccion.${secItem.seccion}.${hito.index}.cantidad`}
                                                        value={secMeta.cantidad ?? ''}
                                                        onChange={(e) =>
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
                                                        className={`w-12 mx-auto block px-1 py-1 rounded-lg border ${palette.proyInputClass} bg-white text-center text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2`}
                                                      />
                                                    </div>
                                                    <div className="p-1 flex items-center justify-center">
                                                      <input
                                                        type="number"
                                                        min={0}
                                                        max={100}
                                                        data-foda-cell={`${row.rowKey}::metasDirectorPorSeccion.${secItem.seccion}.${hito.index}.porcentaje`}
                                                        value={secMeta.porcentaje ?? ''}
                                                        onChange={(e) =>
                                                          handleMetaDirectorSeccionChange(
                                                            row.rowKey,
                                                            secItem.seccion,
                                                            hito.index,
                                                            'porcentaje',
                                                            e.target.value
                                                          )
                                                        }
                                                        placeholder="%"
                                                        aria-label={`Meta % ${effectiveYear + 1} ${row.gradoLabel} ${secItem.seccion} ${hito.nombre}`}
                                                        className={`w-12 mx-auto block px-1 py-1 rounded-lg border ${palette.proyInputClass} bg-white text-center text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2`}
                                                      />
                                                    </div>
                                                  </React.Fragment>
                                                );
                                              })}
                                            </div>
                                          </div>
                                        </div>
                                        );
                                      })}

                                      {/* Fila Proy. (Institucional / UGEL Consolidado del grado) */}
                                      <div className={`grid ${secGridColClass} divide-x divide-slate-200`}>
                                        <div
                                          className={`flex flex-col items-center justify-center gap-1 px-2 py-2 text-center ${palette.proyYear2Bg}`}
                                          title={
                                            isTerritorialRole
                                              ? `Consolidado ${territorioShortLabel} del grado`
                                              : 'Proyección consolidada institucional del grado'
                                          }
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
                                        <div className="divide-y divide-slate-200">
                                          <div
                                            className={`grid divide-x divide-slate-200 ${palette.proyYear2Bg}`}
                                            style={{ gridTemplateColumns: dirRowGridCols }}
                                          >
                                            <div className="py-2 px-2.5 font-extrabold text-slate-800 text-[11px] flex items-center">
                                              {isTerritorialRole
                                                ? `${territorioShortLabel} ${effectiveYear} (${row.gradoLabel})`
                                                : `Institución al ${effectiveYear} (${row.gradoLabel})`}
                                            </div>
                                            {hitosToRender.map((hito) => {
                                              const stat = row.hitos[hito.index];
                                              return (
                                                <React.Fragment
                                                  key={`dir-inst-y1-${row.rowKey}-${hito.index}`}
                                                >
                                                  <div className="py-2 px-1.5 text-center text-xs font-extrabold text-slate-900 flex items-center justify-center">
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
                                                  <div className="py-2 px-1.5 text-center text-xs font-extrabold text-slate-800 flex items-center justify-center">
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
                                            className={`grid divide-x divide-slate-200 ${palette.proyYear2Bg}`}
                                            style={{ gridTemplateColumns: dirRowGridCols }}
                                          >
                                            <div className={`py-1.5 px-2.5 font-extrabold ${palette.proyYear2Text} text-[11px] flex items-center`}>
                                              {isTerritorialRole
                                                ? `${territorioShortLabel} ${effectiveYear + 1}${nextGradoSuffix}`
                                                : `Institución al ${effectiveYear + 1}${nextGradoSuffix}`}
                                            </div>
                                            {hitosToRender.map((hito) => {
                                              const instMeta =
                                                entry.metasDirectorPorSeccion?.['__INSTITUCIONAL__']?.[
                                                  hito.index
                                                ] || {};
                                              const autoSumN = seccionesList.reduce((acc, s) => {
                                                const v = Number(
                                                  entry.metasDirectorPorSeccion?.[s.seccion]?.[
                                                    hito.index
                                                  ]?.cantidad
                                                );
                                                return Number.isFinite(v) && v > 0 ? acc + v : acc;
                                              }, 0);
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
                                                  <div className="p-1 flex items-center justify-center">
                                                    <input
                                                      type="number"
                                                      min={0}
                                                      data-foda-cell={`${row.rowKey}::metasDirectorPorSeccion.__INSTITUCIONAL__.${hito.index}.cantidad`}
                                                      value={instMeta.cantidad ?? ''}
                                                      onChange={(e) =>
                                                        handleMetaDirectorSeccionChange(
                                                          row.rowKey,
                                                          '__INSTITUCIONAL__',
                                                          hito.index,
                                                          'cantidad',
                                                          e.target.value
                                                        )
                                                      }
                                                      placeholder={autoSumN > 0 ? String(autoSumN) : 'N°'}
                                                      aria-label={`Meta N° Institucional ${effectiveYear + 1} ${row.gradoLabel} ${hito.nombre}`}
                                                      className={`w-12 mx-auto block px-1 py-1 rounded-lg border ${palette.proyInputClass} bg-white text-center text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2`}
                                                    />
                                                  </div>
                                                  <div className="p-1 flex items-center justify-center">
                                                    <input
                                                      type="number"
                                                      min={0}
                                                      max={100}
                                                      data-foda-cell={`${row.rowKey}::metasDirectorPorSeccion.__INSTITUCIONAL__.${hito.index}.porcentaje`}
                                                      value={instMeta.porcentaje ?? ''}
                                                      onChange={(e) =>
                                                        handleMetaDirectorSeccionChange(
                                                          row.rowKey,
                                                          '__INSTITUCIONAL__',
                                                          hito.index,
                                                          'porcentaje',
                                                          e.target.value
                                                        )
                                                      }
                                                      placeholder={autoSumPct || '%'}
                                                      aria-label={`Meta % Institucional ${effectiveYear + 1} ${row.gradoLabel} ${hito.nombre}`}
                                                      className={`w-12 mx-auto block px-1 py-1 rounded-lg border ${palette.proyInputClass} bg-white text-center text-xs font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2`}
                                                    />
                                                  </div>
                                                </React.Fragment>
                                              );
                                            })}
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  </td>
                                );
                              })()}

                              <td className="relative p-0 h-px border-r border-slate-200 align-top">
                                <textarea
                                  rows={4}
                                  data-foda-cell={`${row.rowKey}::accionEstrategica`}
                                  value={entry.accionEstrategica ?? ''}
                                  onChange={(e) =>
                                    handleFodaChange(
                                      row.rowKey,
                                      'accionEstrategica',
                                      e.target.value
                                    )
                                  }
                                  placeholder="Acción estratégica..."
                                  aria-label={`Acción estratégica para ${row.areaNombre} ${row.gradoLabel}`}
                                  className={`w-full h-full min-h-[120px] min-w-[190px] block p-2.5 border-0 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset ${palette.objetivoFocusRing} resize-y ${
                                    inspectedCell?.cellKey === `${row.rowKey}::accionEstrategica`
                                      ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                                      : 'bg-white'
                                  }`}
                                />
                                {inspectedCell?.cellKey === `${row.rowKey}::accionEstrategica` &&
                                  !(entry.accionEstrategica ?? '').trim() && (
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

                              <td className="relative p-0 h-px border-r border-slate-200 align-top">
                                <textarea
                                  rows={4}
                                  data-foda-cell={`${row.rowKey}::actividadesOperativas`}
                                  value={entry.actividadesOperativas ?? ''}
                                  onChange={(e) =>
                                    handleFodaChange(
                                      row.rowKey,
                                      'actividadesOperativas',
                                      e.target.value
                                    )
                                  }
                                  placeholder="Actividades operativas..."
                                  aria-label={`Actividades operativas para ${row.areaNombre} ${row.gradoLabel}`}
                                  className={`w-full h-full min-h-[120px] min-w-[190px] block p-2.5 border-0 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset ${palette.objetivoFocusRing} resize-y ${
                                    inspectedCell?.cellKey === `${row.rowKey}::actividadesOperativas`
                                      ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                                      : 'bg-white'
                                  }`}
                                />
                                {inspectedCell?.cellKey === `${row.rowKey}::actividadesOperativas` &&
                                  !(entry.actividadesOperativas ?? '').trim() && (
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

                              <td className="relative p-0 h-px border-r border-slate-200 align-top">
                                <textarea
                                  rows={4}
                                  data-foda-cell={`${row.rowKey}::cronogramaResponsable`}
                                  value={entry.cronogramaResponsable ?? ''}
                                  onChange={(e) =>
                                    handleFodaChange(
                                      row.rowKey,
                                      'cronogramaResponsable',
                                      e.target.value
                                    )
                                  }
                                  placeholder="Cronograma y responsable..."
                                  aria-label={`Cronograma y responsable para ${row.areaNombre} ${row.gradoLabel}`}
                                  className={`w-full h-full min-h-[120px] min-w-[180px] block p-2.5 border-0 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset ${palette.objetivoFocusRing} resize-y ${
                                    inspectedCell?.cellKey === `${row.rowKey}::cronogramaResponsable`
                                      ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                                      : 'bg-white'
                                  }`}
                                />
                                {inspectedCell?.cellKey === `${row.rowKey}::cronogramaResponsable` &&
                                  !(entry.cronogramaResponsable ?? '').trim() && (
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

                              <td className={`py-2.5 px-2.5 text-center align-middle ${palette.proyTendenciaTd}`}>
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
                            </>
                          ))}
                      </tr>
                    );
                  })}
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
          fodaValuesByRow={fodaValues}
          effectiveYear={effectiveYear}
          campanaNombre={selectedCampana?.nombre}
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
          isOpen={heroTitlesModalOpen}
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
