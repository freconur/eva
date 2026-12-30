import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Bar, Line } from 'react-chartjs-2';
import {
  MdTrendingUp,
  MdInfoOutline,
  MdLocationOn,
  MdKeyboardArrowDown,
  MdCompareArrows,
  MdCheckCircle,
  MdFilterList,
  MdCheckBox,
  MdCheckBoxOutlineBlank,
  MdShowChart,
  MdBarChart,
  MdZoomIn,
  MdOutlineLabel,
} from 'react-icons/md';
import { RiLoader4Line } from 'react-icons/ri';
import {
  getFirestore,
  doc,
  getDoc,
} from 'firebase/firestore';
import { Evaluaciones } from '@/features/types/types';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { regiones, regionTexto } from '@/fuctions/regiones';
import { getCategoriasParaGrado } from '@/fuctions/categorias';
import { formatCategoriaLabel } from '@/components/reportes/director/DirectorCategoriaTabs';
import { useDirectorTabsConfig } from '@/components/reportes/director/useDirectorTabsConfig';
import {
  EtapaKey,
  useEvaluacionesMatriz,
  isEvaluacionEnMatriz,
  formatEtapaTendenciasLabel,
  getEtapaPalette,
} from '@/components/reportes/director/useEvaluacionesMatriz';
import { getEtapasFromConfig } from '@/components/modals/ConfigurarMatrizModal';
import AcordeonGraficosTendencia from '@/components/reportes/AcordeonGraficosTendencia';
import { fetchStageConsolidados } from '@/features/utils/fetchStageConsolidados';
import {
  computeVersionTokenFromEvalData,
  fetchEvaluacionVersionToken,
  getTendenciaCacheSnapshot,
  getTendenciaCachedEntry,
  isCacheEntryFresh,
  setTendenciaCachedEntry,
} from '@/features/utils/reportCache';

// Registrar componentes de Chart.js
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export interface EtapaUgelStats {
  promedio: number;
  totalEstudiantes: number;
  satisfactorio: number;
  proceso: number;
  inicio: number;
  previo: number;
  pctSatisfactorio: number;
  pctProceso: number;
  pctInicio: number;
  pctPrevio: number;
  hasData: boolean;
}

export interface EtapaDataBundle {
  global: EtapaUgelStats;
  byUgel: Record<number, EtapaUgelStats>;
}

export type { EtapaKey };

export interface AdminTendenciasTabProps {
  evaluacion?: Evaluaciones;
  evaluacionesDb?: Evaluaciones[];
  currentUserData?: any;
  yearSelected?: number;
  monthSelected?: number;
  initialUgel?: string | number;
  idEvaluacion?: string;
  isDirectView?: boolean;
  isAdmin?: boolean;
  onSelectEvaluacion?: (
    idEvaluacion: string,
    mesDelExamen?: number,
    grado?: number | string
  ) => void;
  onSelectGrado?: (grado: number | string) => void;
}

const DEFAULT_STATS: EtapaUgelStats = {
  promedio: 0,
  totalEstudiantes: 0,
  satisfactorio: 0,
  proceso: 0,
  inicio: 0,
  previo: 0,
  pctSatisfactorio: 0,
  pctProceso: 0,
  pctInicio: 0,
  pctPrevio: 0,
  hasData: false,
};

const cleanKey = (s: string) =>
  (s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();

export const AdminTendenciasTab: React.FC<AdminTendenciasTabProps> = ({
  evaluacion,
  evaluacionesDb = [],
  currentUserData,
  yearSelected,
  monthSelected,
  initialUgel,
  idEvaluacion,
  isDirectView = false,
  isAdmin,
  onSelectEvaluacion,
  onSelectGrado,
}) => {
  const { categorias: contextCategorias } = useGlobalContext();

  const userRegion = currentUserData?.region ?? (currentUserData as any)?.perfil?.region;
  const isEspecialistaUgel = (isAdmin !== undefined ? !isAdmin : (currentUserData?.rol !== 4 && (currentUserData as any)?.perfil?.rol !== 4)) && Number(currentUserData?.rol ?? (currentUserData as any)?.perfil?.rol) === 1;

  // 1. Ámbito de consulta: 'all' (Toda la Región / Global) o ID numérico de UGEL (1 a 14)
  const [selectedUgelId, setSelectedUgelId] = useState<string | number>(() => {
    if (isEspecialistaUgel && userRegion) {
      return Number(userRegion);
    }
    if (initialUgel !== undefined && initialUgel !== null && initialUgel !== '' && initialUgel !== 'all') {
      const num = Number(initialUgel);
      if (!isNaN(num) && num > 0) return num;
    }
    return 'all';
  });

  // Sincronizar si cambia externamente el rol o initialUgel
  useEffect(() => {
    if (isEspecialistaUgel && userRegion) {
      setSelectedUgelId(Number(userRegion));
    } else if (initialUgel !== undefined && initialUgel !== null && initialUgel !== '') {
      if (initialUgel === 'all') {
        setSelectedUgelId('all');
      } else {
        const num = Number(initialUgel);
        if (!isNaN(num) && num > 0) setSelectedUgelId(num);
      }
    }
  }, [isEspecialistaUgel, userRegion, initialUgel]);

  // Nombre descriptivo del ámbito actual
  const currentUgelName = useMemo(() => {
    if (selectedUgelId === 'all') {
      return 'Toda la Región (Global - DRE Puno)';
    }
    return regionTexto(selectedUgelId) || `UGEL ${selectedUgelId}`;
  }, [selectedUgelId]);

  // 2. Métrica interactiva de niveles (% Porcentaje vs N° Alumnos)
  const [metricaNiveles, setMetricaNiveles] = useState<'pct' | 'cant'>('pct');

  // Controles switcheables para el gráfico de niveles:
  // 2.1 Tipo de gráfico: 'line' (Líneas) vs 'bar' (Barras agrupadas)
  const [tipoGraficoNiveles, setTipoGraficoNiveles] = useState<'line' | 'bar'>('line');
  // 2.2 Escala dinámica / Auto Zoom para amplificar diferencias mínimas
  const [escalaDinamicaNiveles, setEscalaDinamicaNiveles] = useState<boolean>(false);
  // 2.3 Cálculo y visualización de diferencias / deltas (Δ) en el tooltip
  const [mostrarDeltasTooltip, setMostrarDeltasTooltip] = useState<boolean>(true);
  // 2.4 Mostrar etiquetas con los valores siempre visibles sobre puntos y barras
  const [mostrarEtiquetasValores, setMostrarEtiquetasValores] = useState<boolean>(true);

  // 3. Selector interactivo de etapas a visualizar/comparar (dinámico desde la matriz)
  const [selectedEtapas, setSelectedEtapas] = useState<Array<EtapaKey>>(['edi', 'ep1', 'ep2']);

  // 4. Grado y Área Pedagógica de la evaluación
  const currentGrado =
    evaluacion?.grado !== undefined && evaluacion?.grado !== null
      ? Number(evaluacion.grado)
      : 2;

  const [selectedCategoriaId, setSelectedCategoriaId] = useState<number>(() => {
    if (evaluacion?.categoria !== undefined && evaluacion?.categoria !== null) {
      return Number(evaluacion.categoria);
    }
    return 1;
  });

  // Integración de la matriz curricular para etapas dinámicas
  const {
    matrizConfigGrados,
    loadingConfig,
  } = useEvaluacionesMatriz({
    grado: currentGrado,
    evaluacion,
    evaluacionesDb,
    selectedCategoriaId,
    onSelectEvaluacion,
  });

  // Detección de la categoría a partir de la evaluación o matriz
  const evaluacionCategoriaId = useMemo(() => {
    if (evaluacion?.categoria !== undefined && evaluacion?.categoria !== null) {
      return Number(evaluacion.categoria);
    }
    if (evaluacion?.id) {
      for (const [key, asgn] of Object.entries(matrizConfigGrados || {})) {
        if (
          asgn &&
          (asgn.ediId === evaluacion.id ||
            asgn.ep1Id === evaluacion.id ||
            asgn.ep2Id === evaluacion.id ||
            getEtapasFromConfig(asgn).some((et) => et.evaluacionId === evaluacion.id))
        ) {
          const parts = key.split('_');
          if (parts.length === 2 && !isNaN(Number(parts[1]))) {
            return Number(parts[1]);
          }
        }
      }
    }
    return undefined;
  }, [evaluacion?.categoria, evaluacion?.id, matrizConfigGrados]);

  useEffect(() => {
    if (evaluacionCategoriaId !== undefined && evaluacionCategoriaId !== null) {
      setSelectedCategoriaId(evaluacionCategoriaId);
    } else if (evaluacion?.categoria !== undefined && evaluacion?.categoria !== null) {
      setSelectedCategoriaId(Number(evaluacion.categoria));
    }
  }, [evaluacionCategoriaId, evaluacion?.categoria]);

  // Asignación de etapas para el grado y categoría activa
  const selectedCategoryAssignment =
    matrizConfigGrados[`${currentGrado}_${selectedCategoriaId}`] ||
    matrizConfigGrados[String(currentGrado)];

  const etapasDeCategoria = useMemo(() => {
    return getEtapasFromConfig(selectedCategoryAssignment);
  }, [selectedCategoryAssignment]);

  const etapasKeysSig = useMemo(
    () => etapasDeCategoria.map((e) => e.id).join(','),
    [etapasDeCategoria]
  );

  // Sincronizar etapas seleccionadas cuando cambie la matriz
  useEffect(() => {
    const keys = etapasDeCategoria.map((e) => e.id);
    if (keys.length > 0) {
      setSelectedEtapas(keys);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etapasKeysSig]);

  const toggleEtapa = useCallback(
    (key: EtapaKey) => {
      const order = etapasDeCategoria.map((e) => e.id);
      setSelectedEtapas((prev) => {
        if (prev.includes(key)) {
          if (prev.length <= 1) return prev;
          return prev.filter((k) => k !== key);
        }
        const next = [...prev, key];
        const ordered = order.filter((k) => next.includes(k));
        return ordered.length > 0 ? ordered : next;
      });
    },
    [etapasDeCategoria]
  );

  // Detección inteligente: ¿Esta evaluación forma parte de la matriz longitudinal de etapas?
  const isEtapaConfigurada = useMemo(() => {
    if (!evaluacion?.id) return false;
    if (etapasDeCategoria.some((et) => et.evaluacionId === evaluacion.id)) {
      return true;
    }
    return isEvaluacionEnMatriz(evaluacion.id, matrizConfigGrados);
  }, [evaluacion?.id, etapasDeCategoria, matrizConfigGrados]);

  // Identificador de la etapa de la evaluación actualmente abierta
  const currentEtapaKey = useMemo<EtapaKey | undefined>(() => {
    if (!evaluacion?.id) return undefined;
    return etapasDeCategoria.find((et) => et.evaluacionId === evaluacion.id)?.id;
  }, [evaluacion?.id, etapasDeCategoria]);

  // Título pedagógico del área (RADAMATE / RADALECTOR / Área X)
  const categoriasDisponibles = useMemo(() => {
    return getCategoriasParaGrado(currentGrado, contextCategorias, evaluacionesDb);
  }, [currentGrado, contextCategorias, evaluacionesDb]);

  const currentCategoryObj = categoriasDisponibles.find(
    (c) => Number(c.id) === selectedCategoriaId
  );
  const currentCategoryName = currentCategoryObj
    ? formatCategoriaLabel(currentCategoryObj.categoria)
    : `ÁREA ${selectedCategoriaId}`;

  const { categoriaLabels } = useDirectorTabsConfig();
  const customCatLabel = categoriaLabels[String(selectedCategoriaId)];
  const activeLabelUpper = (customCatLabel || currentCategoryName || '').toUpperCase();

  const isMatematica =
    selectedCategoriaId === 2 ||
    activeLabelUpper.includes('MATE') ||
    activeLabelUpper.includes('PROBLEMA') ||
    activeLabelUpper.includes('RADAMATE');

  const radarTitle = isMatematica
    ? customCatLabel?.toUpperCase() || 'RADAMATE'
    : customCatLabel?.toUpperCase() || 'RADALECTOR';

  // =========================================================================
  // CARGA Y AGREGACIÓN MULTI-NIVEL (GLOBAL Y POR UGEL) DE EDI, EP1, EP2
  // =========================================================================
  const [etapasCache, setEtapasCache] = useState<Record<string, EtapaDataBundle>>(() =>
    getTendenciaCacheSnapshot()
  );
  const [loadingEtapas, setLoadingEtapas] = useState<boolean>(false);
  const verifiedEtapasRef = useRef<Set<string>>(new Set());

  // Helper para parsear los conteos de niveles en documentos
  const parseDocNiveles = useCallback((docData: any): Record<string, number> => {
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
  }, []);

  // Función de consulta y agregación por evaluación para todas las UGELs y Global
  const fetchSingleEvalBundle = useCallback(
    async (evalIdTarget: string, prefetchedEval?: any): Promise<EtapaDataBundle> => {
      const db = getFirestore();
      let targetEval =
        prefetchedEval || (evaluacionesDb || []).find((e) => e.id === evalIdTarget);
      if (!targetEval) {
        try {
          const evalSnap = await getDoc(doc(db, 'evaluaciones', evalIdTarget));
          if (evalSnap.exists()) {
            targetEval = { id: evalSnap.id, ...evalSnap.data() } as Evaluaciones;
          }
        } catch {
          // no crítico
        }
      }
      const targetYear = targetEval?.añoDelExamen
        ? Number(targetEval.añoDelExamen)
        : yearSelected || new Date().getFullYear();
      const targetMonth =
        targetEval?.mesDelExamen !== undefined && targetEval?.mesDelExamen !== ''
          ? Number(targetEval.mesDelExamen)
          : monthSelected ?? 0;

      const candidateMonths = Array.from(
        new Set(
          [targetMonth, monthSelected, 3, 4, 7, 8, 11, 12, 1, 2, 5, 6, 9, 10].filter(
            (v): v is number => v !== undefined && !isNaN(v) && v >= 1 && v <= 12
          )
        )
      );

      // 1 y 2. Cargar en paralelo directores participantes y consolidados oficiales de regiones
      const { directoresList, regionStatsMap, consolidadoDoc, resolvedMonth } =
        await fetchStageConsolidados(db, evalIdTarget, targetYear, candidateMonths);

      // 3. Estructurar estadísticas por UGEL (1 a 14)
      const byUgel: Record<number, EtapaUgelStats> = {};

      let sumTotalEstudiantesGlobal = 0;
      let sumPuntajesGlobal = 0;
      let sumSatGlobal = 0;
      let sumProcGlobal = 0;
      let sumIniGlobal = 0;
      let sumPrevGlobal = 0;

      regiones.forEach((reg) => {
        const ugelId = reg.id;
        const regSaved = regionStatsMap.get(ugelId);

        const dirsDeUgel = directoresList.filter((d) => {
          const r = d.region !== undefined && d.region !== null && d.region !== '' ? Number(d.region) : null;
          return r === ugelId;
        });

        let totalEstudiantesDirs = 0;
        let sumaPuntajesDirs = 0;
        let satDirs = 0;
        let procDirs = 0;
        let iniDirs = 0;
        let prevDirs = 0;

        dirsDeUgel.forEach((d) => {
          const t = Number(d.totalEstudiantes || 0);
          totalEstudiantesDirs += t;
          sumaPuntajesDirs +=
            d.sumaPuntajes !== undefined
              ? Number(d.sumaPuntajes || 0)
              : t * Number(d.promedioGlobal || d.puntajePromedio || 0);

          const parsed = parseDocNiveles(d);
          for (const [k, v] of Object.entries(parsed)) {
            if (k.includes('satisfactorio')) satDirs += v;
            else if (k.includes('proceso')) procDirs += v;
            else if (k.includes('previo')) prevDirs += v;
            else if (k.includes('inicio')) iniDirs += v;
          }
        });

        let totalEstudiantes =
          regSaved && regSaved.totalEstudiantes !== undefined && Number(regSaved.totalEstudiantes) > 0
            ? Number(regSaved.totalEstudiantes)
            : totalEstudiantesDirs;

        let sumaPuntajes =
          regSaved && regSaved.sumaPuntajes !== undefined && Number(regSaved.sumaPuntajes) > 0
            ? Number(regSaved.sumaPuntajes)
            : sumaPuntajesDirs;

        if (sumaPuntajes === 0 && totalEstudiantes > 0 && regSaved) {
          const regAvg = Number(regSaved.puntajePromedio ?? regSaved.promedioGlobal ?? 0);
          if (regAvg > 0) {
            sumaPuntajes = totalEstudiantes * regAvg;
          }
        }

        let sat = satDirs;
        let proc = procDirs;
        let ini = iniDirs;
        let prev = prevDirs;

        if (regSaved) {
          const parsedReg = parseDocNiveles(regSaved);
          const sumParsed = Object.values(parsedReg).reduce((a, b) => a + b, 0);
          if (sumParsed > 0) {
            sat = 0;
            proc = 0;
            ini = 0;
            prev = 0;
            for (const [k, v] of Object.entries(parsedReg)) {
              if (k.includes('satisfactorio')) sat += v;
              else if (k.includes('proceso')) proc += v;
              else if (k.includes('previo')) prev += v;
              else if (k.includes('inicio')) ini += v;
            }
          }
        }

        const avg = totalEstudiantes > 0 ? Number((sumaPuntajes / totalEstudiantes).toFixed(2)) : 0;
        const pctSat = totalEstudiantes > 0 ? Number(((sat / totalEstudiantes) * 100).toFixed(1)) : 0;
        const pctProc = totalEstudiantes > 0 ? Number(((proc / totalEstudiantes) * 100).toFixed(1)) : 0;
        const pctIni = totalEstudiantes > 0 ? Number(((ini / totalEstudiantes) * 100).toFixed(1)) : 0;
        const pctPrev = totalEstudiantes > 0 ? Number(((prev / totalEstudiantes) * 100).toFixed(1)) : 0;

        byUgel[ugelId] = {
          promedio: avg,
          totalEstudiantes,
          satisfactorio: sat,
          proceso: proc,
          inicio: ini,
          previo: prev,
          pctSatisfactorio: pctSat,
          pctProceso: pctProc,
          pctInicio: pctIni,
          pctPrevio: pctPrev,
          hasData: totalEstudiantes > 0,
        };

        sumTotalEstudiantesGlobal += totalEstudiantes;
        sumPuntajesGlobal += sumaPuntajes;
        sumSatGlobal += sat;
        sumProcGlobal += proc;
        sumIniGlobal += ini;
        sumPrevGlobal += prev;
      });

      const avgGlobal =
        sumTotalEstudiantesGlobal > 0
          ? Number((sumPuntajesGlobal / sumTotalEstudiantesGlobal).toFixed(2))
          : 0;

      const global: EtapaUgelStats = {
        promedio: avgGlobal,
        totalEstudiantes: sumTotalEstudiantesGlobal,
        satisfactorio: sumSatGlobal,
        proceso: sumProcGlobal,
        inicio: sumIniGlobal,
        previo: sumPrevGlobal,
        pctSatisfactorio:
          sumTotalEstudiantesGlobal > 0
            ? Number(((sumSatGlobal / sumTotalEstudiantesGlobal) * 100).toFixed(1))
            : 0,
        pctProceso:
          sumTotalEstudiantesGlobal > 0
            ? Number(((sumProcGlobal / sumTotalEstudiantesGlobal) * 100).toFixed(1))
            : 0,
        pctInicio:
          sumTotalEstudiantesGlobal > 0
            ? Number(((sumIniGlobal / sumTotalEstudiantesGlobal) * 100).toFixed(1))
            : 0,
        pctPrevio:
          sumTotalEstudiantesGlobal > 0
            ? Number(((sumPrevGlobal / sumTotalEstudiantesGlobal) * 100).toFixed(1))
            : 0,
        hasData: sumTotalEstudiantesGlobal > 0,
      };

      const bundle: EtapaDataBundle = { global, byUgel };
      const versionToken = computeVersionTokenFromEvalData({
        evalDoc: targetEval,
        directoresList,
        regionStatsMap,
        consolidadoDoc,
      });
      setTendenciaCachedEntry(evalIdTarget, {
        bundle,
        versionToken,
        year: targetYear,
        month: resolvedMonth ?? targetMonth,
      });

      return bundle;
    },
    [evaluacionesDb, yearSelected, monthSelected, parseDocNiveles]
  );

  // Carga asíncrona de todas las etapas configuradas en matriz (con revalidación ligera de cambios)
  useEffect(() => {
    if (!isEtapaConfigurada) return;

    const idsParaRevisar = Array.from(
      new Set(
        etapasDeCategoria
          .map((et) => (et.evaluacionId || '').trim())
          .filter((id): id is string => Boolean(id) && !verifiedEtapasRef.current.has(id))
      )
    );

    if (idsParaRevisar.length === 0) return;

    let isMounted = true;
    const loadAll = async () => {
      const db = getFirestore();
      const idsSinCache: string[] = [];
      const idsConCache: Array<{ id: string; cached: NonNullable<ReturnType<typeof getTendenciaCachedEntry>> }> = [];

      for (const id of idsParaRevisar) {
        const cached = getTendenciaCachedEntry(id);
        if (cached) {
          idsConCache.push({ id, cached });
        } else {
          idsSinCache.push(id);
        }
      }

      if (idsSinCache.length > 0 && isMounted) {
        setLoadingEtapas(true);
      }

      const updates: Record<string, EtapaDataBundle> = {};

      // 1. Validar en paralelo si las etapas cacheadas tienen cambios en Firestore
      const staleIds: Array<{ id: string; evalData?: any }> = [];
      if (idsConCache.length > 0) {
        await Promise.all(
          idsConCache.map(async ({ id, cached }) => {
            try {
              const { token: remoteToken, evalData } = await fetchEvaluacionVersionToken(
                db,
                id,
                cached.year,
                cached.month,
                { checkRegiones: true }
              );
              if (isCacheEntryFresh(cached, remoteToken)) {
                verifiedEtapasRef.current.add(id);
                if (isMounted) {
                  updates[id] = cached.bundle;
                }
              } else {
                staleIds.push({ id, evalData });
              }
            } catch {
              staleIds.push({ id });
            }
          })
        );
      }

      const toFetch: Array<{ id: string; evalData?: any }> = [
        ...idsSinCache.map((id) => ({ id })),
        ...staleIds,
      ];

      if (toFetch.length > 0) {
        if (isMounted) setLoadingEtapas(true);
        await Promise.all(
          toFetch.map(async ({ id, evalData }) => {
            try {
              const bundle = await fetchSingleEvalBundle(id, evalData);
              verifiedEtapasRef.current.add(id);
              if (isMounted) {
                updates[id] = bundle;
              }
            } catch (err) {
              console.error(`Error al cargar datos longitudinales de etapa ${id}:`, err);
            }
          })
        );
      }

      if (isMounted) {
        if (Object.keys(updates).length > 0) {
          setEtapasCache((prev) => ({ ...prev, ...updates }));
        }
        setLoadingEtapas(false);
      }
    };

    loadAll();

    return () => {
      isMounted = false;
    };
  }, [etapasDeCategoria, isEtapaConfigurada, fetchSingleEvalBundle]);

  // Lista estructurada de etapas dinámicas según el ámbito seleccionado ('all' o ugelId)
  const etapasLista = useMemo(() => {
    return etapasDeCategoria.map((et, idx) => {
      const idTarget = (et.evaluacionId || '').trim() || undefined;
      const bundle = idTarget ? etapasCache[idTarget] : undefined;
      const data: EtapaUgelStats =
        bundle !== undefined
          ? selectedUgelId === 'all'
            ? bundle.global
            : bundle.byUgel[Number(selectedUgelId)] || DEFAULT_STATS
          : DEFAULT_STATS;

      const total = data.totalEstudiantes || 0;
      const sat = data.satisfactorio || 0;
      const proc = data.proceso || 0;
      const ini = data.inicio || 0;
      const prev = data.previo || 0;

      return {
        key: et.id,
        codigo: (et.codigo || et.id || '').toUpperCase(),
        label: formatEtapaTendenciasLabel(et),
        id: idTarget,
        palette: getEtapaPalette(et.id, idx),
        isConfigured: Boolean(idTarget),
        isCurrent: Boolean(idTarget && idTarget === evaluacion?.id),
        hasData: Boolean(data.hasData),
        promedio: data.promedio || 0,
        totalEstudiantes: total,
        satisfactorio: sat,
        proceso: proc,
        inicio: ini,
        previo: prev,
        pctSatisfactorio: data.pctSatisfactorio,
        pctProceso: data.pctProceso,
        pctInicio: data.pctInicio,
        pctPrevio: data.pctPrevio,
      };
    });
  }, [etapasDeCategoria, etapasCache, evaluacion?.id, selectedUgelId]);

  // Lista filtrada según las etapas activas en el selector interactivo
  const etapasListaVisible = useMemo(() => {
    return etapasLista.filter((e) => selectedEtapas.includes(e.key));
  }, [etapasLista, selectedEtapas]);

  const hasAnyEtapaData = useMemo(() => {
    return etapasListaVisible.some((e) => e.hasData);
  }, [etapasListaVisible]);

  // Escala máxima dinámica para gráficos de promedio
  const maxScorePromedio = useMemo(() => {
    if (evaluacion?.nivelYPuntaje && Array.isArray(evaluacion.nivelYPuntaje) && evaluacion.nivelYPuntaje.length > 0) {
      const maxLevels = evaluacion.nivelYPuntaje
        .map((n) => Number(n.max) || 0)
        .filter((val) => val > 0);
      if (maxLevels.length > 0) {
        const topMax = Math.max(...maxLevels);
        if (topMax > 0) return topMax;
      }
    }

    const maxProm = Math.max(...etapasListaVisible.map((e) => e.promedio || 0), 0);
    if (maxProm > 0) {
      if (maxProm <= 20) return 20;
      if (maxProm <= 100) return 100;
      return Math.ceil((maxProm * 1.15) / 25) * 25;
    }

    return 20;
  }, [evaluacion?.nivelYPuntaje, etapasListaVisible]);

  // 1. DATASET: GRÁFICO DE BARRAS DE PROMEDIO
  const chartDataBarrasEtapas = useMemo(() => {
    return {
      labels: etapasListaVisible.map((e) => e.label),
      datasets: [
        {
          label: selectedUgelId === 'all' ? 'Promedio Global Regional' : `Promedio ${currentUgelName}`,
          data: etapasListaVisible.map((e) => (e.hasData ? e.promedio : null)),
          backgroundColor: etapasListaVisible.map((e) =>
            e.hasData ? e.palette.barBg : 'rgba(203, 213, 225, 0.4)'
          ),
          borderColor: etapasListaVisible.map((e) =>
            e.hasData ? e.palette.barBorder : '#94a3b8'
          ),
          borderWidth: 2,
          borderRadius: { topLeft: 8, topRight: 8, bottomLeft: 0, bottomRight: 0 },
          borderSkipped: 'bottom' as const,
          maxBarThickness: etapasListaVisible.length === 1 ? 88 : 64,
        },
      ],
    };
  }, [etapasListaVisible, selectedUgelId, currentUgelName]);

  // 2. DATASET: GRÁFICO LINEAL DE EVOLUCIÓN DEL PROMEDIO
  const chartDataLinealEtapas = useMemo(() => {
    return {
      labels: etapasListaVisible.map((e) => e.label),
      datasets: [
        {
          label: 'Evolución del Promedio',
          data: etapasListaVisible.map((e) => (e.hasData ? e.promedio : null)),
          borderColor: '#2563eb',
          backgroundColor: 'rgba(37, 99, 235, 0.09)',
          fill: etapasListaVisible.length > 1,
          tension: 0.35,
          borderWidth: 3,
          pointBackgroundColor: etapasListaVisible.map((e) => (e.isCurrent ? '#ffffff' : '#2563eb')),
          pointBorderColor: '#2563eb',
          pointBorderWidth: etapasListaVisible.map((e) => (e.isCurrent ? 3.5 : 2)),
          pointRadius: etapasListaVisible.map((e) => (e.isCurrent ? 7.5 : 5.5)),
          pointHoverRadius: 9,
          spanGaps: true,
        },
      ],
    };
  }, [etapasListaVisible]);

  // 3. DATASET: GRÁFICO DE TENDENCIA DE NIVELES (Niveles en el Eje X, Etapas en Datasets)
  const chartDataNivelesEtapas = useMemo(() => {
    const isPct = metricaNiveles === 'pct';
    const isBar = tipoGraficoNiveles === 'bar';
    const labels = ['Previo al Inicio', 'En Inicio', 'En Proceso', 'Satisfactorio'];

    const datasets = etapasListaVisible.map((etapa) => {
      const colorBorder = etapa.palette.lineBorder;
      const colorBg = isBar ? etapa.palette.barBg : etapa.palette.lineBg;

      const dataValues = etapa.hasData
        ? isPct
          ? [etapa.pctPrevio, etapa.pctInicio, etapa.pctProceso, etapa.pctSatisfactorio]
          : [etapa.previo, etapa.inicio, etapa.proceso, etapa.satisfactorio]
        : [null, null, null, null];

      return {
        label: etapa.hasData ? etapa.label : `${etapa.label} (Sin datos)`,
        data: dataValues,
        borderColor: colorBorder,
        backgroundColor: colorBg,
        tension: 0.32,
        borderWidth: isBar ? 1.5 : etapa.isCurrent ? 3.2 : 2.4,
        borderRadius: isBar ? { topLeft: 6, topRight: 6, bottomLeft: 0, bottomRight: 0 } : undefined,
        borderSkipped: isBar ? ('bottom' as const) : undefined,
        maxBarThickness: isBar ? 40 : undefined,
        borderDash: etapa.hasData ? [] : [5, 5],
        pointBackgroundColor: etapa.isCurrent ? '#ffffff' : colorBorder,
        pointBorderColor: colorBorder,
        pointBorderWidth: etapa.isCurrent ? 3 : 2,
        pointRadius: etapa.hasData ? 5.5 : 0,
        pointHoverRadius: 8,
        spanGaps: true,
        fill: false,
      };
    });

    return {
      labels,
      datasets,
    };
  }, [etapasListaVisible, metricaNiveles, tipoGraficoNiveles]);

  // Opciones de configuración para Chart.js
  const chartOptionsBarras = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.94)',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          padding: 12,
          cornerRadius: 10,
          displayColors: true,
          callbacks: {
            label: (context: any) => {
              const idx = context.dataIndex;
              const item = etapasListaVisible[idx];
              if (!item?.hasData) return 'Sin evaluaciones registradas';
              return [
                `Promedio: ${item.promedio} pts`,
                `Estudiantes evaluados: ${item.totalEstudiantes.toLocaleString('es-PE')}`,
                `Satisfactorio: ${item.pctSatisfactorio}%`,
              ];
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          max: maxScorePromedio,
          border: { display: false },
          ticks: {
            stepSize: maxScorePromedio <= 20 ? 4 : maxScorePromedio <= 100 ? 20 : 25,
            color: '#64748b',
            font: { size: 11, weight: 'bold' as const },
            padding: 6,
          },
          grid: { color: 'rgba(226, 232, 240, 0.6)' },
          title: {
            display: true,
            text: `Puntaje Promedio (0 a ${maxScorePromedio} pts)`,
            color: '#64748b',
            font: { size: 11, weight: 'bold' as const },
          },
        },
        x: {
          offset: true,
          border: { display: false },
          ticks: { color: '#334155', font: { size: 11, weight: 'bold' as const }, padding: 4 },
          grid: { display: false },
        },
      },
    }),
    [etapasListaVisible, maxScorePromedio]
  );

  const chartOptionsLineal = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.94)',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          padding: 12,
          cornerRadius: 10,
          callbacks: {
            label: (context: any) => {
              const idx = context.dataIndex;
              const item = etapasListaVisible[idx];
              if (!item?.hasData) return 'Sin evaluaciones registradas';
              return `Promedio: ${item.promedio} pts (${item.totalEstudiantes.toLocaleString('es-PE')} estudiantes)`;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          max: maxScorePromedio,
          border: { display: false },
          ticks: {
            stepSize: maxScorePromedio <= 20 ? 4 : maxScorePromedio <= 100 ? 20 : 25,
            color: '#64748b',
            font: { size: 11, weight: 'bold' as const },
            padding: 6,
          },
          grid: { color: 'rgba(226, 232, 240, 0.6)' },
          title: {
            display: true,
            text: `Puntaje Promedio (0 a ${maxScorePromedio} pts)`,
            color: '#64748b',
            font: { size: 11, weight: 'bold' as const },
          },
        },
        x: {
          offset: true,
          border: { display: false },
          ticks: { color: '#334155', font: { size: 11, weight: 'bold' as const }, padding: 4 },
          grid: { display: false },
        },
      },
    }),
    [etapasListaVisible, maxScorePromedio]
  );

  // Cálculo del valor máximo registrado en niveles para soportar Escala Dinámica (Auto Zoom)
  const maxValNiveles = useMemo(() => {
    let max = 0;
    etapasListaVisible.forEach((e) => {
      if (e.hasData) {
        if (metricaNiveles === 'pct') {
          max = Math.max(max, e.pctPrevio, e.pctInicio, e.pctProceso, e.pctSatisfactorio);
        } else {
          max = Math.max(max, e.previo, e.inicio, e.proceso, e.satisfactorio);
        }
      }
    });
    return max;
  }, [etapasListaVisible, metricaNiveles]);

  const yMaxNiveles = useMemo(() => {
    if (!escalaDinamicaNiveles) {
      return metricaNiveles === 'pct' ? 100 : undefined;
    }
    if (metricaNiveles === 'pct') {
      if (maxValNiveles <= 0) return 100;
      const target = Math.min(100, Math.ceil((maxValNiveles + 5) / 5) * 5);
      return Math.max(target, 20);
    } else {
      if (maxValNiveles <= 0) return undefined;
      return Math.ceil(maxValNiveles * 1.1);
    }
  }, [escalaDinamicaNiveles, metricaNiveles, maxValNiveles]);

  const chartOptionsNiveles = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index' as const,
        intersect: false,
      },
      plugins: {
        legend: {
          display: false,
        },
        tooltip: {
          backgroundColor: 'rgba(15, 23, 42, 0.94)',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          borderColor: 'rgba(148, 163, 184, 0.25)',
          borderWidth: 1,
          padding: 12,
          cornerRadius: 10,
          callbacks: {
            title: (items: any) => {
              const label = items[0]?.label || '';
              return `Nivel de Logro: ${label}`;
            },
            label: (context: any) => {
              const isPct = metricaNiveles === 'pct';
              const datasetLabel = context.dataset?.label || '';
              const val = context.parsed.y;
              if (val === null || val === undefined) return `${datasetLabel}: Sin datos`;

              const baseText = isPct
                ? `${datasetLabel}: ${val}% de estudiantes`
                : `${datasetLabel}: ${Number(val).toLocaleString('es-PE')} estudiantes`;

              if (!mostrarDeltasTooltip || context.datasetIndex === 0) {
                return baseText;
              }

              // Calcular delta respecto a la etapa previa visible
              const prevDataset = context.chart.data.datasets[context.datasetIndex - 1];
              const prevVal = prevDataset?.data?.[context.dataIndex];

              if (prevVal === null || prevVal === undefined || typeof prevVal !== 'number') {
                return baseText;
              }

              const diff = isPct
                ? Number((val - prevVal).toFixed(1))
                : val - prevVal;

              const prevName = (prevDataset.label || '').split(' (')[0] || `Etapa ${context.datasetIndex}`;

              let diffStr = '';
              if (diff > 0) {
                diffStr = isPct
                  ? ` (▲ +${diff}% vs ${prevName})`
                  : ` (▲ +${diff.toLocaleString('es-PE')} vs ${prevName})`;
              } else if (diff < 0) {
                diffStr = isPct
                  ? ` (▼ ${diff}% vs ${prevName})`
                  : ` (▼ ${diff.toLocaleString('es-PE')} vs ${prevName})`;
              } else {
                diffStr = isPct ? ` (= 0% vs ${prevName})` : ` (= 0 vs ${prevName})`;
              }

              return `${baseText}${diffStr}`;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          max: yMaxNiveles,
          ticks: {
            stepSize:
              metricaNiveles === 'pct'
                ? escalaDinamicaNiveles
                  ? yMaxNiveles && yMaxNiveles <= 50
                    ? 5
                    : 10
                  : 10
                : undefined,
            callback: (value: any) =>
              metricaNiveles === 'pct' ? `${value}%` : Number(value).toLocaleString('es-PE'),
            color: '#64748b',
            font: { size: 11, weight: 'bold' as const },
            padding: 6,
          },
          border: { display: false },
          grid: { color: 'rgba(226, 232, 240, 0.6)' },
          title: {
            display: true,
            text: metricaNiveles === 'pct' ? 'Porcentaje de Alumnos' : 'Cantidad de Alumnos',
            color: '#64748b',
            font: { size: 11, weight: 'bold' as const },
          },
        },
        x: {
          offset: true,
          border: { display: false },
          ticks: { color: '#334155', font: { size: 11, weight: 'bold' as const }, padding: 4 },
          grid: { color: 'rgba(241, 245, 249, 0.7)' },
          title: {
            display: true,
            text: 'Niveles de Rendimiento (Eje X)',
            color: '#64748b',
            font: { size: 11, weight: 'bold' as const },
          },
        },
      },
    }),
    [metricaNiveles, yMaxNiveles, mostrarDeltasTooltip, escalaDinamicaNiveles]
  );

  // Plugin personalizado de Chart.js para dibujar los valores permanentemente sobre puntos y barras y desfasar puntos colisionantes
  const dataLabelsNivelesPlugin = useMemo(
    () => ({
      id: 'dataLabelsNivelesPlugin',
      beforeDatasetsDraw(chart: any) {
        if (chart.config.type !== 'line') return;

        const numCategories = 4; // Previo, Inicio, Proceso, Satisfactorio
        for (let catIdx = 0; catIdx < numCategories; catIdx++) {
          const baseX = chart.scales?.x ? chart.scales.x.getPixelForValue(catIdx) : undefined;
          const points: Array<{
            el: any;
            val: number;
            dIdx: number;
          }> = [];

          chart.data?.datasets?.forEach((ds: any, dIdx: number) => {
            const meta = chart.getDatasetMeta(dIdx);
            if (meta?.hidden || !meta?.data?.[catIdx]) return;
            const el = meta.data[catIdx];
            const val = ds.data?.[catIdx];

            if (val !== null && val !== undefined && !isNaN(val)) {
              if (baseX !== undefined) {
                el.x = baseX;
              }
              points.push({ el, val, dIdx });
            }
          });

          if (points.length < 2 || baseX === undefined) continue;

          // Detectar colisiones verticales (|y1 - y2| < 14px)
          const collidingIndices = new Set<number>();
          for (let i = 0; i < points.length; i++) {
            for (let j = i + 1; j < points.length; j++) {
              if (Math.abs(points[i].el.y - points[j].el.y) < 14) {
                collidingIndices.add(i);
                collidingIndices.add(j);
              }
            }
          }

          if (collidingIndices.size >= 2) {
            const group = Array.from(collidingIndices)
              .map((idx) => points[idx])
              .sort((a, b) => a.dIdx - b.dIdx);
            const step = group.length >= 4 ? 6 : 7;
            const totalWidth = (group.length - 1) * step;
            group.forEach((pt, i) => {
              pt.el.x = baseX - totalWidth / 2 + i * step;
            });
          }
        }
      },
      afterDatasetsDraw(chart: any) {
        if (!mostrarEtiquetasValores) return;
        const { ctx, chartArea } = chart;
        const datasets = chart.data?.datasets;
        if (!datasets || datasets.length === 0 || !chartArea) return;

        const isBar = chart.config.type === 'bar';
        const isPct = metricaNiveles === 'pct';

        const drawRoundedPill = (
          cx: number,
          cy: number,
          w: number,
          h: number,
          r: number,
          borderColor: string,
          text: string,
          textColor: string
        ) => {
          const x = cx - w / 2;
          const y = cy - h / 2;
          ctx.beginPath();
          ctx.moveTo(x + r, y);
          ctx.lineTo(x + w - r, y);
          ctx.quadraticCurveTo(x + w, y, x + w, y + r);
          ctx.lineTo(x + w, y + h - r);
          ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
          ctx.lineTo(x + r, y + h);
          ctx.quadraticCurveTo(x, y + h, x, y + h - r);
          ctx.lineTo(x, y + r);
          ctx.quadraticCurveTo(x, y, x + r, y);
          ctx.closePath();

          ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
          ctx.fill();
          ctx.lineWidth = 1;
          ctx.strokeStyle = borderColor;
          ctx.stroke();

          ctx.fillStyle = textColor;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, cx, cy + 0.5);
        };

        ctx.save();
        ctx.font = 'bold 10.5px "Inter", -apple-system, sans-serif';

        const numCategories = 4; // Previo, Inicio, Proceso, Satisfactorio
        for (let catIdx = 0; catIdx < numCategories; catIdx++) {
          const points: Array<{
            datasetIndex: number;
            val: number;
            x: number;
            y: number;
            color: string;
            text: string;
            pillW: number;
          }> = [];

          datasets.forEach((dataset: any, dIdx: number) => {
            const meta = chart.getDatasetMeta(dIdx);
            if (meta?.hidden || !meta?.data?.[catIdx]) return;
            const element = meta.data[catIdx];
            const val = dataset.data?.[catIdx];

            if (val !== null && val !== undefined && !isNaN(val)) {
              const xPos =
                isBar && typeof element.tooltipPosition === 'function'
                  ? element.tooltipPosition().x
                  : element.x;
              const yPos =
                isBar && typeof element.tooltipPosition === 'function'
                  ? element.tooltipPosition().y
                  : element.y;
              const text = isPct ? `${val}%` : Number(val).toLocaleString('es-PE');
              const pillW = Math.ceil(ctx.measureText(text).width) + 10;
              points.push({
                datasetIndex: dIdx,
                val,
                x: xPos,
                y: yPos,
                color: dataset.borderColor || '#334155',
                text,
                pillW,
              });
            }
          });

          if (points.length === 0) continue;

          if (isBar) {
            const pillH = 16;
            points.forEach((pt) => {
              const cy = Math.max(pt.y - 11, chartArea.top + pillH / 2 + 2);
              drawRoundedPill(pt.x, cy, pt.pillW, pillH, 5, `${pt.color}55`, pt.text, pt.color);
            });
          } else {
            // Ordenar por coordenada Y ascendente (valores más altos arriba)
            points.sort((a, b) => a.y - b.y);

            // Agrupar en clusters verticales cuando los puntos están a menos de 22px entre sí
            const clusters: Array<typeof points> = [];
            points.forEach((pt) => {
              const lastCluster = clusters[clusters.length - 1];
              if (!lastCluster || pt.y - lastCluster[lastCluster.length - 1].y > 22) {
                clusters.push([pt]);
              } else {
                lastCluster.push(pt);
              }
            });

            const pillH = 17;
            const minGapY = 19;
            const baseX = chart.scales?.x ? chart.scales.x.getPixelForValue(catIdx) : points[0].x;
            const spaceLeft = baseX - chartArea.left;
            const spaceRight = chartArea.right - baseX;

            const placedLabels: Array<{
              pt: (typeof points)[number];
              cx: number;
              cy: number;
              side: 'center' | 'left' | 'right';
            }> = [];

            clusters.forEach((cluster) => {
              if (cluster.length === 1) {
                const pt = cluster[0];
                // Colocar encima del punto (o debajo si está pegado al techo)
                let cy = pt.y - 16;
                if (cy - pillH / 2 < chartArea.top + 2) {
                  cy = pt.y + 16;
                }
                placedLabels.push({ pt, cx: pt.x, cy, side: 'center' });
                return;
              }

              // Cluster con 2+ puntos cercanos: distribuir a izquierda/derecha con líneas guía
              const canPlaceLeft = spaceLeft >= 58;
              const canPlaceRight = spaceRight >= 58;

              const leftGroup: typeof cluster = [];
              const rightGroup: typeof cluster = [];

              cluster.forEach((pt, idx) => {
                if (canPlaceLeft && canPlaceRight) {
                  if (idx % 2 === 0) leftGroup.push(pt);
                  else rightGroup.push(pt);
                } else if (canPlaceRight) {
                  rightGroup.push(pt);
                } else {
                  leftGroup.push(pt);
                }
              });

              const layoutSideGroup = (group: typeof cluster, side: 'left' | 'right') => {
                if (group.length === 0) return;
                const items = group.map((pt) => ({
                  pt,
                  cy: pt.y,
                }));

                // Separación vertical hacia abajo
                for (let i = 1; i < items.length; i++) {
                  if (items[i].cy - items[i - 1].cy < minGapY) {
                    items[i].cy = items[i - 1].cy + minGapY;
                  }
                }

                // Si el último se sale por abajo, desplazar todo el grupo hacia arriba
                const bottomOverflow = items[items.length - 1].cy + pillH / 2 - (chartArea.bottom - 4);
                if (bottomOverflow > 0) {
                  items.forEach((it) => {
                    it.cy -= bottomOverflow;
                  });
                }

                // Separación vertical hacia arriba si el primero tocó el techo
                const topOverflow = chartArea.top + 4 - (items[0].cy - pillH / 2);
                if (topOverflow > 0) {
                  items.forEach((it) => {
                    it.cy += topOverflow;
                  });
                }

                items.forEach(({ pt, cy }) => {
                  const horizontalGap = 14;
                  const cx =
                    side === 'left'
                      ? Math.max(chartArea.left + pt.pillW / 2 + 2, baseX - horizontalGap - pt.pillW / 2)
                      : Math.min(chartArea.right - pt.pillW / 2 - 2, baseX + horizontalGap + pt.pillW / 2);
                  placedLabels.push({ pt, cx, cy, side });
                });
              };

              layoutSideGroup(leftGroup, 'left');
              layoutSideGroup(rightGroup, 'right');
            });

            // Dibujar primero las líneas guía (leader lines) para que queden debajo de las píldoras
            placedLabels.forEach(({ pt, cx, cy, side }) => {
              if (side === 'center') return;
              const anchorX = side === 'left' ? cx + pt.pillW / 2 : cx - pt.pillW / 2;
              ctx.save();
              ctx.beginPath();
              ctx.moveTo(pt.x, pt.y);
              ctx.lineTo(anchorX, cy);
              ctx.strokeStyle = pt.color;
              ctx.globalAlpha = 0.45;
              ctx.lineWidth = 1;
              ctx.setLineDash([2, 2]);
              ctx.stroke();
              ctx.restore();
            });

            // Dibujar las píldoras de valores nítidas sin solapamiento
            placedLabels.forEach(({ pt, cx, cy }) => {
              drawRoundedPill(cx, cy, pt.pillW, pillH, 5, `${pt.color}66`, pt.text, pt.color);
            });
          }
        }

        ctx.restore();
      },
    }),
    [mostrarEtiquetasValores, metricaNiveles]
  );

  // Plugin personalizado para mostrar siempre visibles los puntajes en el gráfico de barras y de líneas de promedio
  const dataLabelsPromedioPlugin = useMemo(
    () => ({
      id: 'dataLabelsPromedioPlugin',
      afterDatasetsDraw(chart: any) {
        const { ctx, chartArea } = chart;
        const datasets = chart.data?.datasets;
        if (!datasets || datasets.length === 0) return;

        const isBar = chart.config.type === 'bar';

        ctx.save();
        ctx.font = 'bold 11px "Inter", -apple-system, sans-serif';
        ctx.textAlign = 'center';

        datasets.forEach((dataset: any, dIdx: number) => {
          const meta = chart.getDatasetMeta(dIdx);
          if (meta?.hidden || !meta?.data) return;

          meta.data.forEach((element: any, index: number) => {
            const val = dataset.data?.[index];
            if (val === null || val === undefined || isNaN(val)) return;

            const text = `${val} pts`;
            const pos = typeof element.tooltipPosition === 'function' ? element.tooltipPosition() : { x: element.x, y: element.y };
            const textWidth = ctx.measureText(text).width;
            const textY = isBar
              ? Math.max(pos.y - 4, (chartArea?.top || 0) + 12)
              : pos.y - 8;

            // Píldora de contraste blanca suave
            ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
            ctx.fillRect(pos.x - textWidth / 2 - 3, textY - 11, textWidth + 6, 13);

            // Color del texto según la etapa
            const item = etapasListaVisible[index];
            let textColor = '#2563eb';
            if (item?.key === 'ep1') textColor = '#d97706';
            else if (item?.key === 'ep2') textColor = '#059669';

            ctx.fillStyle = textColor;
            ctx.textBaseline = 'bottom';
            ctx.fillText(text, pos.x, textY);
          });
        });

        ctx.restore();
      },
    }),
    [etapasListaVisible]
  );

  // Estado para acordeón complementario de comparativas libres
  const [mostrarComparadorLibre, setMostrarComparadorLibre] = useState<boolean>(false);

  return (
    <div className="space-y-6">
      {/* 1. SECCIÓN PRINCIPAL: TENDENCIA LONGITUDINAL POR ETAPAS */}
      {isEtapaConfigurada ? (
        <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
          {/* Cabecera Monocromática del Panel */}
          <div className="px-4 py-4 sm:px-6 sm:py-5 border-b border-slate-200/75 bg-gradient-to-r from-[var(--eva-50,#eff6ff)]/75 via-white to-white">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              {/* Lado izquierdo: Título y descripción */}
              <div className="flex items-start sm:items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-[var(--eva-50,#eff6ff)] border border-[var(--eva-200,#bfdbfe)] flex items-center justify-center text-[var(--eva-600,#2563eb)] shrink-0 shadow-2xs">
                  <MdTrendingUp className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base sm:text-lg font-extrabold text-slate-900 tracking-tight">
                      Tendencia Longitudinal por Etapas · {radarTitle}
                    </h3>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--eva-100,#dbeafe)] text-[var(--eva-800,#1e40af)] border border-[var(--eva-200,#bfdbfe)]">
                      {etapasLista.map((e) => e.codigo).join(' → ')}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Evolución del promedio{' '}
                    <span className="font-semibold text-slate-700">
                      {selectedUgelId === 'all' ? 'global regional' : `de UGEL ${currentUgelName}`}
                    </span>{' '}
                    y distribución de niveles de logro a través de las evaluaciones diagnóstica y progresivas.
                  </p>
                </div>
              </div>

              {/* Lado derecho: Selectores de Ámbito / UGEL y Métrica */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
                {/* Selector de Ámbito / UGEL */}
                <div className="flex items-center gap-1.5 bg-white rounded-xl border border-slate-200/90 hover:border-[var(--eva-300,#93c5fd)] px-3 h-9 text-xs shadow-2xs transition-colors">
                  <MdLocationOn className="w-4 h-4 text-[var(--eva-600,#2563eb)] shrink-0" />
                  <label htmlFor="admin-ugel-selector" className="text-xs font-bold text-slate-500 shrink-0">
                    Ámbito:
                  </label>
                  <select
                    id="admin-ugel-selector"
                    value={selectedUgelId}
                    disabled={isEspecialistaUgel}
                    onChange={(e) => {
                      if (isEspecialistaUgel) return;
                      const val = e.target.value;
                      setSelectedUgelId(val === 'all' ? 'all' : Number(val));
                    }}
                    className={`bg-transparent font-semibold text-slate-800 border-none focus:outline-none focus:ring-0 text-xs py-0.5 pr-1 ${
                      isEspecialistaUgel ? 'cursor-not-allowed opacity-80' : 'cursor-pointer'
                    }`}
                    aria-label="Seleccionar ámbito de resultados (Global o UGEL específica)"
                  >
                    {!isEspecialistaUgel && <option value="all">Toda la Región (Global - DRE Puno)</option>}
                    <optgroup label={isEspecialistaUgel ? 'UGEL Asignada' : 'UGELs de la Región Puno'}>
                      {regiones
                        .filter((reg) => (!isEspecialistaUgel ? true : Number(reg.id) === Number(selectedUgelId)))
                        .map((reg) => (
                          <option key={reg.id} value={reg.id}>
                            UGEL {reg.region}
                          </option>
                        ))}
                    </optgroup>
                  </select>
                  {isEspecialistaUgel && (
                    <span className="ml-1 text-[11px] font-bold text-[var(--eva-700,#1d4ed8)] bg-[var(--eva-50,#eff6ff)] px-1.5 py-0.5 rounded-md border border-[var(--eva-200,#bfdbfe)]">
                      Asignada
                    </span>
                  )}
                </div>

                {/* Toggle % Porcentaje vs N° Estudiantes para el gráfico de niveles */}
                <div className="inline-flex items-center p-1 bg-slate-100/90 rounded-xl border border-slate-200/80 text-xs self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setMetricaNiveles('pct')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                      metricaNiveles === 'pct'
                        ? 'bg-[var(--eva-600,#2563eb)] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Ver evolución en porcentajes (%)"
                    aria-pressed={metricaNiveles === 'pct'}
                  >
                    Porcentaje (%)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMetricaNiveles('cant')}
                    className={`px-3 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                      metricaNiveles === 'cant'
                        ? 'bg-[var(--eva-600,#2563eb)] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                    title="Ver evolución en cantidad de estudiantes"
                    aria-pressed={metricaNiveles === 'cant'}
                  >
                    N° Alumnos
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-6 bg-slate-50/40">
            {/* Barra de selección interactiva de etapas */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white px-4 py-3 rounded-xl border border-slate-200/80 shadow-2xs">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 mr-1 shrink-0">
                  <MdFilterList className="w-4 h-4 text-[var(--eva-600,#2563eb)]" />
                  <span>Etapas:</span>
                </div>

                {etapasLista.map((etapa) => {
                  const isSelected = selectedEtapas.includes(etapa.key);
                  const isOnlyOne = selectedEtapas.length === 1 && isSelected;

                  const activeClasses = etapa.palette.pillActive;
                  const inactiveClasses =
                    'bg-slate-50 text-slate-600 border-slate-200/90 hover:bg-slate-100 hover:text-slate-800';

                  return (
                    <button
                      key={etapa.key}
                      type="button"
                      onClick={() => toggleEtapa(etapa.key)}
                      disabled={isOnlyOne}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        isSelected ? activeClasses : inactiveClasses
                      } ${isOnlyOne ? 'cursor-not-allowed opacity-90' : ''}`}
                      title={
                        isOnlyOne
                          ? 'Debe permanecer al menos 1 etapa seleccionada'
                          : isSelected
                          ? `Ocultar ${etapa.label}`
                          : `Mostrar ${etapa.label}`
                      }
                      aria-pressed={isSelected}
                    >
                      {isSelected ? (
                        <MdCheckBox className="w-4 h-4 shrink-0" />
                      ) : (
                        <MdCheckBoxOutlineBlank className="w-4 h-4 shrink-0 text-slate-400" />
                      )}
                      <span>{etapa.label}</span>
                      {etapa.isCurrent && (
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none ${
                            isSelected
                              ? 'bg-white/20 text-white'
                              : 'bg-[var(--eva-50,#eff6ff)] text-[var(--eva-700,#1d4ed8)] border border-[var(--eva-200,#bfdbfe)]'
                          }`}
                        >
                          Actual
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Accesos rápidos e indicador de modo */}
              <div className="flex items-center gap-2 text-xs shrink-0 self-end md:self-auto flex-wrap">
                <span className="text-xs font-semibold text-slate-600 bg-slate-100 px-2.5 py-1 rounded-lg border border-slate-200/60">
                  {selectedEtapas.length === 1
                    ? 'Vista individual (1 etapa)'
                    : selectedEtapas.length === 2
                    ? 'Comparativa directa (2 etapas)'
                    : selectedEtapas.length === etapasLista.length
                    ? `Todas las etapas (${etapasLista.length})`
                    : `Comparativa (${selectedEtapas.length} de ${etapasLista.length})`}
                </span>

                {selectedEtapas.length < etapasLista.length && (
                  <button
                    type="button"
                    onClick={() => setSelectedEtapas(etapasLista.map((e) => e.key))}
                    className="text-xs font-bold text-[var(--eva-600,#2563eb)] hover:text-[var(--eva-700,#1d4ed8)] hover:underline cursor-pointer ml-1"
                  >
                    Ver todas ({etapasLista.length})
                  </button>
                )}

                {currentEtapaKey && selectedEtapas.length !== 1 && (
                  <button
                    type="button"
                    onClick={() => setSelectedEtapas([currentEtapaKey])}
                    className="text-xs font-semibold text-slate-600 hover:text-[var(--eva-600,#2563eb)] hover:underline cursor-pointer"
                  >
                    Solo actual
                  </button>
                )}
              </div>
            </div>

            {/* Estado de Carga: Skeleton estructurado */}
            {loadingEtapas ? (
              <div className="space-y-5 animate-pulse" role="status" aria-label="Cargando tendencias históricas">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[0, 1, 2].map((i) => (
                    <div key={i} className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-3">
                      <div className="flex justify-between items-center">
                        <div className="h-5 w-24 rounded-md bg-[var(--eva-100,#dbeafe)]/70" />
                        <div className="h-4 w-14 rounded-full bg-slate-100" />
                      </div>
                      <div className="h-8 w-28 rounded-lg bg-slate-200/80" />
                      <div className="h-2 w-full rounded-full bg-slate-100" />
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5 h-[320px] flex flex-col justify-between">
                    <div className="h-5 w-52 rounded-md bg-slate-200/70" />
                    <div className="h-[220px] w-full rounded-xl bg-slate-100/80" />
                  </div>
                  <div className="bg-white rounded-2xl border border-slate-200/80 p-5 h-[320px] flex flex-col justify-between">
                    <div className="h-5 w-52 rounded-md bg-slate-200/70" />
                    <div className="h-[220px] w-full rounded-xl bg-slate-100/80" />
                  </div>
                </div>
                <div className="flex items-center justify-center gap-2 text-xs font-semibold text-slate-500">
                  <RiLoader4Line className="w-4 h-4 text-[var(--eva-600,#2563eb)] animate-spin" />
                  <span>
                    Sincronizando consolidados de {etapasLista.map((e) => e.codigo).join(', ')} para {currentUgelName}...
                  </span>
                </div>
              </div>
            ) : hasAnyEtapaData ? (
              <>
                {/* Tarjetas KPI de Resumen por Etapa */}
                <div
                  className={`grid grid-cols-1 ${
                    etapasListaVisible.length === 1
                      ? 'sm:grid-cols-1 max-w-md mx-auto w-full'
                      : etapasListaVisible.length === 2
                      ? 'sm:grid-cols-2 max-w-3xl mx-auto w-full'
                      : etapasListaVisible.length >= 4
                      ? 'sm:grid-cols-2 lg:grid-cols-4'
                      : 'sm:grid-cols-3'
                  } gap-4`}
                >
                  {etapasListaVisible.map((item, idx) => {
                    const badgeBg = item.palette.cardBadge;
                    const borderHover = item.palette.cardBorderHover;
                    const prevWithData = idx > 0
                      ? [...etapasListaVisible.slice(0, idx)].reverse().find((e) => e.hasData)
                      : undefined;
                    const deltaPromedio =
                      item.hasData && prevWithData
                        ? Number((item.promedio - prevWithData.promedio).toFixed(2))
                        : null;

                    return (
                      <div
                        key={item.key}
                        className={`bg-white rounded-2xl border p-4 shadow-2xs hover:shadow-sm hover:-translate-y-0.5 transition-all duration-200 ${borderHover} ${
                          item.isCurrent
                            ? 'border-[var(--eva-400,#60a5fa)] ring-2 ring-[var(--eva-500,#3b82f6)]/20'
                            : 'border-slate-200/85'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
                          <span className={`px-2.5 py-0.5 rounded-lg text-xs font-bold border ${badgeBg}`}>
                            {item.label}
                          </span>
                          {item.isCurrent && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white bg-[var(--eva-600,#2563eb)] px-2 py-0.5 rounded-full">
                              <MdCheckCircle className="w-3 h-3" /> Actual
                            </span>
                          )}
                        </div>

                        <div className="mt-3 flex items-end justify-between gap-2">
                          <div>
                            <div className="flex items-baseline gap-2">
                              <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight tabular-nums">
                                {item.hasData ? item.promedio : '—'}
                              </span>
                              {item.hasData && (
                                <span className="text-xs font-bold text-slate-400">
                                  / {maxScorePromedio} pts
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 mt-1 font-medium">
                              {item.hasData
                                ? `${item.totalEstudiantes.toLocaleString('es-PE')} estudiantes evaluados`
                                : 'Sin registros aún'}
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1 shrink-0">
                            {deltaPromedio !== null && (
                              <span
                                className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                                  deltaPromedio > 0
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : deltaPromedio < 0
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : 'bg-slate-50 text-slate-600 border-slate-200'
                                }`}
                                title={`Variación respecto a ${prevWithData?.label}`}
                              >
                                {deltaPromedio > 0 ? `▲ +${deltaPromedio}` : deltaPromedio < 0 ? `▼ ${deltaPromedio}` : '= 0'} pts
                              </span>
                            )}
                            {item.hasData && (
                              <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/70">
                                {item.pctSatisfactorio}% Sat.
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Mini barra de distribución de niveles */}
                        {item.hasData && (
                          <div className="mt-3 pt-2.5 border-t border-slate-100">
                            <div
                              className="w-full h-2 rounded-full overflow-hidden bg-slate-100 flex"
                              title={`Satisfactorio: ${item.pctSatisfactorio}% · En Proceso: ${item.pctProceso}% · En Inicio: ${item.pctInicio}% · Previo: ${item.pctPrevio}%`}
                            >
                              {item.pctSatisfactorio > 0 && (
                                <div
                                  className="h-full bg-[#92b850]"
                                  style={{ width: `${item.pctSatisfactorio}%` }}
                                />
                              )}
                              {item.pctProceso > 0 && (
                                <div
                                  className="h-full bg-[#f79440]"
                                  style={{ width: `${item.pctProceso}%` }}
                                />
                              )}
                              {item.pctInicio > 0 && (
                                <div
                                  className="h-full bg-[#a24b47]"
                                  style={{ width: `${item.pctInicio}%` }}
                                />
                              )}
                              {item.pctPrevio > 0 && (
                                <div
                                  className="h-full bg-[#a6a6a6]"
                                  style={{ width: `${item.pctPrevio}%` }}
                                />
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Fila 1: Promedio (Barra a la izquierda, Línea a la derecha) */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {/* Gráfico 1: Barras de Promedio EDI, EP1, EP2 */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col">
                    <div className="px-4 py-3.5 sm:px-5 border-b border-slate-100 bg-gradient-to-r from-[var(--eva-50,#eff6ff)]/50 via-white to-white flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-[var(--eva-50,#eff6ff)] border border-[var(--eva-200,#bfdbfe)] text-[var(--eva-600,#2563eb)] flex items-center justify-center shrink-0">
                          <MdBarChart className="w-4 h-4" />
                        </span>
                        <h4 className="text-sm font-bold text-slate-800 truncate">
                          Promedio {selectedUgelId === 'all' ? 'Global' : 'UGEL'} por Etapa
                        </h4>
                      </div>
                      <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full shrink-0">
                        0 a {maxScorePromedio} pts
                      </span>
                    </div>
                    <div className="p-4 sm:p-5 h-[265px] sm:h-[285px]">
                      <Bar
                        key={`bar-promedio-${selectedEtapas.join('-')}`}
                        data={chartDataBarrasEtapas}
                        options={chartOptionsBarras}
                        plugins={[dataLabelsPromedioPlugin]}
                      />
                    </div>
                  </div>

                  {/* Gráfico 2: Línea de Evolución de Promedio EDI -> EP1 -> EP2 */}
                  <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col">
                    <div className="px-4 py-3.5 sm:px-5 border-b border-slate-100 bg-gradient-to-r from-[var(--eva-50,#eff6ff)]/50 via-white to-white flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg bg-[var(--eva-50,#eff6ff)] border border-[var(--eva-200,#bfdbfe)] text-[var(--eva-600,#2563eb)] flex items-center justify-center shrink-0">
                          <MdShowChart className="w-4 h-4" />
                        </span>
                        <h4 className="text-sm font-bold text-slate-800 truncate">
                          Curva de Evolución del Promedio
                        </h4>
                      </div>
                      <span className="text-xs font-semibold text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-full shrink-0">
                        0 a {maxScorePromedio} pts
                      </span>
                    </div>
                    <div className="p-4 sm:p-5 h-[265px] sm:h-[285px]">
                      <Line
                        key={`line-promedio-${selectedEtapas.join('-')}`}
                        data={chartDataLinealEtapas}
                        options={chartOptionsLineal}
                        plugins={[dataLabelsPromedioPlugin]}
                      />
                    </div>
                  </div>
                </div>

                {/* Fila 2: Tendencia Longitudinal de Niveles de Logro (Niveles en el Eje X) */}
                <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
                  <div className="px-4 py-3.5 sm:px-5 border-b border-slate-100 bg-gradient-to-r from-[var(--eva-50,#eff6ff)]/50 via-white to-white flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-8 h-8 rounded-lg bg-[var(--eva-50,#eff6ff)] border border-[var(--eva-200,#bfdbfe)] text-[var(--eva-600,#2563eb)] flex items-center justify-center shrink-0">
                        <MdTrendingUp className="w-4 h-4" />
                      </span>
                      <div className="min-w-0">
                        <h4 className="text-sm font-bold text-slate-800 truncate">
                          Tendencia de Rendimiento por Niveles ({metricaNiveles === 'pct' ? 'Porcentaje %' : 'N° Alumnos'})
                        </h4>
                        <p className="text-xs text-slate-500">
                          Comparación de distribución en los 4 niveles de logro
                        </p>
                      </div>
                    </div>

                    {/* Controles switcheables: [Líneas/Barras] [Auto Zoom] [Δ Deltas] [Valores] */}
                    <div className="flex items-center gap-2 flex-wrap self-end lg:self-auto">
                      {/* 1. Toggle Líneas / Barras Agrupadas */}
                      <div className="inline-flex items-center p-0.5 bg-slate-100 rounded-xl text-xs border border-slate-200/80">
                        <button
                          type="button"
                          onClick={() => setTipoGraficoNiveles('line')}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                            tipoGraficoNiveles === 'line'
                              ? 'bg-[var(--eva-600,#2563eb)] text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                          title="Ver evolución como gráfico de líneas"
                          aria-pressed={tipoGraficoNiveles === 'line'}
                        >
                          <MdShowChart className="w-3.5 h-3.5" />
                          <span>Líneas</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setTipoGraficoNiveles('bar')}
                          className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer ${
                            tipoGraficoNiveles === 'bar'
                              ? 'bg-[var(--eva-600,#2563eb)] text-white shadow-2xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                          title="Ver comparación directa como barras agrupadas (evita solapamiento)"
                          aria-pressed={tipoGraficoNiveles === 'bar'}
                        >
                          <MdBarChart className="w-3.5 h-3.5" />
                          <span>Barras</span>
                        </button>
                      </div>

                      {/* 2. Toggle Auto Zoom / Escala Dinámica */}
                      <button
                        type="button"
                        onClick={() => setEscalaDinamicaNiveles((prev) => !prev)}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          escalaDinamicaNiveles
                            ? 'bg-[var(--eva-50,#eff6ff)] text-[var(--eva-700,#1d4ed8)] border-[var(--eva-300,#93c5fd)] shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-800'
                        }`}
                        title={
                          escalaDinamicaNiveles
                            ? 'Escala optimizada / zoom activa (clic para volver a 0-100%)'
                            : 'Activar zoom vertical para amplificar diferencias mínimas'
                        }
                        aria-pressed={escalaDinamicaNiveles}
                      >
                        <MdZoomIn className="w-3.5 h-3.5" />
                        <span>{escalaDinamicaNiveles ? 'Zoom Activo' : 'Auto Zoom'}</span>
                      </button>

                      {/* 3. Toggle Deltas / Diferencias en Tooltip */}
                      <button
                        type="button"
                        onClick={() => setMostrarDeltasTooltip((prev) => !prev)}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          mostrarDeltasTooltip
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-300 shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-800'
                        }`}
                        title={
                          mostrarDeltasTooltip
                            ? 'Diferencias (Δ) calculadas en tooltip activas (clic para desactivar)'
                            : 'Activar cálculo de diferencias (Δ) en tooltip'
                        }
                        aria-pressed={mostrarDeltasTooltip}
                      >
                        <MdCompareArrows className="w-3.5 h-3.5" />
                        <span>{mostrarDeltasTooltip ? 'Δ Deltas On' : 'Δ Deltas Off'}</span>
                      </button>

                      {/* 4. Toggle Valores Permanentes en Puntos y Barras */}
                      <button
                        type="button"
                        onClick={() => setMostrarEtiquetasValores((prev) => !prev)}
                        className={`flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          mostrarEtiquetasValores
                            ? 'bg-[var(--eva-50,#eff6ff)] text-[var(--eva-700,#1d4ed8)] border-[var(--eva-300,#93c5fd)] shadow-2xs'
                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-800'
                        }`}
                        title={
                          mostrarEtiquetasValores
                            ? 'Etiquetas de valores visibles en puntos y barras (clic para ocultar)'
                            : 'Mostrar valores directamente en cada punto y barra'
                        }
                        aria-pressed={mostrarEtiquetasValores}
                      >
                        <MdOutlineLabel className="w-3.5 h-3.5" />
                        <span>{mostrarEtiquetasValores ? 'Valores On' : 'Valores Off'}</span>
                      </button>
                    </div>
                  </div>

                  <div className="p-4 sm:p-5">
                    {/* Sub-cabecera con leyenda de etapas y estado de escala */}
                    <div className="flex items-center justify-between flex-wrap gap-2 pb-3 mb-2 text-xs text-slate-500">
                      <div className="flex items-center gap-2 flex-wrap">
                        {etapasListaVisible.map((etapa) => {
                          return (
                            <span
                              key={etapa.key}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-50 border border-slate-200/80 text-xs font-bold text-slate-700"
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: etapa.palette.lineBorder }}
                              />
                              {etapa.label}
                            </span>
                          );
                        })}
                      </div>
                      {escalaDinamicaNiveles && (
                        <span className="text-xs font-semibold text-[var(--eva-700,#1d4ed8)] bg-[var(--eva-50,#eff6ff)] px-2.5 py-1 rounded-full border border-[var(--eva-200,#bfdbfe)]">
                          Escala amplificada hasta {yMaxNiveles}
                          {metricaNiveles === 'pct' ? '%' : ' alumnos'}
                        </span>
                      )}
                    </div>

                    <div className="h-[320px] sm:h-[360px]">
                      {tipoGraficoNiveles === 'bar' ? (
                        <Bar
                          key={`bar-niveles-${escalaDinamicaNiveles ? yMaxNiveles : '100'}-${mostrarEtiquetasValores ? 'labels' : 'nolabels'}-${metricaNiveles}-${selectedEtapas.join('-')}`}
                          data={chartDataNivelesEtapas}
                          options={chartOptionsNiveles}
                          plugins={[dataLabelsNivelesPlugin]}
                        />
                      ) : (
                        <Line
                          key={`line-niveles-${escalaDinamicaNiveles ? yMaxNiveles : '100'}-${mostrarEtiquetasValores ? 'labels' : 'nolabels'}-${metricaNiveles}-${selectedEtapas.join('-')}`}
                          data={chartDataNivelesEtapas}
                          options={chartOptionsNiveles}
                          plugins={[dataLabelsNivelesPlugin]}
                        />
                      )}
                    </div>

                    {/* Tabla compacta de referencia exacta por etapa y nivel */}
                    <div className="mt-4 pt-4 border-t border-slate-100 overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[var(--eva-50,#eff6ff)]/70 border-b border-[var(--eva-200,#bfdbfe)]/70 text-slate-600">
                            <th className="py-2 pl-3 pr-2 font-bold uppercase tracking-wider">Etapa</th>
                            <th className="py-2 px-2 font-bold uppercase tracking-wider text-right">Previo al Inicio</th>
                            <th className="py-2 px-2 font-bold uppercase tracking-wider text-right">En Inicio</th>
                            <th className="py-2 px-2 font-bold uppercase tracking-wider text-right">En Proceso</th>
                            <th className="py-2 pl-2 pr-3 font-bold uppercase tracking-wider text-right">Satisfactorio</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {etapasListaVisible.map((etapa) => {
                            const isPct = metricaNiveles === 'pct';
                            const fmt = (pct: number, cant: number) =>
                              !etapa.hasData
                                ? '—'
                                : isPct
                                ? `${pct}%`
                                : cant.toLocaleString('es-PE');

                            return (
                              <tr
                                key={etapa.key}
                                className={etapa.isCurrent ? 'bg-[var(--eva-50,#eff6ff)]/45 font-semibold' : 'bg-white'}
                              >
                                <td className="py-2 pl-3 pr-2 whitespace-nowrap">
                                  <span className="inline-flex items-center gap-2 font-bold text-slate-800">
                                    <span
                                      className="w-2.5 h-2.5 rounded-full shrink-0"
                                      style={{ backgroundColor: etapa.palette.lineBorder }}
                                    />
                                    <span>{etapa.label}</span>
                                    {etapa.isCurrent && (
                                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[var(--eva-600,#2563eb)] text-white leading-none">
                                        Actual
                                      </span>
                                    )}
                                  </span>
                                </td>
                                <td className="py-2 px-2 text-right tabular-nums text-slate-600">
                                  {fmt(etapa.pctPrevio, etapa.previo)}
                                </td>
                                <td className="py-2 px-2 text-right tabular-nums text-slate-600">
                                  {fmt(etapa.pctInicio, etapa.inicio)}
                                </td>
                                <td className="py-2 px-2 text-right tabular-nums text-slate-700 font-medium">
                                  {fmt(etapa.pctProceso, etapa.proceso)}
                                </td>
                                <td className="py-2 pl-2 pr-3 text-right tabular-nums font-bold text-emerald-700">
                                  {fmt(etapa.pctSatisfactorio, etapa.satisfactorio)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex items-center gap-3 p-5 bg-white rounded-2xl border border-dashed border-slate-200 text-slate-600 text-xs sm:text-sm">
                <span className="w-9 h-9 rounded-xl bg-[var(--eva-50,#eff6ff)] text-[var(--eva-600,#2563eb)] flex items-center justify-center shrink-0">
                  <MdInfoOutline className="w-5 h-5" />
                </span>
                <span className="leading-relaxed">
                  Aún no se cuenta con registros de evaluaciones{' '}
                  <strong>{selectedEtapas.map((k) => k.toUpperCase()).join(', ')}</strong> aplicadas para generar la curva longitudinal de{' '}
                  <strong>{radarTitle}</strong> en <strong>{currentUgelName}</strong>. Los datos se actualizarán automáticamente conforme los directores rindan las pruebas.
                </span>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* Estado si la evaluación no está vinculada a una tríada en la matriz */
        <div className="bg-white rounded-2xl border border-slate-200/85 p-5 shadow-2xs">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
              <MdInfoOutline className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800">
                Evaluación fuera del flujo longitudinal de etapas
              </h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Esta evaluación{' '}
                <strong className="text-slate-700">{(evaluacion?.nombre || '').toUpperCase()}</strong> no se encuentra mapeada en la tríada longitudinal (EDI, EP1, EP2) de la matriz curricular para su grado. Puedes utilizar el comparador libre a continuación para analizar su evolución histórica respecto a otras evaluaciones.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 2. ACORDEÓN COMPLEMENTARIO: COMPARADOR HISTÓRICO LIBRE (solo admin / regional) */}
      {!isEspecialistaUgel && (
        <div className="bg-white rounded-2xl border border-slate-200/85 shadow-2xs overflow-hidden">
          <button
            type="button"
            onClick={() => setMostrarComparadorLibre((prev) => !prev)}
            className="w-full flex items-center justify-between p-4 sm:p-5 text-left hover:bg-[var(--eva-50,#eff6ff)]/40 transition-colors cursor-pointer"
            aria-expanded={mostrarComparadorLibre}
            aria-controls="comparador-historico-adhoc-panel"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-[var(--eva-50,#eff6ff)] text-[var(--eva-600,#2563eb)] border border-[var(--eva-200,#bfdbfe)] flex items-center justify-center shrink-0">
                <MdCompareArrows className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h4 className="text-sm font-bold text-slate-800">
                  Comparador Histórico Ad-Hoc
                </h4>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  Compara libremente los resultados de esta evaluación con cualquier otra prueba registrada en el sistema.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0 ml-3">
              <span className="inline-flex items-center px-3 py-1 rounded-lg text-xs font-bold text-[var(--eva-700,#1d4ed8)] bg-[var(--eva-50,#eff6ff)] border border-[var(--eva-200,#bfdbfe)]">
                {mostrarComparadorLibre ? 'Ocultar comparador' : 'Abrir comparador'}
              </span>
              <MdKeyboardArrowDown
                className={`w-5 h-5 text-slate-400 transition-transform duration-200 ${
                  mostrarComparadorLibre ? 'rotate-180' : ''
                }`}
              />
            </div>
          </button>

          {mostrarComparadorLibre && evaluacion?.id && (
            <div id="comparador-historico-adhoc-panel" className="p-4 sm:p-5 pt-3 border-t border-slate-100">
              <AcordeonGraficosTendencia
                idEvaluacion={evaluacion.id}
                isDirectView={isDirectView}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default AdminTendenciasTab;
