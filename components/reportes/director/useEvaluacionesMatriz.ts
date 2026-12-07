import { useState, useEffect, useMemo, useCallback } from 'react';
import { doc, getDoc, getFirestore } from 'firebase/firestore';
import { Evaluaciones } from '@/features/types/types';
import { FilterOption } from '@/components/reportes/CustomFilterDropdown';
import {
  BaremoDecisiones,
  DEFAULT_BAREMO_DECISIONES,
} from '@/components/modals/ConfigurarBaremoModal';
import {
  EtapaMatrizConfig,
  GradoConfigAssignment,
  getEtapasFromConfig,
} from '@/components/modals/ConfigurarMatrizModal';
import { toast } from 'react-toastify';
import { resolveMatrizGradosForEvaluacion } from '@/features/utils/matrizCampanasUtils';

export type EtapaKey = 'edi' | 'ep1' | 'ep2' | 'ep3' | string;

/**
 * Normaliza el nombre corto de una etapa para etiquetas en selectores y gráficos.
 */
export const getEtapaNombreCorto = (
  etapa: Pick<EtapaMatrizConfig, 'id' | 'codigo' | 'nombre'>
): string => {
  const id = (etapa.id || etapa.codigo || '').toLowerCase();
  const nombre = (etapa.nombre || '').trim();
  if (id === 'edi' && (!nombre || /diagn[oó]stic/i.test(nombre))) {
    return 'Diagnóstica';
  }
  const epMatch = id.match(/^ep(\d+)$/i);
  if (epMatch && (!nombre || /^evaluaci[oó]n\s+progresiva\s+\d+$/i.test(nombre))) {
    return `Progresiva ${epMatch[1]}`;
  }
  if (nombre) {
    return nombre.replace(/^Evaluaci[oó]n\s+(?:de\s+)?/i, '').trim() || nombre;
  }
  return (etapa.codigo || id).toUpperCase();
};

export const formatEtapaOptionLabel = (
  etapa: Pick<EtapaMatrizConfig, 'id' | 'codigo' | 'nombre'>
): string => {
  const code = (etapa.codigo || etapa.id || '').toUpperCase();
  return `${code} · ${getEtapaNombreCorto(etapa)}`;
};

export const formatEtapaTendenciasLabel = (
  etapa: Pick<EtapaMatrizConfig, 'id' | 'codigo' | 'nombre'>
): string => {
  const code = (etapa.codigo || etapa.id || '').toUpperCase();
  return `${code} (${getEtapaNombreCorto(etapa)})`;
};

/**
 * Determina si una asignación de grado/categoría tiene al menos una evaluación asignada
 * en cualquiera de sus etapas (legadas o dinámicas).
 */
export const hasEvaluacionAsignadaEnMatriz = (
  asgn?: GradoConfigAssignment | null
): boolean => {
  if (!asgn) return false;
  const etapas = getEtapasFromConfig(asgn);
  if (etapas.some((et) => Boolean(et.evaluacionId && et.evaluacionId.trim()))) {
    return true;
  }
  return Boolean(asgn.ediId || asgn.ep1Id || asgn.ep2Id);
};

/**
 * Resuelve el ID de evaluación preferido dentro de una asignación de matriz.
 */
export const resolvePreferredEvalIdFromAssignment = (
  asgn?: GradoConfigAssignment | null,
  preferredEtapaKey?: string
): string | undefined => {
  if (!asgn) return undefined;
  const etapas = getEtapasFromConfig(asgn);
  if (preferredEtapaKey) {
    const matched = etapas.find(
      (e) =>
        e.id.toLowerCase() === preferredEtapaKey.toLowerCase() &&
        Boolean(e.evaluacionId && e.evaluacionId.trim())
    );
    if (matched?.evaluacionId) return matched.evaluacionId;
  }
  const ep1 = etapas.find(
    (e) => e.id.toLowerCase() === 'ep1' && Boolean(e.evaluacionId && e.evaluacionId.trim())
  );
  if (ep1?.evaluacionId) return ep1.evaluacionId;
  const firstConfigured = etapas.find((e) => Boolean(e.evaluacionId && e.evaluacionId.trim()));
  if (firstConfigured?.evaluacionId) return firstConfigured.evaluacionId;
  return asgn.ep1Id || asgn.ediId || asgn.ep2Id || undefined;
};

export interface EtapaVisualPalette {
  barBg: string;
  barBorder: string;
  lineBorder: string;
  lineBg: string;
  pillActive: string;
  pillOutline: string;
  cardBadge: string;
  cardBorderHover: string;
}

const ETAPA_PALETTES: EtapaVisualPalette[] = [
  {
    barBg: 'rgba(59, 130, 246, 0.85)',
    barBorder: '#2563eb',
    lineBorder: '#2563eb',
    lineBg: 'rgba(37, 99, 235, 0.1)',
    pillActive: 'bg-blue-600 text-white border-blue-600 shadow-2xs',
    pillOutline: 'text-blue-700 bg-blue-50 border-blue-300',
    cardBadge: 'bg-blue-50 text-blue-700 border-blue-200/70',
    cardBorderHover: 'hover:border-blue-300',
  },
  {
    barBg: 'rgba(245, 158, 11, 0.85)',
    barBorder: '#d97706',
    lineBorder: '#d97706',
    lineBg: 'rgba(217, 119, 6, 0.1)',
    pillActive: 'bg-amber-500 text-white border-amber-500 shadow-2xs',
    pillOutline: 'text-amber-700 bg-amber-50 border-amber-300',
    cardBadge: 'bg-amber-50 text-amber-700 border-amber-200/70',
    cardBorderHover: 'hover:border-amber-300',
  },
  {
    barBg: 'rgba(16, 185, 129, 0.85)',
    barBorder: '#059669',
    lineBorder: '#059669',
    lineBg: 'rgba(5, 150, 105, 0.1)',
    pillActive: 'bg-emerald-600 text-white border-emerald-600 shadow-2xs',
    pillOutline: 'text-emerald-700 bg-emerald-50 border-emerald-300',
    cardBadge: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
    cardBorderHover: 'hover:border-emerald-300',
  },
  {
    barBg: 'rgba(139, 92, 246, 0.85)',
    barBorder: '#7c3aed',
    lineBorder: '#7c3aed',
    lineBg: 'rgba(124, 58, 237, 0.1)',
    pillActive: 'bg-violet-600 text-white border-violet-600 shadow-2xs',
    pillOutline: 'text-violet-700 bg-violet-50 border-violet-300',
    cardBadge: 'bg-violet-50 text-violet-700 border-violet-200/70',
    cardBorderHover: 'hover:border-violet-300',
  },
  {
    barBg: 'rgba(236, 72, 153, 0.85)',
    barBorder: '#db2777',
    lineBorder: '#db2777',
    lineBg: 'rgba(219, 39, 119, 0.1)',
    pillActive: 'bg-pink-600 text-white border-pink-600 shadow-2xs',
    pillOutline: 'text-pink-700 bg-pink-50 border-pink-300',
    cardBadge: 'bg-pink-50 text-pink-700 border-pink-200/70',
    cardBorderHover: 'hover:border-pink-300',
  },
  {
    barBg: 'rgba(99, 102, 241, 0.85)',
    barBorder: '#4f46e5',
    lineBorder: '#4f46e5',
    lineBg: 'rgba(79, 70, 229, 0.1)',
    pillActive: 'bg-indigo-600 text-white border-indigo-600 shadow-2xs',
    pillOutline: 'text-indigo-700 bg-indigo-50 border-indigo-300',
    cardBadge: 'bg-indigo-50 text-indigo-700 border-indigo-200/70',
    cardBorderHover: 'hover:border-indigo-300',
  },
];

export const getEtapaPalette = (stageKey: string, idx: number = 0): EtapaVisualPalette => {
  const k = (stageKey || '').toLowerCase();
  if (k === 'edi') return ETAPA_PALETTES[0];
  if (k === 'ep1') return ETAPA_PALETTES[1];
  if (k === 'ep2') return ETAPA_PALETTES[2];
  if (k === 'ep3') return ETAPA_PALETTES[3];
  if (k === 'es') return ETAPA_PALETTES[4];
  const epMatch = k.match(/^ep(\d+)$/);
  if (epMatch) {
    const num = parseInt(epMatch[1], 10);
    return ETAPA_PALETTES[num % ETAPA_PALETTES.length];
  }
  return ETAPA_PALETTES[idx % ETAPA_PALETTES.length];
};

/**
 * Determina si una evaluación está configurada en algún slot longitudinal (EDI, EP1, EP2, EP3, etc.)
 * en el mapa de asignaciones de grados y categorías de la matriz.
 */
export const isEvaluacionEnMatriz = (
  evaluacionId?: string,
  matrizConfigGrados?: Record<string, any>
): boolean => {
  if (!evaluacionId || !matrizConfigGrados) return false;
  return Object.values(matrizConfigGrados).some((asgn: any) => {
    if (!asgn) return false;
    if (
      asgn.ediId === evaluacionId ||
      asgn.ep1Id === evaluacionId ||
      asgn.ep2Id === evaluacionId
    ) {
      return true;
    }
    const etapas = getEtapasFromConfig(asgn);
    return etapas.some((et) => et.evaluacionId === evaluacionId);
  });
};

interface UseEvaluacionesMatrizProps {
  grado?: number | string;
  evaluacion?: Evaluaciones;
  evaluacionesDb?: Evaluaciones[];
  selectedCategoriaId?: number;
  onSelectEvaluacion?: (idEvaluacion: string, mesDelExamen?: number, grado?: number | string) => void;
}

export const useEvaluacionesMatriz = ({
  grado,
  evaluacion,
  evaluacionesDb = [],
  selectedCategoriaId,
  onSelectEvaluacion,
}: UseEvaluacionesMatrizProps) => {
  const [matrizDocData, setMatrizDocData] = useState<Record<string, any> | null>(null);
  const [baremoDecisiones, setBaremoDecisiones] = useState<BaremoDecisiones>(DEFAULT_BAREMO_DECISIONES);
  const [loadingConfig, setLoadingConfig] = useState<boolean>(true);
  const [fetchedEvaluationsMap, setFetchedEvaluationsMap] = useState<Record<string, Evaluaciones>>({});

  // 1. Cargar documento configuraciones/matriz_resultados de Firestore
  useEffect(() => {
    let isMounted = true;
    const fetchConfig = async () => {
      try {
        setLoadingConfig(true);
        const db = getFirestore();
        const cfgRef = doc(db, 'configuraciones', 'matriz_resultados');
        const snap = await getDoc(cfgRef);
        if (snap.exists() && isMounted) {
          const data = snap.data();
          setMatrizDocData(data || null);
          if (data?.baremoDecisiones) {
            setBaremoDecisiones({
              critico: Number(data.baremoDecisiones.critico) || DEFAULT_BAREMO_DECISIONES.critico,
              alto: Number(data.baremoDecisiones.alto) || DEFAULT_BAREMO_DECISIONES.alto,
              medio: Number(data.baremoDecisiones.medio) || DEFAULT_BAREMO_DECISIONES.medio,
            });
          }
        }
      } catch (error) {
        console.error('Error al cargar configuraciones/matriz_resultados:', error);
      } finally {
        if (isMounted) setLoadingConfig(false);
      }
    };
    fetchConfig();
    return () => {
      isMounted = false;
    };
  }, []);

  const resolvedCampana = useMemo(
    () => resolveMatrizGradosForEvaluacion(matrizDocData, evaluacion?.id),
    [matrizDocData, evaluacion?.id]
  );

  const matrizConfigGrados = resolvedCampana.grados;

  // Categoría efectiva: prioriza la seleccionada en las pestañas de área, o la de la evaluación actual
  const effectiveCategoriaId = useMemo(() => {
    if (selectedCategoriaId !== undefined && selectedCategoriaId !== null) {
      return Number(selectedCategoriaId);
    }
    if (evaluacion?.categoria !== undefined && evaluacion?.categoria !== null) {
      return Number(evaluacion.categoria);
    }
    return 1;
  }, [selectedCategoriaId, evaluacion?.categoria]);

  // Grado efectivo: prioriza el grado explícito o el de la evaluación actual
  const effectiveGrado = useMemo(() => {
    if (grado !== undefined && grado !== '') return Number(grado);
    if (evaluacion?.grado !== undefined && evaluacion?.grado !== null) return Number(evaluacion.grado);
    return 2;
  }, [grado, evaluacion?.grado]);

  // 2. Obtener la asignación para el grado y categoría efectiva
  const gradoAssignment = useMemo(() => {
    const g = effectiveGrado;
    const c = effectiveCategoriaId;
    return (
      matrizConfigGrados[`${g}_${c}`] ||
      matrizConfigGrados[`${g}`] ||
      null
    );
  }, [effectiveGrado, effectiveCategoriaId, matrizConfigGrados]);

  const etapasConfig = useMemo<EtapaMatrizConfig[]>(() => {
    return getEtapasFromConfig(gradoAssignment || undefined);
  }, [gradoAssignment]);

  const assignedEvalIds = useMemo(() => {
    return etapasConfig
      .map((e) => (e.evaluacionId || '').trim())
      .filter((id): id is string => Boolean(id));
  }, [etapasConfig]);

  // 3. Fallback: Si alguna evaluación asignada no está en evaluacionesDb, cargarla individualmente
  useEffect(() => {
    const idsToFetch = assignedEvalIds.filter(
      (id) => !evaluacionesDb.some((e) => e.id === id) && !fetchedEvaluationsMap[id]
    );

    if (idsToFetch.length === 0) return;

    let isMounted = true;
    const fetchMissing = async () => {
      const db = getFirestore();
      const updates: Record<string, Evaluaciones> = {};

      await Promise.all(
        idsToFetch.map(async (id) => {
          try {
            const snap = await getDoc(doc(db, 'evaluaciones', id));
            if (snap.exists()) {
              updates[id] = { id: snap.id, ...snap.data() } as Evaluaciones;
            }
          } catch (e) {
            console.error(`Error al recuperar evaluación ${id}:`, e);
          }
        })
      );

      if (isMounted && Object.keys(updates).length > 0) {
        setFetchedEvaluationsMap((prev) => ({ ...prev, ...updates }));
      }
    };

    fetchMissing();
    return () => {
      isMounted = false;
    };
  }, [assignedEvalIds, evaluacionesDb, fetchedEvaluationsMap]);

  // 4. Resolver las instancias de evaluación por etapa
  const findEval = useCallback(
    (id?: string): Evaluaciones | null => {
      if (!id) return null;
      if (evaluacion?.id === id) return evaluacion;
      const foundInList = evaluacionesDb.find((e) => e.id === id);
      if (foundInList) return foundInList;
      return fetchedEvaluationsMap[id] || null;
    },
    [evaluacion, evaluacionesDb, fetchedEvaluationsMap]
  );

  const evalByEtapa = useMemo(() => {
    const map: Record<string, Evaluaciones | null> = {};
    etapasConfig.forEach((et) => {
      map[et.id] = findEval(et.evaluacionId);
    });
    return map;
  }, [etapasConfig, findEval]);

  const evalEdi = useMemo(() => evalByEtapa['edi'] || findEval(gradoAssignment?.ediId), [evalByEtapa, findEval, gradoAssignment?.ediId]);
  const evalEp1 = useMemo(() => evalByEtapa['ep1'] || findEval(gradoAssignment?.ep1Id), [evalByEtapa, findEval, gradoAssignment?.ep1Id]);
  const evalEp2 = useMemo(() => evalByEtapa['ep2'] || findEval(gradoAssignment?.ep2Id), [evalByEtapa, findEval, gradoAssignment?.ep2Id]);

  // 5. Determinar la etapa activa dinámicamente
  const selectedEtapa = useMemo<EtapaKey>(() => {
    if (evaluacion?.id) {
      const matched = etapasConfig.find((et) => et.evaluacionId === evaluacion.id);
      if (matched) return matched.id;

      const name = (evaluacion.nombre || '').toLowerCase();
      if (name.includes('diagnostica') || name.includes('edi')) return 'edi';
      const progMatch = name.match(/progresiva\s*(\d+)|ep\s*(\d+)/i);
      if (progMatch) {
        const num = progMatch[1] || progMatch[2];
        return `ep${num}`;
      }
      if (name.includes('salida')) {
        const salidaEtapa = etapasConfig.find((et) => et.id.toLowerCase() === 'es');
        if (salidaEtapa) return salidaEtapa.id;
      }
    }
    if (evalByEtapa['ep1']) return 'ep1';
    if (evalByEtapa['edi']) return 'edi';
    const firstWithEval = etapasConfig.find((et) => Boolean(evalByEtapa[et.id]));
    if (firstWithEval) return firstWithEval.id;
    return etapasConfig[0]?.id || 'ep1';
  }, [evaluacion?.id, evaluacion?.nombre, etapasConfig, evalByEtapa]);

  // 6. Opciones dinámicas para el selector de evaluación
  const etapaOptions: FilterOption[] = useMemo(() => {
    return etapasConfig.map((et) => {
      const evalObj = evalByEtapa[et.id];
      return {
        value: et.id,
        label: formatEtapaOptionLabel(et),
        badge: evalObj ? '✓ Asignada' : 'Sin asignar',
        badgeType: (evalObj ? 'success' : 'neutral') as 'success' | 'neutral',
      };
    });
  }, [etapasConfig, evalByEtapa]);

  // 7. Handler para cambiar de etapa
  const handleSelectEtapa = useCallback(
    (etapaKey: string) => {
      const etapaObj = etapasConfig.find((et) => et.id === etapaKey);
      const target = evalByEtapa[etapaKey] || null;
      const label = etapaObj ? formatEtapaTendenciasLabel(etapaObj) : etapaKey.toUpperCase();

      if (!target) {
        toast.info(
          `La evaluación ${label} aún no está asignada en la configuración regional para este grado.`
        );
        return;
      }

      if (target.id === evaluacion?.id) {
        return; // Ya está seleccionada
      }

      if (onSelectEvaluacion && target.id) {
        const monthNum =
          target.mesDelExamen !== undefined && target.mesDelExamen !== null
            ? Number(target.mesDelExamen)
            : undefined;
        onSelectEvaluacion(target.id, monthNum, target.grado ?? effectiveGrado);
      }
    },
    [etapasConfig, evalByEtapa, evaluacion?.id, effectiveGrado, onSelectEvaluacion]
  );

  // 8. Handler para cambiar de categoría de área curricular
  const handleSelectCategoria = useCallback(
    (catId: number): boolean => {
      const g = effectiveGrado;
      const assignment = matrizConfigGrados[`${g}_${catId}`];
      let targetId = resolvePreferredEvalIdFromAssignment(assignment, selectedEtapa);

      // Fallback: buscar en evaluacionesDb una evaluación activa para ese grado y categoría
      if (!targetId && evaluacionesDb.length > 0) {
        const match = evaluacionesDb.find(
          (e) =>
            Number(e.grado) === Number(g) &&
            Number(e.categoria) === Number(catId)
        );
        if (match?.id) targetId = match.id;
      }

      if (targetId && onSelectEvaluacion) {
        const targetEval = findEval(targetId);
        const targetMonth =
          targetEval?.mesDelExamen !== undefined && targetEval?.mesDelExamen !== null
            ? Number(targetEval.mesDelExamen)
            : undefined;
        onSelectEvaluacion(targetId, targetMonth, targetEval?.grado || g);
        return true;
      }

      return false;
    },
    [effectiveGrado, matrizConfigGrados, selectedEtapa, evaluacionesDb, onSelectEvaluacion, findEval]
  );

  const isEvaluacionConfigurada = useMemo(() => {
    return isEvaluacionEnMatriz(evaluacion?.id, matrizConfigGrados);
  }, [evaluacion?.id, matrizConfigGrados]);

  return {
    selectedEtapa,
    etapaOptions,
    etapasConfig,
    evalByEtapa,
    evalEdi,
    evalEp1,
    evalEp2,
    matrizConfigGrados,
    campanaActual: {
      id: resolvedCampana.campanaId,
      nombre: resolvedCampana.campanaNombre,
      isDefault: resolvedCampana.isDefaultCampana,
    },
    baremoDecisiones,
    loadingConfig,
    isEvaluacionConfigurada,
    handleSelectEtapa,
    handleSelectCategoria,
    findEval,
  };
};

export default useEvaluacionesMatriz;
