import {
  buildAulaCategoriasStatsMap,
  buildAulaPromedioGlobalEtapa,
  buildSeccionDetalleAnalytics,
  buildSeccionesDetalleListForDocente,
  resolveSeccionDisplayLabel,
} from '../seccionAnalyticsUtils';
import type {
  ActuacionCatalogoItem,
  EstudianteEvolutivo,
} from '@/components/reportes/estudiante/useDocenteEvolucionEstudiantes';

describe('seccionAnalyticsUtils', () => {
  const etapas = [
    { key: 'edi', label: 'EDI (Diagnóstica)' },
    { key: 'ep1', label: 'EP1 (Progresiva 1)' },
  ];

  const catalogo: ActuacionCatalogoItem[] = [
    { order: 1, actuacion: 'Actuación 1' },
    { order: 2, actuacion: 'Actuación 2' },
  ];

  const makeStudent = (
    dni: string,
    seccion: string,
    ediAct: Record<number, 1 | 2>,
    ep1Act: Record<number, 1 | 2>,
    ediPts: number,
    ep1Pts: number
  ): EstudianteEvolutivo => ({
    dni,
    nombres: 'Est',
    apellidos: dni,
    nombresApellidos: `Est ${dni}`,
    nombreCompleto: `Est ${dni}`,
    seccion,
    grado: 3,
    puntajeInicial: ediPts,
    puntajeFinal: ep1Pts,
    deltaPuntaje: ep1Pts - ediPts,
    nivelInicial: 'En Inicio',
    nivelFinal: 'En Proceso',
    estadoTrayectoria: ep1Pts > ediPts ? 'superacion' : 'estable',
    porcentajeAsistencia: 100,
    diferenciaConAula: 0,
    etapas: {
      edi: {
        etapaKey: 'edi',
        label: 'EDI',
        nombreEvaluacion: 'EDI',
        evaluacionId: 'e1',
        puntaje: ediPts,
        maxPuntaje: 20,
        nivel: 'En Inicio',
        respuestasCorrectas: 1,
        totalPreguntas: 2,
        porcentaje: (ediPts / 20) * 100,
        actuacionesResultados: ediAct,
      },
      ep1: {
        etapaKey: 'ep1',
        label: 'EP1',
        nombreEvaluacion: 'EP1',
        evaluacionId: 'e2',
        puntaje: ep1Pts,
        maxPuntaje: 20,
        nivel: 'Satisfactorio',
        respuestasCorrectas: 2,
        totalPreguntas: 2,
        porcentaje: (ep1Pts / 20) * 100,
        actuacionesResultados: ep1Act,
      },
    },
    historial: [],
  });

  it('calcula promedios y tasas de logro por actuación en una sección', () => {
    const alumnos = [
      makeStudent('1', '1', { 1: 2, 2: 1 }, { 1: 2, 2: 2 }, 10, 20),
      makeStudent('2', '1', { 1: 1, 2: 1 }, { 1: 2, 2: 1 }, 8, 12),
    ];

    const res = buildSeccionDetalleAnalytics({
      id: '1',
      label: 'Sección A',
      docenteNombre: 'Docente Test',
      estudiantes: alumnos,
      etapasConfiguradas: etapas,
      catalogoActuaciones: catalogo,
    });

    expect(res.totalEstudiantes).toBe(2);
    expect(res.etapas.edi.promedioPuntaje).toBe(9);
    expect(res.etapas.edi.tasaLogroPorActuacion[1]).toBe(50);
    expect(res.etapas.edi.tasaLogroPorActuacion[2]).toBe(0);
    expect(res.etapas.ep1.promedioPuntaje).toBe(16);
    expect(res.etapas.ep1.tasaLogroPorActuacion[1]).toBe(100);
    expect(res.etapas.ep1.tasaLogroPorActuacion[2]).toBe(50);
    expect(res.deltaPuntaje).toBe(7);
  });

  it('agrupa estudiantes del docente en una o múltiples secciones', () => {
    const alumnosMulti = [
      makeStudent('1', '1', { 1: 2, 2: 1 }, { 1: 2, 2: 2 }, 10, 18),
      makeStudent('2', '2', { 1: 1, 2: 1 }, { 1: 1, 2: 2 }, 6, 12),
    ];

    const secciones = buildSeccionesDetalleListForDocente({
      estudiantes: alumnosMulti,
      etapasConfiguradas: etapas,
      catalogoActuaciones: catalogo,
      availableSections: [
        { id: '1', name: 'A' },
        { id: '2', name: 'B' },
      ],
      docenteNombre: 'Prof. García',
    });

    expect(secciones).toHaveLength(2);
    expect(secciones[0].label).toBe('Sección A');
    expect(secciones[1].label).toBe('Sección B');
    expect(secciones[0].docenteNombre).toBe('Prof. García');
  });

  it('usa Aula General cuando el estudiante no tiene sección asignada', () => {
    expect(resolveSeccionDisplayLabel('')).toBe('Aula General');
    expect(resolveSeccionDisplayLabel('sin_seccion')).toBe('Aula General');
  });

  it('calcula promedios reales de Autonomía por categoría en el aula (Opción A)', () => {
    const categorias = [
      { id: 'c1', nombre: 'Bloque 1', desde: 1, hasta: 2, color: '#3b82f6' },
      { id: 'c2', nombre: 'Bloque 2', desde: 3, hasta: 3, color: '#10b981' },
    ];
    const statsMap = buildAulaCategoriasStatsMap(
      categorias,
      [...catalogo, { order: 3, actuacion: 'Actuación 3' }],
      {
        1: { autonomia: 8, total: 10 },
        2: { autonomia: 2, total: 10 },
        3: { autonomia: 0, total: 0 },
      }
    );

    // Bloque 1: (8 + 2) / (10 + 10) = 10 / 20 = 50%
    expect(statsMap.c1).toMatchObject({
      totalPreguntas: 20,
      enAutonomia: 10,
      porcentajeAutonomia: 50,
      porcentajeRestante: 50,
    });
    // Bloque 2 sin registros evaluados
    expect(statsMap.c2).toMatchObject({
      totalPreguntas: 0,
      enAutonomia: 0,
      porcentajeAutonomia: 0,
      porcentajeRestante: 0,
    });
  });

  it('calcula el Promedio Global consolidado de las etapas activas por actuación', () => {
    const res = buildAulaPromedioGlobalEtapa(
      catalogo,
      {
        id: '1',
        label: 'Sección A',
        docenteNombre: 'Docente Test',
        totalEstudiantes: 10,
        estudiantes: [],
        etapas: {
          edi: {
            etapaKey: 'edi',
            etapaLabel: 'EDI',
            totalParticipantes: 10,
            promedioPuntaje: 10,
            promedioPorcentaje: 50,
            promedioCorrectas: 1,
            maxPuntaje: 20,
            tasaLogroPorActuacion: { 1: 60, 2: 40 },
          },
          ep1: {
            etapaKey: 'ep1',
            etapaLabel: 'EP1',
            totalParticipantes: 10,
            promedioPuntaje: 16,
            promedioPorcentaje: 80,
            promedioCorrectas: 1.6,
            maxPuntaje: 20,
            tasaLogroPorActuacion: { 1: 90, 2: 70 },
          },
        },
        deltaPuntaje: 6,
        deltaPorcentaje: 30,
      },
      etapas
    );

    expect(res).toEqual({
      promedioPorcentaje: 65,
      tasaLogroPorActuacion: {
        1: 75,
        2: 55,
      },
    });
  });

  it('calcula cuántos estudiantes únicos lograron Autonomía y cuántos no en el bloque', () => {
    const categorias = [
      { id: 'c1', nombre: 'Instructivo', desde: 1, hasta: 2, color: '#3b82f6' },
    ];
    const etapas3 = [
      { key: 'edi', label: 'EDI' },
      { key: 'ep1', label: 'EP1' },
      { key: 'ep2', label: 'EP2' },
    ];
    const alumnos = [
      // Logra Autonomía (3 aciertos en ambas preguntas -> 2/2 = 100%)
      {
        dni: '1',
        etapas: {
          edi: { actuacionesResultados: { 1: 2, 2: 2 } },
          ep1: { actuacionesResultados: { 1: 2, 2: 2 } },
          ep2: { actuacionesResultados: { 1: 2, 2: 2 } },
        },
      },
      // Solo logra Autonomía en preg 1 (1/2 = 50% < 85% -> no logra en bloque)
      {
        dni: '2',
        etapas: {
          edi: { actuacionesResultados: { 1: 2, 2: 1 } },
          ep1: { actuacionesResultados: { 1: 2, 2: 1 } },
          ep2: { actuacionesResultados: { 1: 2, 2: 1 } },
        },
      },
      // Sin etapas en etapas3 -> no debe contarse
      {
        dni: '3',
        etapas: {},
      },
    ] as any;

    const statsMap = buildAulaCategoriasStatsMap(
      categorias,
      catalogo,
      {
        1: { autonomia: 2, total: 2 },
        2: { autonomia: 1, total: 2 },
      },
      alumnos,
      etapas3
    );

    expect(statsMap.c1.estudiantesAutonomia).toEqual({
      totalEstudiantes: 2,
      lograronAutonomia: 1,
      noLograronAutonomia: 1,
      porcentajeLograron: 50,
      porcentajeNoLograron: 50,
    });
  });
});
