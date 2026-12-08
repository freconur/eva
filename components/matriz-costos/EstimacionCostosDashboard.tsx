import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { httpsCallable } from 'firebase/functions';
import { toast } from 'react-toastify';
import {
  MdAnalytics,
  MdBolt,
  MdCheckCircle,
  MdClose,
  MdCloudQueue,
  MdContentCopy,
  MdDownload,
  MdGroups,
  MdInfoOutline,
  MdPictureAsPdf,
  MdRefresh,
  MdSecurity,
  MdTrendingDown,
} from 'react-icons/md';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { functions } from '@/firebase/firebase.config';
import { DEVELOPER_COSTOS_DNI, isDeveloperCostosUser } from '@/features/utils/devCostosAccess';
import {
  calcularEstimacionCostosEvaluacion,
  DEFAULT_ESTIMACION_INPUT,
  ESCALAS_COMPARATIVAS_DEFAULT,
  EstimacionCostosInput,
} from '@/features/utils/estimacionCostosEvaluacion';
import {
  exportarEstimacionCostosExcel,
  exportarEstimacionCostosPDF,
} from '@/features/utils/exportarEstimacionCostos';
import { PADRON_REGIONES_STATIC } from '@/features/utils/padronRegionesStatic';
import modalStyles from './padronModal.module.css';

interface MetricasConsumoReales {
  projectId: string;
  period?: '30d' | 'current_month';
  periodLabel?: string;
  totals: {
    reads: number;
    writes: number;
    deletes: number;
    costReads: number;
    costWrites: number;
    costDeletes: number;
    totalCost: number;
  };
  storage?: {
    firestoreBytes: number;
    firestoreGiB: number;
    firestoreMonthlyCostGrossUSD: number;
    firestoreMonthlyCostNetUSD: number;
    firebaseStorageBytes: number;
    firebaseStorageGiB: number;
    firebaseStorageMonthlyCostUSD: number;
    totalFixedMonthlyCostGrossUSD: number;
    totalFixedMonthlyCostNetUSD: number;
    measuredAt: string | null;
  };
  isMockData?: boolean;
  warning?: string;
}

const ESTUDIANTES_PRESETS = [
  50_000,
  100_000,
  150_000,
  200_000,
  250_000,
  300_000,
  500_000,
  1_000_000,
];
const PREGUNTAS_PRESETS = [
  { label: '15 preg.', value: 15 },
  { label: '20 preg. (Estándar)', value: 20 },
  { label: '28 preg. (Máx.)', value: 28 },
];
const MOMENTOS_PRESETS = [
  { label: '1 prueba', value: 1 },
  { label: '3 progresivas (EDI+EP1+EP2)', value: 3 },
  { label: '4.4 áreas (Secundaria)', value: 4.4 },
];

const fmtInt = (val: number) => new Intl.NumberFormat('es-PE').format(Math.round(val));
const fmtUSD = (val: number) => `$${val.toFixed(2)}`;
const fmtPEN = (val: number) => `S/. ${val.toFixed(2)}`;

export default function EstimacionCostosDashboard() {
  const router = useRouter();
  const { currentUserData } = useGlobalContext();

  const [checkingAuth, setCheckingAuth] = useState(true);
  const [input, setInput] = useState<EstimacionCostosInput>(DEFAULT_ESTIMACION_INPUT);
  const [liveStatus, setLiveStatus] = useState('');

  const [isLoadingMetrics, setIsLoadingMetrics] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [isLoadingTipoCambio, setIsLoadingTipoCambio] = useState(false);
  const [tipoCambioMeta, setTipoCambioMeta] = useState<{
    source: string;
    isFallback: boolean;
  } | null>(null);
  const [metricasReales, setMetricasReales] = useState<MetricasConsumoReales | null>(null);
  const [isPadronOpen, setIsPadronOpen] = useState(false);
  const padronDialogRef = useRef<HTMLDialogElement>(null);

  const hasUserLoaded = Boolean(currentUserData && Object.keys(currentUserData).length > 0);
  const isDevUser = useMemo(() => isDeveloperCostosUser(currentUserData), [currentUserData]);

  useEffect(() => {
    if (hasUserLoaded) {
      setCheckingAuth(false);
      return;
    }
    const timer = setTimeout(() => setCheckingAuth(false), 1200);
    return () => clearTimeout(timer);
  }, [hasUserLoaded]);

  useEffect(() => {
    const dialog = padronDialogRef.current;
    if (!dialog) return;

    if (isPadronOpen) {
      if (typeof dialog.showModal === 'function' && !dialog.open) {
        dialog.showModal();
      } else if (!dialog.hasAttribute('open')) {
        dialog.setAttribute('open', '');
      }
    } else if (dialog.open) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [isPadronOpen]);

  // Fallback de light-dismiss para navegadores sin soporte nativo de <dialog closedby="any">
  useEffect(() => {
    const dialog = padronDialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onPointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };
    const onPointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e)) {
        setIsPadronOpen(false);
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onPointerDown);
    dialog.addEventListener('pointerup', onPointerUp);
    return () => {
      dialog.removeEventListener('pointerdown', onPointerDown);
      dialog.removeEventListener('pointerup', onPointerUp);
    };
  }, [isDevUser, checkingAuth]);

  const resultado = useMemo(() => calcularEstimacionCostosEvaluacion(input), [input]);

  const comparativaEscalas = useMemo(
    () =>
      ESCALAS_COMPARATIVAS_DEFAULT.map((escala) => ({
        escala,
        data: calcularEstimacionCostosEvaluacion({
          ...input,
          estudiantes: escala,
        }),
      })),
    [input]
  );

  const updateField = <K extends keyof EstimacionCostosInput>(
    field: K,
    value: EstimacionCostosInput[K]
  ) => {
    setInput((prev) => ({ ...prev, [field]: value }));
  };

  const handleActualizarTipoCambio = useCallback(async (silent = false) => {
    setIsLoadingTipoCambio(true);
    try {
      const res = await fetch('/api/tipo-cambio');
      if (!res.ok) throw new Error('No se pudo consultar el tipo de cambio');
      const data = await res.json();
      if (typeof data?.rate === 'number' && Number.isFinite(data.rate) && data.rate > 0) {
        setInput((prev) => ({ ...prev, tipoCambio: Number(data.rate.toFixed(2)) }));
        setTipoCambioMeta({
          source: String(data.source || 'API pública'),
          isFallback: Boolean(data.isFallback),
        });
        if (!silent) {
          toast.success(`Tipo de cambio actualizado: S/. ${Number(data.rate).toFixed(2)}`);
          setLiveStatus(`Tipo de cambio actualizado a S/. ${Number(data.rate).toFixed(2)}.`);
        }
      }
    } catch {
      if (!silent) {
        toast.error('No se pudo obtener el tipo de cambio actual');
      }
    } finally {
      setIsLoadingTipoCambio(false);
    }
  }, []);

  useEffect(() => {
    if (!isDevUser || checkingAuth) return;
    handleActualizarTipoCambio(true);
  }, [isDevUser, checkingAuth, handleActualizarTipoCambio]);

  const handleSimularDesdePadron = (cantidad: number, etiqueta: string) => {
    updateField('estudiantes', cantidad);
    setIsPadronOpen(false);
    setLiveStatus(`Simulación actualizada con ${fmtInt(cantidad)} estudiantes (${etiqueta}).`);
    toast.success(`Simulando ${fmtInt(cantidad)} estudiantes (${etiqueta})`);
  };

  const handleExportar = async (formato: 'pdf' | 'excel') => {
    if (isExporting) return;
    setIsExporting(true);
    try {
      const payload = { input, resultado, comparativaEscalas };
      if (formato === 'pdf') {
        exportarEstimacionCostosPDF(payload);
        toast.success('Informe de estimación exportado a PDF');
        setLiveStatus('Informe de estimación exportado a PDF.');
      } else {
        exportarEstimacionCostosExcel(payload);
        toast.success('Datos de estimación exportados a Excel');
        setLiveStatus('Datos de estimación exportados a Excel.');
      }
    } catch (error: any) {
      toast.error(error?.message || 'Error al exportar la estimación');
      setLiveStatus('Error al exportar la estimación.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyResumen = async () => {
    const lines = [
      `Estimación de Costos Cloud - Sistema EVA (Sin IGV)`,
      `• Estudiantes convocados: ${fmtInt(resultado.estudiantesConvocados)} (Asistencia: ${input.asistenciaPct}%)`,
      `• Momentos/Áreas por estudiante: ${input.momentosOAreas} -> Exámenes rendidos: ${fmtInt(resultado.examenesRendidos)}`,
      `• Preguntas por prueba: ${input.preguntas} | Tipo de cambio: S/. ${input.tipoCambio.toFixed(2)}`,
      `• Campaña Actual (${resultado.actual.escriturasPorExamen} escrituras/examen): ${fmtUSD(resultado.actual.totalUSD)} USD (${fmtPEN(resultado.actual.totalPEN)})`,
      `• Total Mensual Plataforma (Campaña + Base fija ${fmtPEN(resultado.proyeccionMensual.baseFijaMensualPEN)} + ${resultado.proyeccionMensual.margenRecurrentePct}% uso recurrente): ${fmtUSD(resultado.proyeccionMensual.totalMensualActualUSD)} USD (${fmtPEN(resultado.proyeccionMensual.totalMensualActualPEN)})`,
      `• Con Optimización Fase 1 (campaña): ${fmtUSD(resultado.optimizado.totalUSD)} USD (${fmtPEN(resultado.optimizado.totalPEN)})`,
      `• Ahorro proyectado en campaña: ${resultado.ahorroPorcentaje.toFixed(1)}% (${fmtPEN(resultado.ahorroPEN)})`,
    ].join('\n');

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(lines);
        toast.success('Resumen de estimación copiado al portapapeles');
        setLiveStatus('Resumen de estimación copiado al portapapeles.');
      } else {
        toast.info('Portapapeles no disponible en este navegador');
      }
    } catch {
      toast.error('No se pudo copiar el resumen al portapapeles');
    }
  };

  const handleCargarMetricasReales = async () => {
    if (isLoadingMetrics) return;
    setIsLoadingMetrics(true);
    try {
      const fn = httpsCallable<{ period: 'current_month' }, MetricasConsumoReales>(
        functions,
        'obtenerMetricasConsumo'
      );
      const response = await fn({ period: 'current_month' });
      setMetricasReales(response.data);
      setLiveStatus('Métricas reales del mes actual actualizadas.');
      if (response.data?.isMockData) {
        toast.info('Mostrando métricas simuladas (modo emulador/fallback)');
      } else {
        toast.success('Métricas reales del mes actual cargadas correctamente');
      }
    } catch (error: any) {
      toast.error(error?.message || 'Error al consultar métricas de consumo en GCP');
      setLiveStatus('Error al consultar las métricas reales de consumo.');
    } finally {
      setIsLoadingMetrics(false);
    }
  };

  if (checkingAuth) {
    return (
      <main className="min-h-screen bg-slate-50/50 p-4 md:p-8 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3 text-slate-500">
          <MdRefresh className="w-8 h-8 animate-spin text-blue-600" aria-hidden="true" />
          <p className="text-sm font-medium">Verificando credenciales de desarrollador...</p>
        </div>
      </main>
    );
  }

  if (!isDevUser) {
    return (
      <main className="min-h-[80vh] flex flex-col items-center justify-center p-6 text-center">
        <div className="w-16 h-16 bg-rose-100 text-rose-600 rounded-full flex items-center justify-center mb-4 shadow-sm">
          <MdSecurity size={32} aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-slate-900 mb-2">Acceso Restringido</h1>
        <p className="text-sm text-slate-600 max-w-md mb-6">
          Esta vista está reservada exclusivamente para el desarrollador principal (DNI:{' '}
          {DEVELOPER_COSTOS_DNI} con rol 4).
        </p>
        <button
          type="button"
          onClick={() => router.push('/admin/evaluaciones')}
          className="min-h-[44px] px-4 py-2.5 text-sm font-semibold text-white bg-slate-800 hover:bg-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 focus-visible:ring-offset-2 rounded-lg transition"
        >
          Volver al Portal
        </button>
      </main>
    );
  }

  const sliderProgressPct = Math.min(
    100,
    Math.max(0, ((Math.min(1_000_000, Math.max(10_000, input.estudiantes)) - 10_000) / (1_000_000 - 10_000)) * 100)
  );

  return (
    <main className="min-h-screen bg-slate-50/50 p-4 md:p-8 space-y-6">
      <div aria-live="polite" className="sr-only">
        {liveStatus}
      </div>

      {/* Cabecera */}
      <header className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider bg-blue-100 text-blue-700 rounded-md">
              Dev Tool
            </span>
            <span className="text-xs font-medium text-slate-500">
              Acceso exclusivo DNI: {DEVELOPER_COSTOS_DNI}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mt-1.5">
            Estimación de Costos en la Nube
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Simulador interno de consumo en Firebase / Google Cloud Platform por cantidad de
            estudiantes evaluados.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            prefetch={false}
            href="/admin/matriz-costos"
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-xl transition focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-2"
          >
            Ir a Matriz de Costos
          </Link>

          <button
            type="button"
            onClick={() => setIsPadronOpen(true)}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-indigo-800 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-xl transition shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
          >
            <MdGroups className="w-4 h-4" aria-hidden="true" />
            <span>Padrón por UGEL ({PADRON_REGIONES_STATIC.fechaCenso})</span>
          </button>

          <button
            type="button"
            onClick={handleCopyResumen}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-300 rounded-xl transition shadow-2xs focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            <MdContentCopy className="w-4 h-4" aria-hidden="true" />
            <span>Copiar Resumen</span>
          </button>

          <button
            type="button"
            onClick={() => handleExportar('pdf')}
            disabled={isExporting}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-xl transition shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 focus-visible:ring-offset-2"
          >
            <MdPictureAsPdf className="w-4 h-4" aria-hidden="true" />
            <span>Exportar PDF</span>
          </button>

          <button
            type="button"
            onClick={() => handleExportar('excel')}
            disabled={isExporting}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-xl transition shadow-2xs disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2"
          >
            <MdDownload className="w-4 h-4" aria-hidden="true" />
            <span>Exportar Excel</span>
          </button>

          <button
            type="button"
            onClick={handleCargarMetricasReales}
            disabled={isLoadingMetrics}
            className="min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-xl transition shadow-sm disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
          >
            {isLoadingMetrics ? (
              <MdRefresh className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <MdCloudQueue className="w-4 h-4" aria-hidden="true" />
            )}
            <span>{isLoadingMetrics ? 'Consultando GCP...' : 'Cruce Consumo Real (Mes actual)'}</span>
          </button>
        </div>
      </header>

      {/* Panel principal: Formulario de simulación + Tarjetas resumen */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6" aria-label="Simulador de costos">
        {/* Formulario de parámetros */}
        <form
          onSubmit={(e) => e.preventDefault()}
          aria-labelledby="params-heading"
          className="xl:col-span-5 bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-5"
        >
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <h2 id="params-heading" className="text-lg font-semibold text-slate-900">
              Parámetros de Simulación
            </h2>
            <button
              type="button"
              onClick={() => setInput(DEFAULT_ESTIMACION_INPUT)}
              className="text-xs font-semibold text-blue-600 hover:text-blue-700 px-2.5 py-1.5 rounded-lg hover:bg-blue-50 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              Restablecer
            </button>
          </div>

          {/* Estudiantes */}
          <fieldset className="space-y-3">
            <legend className="text-sm font-semibold text-slate-800">
              Volumen de Estudiantes
            </legend>

            <div className="flex flex-wrap gap-2" role="group" aria-label="Volúmenes predefinidos">
              {ESTUDIANTES_PRESETS.map((preset) => {
                const active = input.estudiantes === preset;
                return (
                  <button
                    key={preset}
                    type="button"
                    aria-pressed={active}
                    onClick={() => updateField('estudiantes', preset)}
                    className={`min-h-[36px] px-3 py-1.5 text-xs font-semibold rounded-lg border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      active
                        ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {fmtInt(preset)}
                  </button>
                );
              })}
            </div>

            <div className="space-y-2">
              <label
                htmlFor="input-estudiantes"
                className="block text-xs font-medium text-slate-700"
              >
                Cantidad exacta de estudiantes convocados
              </label>
              <input
                id="input-estudiantes"
                name="estudiantes"
                type="number"
                min={0}
                max={5000000}
                step={1000}
                inputMode="numeric"
                value={input.estudiantes}
                onChange={(e) => updateField('estudiantes', Math.max(0, Number(e.target.value) || 0))}
                aria-describedby="estudiantes-hint"
                className="w-full min-h-[44px] px-3.5 py-2 text-base font-semibold text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              />
              <p id="estudiantes-hint" className="text-xs text-slate-500">
                Desliza para simular entre 10,000 y 1,000,000 de alumnos o ingresa una cifra mayor arriba.
              </p>
              <label htmlFor="slider-estudiantes" className="sr-only">
                Control deslizante de estudiantes convocados
              </label>
              <input
                id="slider-estudiantes"
                type="range"
                min={10_000}
                max={1_000_000}
                step={10_000}
                value={Math.min(1_000_000, Math.max(10_000, input.estudiantes))}
                aria-valuetext={`${fmtInt(input.estudiantes)} estudiantes`}
                onChange={(e) => updateField('estudiantes', Number(e.target.value))}
                style={{
                  background: `linear-gradient(to right, #2563eb ${sliderProgressPct}%, #e2e8f0 ${sliderProgressPct}%)`,
                }}
                className="w-full h-2 rounded-full accent-blue-600 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              />
            </div>
          </fieldset>

          {/* Preguntas y Momentos */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <label htmlFor="input-preguntas" className="block text-sm font-semibold text-slate-800">
                Preguntas por prueba
              </label>
              <input
                id="input-preguntas"
                name="preguntas"
                type="number"
                min={1}
                max={100}
                inputMode="numeric"
                value={input.preguntas}
                onChange={(e) =>
                  updateField('preguntas', Math.min(100, Math.max(1, Number(e.target.value) || 1)))
                }
                aria-describedby="preguntas-hint"
                className="w-full min-h-[44px] px-3 py-2 text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {PREGUNTAS_PRESETS.map((p) => (
                  <button
                    key={p.value}
                    type="button"
                    aria-pressed={input.preguntas === p.value}
                    onClick={() => updateField('preguntas', p.value)}
                    className={`px-2 py-1 text-xs font-medium rounded-md border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      input.preguntas === p.value
                        ? 'bg-blue-50 text-blue-700 border-blue-300'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <p id="preguntas-hint" className="text-xs text-slate-500">
                Genera {5 + 3 * input.preguntas} escrituras/examen en flujo actual.
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="input-momentos" className="block text-sm font-semibold text-slate-800">
                Pruebas por estudiante
              </label>
              <input
                id="input-momentos"
                name="momentosOAreas"
                type="number"
                min={0.1}
                max={20}
                step={0.1}
                inputMode="decimal"
                value={input.momentosOAreas}
                onChange={(e) =>
                  updateField('momentosOAreas', Math.max(0.1, Number(e.target.value) || 1))
                }
                aria-describedby="momentos-hint"
                className="w-full min-h-[44px] px-3 py-2 text-sm font-semibold text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              />
              <div className="flex flex-wrap gap-1.5">
                {MOMENTOS_PRESETS.map((m) => (
                  <button
                    key={m.value}
                    type="button"
                    aria-pressed={input.momentosOAreas === m.value}
                    onClick={() => updateField('momentosOAreas', m.value)}
                    className={`px-2 py-1 text-xs font-medium rounded-md border transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                      input.momentosOAreas === m.value
                        ? 'bg-blue-50 text-blue-700 border-blue-300'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p id="momentos-hint" className="text-xs text-slate-500">
                Útil para múltiples cortes progresivos o áreas en secundaria.
              </p>
            </div>
          </div>

          {/* Asistencia, Docentes, Tipo de cambio y Free Tier */}
          <fieldset className="space-y-4 pt-2 border-t border-slate-100">
            <legend className="text-sm font-semibold text-slate-800">
              Ajustes Operativos y Financieros
            </legend>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="slider-asistencia" className="text-xs font-medium text-slate-700">
                  Asistencia / Cobertura esperada
                </label>
                <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
                  {input.asistenciaPct}% ({fmtInt(resultado.estudiantesEfectivos)} alumnos)
                </span>
              </div>
              <input
                id="slider-asistencia"
                name="asistenciaPct"
                type="range"
                min={10}
                max={100}
                step={5}
                value={input.asistenciaPct}
                aria-valuetext={`${input.asistenciaPct} por ciento`}
                onChange={(e) => updateField('asistenciaPct', Number(e.target.value))}
                className="w-full h-2 bg-slate-200 rounded-full accent-blue-600 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="input-docentes" className="block text-xs font-medium text-slate-700">
                  Exámenes por docente (aula)
                </label>
                <input
                  id="input-docentes"
                  name="alumnosPorDocente"
                  type="number"
                  min={1}
                  max={500}
                  value={input.alumnosPorDocente}
                  onChange={(e) =>
                    updateField('alumnosPorDocente', Math.max(1, Number(e.target.value) || 25))
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="input-catalogo" className="block text-xs font-medium text-slate-700">
                  Catálogo inicial (eval. + cat.)
                </label>
                <input
                  id="input-catalogo"
                  name="catalogoDocsPorDocente"
                  type="number"
                  min={0}
                  max={500}
                  value={input.catalogoDocsPorDocente ?? 40}
                  onChange={(e) =>
                    updateField(
                      'catalogoDocsPorDocente',
                      Math.max(0, Number(e.target.value) || 0)
                    )
                  }
                  className="w-full min-h-[42px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-1">
                  <label htmlFor="input-tc" className="block text-xs font-medium text-slate-700">
                    Tipo de cambio (S/ por USD)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleActualizarTipoCambio(false)}
                    disabled={isLoadingTipoCambio}
                    aria-label="Actualizar tipo de cambio actual del dólar"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                  >
                    <MdRefresh
                      className={`w-3.5 h-3.5 ${isLoadingTipoCambio ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>{isLoadingTipoCambio ? 'Buscando...' : 'Actual'}</span>
                  </button>
                </div>
                <input
                  id="input-tc"
                  name="tipoCambio"
                  type="number"
                  min={1}
                  max={10}
                  step={0.01}
                  value={input.tipoCambio}
                  onChange={(e) =>
                    updateField('tipoCambio', Math.max(0.1, Number(e.target.value) || 3.5))
                  }
                  aria-describedby="tc-hint"
                  className="w-full min-h-[42px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                />
                {tipoCambioMeta && (
                  <p id="tc-hint" className="text-xs text-slate-500">
                    {tipoCambioMeta.isFallback
                      ? 'Valor referencial (sin conexión API)'
                      : `Fuente: ${tipoCambioMeta.source}`}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="input-base-fija" className="block text-xs font-medium text-slate-700">
                  Base fija mensual BD (USD, sin IGV)
                </label>
                <input
                  id="input-base-fija"
                  name="baseFijaMensualUSD"
                  type="number"
                  min={0}
                  max={500}
                  step={0.1}
                  value={input.baseFijaMensualUSD ?? 3.5}
                  onChange={(e) =>
                    updateField('baseFijaMensualUSD', Math.max(0, Number(e.target.value) || 0))
                  }
                  aria-describedby="base-fija-hint"
                  className="w-full min-h-[42px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                />
                <p id="base-fija-hint" className="text-xs text-slate-500">
                  Almacenamiento histórico acumulado (~{fmtPEN(resultado.proyeccionMensual.baseFijaMensualPEN)}/mes).
                </p>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="input-recurrente" className="block text-xs font-medium text-slate-700">
                  Uso recurrente y reportes (%)
                </label>
                <input
                  id="input-recurrente"
                  name="margenRecurrentePct"
                  type="number"
                  min={0}
                  max={200}
                  step={5}
                  value={input.margenRecurrentePct ?? 30}
                  onChange={(e) =>
                    updateField(
                      'margenRecurrentePct',
                      Math.min(200, Math.max(0, Number(e.target.value) || 0))
                    )
                  }
                  aria-describedby="recurrente-hint"
                  className="w-full min-h-[42px] px-3 py-2 text-sm text-slate-900 bg-white border border-slate-300 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                />
                <p id="recurrente-hint" className="text-xs text-slate-500">
                  Lecturas de reportes, directores y navegación (+{fmtPEN(resultado.proyeccionMensual.adicionalRecurrentePEN)}).
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 pt-1">
              <input
                id="check-freetier"
                name="incluirFreeTier"
                type="checkbox"
                checked={input.incluirFreeTier}
                onChange={(e) => updateField('incluirFreeTier', e.target.checked)}
                className="mt-0.5 w-4 h-4 rounded border-slate-300 text-blue-600 accent-blue-600 focus-visible:ring-2 focus-visible:ring-blue-500"
              />
              <label htmlFor="check-freetier" className="text-xs text-slate-700 cursor-pointer">
                <span className="font-semibold text-slate-800 block">
                  Descontar cuota gratuita mensual (1 mes)
                </span>
                Si está desmarcado, calcula el <strong>techo bruto</strong> sin Free Tier (recomendado
                para presupuestar).
              </label>
            </div>
          </fieldset>
        </form>

        {/* Resultados Principales */}
        <div className="xl:col-span-7 space-y-6">
          {/* KPIs Comparativos */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Tarjeta Flujo Actual */}
            <article className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">
                    <MdAnalytics className="w-3.5 h-3.5" aria-hidden="true" />
                    Arquitectura Actual
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {resultado.actual.escriturasPorExamen} escrituras / examen
                  </span>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-medium text-slate-500">Costo campaña de evaluación (sin IGV)</p>
                  <div className="flex items-baseline gap-2.5 mt-1">
                    <span className="text-3xl font-black text-slate-900">
                      {fmtPEN(resultado.actual.totalPEN)}
                    </span>
                    <span className="text-sm font-semibold text-slate-600">
                      ({fmtUSD(resultado.actual.totalUSD)} USD)
                    </span>
                  </div>
                </div>

                <div className="mt-3 p-3 rounded-xl bg-blue-50/80 border border-blue-200">
                  <p className="text-xs font-semibold text-blue-800">
                    Proyección mensual plataforma (sin IGV)
                  </p>
                  <div className="flex items-baseline gap-2 mt-0.5">
                    <span className="text-xl font-black text-blue-950">
                      {fmtPEN(resultado.proyeccionMensual.totalMensualActualPEN)}
                    </span>
                    <span className="text-xs font-semibold text-blue-700">
                      ({fmtUSD(resultado.proyeccionMensual.totalMensualActualUSD)} USD)
                    </span>
                  </div>
                  <p className="text-xs text-blue-700 mt-0.5">
                    Campaña + base fija ({fmtPEN(resultado.proyeccionMensual.baseFijaMensualPEN)}) +{' '}
                    {resultado.proyeccionMensual.margenRecurrentePct}% reportes/uso recurrente
                  </p>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100 text-xs">
                <div>
                  <dt className="text-slate-500">Exámenes rendidos</dt>
                  <dd className="font-bold text-slate-800 mt-0.5">
                    {fmtInt(resultado.examenesRendidos)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Costo c/ 1,000 exámenes</dt>
                  <dd className="font-bold text-slate-800 mt-0.5">
                    {fmtPEN(resultado.actual.costoPorMilPEN)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Total escrituras</dt>
                  <dd className="font-bold text-slate-800 mt-0.5">
                    {fmtInt(resultado.actual.totalEscrituras)}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Total lecturas</dt>
                  <dd className="font-bold text-slate-800 mt-0.5">
                    {fmtInt(resultado.actual.totalLecturas)}
                  </dd>
                </div>
              </dl>
            </article>

            {/* Tarjeta Optimizado Fase 1 */}
            <article className="bg-gradient-to-br from-emerald-50/80 to-white p-5 sm:p-6 rounded-2xl shadow-sm border border-emerald-200 flex flex-col justify-between space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 border border-emerald-200 px-2.5 py-1 rounded-md">
                    <MdBolt className="w-3.5 h-3.5" aria-hidden="true" />
                    Optimizado (Fase 1)
                  </span>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md">
                    -{resultado.ahorroPorcentaje.toFixed(1)}% costo
                  </span>
                </div>

                <div className="mt-4">
                  <p className="text-xs font-medium text-emerald-800">Con consolidado sin shards por pregunta</p>
                  <div className="flex items-baseline gap-2.5 mt-1">
                    <span className="text-3xl font-black text-emerald-950">
                      {fmtPEN(resultado.optimizado.totalPEN)}
                    </span>
                    <span className="text-sm font-semibold text-emerald-700">
                      ({fmtUSD(resultado.optimizado.totalUSD)} USD)
                    </span>
                  </div>
                </div>
              </div>

              <dl className="grid grid-cols-2 gap-3 pt-4 border-t border-emerald-100 text-xs">
                <div>
                  <dt className="text-emerald-700">Ahorro estimado</dt>
                  <dd className="font-bold text-emerald-900 mt-0.5 inline-flex items-center gap-1">
                    <MdTrendingDown className="w-3.5 h-3.5" aria-hidden="true" />
                    {fmtPEN(resultado.ahorroPEN)}
                  </dd>
                </div>
                <div>
                  <dt className="text-emerald-700">Costo c/ 1,000 exámenes</dt>
                  <dd className="font-bold text-emerald-900 mt-0.5">
                    {fmtPEN(resultado.optimizado.costoPorMilPEN)}
                  </dd>
                </div>
                <div>
                  <dt className="text-emerald-700">Total escrituras</dt>
                  <dd className="font-bold text-emerald-900 mt-0.5">
                    {fmtInt(resultado.optimizado.totalEscrituras)}
                  </dd>
                </div>
                <div>
                  <dt className="text-emerald-700">Docentes estimados</dt>
                  <dd className="font-bold text-emerald-900 mt-0.5">
                    {fmtInt(resultado.docentesEstimados)}
                  </dd>
                </div>
              </dl>
            </article>
          </div>

          {/* Desglose Técnico por Servicio */}
          <div className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h2 id="desglose-heading" className="text-lg font-semibold text-slate-900">
                Desglose por Servicio GCP
              </h2>
              <span className="text-xs text-slate-500">
                Tarifario Blaze (Firestore Multi-región + Functions v2)
              </span>
            </div>

            <div
              tabIndex={0}
              role="region"
              aria-labelledby="desglose-heading"
              className="overflow-x-auto rounded-xl border border-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <table className="w-full text-left border-collapse text-sm">
                <caption className="sr-only">
                  Desglose de consumo y costo por servicio de Google Cloud Platform
                </caption>
                <thead className="bg-slate-50 text-slate-700 text-xs uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th scope="col" className="py-3 px-4 font-semibold">
                      Servicio
                    </th>
                    <th scope="col" className="py-3 px-4 font-semibold">
                      Consumo (Actual)
                    </th>
                    <th scope="col" className="py-3 px-4 font-semibold text-right">
                      Actual (USD / PEN)
                    </th>
                    <th scope="col" className="py-3 px-4 font-semibold text-right">
                      Optimizado (USD / PEN)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <th scope="row" className="py-3 px-4 font-semibold text-slate-900">
                      Firestore Escrituras
                    </th>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {fmtInt(resultado.actual.totalEscrituras)} ops ({resultado.actual.escriturasPorExamen}/ex.)
                    </td>
                    <td className="py-3 px-4 text-right font-medium">
                      {fmtUSD(resultado.actual.costoEscriturasUSD)}{' '}
                      <span className="text-xs text-slate-500">
                        ({fmtPEN(resultado.actual.costoEscriturasUSD * input.tipoCambio)})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-emerald-700">
                      {fmtUSD(resultado.optimizado.costoEscriturasUSD)}{' '}
                      <span className="text-xs text-emerald-600">
                        ({fmtPEN(resultado.optimizado.costoEscriturasUSD * input.tipoCambio)})
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 px-4 font-semibold text-slate-900">
                      Firestore Lecturas
                    </th>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {fmtInt(resultado.actual.totalLecturas)} ops (
                      {resultado.actual.lecturasEntradaDocente}/docente al entrar +{' '}
                      {resultado.actual.lecturasRecurrentesPorExamen}/ex. con listener)
                    </td>
                    <td className="py-3 px-4 text-right font-medium">
                      {fmtUSD(resultado.actual.costoLecturasUSD)}{' '}
                      <span className="text-xs text-slate-500">
                        ({fmtPEN(resultado.actual.costoLecturasUSD * input.tipoCambio)})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-emerald-700">
                      {fmtUSD(resultado.optimizado.costoLecturasUSD)}{' '}
                      <span className="text-xs text-emerald-600">
                        ({fmtPEN(resultado.optimizado.costoLecturasUSD * input.tipoCambio)})
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 px-4 font-semibold text-slate-900">
                      Almacenamiento Firestore (mes)
                    </th>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {resultado.actual.almacenamientoGB.toFixed(2)} GB nuevos (~17 KB/ex.)
                    </td>
                    <td className="py-3 px-4 text-right font-medium">
                      {fmtUSD(resultado.actual.costoAlmacenamientoMensualUSD)}{' '}
                      <span className="text-xs text-slate-500">
                        ({fmtPEN(resultado.actual.costoAlmacenamientoMensualUSD * input.tipoCambio)})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-emerald-700">
                      {fmtUSD(resultado.optimizado.costoAlmacenamientoMensualUSD)}{' '}
                      <span className="text-xs text-emerald-600">
                        ({fmtPEN(resultado.optimizado.costoAlmacenamientoMensualUSD * input.tipoCambio)})
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 px-4 font-semibold text-slate-900">
                      Cloud Functions v2 (CPU/RAM)
                    </th>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {fmtInt(resultado.examenesRendidos)} invocaciones (256MiB)
                    </td>
                    <td className="py-3 px-4 text-right font-medium">
                      {fmtUSD(resultado.actual.costoCloudFunctionsUSD)}{' '}
                      <span className="text-xs text-slate-500">
                        ({fmtPEN(resultado.actual.costoCloudFunctionsUSD * input.tipoCambio)})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-emerald-700">
                      {fmtUSD(resultado.optimizado.costoCloudFunctionsUSD)}{' '}
                      <span className="text-xs text-emerald-600">
                        ({fmtPEN(resultado.optimizado.costoCloudFunctionsUSD * input.tipoCambio)})
                      </span>
                    </td>
                  </tr>
                  <tr>
                    <th scope="row" className="py-3 px-4 font-semibold text-slate-900">
                      Transferencia de Red (Egress)
                    </th>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      {resultado.actual.egressGB.toFixed(2)} GB salientes
                    </td>
                    <td className="py-3 px-4 text-right font-medium">
                      {fmtUSD(resultado.actual.costoEgressUSD)}{' '}
                      <span className="text-xs text-slate-500">
                        ({fmtPEN(resultado.actual.costoEgressUSD * input.tipoCambio)})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-emerald-700">
                      {fmtUSD(resultado.optimizado.costoEgressUSD)}{' '}
                      <span className="text-xs text-emerald-600">
                        ({fmtPEN(resultado.optimizado.costoEgressUSD * input.tipoCambio)})
                      </span>
                    </td>
                  </tr>
                </tbody>
                <tfoot className="bg-slate-50 border-t border-slate-200 text-slate-900">
                  <tr className="font-semibold">
                    <th scope="row" className="py-2.5 px-4">
                      SUBTOTAL CAMPAÑA (EVALUACIÓN)
                    </th>
                    <td className="py-2.5 px-4 text-xs font-medium text-slate-600">
                      {fmtInt(resultado.examenesRendidos)} exámenes (sin IGV)
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      {fmtUSD(resultado.actual.totalUSD)} ({fmtPEN(resultado.actual.totalPEN)})
                    </td>
                    <td className="py-2.5 px-4 text-right text-emerald-800">
                      {fmtUSD(resultado.optimizado.totalUSD)} ({fmtPEN(resultado.optimizado.totalPEN)})
                    </td>
                  </tr>
                  <tr className="text-xs text-slate-600 border-t border-slate-200/70">
                    <th scope="row" className="py-2 px-4 font-medium">
                      + Base fija mensual BD (Storage histórico)
                    </th>
                    <td className="py-2 px-4">Almacenamiento histórico acumulado</td>
                    <td className="py-2 px-4 text-right">
                      {fmtUSD(resultado.proyeccionMensual.baseFijaMensualUSD)} (
                      {fmtPEN(resultado.proyeccionMensual.baseFijaMensualPEN)})
                    </td>
                    <td className="py-2 px-4 text-right text-emerald-700">
                      {fmtUSD(resultado.proyeccionMensual.baseFijaMensualUSD)} (
                      {fmtPEN(resultado.proyeccionMensual.baseFijaMensualPEN)})
                    </td>
                  </tr>
                  <tr className="text-xs text-slate-600 border-t border-slate-200/70">
                    <th scope="row" className="py-2 px-4 font-medium">
                      + Uso recurrente y reportes (+{resultado.proyeccionMensual.margenRecurrentePct}%)
                    </th>
                    <td className="py-2 px-4">Reportes, consultas directores y navegación</td>
                    <td className="py-2 px-4 text-right">
                      {fmtUSD(resultado.proyeccionMensual.adicionalRecurrenteUSD)} (
                      {fmtPEN(resultado.proyeccionMensual.adicionalRecurrentePEN)})
                    </td>
                    <td className="py-2 px-4 text-right text-emerald-700">
                      {fmtUSD(
                        resultado.optimizado.totalUSD *
                          (resultado.proyeccionMensual.margenRecurrentePct / 100)
                      )}{' '}
                      (
                      {fmtPEN(
                        resultado.optimizado.totalPEN *
                          (resultado.proyeccionMensual.margenRecurrentePct / 100)
                      )}
                      )
                    </td>
                  </tr>
                  <tr className="bg-blue-50/70 border-t border-blue-200 font-bold text-blue-950">
                    <th scope="row" className="py-3 px-4">
                      TOTAL MENSUAL PLATAFORMA (SIN IGV)
                    </th>
                    <td className="py-3 px-4 text-xs font-medium text-blue-800">
                      Campaña + Base fija + Uso recurrente
                    </td>
                    <td className="py-3 px-4 text-right">
                      {fmtUSD(resultado.proyeccionMensual.totalMensualActualUSD)} (
                      {fmtPEN(resultado.proyeccionMensual.totalMensualActualPEN)})
                    </td>
                    <td className="py-3 px-4 text-right text-emerald-800">
                      {fmtUSD(resultado.proyeccionMensual.totalMensualOptimizadoUSD)} (
                      {fmtPEN(resultado.proyeccionMensual.totalMensualOptimizadoPEN)})
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* Panel de Métricas Reales (si se consultó Cloud Monitoring) */}
      {metricasReales && (
        <section
          aria-labelledby="metricas-reales-heading"
          className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-blue-200 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <MdCheckCircle className="w-5 h-5 text-blue-600" aria-hidden="true" />
              <h2 id="metricas-reales-heading" className="text-lg font-semibold text-slate-900">
                Consumo Real en Firestore ({metricasReales.periodLabel || 'Mes actual'} —{' '}
                {metricasReales.projectId})
              </h2>
            </div>
            {metricasReales.isMockData && (
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-amber-100 text-amber-800">
                Datos simulados (Emulador / Fallback)
              </span>
            )}
          </div>

          {metricasReales.warning && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
              {metricasReales.warning}
            </p>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <dt className="text-xs text-slate-500">Lecturas (Mes actual)</dt>
              <dd className="text-lg font-bold text-slate-900 mt-1">
                {fmtInt(metricasReales.totals.reads)}
              </dd>
              <dd className="text-xs text-slate-600">
                {fmtUSD(metricasReales.totals.costReads)} ({fmtPEN(metricasReales.totals.costReads * input.tipoCambio)})
              </dd>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <dt className="text-xs text-slate-500">Escrituras (Mes actual)</dt>
              <dd className="text-lg font-bold text-slate-900 mt-1">
                {fmtInt(metricasReales.totals.writes)}
              </dd>
              <dd className="text-xs text-slate-600">
                {fmtUSD(metricasReales.totals.costWrites)} ({fmtPEN(metricasReales.totals.costWrites * input.tipoCambio)})
              </dd>
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
              <dt className="text-xs text-slate-500">Eliminaciones (Mes actual)</dt>
              <dd className="text-lg font-bold text-slate-900 mt-1">
                {fmtInt(metricasReales.totals.deletes)}
              </dd>
              <dd className="text-xs text-slate-600">
                {fmtUSD(metricasReales.totals.costDeletes)} ({fmtPEN(metricasReales.totals.costDeletes * input.tipoCambio)})
              </dd>
            </div>
            <div className="p-4 rounded-xl bg-blue-50 border border-blue-200">
              <dt className="text-xs font-semibold text-blue-700">Costo Operaciones (Mes actual)</dt>
              <dd className="text-lg font-black text-blue-950 mt-1">
                {fmtPEN(metricasReales.totals.totalCost * input.tipoCambio)}
              </dd>
              <dd className="text-xs text-blue-700">
                {fmtUSD(metricasReales.totals.totalCost)} USD (sin storage histórico)
              </dd>
            </div>
          </dl>

          {metricasReales.storage && (
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-800">
                  Almacenamiento Actual y Costo Fijo Mensual (0 lecturas Firestore)
                </h3>
                {metricasReales.storage.measuredAt && (
                  <span className="text-xs text-slate-500">
                    Medido: {new Date(metricasReales.storage.measuredAt).toLocaleString('es-PE')}
                  </span>
                )}
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="p-4 rounded-xl bg-indigo-50/70 border border-indigo-200">
                  <dt className="text-xs font-semibold text-indigo-700">
                    Peso BD Firestore (Datos + Índices)
                  </dt>
                  <dd className="text-xl font-black text-indigo-950 mt-1">
                    {metricasReales.storage.firestoreGiB.toFixed(2)} GiB
                  </dd>
                  <dd className="text-xs text-indigo-700 mt-0.5">
                    Fijo mensual:{' '}
                    <strong>
                      {fmtPEN(metricasReales.storage.firestoreMonthlyCostNetUSD * input.tipoCambio)}
                    </strong>{' '}
                    neto / {fmtPEN(metricasReales.storage.firestoreMonthlyCostGrossUSD * input.tipoCambio)} bruto
                  </dd>
                </div>

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                  <dt className="text-xs text-slate-500">Peso Firebase Storage (Archivos)</dt>
                  <dd className="text-xl font-bold text-slate-900 mt-1">
                    {metricasReales.storage.firebaseStorageGiB >= 1
                      ? `${metricasReales.storage.firebaseStorageGiB.toFixed(2)} GiB`
                      : `${(metricasReales.storage.firebaseStorageBytes / (1024 * 1024)).toFixed(1)} MiB`}
                  </dd>
                  <dd className="text-xs text-slate-600 mt-0.5">
                    {fmtPEN(metricasReales.storage.firebaseStorageMonthlyCostUSD * input.tipoCambio)}/mes
                    (5 GB gratis)
                  </dd>
                </div>

                <div className="p-4 rounded-xl bg-emerald-50/80 border border-emerald-200">
                  <dt className="text-xs font-semibold text-emerald-800">
                    Total Real (Mes actual + Fijo Mensual)
                  </dt>
                  <dd className="text-xl font-black text-emerald-950 mt-1">
                    {fmtPEN(
                      (metricasReales.totals.totalCost +
                        metricasReales.storage.totalFixedMonthlyCostNetUSD) *
                        input.tipoCambio
                    )}
                  </dd>
                  <dd className="text-xs text-emerald-700 mt-0.5">
                    {fmtUSD(
                      metricasReales.totals.totalCost +
                        metricasReales.storage.totalFixedMonthlyCostNetUSD
                    )}{' '}
                    USD estimado/mes
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </section>
      )}

      {/* Tabla Comparativa Multi-Escala */}
      <section
        aria-labelledby="comparativa-heading"
        className="bg-white p-5 sm:p-6 rounded-2xl shadow-sm border border-slate-200 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h2 id="comparativa-heading" className="text-lg font-semibold text-slate-900">
            Comparativa Rápida por Escala de Estudiantes
          </h2>
          <p className="text-xs text-slate-500">
            Proyección con {input.preguntas} preguntas, {input.asistenciaPct}% asistencia y{' '}
            {input.momentosOAreas} prueba(s)/alumno
          </p>
        </div>

        <div
          tabIndex={0}
          role="region"
          aria-labelledby="comparativa-heading"
          className="overflow-x-auto rounded-xl border border-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
        >
          <table className="w-full text-left border-collapse text-sm">
            <caption className="sr-only">
              Comparativa de costos por volumen de estudiantes evaluados
            </caption>
            <thead className="bg-slate-50 text-slate-700 text-xs uppercase tracking-wider border-b border-slate-200">
              <tr>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Estudiantes Convocados
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Exámenes Rendidos
                </th>
                <th scope="col" className="py-3 px-4 font-semibold">
                  Escrituras (Actual)
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Campaña Actual (sin IGV)
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Base Fija BD
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Uso Recurrente (+{resultado.proyeccionMensual.margenRecurrentePct}%)
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Total Mensual (sin IGV)
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Campaña Optimizado
                </th>
                <th scope="col" className="py-3 px-4 font-semibold text-right">
                  Storage Nuevo / Mes
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {comparativaEscalas.map(({ escala, data }) => {
                const isSelected = input.estudiantes === escala;
                return (
                  <tr
                    key={escala}
                    className={
                      isSelected ? 'bg-blue-50/70 font-semibold text-slate-900' : 'text-slate-700'
                    }
                  >
                    <th scope="row" className="py-3 px-4 font-bold text-slate-900">
                      <button
                        type="button"
                        onClick={() => updateField('estudiantes', escala)}
                        className="text-left hover:text-blue-600 underline-offset-2 hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
                      >
                        {fmtInt(escala)} alumnos
                      </button>
                    </th>
                    <td className="py-3 px-4">{fmtInt(data.examenesRendidos)}</td>
                    <td className="py-3 px-4">{fmtInt(data.actual.totalEscrituras)}</td>
                    <td className="py-3 px-4 text-right">
                      {fmtPEN(data.actual.totalPEN)}{' '}
                      <span className="text-xs text-slate-500">({fmtUSD(data.actual.totalUSD)})</span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600">
                      {fmtPEN(data.proyeccionMensual.baseFijaMensualPEN)}{' '}
                      <span className="text-xs text-slate-500">
                        ({fmtUSD(data.proyeccionMensual.baseFijaMensualUSD)})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-slate-600">
                      {fmtPEN(data.proyeccionMensual.adicionalRecurrentePEN)}{' '}
                      <span className="text-xs text-slate-500">
                        ({fmtUSD(data.proyeccionMensual.adicionalRecurrenteUSD)})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-blue-900">
                      {fmtPEN(data.proyeccionMensual.totalMensualActualPEN)}{' '}
                      <span className="text-xs font-normal text-blue-700">
                        ({fmtUSD(data.proyeccionMensual.totalMensualActualUSD)})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-emerald-700">
                      {fmtPEN(data.optimizado.totalPEN)}{' '}
                      <span className="text-xs text-emerald-600">
                        ({fmtUSD(data.optimizado.totalUSD)})
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right text-xs text-slate-600">
                      {data.actual.almacenamientoGB.toFixed(2)} GB (
                      {fmtPEN(data.actual.costoAlmacenamientoMensualUSD * input.tipoCambio)})
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
          <MdInfoOutline className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            <strong>Nota de alcance:</strong> Todos los importes mostrados excluyen IGV. El{' '}
            <strong>Total Mensual Plataforma</strong> combina el costo directo de la campaña de
            evaluación + la base fija mensual de almacenamiento BD + el porcentaje por reportes y uso
            recurrente de los usuarios.
          </p>
        </div>
      </section>

      {/* Modal nativo con padrón estático por Región / UGEL */}
      <dialog
        ref={padronDialogRef}
        aria-labelledby="padron-dialog-title"
        onClose={() => setIsPadronOpen(false)}
        {...({ closedby: 'any' } as any)}
        className={`${modalStyles.padronDialog} w-[min(96vw,1040px)] max-h-[90vh] m-auto p-0 rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden`}
      >
        <div className="flex flex-col max-h-[90vh]">
          <div className="flex items-start justify-between gap-4 p-5 sm:p-6 border-b border-slate-200 bg-slate-50/70">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 text-xs font-bold uppercase tracking-wider bg-indigo-100 text-indigo-700 rounded-md">
                  Datos Estáticos • 0 Lecturas
                </span>
                <span className="text-xs text-slate-500">
                  Censo al {PADRON_REGIONES_STATIC.fechaCenso}
                </span>
              </div>
              <h1 id="padron-dialog-title" className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Padrón Real por Región / UGEL
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                Snapshot estático de estudiantes únicos por DNI y asignaciones en aulas. Haz clic en
                &ldquo;Simular&rdquo; para cargar cualquier UGEL en la calculadora.
              </p>
            </div>

            <button
              type="button"
              autoFocus
              onClick={() => setIsPadronOpen(false)}
              aria-label="Cerrar ventana de padrón por UGEL"
              className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <MdClose className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>

          <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
            {/* Resumen Global Estático */}
            <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-sm">
              <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200">
                <dt className="text-xs font-semibold text-indigo-700">Estudiantes Únicos Global</dt>
                <dd className="text-xl font-black text-indigo-950 mt-0.5">
                  {fmtInt(PADRON_REGIONES_STATIC.estudiantesUnicosGlobal)}
                </dd>
                <dd className="mt-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      handleSimularDesdePadron(
                        PADRON_REGIONES_STATIC.estudiantesUnicosGlobal,
                        'Global Únicos'
                      )
                    }
                    className="text-xs font-bold text-indigo-700 hover:text-indigo-900 underline underline-offset-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded"
                  >
                    Simular total global
                  </button>
                </dd>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <dt className="text-xs text-slate-500">Primaria (1° a 6°)</dt>
                <dd className="text-xl font-bold text-slate-900 mt-0.5">
                  {fmtInt(PADRON_REGIONES_STATIC.primariaGlobal)}
                </dd>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <dt className="text-xs text-slate-500">Secundaria (1° a 5°)</dt>
                <dd className="text-xl font-bold text-slate-900 mt-0.5">
                  {fmtInt(PADRON_REGIONES_STATIC.secundariaGlobal)}
                </dd>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200">
                <dt className="text-xs text-slate-500">Asignaciones en Aulas</dt>
                <dd className="text-xl font-bold text-slate-900 mt-0.5">
                  {fmtInt(PADRON_REGIONES_STATIC.totalAsignaciones)}
                </dd>
                <dd className="text-xs text-slate-500 mt-0.5">
                  {fmtInt(PADRON_REGIONES_STATIC.totalDocentesRol3)} docentes rol 3
                </dd>
              </div>
            </dl>

            {/* Tabla por UGEL */}
            <div
              tabIndex={0}
              role="region"
              aria-labelledby="padron-tabla-caption"
              className="overflow-x-auto rounded-xl border border-slate-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <table className="w-full text-left border-collapse text-sm">
                <caption id="padron-tabla-caption" className="sr-only">
                  Desglose estático de estudiantes únicos y asignaciones por región y UGEL
                </caption>
                <thead className="bg-slate-50 text-slate-700 text-xs uppercase tracking-wider border-b border-slate-200">
                  <tr>
                    <th scope="col" className="py-3 px-3 font-semibold">
                      ID
                    </th>
                    <th scope="col" className="py-3 px-3 font-semibold">
                      UGEL / Región
                    </th>
                    <th scope="col" className="py-3 px-3 font-semibold text-right">
                      Únicos (DNI)
                    </th>
                    <th scope="col" className="py-3 px-3 font-semibold text-right">
                      Primaria
                    </th>
                    <th scope="col" className="py-3 px-3 font-semibold text-right">
                      Secundaria
                    </th>
                    <th scope="col" className="py-3 px-3 font-semibold text-right">
                      Asignaciones
                    </th>
                    <th scope="col" className="py-3 px-3 font-semibold text-right">
                      Docentes (c/ est. / total)
                    </th>
                    <th scope="col" className="py-3 px-3 font-semibold text-right">
                      Acción
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {PADRON_REGIONES_STATIC.regiones.map((reg) => (
                    <tr key={reg.nombre} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-3 text-xs font-medium text-slate-500">
                        {reg.id ?? '—'}
                      </td>
                      <th scope="row" className="py-2.5 px-3 font-semibold text-slate-900">
                        {reg.nombre}
                      </th>
                      <td className="py-2.5 px-3 text-right font-bold text-slate-900">
                        {fmtInt(reg.estudiantesUnicos)}
                      </td>
                      <td className="py-2.5 px-3 text-right">{fmtInt(reg.primaria)}</td>
                      <td className="py-2.5 px-3 text-right">{fmtInt(reg.secundaria)}</td>
                      <td className="py-2.5 px-3 text-right text-slate-600">
                        {fmtInt(reg.asignaciones)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-xs text-slate-600">
                        {fmtInt(reg.docentesConEstudiantes)} /{' '}
                        {reg.totalDocentes > 0 ? fmtInt(reg.totalDocentes) : '—'}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            handleSimularDesdePadron(reg.estudiantesUnicos, reg.nombre)
                          }
                          aria-label={`Simular ${fmtInt(reg.estudiantesUnicos)} estudiantes de ${reg.nombre}`}
                          className="min-h-[34px] px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg transition focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                        >
                          Simular
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50 text-xs text-slate-500">
            <span>Datos congelados al {PADRON_REGIONES_STATIC.fechaCenso}; no genera consultas a Firestore.</span>
            <button
              type="button"
              onClick={() => setIsPadronOpen(false)}
              className="min-h-[40px] px-4 py-2 text-sm font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded-xl transition focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              Cerrar
            </button>
          </div>
        </div>
      </dialog>
    </main>
  );
}
