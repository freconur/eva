import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useRouter } from 'next/router';
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteField,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { Evaluaciones, PreguntasRespuestas, NivelYPuntaje } from '@/features/types/types';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { getCategoriasParaGrado } from '@/fuctions/categorias';
import { regiones } from '@/fuctions/regiones';
import { currentMonth, currentYear } from '@/fuctions/dates';
import { GradoConfigAssignment, EtapaMatrizConfig, getEtapasFromConfig } from '@/components/modals/ConfigurarMatrizModal';
import {
  BaremoDecisiones,
  DEFAULT_BAREMO_DECISIONES,
} from '@/components/modals/ConfigurarBaremoModal';
import { fetchStageConsolidados } from '@/features/utils/fetchStageConsolidados';

export interface NivelComparativoStat {
  id?: string;
  nivel: string;
  color: string;
  edi?: { cantidad: number; porcentaje: number };
  ep1?: { cantidad: number; porcentaje: number };
  ep2?: { cantidad: number; porcentaje: number };
  [key: string]: any;
}

export interface PreguntaComparativaStat {
  order: number;
  id?: string;
  enunciado?: string;
  edi?: { total: number; correctas: number; porcentaje: number };
  ep1?: { total: number; correctas: number; porcentaje: number };
  ep2?: { total: number; correctas: number; porcentaje: number };
  [key: string]: any;
}

export interface UgelMatrizComparativaRow {
  index: number;
  id: number;
  nombre: string;
  nombreCorto: string;
  totalEstudiantes: {
    edi?: number;
    ep1?: number;
    ep2?: number;
    [key: string]: number | undefined;
  };
  rc: {
    edi?: number;
    ep1?: number;
    ep2?: number;
    [key: string]: number | undefined;
  };
  puntaje: {
    edi?: number;
    ep1?: number;
    ep2?: number;
    [key: string]: number | undefined;
  };
  niveles: NivelComparativoStat[];
  preguntas: Record<number, PreguntaComparativaStat>;
}

export interface SingleEvalDataResult {
  evaluacion: Evaluaciones | null;
  preguntas: PreguntasRespuestas[];
  ugelDataMap: Map<
    number,
    {
      totalEstudiantes: number;
      sumaPuntajes: number;
      puntajePromedio: number;
      rcPromedio: number;
      niveles: Record<string, { cantidad: number; porcentaje: number }>;
      preguntas: Record<number, { total: number; correctas: number; porcentaje: number }>;
    }
  >;
}

const CONFIG_DOC_PATH = 'configuraciones';
const CONFIG_DOC_ID = 'matriz_resultados';

export const DEFAULT_CAMPANA_ID = 'default';
export const DEFAULT_CAMPANA_NAME = 'Campaña Principal';

export interface MatrizCampana {
  id: string;
  nombre: string;
  grados: Record<string, GradoConfigAssignment>;
  createdAt?: string;
  updatedAt?: string;
  isDefault?: boolean;
}

/**
 * Construye el mapa ordenado de campañas a partir del documento `configuraciones/matriz_resultados`,
 * manteniendo las configuraciones existentes de `data.grados` intactas en la campaña principal.
 */
export const buildCampanasFromDoc = (
  data?: Record<string, any> | null
): { campanasMap: Record<string, MatrizCampana>; campanasList: MatrizCampana[] } => {
  const defaultGrados: Record<string, GradoConfigAssignment> =
    data?.grados && typeof data.grados === 'object' ? data.grados : {};
  const defaultNombre =
    typeof data?.defaultCampanaNombre === 'string' && data.defaultCampanaNombre.trim()
      ? data.defaultCampanaNombre.trim()
      : DEFAULT_CAMPANA_NAME;

  const defaultCampana: MatrizCampana = {
    id: DEFAULT_CAMPANA_ID,
    nombre: defaultNombre,
    grados: defaultGrados,
    isDefault: true,
  };

  const campanasMap: Record<string, MatrizCampana> = {
    [DEFAULT_CAMPANA_ID]: defaultCampana,
  };

  const customCampanas: MatrizCampana[] = [];
  if (data?.campanas && typeof data.campanas === 'object') {
    Object.entries(data.campanas).forEach(([id, rawVal]) => {
      if (!id || id === DEFAULT_CAMPANA_ID || !rawVal || typeof rawVal !== 'object') return;
      const val = rawVal as Partial<MatrizCampana>;
      const campana: MatrizCampana = {
        id,
        nombre:
          typeof val.nombre === 'string' && val.nombre.trim() ? val.nombre.trim() : id,
        grados: val.grados && typeof val.grados === 'object' ? val.grados : {},
        createdAt: val.createdAt,
        updatedAt: val.updatedAt,
        isDefault: false,
      };
      campanasMap[id] = campana;
      customCampanas.push(campana);
    });
  }

  customCampanas.sort((a, b) => {
    if (a.createdAt && b.createdAt) {
      return a.createdAt.localeCompare(b.createdAt);
    }
    return a.nombre.localeCompare(b.nombre, 'es');
  });

  return {
    campanasMap,
    campanasList: [defaultCampana, ...customCampanas],
  };
};

/**
 * Genera un identificador seguro para Firestore a partir del nombre de la campaña.
 */
export const generateCampanaId = (nombre: string, existingIds: string[]): string => {
  const baseSlug = nombre
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 32);

  const prefix = baseSlug || 'campana';
  let candidate = `${prefix}_${Date.now().toString(36)}`;
  let counter = 1;
  while (candidate === DEFAULT_CAMPANA_ID || existingIds.includes(candidate)) {
    candidate = `${prefix}_${Date.now().toString(36)}_${counter}`;
    counter += 1;
  }
  return candidate;
};

// =========================================================================
// CONTROL DE LIBERACIÓN TEMPORAL DE EVALUACIONES EDI (MARZO)
// =========================================================================
// Poner en false cuando se desee liberar EDI para todos los grados de primaria.
// Cuando está en true, EDI solo se muestra para 1° y 2° de primaria; 3° a 6° quedan ocultos/pendientes.
export const BLOQUEAR_EDI_3RO_A_6TO = false;

export interface UseMatrizResultadosOptions {
  restrictedUgelId?: number | null;
  allowedGradoIds?: number[] | null;
  /**
   * Indica si se debe calcular/cargar la matriz comparativa (EDI/EP1/EP2...) desde Firestore.
   * Por defecto `true` para compatibilidad; en vistas que inician en Configuración puede enviarse `false`
   * hasta que el usuario ingrese a Tabla Comparativa o Gráficos.
   */
  shouldLoadMatrix?: boolean;
}

export const useMatrizResultados = (options?: UseMatrizResultadosOptions) => {
  const restrictedUgelId = options?.restrictedUgelId ?? null;
  const allowedGradoIds = options?.allowedGradoIds ?? null;
  const shouldLoadMatrix = options?.shouldLoadMatrix ?? true;
  const router = useRouter();
  const { categorias: contextCategorias } = useGlobalContext();

  // Evaluaciones disponibles en el sistema (tipoDeEvaluacion === '1')
  const [evaluacionesDisponibles, setEvaluacionesDisponibles] = useState<Evaluaciones[]>([]);
  const [loadingEvaluaciones, setLoadingEvaluaciones] = useState<boolean>(true);

  // Configuración persistente por grado y categoría: { [`${gradoId}_${categoriaId}`]: { ediId, ep1Id, ep2Id } }
  // Configuración persistente por campaña: la principal conserva `data.grados` intacto
  const [campanasMap, setCampanasMap] = useState<Record<string, MatrizCampana>>({
    [DEFAULT_CAMPANA_ID]: {
      id: DEFAULT_CAMPANA_ID,
      nombre: DEFAULT_CAMPANA_NAME,
      grados: {},
      isDefault: true,
    },
  });
  const [selectedCampanaId, setSelectedCampanaId] = useState<string>(DEFAULT_CAMPANA_ID);
  const [loadingConfig, setLoadingConfig] = useState<boolean>(true);

  const campanas = useMemo(() => {
    const defaultItem = campanasMap[DEFAULT_CAMPANA_ID] || {
      id: DEFAULT_CAMPANA_ID,
      nombre: DEFAULT_CAMPANA_NAME,
      grados: {},
      isDefault: true,
    };
    const customItems = Object.values(campanasMap)
      .filter((c) => c.id !== DEFAULT_CAMPANA_ID)
      .sort((a, b) => {
        if (a.createdAt && b.createdAt) return a.createdAt.localeCompare(b.createdAt);
        return a.nombre.localeCompare(b.nombre, 'es');
      });
    return [defaultItem, ...customItems];
  }, [campanasMap]);

  const selectedCampana = useMemo(
    () => campanasMap[selectedCampanaId] || campanasMap[DEFAULT_CAMPANA_ID],
    [campanasMap, selectedCampanaId]
  );

  // Configuración por grado y categoría de la campaña activa
  const configGrados = useMemo(
    () => selectedCampana?.grados || {},
    [selectedCampana]
  );

  // Baremo de alertas y priorización para el módulo de decisiones pedagógicas
  const [baremoDecisiones, setBaremoDecisiones] = useState<BaremoDecisiones>(DEFAULT_BAREMO_DECISIONES);
  // Título personalizable del componente (gestionado por DREP / Admin rol 4)
  const [tituloComponente, setTituloComponente] = useState<string>('');

  // Configuración efectiva: enmascara EDI para 3° a 6° de primaria si BLOQUEAR_EDI_3RO_A_6TO está activo
  const effectiveConfigGrados = useMemo(() => {
    if (!BLOQUEAR_EDI_3RO_A_6TO) return configGrados;

    const masked: Record<string, GradoConfigAssignment> = {};
    for (const [key, val] of Object.entries(configGrados)) {
      const gradoNum = Number(val.gradoId || key.split('_')[0]);
      if (gradoNum >= 3 && gradoNum <= 6) {
        masked[key] = {
          ...val,
          ediId: undefined,
          etapas: val.etapas?.map((e) =>
            e.id === 'edi' ? { ...e, evaluacionId: undefined } : e
          ),
        };
      } else {
        masked[key] = val;
      }
    }
    return masked;
  }, [configGrados]);

  // Grado seleccionado (por defecto 2do grado o el primero con configuración)
  const [selectedGrado, setSelectedGrado] = useState<number>(2);

  // Categoría seleccionada (por defecto 2 = Resuelve problemas / Matemática, o la primera del grado)
  const [selectedCategoria, setSelectedCategoria] = useState<number>(2);

  // Filtros de fecha generales (a partir de 2026 en adelante)
  const initialYear = Math.max(2026, currentYear);
  const [yearSelected, setYearSelected] = useState<number>(initialYear);
  const [monthSelected, setMonthSelected] = useState<number>(currentMonth);

  // Estado de cálculo y filas comparativas
  const [loadingMatriz, setLoadingMatriz] = useState<boolean>(false);
  const [loadedMatrixKey, setLoadedMatrixKey] = useState<string | null>(null);
  const activeRequestIdRef = useRef<number>(0);
  const sessionMatrixCacheRef = useRef<
    Map<
      string,
      {
        etapas: EtapaMatrizConfig[];
        evaluacionesPorEtapa: Array<{ etapa: EtapaMatrizConfig; evaluacion: Evaluaciones | null }>;
        preguntasUnificadas: PreguntasRespuestas[];
        matrizRows: UgelMatrizComparativaRow[];
      }
    >
  >(new Map());
  const [matrizRows, setMatrizRows] = useState<UgelMatrizComparativaRow[]>([]);
  const [etapasConfiguradas, setEtapasConfiguradas] = useState<EtapaMatrizConfig[]>([]);
  const [evaluacionesPorEtapa, setEvaluacionesPorEtapa] = useState<
    Array<{ etapa: EtapaMatrizConfig; evaluacion: Evaluaciones | null }>
  >([]);
  const [evaluacionEdi, setEvaluacionEdi] = useState<Evaluaciones | null>(null);
  const [evaluacionEp1, setEvaluacionEp1] = useState<Evaluaciones | null>(null);
  const [evaluacionEp2, setEvaluacionEp2] = useState<Evaluaciones | null>(null);
  const [preguntasUnificadas, setPreguntasUnificadas] = useState<PreguntasRespuestas[]>([]);

  // 1. Cargar evaluaciones de estudiantes
  useEffect(() => {
    const fetchEvaluaciones = async () => {
      setLoadingEvaluaciones(true);
      try {
        const evalsCol = collection(db, 'evaluaciones');
        const q = query(evalsCol, where('tipoDeEvaluacion', '==', '1'));
        const snap = await getDocs(q);

        const list: Evaluaciones[] = [];
        snap.forEach((d) => {
          list.push({ id: d.id, ...d.data() } as Evaluaciones);
        });

        // Ordenar por timestamp descendente
        list.sort((a: any, b: any) => {
          const dateA = a.timestamp?.seconds
            ? a.timestamp.seconds * 1000
            : a.timestamp
            ? new Date(a.timestamp).getTime()
            : 0;
          const dateB = b.timestamp?.seconds
            ? b.timestamp.seconds * 1000
            : b.timestamp
            ? new Date(b.timestamp).getTime()
            : 0;
          return dateB - dateA;
        });

        setEvaluacionesDisponibles(list);
      } catch (err) {
        console.error('Error al cargar evaluaciones:', err);
      } finally {
        setLoadingEvaluaciones(false);
      }
    };

    fetchEvaluaciones();
  }, []);

  // 2. Cargar configuración persistida desde Firestore
  useEffect(() => {
    const fetchConfig = async () => {
      setLoadingConfig(true);
      try {
        const cfgRef = doc(db, CONFIG_DOC_PATH, CONFIG_DOC_ID);
        const snap = await getDoc(cfgRef);
        if (snap.exists()) {
          const data = snap.data();
          if (typeof data?.tituloComponente === 'string') {
            setTituloComponente(data.tituloComponente.trim());
          }
          if (data && data.baremoDecisiones) {
            setBaremoDecisiones({
              critico: Number(data.baremoDecisiones.critico) || DEFAULT_BAREMO_DECISIONES.critico,
              alto: Number(data.baremoDecisiones.alto) || DEFAULT_BAREMO_DECISIONES.alto,
              medio: Number(data.baremoDecisiones.medio) || DEFAULT_BAREMO_DECISIONES.medio,
            });
          }
          if (data && (data.grados || data.campanas || data.defaultCampanaNombre)) {
            const { campanasMap: loadedCampanas } = buildCampanasFromDoc(data);
            setCampanasMap(loadedCampanas);

            const urlCampana =
              typeof router.query.campana === 'string' ? router.query.campana : null;
            const resolvedCampanaId =
              urlCampana && loadedCampanas[urlCampana] ? urlCampana : DEFAULT_CAMPANA_ID;
            setSelectedCampanaId(resolvedCampanaId);

            const activeGrados = loadedCampanas[resolvedCampanaId]?.grados || {};
            const configuredKeys = Object.keys(activeGrados);

            const urlGrado = router.query.grado ? Number(router.query.grado) : null;
            const urlCat = router.query.categoria ? Number(router.query.categoria) : null;

            let resolvedGrado = selectedGrado;
            if (urlGrado) {
              resolvedGrado = urlGrado;
              setSelectedGrado(urlGrado);
            } else if (configuredKeys.length > 0) {
              const firstKey = configuredKeys[0];
              const gId = Number(firstKey.split('_')[0]);
              if (!isNaN(gId)) {
                resolvedGrado = gId;
                setSelectedGrado(gId);
              }
            }

            if (urlCat) {
              setSelectedCategoria(urlCat);
            } else {
              const matchingKey = configuredKeys.find((k) =>
                k.startsWith(`${resolvedGrado}_`)
              );
              if (matchingKey) {
                const cId = Number(matchingKey.split('_')[1]);
                if (!isNaN(cId)) {
                  setSelectedCategoria(cId);
                }
              }
            }
          }
        }
      } catch (err) {
        console.error('Error al cargar configuración de matriz:', err);
      } finally {
        setLoadingConfig(false);
      }
    };

    fetchConfig();
  }, []);

  // Sincronizar URL si cambian los queries campana, grado o categoria (respetando grados permitidos)
  useEffect(() => {
    const urlCampana =
      typeof router.query.campana === 'string' ? router.query.campana : null;
    if (urlCampana && campanasMap[urlCampana] && urlCampana !== selectedCampanaId) {
      setSelectedCampanaId(urlCampana);
    }
    const urlGrado = router.query.grado ? Number(router.query.grado) : null;
    if (
      urlGrado &&
      urlGrado !== selectedGrado &&
      (allowedGradoIds === null || allowedGradoIds.includes(urlGrado))
    ) {
      setSelectedGrado(urlGrado);
    }
    const urlCat = router.query.categoria ? Number(router.query.categoria) : null;
    if (urlCat && urlCat !== selectedCategoria) {
      setSelectedCategoria(urlCat);
    }
  }, [router.query.campana, router.query.grado, router.query.categoria, allowedGradoIds, campanasMap]);

  // Ajusta automáticamente el grado seleccionado si el usuario está restringido por nivel educativo
  useEffect(() => {
    if (allowedGradoIds === null || allowedGradoIds.length === 0) return;
    if (!allowedGradoIds.includes(selectedGrado)) {
      const configuredKeys = Object.keys(effectiveConfigGrados);
      const matchingKey = configuredKeys.find((k) => {
        const gId = Number(k.split('_')[0]);
        return allowedGradoIds.includes(gId);
      });
      const nextGrado = matchingKey
        ? Number(matchingKey.split('_')[0])
        : allowedGradoIds[0];

      setSelectedGrado(nextGrado);

      const matchingCatKey = configuredKeys.find((k) => k.startsWith(`${nextGrado}_`));
      if (matchingCatKey) {
        const cId = Number(matchingCatKey.split('_')[1]);
        if (!isNaN(cId)) {
          setSelectedCategoria(cId);
          return;
        }
      }
      const availableCats = getCategoriasParaGrado(nextGrado, contextCategorias, evaluacionesDisponibles);
      if (availableCats.length > 0 && !availableCats.some((c) => Number(c.id) === Number(selectedCategoria))) {
        setSelectedCategoria(Number(availableCats[0].id));
      }
    }
  }, [
    allowedGradoIds,
    selectedGrado,
    effectiveConfigGrados,
    contextCategorias,
    evaluacionesDisponibles,
    selectedCategoria,
  ]);

  // Cambiar campaña y actualizar URL
  const handleSelectCampana = useCallback(
    (campanaId: string) => {
      const targetId = campanasMap[campanaId] ? campanaId : DEFAULT_CAMPANA_ID;
      setSelectedCampanaId(targetId);
      const nextQuery = { ...router.query } as Record<string, any>;
      if (targetId === DEFAULT_CAMPANA_ID) {
        delete nextQuery.campana;
      } else {
        nextQuery.campana = targetId;
      }
      router.push(
        {
          pathname: router.pathname,
          query: nextQuery,
        },
        undefined,
        { shallow: true }
      );
    },
    [router, campanasMap]
  );

  // Cambiar grado y actualizar URL
  const handleSelectGrado = useCallback(
    (grado: number) => {
      if (allowedGradoIds !== null && !allowedGradoIds.includes(grado)) return;
      setSelectedGrado(grado);
      const availableCats = getCategoriasParaGrado(grado, contextCategorias, evaluacionesDisponibles);
      let nextCat = selectedCategoria;
      if (!availableCats.some((c) => Number(c.id) === Number(selectedCategoria))) {
        nextCat = availableCats.length > 0 ? Number(availableCats[0].id) : 1;
        setSelectedCategoria(nextCat);
      }
      router.push(
        {
          pathname: router.pathname,
          query: { ...router.query, grado, categoria: nextCat },
        },
        undefined,
        { shallow: true }
      );
    },
    [router, selectedCategoria, contextCategorias, evaluacionesDisponibles, allowedGradoIds]
  );

  // Cambiar categoría y actualizar URL
  const handleSelectCategoria = useCallback(
    (categoria: number) => {
      setSelectedCategoria(categoria);
      router.push(
        {
          pathname: router.pathname,
          query: { ...router.query, grado: selectedGrado, categoria },
        },
        undefined,
        { shallow: true }
      );
    },
    [router, selectedGrado]
  );

  // Aplicar campaña, grado, categoría y año en una sola operación atómica
  const applyFilters = useCallback(
    (filters: { campanaId: string; grado: number; categoria: number; year: number }) => {
      const targetCampanaId = campanasMap[filters.campanaId]
        ? filters.campanaId
        : DEFAULT_CAMPANA_ID;
      const targetGrado =
        allowedGradoIds !== null && !allowedGradoIds.includes(filters.grado)
          ? allowedGradoIds[0] ?? filters.grado
          : filters.grado;
      const availableCats = getCategoriasParaGrado(
        targetGrado,
        contextCategorias,
        evaluacionesDisponibles
      );
      const targetCategoria = availableCats.some((c) => Number(c.id) === Number(filters.categoria))
        ? filters.categoria
        : availableCats.length > 0
          ? Number(availableCats[0].id)
          : filters.categoria;

      setSelectedCampanaId(targetCampanaId);
      setSelectedGrado(targetGrado);
      setSelectedCategoria(targetCategoria);
      setYearSelected(filters.year);

      const nextQuery: Record<string, any> = {
        ...router.query,
        grado: targetGrado,
        categoria: targetCategoria,
      };
      if (targetCampanaId === DEFAULT_CAMPANA_ID) {
        delete nextQuery.campana;
      } else {
        nextQuery.campana = targetCampanaId;
      }
      router.push({ pathname: router.pathname, query: nextQuery }, undefined, { shallow: true });
    },
    [router, campanasMap, allowedGradoIds, contextCategorias, evaluacionesDisponibles]
  );

  // Guardar configuración para un grado y categoría en Firestore
  const saveGradoConfig = async (
    gradoId: number,
    categoriaId: number,
    newConfig: GradoConfigAssignment
  ) => {
    try {
      const cfgRef = doc(db, CONFIG_DOC_PATH, CONFIG_DOC_ID);
      const key = `${gradoId}_${categoriaId}`;

      // Limpiar campos undefined para evitar error en Firestore SDK
      const cleanAssignment: GradoConfigAssignment = {
        gradoId,
        categoriaId,
        updatedAt: newConfig.updatedAt || new Date().toISOString(),
      };
      if (newConfig.etapas && Array.isArray(newConfig.etapas)) {
        cleanAssignment.etapas = newConfig.etapas.map((et) => ({
          id: et.id,
          codigo: et.codigo,
          nombre: et.nombre,
          subtitulo: et.subtitulo || '',
          evaluacionId: et.evaluacionId || '',
        }));
      }
      if (newConfig.ediId && newConfig.ediId.trim()) {
        cleanAssignment.ediId = newConfig.ediId.trim();
      } else if (BLOQUEAR_EDI_3RO_A_6TO && gradoId >= 3 && gradoId <= 6) {
        // Preservar el ediId real de Firestore si se guarda mientras el bloqueo está activo
        const originalEdi = configGrados[key]?.ediId;
        if (originalEdi) cleanAssignment.ediId = originalEdi;
      }
      if (newConfig.ep1Id && newConfig.ep1Id.trim()) {
        cleanAssignment.ep1Id = newConfig.ep1Id.trim();
      }
      if (newConfig.ep2Id && newConfig.ep2Id.trim()) {
        cleanAssignment.ep2Id = newConfig.ep2Id.trim();
      }

      // Preservar cualquier clave dinámica de etapa (ej. ep3Id, ep4Id...)
      Object.keys(newConfig).forEach((k) => {
        if (cleanAssignment[k] === undefined && newConfig[k] !== undefined) {
          cleanAssignment[k] = newConfig[k];
        }
      });

      const legacyKey = String(gradoId);
      const hasLegacyKey =
        legacyKey !== key &&
        Object.prototype.hasOwnProperty.call(configGrados, legacyKey);

      const updatedGrados: Record<string, GradoConfigAssignment> = {
        ...configGrados,
        [key]: cleanAssignment,
      };
      if (hasLegacyKey) {
        delete updatedGrados[legacyKey];
      }

      const firestoreGradosPayload: Record<string, any> = {
        ...updatedGrados,
        ...(hasLegacyKey ? { [legacyKey]: deleteField() } : {}),
      };

      const targetCampanaId = campanasMap[selectedCampanaId]
        ? selectedCampanaId
        : DEFAULT_CAMPANA_ID;

      if (targetCampanaId === DEFAULT_CAMPANA_ID) {
        await setDoc(cfgRef, { grados: firestoreGradosPayload }, { merge: true });
      } else {
        const existingCamp = campanasMap[targetCampanaId];
        await setDoc(
          cfgRef,
          {
            campanas: {
              [targetCampanaId]: {
                id: existingCamp.id,
                nombre: existingCamp.nombre,
                createdAt: existingCamp.createdAt || new Date().toISOString(),
                updatedAt: new Date().toISOString(),
                grados: firestoreGradosPayload,
              },
            },
          },
          { merge: true }
        );
      }

      setCampanasMap((prev) => ({
        ...prev,
        [targetCampanaId]: {
          ...prev[targetCampanaId],
          grados: updatedGrados,
          updatedAt: new Date().toISOString(),
        },
      }));
    } catch (err) {
      console.error('Error al guardar configuración de grado y categoría:', err);
      throw err;
    }
  };

  // Crear una nueva campaña independiente en Firestore
  const createCampana = async (nombre: string): Promise<MatrizCampana> => {
    const cleanName = nombre.trim();
    if (!cleanName) {
      throw new Error('Ingresa un nombre válido para la campaña.');
    }

    const existeNombre = Object.values(campanasMap).some(
      (c) => c.nombre.toLowerCase() === cleanName.toLowerCase()
    );
    if (existeNombre) {
      throw new Error(`Ya existe una campaña llamada "${cleanName}".`);
    }

    const id = generateCampanaId(cleanName, Object.keys(campanasMap));
    const now = new Date().toISOString();
    const newCampana: MatrizCampana = {
      id,
      nombre: cleanName,
      grados: {},
      createdAt: now,
      updatedAt: now,
      isDefault: false,
    };

    const cfgRef = doc(db, CONFIG_DOC_PATH, CONFIG_DOC_ID);
    await setDoc(
      cfgRef,
      {
        campanas: {
          [id]: {
            id,
            nombre: cleanName,
            grados: {},
            createdAt: now,
            updatedAt: now,
          },
        },
      },
      { merge: true }
    );

    setCampanasMap((prev) => ({ ...prev, [id]: newCampana }));
    setSelectedCampanaId(id);

    const nextQuery = { ...router.query, campana: id };
    router.push(
      {
        pathname: router.pathname,
        query: nextQuery,
      },
      undefined,
      { shallow: true }
    );

    return newCampana;
  };

  // Renombrar una campaña existente
  const renameCampana = async (campanaId: string, nuevoNombre: string): Promise<void> => {
    const cleanName = nuevoNombre.trim();
    if (!cleanName) {
      throw new Error('El nombre de la campaña no puede estar vacío.');
    }

    const existeNombre = Object.values(campanasMap).some(
      (c) => c.id !== campanaId && c.nombre.toLowerCase() === cleanName.toLowerCase()
    );
    if (existeNombre) {
      throw new Error(`Ya existe otra campaña llamada "${cleanName}".`);
    }

    const cfgRef = doc(db, CONFIG_DOC_PATH, CONFIG_DOC_ID);
    const now = new Date().toISOString();

    if (campanaId === DEFAULT_CAMPANA_ID) {
      await setDoc(cfgRef, { defaultCampanaNombre: cleanName }, { merge: true });
    } else {
      await setDoc(
        cfgRef,
        {
          campanas: {
            [campanaId]: {
              nombre: cleanName,
              updatedAt: now,
            },
          },
        },
        { merge: true }
      );
    }

    setCampanasMap((prev) => {
      if (!prev[campanaId]) return prev;
      return {
        ...prev,
        [campanaId]: {
          ...prev[campanaId],
          nombre: cleanName,
          updatedAt: now,
        },
      };
    });
  };

  // Eliminar una campaña personalizada (nunca permite eliminar la campaña principal)
  const deleteCampana = async (campanaId: string): Promise<void> => {
    if (campanaId === DEFAULT_CAMPANA_ID) {
      throw new Error('No se puede eliminar la campaña principal.');
    }
    if (!campanasMap[campanaId]) return;

    const cfgRef = doc(db, CONFIG_DOC_PATH, CONFIG_DOC_ID);
    await updateDoc(cfgRef, {
      [`campanas.${campanaId}`]: deleteField(),
    });

    setCampanasMap((prev) => {
      const next = { ...prev };
      delete next[campanaId];
      return next;
    });

    if (selectedCampanaId === campanaId) {
      setSelectedCampanaId(DEFAULT_CAMPANA_ID);
      const nextQuery = { ...router.query } as Record<string, any>;
      delete nextQuery.campana;
      router.push(
        {
          pathname: router.pathname,
          query: nextQuery,
        },
        undefined,
        { shallow: true }
      );
    }
  };

  // Guardar configuración del baremo de alertas y decisiones en Firestore
  const saveBaremoDecisiones = async (newBaremo: BaremoDecisiones) => {
    try {
      const cfgRef = doc(db, CONFIG_DOC_PATH, CONFIG_DOC_ID);
      const cleanBaremo: BaremoDecisiones = {
        critico: Number(newBaremo.critico),
        alto: Number(newBaremo.alto),
        medio: Number(newBaremo.medio),
      };
      await setDoc(cfgRef, { baremoDecisiones: cleanBaremo }, { merge: true });
      setBaremoDecisiones(cleanBaremo);
    } catch (err) {
      console.error('Error al guardar baremo de decisiones en Firestore:', err);
      throw err;
    }
  };

  // Guardar título personalizado del componente en Firestore (solo DREP / Admin rol 4)
  const saveTituloComponente = useCallback(async (nuevoTitulo: string): Promise<string> => {
    const cleanTitle = nuevoTitulo.trim();
    const cfgRef = doc(db, CONFIG_DOC_PATH, CONFIG_DOC_ID);
    await setDoc(
      cfgRef,
      {
        tituloComponente: cleanTitle,
        tituloUpdatedAt: new Date().toISOString(),
      },
      { merge: true }
    );
    setTituloComponente(cleanTitle);
    return cleanTitle;
  }, []);

  // 3. Helper para obtener los datos de una evaluación individual
  const fetchSingleEvalData = async (
    evalId?: string,
    defaultYear: number = currentYear,
    defaultMonth: number = currentMonth,
    scopeUgelId: number | null = restrictedUgelId
  ): Promise<SingleEvalDataResult> => {
    if (!evalId) {
      return { evaluacion: null, preguntas: [], ugelDataMap: new Map() };
    }

    try {
      // Obtener evaluación
      const evalDocRef = doc(db, 'evaluaciones', evalId);
      const evalSnap = await getDoc(evalDocRef);
      if (!evalSnap.exists()) {
        return { evaluacion: null, preguntas: [], ugelDataMap: new Map() };
      }
      const evaluacion = { id: evalSnap.id, ...evalSnap.data() } as Evaluaciones;

      // Obtener preguntas
      const qCol = collection(db, `evaluaciones/${evalId}/preguntasRespuestas`);
      const qQuery = query(qCol, orderBy('order', 'asc'));
      const qSnap = await getDocs(qQuery);
      const preguntas: PreguntasRespuestas[] = [];
      qSnap.forEach((d) => preguntas.push({ id: d.id, ...d.data() } as PreguntasRespuestas));
      preguntas.sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));

      // Determinar periodo
      const y = Number(evaluacion.añoDelExamen) || defaultYear;
      const m = Number(evaluacion.mesDelExamen) || defaultMonth;

      // Meses candidatos para buscar consolidados (prioriza mes de la evaluación y mes del selector)
      const candidateMonths = Array.from(
        new Set(
          [
            m,
            defaultMonth,
            Number(evaluacion.mesDelExamen),
            7, 8, 3, 4, 11, 12, 5, 6, 9, 10, 1, 2,
          ].filter((v): v is number => v !== undefined && !isNaN(v) && v >= 1 && v <= 12)
        )
      );

      // 1 y 2. Cargar en paralelo directores participantes y consolidados oficiales de regiones
      const { directoresList, regionStatsMap } = await fetchStageConsolidados(
        db,
        evalId,
        y,
        candidateMonths
      );

      // 3. Resolver directores sin región buscando en estudiantes-evaluados
      const directoresSinRegion = directoresList.filter((d) => {
        const r = d.region;
        return r === undefined || r === null || r === '' || r === 'N/A' || isNaN(Number(r));
      });

      if (directoresSinRegion.length > 0) {
        for (const testM of candidateMonths) {
          const studentsPath = `evaluaciones/${evalId}/estudiantes-evaluados/${y}/${testM}`;
          await Promise.all(
            directoresSinRegion.map(async (d) => {
              if (d.region !== undefined && d.region !== null && d.region !== '' && !isNaN(Number(d.region))) return;
              const idDir = String(d.id || d.idDirector || d.dniDirector || '');
              if (!idDir) return;
              try {
                const qDir = query(
                  collection(db, studentsPath),
                  where('dniDirector', '==', idDir),
                  limit(1)
                );
                const sSnap = await getDocs(qDir);
                if (!sSnap.empty) {
                  const sData = sSnap.docs[0].data();
                  if (sData && sData.region !== undefined && sData.region !== null && sData.region !== '') {
                    d.region = Number(sData.region);
                  }
                }
              } catch (err) {
                // no crítico
              }
            })
          );
        }
      }

      // Helper para normalizar llaves de niveles
      const cleanKey = (s: string) =>
        (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

      const nivelesConfig = evaluacion.nivelYPuntaje || [];

      const parseDocNiveles = (docData: any) => {
        const res: Record<string, number> = {};
        if (!docData) return res;
        if (docData.niveles && typeof docData.niveles === 'object') {
          if (Array.isArray(docData.niveles)) {
            docData.niveles.forEach((item: any) => {
              if (item && item.nivel) {
                const k = cleanKey(String(item.nivel));
                res[k] = (res[k] || 0) + Number(item.cantidadDeEstudiantes || 0);
              }
            });
          } else {
            for (const [k, v] of Object.entries(docData.niveles)) {
              res[cleanKey(k)] = typeof v === 'number' ? v : Number(v || 0);
            }
          }
        }
        for (const [k, v] of Object.entries(docData)) {
          if (k.startsWith('niveles.')) {
            const levelName = cleanKey(k.substring(8));
            res[levelName] = (res[levelName] || 0) + (typeof v === 'number' ? v : Number(v || 0));
          }
        }
        return res;
      };

      // Mapear por UGEL (todas las 14 o restringida a la UGEL del especialista)
      const ugelDataMap = new Map<number, any>();
      const targetRegiones =
        scopeUgelId !== null
          ? regiones.filter((reg) => reg.id === scopeUgelId)
          : regiones;

      targetRegiones.forEach((reg) => {
        const ugelId = reg.id;
        const regSaved = regionStatsMap.get(ugelId);

        const dirsDeUgel = directoresList.filter((d) => {
          const r = d.region !== undefined && d.region !== null && d.region !== '' ? Number(d.region) : null;
          return r === ugelId;
        });

        let totalEstudiantesDirs = 0;
        let sumaPuntajesDirs = 0;

        dirsDeUgel.forEach((d) => {
          const t = Number(d.totalEstudiantes || 0);
          totalEstudiantesDirs += t;
          sumaPuntajesDirs +=
            d.sumaPuntajes !== undefined
              ? Number(d.sumaPuntajes || 0)
              : t * Number(d.promedioGlobal ?? d.puntajePromedio ?? 0);
        });

        const totalEstudiantes =
          regSaved && regSaved.totalEstudiantes !== undefined && Number(regSaved.totalEstudiantes) > 0
            ? Number(regSaved.totalEstudiantes)
            : totalEstudiantesDirs;

        const sumaPuntajes =
          regSaved && regSaved.sumaPuntajes !== undefined && Number(regSaved.sumaPuntajes) > 0
            ? Number(regSaved.sumaPuntajes)
            : sumaPuntajesDirs;

        const puntajePromedio =
          totalEstudiantes > 0
            ? Number((sumaPuntajes / totalEstudiantes).toFixed(1))
            : regSaved && regSaved.puntajePromedio
            ? Number(regSaved.puntajePromedio)
            : 0;

        // Niveles
        const ugelNivelesMap: Record<string, number> = {};
        nivelesConfig.forEach((nc) => {
          ugelNivelesMap[cleanKey(nc.nivel || '')] = 0;
        });

        let sumNivelesReg = 0;
        if (regSaved) {
          const parsedReg = parseDocNiveles(regSaved);
          sumNivelesReg = Object.values(parsedReg).reduce((a, b) => a + b, 0);
          if (sumNivelesReg > 0) {
            for (const [k, val] of Object.entries(parsedReg)) {
              const match = nivelesConfig.find((nc) => {
                const name = cleanKey(nc.nivel || '');
                return name === k || name.includes(k) || k.includes(name);
              });
              const targetKey = match ? cleanKey(match.nivel || '') : k;
              ugelNivelesMap[targetKey] = val;
            }
          }
        }

        if (sumNivelesReg === 0) {
          dirsDeUgel.forEach((d) => {
            const parsed = parseDocNiveles(d);
            for (const [k, val] of Object.entries(parsed)) {
              const match = nivelesConfig.find((nc) => {
                const name = cleanKey(nc.nivel || '');
                return name === k || name.includes(k) || k.includes(name);
              });
              const targetKey = match ? cleanKey(match.nivel || '') : k;
              ugelNivelesMap[targetKey] = (ugelNivelesMap[targetKey] || 0) + val;
            }
          });
        }

        const nivelesRes: Record<string, { cantidad: number; porcentaje: number }> = {};
        nivelesConfig.forEach((nc) => {
          const key = cleanKey(nc.nivel || '');
          const cant = ugelNivelesMap[key] || 0;
          const pct = totalEstudiantes > 0 ? Math.round((cant / totalEstudiantes) * 100) : 0;
          nivelesRes[key] = { cantidad: cant, porcentaje: pct };
        });

        // Preguntas
        const preguntasStats: Record<number, { total: number; correctas: number; porcentaje: number }> = {};
        let sumaRespuestasCorrectas = 0;

        preguntas.forEach((p, pIdx) => {
          const pos = pIdx + 1;
          const posStr = String(pos);
          const orderNum = p.order !== undefined ? Number(p.order) : pos;
          const orderStr = String(orderNum);
          const idStr = p.id ? String(p.id) : '';
          const correctKey = ((p as any).respuestaCorrecta || p.respuesta || 'A').toUpperCase().trim();

          let totalRespondieronQ = 0;
          let correctasQ = 0;

          dirsDeUgel.forEach((d) => {
            const getVal = (path: string) => {
              if (d[path] !== undefined && d[path] !== null) return Number(d[path]);
              const parts = path.split('.');
              if (parts.length === 3 && parts[0] === 'preguntas') {
                const qKey = parts[1];
                const subKey = parts[2];
                if (d.preguntas && d.preguntas[qKey] && d.preguntas[qKey][subKey] !== undefined) {
                  return Number(d.preguntas[qKey][subKey]);
                }
              }
              return 0;
            };

            const totQ =
              getVal(`preguntas.${orderStr}.total`) ||
              getVal(`preguntas.${posStr}.total`) ||
              (idStr ? getVal(`preguntas.${idStr}.total`) : 0);
            totalRespondieronQ += totQ;

            const corrQ =
              getVal(`preguntas.${orderStr}.${correctKey}`) ||
              getVal(`preguntas.${orderStr}.${correctKey.toLowerCase()}`) ||
              getVal(`preguntas.${posStr}.${correctKey}`) ||
              getVal(`preguntas.${posStr}.${correctKey.toLowerCase()}`) ||
              (idStr
                ? getVal(`preguntas.${idStr}.${correctKey}`) || getVal(`preguntas.${idStr}.${correctKey.toLowerCase()}`)
                : 0);
            correctasQ += corrQ;
          });

          const pct = totalRespondieronQ > 0 ? Math.round((correctasQ / totalRespondieronQ) * 100) : 0;
          preguntasStats[pos] = {
            total: totalRespondieronQ,
            correctas: correctasQ,
            porcentaje: pct,
          };
          sumaRespuestasCorrectas += correctasQ;
        });

        const rcPromedio =
          totalEstudiantes > 0
            ? Number((sumaRespuestasCorrectas / totalEstudiantes).toFixed(1))
            : regSaved && regSaved.rcPromedio
            ? Number(regSaved.rcPromedio)
            : 0;

        ugelDataMap.set(ugelId, {
          totalEstudiantes,
          sumaPuntajes,
          puntajePromedio,
          rcPromedio,
          niveles: nivelesRes,
          preguntas: preguntasStats,
        });
      });

      return { evaluacion, preguntas, ugelDataMap };
    } catch (error) {
      console.error(`Error al procesar evaluación ${evalId}:`, error);
      return { evaluacion: null, preguntas: [], ugelDataMap: new Map() };
    }
  };

  const activeCfgKey = `${selectedGrado}_${selectedCategoria}`;
  const activeCfg =
    effectiveConfigGrados[activeCfgKey] || effectiveConfigGrados[String(selectedGrado)] || {};
  const matrixRequestKey = useMemo(
    () =>
      JSON.stringify({
        campanaId: selectedCampanaId,
        grado: selectedGrado,
        categoria: selectedCategoria,
        year: yearSelected,
        restrictedUgelId,
        allowedGradoIds,
        cfg: activeCfg,
      }),
    [
      selectedCampanaId,
      selectedGrado,
      selectedCategoria,
      yearSelected,
      restrictedUgelId,
      allowedGradoIds,
      activeCfg,
    ]
  );

  const applyMatrixPayload = useCallback(
    (payload: {
      etapas: EtapaMatrizConfig[];
      evaluacionesPorEtapa: Array<{ etapa: EtapaMatrizConfig; evaluacion: Evaluaciones | null }>;
      preguntasUnificadas: PreguntasRespuestas[];
      matrizRows: UgelMatrizComparativaRow[];
    }) => {
      setEtapasConfiguradas(payload.etapas);
      setEvaluacionesPorEtapa(payload.evaluacionesPorEtapa);
      const foundEdi =
        payload.evaluacionesPorEtapa.find((r) => r.etapa.id === 'edi')?.evaluacion || null;
      const foundEp1 =
        payload.evaluacionesPorEtapa.find((r) => r.etapa.id === 'ep1')?.evaluacion || null;
      const foundEp2 =
        payload.evaluacionesPorEtapa.find((r) => r.etapa.id === 'ep2')?.evaluacion || null;
      setEvaluacionEdi(foundEdi);
      setEvaluacionEp1(foundEp1);
      setEvaluacionEp2(foundEp2);
      setPreguntasUnificadas(payload.preguntasUnificadas);
      setMatrizRows(payload.matrizRows);
    },
    []
  );

  // 4. Calcular la matriz comparativa multi-evaluación dinámica (EDI, EP1, EP2, EP3, EP4...)
  // Prioriza la Cloud Function cacheada `getMatrizResultadosComparativa` (patrón Gestión Estratégica)
  // con caché de sesión en memoria y fallback cliente ante indisponibilidad de la función.
  const computeComparativeMatrix = useCallback(
    async (forceRefresh: boolean = false) => {
      const requestId = ++activeRequestIdRef.current;
      const requestKey = matrixRequestKey;

      if (allowedGradoIds !== null && !allowedGradoIds.includes(selectedGrado)) {
        setMatrizRows([]);
        setPreguntasUnificadas([]);
        setLoadedMatrixKey(requestKey);
        setLoadingMatriz(false);
        return;
      }

      if (!forceRefresh) {
        const cachedPayload = sessionMatrixCacheRef.current.get(requestKey);
        if (cachedPayload) {
          applyMatrixPayload(cachedPayload);
          setLoadedMatrixKey(requestKey);
          setLoadingMatriz(false);
          return;
        }
      } else {
        sessionMatrixCacheRef.current.delete(requestKey);
      }

      setLoadingMatriz(true);
      try {
        const cfgKey = `${selectedGrado}_${selectedCategoria}`;
        const cfg =
          effectiveConfigGrados[cfgKey] || effectiveConfigGrados[String(selectedGrado)] || {};
        const etapas = getEtapasFromConfig(cfg);
        const maskedEtapas = etapas.map((etapa) => {
          const isBlockedEdi =
            etapa.id === 'edi' &&
            BLOQUEAR_EDI_3RO_A_6TO &&
            selectedGrado >= 3 &&
            selectedGrado <= 6;
          return isBlockedEdi ? { ...etapa, evaluacionId: undefined } : etapa;
        });

        // 4A. Intentar vía Cloud Function optimizada (caché compartida + lock distribuido + scope UGEL en servidor)
        try {
          const { httpsCallable } = await import('firebase/functions');
          const { functions } = await import('@/firebase/firebase.config');
          const callMatriz = httpsCallable(functions, 'getMatrizResultadosComparativa', {
            timeout: 300000,
          });
          const resp: any = await callMatriz({
            etapas: maskedEtapas,
            year: yearSelected,
            month: currentMonth,
            forceRefresh: Boolean(forceRefresh),
          });

          if (activeRequestIdRef.current !== requestId) return;

          if (resp?.data?.success) {
            const payload = {
              etapas,
              evaluacionesPorEtapa: Array.isArray(resp.data.evaluacionesPorEtapa)
                ? resp.data.evaluacionesPorEtapa
                : [],
              preguntasUnificadas: Array.isArray(resp.data.preguntasUnificadas)
                ? resp.data.preguntasUnificadas
                : [],
              matrizRows: Array.isArray(resp.data.matrizRows) ? resp.data.matrizRows : [],
            };
            sessionMatrixCacheRef.current.set(requestKey, payload);
            applyMatrixPayload(payload);
            return;
          }
        } catch (cfError: any) {
          if (activeRequestIdRef.current !== requestId) return;
          const code = String(cfError?.code || '');
          if (code === 'functions/permission-denied' || code === 'functions/unauthenticated') {
            console.error('Acceso denegado en getMatrizResultadosComparativa:', cfError);
            setMatrizRows([]);
            setPreguntasUnificadas([]);
            return;
          }
          console.warn(
            'Fallback a cálculo en cliente para Matriz de Resultados (Cloud Function no disponible):',
            cfError?.message || cfError
          );
        }

        // 4B. Fallback en cliente (si la Cloud Function aún no está desplegada o emulador apagado)
        const evalResults = await Promise.all(
          maskedEtapas.map(async (etapa) => {
            const res = await fetchSingleEvalData(
              etapa.evaluacionId,
              yearSelected,
              currentMonth,
              restrictedUgelId
            );
            return { etapa, ...res };
          })
        );

        if (activeRequestIdRef.current !== requestId) return;

        const evaluacionesPorEtapaList = evalResults.map((r) => ({
          etapa: r.etapa,
          evaluacion: r.evaluacion,
        }));

        const maxQuestions = Math.max(0, ...evalResults.map((r) => r.preguntas.length));
        const positions = Array.from({ length: maxQuestions }, (_, i) => i + 1);

        const unifiedPreguntas: PreguntasRespuestas[] = positions.map((pos) => {
          const idx = pos - 1;
          const preguntasMap: Record<string, PreguntasRespuestas | undefined> = {};
          let firstAvailable: PreguntasRespuestas | null = null;

          evalResults.forEach(({ etapa, preguntas }) => {
            const p = preguntas[idx];
            preguntasMap[etapa.id] = p;
            if (!firstAvailable && p) {
              firstAvailable = p;
            }
          });

          const ediP = preguntasMap.edi;
          const ep1P = preguntasMap.ep1;
          const ep2P = preguntasMap.ep2;
          const base: Partial<PreguntasRespuestas> & { order: number } = firstAvailable || {
            order: pos,
          };

          return {
            ...base,
            order: pos,
            preguntaDocente:
              base.preguntaDocente ||
              evalResults.find((r) => r.preguntas[idx]?.preguntaDocente)?.preguntas[idx]
                ?.preguntaDocente ||
              '',
            pregunta:
              base.pregunta ||
              evalResults.find((r) => r.preguntas[idx]?.pregunta)?.preguntas[idx]?.pregunta ||
              '',
            ediPregunta: ediP,
            ep1Pregunta: ep1P,
            ep2Pregunta: ep2P,
            preguntasPorEtapa: preguntasMap,
          } as any;
        });

        const evalConNiveles = evalResults.find(
          (r) => r.evaluacion?.nivelYPuntaje && r.evaluacion.nivelYPuntaje.length > 0
        );
        const nivelesConfig: NivelYPuntaje[] = evalConNiveles?.evaluacion?.nivelYPuntaje || [
          { nivel: 'Satisfactorio', color: '#9bbb58' },
          { nivel: 'En proceso', color: '#f89646' },
          { nivel: 'En inicio', color: '#a64e4d' },
          { nivel: 'Previo al inicio', color: '#a5a5a5' },
        ];

        const cleanKey = (s: string) =>
          (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

        const scopedRegiones =
          restrictedUgelId !== null
            ? regiones.filter((reg) => reg.id === restrictedUgelId)
            : regiones;

        const rows: UgelMatrizComparativaRow[] = scopedRegiones.map((reg, index) => {
          const ugelId = reg.id;
          const rc: Record<string, number | undefined> = {};
          const puntaje: Record<string, number | undefined> = {};
          const totalEstudiantes: Record<string, number | undefined> = {};

          evalResults.forEach(({ etapa, ugelDataMap }) => {
            const dataEtapa = ugelDataMap.get(ugelId);
            rc[etapa.id] = dataEtapa?.rcPromedio;
            puntaje[etapa.id] = dataEtapa?.puntajePromedio;
            totalEstudiantes[etapa.id] = dataEtapa?.totalEstudiantes;
          });

          const niveles: NivelComparativoStat[] = nivelesConfig.map((nc) => {
            const k = cleanKey(nc.nivel || '');
            const statObj: any = {
              id: nc.id ? String(nc.id) : undefined,
              nivel: nc.nivel || 'Sin Nombre',
              color: nc.color || '#94a3b8',
            };
            evalResults.forEach(({ etapa, ugelDataMap }) => {
              const dataEtapa = ugelDataMap.get(ugelId);
              statObj[etapa.id] = dataEtapa?.niveles?.[k];
            });
            return statObj as NivelComparativoStat;
          });

          const preguntasRow: Record<number, PreguntaComparativaStat> = {};
          unifiedPreguntas.forEach((p, pIdx) => {
            const order = p.order !== undefined ? Number(p.order) : pIdx + 1;
            const pStatObj: any = {
              order,
              id: p.id,
              enunciado: p.pregunta,
            };
            evalResults.forEach(({ etapa, ugelDataMap }) => {
              const dataEtapa = ugelDataMap.get(ugelId);
              pStatObj[etapa.id] = dataEtapa?.preguntas?.[order];
            });
            preguntasRow[order] = pStatObj as PreguntaComparativaStat;
          });

          return {
            index: index + 1,
            id: ugelId,
            nombre: reg.region,
            nombreCorto: (reg as any).nombreCorto || reg.region,
            totalEstudiantes: totalEstudiantes as any,
            rc: rc as any,
            puntaje: puntaje as any,
            niveles,
            preguntas: preguntasRow,
          };
        });

        const fallbackPayload = {
          etapas,
          evaluacionesPorEtapa: evaluacionesPorEtapaList,
          preguntasUnificadas: unifiedPreguntas,
          matrizRows: rows,
        };
        sessionMatrixCacheRef.current.set(requestKey, fallbackPayload);
        applyMatrixPayload(fallbackPayload);
      } catch (err) {
        console.error('Error al calcular matriz comparativa:', err);
      } finally {
        if (activeRequestIdRef.current === requestId) {
          setLoadedMatrixKey(requestKey);
          setLoadingMatriz(false);
        }
      }
    },
    [
      effectiveConfigGrados,
      selectedGrado,
      selectedCategoria,
      yearSelected,
      restrictedUgelId,
      allowedGradoIds,
      matrixRequestKey,
      applyMatrixPayload,
    ]
  );

  // Recalcular solo cuando la vista comparativa/gráficos está habilitada y los parámetros cambiaron
  useEffect(() => {
    if (!shouldLoadMatrix || loadingConfig) return;
    if (loadedMatrixKey === matrixRequestKey) return;
    computeComparativeMatrix(false);
  }, [shouldLoadMatrix, loadingConfig, loadedMatrixKey, matrixRequestKey, computeComparativeMatrix]);

  const reloadMatriz = useCallback(
    () => computeComparativeMatrix(true),
    [computeComparativeMatrix]
  );

  const isMatrixLoading =
    loadingMatriz || (shouldLoadMatrix && !loadingConfig && loadedMatrixKey !== matrixRequestKey);

  return {
    evaluacionesDisponibles,
    loadingEvaluaciones,
    campanas,
    selectedCampanaId,
    selectedCampana,
    setSelectedCampanaId: handleSelectCampana,
    createCampana,
    renameCampana,
    deleteCampana,
    configGrados: effectiveConfigGrados,
    loadingConfig,
    selectedGrado,
    setSelectedGrado: handleSelectGrado,
    selectedCategoria,
    setSelectedCategoria: handleSelectCategoria,
    yearSelected,
    setYearSelected,
    monthSelected,
    setMonthSelected,
    matrizRows,
    loadingMatriz: isMatrixLoading,
    etapasConfiguradas,
    evaluacionesPorEtapa,
    evaluacionEdi,
    evaluacionEp1,
    evaluacionEp2,
    preguntasUnificadas,
    saveGradoConfig,
    baremoDecisiones,
    saveBaremoDecisiones,
    tituloComponente,
    saveTituloComponente,
    applyFilters,
    reloadMatriz,
  };
};

export default useMatrizResultados;
