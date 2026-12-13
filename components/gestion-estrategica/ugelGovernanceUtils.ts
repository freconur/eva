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
import { regiones, regionTexto } from '@/fuctions/regiones';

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

export const PROPUESTAS_COLLECTION = 'gestion-estrategica-foda-propuestas';
export const FODA_COLLECTION = 'gestion-estrategica-foda';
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
}: {
  role: 'director' | 'docente' | 'especialista' | 'admin';
  dni: string | number;
  regionId?: string | number | null;
  filterUgel?: string;
  campanaId: string;
  year: number;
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
  return `${cleanDni}_${campanaId}_${year}`;
};

export const getDraftStorageScopeKey = ({
  role,
  dni,
  regionId,
  filterUgel,
  campanaId,
  year,
}: {
  role: 'director' | 'docente' | 'especialista' | 'admin';
  dni: string | number;
  regionId?: string | number | null;
  filterUgel?: string;
  campanaId: string;
  year: number;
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

export const stripEmptyFodaRows = (
  rows: Record<string, FodaEntryLike | Partial<FodaEntryLike>>
): Record<string, Partial<FodaEntryLike>> => {
  const result: Record<string, Partial<FodaEntryLike>> = {};

  Object.entries(rows || {}).forEach(([rowKey, entry]) => {
    if (!entry) return;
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
      Object.entries(entry.metasDirectorPorSeccion).forEach(([secKey, hitoMap]) => {
        if (!hitoMap) return;
        const cleanedHitoMap: Record<number, { cantidad?: string; porcentaje?: string }> = {};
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

    const cleanedProblemas = stripEmptyStringsMap(
      entry.arbolProblemas as Record<string, string> | undefined
    );
    if (cleanedProblemas) {
      cleaned.arbolProblemas = cleanedProblemas as unknown as ArbolProblemasData;
    }

    const cleanedObjetivos = stripEmptyStringsMap(
      entry.arbolObjetivos as Record<string, string> | undefined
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
      result[rowKey] = cleaned;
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

const formatPathLabel = (path: string[]): string => {
  const joined = path.join('.');
  if (FIELD_LABELS[joined]) return FIELD_LABELS[joined];
  if (path[0] === 'proyeccionesPorHito' && path.length === 2) {
    return `Proyección Hito ${Number(path[1]) + 1}`;
  }
  if (path[0] === 'metasProximoAnio' && path.length === 3) {
    const metric = path[2] === 'cantidad' ? 'N°' : '%';
    return `Metas Próximo Año Hito ${Number(path[1]) + 1} (${metric})`;
  }
  if (path[0] === 'metasDirectorPorSeccion' && path.length === 4) {
    const metric = path[3] === 'cantidad' ? 'N°' : '%';
    return `Metas Sección ${path[1]} · Hito ${Number(path[2]) + 1} (${metric})`;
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
        rowLabel: rowLabelsMap?.[rowKey] || rowKey,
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
  const nextRows: Record<string, any> = JSON.parse(JSON.stringify(baseRows || {}));
  changes.forEach((chg) => {
    if (!chg.rowKey || !Array.isArray(chg.path) || chg.path.length === 0) return;
    if (!isPlainObject(nextRows[chg.rowKey])) {
      nextRows[chg.rowKey] = {};
    }
    setValueAtPath(nextRows[chg.rowKey], chg.path, chg.afterText || '');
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
