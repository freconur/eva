import type {
  ActuacionCatalogoItem,
  EstudianteEvolutivo,
} from '@/components/reportes/estudiante/useDocenteEvolucionEstudiantes';
import type { CategoriaHabilidadRango } from '@/features/types/types';
import type {
  OuterCategoriaAutonomiaStats,
  OuterCategoriaEstudiantesAutonomiaStats,
} from './CategoriasOuterRingSvg';
import {
  determinarNivelActuacion,
  type NivelActuacionItem,
} from '@/features/utils/nivelesActuacion';
import { converSeccion } from '@/fuctions/regiones';

export interface SeccionEtapaDetalle {
  etapaKey: string;
  etapaLabel: string;
  totalParticipantes: number;
  promedioPuntaje: number;
  promedioPorcentaje: number;
  promedioCorrectas: number;
  maxPuntaje: number;
  tasaLogroPorActuacion: Record<number, number>; // order -> % (0 - 100)
}

export interface SeccionDetalleAnalytics {
  id: string;
  label: string;
  docenteNombre: string;
  totalEstudiantes: number;
  estudiantes?: EstudianteEvolutivo[];
  etapas: Record<string, SeccionEtapaDetalle>;
  deltaPuntaje: number;
  deltaPorcentaje: number;
}

export interface BuildSeccionDetalleParams {
  id: string;
  label: string;
  docenteNombre: string;
  estudiantes: EstudianteEvolutivo[];
  etapasConfiguradas: { key: string; label: string }[];
  catalogoActuaciones: ActuacionCatalogoItem[];
}

/**
 * Calcula las métricas longitudinales consolidadas (promedios y tasa de logro por pregunta)
 * para un grupo/sección de estudiantes a lo largo de las etapas configuradas.
 */
export function buildSeccionDetalleAnalytics({
  id,
  label,
  docenteNombre,
  estudiantes,
  etapasConfiguradas,
  catalogoActuaciones,
}: BuildSeccionDetalleParams): SeccionDetalleAnalytics {
  const etapasObj: Record<string, SeccionEtapaDetalle> = {};

  etapasConfiguradas.forEach((etapa) => {
    const alumnosConEtapa = estudiantes.filter(
      (e) =>
        e.etapas &&
        e.etapas[etapa.key] &&
        (e.etapas[etapa.key].puntaje !== undefined ||
          e.etapas[etapa.key].porcentaje !== undefined)
    );
    const count = alumnosConEtapa.length;
    const sumPts = alumnosConEtapa.reduce(
      (acc, e) => acc + (e.etapas[etapa.key]?.puntaje || 0),
      0
    );
    const sumPct = alumnosConEtapa.reduce(
      (acc, e) => acc + (e.etapas[etapa.key]?.porcentaje || 0),
      0
    );
    const sumCorr = alumnosConEtapa.reduce(
      (acc, e) => acc + (e.etapas[etapa.key]?.respuestasCorrectas || 0),
      0
    );
    const maxP = alumnosConEtapa[0]?.etapas?.[etapa.key]?.maxPuntaje || 20;

    const tasaLogro: Record<number, number> = {};
    catalogoActuaciones.forEach((act) => {
      if (count === 0) {
        tasaLogro[act.order] = 0;
        return;
      }
      const acertaron = alumnosConEtapa.filter(
        (e) => e.etapas[etapa.key]?.actuacionesResultados?.[act.order] === 2
      ).length;
      tasaLogro[act.order] = Number(((acertaron / count) * 100).toFixed(1));
    });

    etapasObj[etapa.key] = {
      etapaKey: etapa.key,
      etapaLabel: etapa.label,
      totalParticipantes: count,
      promedioPuntaje: count > 0 ? Number((sumPts / count).toFixed(1)) : 0,
      promedioPorcentaje: count > 0 ? Number((sumPct / count).toFixed(1)) : 0,
      promedioCorrectas: count > 0 ? Number((sumCorr / count).toFixed(1)) : 0,
      maxPuntaje: maxP,
      tasaLogroPorActuacion: tasaLogro,
    };
  });

  const keys = etapasConfiguradas.map((e) => e.key);
  const firstKey = keys[0];
  const lastKey = keys[keys.length - 1];
  const firstEtapa = firstKey ? etapasObj[firstKey] : undefined;
  const lastEtapa = lastKey ? etapasObj[lastKey] : undefined;

  const deltaPuntaje =
    firstEtapa &&
    lastEtapa &&
    firstEtapa.totalParticipantes > 0 &&
    lastEtapa.totalParticipantes > 0
      ? Number((lastEtapa.promedioPuntaje - firstEtapa.promedioPuntaje).toFixed(1))
      : 0;

  const deltaPorcentaje =
    firstEtapa &&
    lastEtapa &&
    firstEtapa.totalParticipantes > 0 &&
    lastEtapa.totalParticipantes > 0
      ? Number(
          (lastEtapa.promedioPorcentaje - firstEtapa.promedioPorcentaje).toFixed(1)
        )
      : 0;

  return {
    id,
    label,
    docenteNombre,
    totalEstudiantes: estudiantes.length,
    estudiantes,
    etapas: etapasObj,
    deltaPuntaje,
    deltaPorcentaje,
  };
}

export interface BuildSeccionesDocenteParams {
  estudiantes: EstudianteEvolutivo[];
  etapasConfiguradas: { key: string; label: string }[];
  catalogoActuaciones: ActuacionCatalogoItem[];
  availableSections?: { id: string | number; name: string }[];
  docenteNombre?: string;
}

/**
 * Resuelve una etiqueta legible para el código o nombre de una sección escolar.
 */
export function resolveSeccionDisplayLabel(
  rawSeccion: string,
  availableSections?: { id: string | number; name: string }[]
): string {
  const cleaned = String(rawSeccion || '').trim();
  if (!cleaned || cleaned === 'sin_seccion') {
    return 'Aula General';
  }
  const matched = availableSections?.find(
    (s) => String(s.id).trim().toLowerCase() === cleaned.toLowerCase()
  );
  if (matched?.name) {
    return /secci[oó]n/i.test(matched.name)
      ? matched.name
      : `Sección ${matched.name}`;
  }
  const numSec = Number(cleaned);
  const converted = !Number.isNaN(numSec) ? converSeccion(numSec) : undefined;
  return `Sección ${converted || cleaned}`;
}

/**
 * Agrupa los estudiantes evolutivos de un docente por su sección y calcula
 * las analíticas de Diana Polar para cada aula a su cargo.
 */
export function buildSeccionesDetalleListForDocente({
  estudiantes,
  etapasConfiguradas,
  catalogoActuaciones,
  availableSections = [],
  docenteNombre = 'Docente',
}: BuildSeccionesDocenteParams): SeccionDetalleAnalytics[] {
  if (!estudiantes || estudiantes.length === 0) return [];

  const groupsMap = new Map<string, EstudianteEvolutivo[]>();
  estudiantes.forEach((est) => {
    const rawKey = String(est.seccion ?? '').trim() || 'sin_seccion';
    const current = groupsMap.get(rawKey);
    if (current) {
      current.push(est);
    } else {
      groupsMap.set(rawKey, [est]);
    }
  });

  return Array.from(groupsMap.entries())
    .map(([secId, alumnos]) => {
      const label = resolveSeccionDisplayLabel(secId, availableSections);
      return buildSeccionDetalleAnalytics({
        id: secId,
        label,
        docenteNombre,
        estudiantes: alumnos,
        etapasConfiguradas,
        catalogoActuaciones,
      });
    })
    .sort((a, b) => a.label.localeCompare(b.label));
}

const CATEGORIA_ESTUDIANTE_AUTONOMIA_UMBRAL_PCT = 85;

/**
 * Calcula cuántos estudiantes únicos de un conjunto alcanzaron Autonomía en el bloque
 * (>= 85% de las preguntas del bloque en nivel Autonomía) y cuántos aún no lo logran.
 */
function computeCategoriaEstudiantesAutonomiaStats(
  matching: ActuacionCatalogoItem[],
  estudiantes?: EstudianteEvolutivo[],
  etapasEvaluadas?: { key: string }[],
  nivelesActuacionGlobal?: NivelActuacionItem[]
): OuterCategoriaEstudiantesAutonomiaStats | undefined {
  if (
    matching.length === 0 ||
    !Array.isArray(estudiantes) ||
    estudiantes.length === 0 ||
    !Array.isArray(etapasEvaluadas) ||
    etapasEvaluadas.length === 0
  ) {
    return undefined;
  }

  let totalEstudiantes = 0;
  let lograronAutonomia = 0;

  for (const student of estudiantes) {
    const tieneEvaluacion = etapasEvaluadas.some((et) => Boolean(student.etapas?.[et.key]));
    if (!tieneEvaluacion) continue;

    totalEstudiantes++;
    let preguntasEnAutonomia = 0;

    for (const act of matching) {
      let superadas = 0;
      for (const et of etapasEvaluadas) {
        if (student.etapas?.[et.key]?.actuacionesResultados?.[act.order] === 2) {
          superadas++;
        }
      }
      const nivel = determinarNivelActuacion(
        superadas,
        etapasEvaluadas.length,
        nivelesActuacionGlobal
      );
      if (
        nivel?.key === 'autonomia' ||
        nivel?.nombre?.toLowerCase().includes('autonom')
      ) {
        preguntasEnAutonomia++;
      }
    }

    const porcentajeEstudiante = (preguntasEnAutonomia / matching.length) * 100;
    if (porcentajeEstudiante >= CATEGORIA_ESTUDIANTE_AUTONOMIA_UMBRAL_PCT) {
      lograronAutonomia++;
    }
  }

  if (totalEstudiantes === 0) return undefined;

  const noLograronAutonomia = totalEstudiantes - lograronAutonomia;
  const porcentajeLograron = Math.round((lograronAutonomia / totalEstudiantes) * 100);
  const porcentajeNoLograron = 100 - porcentajeLograron;

  return {
    totalEstudiantes,
    lograronAutonomia,
    noLograronAutonomia,
    porcentajeLograron,
    porcentajeNoLograron,
  };
}

/**
 * Calcula las estadísticas del anillo exterior de categorías para un aula/sección
 * usando el acumulado de registros alumno-pregunta en nivel Autonomía sobre el total
 * de evaluados en las preguntas del bloque (Opción A: promedio real del aula),
 * y opcionalmente el desglose de estudiantes únicos que lograron Autonomía en el bloque.
 */
export function buildAulaCategoriasStatsMap(
  categorias: CategoriaHabilidadRango[] | undefined,
  catalogoActuaciones: ActuacionCatalogoItem[],
  distribucionPorActuacionMap: Record<
    number,
    {
      autonomia: number;
      consolidacion?: number;
      iniciandose?: number;
      por_desarrollo?: number;
      total: number;
    }
  >,
  estudiantes?: EstudianteEvolutivo[],
  etapasEvaluadas?: { key: string }[],
  nivelesActuacionGlobal?: NivelActuacionItem[]
): Record<string, OuterCategoriaAutonomiaStats> {
  if (!Array.isArray(categorias) || categorias.length === 0) return {};

  const result: Record<string, OuterCategoriaAutonomiaStats> = {};
  for (const cat of categorias) {
    const matching = catalogoActuaciones.filter(
      (act) => act.order >= cat.desde && act.order <= cat.hasta
    );
    let enAutonomia = 0;
    let enConsolidacion = 0;
    let enIniciandose = 0;
    let enPorDesarrollo = 0;
    let totalRegistros = 0;

    for (const act of matching) {
      const dist = distribucionPorActuacionMap[act.order];
      if (dist && dist.total > 0) {
        enAutonomia += dist.autonomia || 0;
        enConsolidacion += dist.consolidacion || 0;
        enIniciandose += dist.iniciandose || 0;
        enPorDesarrollo += dist.por_desarrollo || 0;
        totalRegistros += dist.total;
      }
    }

    const porcentajeAutonomia =
      totalRegistros > 0 ? Math.round((enAutonomia / totalRegistros) * 100) : 0;
    const porcentajeRestante =
      totalRegistros > 0 ? 100 - porcentajeAutonomia : 0;
    const estudiantesAutonomia = computeCategoriaEstudiantesAutonomiaStats(
      matching,
      estudiantes,
      etapasEvaluadas,
      nivelesActuacionGlobal
    );

    result[cat.id] = {
      totalPreguntas: totalRegistros,
      enAutonomia,
      porcentajeAutonomia,
      porcentajeRestante,
      nivelesCounts: {
        por_desarrollo: enPorDesarrollo,
        iniciandose: enIniciandose,
        consolidacion: enConsolidacion,
        autonomia: enAutonomia,
      },
      ...(estudiantesAutonomia ? { estudiantesAutonomia } : {}),
    };
  }
  return result;
}

export interface AulaPromedioGlobalData {
  promedioPorcentaje: number;
  tasaLogroPorActuacion: Record<number, number>;
}

/**
 * Calcula el Promedio Global consolidado del aula a través de las etapas activas
 * para cada habilidad/actuación del catálogo, además del promedio general.
 */
export function buildAulaPromedioGlobalEtapa(
  catalogoActuaciones: ActuacionCatalogoItem[],
  seccionData: SeccionDetalleAnalytics | undefined,
  activeEtapas: { key: string }[]
): AulaPromedioGlobalData | null {
  if (
    !seccionData ||
    !Array.isArray(catalogoActuaciones) ||
    catalogoActuaciones.length === 0 ||
    !Array.isArray(activeEtapas) ||
    activeEtapas.length === 0
  ) {
    return null;
  }

  const tasaLogroPorActuacion: Record<number, number> = {};
  let sumaGlobal = 0;

  for (const act of catalogoActuaciones) {
    let sumaAct = 0;
    for (const et of activeEtapas) {
      sumaAct += seccionData.etapas?.[et.key]?.tasaLogroPorActuacion?.[act.order] ?? 0;
    }
    const promAct = Number((sumaAct / activeEtapas.length).toFixed(1));
    tasaLogroPorActuacion[act.order] = promAct;
    sumaGlobal += promAct;
  }

  const promedioPorcentaje = Number((sumaGlobal / catalogoActuaciones.length).toFixed(1));
  return {
    promedioPorcentaje,
    tasaLogroPorActuacion,
  };
}

export type RadarHoverSource = 'svg' | 'table';

export interface RadarHoverState {
  order: number | null;
  source: RadarHoverSource | null;
}

export interface RadarHoverStore {
  getState: () => RadarHoverState;
  setHovered: (order: number | null, source?: RadarHoverSource) => void;
  subscribe: (listener: () => void) => () => void;
}

/**
 * Store externo ligero para sincronizar el hover entre filas/tabla y el gráfico SVG
 * sin provocar re-renderizados completos de todo el árbol del radar.
 */
export function createRadarHoverStore(): RadarHoverStore {
  let state: RadarHoverState = { order: null, source: null };
  const listeners = new Set<() => void>();

  return {
    getState: () => state,
    setHovered: (order, source) => {
      const nextSource = order === null ? null : source ?? null;
      if (state.order === order && state.source === nextSource) return;
      state = { order, source: nextSource };
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export type CriticalItemSortDir = 'none' | 'desc' | 'asc';

export function nextCriticalItemSort(current: CriticalItemSortDir): CriticalItemSortDir {
  if (current === 'none') return 'desc';
  if (current === 'desc') return 'asc';
  return 'none';
}

export function sortRowsByCriticalItem<
  T extends { topPregunta?: { prevPct: number; order?: number; pregunta?: number } | null }
>(rows: T[], dir: CriticalItemSortDir): T[] {
  if (dir === 'none' || rows.length <= 1) return rows;
  return [...rows].sort((a, b) => {
    const aHas = !!a.topPregunta;
    const bHas = !!b.topPregunta;
    if (!aHas && !bHas) return 0;
    if (!aHas) return 1;
    if (!bHas) return -1;
    const diff = (a.topPregunta!.prevPct ?? 0) - (b.topPregunta!.prevPct ?? 0);
    if (diff !== 0) return dir === 'asc' ? diff : -diff;
    const aOrder = a.topPregunta!.order ?? a.topPregunta!.pregunta ?? 0;
    const bOrder = b.topPregunta!.order ?? b.topPregunta!.pregunta ?? 0;
    return dir === 'asc' ? aOrder - bOrder : bOrder - aOrder;
  });
}
