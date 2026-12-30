import { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/router';
import { collection, query, where, limit, getDocs, doc, getDoc, setDoc, documentId, deleteDoc, getCountFromServer, updateDoc, onSnapshot } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { toast } from 'react-toastify';
import { db, functions } from '@/firebase/firebase.config';
import { useGlobalContext, useGlobalContextDispatch } from '@/features/context/GlolbalContext';
import { AppAction } from '@/features/actions/appAction';
import { useAgregarEvaluaciones } from '@/features/hooks/useAgregarEvaluaciones';
import { useCrearEstudiantesDeDocente } from '@/features/hooks/useCrearEstudiantesDeDocente';
import { useExportExcel } from '@/features/hooks/useExportExcel';
import { useCrearPuntajeProgresiva } from '@/features/hooks/useCrearPuntajeProgresiva';
import { useReporteEspecialistas } from '@/features/hooks/useReporteEspecialistas';
import { distritosPuno } from '@/fuctions/provinciasPuno';
import { gradosDeColegio, regiones } from '@/fuctions/regiones';
import { currentMonth } from '@/fuctions/dates';
import { PreguntasRespuestas } from '@/features/types/types';
import { exportDirectorDocenteDataToExcel } from '@/features/utils/excelExport';
import { fetchConsolidadoJson } from '@/features/utils/fetchConsolidadoJson';
import { isAdminAuditSession } from '@/features/utils/adminAuditSession';

export const useReporteAdmin = () => {
  const route = useRouter();
  const dispatch = useGlobalContextDispatch();
  const {
    currentUserData,
    preguntasRespuestas,
    allEvaluacionesDirectorDocente,
    evaluacion,
    dataGraficoTendenciaNiveles,
    dataGraficoUgelStacked,
    loaderDataGraficoUgelStacked,
    dataGraficoPieChart,
  } = useGlobalContext();

  // --- SUB-HOOKS INICIALIZACIÓN ---
  const { getPreguntasRespuestas, getEvaluacion } = useAgregarEvaluaciones();
  const {
    loading: loadingCrearEstudiantes,
    ejecutarCrearEstudiantes,
    limpiarEstado: limpiarEstadoCrearEstudiantes,
    obtenerMensajeResumen,
  } = useCrearEstudiantesDeDocente();
  
  const { exportEstudiantesToExcel, exportEstudiantesParaExcelFronted, loading: loadingExportEstudiantes } = useExportExcel();
  
  const {
    loading: loadingCrearPuntajeProgresiva,
    ejecutarCrearPuntajeProgresiva,
    limpiarEstado: limpiarEstadoCrearPuntajeProgresiva,
    obtenerMensajeResumen: obtenerMensajeResumenPuntajeProgresiva,
  } = useCrearPuntajeProgresiva();

  const {
    reporteParaTablaDeEspecialista,
    getEstadisticaGlobal,
    getDataGraficoPieChart,
    getReporteEspecialistaPorUgel,
    getDataGraficoUgelStacked,
    getAllReporteDeDirectoreToAdmin,
  } = useReporteEspecialistas();

  // --- ESTADOS LOCALES ---
  const [filtros, setFiltros] = useState({
    region: '',
    distrito: '',
    genero: '',
    area: '',
  });

  const [distritosDisponibles, setDistritosDisponibles] = useState<string[]>([]);
  const [rangoMes, setRangoMes] = useState<number[]>([]);
  const [dataDirectoresBar, setDataDirectoresBar] = useState<any[]>([]);
  const [loadingDirectoresBar, setLoadingDirectoresBar] = useState(false);
  const [chartColumns, setChartColumns] = useState(2);
  const [questionColumns, setQuestionColumns] = useState(2);
  const [dataReportePreguntas, setDataReportePreguntas] = useState<any[]>([]);
  const [loadingReportePreguntas, setLoadingReportePreguntas] = useState(false);
  const [dataMatrizUgel, setDataMatrizUgel] = useState<any[]>([]);
  const [loadingMatrizUgel, setLoadingMatrizUgel] = useState(false);

  // Drill-down para docentes
  const [fullDocentesData, setFullDocentesData] = useState<any[] | null>(null);
  const [selectedRange, setSelectedRange] = useState<string | null>(null);
  const [selectedDirectorStatus, setSelectedDirectorStatus] = useState<'participo' | 'no_participo' | 'all' | null>(null);
  const [searchTermDirector, setSearchTermDirector] = useState('');
  const [selectedRegionDirector, setSelectedRegionDirector] = useState<string>('all');
  const [selectedNivelDirector, setSelectedNivelDirector] = useState<string>('all');
  const [pageSizeDirector, setPageSizeDirector] = useState<number | 'all'>(25);
  const [consolidationStatus, setConsolidationStatus] = useState<any>(null);
  const [loadingConsolidado, setLoadingConsolidado] = useState(false);
  const [loadingProfesoresBuckets, setLoadingProfesoresBuckets] = useState(false);
  const [loadingExport, setLoadingExport] = useState(false);
  const [loadingDetalleDirectores, setLoadingDetalleDirectores] = useState(false);
  const [detalleDirectoresCargado, setDetalleDirectoresCargado] = useState(false);

  const [monthSelected, setMonthSelected] = useState(currentMonth);
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: currentYear - 2025 + 1 }, (_, i) => 2025 + i);
  const [yearSelected, setYearSelected] = useState(currentYear);
  const [syncedId, setSyncedId] = useState<string | null>(null);

  const drillDownRef = useRef<HTMLDivElement>(null);
  const directorsDetailRef = useRef<HTMLDivElement>(null);

  // --- ROLES Y PERMISOS: ADMINISTRADOR VS ESPECIALISTA UGEL ---
  const [isAuditing, setIsAuditing] = useState(false);

  useEffect(() => {
    setIsAuditing(isAdminAuditSession());
  }, [currentUserData]);

  const userRol = Number(currentUserData?.rol ?? (currentUserData as any)?.perfil?.rol);
  const isAdmin = Boolean(isAuditing || userRol === 4);
  const isPureAdmin = Boolean(userRol === 4 && !isAuditing);
  const isEspecialistaRegional = userRol === 5;
  const canChangeRegion = Boolean(isAdmin || isEspecialistaRegional);

  const userRegion = currentUserData?.region ?? (currentUserData as any)?.perfil?.region;
  const isEspecialistaUgel = !canChangeRegion && userRol === 1 && Boolean(userRegion);

  // --- SINCRONIZACIÓN DE REGION DE ESPECIALISTA UGEL ---
  useEffect(() => {
    if (isEspecialistaUgel && userRegion) {
      const regionStr = String(userRegion);
      setFiltros(prev => {
        if (prev.region !== regionStr) {
          return {
            ...prev,
            region: regionStr
          };
        }
        return prev;
      });
      setSelectedRegionDirector(prev => (prev !== regionStr ? regionStr : prev));
    }
  }, [currentUserData, isEspecialistaUgel, userRegion]);

  // --- SINCRONIZACIÓN DE DISTRITOS SEGÚN LA REGION ---
  useEffect(() => {
    if (filtros.region) {
      const provinciaEncontrada = distritosPuno.find((p) => p.id === Number(filtros.region));
      setDistritosDisponibles(provinciaEncontrada ? provinciaEncontrada.distritos : []);
    } else {
      setDistritosDisponibles([]);
    }
  }, [filtros.region]);

  const handleChangeFiltros = (e: React.ChangeEvent<HTMLSelectElement>) => {
    if (e.target.name === 'region' && !canChangeRegion) {
      return; // Bloquear cambio de región para especialista UGEL
    }
    setFiltros(prev => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };
  // --- LIMPIAR ESTADOS AL CAMBIAR DE EVALUACIÓN ---
  useEffect(() => {
    const currentId = route.query.idEvaluacion as string;
    if (currentId) {
      // 1. Resetear estados locales del hook
      setDataDirectoresBar([]);
      setDetalleDirectoresCargado(false);
      setDataReportePreguntas([]);
      setDataMatrizUgel([]);
      setFullDocentesData(null);
      setSelectedRange(null);
      setSelectedDirectorStatus(null);
      setSearchTermDirector('');
      setSelectedRegionDirector(isEspecialistaUgel && userRegion ? String(userRegion) : 'all');
      setConsolidationStatus(null);
      setSyncedId(null);
      
      // 2. Resetear estados en el Contexto Global (Gráficos y Estadísticas)
      dispatch({ type: AppAction.EVALUACION, payload: {} as any });
      dispatch({ type: AppAction.PREGUNTAS_RESPUESTAS, payload: [] });
      dispatch({ type: AppAction.DATA_GRAFICO_PIE_CHART, payload: [] });
      dispatch({ type: AppAction.DATA_GRAFICO_TENDENCIA_NIVELES, payload: [] });
      dispatch({ type: AppAction.DATA_GRAFICO_TENDENCIA, payload: [] });
      dispatch({ type: AppAction.DATA_GRAFICO_UGEL_STACKED, payload: [] });
      dispatch({ type: AppAction.ALL_EVALUACIONES_DIRECTOR_DOCENTE, payload: [] });
      dispatch({ type: AppAction.ALL_EVALUACIONES_ESTUDIANTES, payload: [] });
      dispatch({ type: AppAction.DATA_ESTADISTICAS, payload: [] });
      dispatch({ type: AppAction.REPORTE_DIRECTOR, payload: [] });
    }
  }, [route.query.idEvaluacion]);

  // --- SINCRONIZACIÓN INICIAL CON EL MES Y AÑO DEL EXAMEN ---
  useEffect(() => {
    const currentId = route.query.idEvaluacion as string;
    if (evaluacion && evaluacion.id === currentId && syncedId !== currentId) {
      let synced = false;
      if (evaluacion.mesDelExamen) {
        const mesId = Number(evaluacion.mesDelExamen);
        if (!isNaN(mesId)) {
          setMonthSelected(mesId);
          synced = true;
        }
      }
      if (evaluacion.añoDelExamen) {
        const anioId = Number(evaluacion.añoDelExamen);
        if (!isNaN(anioId)) {
          setYearSelected(anioId);
          synced = true;
        }
      }
      if (synced) {
        setSyncedId(currentId);
      }
    }
  }, [evaluacion, route.query.idEvaluacion, syncedId]);

  // --- OBTENER PREGUNTAS Y DETALLES INICIALES ---
  useEffect(() => {
    if (route.query.idEvaluacion) {
      getPreguntasRespuestas(`${route.query.idEvaluacion}`);
      getEvaluacion(`${route.query.idEvaluacion}`);
    }
  }, [currentUserData?.dni, route.query.idEvaluacion]);

  // --- LISTENER DEL ESTADO DE CONSOLIDACIÓN ---
  useEffect(() => {
    const idEval = route.query.idEvaluacion;
    if (!idEval || monthSelected === undefined || !yearSelected) return;

    const statusRef = doc(db, `evaluaciones/${idEval}/estado_consolidacion`, `${yearSelected}_${monthSelected}`);
    let prevStatus: string | null = null;
    let reloadTimer: ReturnType<typeof setTimeout> | null = null;

    const unsubscribe = onSnapshot(statusRef, (snapshot) => {
      if (snapshot.exists()) {
        const data = snapshot.data();
        const nextStatus = typeof data.status === 'string' ? data.status : null;
        setConsolidationStatus(data);

        // Solo recargar cuando un proceso activo transiciona a 'completed'
        if (prevStatus === 'processing' && nextStatus === 'completed') {
          if (reloadTimer) clearTimeout(reloadTimer);
          reloadTimer = setTimeout(() => {
            loadConsolidado();
            fetchBarGraphicsData();
            fetchReportePreguntas();
            getReporteEspecialistaPorUgel(String(idEval), monthSelected, yearSelected);
          }, 1000);
        }
        prevStatus = nextStatus;
      } else {
        prevStatus = null;
        setConsolidationStatus(null);
      }
    });

    return () => {
      if (reloadTimer) clearTimeout(reloadTimer);
      unsubscribe();
    };
  }, [route.query.idEvaluacion, monthSelected, yearSelected]);

  // --- CARGA DE REPORTES POR UGEL ---
  useEffect(() => {
    if (route.query.idEvaluacion) {
      getReporteEspecialistaPorUgel(`${route.query.idEvaluacion}`, monthSelected, yearSelected);
    }
  }, [`${route.query.idEvaluacion}`, monthSelected, currentUserData?.region, yearSelected]);

  // --- MANEJADORES DE ACCIÓN ---
  const handleChangeYear = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setYearSelected(Number(e.target.value));
  };

  const handleRangoChange = (mesInicio: number, mesFin: number, año: number, mesesIds: number[]) => {
    setRangoMes(mesesIds);
  };

  const handleFiltrar = () => {
    reporteParaTablaDeEspecialista(
      allEvaluacionesDirectorDocente,
      {
        region: filtros.region,
        area: filtros.area,
        genero: filtros.genero,
        distrito: filtros.distrito,
      },
      monthSelected,
      `${route.query.idEvaluacion}`,
      yearSelected
    );
  };

  useEffect(() => {
    if (route.query.idEvaluacion && allEvaluacionesDirectorDocente.length > 0) {
      handleFiltrar();
    }
  }, [filtros, monthSelected, yearSelected, allEvaluacionesDirectorDocente.length]);

  useEffect(() => {
    if (route.query.idEvaluacion && evaluacion?.nivelYPuntaje) {
      const currentEvalId = String(route.query.idEvaluacion);
      const expectedMonth = evaluacion?.mesDelExamen ? Number(evaluacion.mesDelExamen) : null;
      const expectedYear = evaluacion?.añoDelExamen ? Number(evaluacion.añoDelExamen) : null;
      const isAwaitingInitialPeriodSync =
        evaluacion?.id === currentEvalId &&
        syncedId !== currentEvalId &&
        ((expectedMonth !== null && !isNaN(expectedMonth) && monthSelected !== expectedMonth) ||
          (expectedYear !== null && !isNaN(expectedYear) && yearSelected !== expectedYear));

      if (isAwaitingInitialPeriodSync) {
        return;
      }

      getDataGraficoPieChart(
        `${route.query.idEvaluacion}`,
        monthSelected,
        evaluacion,
        undefined,
        filtros.region || undefined,
        yearSelected
      );
      getDataGraficoUgelStacked(
        `${route.query.idEvaluacion}`,
        monthSelected,
        evaluacion,
        yearSelected
      );
      getEstadisticaGlobal(`${route.query.idEvaluacion}`, monthSelected, yearSelected);
    }
  }, [route.query.id, route.query.idEvaluacion, currentUserData?.dni, monthSelected, filtros.region, yearSelected, evaluacion, syncedId]);

  // --- CARGA DE REPORTES PRINCIPALES ---
  const fetchBarGraphicsData = async () => {
    const idEval = route.query.idEvaluacion;
    if (!idEval || monthSelected === undefined || !yearSelected || !evaluacion) return;
    setLoadingDirectoresBar(true);
    try {
      const isRealtime = (evaluacion as any)?.realtimeEnabled === true;
      if (isRealtime) {
        // Optimización: getCountFromServer para evitar lecturas masivas de documentos iniciales
        const targetNivel = Number(evaluacion.nivel);
        const qTarget = query(
          collection(db, 'usuarios'),
          where('rol', '==', 2),
          where('nivelDeInstitucion', 'array-contains', targetNivel)
        );
        const targetCountSnap = await getCountFromServer(qTarget);
        const totalTarget = targetCountSnap.data().count;

        const qParticipantes = collection(db, `evaluaciones/${idEval}/consolidados_realtime_directores`);
        const partCountSnap = await getCountFromServer(qParticipantes);
        const totalParticiparon = Math.max(0, partCountSnap.data().count);

        const totalNoParticiparon = Math.max(0, totalTarget - totalParticiparon);

        // Generar lista simulación para el gráfico de torta de participación
        const dummyData = [
          ...Array(totalParticiparon).fill({ participo: true, totalEstudiantes: 1 }),
          ...Array(totalNoParticiparon).fill({ participo: false, totalEstudiantes: 0 })
        ];

        setDataDirectoresBar(dummyData);
        setDetalleDirectoresCargado(false);
        return;
      }

      // Código original no-realtime
      const consolidadoRef = doc(db, `evaluaciones/${idEval}/consolidados`, `directores_${yearSelected}_${monthSelected}`);
      const consolidadoSnap = await getDoc(consolidadoRef);

      if (consolidadoSnap.exists()) {
        const { url } = consolidadoSnap.data();
        if (url) {
          const res = await fetchConsolidadoJson(
            String(idEval),
            `directores_${yearSelected}_${monthSelected}`,
            url
          );
          if (res?.success && Array.isArray(res.data)) {
            setDataDirectoresBar(res.data);
            return;
          }
        }
      }

      // Fallback: Consulta directa en Firestore si no existe el consolidado JSON
      let targetNivel: number | null = null;
      const rawNivel = (evaluacion as any)?.nivel;
      const rawGrado = (evaluacion as any)?.grado;

      if (typeof rawNivel === 'number' || (typeof rawNivel === 'string' && String(rawNivel).trim() !== '')) {
        targetNivel = Number(rawNivel);
      } else if (typeof rawGrado === 'number' || (typeof rawGrado === 'string' && String(rawGrado).trim() !== '')) {
        const gradoObj = gradosDeColegio.find((g) => g.id === Number(rawGrado));
        if (gradoObj && gradoObj.nivel !== undefined) {
          targetNivel = gradoObj.nivel;
        }
      }

      const qConstraints: any[] = [
        collection(db, 'usuarios'),
        where('rol', '==', 2)
      ];

      if (targetNivel !== null && !isNaN(targetNivel)) {
        qConstraints.push(where('nivelDeInstitucion', 'array-contains', targetNivel));
      }

      const q = query(...(qConstraints as [any, ...any[]]));
      const directores = await getDocs(q);

      const pathRef = collection(db, `/evaluaciones/${idEval}/${yearSelected}-${monthSelected}`);
      const querySnapshot = await getDocs(pathRef);
      const docentesDelDirector: any[] = [];
      querySnapshot.forEach((doc) => {
        docentesDelDirector.push(doc.data() as any);
      });

      const directorDetails = new Map<string, any>();
      directores.docs.forEach((d) => {
        directorDetails.set(d.id, d.data());
      });

      const missingProfileDirectors = docentesDelDirector.filter((d: any) => !d.nombres || !d.apellidos || !d.institucion);
      const missingDirectorIds = missingProfileDirectors
        .map(d => d.dniDirector || d.dni)
        .filter((dni): dni is string => Boolean(dni) && !directorDetails.has(dni));

      if (missingDirectorIds.length > 0) {
        const batches = [];
        for (let i = 0; i < missingDirectorIds.length; i += 30) {
          batches.push(missingDirectorIds.slice(i, i + 30));
        }

        const promesasDirectores = batches.map(async (chunk) => {
          const qBatches = query(collection(db, 'usuarios'), where(documentId(), 'in', chunk));
          const snapDocentes = await getDocs(qBatches);
          snapDocentes.forEach(d => {
            directorDetails.set(d.id, d.data());
          });
        });

        await Promise.all(promesasDirectores);
      }

      const nivelesConfig = evaluacion?.nivelYPuntaje || [];

      const formattedDirectors = directores.docs.map((doc: any) => {
        const uData: any = doc.data() || {};
        const dni = doc.id;
        const directorEvaluado = docentesDelDirector.find(d => d.dniDirector === dni || d.dni === dni);
        const detail = directorDetails.get(dni) || {};

        const mappedNiveles = nivelesConfig.map((n: any) => {
          const nivelNombre = n.nivel || 'Sin Nombre';
          let cantidad = 0;
          if (directorEvaluado?.niveles && typeof directorEvaluado.niveles === 'object' && directorEvaluado.niveles[nivelNombre] !== undefined) {
            cantidad = directorEvaluado.niveles[nivelNombre];
          }
          return {
            id: n.id,
            nivel: nivelNombre,
            cantidadDeEstudiantes: cantidad
          };
        });

        const totalEstudiantes = directorEvaluado?.totalEstudiantes || 0;
        const sumaPuntajes = directorEvaluado?.sumaPuntajes || 0;
        const promedioGlobal = totalEstudiantes > 0 ? Math.round((sumaPuntajes / totalEstudiantes) * 100) / 100 : 0;

        const getSafeNum = (val1: any, val2?: any) => {
          if (val1 !== undefined && val1 !== null && val1 !== '') {
            const num = Number(val1);
            if (!isNaN(num) && num > 0) return num;
          }
          if (val2 !== undefined && val2 !== null && val2 !== '') {
            const num = Number(val2);
            if (!isNaN(num) && num > 0) return num;
          }
          return undefined;
        };

        const getSafeStr = (val1: any, val2?: any) => {
          if (val1 !== undefined && val1 !== null && String(val1).trim() !== '') {
            return String(val1).trim();
          }
          if (val2 !== undefined && val2 !== null && String(val2).trim() !== '') {
            return String(val2).trim();
          }
          return '';
        };

        return {
          dniDirector: dni,
          nombres: getSafeStr(uData.nombres, detail.nombres) || 'Director',
          apellidos: getSafeStr(uData.apellidos, detail.apellidos) || 'N/A',
          institucion: getSafeStr(uData.institucion, detail.institucion) || 'N/A',
          region: getSafeNum(uData.region, detail.region),
          distrito: getSafeStr(uData.distrito, detail.distrito),
          genero: getSafeStr(uData.genero, detail.genero),
          area: getSafeNum(uData.area, detail.area),
          caracteristicaCurricular: getSafeStr(uData.caracteristicaCurricular, detail.caracteristicaCurricular),
          tipoGestion: getSafeStr(uData.tipoGestion, detail.tipoGestion),
          nivelDeInstitucion: uData.nivelDeInstitucion || detail.nivelDeInstitucion || [],
          totalEstudiantes,
          promedioGlobal,
          niveles: mappedNiveles
        };
      });

      formattedDirectors.sort((a, b) => b.promedioGlobal - a.promedioGlobal);
      setDataDirectoresBar(formattedDirectors);
    } catch (error) {
      console.error('Error al traer los datos de los directores para los graficos de barras', error);
    } finally {
      setLoadingDirectoresBar(false);
    }
  };

  const fetchRealtimeDirectoresDetalle = async () => {
    const idEval = route.query.idEvaluacion;
    if (!idEval || !evaluacion || loadingDetalleDirectores || detalleDirectoresCargado) return;
    setLoadingDetalleDirectores(true);
    try {
      let targetNivel: number | null = null;
      const rawNivel = (evaluacion as any)?.nivel;
      const rawGrado = (evaluacion as any)?.grado;

      if (typeof rawNivel === 'number' || (typeof rawNivel === 'string' && String(rawNivel).trim() !== '')) {
        targetNivel = Number(rawNivel);
      } else if (typeof rawGrado === 'number' || (typeof rawGrado === 'string' && String(rawGrado).trim() !== '')) {
        const gradoObj = gradosDeColegio.find((g) => g.id === Number(rawGrado));
        if (gradoObj && gradoObj.nivel !== undefined) {
          targetNivel = gradoObj.nivel;
        }
      }

      // 1. Obtener todos los directores requeridos (universo)
      const qTargetConstraints: any[] = [
        collection(db, 'usuarios'),
        where('rol', '==', 2)
      ];

      if (targetNivel !== null && !isNaN(targetNivel)) {
        qTargetConstraints.push(where('nivelDeInstitucion', 'array-contains', targetNivel));
      }

      const qTarget = query(...(qTargetConstraints as [any, ...any[]]));
      const targetSnap = await getDocs(qTarget);
      
      // 2. Obtener directores participantes de consolidados_realtime_directores
      const qParticipantes = collection(db, `evaluaciones/${idEval}/consolidados_realtime_directores`);
      const partSnap = await getDocs(qParticipantes);
      const participantesMap = new Map<string, any>();
      partSnap.forEach(docSnap => {
        participantesMap.set(docSnap.id, docSnap.data());
      });

      const nivelesConfig = evaluacion?.nivelYPuntaje || [];

      const getSafeNum = (val1: any, val2?: any) => {
        if (val1 !== undefined && val1 !== null && val1 !== '') {
          const num = Number(val1);
          if (!isNaN(num) && num > 0) return num;
        }
        if (val2 !== undefined && val2 !== null && val2 !== '') {
          const num = Number(val2);
          if (!isNaN(num) && num > 0) return num;
        }
        return undefined;
      };

      const getSafeStr = (val1: any, val2?: any) => {
        if (val1 !== undefined && val1 !== null && String(val1).trim() !== '') {
          return String(val1).trim();
        }
        if (val2 !== undefined && val2 !== null && String(val2).trim() !== '') {
          return String(val2).trim();
        }
        return '';
      };

      // 3. Cruzar datos en memoria
      const fullDirectoresList = targetSnap.docs.map(docSnap => {
        const uData = docSnap.data() as any;
        const Dni = docSnap.id;
        const rtData = participantesMap.get(Dni);

        if (rtData) {
          const mappedNiveles = nivelesConfig.map((n: any) => {
            const nivelNombre = n.nivel || 'Sin Nombre';
            let cantidad = 0;
            if (rtData.niveles && typeof rtData.niveles === 'object' && rtData.niveles[nivelNombre] !== undefined) {
              cantidad = rtData.niveles[nivelNombre];
            } else if (rtData[`niveles.${nivelNombre}`] !== undefined) {
              cantidad = rtData[`niveles.${nivelNombre}`];
            }
            return {
              id: n.id,
              nivel: nivelNombre,
              cantidadDeEstudiantes: cantidad
            };
          });

          const totalEstudiantes = rtData.totalEstudiantes || 0;
          const sumaPuntajes = rtData.sumaPuntajes || 0;
          const promedioGlobal = totalEstudiantes > 0 ? Math.round((sumaPuntajes / totalEstudiantes) * 100) / 100 : 0;

          return {
            dniDirector: Dni,
            nombres: getSafeStr(uData.nombres, rtData.nombres) || 'Director',
            apellidos: getSafeStr(uData.apellidos, rtData.apellidos) || 'N/A',
            institucion: getSafeStr(uData.institucion, rtData.institucion) || 'N/A',
            region: getSafeNum(uData.region, rtData.region),
            distrito: getSafeStr(uData.distrito, rtData.distrito),
            genero: getSafeStr(uData.genero, rtData.genero),
            area: getSafeNum(uData.area, rtData.area),
            caracteristicaCurricular: getSafeStr(uData.caracteristicaCurricular, rtData.caracteristicaCurricular),
            tipoGestion: getSafeStr(uData.tipoGestion, rtData.tipoGestion),
            nivelDeInstitucion: uData.nivelDeInstitucion || rtData.nivelDeInstitucion || [],
            totalEstudiantes,
            sumaPuntajes,
            promedioGlobal,
            niveles: mappedNiveles,
            participo: true
          };
        } else {
          return {
            dniDirector: Dni,
            nombres: getSafeStr(uData.nombres) || 'Director',
            apellidos: getSafeStr(uData.apellidos) || 'N/A',
            institucion: getSafeStr(uData.institucion) || 'N/A',
            region: getSafeNum(uData.region),
            distrito: getSafeStr(uData.distrito),
            genero: getSafeStr(uData.genero),
            area: getSafeNum(uData.area),
            caracteristicaCurricular: getSafeStr(uData.caracteristicaCurricular),
            tipoGestion: getSafeStr(uData.tipoGestion),
            nivelDeInstitucion: uData.nivelDeInstitucion || [],
            totalEstudiantes: 0,
            sumaPuntajes: 0,
            promedioGlobal: 0,
            niveles: [],
            participo: false
          };
        }
      });

      // Ordenar por promedio global de forma descendente
      fullDirectoresList.sort((a, b) => b.promedioGlobal - a.promedioGlobal);

      setDataDirectoresBar(fullDirectoresList);
      setDetalleDirectoresCargado(true);
    } catch (error) {
      console.error('Error al cargar detalle de directores:', error);
      toast.error('❌ Error al cargar detalle de directores');
    } finally {
      setLoadingDetalleDirectores(false);
    }
  };

  const loadConsolidado = async () => {
    const idEval = route.query.idEvaluacion;
    if (!idEval || monthSelected === undefined || !yearSelected) return;

    setLoadingProfesoresBuckets(true);
    try {
      const isRealtime = (evaluacion as any)?.realtimeEnabled === true;
      if (isRealtime) {
        const collRef = collection(db, `evaluaciones/${idEval}/consolidados_realtime_profesores`);
        const snap = await getDocs(collRef);
        
        if (snap.empty) {
          setFullDocentesData([]);
          return;
        }

        const activeTeachers = snap.docs.map(doc => ({
          dniDocente: doc.id,
          ...doc.data()
        }));

        const missingProfileTeachers = activeTeachers.filter(
          (t: any) =>
            !t.nombres ||
            !t.apellidos ||
            !t.institucion ||
            !t.dniDirector ||
            (!Array.isArray(t.secciones) && t.seccion === undefined)
        );
        const missingTeacherIds = missingProfileTeachers.map(t => t.dniDocente);

        const teacherDetails = new Map<string, any>();
        
        if (missingTeacherIds.length > 0) {
          const batches = [];
          for (let i = 0; i < missingTeacherIds.length; i += 30) {
            batches.push(missingTeacherIds.slice(i, i + 30));
          }

          const promesasDocentes = batches.map(async (chunk) => {
            const q = query(collection(db, 'usuarios'), where(documentId(), 'in', chunk));
            const snapDocentes = await getDocs(q);
            snapDocentes.forEach(d => {
              teacherDetails.set(d.id, d.data());
            });
          });

          await Promise.all(promesasDocentes);
        }

        const nivelesConfig = evaluacion?.nivelYPuntaje || [];
        const evalGradoNum =
          evaluacion?.grado !== undefined && evaluacion?.grado !== null
            ? Number(evaluacion.grado)
            : null;

        const extractTeacherSecciones = (teacher: any, detail: any): Array<number | string> => {
          const collected: Array<number | string> = [];
          const pushVal = (val: any) => {
            if (val === undefined || val === null || val === '') return;
            if (Array.isArray(val)) {
              val.forEach(pushVal);
            } else {
              collected.push(val);
            }
          };

          if (Array.isArray(teacher.secciones) && teacher.secciones.length > 0) {
            pushVal(teacher.secciones);
          } else if (teacher.seccion !== undefined && teacher.seccion !== null && teacher.seccion !== '') {
            pushVal(teacher.seccion);
          } else if (Array.isArray(detail.asignaciones) && detail.asignaciones.length > 0) {
            const matching =
              evalGradoNum !== null && !Number.isNaN(evalGradoNum)
                ? detail.asignaciones.filter((a: any) => Number(a?.gradoId) === evalGradoNum)
                : detail.asignaciones;
            if (matching.length > 0) {
              matching.forEach((a: any) => pushVal(a?.secciones));
            } else {
              pushVal(detail.secciones);
            }
          } else {
            pushVal(detail.secciones);
            pushVal(detail.seccion);
          }

          const seen = new Set<string>();
          return collected.filter((s) => {
            const key = String(s).trim().toLowerCase();
            if (!key || seen.has(key)) return false;
            seen.add(key);
            return true;
          });
        };

        const formattedTeachers = activeTeachers.map((teacher: any) => {
          const detail = teacherDetails.get(teacher.dniDocente) || {};
          const secciones = extractTeacherSecciones(teacher, detail);
          
          const mappedNiveles = nivelesConfig.map((n: any) => {
            const nivelNombre = n.nivel || 'Sin Nombre';
            let cantidad = 0;
            if (teacher.niveles && typeof teacher.niveles === 'object' && teacher.niveles[nivelNombre] !== undefined) {
              cantidad = teacher.niveles[nivelNombre];
            } else if (teacher[`niveles.${nivelNombre}`] !== undefined) {
              cantidad = teacher[`niveles.${nivelNombre}`];
            }
            return {
              id: n.id,
              nivel: nivelNombre,
              cantidadDeEstudiantes: cantidad
            };
          });

          const totalEstudiantes = teacher.totalEstudiantes || 0;
          const sumaPuntajes = teacher.sumaPuntajes || 0;
          const promedioGlobal = totalEstudiantes > 0 ? Math.round((sumaPuntajes / totalEstudiantes) * 100) / 100 : 0;

          const satNivel = mappedNiveles.find((n: any) => n.nivel?.toLowerCase().includes('satisfactorio'));
          const satCount = satNivel ? satNivel.cantidadDeEstudiantes : 0;
          const porcentajeSatisfactorio = totalEstudiantes > 0 ? Math.round((satCount / totalEstudiantes) * 100) : 0;

          return {
            dniDocente: teacher.dniDocente,
            dniDirector: teacher.dniDirector || detail.dniDirector || '',
            nombres: teacher.nombres || detail.nombres || 'Docente',
            apellidos: teacher.apellidos || detail.apellidos || 'N/A',
            institucion: teacher.institucion || detail.institucion || 'N/A',
            region: teacher.region || detail.region || 'N/A',
            secciones,
            totalEstudiantes,
            promedioGlobal,
            porcentajeSatisfactorio,
            niveles: mappedNiveles,
            participo: true
          };
        });

        formattedTeachers.sort((a, b) => b.promedioGlobal - a.promedioGlobal);
        setFullDocentesData(formattedTeachers);
        return;
      }

      const consolidadoRef = doc(db, `evaluaciones/${idEval}/consolidados`, `profesores_${yearSelected}_${monthSelected}`);
      const consolidadoSnap = await getDoc(consolidadoRef);

      if (consolidadoSnap.exists()) {
        const { url } = consolidadoSnap.data();
        if (url) {
          const res = await fetchConsolidadoJson(
            String(idEval),
            `profesores_${yearSelected}_${monthSelected}`,
            url
          );
          if (res?.success && Array.isArray(res.data)) {
            const rawTeachers = res.data as any[];
            const missingIds = rawTeachers
              .filter(
                (t: any) =>
                  (t?.dniDocente || t?.dni) &&
                  (!t.dniDirector || (!Array.isArray(t.secciones) && t.seccion === undefined))
              )
              .map((t: any) => String(t.dniDocente || t.dni).trim());

            if (missingIds.length > 0) {
              const teacherDetails = new Map<string, any>();
              const batches: string[][] = [];
              for (let i = 0; i < missingIds.length; i += 30) {
                batches.push(missingIds.slice(i, i + 30));
              }
              await Promise.all(
                batches.map(async (chunk) => {
                  const q = query(collection(db, 'usuarios'), where(documentId(), 'in', chunk));
                  const snapDocentes = await getDocs(q);
                  snapDocentes.forEach((d) => teacherDetails.set(d.id, d.data()));
                })
              );

              const evalGradoNum =
                evaluacion?.grado !== undefined && evaluacion?.grado !== null
                  ? Number(evaluacion.grado)
                  : null;

              const enriched = rawTeachers.map((t: any) => {
                const dni = String(t.dniDocente || t.dni || '').trim();
                const detail = teacherDetails.get(dni) || {};
                const collected: Array<number | string> = [];
                const pushVal = (val: any) => {
                  if (val === undefined || val === null || val === '') return;
                  if (Array.isArray(val)) val.forEach(pushVal);
                  else collected.push(val);
                };

                if (Array.isArray(t.secciones) && t.secciones.length > 0) {
                  pushVal(t.secciones);
                } else if (t.seccion !== undefined && t.seccion !== null && t.seccion !== '') {
                  pushVal(t.seccion);
                } else if (Array.isArray(detail.asignaciones) && detail.asignaciones.length > 0) {
                  const matching =
                    evalGradoNum !== null && !Number.isNaN(evalGradoNum)
                      ? detail.asignaciones.filter((a: any) => Number(a?.gradoId) === evalGradoNum)
                      : detail.asignaciones;
                  if (matching.length > 0) {
                    matching.forEach((a: any) => pushVal(a?.secciones));
                  } else {
                    pushVal(detail.secciones);
                  }
                } else {
                  pushVal(detail.secciones);
                  pushVal(detail.seccion);
                }

                const seen = new Set<string>();
                const secciones = collected.filter((s) => {
                  const k = String(s).trim().toLowerCase();
                  if (!k || seen.has(k)) return false;
                  seen.add(k);
                  return true;
                });

                return {
                  ...t,
                  dniDirector: t.dniDirector || detail.dniDirector || '',
                  secciones,
                };
              });

              setFullDocentesData(enriched);
              return;
            }

            setFullDocentesData(rawTeachers);
            return;
          }
        }
      }
      setFullDocentesData(null);
    } catch (error) {
      console.error('❌ Error al cargar docentes:', error);
    } finally {
      setLoadingProfesoresBuckets(false);
    }
  };

  const fetchReportePreguntas = async (filtrosOverride?: typeof filtros) => {
    const idEval = route.query.idEvaluacion;
    if (!idEval || monthSelected === undefined || !yearSelected) return;
    setLoadingReportePreguntas(true);

    const isRealtime = (evaluacion as any)?.realtimeEnabled === true;
    const currentFiltros = filtrosOverride || filtros;

    try {
      if (isRealtime && preguntasRespuestas && preguntasRespuestas.length > 0) {
        const promesasPreguntas = preguntasRespuestas.map(async (pregunta) => {
          const qId = pregunta.id;
          
          let shardsRef;
          if (currentFiltros.region && currentFiltros.region !== 'all' && currentFiltros.region !== '' &&
              currentFiltros.distrito && currentFiltros.distrito !== 'all' && currentFiltros.distrito !== '') {
            shardsRef = collection(
              db,
              `evaluaciones/${idEval}/consolidados_realtime/preguntas_${yearSelected}_${monthSelected}/items/${qId}/regiones/${currentFiltros.region}/distritos/${currentFiltros.distrito}/shards`
            );
          } else if (currentFiltros.region && currentFiltros.region !== 'all' && currentFiltros.region !== '') {
            shardsRef = collection(
              db,
              `evaluaciones/${idEval}/consolidados_realtime/preguntas_${yearSelected}_${monthSelected}/items/${qId}/regiones/${currentFiltros.region}/shards`
            );
          } else {
            shardsRef = collection(
              db,
              `evaluaciones/${idEval}/consolidados_realtime/preguntas_${yearSelected}_${monthSelected}/items/${qId}/shards`
            );
          }
          
          const shardsSnap = await getDocs(shardsRef);
          let total = 0;
          const alternativasAcum: Record<string, number> = {};

          if (Array.isArray(pregunta.alternativas)) {
            pregunta.alternativas.forEach((alt) => {
              const altId = String(alt.alternativa || (alt as any).id || '').toUpperCase();
              if (altId) alternativasAcum[altId] = 0;
            });
          }

          shardsSnap.forEach((doc) => {
            const shardData = doc.data();
            for (const [key, val] of Object.entries(shardData)) {
              if (key === 'total') {
                total += val as number;
              } else {
                const uKey = key.toUpperCase();
                alternativasAcum[uKey] = (alternativasAcum[uKey] || 0) + (val as number);
              }
            }
          });

          return {
            id: qId,
            total,
            ...alternativasAcum,
            alternativas: Array.isArray(pregunta.alternativas)
              ? pregunta.alternativas.map((alt) => {
                  const altId = String(alt.alternativa || (alt as any).id || '').toUpperCase();
                  return {
                    id: altId,
                    cantidad: alternativasAcum[altId] || 0,
                    esCorrecta: altId === String(pregunta.respuesta || '').toUpperCase(),
                    descripcion: alt.descripcion || '',
                  };
                })
              : [],
          };
        });

        const resultadoPreguntas = await Promise.all(promesasPreguntas);
        setDataReportePreguntas(resultadoPreguntas);
        return;
      }

      const hasRegionFilter = currentFiltros.region && currentFiltros.region !== 'all' && currentFiltros.region !== '';

      if (hasRegionFilter) {
        // Cargar reporte de preguntas filtrado por región llamando a la Cloud Function
        const getReportePreguntasCall = httpsCallable(functions, 'getDataReporteEvaluacionPorPreguntas');
        const response: any = await getReportePreguntasCall({
          idEvaluacion: idEval,
          año: String(yearSelected),
          mes: String(monthSelected),
          region: currentFiltros.region
        });

        if (response.data?.success && Array.isArray(response.data.data)) {
          setDataReportePreguntas(response.data.data);
          return;
        }
      } else {
        // Carga global original vía JSON estático
        const consolidadoRef = doc(db, `evaluaciones/${idEval}/consolidados`, `preguntas_${yearSelected}_${monthSelected}`);
        const consolidadoSnap = await getDoc(consolidadoRef);

        if (consolidadoSnap.exists()) {
          const { url } = consolidadoSnap.data();
          if (url) {
            const res = await fetchConsolidadoJson(
              String(idEval),
              `preguntas_${yearSelected}_${monthSelected}`,
              url
            );
            if (res?.success && Array.isArray(res.data)) {
              setDataReportePreguntas(res.data);
              return;
            }
          }
        }
      }
      setDataReportePreguntas([]);
    } catch (error) {
      console.error('❌ Error al cargar preguntas:', error);
      setDataReportePreguntas([]);
    } finally {
      setLoadingReportePreguntas(false);
    }
  };

  const fetchMatrizUgelData = async () => {
    const idEval = route.query.idEvaluacion;
    if (!idEval || monthSelected === undefined || !yearSelected) return;

    setLoadingMatrizUgel(true);
    try {
      const ordenadas = [...(preguntasRespuestas || [])].sort((a, b) => (a.order || 0) - (b.order || 0));
      const qParticipantes = collection(db, `evaluaciones/${idEval}/consolidados_realtime_directores`);
      const partSnap = await getDocs(qParticipantes);

      let directoresList: any[] = [];
      if (!partSnap.empty) {
        partSnap.forEach(docSnap => {
          directoresList.push({ id: docSnap.id, ...docSnap.data() });
        });
      } else {
        const consolidadoRef = doc(db, `evaluaciones/${idEval}/consolidados`, `directores_${yearSelected}_${monthSelected}`);
        const consolidadoSnap = await getDoc(consolidadoRef);
        if (consolidadoSnap.exists()) {
          const { url } = consolidadoSnap.data();
          if (url) {
            const res = await fetchConsolidadoJson(
              String(idEval),
              `directores_${yearSelected}_${monthSelected}`,
              url
            );
            if (res?.success && Array.isArray(res.data)) {
              directoresList = res.data;
            }
          }
        }
      }

      const regionStatsMap = new Map<number, any>();
      try {
        const regSnap = await getDocs(collection(db, `evaluaciones/${idEval}/consolidados_realtime_regiones_${yearSelected}_${monthSelected}`));
        regSnap.forEach(d => {
          const rId = Number(d.id);
          if (!isNaN(rId)) {
            regionStatsMap.set(rId, d.data());
          }
        });
      } catch (e) {
        // no crítico
      }

      // Resolver directores sin región definida en consolidados_realtime_directores
      // buscando la región de sus estudiantes en estudiantes-evaluados
      const directoresSinRegion = directoresList.filter(d => {
        const r = d.region;
        return r === undefined || r === null || r === '' || r === 'N/A' || isNaN(Number(r));
      });

      if (directoresSinRegion.length > 0) {
        const studentsPath = `evaluaciones/${idEval}/estudiantes-evaluados/${yearSelected}/${monthSelected}`;
        await Promise.all(
          directoresSinRegion.map(async (d) => {
            try {
              const qDir = query(
                collection(db, studentsPath),
                where('dniDirector', '==', String(d.id || d.dniDirector)),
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
              // Silencioso, no crítico
            }
          })
        );
      }

      const nivelesConfig = evaluacion?.nivelYPuntaje || [];

      const getQuestionStatsFromDirector = (d: any, qOrder: number, qId?: string) => {
        const orderStr = String(qOrder);
        const idStr = qId ? String(qId) : '';

        const getVal = (key: string) => {
          if (d[key] !== undefined) return Number(d[key]);
          const parts = key.split('.');
          if (parts.length === 3 && parts[0] === 'preguntas') {
            const qKey = parts[1];
            const subKey = parts[2];
            if (d.preguntas && d.preguntas[qKey] && d.preguntas[qKey][subKey] !== undefined) {
              return Number(d.preguntas[qKey][subKey]);
            }
          }
          return 0;
        };

        const total = getVal(`preguntas.${orderStr}.total`) || (idStr ? getVal(`preguntas.${idStr}.total`) : 0);

        const getAlt = (alt: string) => {
          const uAlt = alt.toUpperCase();
          const lAlt = alt.toLowerCase();
          return (
            getVal(`preguntas.${orderStr}.${uAlt}`) ||
            getVal(`preguntas.${orderStr}.${lAlt}`) ||
            (idStr ? (getVal(`preguntas.${idStr}.${uAlt}`) || getVal(`preguntas.${idStr}.${lAlt}`)) : 0)
          );
        };

        return { total, getAlt };
      };

      const rows = regiones.map((reg, index) => {
        const ugelId = reg.id;
        const ugelNombre = reg.region;
        const regSaved = regionStatsMap.get(ugelId);

        const dirsDeUgel = directoresList.filter(d => {
          const r = d.region !== undefined && d.region !== null && d.region !== '' ? Number(d.region) : null;
          return r === ugelId;
        });

        let totalEstudiantesDirs = 0;
        let sumaPuntajes = 0;

        dirsDeUgel.forEach(d => {
          const cant = Number(d.totalEstudiantes || 0);
          totalEstudiantesDirs += cant;
          const sumP = d.sumaPuntajes !== undefined
            ? Number(d.sumaPuntajes)
            : (d.promedioGlobal !== undefined ? Number(d.promedioGlobal) * cant : 0);
          sumaPuntajes += sumP;
        });

        // La fuente autoritativa regional es regSaved (mismo consolidado que alimenta el Ranking)
        const totalEstudiantes = (regSaved && regSaved.totalEstudiantes !== undefined && Number(regSaved.totalEstudiantes) > 0)
          ? Number(regSaved.totalEstudiantes)
          : totalEstudiantesDirs;

        const puntajePromedio = totalEstudiantes > 0 ? Math.round((sumaPuntajes / totalEstudiantes) * 100) / 100 : 0;

        let nivelCalculado = '-';
        let nivelColor = '#94a3b8';

        if (totalEstudiantes > 0 && nivelesConfig.length > 0) {
          const ordenados = [...nivelesConfig].sort((a, b) => (a.min || 0) - (b.min || 0));
          for (const n of ordenados) {
            const min = n.min ?? 0;
            const max = n.max ?? 1000;
            if (puntajePromedio >= min && puntajePromedio <= max) {
              nivelCalculado = n.nivel || 'Sin clasificar';
              nivelColor = n.color || '#3b82f6';
              break;
            }
          }
        }

        // Helper para normalizar nombres de niveles sin acentos ni mayúsculas
        const cleanKey = (s: string) =>
          (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();

        // Desglose de estudiantes por cada nivel (Satisfactorio, Proceso, Inicio, etc.)
        const ugelNivelesMap: Record<string, number> = {};
        nivelesConfig.forEach(nc => {
          ugelNivelesMap[cleanKey(nc.nivel || '')] = 0;
        });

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

        // Prioridad 1: Si regSaved tiene desglose de niveles, usarlo como fuente oficial
        let sumNivelesReg = 0;
        if (regSaved) {
          const parsedReg = parseDocNiveles(regSaved);
          sumNivelesReg = Object.values(parsedReg).reduce((a, b) => a + b, 0);
          if (sumNivelesReg > 0) {
            for (const [k, val] of Object.entries(parsedReg)) {
              const match = nivelesConfig.find(nc => {
                const name = cleanKey(nc.nivel || '');
                return name === k || name.includes(k) || k.includes(name);
              });
              const targetKey = match ? cleanKey(match.nivel || '') : k;
              ugelNivelesMap[targetKey] = val;
            }
          }
        }

        // Prioridad 2: Si regSaved no tenía niveles, acumular de los directores de la UGEL
        if (sumNivelesReg === 0) {
          dirsDeUgel.forEach(d => {
            const parsed = parseDocNiveles(d);
            for (const [k, val] of Object.entries(parsed)) {
              const match = nivelesConfig.find(nc => {
                const name = cleanKey(nc.nivel || '');
                return name === k || name.includes(k) || k.includes(name);
              });
              const targetKey = match ? cleanKey(match.nivel || '') : k;
              ugelNivelesMap[targetKey] = (ugelNivelesMap[targetKey] || 0) + val;
            }
          });
        }

        const nivelesArray = nivelesConfig.map(nc => {
          const key = cleanKey(nc.nivel || '');
          const cant = ugelNivelesMap[key] || 0;
          const pct = totalEstudiantes > 0 ? Math.round((cant / totalEstudiantes) * 100) : 0;
          return {
            id: nc.id,
            nivel: nc.nivel || 'Sin Nombre',
            color: nc.color || '#94a3b8',
            cantidadDeEstudiantes: cant,
            porcentaje: pct,
          };
        });

        const preguntasStats: Record<string, any> = {};
        let sumaRespuestasCorrectas = 0;

        ordenadas.forEach((pregunta, qIdx) => {
          const qOrder = pregunta.order !== undefined ? Number(pregunta.order) : qIdx + 1;
          const qId = pregunta.id;
          const key = String(qOrder);
          const respuestaCorrecta = (pregunta.respuesta || '').trim().toUpperCase();

          let totalPregunta = 0;
          let correctasPregunta = 0;

          dirsDeUgel.forEach(d => {
            const stats = getQuestionStatsFromDirector(d, qOrder, qId);
            totalPregunta += stats.total;
            if (respuestaCorrecta) {
              correctasPregunta += stats.getAlt(respuestaCorrecta);
            }
          });

          const pct = totalPregunta > 0 ? Math.round((correctasPregunta / totalPregunta) * 100) : 0;

          preguntasStats[key] = {
            order: qOrder,
            id: qId,
            total: totalPregunta,
            correctas: correctasPregunta,
            porcentaje: pct,
          };

          sumaRespuestasCorrectas += correctasPregunta;
        });

        const rcPromedio = totalEstudiantes > 0
          ? Math.round((sumaRespuestasCorrectas / totalEstudiantes) * 10) / 10
          : 0;

        return {
          index: index + 1,
          id: ugelId,
          nombre: `UGEL ${ugelNombre}`,
          nombreCorto: ugelNombre,
          totalEstudiantes,
          sumaPuntajes,
          puntajePromedio,
          nivel: nivelCalculado,
          nivelColor,
          niveles: nivelesArray,
          rcPromedio,
          totalPreguntas: ordenadas.length,
          preguntas: preguntasStats,
        };
      });

      setDataMatrizUgel(rows);
    } catch (err) {
      console.error('❌ Error al cargar datos para matriz de UGEL:', err);
      setDataMatrizUgel([]);
    } finally {
      setLoadingMatrizUgel(false);
    }
  };

  // --- CARGA INICIAL DE DATOS AL CAMBIAR PERIODO ---
  const evaluacionId = evaluacion?.id;
  const evaluacionRealtime = Boolean((evaluacion as any)?.realtimeEnabled);

  useEffect(() => {
    const idEval = route.query.idEvaluacion;
    if (!idEval || monthSelected === undefined || !yearSelected) return;
    if (!evaluacionId || evaluacionId !== String(idEval)) return;

    const expectedMonth = evaluacion?.mesDelExamen ? Number(evaluacion.mesDelExamen) : null;
    const expectedYear = evaluacion?.añoDelExamen ? Number(evaluacion.añoDelExamen) : null;
    const isAwaitingInitialPeriodSync =
      syncedId !== String(idEval) &&
      ((expectedMonth !== null && !isNaN(expectedMonth) && monthSelected !== expectedMonth) ||
        (expectedYear !== null && !isNaN(expectedYear) && yearSelected !== expectedYear));

    if (isAwaitingInitialPeriodSync) {
      return;
    }

    // Resetear dataReportePreguntas al cambiar período para permitir carga bajo demanda (lazy loading)
    setDataReportePreguntas([]);

    const loadAllConsolidados = async () => {
      await Promise.all([
        loadConsolidado(),
        fetchBarGraphicsData(),
      ]);
    };

    loadAllConsolidados();
  }, [route.query.idEvaluacion, monthSelected, yearSelected, evaluacionId, evaluacionRealtime, syncedId]);

  // --- MANEJADORES DE UI ---
  const handleBarClick = (range: string) => {
    setSelectedRange(range);
    setTimeout(() => {
      drillDownRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleDirectorSegmentClick = (status: 'participo' | 'no_participo' | 'all') => {
    setSelectedDirectorStatus(status);
    if (evaluacionRealtime && !detalleDirectoresCargado && !loadingDetalleDirectores) {
      fetchRealtimeDirectoresDetalle();
    }
    setTimeout(() => {
      directorsDetailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 100);
  };

  const handleRestablecerFiltros = () => {
    const defaultFiltros = {
      region: isEspecialistaUgel && userRegion ? String(userRegion) : '',
      distrito: '',
      genero: '',
      area: '',
    };
    setFiltros(defaultFiltros);
    if (isEspecialistaUgel && userRegion) {
      setSelectedRegionDirector(String(userRegion));
    }
    const isRealtime = (evaluacion as any)?.realtimeEnabled === true;
    if (isRealtime) {
      fetchReportePreguntas(defaultFiltros);
    }
  };

  const handleSaveMeta = async (newMeta: number) => {
    const idEval = route.query.idEvaluacion;
    if (!idEval) return;

    try {
      const evalRef = doc(db, 'evaluaciones', String(idEval));
      await updateDoc(evalRef, {
        metaSatisfactorio: newMeta
      });

      dispatch({
        type: AppAction.EVALUACION,
        payload: {
          ...evaluacion,
          metaSatisfactorio: newMeta
        }
      });
      toast.success('✅ Meta global actualizada exitosamente.');
    } catch (error) {
      console.error('❌ Error al guardar meta global:', error);
      toast.error('❌ Error al guardar la meta global.');
    }
  };

  const handleFiltrarPreguntas = async () => {
    const isRealtime = (evaluacion as any)?.realtimeEnabled === true;
    if (isRealtime) {
      await fetchReportePreguntas();
      toast.success('✅ Reporte de preguntas filtrado en tiempo real.');
      return;
    }

    const idEval = route.query.idEvaluacion;
    if (!idEval || monthSelected === undefined || !yearSelected) return;

    setLoadingReportePreguntas(true);
    try {
      const callPreguntas = httpsCallable(functions, 'getDataReporteEvaluacionPorPreguntas', { timeout: 540000 });
      const result = await callPreguntas({
        idEvaluacion: idEval,
        año: yearSelected,
        mes: monthSelected,
        region: filtros.region
      });
      const resData = (result.data as any);
      if (resData.success && Array.isArray(resData.data)) {
        setDataReportePreguntas(resData.data);
        toast.success('✅ Reporte de preguntas procesado.');
      } else {
        toast.warn('⚠️ No se obtuvieron datos para las preguntas.');
      }
    } catch (error) {
      console.error('❌ Error en Cloud Function preguntas:', error);
      toast.error('❌ Error al procesar reporte de preguntas.');
    } finally {
      setLoadingReportePreguntas(false);
    }
  };

  const handleGenerarConsolidado = async (skipConfirm = false) => {
    const idEval = route.query.idEvaluacion;
    if (!idEval || monthSelected === undefined || !yearSelected) return;

    const isProcessing = consolidationStatus?.status === 'processing';

    if (!skipConfirm) {
      const message = isProcessing
        ? `⚠️ El proceso parece haberse detenido en ${consolidationStatus?.progress || 0}%. ¿Deseas FORZAR el reinicio de la consolidación?`
        : '🚀 ¿Deseas generar la consolidación completa de datos en SEGUNDO PLANO?\n\n' +
          'Esto se ejecutará en el servidor. Podrás cerrar la pestaña y el proceso continuará.';

      const confirmacion = window.confirm(message);
      if (!confirmacion) return;
    }

    setLoadingConsolidado(true);
    try {
      const callOrchestrator = httpsCallable(functions, 'startFullConsolidation', { timeout: 540000 });
      toast.info('⏳ Iniciando proceso en segundo plano...');
      
      callOrchestrator({
        idEvaluacion: idEval,
        año: yearSelected,
        mes: monthSelected
      }).catch(err => {
        console.error("Error al iniciar orquestador:", err);
      });

      toast.success(isProcessing ? '🚀 Reinicio forzado enviado.' : '🚀 Proceso delegado al servidor.');
    } catch (error: any) {
      console.error('❌ Error al invocar orquestador:', error);
      toast.error(`Error: ${error.message || 'Error desconocido'}`);
    } finally {
      setLoadingConsolidado(false);
    }
  };

  const handleDetenerConsolidado = async (skipConfirm = false) => {
    const idEval = route.query.idEvaluacion;
    if (!idEval || monthSelected === undefined || !yearSelected) return;

    if (!skipConfirm) {
      const confirmed = window.confirm('🛑 ¿Deseas DETENER el proceso de consolidación?');
      if (!confirmed) return;
    }

    try {
      const statusRef = doc(db, `evaluaciones/${idEval}/estado_consolidacion`, `${yearSelected}_${monthSelected}`);
      await updateDoc(statusRef, { 
        status: 'stopped',
        message: 'Proceso detenido por el usuario.',
        endTime: new Date()
      });
      toast.info('🛑 Petición de parada enviada.');
    } catch (error: any) {
      console.error('Error stopping:', error);
      toast.error('Error al detener el proceso.');
    }
  };

  // --- MEMOS CALCULADOS (FILTRADOS POR UGEL PARA ESPECIALISTAS) ---
  const effectiveDirectoresData = useMemo(() => {
    if (!dataDirectoresBar || !Array.isArray(dataDirectoresBar)) return [];
    if (isEspecialistaUgel && userRegion) {
      return dataDirectoresBar.filter(d => String(d.region) === String(userRegion));
    }
    return dataDirectoresBar;
  }, [dataDirectoresBar, isEspecialistaUgel, userRegion]);

  const effectiveDocentesData = useMemo(() => {
    if (!fullDocentesData || !Array.isArray(fullDocentesData)) return null;
    if (isEspecialistaUgel && userRegion) {
      return fullDocentesData.filter(d => String(d.region) === String(userRegion));
    }
    return fullDocentesData;
  }, [fullDocentesData, isEspecialistaUgel, userRegion]);

  const filteredDocentesByRange = useMemo(() => {
    if (!effectiveDocentesData || !selectedRange) return [];

    const match = selectedRange.match(/(\d+)-(\d+)%/);
    if (!match) return [];

    const min = parseFloat(match[1]);
    const max = parseFloat(match[2]);

    return effectiveDocentesData.filter((doc: any) => {
      const satNivel = doc.niveles?.find((n: any) => n.nivel?.toLowerCase().includes('satisfactorio'));
      const satCount = satNivel ? satNivel.cantidadDeEstudiantes : 0;
      const totalEst = doc.totalEstudiantes || 0;
      const percentage = totalEst > 0 ? (satCount / totalEst) * 100 : 0;

      return max >= 100
        ? percentage >= min && percentage <= max
        : percentage >= min && percentage < max;
    });
  }, [effectiveDocentesData, selectedRange]);

  const computedDocentesBuckets = useMemo(() => {
    if (!effectiveDocentesData || effectiveDocentesData.length === 0) return [];
    
    const ranges = [
      { label: '0-20%', min: 0, max: 20, color: '#ef4444' },
      { label: '20-40%', min: 20, max: 40, color: '#f97316' },
      { label: '40-60%', min: 40, max: 60, color: '#eab308' },
      { label: '60-80%', min: 60, max: 80, color: '#84cc16' },
      { label: '80-100%', min: 80, max: 101, color: '#22c55e' },
    ];

    const counts = ranges.map(r => ({ rango: r.label, cantidad: 0, color: r.color }));

    effectiveDocentesData.forEach(doc => {
      const satNivel = doc.niveles?.find((n: any) => n.nivel?.toLowerCase().includes('satisfactorio'));
      const satCount = satNivel ? satNivel.cantidadDeEstudiantes : 0;
      const totalEst = doc.totalEstudiantes || 0;
      const percentage = totalEst > 0 ? (satCount / totalEst) * 100 : 0;

      const rangeIdx = ranges.findIndex(r => percentage >= r.min && percentage < r.max);
      if (rangeIdx !== -1) {
        counts[rangeIdx].cantidad++;
      }
    });

    return counts;
  }, [effectiveDocentesData]);

  const filteredDirectoresByStatus = useMemo(() => {
    if (!effectiveDirectoresData) return [];
    
    let filtered = effectiveDirectoresData;
    
    const effectiveRegion = isEspecialistaUgel && userRegion ? String(userRegion) : selectedRegionDirector;
    if (effectiveRegion !== 'all') {
      filtered = filtered.filter(d => String(d.region) === String(effectiveRegion));
    }

    if (selectedDirectorStatus && selectedDirectorStatus !== 'all') {
      filtered = filtered.filter(d => {
        const isParticipante = !!d.participo || (d.totalEstudiantes > 0);
        return selectedDirectorStatus === 'participo' ? isParticipante : !isParticipante;
      });
    }

    if (selectedNivelDirector !== 'all') {
      filtered = filtered.filter(d => {
        if (Array.isArray(d.nivelDeInstitucion)) {
          return d.nivelDeInstitucion.some((n: any) => String(n) === String(selectedNivelDirector));
        }
        return String(d.nivelDeInstitucion) === String(selectedNivelDirector);
      });
    }

    if (!searchTermDirector.trim()) return filtered;

    const term = searchTermDirector.toLowerCase().trim();
    return filtered.filter(d => 
      d.dniDirector?.toLowerCase().includes(term) ||
      d.nombres?.toLowerCase().includes(term) ||
      d.apellidos?.toLowerCase().includes(term) ||
      d.institucion?.toLowerCase().includes(term)
    );
  }, [effectiveDirectoresData, selectedDirectorStatus, searchTermDirector, selectedRegionDirector, selectedNivelDirector, isEspecialistaUgel, userRegion]);

  const directoresStats = useMemo(() => {
    if (!effectiveDirectoresData) return { participo: 0, no_participo: 0, total: 0 };
    
    const effectiveRegion = isEspecialistaUgel && userRegion ? String(userRegion) : selectedRegionDirector;
    const baseList = effectiveRegion === 'all' 
      ? effectiveDirectoresData 
      : effectiveDirectoresData.filter(d => String(d.region) === String(effectiveRegion));

    const participoCount = baseList.filter(d => !!d.participo || (d.totalEstudiantes > 0)).length;
    
    return {
      participo: participoCount,
      no_participo: baseList.length - participoCount,
      total: baseList.length
    };
  }, [effectiveDirectoresData, selectedRegionDirector, isEspecialistaUgel, userRegion]);

  const totalEstudiantesPieChart = useMemo(() => {
    const effectiveRegion = (!canChangeRegion && userRegion) ? String(userRegion) : filtros.region;
    let sourceData = dataGraficoTendenciaNiveles;
    if (effectiveRegion) {
      sourceData = dataGraficoPieChart || [];
    } else if (Array.isArray(dataGraficoPieChart) && dataGraficoPieChart.length > 0) {
      sourceData = dataGraficoPieChart;
    }

    if (!sourceData || !Array.isArray(sourceData)) return 0;

    const datosMes = sourceData.find((item: any) => item.mes === monthSelected);
    if (!datosMes || !datosMes.niveles) return 0;

    return datosMes.niveles.reduce((acc: number, n: any) => acc + (Number(n.cantidadDeEstudiantes) || 0), 0);
  }, [filtros.region, dataGraficoPieChart, dataGraficoTendenciaNiveles, monthSelected, canChangeRegion, userRegion]);

  const hasPieChartData = useMemo(() => {
    return totalEstudiantesPieChart > 0;
  }, [totalEstudiantesPieChart]);

  // --- EXPORTAR EXCEL ---
  const handleExportEstudiantesToExcel = async () => {
    try {
      const rta = await exportEstudiantesToExcel(`${route.query.idEvaluacion}`, monthSelected, yearSelected);
      if (rta && typeof rta === 'string' && (rta.startsWith('http://') || rta.startsWith('https://'))) {
        window.open(rta, '_blank');
      }
      toast.success('✅ Estudiantes obtenidos exitosamente');
    } catch (error: any) {
      toast.error(`❌ Error al obtener estudiantes: ${error.message || 'Error desconocido'}`);
    }
  };

  const handleExportEstudiantesToExcelFronted = async () => {
    try {
      await exportEstudiantesParaExcelFronted(`${route.query.idEvaluacion}`, monthSelected);
      toast.success('✅ Estudiantes exportados exitosamente');
    } catch (error: any) {
      toast.error(`❌ Error al exportar estudiantes: ${error.message || 'Error desconocido'}`);
    }
  };

  const handleCrearEstudiantes = async () => {
    try {
      const confirmacion = window.confirm(
        '⚠️ ADVERTENCIA: Esta operación puede tomar hasta 9 minutos.\n\n' +
        '¿Estás seguro de que quieres continuar con la creación de estudiantes de docentes?\n\n' +
        'Esta acción procesará todos los docentes del sistema.'
      );
      if (!confirmacion) return;

      limpiarEstadoCrearEstudiantes();
      await ejecutarCrearEstudiantes(`${monthSelected}`, `${route.query.idEvaluacion}`);
      toast.success(`✅ Estudiantes de docentes creados exitosamente. ${obtenerMensajeResumen()}`);
    } catch (error: any) {
      toast.error(`❌ Error al crear estudiantes de docentes: ${error.message || 'Error'}`);
    }
  };

  const handleCrearPuntajeProgresiva = async () => {
    try {
      const confirmacion = window.confirm(
        '⚠️ ADVERTENCIA: Esta operación puede tomar varios minutos.\n\n' +
        '¿Estás seguro de que quieres continuar con la generación de puntaje progresiva?\n\n' +
        'Esta acción procesará todos los estudiantes del sistema.'
      );
      if (!confirmacion) return;

      limpiarEstadoCrearPuntajeProgresiva();
      await ejecutarCrearPuntajeProgresiva(`${monthSelected}`, `${route.query.idEvaluacion}`, evaluacion, preguntasRespuestas);
      toast.success(`✅ Puntaje progresiva generado exitosamente. ${obtenerMensajeResumenPuntajeProgresiva()}`);
    } catch (error: any) {
      toast.error(`❌ Error al generar puntaje progresiva: ${error.message || 'Error'}`);
    }
  };

  const handleExportToExcel = async (skipConfirm = false) => {
    if (!skipConfirm) {
      const confirmacion = window.confirm(
        '¿Deseas generar un archivo Excel con los datos de las evaluaciones?\n\n' +
        'Esta acción descargará un archivo con todos los datos disponibles.'
      );
      if (!confirmacion) return;
    }

    setLoadingExport(true);
    try {
      const resultado = await getAllReporteDeDirectoreToAdmin(`${route.query.idEvaluacion}`, monthSelected, yearSelected);
      if (!resultado || resultado.length === 0) {
        toast.warn('No hay datos disponibles para exportar.');
        return;
      }
      const fileName = `evaluaciones_director_docente_${new Date().toISOString().split('T')[0]}.xlsx`;
      exportDirectorDocenteDataToExcel(resultado, fileName, evaluacion?.nivelYPuntaje);
      toast.success('✅ Archivo Excel exportado exitosamente.');
    } catch (error) {
      toast.error('❌ Error al exportar los datos. Por favor, inténtalo de nuevo.');
    } finally {
      setLoadingExport(false);
    }
  };

  const handleSetSelectedRegionDirector = (region: string) => {
    if (!canChangeRegion && userRegion) {
      setSelectedRegionDirector(String(userRegion));
      return;
    }
    setSelectedRegionDirector(region);
  };

  return {
    filtros,
    setFiltros,
    distritosDisponibles,
    loadingExport,
    loadingExportEstudiantes,
    loadingDetalleDirectores,
    detalleDirectoresCargado,
    fetchRealtimeDirectoresDetalle,
    rangoMes,
    setRangoMes,
    dataDirectoresBar: effectiveDirectoresData,
    loadingDirectoresBar,
    chartColumns,
    setChartColumns,
    questionColumns,
    setQuestionColumns,
    dataReportePreguntas,
    loadingReportePreguntas,
    fullDocentesData: effectiveDocentesData,
    selectedRange,
    setSelectedRange,
    selectedDirectorStatus,
    setSelectedDirectorStatus,
    searchTermDirector,
    setSearchTermDirector,
    selectedRegionDirector,
    setSelectedRegionDirector: handleSetSelectedRegionDirector,
    isAuditing,
    isAdmin,
    isPureAdmin,
    isEspecialistaRegional,
    canChangeRegion,
    isEspecialistaUgel,
    userRegion,
    selectedNivelDirector,
    setSelectedNivelDirector,
    pageSizeDirector,
    setPageSizeDirector,
    consolidationStatus,
    loadingConsolidado,
    monthSelected,
    setMonthSelected,
    yearSelected,
    years,
    handleChangeYear,
    handleChangeFiltros,
    handleRangoChange,
    handleFiltrar,
    handleRestablecerFiltros,
    handleBarClick,
    handleDirectorSegmentClick,
    handleSaveMeta,
    handleFiltrarPreguntas,
    handleGenerarConsolidado,
    handleDetenerConsolidado,
    handleExportEstudiantesToExcel,
    handleExportEstudiantesToExcelFronted,
    handleCrearEstudiantes,
    handleCrearPuntajeProgresiva,
    computedDocentesBuckets,
    filteredDocentesByRange,
    filteredDirectoresByStatus,
    directoresStats,
    hasPieChartData,
    totalEstudiantesPieChart,
    drillDownRef,
    directorsDetailRef,
    loadingCrearEstudiantes,
    loadingCrearPuntajeProgresiva,
    loadingProfesoresBuckets,
    handleExportToExcel,
    loadConsolidado,
    fetchBarGraphicsData,
    fetchReportePreguntas,
    dataMatrizUgel,
    loadingMatrizUgel,
    fetchMatrizUgelData,
  };
};
