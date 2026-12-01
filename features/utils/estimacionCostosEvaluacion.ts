export type ArquitecturaEvaluacionModo = 'actual' | 'optimizado';

export interface EstimacionCostosInput {
  /** Cantidad base de estudiantes convocados */
  estudiantes: number;
  /** Porcentaje de participación o asistencia (1 - 100) */
  asistenciaPct: number;
  /** Número de preguntas por prueba (1 - 60) */
  preguntas: number;
  /** Cantidad de evaluaciones por estudiante (ej. 1 área, 3 momentos progresivos, etc.) */
  momentosOAreas: number;
  /** Promedio de exámenes supervisados por cada docente (para prorratear lecturas iniciales y listener anidado) */
  alumnosPorDocente: number;
  /** Documentos leídos al entrar al catálogo (evaluaciones + categorías) por docente */
  catalogoDocsPorDocente?: number;
  /** Tipo de cambio referencial PEN por cada USD */
  tipoCambio: number;
  /** Si se descuenta la cuota gratuita mensual (1 mes) del Plan Blaze */
  incluirFreeTier: boolean;
  /** Costo fijo mensual base de almacenamiento histórico en USD (sin IGV) */
  baseFijaMensualUSD?: number;
  /** Porcentaje adicional por reportes y uso recurrente de usuarios (0 - 100) */
  margenRecurrentePct?: number;
}

export interface DesgloseEscenario {
  escriturasPorExamen: number;
  lecturasPorExamen: number;
  lecturasEntradaDocente: number;
  lecturasRecurrentesPorExamen: number;
  totalEscrituras: number;
  totalLecturas: number;
  almacenamientoGB: number;
  egressGB: number;
  costoEscriturasUSD: number;
  costoLecturasUSD: number;
  costoAlmacenamientoMensualUSD: number;
  costoCloudFunctionsUSD: number;
  costoEgressUSD: number;
  totalUSD: number;
  totalPEN: number;
  costoPorMilUSD: number;
  costoPorMilPEN: number;
  costoPorExamenPEN: number;
}

export interface EstimacionCostosResultado {
  estudiantesConvocados: number;
  estudiantesEfectivos: number;
  examenesRendidos: number;
  docentesEstimados: number;
  actual: DesgloseEscenario;
  optimizado: DesgloseEscenario;
  ahorroUSD: number;
  ahorroPEN: number;
  ahorroPorcentaje: number;
  /** Proyección mensual integral de plataforma (Campaña + Base fija + % Uso recurrente), sin IGV */
  proyeccionMensual: {
    baseFijaMensualUSD: number;
    baseFijaMensualPEN: number;
    margenRecurrentePct: number;
    adicionalRecurrenteUSD: number;
    adicionalRecurrentePEN: number;
    totalMensualActualUSD: number;
    totalMensualActualPEN: number;
    totalMensualOptimizadoUSD: number;
    totalMensualOptimizadoPEN: number;
  };
}

export const GCP_PRICING = {
  WRITE_PER_100K_USD: 0.18,
  READ_PER_100K_USD: 0.06,
  STORAGE_PER_GB_MONTH_USD: 0.18,
  EGRESS_PER_GB_USD: 0.12,
  CF_INVOCATION_PER_MILLION_USD: 0.4,
  CF_VCPU_SEC_USD: 0.000024,
  CF_GIB_SEC_USD: 0.0000025,
  // Consumos unitarios auditados en el proyecto (Huancané / Diagnóstico Firestore)
  STORAGE_GB_PER_EXAM: 0.054 / 3181, // ~17 KB por registro incluyendo índices automáticos
  EGRESS_GB_PER_EXAM: 0.18 / 3181, // ~56.6 KB por examen
  CF_EXEC_SECONDS: 0.2,
  CF_VCPU_ALLOC: 0.166,
  CF_GIB_ALLOC: 0.25,
  DEFAULT_CATALOGO_DOCS: 40,
  DEFAULT_BASE_FIJA_MENSUAL_USD: 3.5, // ~19.65 GiB actuales de BD Firestore (~S/. 12/mes)
  DEFAULT_MARGEN_RECURRENTE_PCT: 30, // +30% por reportes, N+1 y usuarios recurrentes
  // Cuota gratuita mensual referencial (30 días)
  FREE_WRITES_MONTH: 600_000, // 20k/día * 30
  FREE_READS_MONTH: 1_500_000, // 50k/día * 30
  FREE_STORAGE_GB: 1,
  FREE_EGRESS_GB: 10,
  FREE_CF_INVOCATIONS: 2_000_000,
  FREE_CF_GIB_SEC: 400_000,
  FREE_CF_VCPU_SEC: 200_000,
} as const;

export const DEFAULT_ESTIMACION_INPUT: EstimacionCostosInput = {
  estudiantes: 300_000,
  asistenciaPct: 100,
  preguntas: 28,
  momentosOAreas: 1,
  alumnosPorDocente: 25,
  catalogoDocsPorDocente: 40,
  tipoCambio: 3.8,
  incluirFreeTier: false,
  baseFijaMensualUSD: 3.5,
  margenRecurrentePct: 30,
};

function sanitizePositive(value: number, fallback: number, min = 0): number {
  if (!Number.isFinite(value) || value < min) return fallback;
  return value;
}

function calcularEscenario(params: {
  examenesRendidos: number;
  docentesEstimados: number;
  preguntas: number;
  alumnosPorDocente: number;
  catalogoDocsPorDocente: number;
  tipoCambio: number;
  incluirFreeTier: boolean;
  modo: ArquitecturaEvaluacionModo;
}): DesgloseEscenario {
  const {
    examenesRendidos,
    docentesEstimados,
    preguntas,
    alumnosPorDocente,
    catalogoDocsPorDocente,
    tipoCambio,
    incluirFreeTier,
    modo,
  } = params;

  // Lecturas al entrar a la app + abrir formulario por docente:
  // - Actual: 2 (usuario + branding) + catálogo (evaluaciones + categorías) + 1 (eval) + preguntas + alumnosPorDocente (carga inicial padrón)
  // - Optimizado: 2 (usuario + branding) + 5 (catálogo cacheado) + 1 (eval) + preguntas
  const lecturasEntradaDocente =
    modo === 'actual'
      ? 2 + catalogoDocsPorDocente + 1 + preguntas + alumnosPorDocente
      : 2 + 5 + 1 + preguntas;

  // Lecturas recurrentes por cada estudiante evaluado:
  // - Actual: 4 backend + 1.5 listener evaluados + alumnosPorDocente (recreación del listener anidado en obtenerEstudianteDeEvaluacion)
  // - Optimizado: 2 backend (caché) + 1 frontend (sin listener anidado redundante)
  const lecturasRecurrentesPorExamen =
    modo === 'actual' ? 5.5 + alumnosPorDocente : 3;

  if (examenesRendidos <= 0) {
    return {
      escriturasPorExamen: modo === 'actual' ? 5 + 3 * preguntas : 5,
      lecturasPorExamen: lecturasRecurrentesPorExamen,
      lecturasEntradaDocente,
      lecturasRecurrentesPorExamen,
      totalEscrituras: 0,
      totalLecturas: 0,
      almacenamientoGB: 0,
      egressGB: 0,
      costoEscriturasUSD: 0,
      costoLecturasUSD: 0,
      costoAlmacenamientoMensualUSD: 0,
      costoCloudFunctionsUSD: 0,
      costoEgressUSD: 0,
      totalUSD: 0,
      totalPEN: 0,
      costoPorMilUSD: 0,
      costoPorMilPEN: 0,
      costoPorExamenPEN: 0,
    };
  }

  // Escrituras:
  // - Flujo actual: 1 frontend + 4 consolidados + 3 * N shards por pregunta
  // - Flujo optimizado (Fase 1): 1 frontend + 4 consolidados (preguntas embebidas en consolidados)
  const escriturasPorExamen = modo === 'actual' ? 5 + 3 * preguntas : 5;
  const totalEscrituras = examenesRendidos * escriturasPorExamen;

  const lecturasNavegacion = docentesEstimados * lecturasEntradaDocente;
  const totalLecturas = Math.round(examenesRendidos * lecturasRecurrentesPorExamen + lecturasNavegacion);
  const lecturasPorExamen = totalLecturas / examenesRendidos;

  const almacenamientoGB = examenesRendidos * GCP_PRICING.STORAGE_GB_PER_EXAM;
  const egressGB = examenesRendidos * GCP_PRICING.EGRESS_GB_PER_EXAM;

  const billableWrites = incluirFreeTier
    ? Math.max(0, totalEscrituras - GCP_PRICING.FREE_WRITES_MONTH)
    : totalEscrituras;
  const billableReads = incluirFreeTier
    ? Math.max(0, totalLecturas - GCP_PRICING.FREE_READS_MONTH)
    : totalLecturas;
  const billableStorageGB = incluirFreeTier
    ? Math.max(0, almacenamientoGB - GCP_PRICING.FREE_STORAGE_GB)
    : almacenamientoGB;
  const billableEgressGB = incluirFreeTier
    ? Math.max(0, egressGB - GCP_PRICING.FREE_EGRESS_GB)
    : egressGB;

  const cfVcpuSec = examenesRendidos * GCP_PRICING.CF_EXEC_SECONDS * GCP_PRICING.CF_VCPU_ALLOC;
  const cfGibSec = examenesRendidos * GCP_PRICING.CF_EXEC_SECONDS * GCP_PRICING.CF_GIB_ALLOC;

  const billableCfInvocations = incluirFreeTier
    ? Math.max(0, examenesRendidos - GCP_PRICING.FREE_CF_INVOCATIONS)
    : examenesRendidos;
  const billableCfVcpuSec = incluirFreeTier
    ? Math.max(0, cfVcpuSec - GCP_PRICING.FREE_CF_VCPU_SEC)
    : cfVcpuSec;
  const billableCfGibSec = incluirFreeTier
    ? Math.max(0, cfGibSec - GCP_PRICING.FREE_CF_GIB_SEC)
    : cfGibSec;

  const costoEscriturasUSD = (billableWrites / 100_000) * GCP_PRICING.WRITE_PER_100K_USD;
  const costoLecturasUSD = (billableReads / 100_000) * GCP_PRICING.READ_PER_100K_USD;
  const costoAlmacenamientoMensualUSD = billableStorageGB * GCP_PRICING.STORAGE_PER_GB_MONTH_USD;
  const costoCloudFunctionsUSD =
    (billableCfInvocations / 1_000_000) * GCP_PRICING.CF_INVOCATION_PER_MILLION_USD +
    billableCfVcpuSec * GCP_PRICING.CF_VCPU_SEC_USD +
    billableCfGibSec * GCP_PRICING.CF_GIB_SEC_USD;
  const costoEgressUSD = billableEgressGB * GCP_PRICING.EGRESS_PER_GB_USD;

  const totalUSD =
    costoEscriturasUSD +
    costoLecturasUSD +
    costoAlmacenamientoMensualUSD +
    costoCloudFunctionsUSD +
    costoEgressUSD;
  const totalPEN = totalUSD * tipoCambio;

  const costoPorMilUSD = (totalUSD / examenesRendidos) * 1000;
  const costoPorMilPEN = (totalPEN / examenesRendidos) * 1000;
  const costoPorExamenPEN = totalPEN / examenesRendidos;

  return {
    escriturasPorExamen,
    lecturasPorExamen,
    lecturasEntradaDocente,
    lecturasRecurrentesPorExamen,
    totalEscrituras,
    totalLecturas,
    almacenamientoGB,
    egressGB,
    costoEscriturasUSD,
    costoLecturasUSD,
    costoAlmacenamientoMensualUSD,
    costoCloudFunctionsUSD,
    costoEgressUSD,
    totalUSD,
    totalPEN,
    costoPorMilUSD,
    costoPorMilPEN,
    costoPorExamenPEN,
  };
}

/**
 * Calcula la proyección de costos de infraestructura en GCP/Firebase para una
 * evaluación estudiantil según cantidad de estudiantes, preguntas y momentos/áreas.
 */
export function calcularEstimacionCostosEvaluacion(
  input: EstimacionCostosInput
): EstimacionCostosResultado {
  const estudiantesConvocados = Math.round(sanitizePositive(input.estudiantes, 0, 0));
  const asistenciaPct = Math.min(100, Math.max(1, sanitizePositive(input.asistenciaPct, 100, 1)));
  const preguntas = Math.min(100, Math.max(1, Math.round(sanitizePositive(input.preguntas, 28, 1))));
  const momentosOAreas = Math.max(0.1, sanitizePositive(input.momentosOAreas, 1, 0.1));
  const alumnosPorDocente = Math.max(1, sanitizePositive(input.alumnosPorDocente, 25, 1));
  const catalogoDocsPorDocente = Math.max(
    0,
    Math.round(
      sanitizePositive(
        input.catalogoDocsPorDocente ?? GCP_PRICING.DEFAULT_CATALOGO_DOCS,
        GCP_PRICING.DEFAULT_CATALOGO_DOCS,
        0
      )
    )
  );
  const tipoCambio = Math.max(0.1, sanitizePositive(input.tipoCambio, 3.8, 0.1));

  const estudiantesEfectivos = Math.round(estudiantesConvocados * (asistenciaPct / 100));
  const examenesRendidos = Math.round(estudiantesEfectivos * momentosOAreas);
  const docentesEstimados =
    examenesRendidos > 0 ? Math.max(1, Math.ceil(examenesRendidos / alumnosPorDocente)) : 0;

  const actual = calcularEscenario({
    examenesRendidos,
    docentesEstimados,
    preguntas,
    alumnosPorDocente,
    catalogoDocsPorDocente,
    tipoCambio,
    incluirFreeTier: input.incluirFreeTier,
    modo: 'actual',
  });

  const optimizado = calcularEscenario({
    examenesRendidos,
    docentesEstimados,
    preguntas,
    alumnosPorDocente,
    catalogoDocsPorDocente,
    tipoCambio,
    incluirFreeTier: input.incluirFreeTier,
    modo: 'optimizado',
  });

  const ahorroUSD = Math.max(0, actual.totalUSD - optimizado.totalUSD);
  const ahorroPEN = Math.max(0, actual.totalPEN - optimizado.totalPEN);
  const ahorroPorcentaje = actual.totalUSD > 0 ? (ahorroUSD / actual.totalUSD) * 100 : 0;

  const baseFijaMensualUSD = sanitizePositive(
    input.baseFijaMensualUSD ?? GCP_PRICING.DEFAULT_BASE_FIJA_MENSUAL_USD,
    GCP_PRICING.DEFAULT_BASE_FIJA_MENSUAL_USD,
    0
  );
  const baseFijaMensualPEN = baseFijaMensualUSD * tipoCambio;
  const margenRecurrentePct = Math.min(
    200,
    sanitizePositive(
      input.margenRecurrentePct ?? GCP_PRICING.DEFAULT_MARGEN_RECURRENTE_PCT,
      GCP_PRICING.DEFAULT_MARGEN_RECURRENTE_PCT,
      0
    )
  );
  const factorRecurrente = margenRecurrentePct / 100;

  const adicionalRecurrenteUSD = actual.totalUSD * factorRecurrente;
  const adicionalRecurrentePEN = actual.totalPEN * factorRecurrente;
  const totalMensualActualUSD = actual.totalUSD + baseFijaMensualUSD + adicionalRecurrenteUSD;
  const totalMensualActualPEN = actual.totalPEN + baseFijaMensualPEN + adicionalRecurrentePEN;

  const totalMensualOptimizadoUSD =
    optimizado.totalUSD + baseFijaMensualUSD + optimizado.totalUSD * factorRecurrente;
  const totalMensualOptimizadoPEN =
    optimizado.totalPEN + baseFijaMensualPEN + optimizado.totalPEN * factorRecurrente;

  return {
    estudiantesConvocados,
    estudiantesEfectivos,
    examenesRendidos,
    docentesEstimados,
    actual,
    optimizado,
    ahorroUSD,
    ahorroPEN,
    ahorroPorcentaje,
    proyeccionMensual: {
      baseFijaMensualUSD,
      baseFijaMensualPEN,
      margenRecurrentePct,
      adicionalRecurrenteUSD,
      adicionalRecurrentePEN,
      totalMensualActualUSD,
      totalMensualActualPEN,
      totalMensualOptimizadoUSD,
      totalMensualOptimizadoPEN,
    },
  };
}

export const ESCALAS_COMPARATIVAS_DEFAULT = [
  50_000,
  100_000,
  150_000,
  200_000,
  250_000,
  300_000,
  500_000,
  1_000_000,
];
