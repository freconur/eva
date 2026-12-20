import { deleteField } from 'firebase/firestore';
import {
  ArbolObjetivosData,
  ArbolProblemasData,
} from '@/components/gestion-estrategica/ArbolesMatriz';
import {
  CameAxisEntry,
  CameAxisKey,
  MatrizCameData,
} from '@/components/gestion-estrategica/MatrizCameCell';
import { gradosDeColegio, regiones, regionTexto } from '@/fuctions/regiones';

export const VIRTUAL_HITO_INDEX_OFFSET = 101;
export const MAYO_VIRTUAL_HITO_INDEX = VIRTUAL_HITO_INDEX_OFFSET + 4; // 105
export const GLOBAL_FODA_ROW_KEY = 'GLOBAL_CAMPANA';
export const LEGACY_GLOBAL_FODA_ROW_KEY = '__GLOBAL_CAMPANA__';
export const INSTITUCIONAL_META_KEY = 'INSTITUCIONAL_CONSOLIDADO';
export const LEGACY_INSTITUCIONAL_META_KEY = '__INSTITUCIONAL__';
export const GLOBAL_FODA_ROW_LABEL = 'Campaña completa · Todas las áreas y grados';

const FIRESTORE_RESERVED_KEY_REGEX = /^__.*__$/;

/**
 * Convierte claves reservadas de Firestore (`__...__`) heredadas (ej. `__INSTITUCIONAL__`,
 * `__GLOBAL_CAMPANA__`) en claves equivalentes válidas para `setDoc()` / `updateDoc()`.
 */
export const normalizeFirestoreFieldKey = (key: string): string => {
  const raw = String(key ?? '');
  if (raw === LEGACY_GLOBAL_FODA_ROW_KEY) return GLOBAL_FODA_ROW_KEY;
  if (raw === LEGACY_INSTITUCIONAL_META_KEY) return INSTITUCIONAL_META_KEY;
  if (FIRESTORE_RESERVED_KEY_REGEX.test(raw)) {
    const stripped = raw.replace(/^__+/, '').replace(/__+$/, '');
    return stripped || 'KEY_SANITIZADA';
  }
  return raw;
};
export const AREA_NIVEL_ACTION_ROW_PREFIX = '__AREA_NIVEL__';
export const AREA_ACTION_ROW_PREFIX = '__AREA_ACCION__';
export const AREA_OBJETIVO_ROW_PREFIX = '__AREA_OBJ__';
export const AREA_FODA_ROW_PREFIX = '__AREA_FODA__';
export const INGRESO_PRIMER_GRADO_ROW_PREFIX = 'INGRESO_1_';

export const buildIngresoPrimerGradoRowKey = (
  areaKey: string,
  nivelKey: string,
  targetYear: number
): string => `${INGRESO_PRIMER_GRADO_ROW_PREFIX}${areaKey}__${nivelKey}__${targetYear}`;

export interface RowNivelInfo {
  nivelId: 0 | 1 | 2 | null;
  nivelKey: string;
  nivelLabel: string;
  nivelOrder: number;
}

const NIVEL_LABEL_BY_ID: Record<0 | 1 | 2, string> = {
  0: 'Inicial',
  1: 'Primaria',
  2: 'Secundaria',
};

/**
 * Resuelve el nivel educativo (Inicial = 0, Primaria = 1, Secundaria = 2)
 * a partir del campo explícito `nivel` de la evaluación o del catálogo `gradosDeColegio`.
 */
export const resolveRowNivelInfo = (
  gradoNum?: number | null,
  evalNivel?: unknown
): RowNivelInfo => {
  const rawNivel = Array.isArray(evalNivel) ? evalNivel[0] : evalNivel;
  if (rawNivel !== undefined && rawNivel !== null && String(rawNivel).trim() !== '') {
    const parsed = Number(rawNivel);
    if (parsed === 0 || parsed === 1 || parsed === 2) {
      return {
        nivelId: parsed,
        nivelKey: `nivel_${parsed}`,
        nivelLabel: NIVEL_LABEL_BY_ID[parsed],
        nivelOrder: parsed,
      };
    }
  }

  const parsedGrado = Number(gradoNum);
  if (Number.isFinite(parsedGrado) && parsedGrado > 0) {
    const matched = gradosDeColegio.find((g) => g.id === parsedGrado);
    if (matched && (matched.nivel === 0 || matched.nivel === 1 || matched.nivel === 2)) {
      const nivelId = matched.nivel as 0 | 1 | 2;
      return {
        nivelId,
        nivelKey: `nivel_${nivelId}`,
        nivelLabel: NIVEL_LABEL_BY_ID[nivelId],
        nivelOrder: nivelId,
      };
    }
  }

  return {
    nivelId: null,
    nivelKey: 'nivel_general',
    nivelLabel: 'General',
    nivelOrder: 9,
  };
};

export const buildAreaNivelActionRowKey = (
  areaKey: string,
  nivelKey: string
): string => `${AREA_NIVEL_ACTION_ROW_PREFIX}${areaKey}__${nivelKey}`;

export const buildAreaActionRowKey = (areaKey: string): string =>
  `${AREA_ACTION_ROW_PREFIX}${areaKey}`;

export const buildAreaObjetivoRowKey = (areaKey: string): string =>
  `${AREA_OBJETIVO_ROW_PREFIX}${areaKey}`;

export const buildAreaFodaRowKey = (areaKey: string): string =>
  `${AREA_FODA_ROW_PREFIX}${areaKey}`;

export interface HitoColumnBase {
  index: number;
  nombre: string;
  codigo?: string;
  mesLabel?: string;
  isVirtual?: boolean;
}

export interface MesProyeccionInfo {
  mesIndex: number; // 0..11 (Ene..Dic)
  corto: string;
  largo: string;
  virtualIndex: number; // 101..112
}

export const MESES_PROYECCION_CATALOGO: MesProyeccionInfo[] = [
  { mesIndex: 0, corto: 'Ene', largo: 'Enero', virtualIndex: VIRTUAL_HITO_INDEX_OFFSET + 0 },
  { mesIndex: 1, corto: 'Feb', largo: 'Febrero', virtualIndex: VIRTUAL_HITO_INDEX_OFFSET + 1 },
  { mesIndex: 2, corto: 'Mar', largo: 'Marzo', virtualIndex: VIRTUAL_HITO_INDEX_OFFSET + 2 },
  { mesIndex: 3, corto: 'Abr', largo: 'Abril', virtualIndex: VIRTUAL_HITO_INDEX_OFFSET + 3 },
  { mesIndex: 4, corto: 'May', largo: 'Mayo', virtualIndex: VIRTUAL_HITO_INDEX_OFFSET + 4 },
  { mesIndex: 5, corto: 'Jun', largo: 'Junio', virtualIndex: VIRTUAL_HITO_INDEX_OFFSET + 5 },
  { mesIndex: 6, corto: 'Jul', largo: 'Julio', virtualIndex: VIRTUAL_HITO_INDEX_OFFSET + 6 },
  { mesIndex: 7, corto: 'Ago', largo: 'Agosto', virtualIndex: VIRTUAL_HITO_INDEX_OFFSET + 7 },
  { mesIndex: 8, corto: 'Set', largo: 'Setiembre', virtualIndex: VIRTUAL_HITO_INDEX_OFFSET + 8 },
  { mesIndex: 9, corto: 'Oct', largo: 'Octubre', virtualIndex: VIRTUAL_HITO_INDEX_OFFSET + 9 },
  { mesIndex: 10, corto: 'Nov', largo: 'Noviembre', virtualIndex: VIRTUAL_HITO_INDEX_OFFSET + 10 },
  { mesIndex: 11, corto: 'Dic', largo: 'Diciembre', virtualIndex: VIRTUAL_HITO_INDEX_OFFSET + 11 },
];

export const getVirtualHitoIndexForMonth = (mesIndex: number): number =>
  VIRTUAL_HITO_INDEX_OFFSET + mesIndex;

const MES_ORDER_MAP: Record<string, number> = {
  ene: 0,
  feb: 1,
  mar: 2,
  abr: 3,
  may: 4,
  jun: 5,
  jul: 6,
  ago: 7,
  set: 8,
  sep: 8,
  oct: 9,
  nov: 10,
  dic: 11,
};

export const getMesOrderIndex = (mesLabel?: string): number | null => {
  if (!mesLabel) return null;
  const key = mesLabel.trim().toLowerCase().slice(0, 3);
  return Object.prototype.hasOwnProperty.call(MES_ORDER_MAP, key)
    ? MES_ORDER_MAP[key]
    : null;
};

/**
 * Normaliza mesDelExamen (0-11 o 12 legado) a índice 0..11 o null si es inválido.
 */
export const normalizeEvalMonthToIndex = (rawMes: unknown): number | null => {
  if (rawMes === undefined || rawMes === null || String(rawMes).trim() === '') return null;
  const m = Number(rawMes);
  if (!Number.isFinite(m)) return null;
  const truncated = Math.trunc(m);
  if (truncated >= 0 && truncated <= 11) return truncated;
  if (truncated === 12) return 11;
  return null;
};

const isEdiStage = (hito: HitoColumnBase): boolean => {
  if (hito.isVirtual) return false;
  const rawCode = (hito.codigo || '').trim().toUpperCase();
  if (rawCode === 'EDI') return true;
  const baseNombre = (hito.nombre || '').trim();
  return /evaluaci[oó]n\s+diagn[oó]stica/i.test(baseNombre);
};

const isProgressiveStage = (
  hito: HitoColumnBase,
  allHitos: HitoColumnBase[],
  posIdx: number
): boolean => {
  if (hito.isVirtual) return true;
  const realHitos = allHitos.filter((h) => !h.isVirtual);
  const lastRealHito = realHitos.length > 1 ? realHitos[realHitos.length - 1] : null;
  if (lastRealHito && hito.index === lastRealHito.index) return false;
  if (isEdiStage(hito)) return false;
  const rawCode = (hito.codigo || '').trim();
  const baseNombre = (hito.nombre || '').trim();
  if (/^ep\d*$/i.test(rawCode) || /evaluaci[oó]n\s+progresiva/i.test(baseNombre)) {
    return true;
  }
  return posIdx > 0;
};

/**
 * Inserta de forma determinística los meses virtuales configurados para la campaña
 * (sin reenumerar los índices reales 0, 1, 2...) en orden cronológico,
 * omitiendo cualquier mes que ya exista en las etapas reales de la campaña.
 */
export const buildHitoColumnsWithVirtualMonths = <T extends HitoColumnBase>(
  realHitos: T[],
  virtualMonths: number[] = []
): Array<T | HitoColumnBase> => {
  const cleanReal = realHitos
    .filter((h) => !h.isVirtual)
    .sort((a, b) => a.index - b.index);

  if (cleanReal.length === 0) return [];

  const realMonthsSet = new Set<number>();
  cleanReal.forEach((h) => {
    const mIdx = getMesOrderIndex(h.mesLabel);
    if (mIdx !== null) realMonthsSet.add(mIdx);
  });

  const cleanVirtualMonths = Array.from(
    new Set(
      (virtualMonths || [])
        .map((m) => Number(m))
        .filter((m) => Number.isInteger(m) && m >= 0 && m <= 11 && !realMonthsSet.has(m))
    )
  ).sort((a, b) => a - b);

  if (cleanVirtualMonths.length === 0) return cleanReal;

  const result: Array<T | HitoColumnBase> = [...cleanReal];

  cleanVirtualMonths.forEach((vMesIdx) => {
    const mesMeta = MESES_PROYECCION_CATALOGO[vMesIdx];
    const virtualHito: HitoColumnBase = {
      index: mesMeta.virtualIndex,
      nombre: `Evaluación Progresiva (${mesMeta.largo})`,
      mesLabel: mesMeta.corto,
      isVirtual: true,
    };

    let insertAt = result.length;
    for (let i = 0; i < result.length; i++) {
      const mIdx = getMesOrderIndex(result[i].mesLabel);
      if (mIdx !== null && mIdx > vMesIdx) {
        insertAt = i;
        break;
      }
      // Si las etapas intermedias aún están cargando en Fase 1 (mesLabel vacío tras EDI),
      // posiciona meses <= Nov después del primer hito real (EDI) para evitar saltos visuales.
      if (i > 0 && mIdx === null && !result[i].isVirtual) {
        insertAt = i;
        break;
      }
    }

    result.splice(insertAt, 0, virtualHito);
  });

  return result;
};

/**
 * Alias de compatibilidad hacia atrás: agrega Mayo si se invoca directamente.
 */
export const buildHitoColumnsWithVirtualMayo = <T extends HitoColumnBase>(
  realHitos: T[]
): Array<T | HitoColumnBase> => buildHitoColumnsWithVirtualMonths(realHitos, [4]);

/**
 * Resuelve acrónimo y título completo manteniendo continuidad secuencial
 * (EDI → EP1 → EP2 → EP3 → ... → EDC) entre hitos reales y virtuales.
 */
export const resolveHitoDisplayMeta = (
  hito: HitoColumnBase,
  allHitos: HitoColumnBase[],
  fallbackIndex = 0
): { acronym: string; fullTitle: string } => {
  const baseNombre = (hito.nombre || '').trim();
  const realHitos = allHitos.filter((h) => !h.isVirtual);
  const lastRealHito = realHitos.length > 1 ? realHitos[realHitos.length - 1] : null;

  if (lastRealHito && !hito.isVirtual && hito.index === lastRealHito.index) {
    return {
      acronym: 'EDC',
      fullTitle: baseNombre
        ? `Evaluación Diagnóstica de Cierre (${baseNombre})`
        : 'Evaluación Diagnóstica de Cierre',
    };
  }

  if (isEdiStage(hito)) {
    return { acronym: 'EDI', fullTitle: baseNombre || 'Evaluación Diagnóstica / de Inicio' };
  }

  const posIdx = allHitos.findIndex((h) => h.index === hito.index);
  const effectivePos = posIdx >= 0 ? posIdx : fallbackIndex;

  if (isProgressiveStage(hito, allHitos, effectivePos)) {
    let progressiveRank = 0;
    for (let i = 0; i <= effectivePos && i < allHitos.length; i++) {
      if (isProgressiveStage(allHitos[i], allHitos, i)) {
        progressiveRank++;
      }
    }
    const rank = Math.max(1, progressiveRank);
    const acronym = `EP${rank}`;
    if (hito.isVirtual) {
      const mIdx = getMesOrderIndex(hito.mesLabel);
      const mesLargo =
        mIdx !== null ? MESES_PROYECCION_CATALOGO[mIdx].largo : hito.mesLabel || 'Proyección';
      return {
        acronym,
        fullTitle: `Evaluación Progresiva ${rank} (${mesLargo})`,
      };
    }
    return {
      acronym,
      fullTitle: baseNombre || `Evaluación Progresiva ${rank}`,
    };
  }

  const rawCode = (hito.codigo || '').trim();
  if (rawCode) {
    return {
      acronym: rawCode.toUpperCase(),
      fullTitle: baseNombre || rawCode.toUpperCase(),
    };
  }

  return {
    acronym: baseNombre || `Hito ${fallbackIndex + 1}`,
    fullTitle: baseNombre || `Hito ${fallbackIndex + 1}`,
  };
};

export interface FodaEntryLike {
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

export interface FodaFieldChange {
  rowKey: string;
  rowLabel: string;
  path: string[];
  fieldLabel: string;
  beforeText: string;
  afterText: string;
}

export interface FodaLastChangeMeta {
  autorDni: string;
  autorNombre: string;
  autorRol: string;
  aprobadoPorDni?: string;
  aprobadoPorNombre?: string;
  tipo: 'aprobacion' | 'edicion_directa' | 'restauracion' | 'eliminacion';
  fechaIso: string;
  propuestaId?: string;
}

export interface FodaPropuesta {
  id: string;
  fodaDocId: string;
  ugelId: string;
  ugelNombre: string;
  campanaId: string;
  campanaNombre: string;
  year: number;
  autorDni: string;
  autorNombre: string;
  autorRol: 'especialista';
  createdAtIso: string;
  estado: 'pendiente' | 'aprobada' | 'rechazada';
  changes: FodaFieldChange[];
  summary: string;
  revisadoPorDni?: string;
  revisadoPorNombre?: string;
  revisadoAtIso?: string;
  motivoRechazo?: string | null;
}

export interface FodaVersionSnapshot {
  id: string;
  version: number;
  fodaDocId: string;
  ugelId: string;
  ugelNombre: string;
  campanaId: string;
  campanaNombre: string;
  year: number;
  rows: Record<string, Partial<FodaEntryLike>>;
  tipo: 'aprobacion' | 'edicion_directa' | 'restauracion' | 'eliminacion';
  autorDni: string;
  autorNombre: string;
  aprobadoPorDni?: string;
  aprobadoPorNombre?: string;
  createdAtIso: string;
  summary: string;
  restoredFromVersion?: number;
}

export interface FodaTeamFieldAuthor {
  autorDni: string;
  autorNombre: string;
  fechaIso: string;
}

export interface FodaTeamDraftMeta {
  autorDni: string;
  autorNombre: string;
  fechaIso: string;
  summary?: string;
}

export const resolveDirectorEquipoDni = (user?: {
  dni?: string | number | null;
  rolDirectivo?: number | string | null;
  dniDirectorTitular?: string | null;
} | null): string => {
  if (!user) return '';
  const selfDni = String(user.dni ?? '').trim();
  const isSubdirector = Number(user.rolDirectivo) === 2;
  const titularDni =
    typeof user.dniDirectorTitular === 'string' ? user.dniDirectorTitular.trim() : '';
  if (isSubdirector && titularDni) {
    return titularDni;
  }
  return selfDni;
};

export const isSubdirectorRol = (user?: {
  rolDirectivo?: number | string | null;
} | null): boolean => Number(user?.rolDirectivo) === 2;

export const getDraftFirestoreDocId = ({
  role,
  fodaDocId,
}: {
  role: 'director' | 'docente' | 'especialista' | 'admin';
  fodaDocId: string;
}): string => {
  if (role === 'docente') {
    return `docente_${fodaDocId}`;
  }
  return fodaDocId;
};

export const PROPUESTAS_COLLECTION = 'gestion-estrategica-foda-propuestas';
export const FODA_COLLECTION = 'gestion-estrategica-foda';
export const TEAM_DRAFTS_COLLECTION = 'gestion-estrategica-foda-borradores';
export const HISTORIAL_SUBCOLLECTION = 'historial';

const DRAFT_STORAGE_PREFIX = 'eva_gestion_estrategica_draft_';

export const resolveUgelName = (regionId: string | number | undefined | null): string => {
  const clean = String(regionId ?? '').trim();
  if (!clean) return 'Sin UGEL';
  if (clean === 'all') return 'Regional';
  const foundFromHelper = regionTexto(clean);
  if (foundFromHelper) return foundFromHelper;
  const found = regiones.find((r) => String(r.id) === clean);
  return found ? found.region : `UGEL ${clean}`;
};

export const getFodaDocScopeId = ({
  role,
  dni,
  regionId,
  filterUgel,
  campanaId,
  year,
  directorEquipoDni,
}: {
  role: 'director' | 'docente' | 'especialista' | 'admin';
  dni: string | number;
  regionId?: string | number | null;
  filterUgel?: string;
  campanaId: string;
  year: number;
  directorEquipoDni?: string | number | null;
}): string => {
  const cleanDni = String(dni ?? '').trim();
  if (role === 'especialista') {
    const cleanRegion = String(regionId ?? '').trim() || 'sin_ugel';
    return `ugel_${cleanRegion}_${campanaId}_${year}`;
  }
  if (role === 'admin') {
    const cleanUgel = String(filterUgel ?? '').trim();
    if (cleanUgel && cleanUgel !== 'all') {
      return `ugel_${cleanUgel}_${campanaId}_${year}`;
    }
    return `drep_regional_${campanaId}_${year}`;
  }
  if (role === 'director') {
    const cleanTeamDni = String(directorEquipoDni ?? '').trim() || cleanDni;
    return `${cleanTeamDni}_${campanaId}_${year}`;
  }
  return `${cleanDni}_${campanaId}_${year}`;
};

export const getDraftStorageScopeKey = ({
  role,
  dni,
  regionId,
  filterUgel,
  campanaId,
  year,
  directorEquipoDni,
}: {
  role: 'director' | 'docente' | 'especialista' | 'admin';
  dni: string | number;
  regionId?: string | number | null;
  filterUgel?: string;
  campanaId: string;
  year: number;
  directorEquipoDni?: string | number | null;
}): string => {
  const cleanDni = String(dni ?? '').trim();
  if (role === 'especialista') {
    const cleanRegion = String(regionId ?? '').trim() || 'sin_ugel';
    return `${DRAFT_STORAGE_PREFIX}ugel_${cleanRegion}_${cleanDni}_${campanaId}_${year}`;
  }
  if (role === 'admin') {
    const cleanUgel = String(filterUgel ?? '').trim() || 'regional';
    return `${DRAFT_STORAGE_PREFIX}drep_${cleanUgel}_${cleanDni}_${campanaId}_${year}`;
  }
  if (role === 'director') {
    const cleanTeamDni = String(directorEquipoDni ?? '').trim() || cleanDni;
    return `${DRAFT_STORAGE_PREFIX}ie_${cleanTeamDni}_${cleanDni}_${campanaId}_${year}`;
  }
  return `${DRAFT_STORAGE_PREFIX}${cleanDni}_${campanaId}_${year}`;
};

export const formatUserFullName = (user: any): string => {
  if (!user) return 'Usuario';
  const full = [user.nombres, user.apellidos]
    .map((part) => (typeof part === 'string' ? part.trim() : ''))
    .filter(Boolean)
    .join(' ');
  if (full) return full;
  if (typeof user.nombresApellidos === 'string' && user.nombresApellidos.trim()) {
    return user.nombresApellidos.trim();
  }
  if (user.dni) return `DNI ${String(user.dni).trim()}`;
  return 'Usuario';
};

export const formatAuditDateTime = (iso?: string | null): string => {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  try {
    return new Intl.DateTimeFormat('es-PE', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
};

const stripEmptyStringsMap = (
  record?: Record<string, string>
): Record<string, string> | undefined => {
  if (!record) return undefined;
  const cleaned: Record<string, string> = {};
  Object.entries(record).forEach(([k, v]) => {
    if (typeof v === 'string' && v.trim() !== '') {
      cleaned[k] = v;
    }
  });
  return Object.keys(cleaned).length > 0 ? cleaned : undefined;
};

const stripEmptyTreeMap = (
  record?: Record<string, any>
): Record<string, any> | undefined => {
  if (!record) return undefined;
  const cleaned: Record<string, any> = {};
  let hasString = false;
  Object.entries(record).forEach(([k, v]) => {
    if (typeof v === 'string' && v.trim() !== '') {
      cleaned[k] = v;
      hasString = true;
    }
  });
  if (!hasString) return undefined;

  if (
    typeof record._upperCount === 'number' &&
    Number.isFinite(record._upperCount) &&
    record._upperCount >= 1 &&
    record._upperCount !== 3
  ) {
    cleaned._upperCount = Math.floor(record._upperCount);
  }

  if (Array.isArray(record._lowerSubCounts) && record._lowerSubCounts.length >= 1) {
    const normalizedCounts = record._lowerSubCounts.map((c: any) =>
      Math.max(1, Math.floor(Number(c) || 1))
    );
    const isDefault =
      normalizedCounts.length === 3 && normalizedCounts.every((c) => c === 1);
    if (!isDefault) {
      cleaned._lowerSubCounts = normalizedCounts;
    }
  }

  return cleaned;
};

export const stripEmptyFodaRows = (
  rows: Record<string, FodaEntryLike | Partial<FodaEntryLike>>
): Record<string, Partial<FodaEntryLike>> => {
  const result: Record<string, Partial<FodaEntryLike>> = {};

  Object.entries(rows || {}).forEach(([rawRowKey, entry]) => {
    if (!entry) return;
    const rowKey = normalizeFirestoreFieldKey(rawRowKey);
    const cleaned: Partial<FodaEntryLike> = {};

    const stringFields: Array<
      | 'objetivo'
      | 'fortalezas'
      | 'oportunidades'
      | 'debilidades'
      | 'amenazas'
      | 'metaProyectada'
      | 'actividadesProximoAnio'
      | 'accionEstrategica'
      | 'actividadesOperativas'
      | 'cronogramaResponsable'
    > = [
      'objetivo',
      'fortalezas',
      'oportunidades',
      'debilidades',
      'amenazas',
      'metaProyectada',
      'actividadesProximoAnio',
      'accionEstrategica',
      'actividadesOperativas',
      'cronogramaResponsable',
    ];

    stringFields.forEach((field) => {
      const val = entry[field];
      if (typeof val === 'string' && val.trim() !== '') {
        cleaned[field] = val;
      }
    });

    if (entry.proyeccionesPorHito) {
      const cleanedProy: Record<number, string> = {};
      Object.entries(entry.proyeccionesPorHito).forEach(([idx, val]) => {
        if (typeof val === 'string' && val.trim() !== '') {
          cleanedProy[Number(idx)] = val;
        }
      });
      if (Object.keys(cleanedProy).length > 0) {
        cleaned.proyeccionesPorHito = cleanedProy;
      }
    }

    if (entry.metasProximoAnio) {
      const cleanedMetas: Record<number, { cantidad?: string; porcentaje?: string }> = {};
      Object.entries(entry.metasProximoAnio).forEach(([idx, meta]) => {
        if (!meta) return;
        const cantidad = typeof meta.cantidad === 'string' ? meta.cantidad : '';
        const porcentaje = typeof meta.porcentaje === 'string' ? meta.porcentaje : '';
        const item: { cantidad?: string; porcentaje?: string } = {};
        if (cantidad.trim() !== '') item.cantidad = cantidad;
        if (porcentaje.trim() !== '') item.porcentaje = porcentaje;
        if (Object.keys(item).length > 0) {
          cleanedMetas[Number(idx)] = item;
        }
      });
      if (Object.keys(cleanedMetas).length > 0) {
        cleaned.metasProximoAnio = cleanedMetas;
      }
    }

    if (entry.metasDirectorPorSeccion) {
      const cleanedSecMetas: Record<
        string,
        Record<number, { cantidad?: string; porcentaje?: string }>
      > = {};
      Object.entries(entry.metasDirectorPorSeccion).forEach(([rawSecKey, hitoMap]) => {
        if (!hitoMap) return;
        const secKey = normalizeFirestoreFieldKey(rawSecKey);
        const cleanedHitoMap: Record<number, { cantidad?: string; porcentaje?: string }> = {
          ...(cleanedSecMetas[secKey] || {}),
        };
        Object.entries(hitoMap).forEach(([idx, meta]) => {
          if (!meta) return;
          const cantidad = typeof meta.cantidad === 'string' ? meta.cantidad : '';
          const porcentaje = typeof meta.porcentaje === 'string' ? meta.porcentaje : '';
          const item: { cantidad?: string; porcentaje?: string } = {};
          if (cantidad.trim() !== '') item.cantidad = cantidad;
          if (porcentaje.trim() !== '') item.porcentaje = porcentaje;
          if (Object.keys(item).length > 0) {
            cleanedHitoMap[Number(idx)] = item;
          }
        });
        if (Object.keys(cleanedHitoMap).length > 0) {
          cleanedSecMetas[secKey] = cleanedHitoMap;
        }
      });
      if (Object.keys(cleanedSecMetas).length > 0) {
        cleaned.metasDirectorPorSeccion = cleanedSecMetas;
      }
    }

    const cleanedProblemas = stripEmptyTreeMap(
      entry.arbolProblemas as Record<string, any> | undefined
    );
    if (cleanedProblemas) {
      cleaned.arbolProblemas = cleanedProblemas as unknown as ArbolProblemasData;
    }

    const cleanedObjetivos = stripEmptyTreeMap(
      entry.arbolObjetivos as Record<string, any> | undefined
    );
    if (cleanedObjetivos) {
      cleaned.arbolObjetivos = cleanedObjetivos as unknown as ArbolObjetivosData;
    }

    if (entry.matrizCame) {
      const cleanedCame: MatrizCameData = {};
      (['corregir', 'afrontar', 'mantener', 'explotar'] as CameAxisKey[]).forEach(
        (axis) => {
          const axEntry = entry.matrizCame?.[axis];
          if (!axEntry) return;
          const outAx: CameAxisEntry = {};
          if (typeof axEntry.estrategias === 'string' && axEntry.estrategias.trim() !== '') {
            outAx.estrategias = axEntry.estrategias;
          }
          if (typeof axEntry.accion === 'string' && axEntry.accion.trim() !== '') {
            outAx.accion = axEntry.accion;
          }
          if (Object.keys(outAx).length > 0) {
            cleanedCame[axis] = outAx;
          }
        }
      );
      if (Object.keys(cleanedCame).length > 0) {
        cleaned.matrizCame = cleanedCame;
      }
    }

    if (Object.keys(cleaned).length > 0) {
      const existing = result[rowKey];
      result[rowKey] = existing ? { ...existing, ...cleaned } : cleaned;
    }
  });

  return result;
};

const isPlainObject = (val: unknown): val is Record<string, unknown> =>
  typeof val === 'object' && val !== null && !Array.isArray(val);

const buildNestedMergePayload = (
  currObj: Record<string, unknown>,
  prevObj?: Record<string, unknown>
): Record<string, unknown> => {
  const result: Record<string, unknown> = {};

  Object.entries(currObj).forEach(([key, currVal]) => {
    const prevVal = prevObj?.[key];
    if (isPlainObject(currVal) && isPlainObject(prevVal)) {
      result[key] = buildNestedMergePayload(currVal, prevVal);
    } else {
      result[key] = currVal;
    }
  });

  if (prevObj) {
    Object.keys(prevObj).forEach((key) => {
      if (!(key in currObj)) {
        result[key] = deleteField();
      }
    });
  }

  return result;
};

export const buildCompactedRowsForSave = (
  current: Record<string, FodaEntryLike | Partial<FodaEntryLike>>,
  previous: Record<string, FodaEntryLike | Partial<FodaEntryLike>>
): Record<string, unknown> => {
  const cleanedCurrent = stripEmptyFodaRows(current) as Record<string, unknown>;
  const cleanedPrev = stripEmptyFodaRows(previous) as Record<string, unknown>;
  return buildNestedMergePayload(cleanedCurrent, cleanedPrev);
};

const FIELD_LABELS: Record<string, string> = {
  objetivo: 'Objetivo de Aprendizaje',
  fortalezas: 'FODA → Fortalezas',
  oportunidades: 'FODA → Oportunidades',
  debilidades: 'FODA → Debilidades',
  amenazas: 'FODA → Amenazas',
  metaProyectada: 'Meta Proyectada',
  actividadesProximoAnio: 'Actividades Próximo Año',
  accionEstrategica: 'Proyección → Acción Estratégica',
  actividadesOperativas: 'Proyección → Actividades Operativas',
  cronogramaResponsable: 'Proyección → Cronograma / Responsable',
  'arbolProblemas.efectoFinal': 'Árbol de Problemas → Efecto Final',
  'arbolProblemas.efectoDirecto1': 'Árbol de Problemas → Efecto Directo 1',
  'arbolProblemas.efectoDirecto2': 'Árbol de Problemas → Efecto Directo 2',
  'arbolProblemas.efectoDirecto3': 'Árbol de Problemas → Efecto Directo 3',
  'arbolProblemas.problema': 'Árbol de Problemas → Problema Central',
  'arbolProblemas.causaDirecta1': 'Árbol de Problemas → Causa Directa 1',
  'arbolProblemas.causaDirecta2': 'Árbol de Problemas → Causa Directa 2',
  'arbolProblemas.causaDirecta3': 'Árbol de Problemas → Causa Directa 3',
  'arbolProblemas.causaIndirecta1_1': 'Árbol de Problemas → Causa Indirecta 1.1',
  'arbolProblemas.causaIndirecta2_1': 'Árbol de Problemas → Causa Indirecta 2.1',
  'arbolProblemas.causaIndirecta3_1': 'Árbol de Problemas → Causa Indirecta 3.1',
  'arbolObjetivos.finUltimo': 'Árbol de Objetivos → Fin Último',
  'arbolObjetivos.finDirecto1': 'Árbol de Objetivos → Fin Directo 1',
  'arbolObjetivos.finDirecto2': 'Árbol de Objetivos → Fin Directo 2',
  'arbolObjetivos.finDirecto3': 'Árbol de Objetivos → Fin Directo 3',
  'arbolObjetivos.objetivoCentral': 'Árbol de Objetivos → Objetivo Central',
  'arbolObjetivos.medio1': 'Árbol de Objetivos → Medio 1',
  'arbolObjetivos.medio2': 'Árbol de Objetivos → Medio 2',
  'arbolObjetivos.medio3': 'Árbol de Objetivos → Medio 3',
  'arbolObjetivos.medioFundamental1_1': 'Árbol de Objetivos → Medio Fundamental 1.1',
  'arbolObjetivos.medioFundamental2_1': 'Árbol de Objetivos → Medio Fundamental 2.1',
  'arbolObjetivos.medioFundamental3_1': 'Árbol de Objetivos → Medio Fundamental 3.1',
  'matrizCame.corregir.estrategias': 'Matriz CAME → Corregir (Estrategias)',
  'matrizCame.corregir.accion': 'Matriz CAME → Corregir (Acción)',
  'matrizCame.afrontar.estrategias': 'Matriz CAME → Afrontar (Estrategias)',
  'matrizCame.afrontar.accion': 'Matriz CAME → Afrontar (Acción)',
  'matrizCame.mantener.estrategias': 'Matriz CAME → Mantener (Estrategias)',
  'matrizCame.mantener.accion': 'Matriz CAME → Mantener (Acción)',
  'matrizCame.explotar.estrategias': 'Matriz CAME → Explotar (Estrategias)',
  'matrizCame.explotar.accion': 'Matriz CAME → Explotar (Acción)',
};

const formatHitoLabelNumber = (rawIdx: string): string => {
  const num = Number(rawIdx);
  if (num >= VIRTUAL_HITO_INDEX_OFFSET && num < VIRTUAL_HITO_INDEX_OFFSET + 12) {
    const mesMeta = MESES_PROYECCION_CATALOGO[num - VIRTUAL_HITO_INDEX_OFFSET];
    if (mesMeta) {
      return `${mesMeta.largo} (${mesMeta.corto.toUpperCase()})`;
    }
  }
  return `Hito ${num + 1}`;
};

const formatPathLabel = (path: string[]): string => {
  const joined = path.join('.');
  if (FIELD_LABELS[joined]) return FIELD_LABELS[joined];
  if (path[0] === 'arbolProblemas' && path.length === 2) {
    const key = path[1];
    const effMatch = key.match(/^efectoDirecto(\d+)$/);
    if (effMatch) return `Árbol de Problemas → Efecto Directo ${effMatch[1]}`;
    const cDirMatch = key.match(/^causaDirecta(\d+)$/);
    if (cDirMatch) return `Árbol de Problemas → Causa Directa ${cDirMatch[1]}`;
    const cIndMatch = key.match(/^causaIndirecta(\d+)_(\d+)$/);
    if (cIndMatch) return `Árbol de Problemas → Causa Indirecta ${cIndMatch[1]}.${cIndMatch[2]}`;
  }
  if (path[0] === 'arbolObjetivos' && path.length === 2) {
    const key = path[1];
    const finMatch = key.match(/^finDirecto(\d+)$/);
    if (finMatch) return `Árbol de Objetivos → Fin Directo ${finMatch[1]}`;
    const medMatch = key.match(/^medio(\d+)$/);
    if (medMatch) return `Árbol de Objetivos → Medio ${medMatch[1]}`;
    const mfMatch = key.match(/^medioFundamental(\d+)_(\d+)$/);
    if (mfMatch) return `Árbol de Objetivos → Medio Fundamental ${mfMatch[1]}.${mfMatch[2]}`;
  }
  if (path[0] === 'proyeccionesPorHito' && path.length === 2) {
    return `Proyección ${formatHitoLabelNumber(path[1])}`;
  }
  if (path[0] === 'metasProximoAnio' && path.length === 3) {
    const metric = path[2] === 'cantidad' ? 'N°' : '%';
    return `Metas Próximo Año ${formatHitoLabelNumber(path[1])} (${metric})`;
  }
  if (path[0] === 'metasDirectorPorSeccion' && path.length === 4) {
    const metric = path[3] === 'cantidad' ? 'N°' : '%';
    const scopeLabel =
      path[1] === INSTITUCIONAL_META_KEY || path[1] === LEGACY_INSTITUCIONAL_META_KEY
        ? 'Consolidado del Grado'
        : `Sección ${path[1]}`;
    return `Metas ${scopeLabel} · ${formatHitoLabelNumber(path[2])} (${metric})`;
  }
  return joined;
};

const flattenLeafStrings = (
  obj: unknown,
  prefix: string[] = [],
  out: Map<string, { path: string[]; value: string }> = new Map()
): Map<string, { path: string[]; value: string }> => {
  if (obj === null || obj === undefined) return out;
  if (typeof obj === 'string') {
    if (obj.trim() !== '') {
      out.set(prefix.join('.'), { path: prefix, value: obj });
    }
    return out;
  }
  if (isPlainObject(obj)) {
    Object.entries(obj).forEach(([k, v]) => {
      flattenLeafStrings(v, [...prefix, k], out);
    });
  }
  return out;
};

export const computeFodaFieldDiffs = (
  previousRows: Record<string, FodaEntryLike | Partial<FodaEntryLike>>,
  currentRows: Record<string, FodaEntryLike | Partial<FodaEntryLike>>,
  rowLabelsMap?: Record<string, string>
): FodaFieldChange[] => {
  const prevClean = stripEmptyFodaRows(previousRows);
  const currClean = stripEmptyFodaRows(currentRows);
  const allRowKeys = Array.from(
    new Set([...Object.keys(prevClean), ...Object.keys(currClean)])
  ).sort();

  const changes: FodaFieldChange[] = [];

  allRowKeys.forEach((rowKey) => {
    const prevLeaves = flattenLeafStrings(prevClean[rowKey] || {});
    const currLeaves = flattenLeafStrings(currClean[rowKey] || {});
    const allPaths = Array.from(
      new Set([...prevLeaves.keys(), ...currLeaves.keys()])
    ).sort();

    allPaths.forEach((dotPath) => {
      const prevItem = prevLeaves.get(dotPath);
      const currItem = currLeaves.get(dotPath);
      const beforeText = prevItem?.value || '';
      const afterText = currItem?.value || '';
      if (beforeText === afterText) return;
      const path = (currItem || prevItem)!.path;
      changes.push({
        rowKey,
        rowLabel:
          rowLabelsMap?.[rowKey] ||
          (rowKey === GLOBAL_FODA_ROW_KEY || rowKey === LEGACY_GLOBAL_FODA_ROW_KEY
            ? GLOBAL_FODA_ROW_LABEL
            : rowKey.startsWith(AREA_FODA_ROW_PREFIX)
              ? `FODA · Área ${rowKey.slice(AREA_FODA_ROW_PREFIX.length)}`
              : rowKey.startsWith(AREA_ACTION_ROW_PREFIX)
                ? `Acción y Actividades · Área ${rowKey.slice(AREA_ACTION_ROW_PREFIX.length)}`
                : rowKey.startsWith(AREA_OBJETIVO_ROW_PREFIX)
                  ? `Objetivo · Área ${rowKey.slice(AREA_OBJETIVO_ROW_PREFIX.length)}`
                  : rowKey.startsWith(INGRESO_PRIMER_GRADO_ROW_PREFIX)
                    ? (() => {
                        const rest = rowKey.slice(INGRESO_PRIMER_GRADO_ROW_PREFIX.length);
                        const [areaPart, nivelPart, yearPart] = rest.split('__');
                        const nivelLabel =
                          nivelPart === 'nivel_1'
                            ? 'Primaria'
                            : nivelPart === 'nivel_2'
                              ? 'Secundaria'
                              : '';
                        return `1° (Ingreso ${yearPart || ''})${nivelLabel ? ` · ${nivelLabel}` : ''} · Área ${areaPart || ''}`;
                      })()
                    : rowKey),
        path,
        fieldLabel: formatPathLabel(path),
        beforeText,
        afterText,
      });
    });
  });

  return changes;
};

export const getValueAtPath = (
  rows: Record<string, FodaEntryLike | Partial<FodaEntryLike>>,
  rowKey: string,
  path: string[]
): string => {
  let cursor: any = rows?.[rowKey];
  for (const segment of path) {
    if (!cursor || typeof cursor !== 'object') return '';
    cursor = cursor[segment];
  }
  return typeof cursor === 'string' ? cursor : '';
};

const setValueAtPath = (
  target: Record<string, any>,
  path: string[],
  value: string
): void => {
  if (path.length === 0) return;
  let cursor: Record<string, any> = target;
  for (let i = 0; i < path.length - 1; i++) {
    const seg = path[i];
    if (!isPlainObject(cursor[seg])) {
      cursor[seg] = {};
    } else {
      cursor[seg] = { ...cursor[seg] };
    }
    cursor = cursor[seg];
  }
  const leaf = path[path.length - 1];
  if (value.trim() === '') {
    delete cursor[leaf];
  } else {
    cursor[leaf] = value;
  }
};

export const applyFodaFieldChanges = (
  baseRows: Record<string, FodaEntryLike | Partial<FodaEntryLike>>,
  changes: FodaFieldChange[]
): Record<string, Partial<FodaEntryLike>> => {
  const nextRows: Record<string, any> = JSON.parse(
    JSON.stringify(stripEmptyFodaRows(baseRows || {}))
  );
  changes.forEach((chg) => {
    if (!chg.rowKey || !Array.isArray(chg.path) || chg.path.length === 0) return;
    const safeRowKey = normalizeFirestoreFieldKey(chg.rowKey);
    const safePath = chg.path.map(normalizeFirestoreFieldKey);
    if (!isPlainObject(nextRows[safeRowKey])) {
      nextRows[safeRowKey] = {};
    }
    setValueAtPath(nextRows[safeRowKey], safePath, chg.afterText || '');
  });
  return stripEmptyFodaRows(nextRows);
};

export type GestionEstrategicaSectionKey =
  | 'objetivo'
  | 'foda'
  | 'arbol-problemas'
  | 'arbol-objetivos'
  | 'matriz-came'
  | 'proyeccion';

export interface SectionMetaInfo {
  key: GestionEstrategicaSectionKey;
  label: string;
  badgeClass: string;
}

export const SECTION_META_MAP: Record<GestionEstrategicaSectionKey, SectionMetaInfo> = {
  objetivo: {
    key: 'objetivo',
    label: 'Objetivo',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  foda: {
    key: 'foda',
    label: 'FODA',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  'arbol-problemas': {
    key: 'arbol-problemas',
    label: 'Árbol de Problemas',
    badgeClass: 'bg-orange-50 text-orange-800 border-orange-200',
  },
  'arbol-objetivos': {
    key: 'arbol-objetivos',
    label: 'Árbol de Objetivos',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  'matriz-came': {
    key: 'matriz-came',
    label: 'Matriz CAME',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  proyeccion: {
    key: 'proyeccion',
    label: 'Proyecciones',
    badgeClass: 'bg-sky-50 text-sky-800 border-sky-200',
  },
};

export const classifyChangeSection = (path: string[]): GestionEstrategicaSectionKey => {
  const root = path[0] || '';
  if (root === 'objetivo') return 'objetivo';
  if (['fortalezas', 'oportunidades', 'debilidades', 'amenazas'].includes(root)) {
    return 'foda';
  }
  if (root === 'arbolProblemas') return 'arbol-problemas';
  if (root === 'arbolObjetivos') return 'arbol-objetivos';
  if (root === 'matrizCame') return 'matriz-came';
  return 'proyeccion';
};

export const getPropuestaSections = (
  changes: FodaFieldChange[]
): GestionEstrategicaSectionKey[] => {
  const seen = new Set<GestionEstrategicaSectionKey>();
  const ordered: GestionEstrategicaSectionKey[] = [];
  changes.forEach((chg) => {
    const sec = classifyChangeSection(chg.path || []);
    if (!seen.has(sec)) {
      seen.add(sec);
      ordered.push(sec);
    }
  });
  return ordered;
};

export const getCellConflictKey = (fodaDocId: string, chg: FodaFieldChange): string =>
  `${fodaDocId}::${chg.rowKey}::${(chg.path || []).join('.')}`;

export const summarizeChanges = (changes: FodaFieldChange[]): string => {
  if (changes.length === 0) return 'Sin cambios';
  const rowCount = new Set(changes.map((c) => c.rowKey)).size;
  return `${changes.length} ${changes.length === 1 ? 'cambio' : 'cambios'} en ${rowCount} ${
    rowCount === 1 ? 'fila' : 'filas'
  }`;
};

const TEAM_FIELD_KEY_SEP = '__FPATH__';
const TEAM_FIELD_PATH_DOT = '_dot_';

/**
 * Codifica (rowKey, path) en una clave plana segura para mapas de Firestore (sin `.` ni `/`).
 */
export const buildTeamFieldKey = (rowKey: string, path: string[]): string => {
  const safeRow = String(rowKey || '').replace(/\./g, TEAM_FIELD_PATH_DOT).replace(/\//g, '_');
  const safePath = (path || [])
    .map((seg) => String(seg || '').replace(/\./g, TEAM_FIELD_PATH_DOT).replace(/\//g, '_'))
    .join(TEAM_FIELD_PATH_DOT);
  return `${safeRow}${TEAM_FIELD_KEY_SEP}${safePath}`;
};

export const parseTeamFieldKey = (
  safeKey: string
): { rowKey: string; path: string[] } | null => {
  const sepIdx = String(safeKey || '').indexOf(TEAM_FIELD_KEY_SEP);
  if (sepIdx <= 0) return null;
  const rowKey = safeKey.slice(0, sepIdx);
  const rawPath = safeKey.slice(sepIdx + TEAM_FIELD_KEY_SEP.length);
  if (!rawPath) return null;
  return {
    rowKey,
    path: rawPath.split(TEAM_FIELD_PATH_DOT).filter(Boolean),
  };
};

/**
 * Superpone el borrador colaborativo de equipo sobre la matriz oficial vigente.
 * Los campos que el equipo haya vaciado explícitamente (`clearedFields`) se eliminan
 * de la vista efectiva aunque existan en la versión oficial.
 */
export const applyTeamDraftOverlay = (
  officialRows: Record<string, FodaEntryLike | Partial<FodaEntryLike>>,
  draftRows: Record<string, FodaEntryLike | Partial<FodaEntryLike>>,
  clearedFields?: Record<string, boolean>
): Record<string, Partial<FodaEntryLike>> => {
  const nextRows: Record<string, any> = JSON.parse(
    JSON.stringify(stripEmptyFodaRows(officialRows || {}))
  );

  // 1. Aplicar eliminaciones explícitas registradas por el equipo
  if (clearedFields && typeof clearedFields === 'object') {
    Object.entries(clearedFields).forEach(([safeKey, isCleared]) => {
      if (!isCleared) return;
      const parsed = parseTeamFieldKey(safeKey);
      if (!parsed || !nextRows[parsed.rowKey]) return;
      setValueAtPath(nextRows[parsed.rowKey], parsed.path, '');
    });
  }

  // 2. Aplicar todos los campos con contenido del borrador de equipo
  const cleanDraft = stripEmptyFodaRows(draftRows || {});
  Object.entries(cleanDraft).forEach(([rowKey, entry]) => {
    if (!entry) return;
    const leaves = flattenLeafStrings(entry);
    leaves.forEach(({ path, value }) => {
      if (!isPlainObject(nextRows[rowKey])) {
        nextRows[rowKey] = {};
      }
      setValueAtPath(nextRows[rowKey], path, value);
    });
  });

  return stripEmptyFodaRows(nextRows);
};

/**
 * Construye el payload incremental para `setDoc(..., { merge: true })` del borrador
 * de equipo, escribiendo únicamente los campos modificados en esta acción para evitar
 * sobrescribir cambios hechos simultáneamente por otros especialistas de la misma UGEL.
 */
export const buildTeamDraftIncrementalPayload = ({
  changes,
  officialRows,
  authorMeta,
}: {
  changes: FodaFieldChange[];
  officialRows: Record<string, FodaEntryLike | Partial<FodaEntryLike>>;
  authorMeta: FodaTeamFieldAuthor;
}): {
  rowsPatch: Record<string, unknown>;
  fieldAuthorsPatch: Record<string, unknown>;
  clearedFieldsPatch: Record<string, unknown>;
} => {
  const normalizedOfficialRows = stripEmptyFodaRows(officialRows || {});
  const rowsPatch: Record<string, unknown> = {};
  const fieldAuthorsPatch: Record<string, unknown> = {};
  const clearedFieldsPatch: Record<string, unknown> = {};

  const setNestedPatchValue = (
    root: Record<string, unknown>,
    path: string[],
    val: unknown
  ) => {
    let cursor = root;
    for (let i = 0; i < path.length - 1; i++) {
      const seg = path[i];
      if (!isPlainObject(cursor[seg])) {
        cursor[seg] = {};
      }
      cursor = cursor[seg] as Record<string, unknown>;
    }
    cursor[path[path.length - 1]] = val;
  };

  changes.forEach((chg) => {
    if (!chg.rowKey || !Array.isArray(chg.path) || chg.path.length === 0) return;
    const safeRowKey = normalizeFirestoreFieldKey(chg.rowKey);
    const safePath = chg.path.map(normalizeFirestoreFieldKey);
    const safeKey = buildTeamFieldKey(safeRowKey, safePath);
    const nextVal = chg.afterText || '';
    const officialVal = getValueAtPath(normalizedOfficialRows, safeRowKey, safePath);

    if (!isPlainObject(rowsPatch[safeRowKey])) {
      rowsPatch[safeRowKey] = {};
    }
    const rowTarget = rowsPatch[safeRowKey] as Record<string, unknown>;

    if (nextVal.trim() === '') {
      // El usuario vació el campo
      setNestedPatchValue(rowTarget, safePath, deleteField());
      if (officialVal.trim() !== '') {
        // Oculta el valor oficial hasta que el DREP apruebe el borrado
        clearedFieldsPatch[safeKey] = true;
        fieldAuthorsPatch[safeKey] = authorMeta;
      } else {
        // Solo existía en el borrador: se limpia completamente
        clearedFieldsPatch[safeKey] = deleteField();
        fieldAuthorsPatch[safeKey] = deleteField();
      }
    } else if (nextVal === officialVal) {
      // Volvió exactamente al valor oficial vigente: ya no requiere override en borrador
      setNestedPatchValue(rowTarget, safePath, deleteField());
      clearedFieldsPatch[safeKey] = deleteField();
      fieldAuthorsPatch[safeKey] = deleteField();
    } else {
      setNestedPatchValue(rowTarget, safePath, nextVal);
      clearedFieldsPatch[safeKey] = deleteField();
      fieldAuthorsPatch[safeKey] = authorMeta;
    }
  });

  // Limpiar claves de filas vacías si no hubo cambios reales en ellas
  Object.keys(rowsPatch).forEach((rk) => {
    if (isPlainObject(rowsPatch[rk]) && Object.keys(rowsPatch[rk] as Record<string, unknown>).length === 0) {
      delete rowsPatch[rk];
    }
  });

  return { rowsPatch, fieldAuthorsPatch, clearedFieldsPatch };
};

/**
 * Obtiene el último especialista que editó cualquiera de las filas indicadas,
 * opcionalmente filtrando por prefijo de sección (ej. `'matrizCame'`, `'arbolProblemas'`).
 */
export const getLatestTeamAuthorForScope = (
  fieldAuthors: Record<string, FodaTeamFieldAuthor> | undefined,
  rowKeys: string[],
  pathPrefix?: string
): FodaTeamFieldAuthor | null => {
  if (!fieldAuthors || rowKeys.length === 0) return null;
  const rowSet = new Set(rowKeys.filter(Boolean));
  let latest: FodaTeamFieldAuthor | null = null;

  Object.entries(fieldAuthors).forEach(([safeKey, meta]) => {
    if (!meta || !meta.autorNombre || !meta.fechaIso) return;
    const parsed = parseTeamFieldKey(safeKey);
    if (!parsed || !rowSet.has(parsed.rowKey)) return;
    if (pathPrefix && parsed.path[0] !== pathPrefix) return;
    if (!latest || meta.fechaIso > latest.fechaIso) {
      latest = meta;
    }
  });

  return latest;
};

/**
 * Devuelve un mapa de últimos editores por `rowKey` (útil para badges en filas de la matriz).
 */
export const getLatestTeamAuthorsByRow = (
  fieldAuthors: Record<string, FodaTeamFieldAuthor> | undefined
): Record<string, FodaTeamFieldAuthor> => {
  const result: Record<string, FodaTeamFieldAuthor> = {};
  if (!fieldAuthors) return result;
  Object.entries(fieldAuthors).forEach(([safeKey, meta]) => {
    if (!meta || !meta.autorNombre || !meta.fechaIso) return;
    const parsed = parseTeamFieldKey(safeKey);
    if (!parsed) return;
    const prev = result[parsed.rowKey];
    if (!prev || meta.fechaIso > prev.fechaIso) {
      result[parsed.rowKey] = meta;
    }
  });
  return result;
};

/**
 * Formatea un nombre corto para badges compactos (ej. "María Pérez").
 */
export const formatShortAuthorName = (fullName?: string | null): string => {
  const clean = String(fullName || '').trim();
  if (!clean) return 'Especialista';
  const parts = clean.split(/\s+/).filter(Boolean);
  if (parts.length <= 2) return clean;
  return `${parts[0]} ${parts[1]}`;
};

/**
 * Compara una firma serializada segura de `fieldAuthors` / `clearedFields`.
 */
export const normalizeTeamFieldAuthorsMap = (
  raw: unknown
): Record<string, FodaTeamFieldAuthor> => {
  const out: Record<string, FodaTeamFieldAuthor> = {};
  if (!raw || typeof raw !== 'object') return out;
  Object.entries(raw as Record<string, any>).forEach(([k, v]) => {
    if (v && typeof v === 'object' && typeof v.autorDni === 'string' && typeof v.autorNombre === 'string') {
      out[k] = {
        autorDni: v.autorDni,
        autorNombre: v.autorNombre,
        fechaIso: typeof v.fechaIso === 'string' ? v.fechaIso : '',
      };
    }
  });
  return out;
};

export const normalizeClearedFieldsMap = (raw: unknown): Record<string, boolean> => {
  const out: Record<string, boolean> = {};
  if (!raw || typeof raw !== 'object') return out;
  Object.entries(raw as Record<string, any>).forEach(([k, v]) => {
    if (v === true) out[k] = true;
  });
  return out;
};

/**
 * Excluye claves legado sin categoría (ej. `"1"`) cuando en la misma campaña
 * ya existen claves compuestas `${grado}_${categoria}` (ej. `"1_1"`, `"1_2"`),
 * evitando filas duplicadas para el mismo grado/área.
 */
export const filterEffectiveGradosEntries = (
  gradosMap?: Record<string, any> | null
): Array<[string, any]> => {
  if (!gradosMap || typeof gradosMap !== 'object') return [];
  const entries = Object.entries(gradosMap);
  const categorizedPrefixes = new Set<string>();

  entries.forEach(([key]) => {
    const sepIdx = key.indexOf('_');
    if (sepIdx > 0) {
      categorizedPrefixes.add(key.slice(0, sepIdx));
    }
  });

  return entries.filter(([key]) => {
    if (key.includes('_')) return true;
    return !categorizedPrefixes.has(key);
  });
};
