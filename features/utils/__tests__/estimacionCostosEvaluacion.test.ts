import { isDeveloperCostosUser } from '../devCostosAccess';
import {
  calcularEstimacionCostosEvaluacion,
  DEFAULT_ESTIMACION_INPUT,
  ESCALAS_COMPARATIVAS_DEFAULT,
} from '../estimacionCostosEvaluacion';

describe('devCostosAccess - isDeveloperCostosUser', () => {
  it('autoriza al desarrollador 47163626 con rol 4', () => {
    expect(isDeveloperCostosUser({ rol: 4, dni: '47163626' })).toBe(true);
    expect(isDeveloperCostosUser({ rol: '4', id: '47163626' })).toBe(true);
    expect(isDeveloperCostosUser({ perfil: { rol: 4 }, email: 'dev47163626@eva.pe' })).toBe(true);
  });

  it('deniega el acceso a cualquier otro administrador o rol distinto de 4', () => {
    expect(isDeveloperCostosUser({ rol: 4, dni: '12345678' })).toBe(false);
    expect(isDeveloperCostosUser({ rol: 5, dni: '47163626' })).toBe(false);
    expect(isDeveloperCostosUser({ rol: 1, dni: '47163626' })).toBe(false);
    expect(isDeveloperCostosUser(null)).toBe(false);
    expect(isDeveloperCostosUser({})).toBe(false);
  });
});

describe('estimacionCostosEvaluacion - calcularEstimacionCostosEvaluacion', () => {
  it('calcula correctamente la fórmula actual 5 + 3*N escrituras para 28 preguntas', () => {
    const res = calcularEstimacionCostosEvaluacion({
      ...DEFAULT_ESTIMACION_INPUT,
      estudiantes: 100_000,
      preguntas: 28,
      momentosOAreas: 1,
      incluirFreeTier: false,
    });

    expect(res.examenesRendidos).toBe(100_000);
    expect(res.actual.escriturasPorExamen).toBe(89);
    expect(res.actual.totalEscrituras).toBe(8_900_000);
    expect(res.actual.costoEscriturasUSD).toBeCloseTo(16.02, 2);
    expect(res.actual.totalUSD).toBeGreaterThan(19);
    expect(res.actual.totalUSD).toBeLessThan(20.5);
  });

  it('calcula ahorros significativos en el escenario optimizado Fase 1 para 300,000 estudiantes', () => {
    const res = calcularEstimacionCostosEvaluacion({
      ...DEFAULT_ESTIMACION_INPUT,
      estudiantes: 300_000,
      preguntas: 28,
      momentosOAreas: 1,
      incluirFreeTier: false,
    });

    expect(res.actual.totalEscrituras).toBe(26_700_000);
    expect(res.optimizado.escriturasPorExamen).toBe(5);
    expect(res.optimizado.totalEscrituras).toBe(1_500_000);
    expect(res.ahorroPorcentaje).toBeGreaterThan(75);
  });

  it('multiplica exámenes rendidos por momentosOAreas y ajusta por asistencia', () => {
    const res = calcularEstimacionCostosEvaluacion({
      ...DEFAULT_ESTIMACION_INPUT,
      estudiantes: 200_000,
      asistenciaPct: 50,
      momentosOAreas: 3,
      preguntas: 20,
    });

    expect(res.estudiantesEfectivos).toBe(100_000);
    expect(res.examenesRendidos).toBe(300_000);
    expect(res.actual.escriturasPorExamen).toBe(65);
    expect(res.actual.totalEscrituras).toBe(19_500_000);
  });

  it('incluye lecturas reales desde entrada del docente hasta listener anidado por alumno', () => {
    const res = calcularEstimacionCostosEvaluacion({
      ...DEFAULT_ESTIMACION_INPUT,
      estudiantes: 100_000,
      preguntas: 28,
      alumnosPorDocente: 25,
      catalogoDocsPorDocente: 40,
      incluirFreeTier: false,
    });

    // Entrada por docente: 2 (user+branding) + 40 (catálogo) + 1 (eval) + 28 (preguntas) + 25 (padrón) = 96
    expect(res.actual.lecturasEntradaDocente).toBe(96);
    // Recurrentes por examen: 4 backend + 1.5 listener evaluados + 25 recreación listener padrón = 30.5
    expect(res.actual.lecturasRecurrentesPorExamen).toBe(30.5);
    expect(res.actual.totalLecturas).toBe(4_000 * 96 + 100_000 * 30.5);
    // En optimizado (sin listener anidado y con caché de catálogo/backend) baja drásticamente
    expect(res.optimizado.totalLecturas).toBeLessThan(res.actual.totalLecturas / 4);
  });

  it('retorna ceros seguros cuando la cantidad de estudiantes es 0', () => {
    const res = calcularEstimacionCostosEvaluacion({
      ...DEFAULT_ESTIMACION_INPUT,
      estudiantes: 0,
    });

    expect(res.examenesRendidos).toBe(0);
    expect(res.actual.totalUSD).toBe(0);
    expect(res.optimizado.totalPEN).toBe(0);
    expect(res.ahorroPorcentaje).toBe(0);
  });

  it('incluye los puntos medios 150,000 y 250,000 en la comparativa por escala', () => {
    expect(ESCALAS_COMPARATIVAS_DEFAULT).toContain(150_000);
    expect(ESCALAS_COMPARATIVAS_DEFAULT).toContain(250_000);
  });

  it('calcula la proyección mensual total (base fija + % recurrente, sin IGV) para 158,475 evaluados', () => {
    const res = calcularEstimacionCostosEvaluacion({
      ...DEFAULT_ESTIMACION_INPUT,
      estudiantes: 158_475,
      preguntas: 28,
      tipoCambio: 3.47,
      baseFijaMensualUSD: 3.5,
      margenRecurrentePct: 30,
    });

    expect(res.actual.totalPEN).toBeCloseTo(105.57, 1);
    expect(res.proyeccionMensual.baseFijaMensualPEN).toBeCloseTo(12.145, 2);
    expect(res.proyeccionMensual.adicionalRecurrentePEN).toBeCloseTo(105.57 * 0.3, 1);
    expect(res.proyeccionMensual.totalMensualActualPEN).toBeCloseTo(149.39, 1);
  });
});
