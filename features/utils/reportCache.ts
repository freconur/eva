import {
  Firestore,
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
} from 'firebase/firestore';
import { Evaluaciones, PreguntasRespuestas, UserEstudiante } from '@/features/types/types';

const SESSION_STORAGE_KEY = 'eva_report_tabs_cache_v1';

export interface CachedBrechasEntry {
  evaluacion: Evaluaciones;
  preguntas: PreguntasRespuestas[];
  directores: any[];
  versionToken: string | null;
  year?: number;
  month?: number;
  fromMemory?: boolean;
}

export interface CachedSchoolDrillDownEntry {
  estudiantes: UserEstudiante[];
  metricas: any;
  versionToken: string | null;
}

export interface CachedTendenciaEntry {
  bundle: any;
  versionToken: string | null;
  year?: number;
  month?: number;
  fromMemory?: boolean;
}

interface ReportCacheStore {
  brechas: Record<string, CachedBrechasEntry>;
  brechasSchools: Record<string, CachedSchoolDrillDownEntry>;
  tendencia: Record<string, CachedTendenciaEntry>;
}

const memoryStore: ReportCacheStore = {
  brechas: {},
  brechasSchools: {},
  tendencia: {},
};

let storageHydrated = false;

const hydrateFromSessionStorage = (): void => {
  if (storageHydrated || typeof window === 'undefined') return;
  storageHydrated = true;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === 'object') {
      if (parsed.brechas && typeof parsed.brechas === 'object') {
        for (const [k, v] of Object.entries(parsed.brechas)) {
          if (!memoryStore.brechas[k] && v && typeof v === 'object') {
            memoryStore.brechas[k] = { ...(v as CachedBrechasEntry), fromMemory: false };
          }
        }
      }
      if (parsed.brechasSchools && typeof parsed.brechasSchools === 'object') {
        for (const [k, v] of Object.entries(parsed.brechasSchools)) {
          if (!memoryStore.brechasSchools[k] && v && typeof v === 'object') {
            memoryStore.brechasSchools[k] = v as CachedSchoolDrillDownEntry;
          }
        }
      }
      if (parsed.tendencia && typeof parsed.tendencia === 'object') {
        for (const [k, v] of Object.entries(parsed.tendencia)) {
          if (!memoryStore.tendencia[k] && v && typeof v === 'object') {
            memoryStore.tendencia[k] = { ...(v as CachedTendenciaEntry), fromMemory: false };
          }
        }
      }
    }
  } catch {
    // Ignorar errores de parseo o acceso a sessionStorage
  }
};

const persistToSessionStorage = (): void => {
  if (typeof window === 'undefined') return;
  try {
    // Solo persistir en sessionStorage las entradas que tienen un versionToken verificable
    // para garantizar revalidación confiable tras recargar la página (F5).
    const serializable: ReportCacheStore = {
      brechas: {},
      brechasSchools: {},
      tendencia: {},
    };
    for (const [k, v] of Object.entries(memoryStore.brechas)) {
      if (v.versionToken !== null) {
        const { fromMemory: _ignored, ...rest } = v;
        serializable.brechas[k] = rest;
      }
    }
    for (const [k, v] of Object.entries(memoryStore.brechasSchools)) {
      if (v.versionToken !== null) {
        serializable.brechasSchools[k] = v;
      }
    }
    for (const [k, v] of Object.entries(memoryStore.tendencia)) {
      if (v.versionToken !== null) {
        const { fromMemory: _ignored, ...rest } = v;
        serializable.tendencia[k] = rest;
      }
    }
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Ignorar errores de cuota llena o SSR
  }
};

export const clearReportCache = (): void => {
  memoryStore.brechas = {};
  memoryStore.brechasSchools = {};
  memoryStore.tendencia = {};
  storageHydrated = false;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // no-op
    }
  }
};

export const getBrechasEvalCacheSnapshot = (): Record<string, CachedBrechasEntry> => {
  hydrateFromSessionStorage();
  return { ...memoryStore.brechas };
};

export const getBrechasEvalCachedEntry = (evalId: string): CachedBrechasEntry | undefined => {
  hydrateFromSessionStorage();
  return memoryStore.brechas[evalId];
};

export const setBrechasEvalCachedEntry = (evalId: string, entry: CachedBrechasEntry): void => {
  hydrateFromSessionStorage();
  const prev = memoryStore.brechas[evalId];
  if (prev && prev.versionToken !== entry.versionToken) {
    // Invalidar drill-down de instituciones de esta evaluación si cambió la versión
    const prefix = `${evalId}_`;
    for (const key of Object.keys(memoryStore.brechasSchools)) {
      if (key.startsWith(prefix)) {
        delete memoryStore.brechasSchools[key];
      }
    }
  }
  memoryStore.brechas[evalId] = { ...entry, fromMemory: true };
  persistToSessionStorage();
};

export const getBrechasSchoolCacheSnapshot = (): Record<string, CachedSchoolDrillDownEntry> => {
  hydrateFromSessionStorage();
  return { ...memoryStore.brechasSchools };
};

export const setBrechasSchoolCachedEntry = (
  cacheKey: string,
  entry: CachedSchoolDrillDownEntry
): void => {
  hydrateFromSessionStorage();
  memoryStore.brechasSchools[cacheKey] = entry;
  persistToSessionStorage();
};

export const clearBrechasSchoolsForEval = (evalId: string): void => {
  hydrateFromSessionStorage();
  const prefix = `${evalId}_`;
  for (const key of Object.keys(memoryStore.brechasSchools)) {
    if (key.startsWith(prefix)) {
      delete memoryStore.brechasSchools[key];
    }
  }
  persistToSessionStorage();
};

export const getTendenciaCacheSnapshot = (): Record<string, any> => {
  hydrateFromSessionStorage();
  const res: Record<string, any> = {};
  for (const [k, v] of Object.entries(memoryStore.tendencia)) {
    res[k] = v.bundle;
  }
  return res;
};

export const getTendenciaCachedEntry = (evalId: string): CachedTendenciaEntry | undefined => {
  hydrateFromSessionStorage();
  return memoryStore.tendencia[evalId];
};

export const setTendenciaCachedEntry = (evalId: string, entry: CachedTendenciaEntry): void => {
  hydrateFromSessionStorage();
  memoryStore.tendencia[evalId] = { ...entry, fromMemory: true };
  persistToSessionStorage();
};

/**
 * Extrae milisegundos de cualquier formato de timestamp (Firestore Timestamp, objeto serializado, Date, number, ISO string).
 */
export const extractTimestampMillis = (val: any): number => {
  if (!val) return 0;
  if (typeof val.toMillis === 'function') {
    return val.toMillis();
  }
  if (typeof val.seconds === 'number') {
    return val.seconds * 1000 + Math.floor((val.nanoseconds || 0) / 1e6);
  }
  if (val instanceof Date) {
    return isNaN(val.getTime()) ? 0 : val.getTime();
  }
  if (typeof val === 'number') {
    return isNaN(val) ? 0 : val;
  }
  if (typeof val === 'string') {
    const parsed = Date.parse(val);
    return isNaN(parsed) ? 0 : parsed;
  }
  return 0;
};

/**
 * Calcula el token de versión determinista a partir de los documentos ya leídos en una carga completa.
 */
export const computeVersionTokenFromEvalData = (params: {
  evalDoc?: any;
  directoresList?: any[];
  regionStatsMap?: Map<number, any> | any[];
  consolidadoDoc?: any;
}): string | null => {
  const evalTs = extractTimestampMillis(params.evalDoc?.reporteUltimaActualizacion);
  if (evalTs > 0) {
    return `eval:${evalTs}`;
  }

  let dirMax = 0;
  if (Array.isArray(params.directoresList)) {
    for (const d of params.directoresList) {
      const ts = extractTimestampMillis(d?.ultimaActualizacion);
      if (ts > dirMax) dirMax = ts;
    }
  }

  let regMax = 0;
  if (params.regionStatsMap instanceof Map) {
    params.regionStatsMap.forEach((r) => {
      const ts = extractTimestampMillis(r?.ultimaActualizacion);
      if (ts > regMax) regMax = ts;
    });
  } else if (Array.isArray(params.regionStatsMap)) {
    for (const r of params.regionStatsMap) {
      const ts = extractTimestampMillis(r?.ultimaActualizacion);
      if (ts > regMax) regMax = ts;
    }
  }

  const consMax = extractTimestampMillis(params.consolidadoDoc?.ultimaActualizacion);

  if (dirMax === 0 && regMax === 0 && consMax === 0) {
    return null;
  }
  return `fb:${dirMax}:${regMax}:${consMax}`;
};

/**
 * Consulta ligera en Firestore (1 lectura si `reporteUltimaActualizacion` existe en `evaluaciones/{id}`,
 * o fallback a `limit(1)` de `ultimaActualizacion` en consolidados) para detectar si hubo cambios reales.
 */
export const fetchEvaluacionVersionToken = async (
  db: Firestore,
  evalId: string,
  year?: number,
  month?: number,
  options?: { checkRegiones?: boolean }
): Promise<{ token: string | null; evalData?: any }> => {
  let evalData: any;
  try {
    const evalSnap = await getDoc(doc(db, 'evaluaciones', evalId));
    if (evalSnap.exists()) {
      evalData = { id: evalSnap.id, ...evalSnap.data() };
      const evalTs = extractTimestampMillis(evalData?.reporteUltimaActualizacion);
      if (evalTs > 0) {
        return { token: `eval:${evalTs}`, evalData };
      }
    }
  } catch {
    // Continuar con fallback
  }

  const y =
    year ||
    (evalData?.añoDelExamen ? Number(evalData.añoDelExamen) : new Date().getFullYear());
  const m =
    month !== undefined
      ? month
      : evalData?.mesDelExamen !== undefined && evalData?.mesDelExamen !== ''
        ? Number(evalData.mesDelExamen)
        : 0;

  const safeLatestTimestamp = async (collPath: string): Promise<number> => {
    try {
      const q = query(collection(db, collPath), orderBy('ultimaActualizacion', 'desc'), limit(1));
      const snap = await getDocs(q);
      if (!snap || snap.empty) return 0;
      const firstDoc = snap.docs?.[0];
      if (firstDoc) {
        return extractTimestampMillis(firstDoc.data()?.ultimaActualizacion);
      }
      let maxTs = 0;
      snap.forEach((d: any) => {
        const ts = extractTimestampMillis(d.data()?.ultimaActualizacion);
        if (ts > maxTs) maxTs = ts;
      });
      return maxTs;
    } catch {
      return 0;
    }
  };

  const safeConsolidadoTimestamp = async (): Promise<number> => {
    if (!y || m === undefined) return 0;
    try {
      const snap = await getDoc(
        doc(db, `evaluaciones/${evalId}/consolidados`, `directores_${y}_${m}`)
      );
      if (!snap.exists()) return 0;
      return extractTimestampMillis(snap.data()?.ultimaActualizacion);
    } catch {
      return 0;
    }
  };

  const [dirMax, consMax, regMax] = await Promise.all([
    safeLatestTimestamp(`evaluaciones/${evalId}/consolidados_realtime_directores`),
    safeConsolidadoTimestamp(),
    options?.checkRegiones && y && m !== undefined
      ? safeLatestTimestamp(`evaluaciones/${evalId}/consolidados_realtime_regiones_${y}_${m}`)
      : Promise.resolve(0),
  ]);

  if (dirMax === 0 && regMax === 0 && consMax === 0) {
    return { token: null, evalData };
  }

  return { token: `fb:${dirMax}:${regMax}:${consMax}`, evalData };
};

/**
 * Determina si una entrada cacheada sigue vigente frente al token remoto obtenido de Firestore.
 */
export const isCacheEntryFresh = (
  cached: { versionToken: string | null; fromMemory?: boolean } | undefined,
  remoteToken: string | null
): boolean => {
  if (!cached) return false;
  if (remoteToken !== null && cached.versionToken === remoteToken) {
    return true;
  }
  // Para evaluaciones históricas sin campo de timestamp, confiar solo si viene de memoria en la sesión actual
  // y la BD sigue sin tener ningún timestamp nuevo.
  if (cached.fromMemory && cached.versionToken === null && remoteToken === null) {
    return true;
  }
  return false;
};
