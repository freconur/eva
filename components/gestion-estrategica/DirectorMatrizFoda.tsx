import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import {
  doc,
  getDoc,
  setDoc,
} from 'firebase/firestore';
import { getFunctions, httpsCallable } from 'firebase/functions';
import { db } from '@/firebase/firebase.config';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { useGestionEstrategicaConfig } from '@/features/hooks/useGestionEstrategicaConfig';
import { getEtapasFromConfig } from '@/components/modals/ConfigurarMatrizModal';
import { currentYear } from '@/fuctions/dates';
import { getSeccionTexto } from '@/fuctions/regiones';
import { categoriaTransform } from '@/fuctions/categorias';
import { toast } from 'react-toastify';
import {
  RiCompass3Line,
  RiSave2Line,
  RiRefreshLine,
  RiFilter3Line,
  RiInformationLine,
  RiCalendarLine,
  RiLineChartLine,
  RiTableLine,
} from 'react-icons/ri';
import { GraficoProyeccionFodaModal } from '@/components/gestion-estrategica/GraficoProyeccionFodaModal';

interface FodaEntry {
  fortalezas: string;
  oportunidades: string;
  debilidades: string;
  amenazas: string;
  metaProyectada?: string;
  proyeccionesPorHito?: Record<number, string>;
}

interface HitoColumn {
  index: number;
  nombre: string;
  mesLabel?: string;
}

interface HitoStat {
  puntaje: number;
  puntajeMaximo?: number | null;
  totalEstudiantes: number;
  nivel: string;
}

interface MatrizFodaRow {
  rowKey: string;
  areaKey: string;
  areaNombre: string;
  gradoKey: string;
  gradoLabel: string;
  gradoOrder: number;
  seccion: string;
  isGradoPromedio?: boolean;
  hitos: Record<number, HitoStat>;
  tendenciaDelta: number | null;
  proyeccionSugerida: number | null;
  nivel: string;
  nivelColor?: string;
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
  fortalezas: '',
  oportunidades: '',
  debilidades: '',
  amenazas: '',
};

const resolveNivelStyle = (nivel: string, customColor?: string) => {
  if (customColor) {
    return {
      backgroundColor: `${customColor}18`,
      color: customColor,
      borderColor: `${customColor}45`,
    };
  }
  const lower = (nivel || '').toLowerCase();
  if (lower.includes('satisfactorio') || lower.includes('logrado')) {
    return {
      backgroundColor: '#ecfdf5',
      color: '#047857',
      borderColor: '#a7f3d0',
    };
  }
  if (lower.includes('proceso')) {
    return {
      backgroundColor: '#fffbeb',
      color: '#b45309',
      borderColor: '#fde68a',
    };
  }
  if (lower.includes('inicio') || lower.includes('previo')) {
    return {
      backgroundColor: '#fff1f2',
      color: '#be123c',
      borderColor: '#fecdd3',
    };
  }
  return {
    backgroundColor: '#f1f5f9',
    color: '#475569',
    borderColor: '#cbd5e1',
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

export const DirectorMatrizFoda: React.FC = () => {
  const { currentUserData, categorias: contextCategorias } = useGlobalContext();
  const {
    campanasHabilitadasParaDirector,
    loading: loadingConfig,
  } = useGestionEstrategicaConfig();

  const [selectedCampanaId, setSelectedCampanaId] = useState<string>('');
  const [selectedYear, setSelectedYear] = useState<number>(currentYear);
  const [filterArea, setFilterArea] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'completa' | 'proyeccion' | 'foda'>('completa');

  const [hitoColumns, setHitoColumns] = useState<HitoColumn[]>([]);
  const [rows, setRows] = useState<MatrizFodaRow[]>([]);
  const [loadingRows, setLoadingRows] = useState<boolean>(false);

  const [fodaValues, setFodaValues] = useState<Record<string, FodaEntry>>({});
  const [savedFodaValues, setSavedFodaValues] = useState<Record<string, FodaEntry>>({});
  const [saving, setSaving] = useState<boolean>(false);
  const [chartModalOpen, setChartModalOpen] = useState<boolean>(false);
  const [chartRowKey, setChartRowKey] = useState<string | null>(null);

  // Seleccionar primera campaña habilitada por defecto
  useEffect(() => {
    if (campanasHabilitadasParaDirector.length === 0) {
      setSelectedCampanaId('');
      return;
    }
    const exists = campanasHabilitadasParaDirector.some((c) => c.id === selectedCampanaId);
    if (!exists) {
      setSelectedCampanaId(campanasHabilitadasParaDirector[0].id);
    }
  }, [campanasHabilitadasParaDirector, selectedCampanaId]);

  const selectedCampana = useMemo(
    () => campanasHabilitadasParaDirector.find((c) => c.id === selectedCampanaId) || null,
    [campanasHabilitadasParaDirector, selectedCampanaId]
  );

  const getAreaName = useCallback(
    (catId: string, evalCategoria?: string | number) => {
      const rawCat = evalCategoria ?? catId;
      const transformed = categoriaTransform(rawCat, contextCategorias);
      if (transformed && !transformed.toLowerCase().includes('no encontrado')) {
        return transformed.charAt(0).toUpperCase() + transformed.slice(1);
      }
      if (evalCategoria && typeof evalCategoria === 'string' && isNaN(Number(evalCategoria))) {
        return evalCategoria;
      }
      return `Área ${catId}`;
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
  const loadMatrizData = useCallback(async () => {
    if (!selectedCampana || !currentUserData?.dni) {
      setRows([]);
      return;
    }

    setLoadingRows(true);
    try {
      const gradosMap = selectedCampana.grados || {};
      const entries = Object.entries(gradosMap);

      const functions = getFunctions();
      const getReporteDirector = httpsCallable(functions, 'getReporteDirector');

      const globalHitosMap = new Map<number, HitoColumn>();

      const rowPromises = entries.map(async ([gradoCatKey, asgn]) => {
        const etapas = getEtapasFromConfig(asgn as any);
        const etapasConEval = etapas
          .map((etapa, originalIdx) => ({ etapa, originalIdx }))
          .filter(({ etapa }) => (etapa.evaluacionId || '').trim() !== '');
        if (etapasConEval.length === 0) return [];

        const [gradoPart, catPart] = gradoCatKey.split('_');

        // Consultar todas las etapas de esta área/grado en paralelo usando su índice original
        const stageResults = await Promise.all(
          etapasConEval.map(async ({ etapa, originalIdx: stageIdx }) => {
            const evalId = (etapa.evaluacionId || '').trim();
            if (!evalId) return null;

            const evalSnap = await getDoc(doc(db, 'evaluaciones', evalId));
            if (!evalSnap.exists()) return null;
            const evalData = evalSnap.data() as Record<string, any>;

            const mesLabel = formatMesCorto(evalData.mesDelExamen);
            if (!globalHitosMap.has(stageIdx)) {
              globalHitosMap.set(stageIdx, {
                index: stageIdx,
                nombre: etapa.nombre || `Hito ${stageIdx + 1}`,
                mesLabel,
              });
            } else if (mesLabel && !globalHitosMap.get(stageIdx)?.mesLabel) {
              const existing = globalHitosMap.get(stageIdx)!;
              globalHitosMap.set(stageIdx, { ...existing, mesLabel });
            }

            const resp: any = await getReporteDirector({
              idEvaluacion: evalId,
              month: evalData.mesDelExamen,
              year: selectedYear,
              dniDirector: currentUserData.dni,
              dniDirectorPredecesor: currentUserData.dniDirectorPredecesor || '',
            });

            const alumnos: any[] = resp?.data?.success ? resp.data.estudiantes || [] : [];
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

        const refEval = validStages[validStages.length - 1];
        const gradoNum = Number(refEval.evalData.grado ?? gradoPart ?? 0);
        const areaNombre = getAreaName(catPart || gradoCatKey, refEval.evalData.categoria);
        const gradoLabel = gradoNum > 0 ? `${gradoNum}°` : gradoPart || '-';

        // Acumular por sección y para el grado completo a través de todos los hitos
        const gradoHitos: Record<number, HitoStat> = {};
        const seccionesHitos = new Map<string, Record<number, HitoStat>>();

        validStages.forEach(({ stageIdx, evalData, alumnos }) => {
          const seccionStageMap = new Map<string, { sum: number; count: number }>();
          let stageSum = 0;
          let stageCount = 0;

          alumnos.forEach((al) => {
            const sec = formatSeccionLabel(al.seccion);
            const puntajeVal = Number(al.puntaje ?? al.nota ?? 0);
            const safeVal = Number.isFinite(puntajeVal) ? puntajeVal : 0;

            const cur = seccionStageMap.get(sec) || { sum: 0, count: 0 };
            cur.sum += safeVal;
            cur.count += 1;
            seccionStageMap.set(sec, cur);

            stageSum += safeVal;
            stageCount += 1;
          });

          if (stageCount > 0) {
            const promGradoStage = Math.round(stageSum / stageCount);
            const nivelGradoStage = getNivelFromPuntaje(promGradoStage, evalData.nivelYPuntaje);
            gradoHitos[stageIdx] = {
              puntaje: promGradoStage,
              totalEstudiantes: stageCount,
              nivel: nivelGradoStage.nivel,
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
            };
            seccionesHitos.set(sec, existingSecHitos);
          });
        });

        const computeTrendAndProjection = (hitosMap: Record<number, HitoStat>) => {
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

        const getMaxPuntajeFromNiveles = (
          niveles?: Array<{ max?: number }>
        ): number | null => {
          if (!Array.isArray(niveles) || niveles.length === 0) return null;
          const maxVals = niveles
            .map((n) => Number(n?.max))
            .filter((v) => Number.isFinite(v) && v > 0);
          return maxVals.length > 0 ? Math.max(...maxVals) : null;
        };

        const builtRows: MatrizFodaRow[] = [];

        // Fila inicial con el promedio de todo el grado
        const gradoIndices = Object.keys(gradoHitos).map(Number).sort((a, b) => a - b);
        if (gradoIndices.length > 0) {
          const lastIdx = gradoIndices[gradoIndices.length - 1];
          const lastStat = gradoHitos[lastIdx];
          const lastStageRef = validStages.find((s) => s.stageIdx === lastIdx) || refEval;
          const nivelInfo = getNivelFromPuntaje(lastStat.puntaje, lastStageRef.evalData.nivelYPuntaje);
          const { tendenciaDelta, proyeccionSugerida } = computeTrendAndProjection(gradoHitos);
          const puntajeMaximo = getMaxPuntajeFromNiveles(lastStageRef.evalData.nivelYPuntaje);

          builtRows.push({
            rowKey: `${gradoCatKey}__PROMEDIO_GRADO`,
            areaKey: `${catPart || areaNombre}`,
            areaNombre,
            gradoKey: `${catPart || areaNombre}__${gradoLabel}`,
            gradoLabel,
            gradoOrder: Number.isFinite(gradoNum) ? gradoNum : 999,
            seccion: 'Promedio',
            isGradoPromedio: true,
            hitos: gradoHitos,
            tendenciaDelta,
            proyeccionSugerida,
            nivel: nivelInfo.nivel,
            nivelColor: nivelInfo.color,
            puntaje: lastStat.puntaje,
            puntajeMaximo,
            totalEstudiantes: lastStat.totalEstudiantes,
            etapaNombre: lastStageRef.etapa.nombre || 'Última etapa',
            evaluacionNombre: lastStageRef.evalData.nombre || lastStageRef.evalId,
          });
        }

        Array.from(seccionesHitos.entries())
          .sort(([a], [b]) => a.localeCompare(b, 'es'))
          .forEach(([sec, secHitos]) => {
            const secIndices = Object.keys(secHitos).map(Number).sort((a, b) => a - b);
            if (secIndices.length === 0) return;
            const lastIdx = secIndices[secIndices.length - 1];
            const lastStat = secHitos[lastIdx];
            const lastStageRef = validStages.find((s) => s.stageIdx === lastIdx) || refEval;
            const nivelInfo = getNivelFromPuntaje(lastStat.puntaje, lastStageRef.evalData.nivelYPuntaje);
            const { tendenciaDelta, proyeccionSugerida } = computeTrendAndProjection(secHitos);
            const puntajeMaximo = getMaxPuntajeFromNiveles(lastStageRef.evalData.nivelYPuntaje);

            builtRows.push({
              rowKey: `${gradoCatKey}__${sec}`,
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
              puntaje: lastStat.puntaje,
              puntajeMaximo,
              totalEstudiantes: lastStat.totalEstudiantes,
              etapaNombre: lastStageRef.etapa.nombre || 'Última etapa',
              evaluacionNombre: lastStageRef.evalData.nombre || lastStageRef.evalId,
            });
          });

        return builtRows;
      });

      const allBuilt = (await Promise.all(rowPromises)).flat();
      allBuilt.sort((a, b) => {
        const areaCmp = a.areaNombre.localeCompare(b.areaNombre, 'es');
        if (areaCmp !== 0) return areaCmp;
        if (a.gradoOrder !== b.gradoOrder) return a.gradoOrder - b.gradoOrder;
        if (a.isGradoPromedio && !b.isGradoPromedio) return -1;
        if (!a.isGradoPromedio && b.isGradoPromedio) return 1;
        return a.seccion.localeCompare(b.seccion, 'es');
      });

      const orderedHitos = Array.from(globalHitosMap.values()).sort(
        (a, b) => a.index - b.index
      );
      setHitoColumns(orderedHitos);
      setRows(allBuilt);

      // Cargar FODA guardado del director para esta campaña y año
      const fodaDocId = `${currentUserData.dni}_${selectedCampana.id}_${selectedYear}`;
      const fodaSnap = await getDoc(doc(db, 'gestion-estrategica-foda', fodaDocId));
      if (fodaSnap.exists()) {
        const savedRows = (fodaSnap.data().rows || {}) as Record<string, FodaEntry>;
        setFodaValues(savedRows);
        setSavedFodaValues(savedRows);
      } else {
        setFodaValues({});
        setSavedFodaValues({});
      }
    } catch (error) {
      console.error('Error al cargar Matriz FODA:', error);
      toast.error('No se pudieron cargar los resultados de la campaña');
    } finally {
      setLoadingRows(false);
    }
  }, [
    selectedCampana,
    selectedYear,
    currentUserData?.dni,
    currentUserData?.dniDirectorPredecesor,
    getAreaName,
  ]);

  useEffect(() => {
    loadMatrizData();
  }, [loadMatrizData]);

  const areaOptions = useMemo(() => {
    const set = new Set(rows.map((r) => r.areaNombre));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'es'));
  }, [rows]);

  const filteredRows = useMemo(() => {
    if (filterArea === 'all') return rows;
    return rows.filter((r) => r.areaNombre === filterArea);
  }, [rows, filterArea]);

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
    return JSON.stringify(fodaValues) !== JSON.stringify(savedFodaValues);
  }, [fodaValues, savedFodaValues]);

  const handleSaveFoda = async () => {
    if (!currentUserData?.dni || !selectedCampana) return;
    setSaving(true);
    try {
      const fodaDocId = `${currentUserData.dni}_${selectedCampana.id}_${selectedYear}`;
      await setDoc(
        doc(db, 'gestion-estrategica-foda', fodaDocId),
        {
          dniDirector: currentUserData.dni,
          institucion: currentUserData.institucion || '',
          campanaId: selectedCampana.id,
          campanaNombre: selectedCampana.nombre,
          year: selectedYear,
          rows: fodaValues,
          updatedAt: new Date(),
        },
        { merge: true }
      );
      setSavedFodaValues(fodaValues);
      toast.success('¡Matriz FODA guardada exitosamente!');
    } catch (error) {
      console.error('Error al guardar Matriz FODA:', error);
      toast.error('Ocurrió un error al guardar la Matriz FODA');
    } finally {
      setSaving(false);
    }
  };

  const yearOptions = [currentYear, currentYear - 1, currentYear - 2];

  return (
    <>
      <Head>
        <title>Gestión Estratégica (Matriz FODA) | EVA</title>
      </Head>

      <div className="p-4 sm:p-6 max-w-[1600px] mx-auto min-h-screen space-y-6">
        {/* Cabecera */}
        <header className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-200">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
              <RiCompass3Line className="text-2xl" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-extrabold text-slate-900 tracking-tight">
                  Gestión Estratégica — Matriz FODA
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                  Director
                </span>
              </div>
              <p className="text-slate-500 text-sm mt-1">
                {currentUserData?.institucion
                  ? `${currentUserData.institucion} · `
                  : ''}
                Resultados de la última evaluación de etapa y análisis FODA por área, grado y sección.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {hasUnsavedChanges && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
                Cambios sin guardar
              </span>
            )}
            <button
              type="button"
              onClick={loadMatrizData}
              disabled={loadingRows}
              className="min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-sm transition-all inline-flex items-center gap-2 disabled:opacity-50"
            >
              <RiRefreshLine className={loadingRows ? 'animate-spin' : ''} />
              <span>Actualizar</span>
            </button>
            <button
              type="button"
              onClick={handleSaveFoda}
              disabled={saving || rows.length === 0}
              className="min-h-[42px] px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all inline-flex items-center gap-2 shadow-sm hover:shadow active:scale-95"
            >
              {saving ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Guardando...
                </>
              ) : (
                <>
                  <RiSave2Line /> Guardar Matriz FODA
                </>
              )}
            </button>
          </div>
        </header>

        {/* Barra de Filtros: Campaña habilitada, Año y Área */}
        <section className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-end gap-4">
          <div className="flex-1 min-w-[220px]">
            <label
              htmlFor="select-campana-foda"
              className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5"
            >
              Campaña Habilitada
            </label>
            <select
              id="select-campana-foda"
              value={selectedCampanaId}
              onChange={(e) => setSelectedCampanaId(e.target.value)}
              disabled={loadingConfig || campanasHabilitadasParaDirector.length === 0}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/60 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {campanasHabilitadasParaDirector.length === 0 ? (
                <option value="">Sin campañas habilitadas</option>
              ) : (
                campanasHabilitadasParaDirector.map((camp) => (
                  <option key={camp.id} value={camp.id}>
                    {camp.nombre}
                  </option>
                ))
              )}
            </select>
          </div>

          <div className="w-full md:w-40">
            <label
              htmlFor="select-year-foda"
              className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5"
            >
              <span className="inline-flex items-center gap-1">
                <RiCalendarLine /> Año
              </span>
            </label>
            <select
              id="select-year-foda"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/60 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full md:w-64">
            <label
              htmlFor="select-area-foda"
              className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5"
            >
              <span className="inline-flex items-center gap-1">
                <RiFilter3Line /> Filtrar por Área
              </span>
            </label>
            <select
              id="select-area-foda"
              value={filterArea}
              onChange={(e) => setFilterArea(e.target.value)}
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/60 text-sm font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500"
            >
              <option value="all">Todas las áreas ({areaOptions.length})</option>
              {areaOptions.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </select>
          </div>
        </section>

        {/* Contenido Principal: Tabla Matriz FODA */}
        {loadingConfig || loadingRows ? (
          <div className="bg-white p-10 rounded-3xl border border-slate-200/80 shadow-xs space-y-4 animate-pulse">
            <div className="h-6 w-64 bg-slate-200 rounded" />
            <div className="h-48 w-full bg-slate-100 rounded-2xl" />
          </div>
        ) : campanasHabilitadasParaDirector.length === 0 ? (
          <div className="bg-white p-10 rounded-3xl border border-dashed border-slate-300 text-center max-w-xl mx-auto">
            <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
              <RiInformationLine className="text-2xl" />
            </div>
            <h2 className="text-lg font-bold text-slate-800">
              No hay campañas habilitadas
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              El Administrador aún no ha habilitado campañas visibles para Gestión Estratégica. Solicita que las active en Configuración del Sistema.
            </p>
          </div>
        ) : rowsWithSpans.length === 0 ? (
          <div className="bg-white p-10 rounded-3xl border border-dashed border-slate-300 text-center max-w-xl mx-auto">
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
          <section className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="px-5 py-3.5 bg-slate-50/80 border-b border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
              <span>
                Mostrando <strong>{rowsWithSpans.length}</strong>{' '}
                {rowsWithSpans.length === 1 ? 'fila' : 'filas'} ·{' '}
                <strong>{hitoColumns.length}</strong>{' '}
                {hitoColumns.length === 1 ? 'hito' : 'hitos'} en{' '}
                <strong>{selectedCampana?.nombre}</strong>
              </span>

              {/* Toggle de vista: Completa vs Solo Hitos vs Solo FODA */}
              <div className="inline-flex flex-wrap items-center p-1 bg-slate-200/70 rounded-xl gap-1">
                <button
                  type="button"
                  onClick={() => setViewMode('completa')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    viewMode === 'completa'
                      ? 'bg-white text-teal-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <RiTableLine className="text-sm" />
                  <span>Hitos + FODA</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('proyeccion')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    viewMode === 'proyeccion'
                      ? 'bg-white text-teal-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <RiLineChartLine className="text-sm" />
                  <span>Solo Hitos y Proyección</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('foda')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    viewMode === 'foda'
                      ? 'bg-white text-teal-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <RiTableLine className="text-sm" />
                  <span>Solo FODA</span>
                </button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table
                className={`w-full border-collapse text-left ${
                  viewMode === 'completa'
                    ? 'min-w-[1380px]'
                    : viewMode === 'foda'
                      ? 'min-w-[1050px]'
                      : 'min-w-[820px]'
                }`}
              >
                <thead>
                  <tr className="bg-slate-100/90 border-b border-slate-200 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                    <th className="py-3.5 px-4 border-r border-slate-200 w-36">Área</th>
                    <th className="py-3.5 px-3 border-r border-slate-200 text-center w-24">Grado</th>
                    <th className="py-3.5 px-3 border-r border-slate-200 text-center w-24">Sección</th>
                    {viewMode !== 'foda' &&
                      hitoColumns.map((hito) => (
                        <th
                          key={`th-hito-${hito.index}`}
                          className="py-2.5 px-2.5 border-r border-slate-200 text-center min-w-[110px] bg-indigo-50/50 text-indigo-900"
                        >
                          <div className="leading-tight" title={hito.nombre}>
                            {hito.nombre}
                          </div>
                          {hito.mesLabel && (
                            <div className="text-[10px] font-semibold text-indigo-500 mt-0.5">
                              {hito.mesLabel}
                            </div>
                          )}
                        </th>
                      ))}
                    <th className="py-3.5 px-3 border-r border-slate-200 text-center w-32">Últ. Nivel</th>
                    {viewMode !== 'foda' && (
                      <th className="py-3.5 px-3 border-r border-slate-200 text-center w-36 bg-teal-50/70 text-teal-900">
                        Tendencia / Gráfico
                      </th>
                    )}
                    {(viewMode === 'completa' || viewMode === 'foda') && (
                      <>
                        <th className="py-3.5 px-3 border-r border-slate-200 bg-emerald-50/70 text-emerald-800">
                          Fortalezas
                        </th>
                        <th className="py-3.5 px-3 border-r border-slate-200 bg-sky-50/70 text-sky-800">
                          Oportunidades
                        </th>
                        <th className="py-3.5 px-3 border-r border-slate-200 bg-amber-50/70 text-amber-800">
                          Debilidades
                        </th>
                        <th className="py-3.5 px-3 bg-rose-50/70 text-rose-800">
                          Amenazas
                        </th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {rowsWithSpans.map((row) => {
                    const entry = fodaValues[row.rowKey] || EMPTY_FODA;
                    const nivelStyle = resolveNivelStyle(row.nivel, row.nivelColor);

                    return (
                      <tr
                        key={row.rowKey}
                        className={`align-top ${
                          row.isGradoPromedio
                            ? 'bg-indigo-50/40 hover:bg-indigo-50/60'
                            : 'hover:bg-slate-50/50'
                        }`}
                      >
                        {row.showArea && (
                          <td
                            rowSpan={row.areaSpan}
                            className="py-3.5 px-4 border-r border-slate-200 font-bold text-slate-800 bg-slate-50/40 align-middle"
                          >
                            <div>{row.areaNombre}</div>
                            <div className="text-[11px] font-medium text-slate-400 mt-0.5">
                              {row.etapaNombre}
                            </div>
                          </td>
                        )}

                        {row.showGrado && (
                          <td
                            rowSpan={row.gradoSpan}
                            className="py-3.5 px-3 border-r border-slate-200 text-center font-extrabold text-slate-700 bg-white align-middle"
                          >
                            <div>{row.gradoLabel}</div>
                            {row.puntajeMaximo !== null && row.puntajeMaximo !== undefined && (
                              <div className="mt-1 inline-block px-2 py-0.5 rounded-md bg-slate-100 text-[10px] font-bold text-slate-600">
                                Máx: {row.puntajeMaximo}
                              </div>
                            )}
                          </td>
                        )}

                        <td className="py-3.5 px-3 border-r border-slate-200 text-center font-bold text-slate-800 align-middle">
                          {row.isGradoPromedio ? (
                            <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-extrabold uppercase tracking-wide">
                              Promedio
                            </span>
                          ) : (
                            <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-slate-100 text-slate-700 text-xs font-extrabold">
                              {row.seccion}
                            </span>
                          )}
                        </td>

                        {viewMode !== 'foda' &&
                          hitoColumns.map((hito) => {
                            const stat = row.hitos[hito.index];
                            const proyVal = entry.proyeccionesPorHito?.[hito.index] ?? '';
                            return (
                              <td
                                key={`cell-hito-${row.rowKey}-${hito.index}`}
                                className="py-2.5 px-2 border-r border-slate-200 text-center align-middle bg-indigo-50/15"
                              >
                                <div className="space-y-1.5">
                                  {stat ? (
                                    <div>
                                      <div className="text-sm font-extrabold text-slate-900">
                                        {stat.puntaje}
                                      </div>
                                      <div className="text-[10px] text-slate-400">
                                        {stat.totalEstudiantes} est.
                                      </div>
                                    </div>
                                  ) : (
                                    <div className="text-xs text-slate-300 py-1">—</div>
                                  )}
                                  <div className="pt-1 border-t border-slate-200/70">
                                    <input
                                      type="number"
                                      min={0}
                                      value={proyVal}
                                      onChange={(e) =>
                                        handleHitoProyeccionChange(
                                          row.rowKey,
                                          hito.index,
                                          e.target.value
                                        )
                                      }
                                      placeholder="Proy..."
                                      aria-label={`Proyección ${hito.nombre} para ${row.areaNombre} ${row.gradoLabel} ${row.seccion}`}
                                      className="w-20 mx-auto block px-1.5 py-1 rounded-lg border border-teal-200 bg-white text-center text-[11px] font-bold text-teal-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                                    />
                                  </div>
                                </div>
                              </td>
                            );
                          })}

                        <td className="py-3.5 px-3 border-r border-slate-200 text-center align-middle">
                          <span
                            className="inline-block px-2.5 py-1 rounded-full text-xs font-bold border capitalize"
                            style={nivelStyle}
                          >
                            {row.nivel}
                          </span>
                        </td>

                        {viewMode !== 'foda' && (
                          <td className="py-2.5 px-2.5 border-r border-slate-200 text-center align-middle bg-teal-50/20">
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
                              ) : (
                                <span className="text-[11px] text-slate-400">1 hito</span>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setChartRowKey(row.rowKey);
                                  setChartModalOpen(true);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-semibold transition-colors shadow-xs"
                              >
                                <RiLineChartLine className="text-xs" />
                                <span>Gráfico</span>
                              </button>
                            </div>
                          </td>
                        )}

                        {(viewMode === 'completa' || viewMode === 'foda') && (
                          <>
                            <td className="p-2 border-r border-slate-200">
                              <textarea
                                rows={2}
                                value={entry.fortalezas}
                                onChange={(e) =>
                                  handleFodaChange(row.rowKey, 'fortalezas', e.target.value)
                                }
                                placeholder="Fortalezas internas..."
                                className="w-full min-w-[160px] p-2 rounded-xl border border-slate-200 bg-emerald-50/20 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white resize-y"
                              />
                            </td>

                            <td className="p-2 border-r border-slate-200">
                              <textarea
                                rows={2}
                                value={entry.oportunidades}
                                onChange={(e) =>
                                  handleFodaChange(row.rowKey, 'oportunidades', e.target.value)
                                }
                                placeholder="Oportunidades externas..."
                                className="w-full min-w-[160px] p-2 rounded-xl border border-slate-200 bg-sky-50/20 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-500 focus:bg-white resize-y"
                              />
                            </td>

                            <td className="p-2 border-r border-slate-200">
                              <textarea
                                rows={2}
                                value={entry.debilidades}
                                onChange={(e) =>
                                  handleFodaChange(row.rowKey, 'debilidades', e.target.value)
                                }
                                placeholder="Debilidades internas..."
                                className="w-full min-w-[160px] p-2 rounded-xl border border-slate-200 bg-amber-50/20 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white resize-y"
                              />
                            </td>

                            <td className="p-2">
                              <textarea
                                rows={2}
                                value={entry.amenazas}
                                onChange={(e) =>
                                  handleFodaChange(row.rowKey, 'amenazas', e.target.value)
                                }
                                placeholder="Amenazas externas..."
                                className="w-full min-w-[160px] p-2 rounded-xl border border-slate-200 bg-rose-50/20 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500 focus:bg-white resize-y"
                              />
                            </td>
                          </>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>

      <GraficoProyeccionFodaModal
        isOpen={chartModalOpen}
        onClose={() => setChartModalOpen(false)}
        hitoColumns={hitoColumns}
        rows={rows}
        initialRowKey={chartRowKey}
        proyeccionesByRow={proyeccionesByRow}
        campanaNombre={selectedCampana?.nombre}
      />
    </>
  );
};
