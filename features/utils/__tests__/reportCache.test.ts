import {
  clearReportCache,
  computeVersionTokenFromEvalData,
  extractTimestampMillis,
  fetchEvaluacionVersionToken,
  getBrechasEvalCachedEntry,
  getBrechasSchoolCacheSnapshot,
  getTendenciaCachedEntry,
  isCacheEntryFresh,
  setBrechasEvalCachedEntry,
  setBrechasSchoolCachedEntry,
  setTendenciaCachedEntry,
} from '../reportCache';

jest.mock('firebase/firestore', () => ({
  doc: jest.fn((_db, col, id) => ({ path: `${col}/${id}` })),
  collection: jest.fn((_db, path) => ({ path })),
  query: jest.fn((coll) => ({ path: coll.path })),
  orderBy: jest.fn(),
  limit: jest.fn(),
  getDoc: jest.fn(),
  getDocs: jest.fn(),
}));

describe('reportCache', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    clearReportCache();
  });

  it('extractTimestampMillis soporta Timestamp, objeto seconds, Date, number e ISO string', () => {
    expect(extractTimestampMillis({ toMillis: () => 123456 })).toBe(123456);
    expect(extractTimestampMillis({ seconds: 10, nanoseconds: 500000000 })).toBe(10500);
    expect(extractTimestampMillis(new Date(98765))).toBe(98765);
    expect(extractTimestampMillis(555)).toBe(555);
    expect(extractTimestampMillis('2026-01-01T00:00:00.000Z')).toBe(
      Date.parse('2026-01-01T00:00:00.000Z')
    );
    expect(extractTimestampMillis(null)).toBe(0);
  });

  it('prioriza reporteUltimaActualizacion del documento de evaluación', () => {
    const token = computeVersionTokenFromEvalData({
      evalDoc: { reporteUltimaActualizacion: { toMillis: () => 1700000000000 } },
      directoresList: [{ ultimaActualizacion: { toMillis: () => 1600000000000 } }],
    });
    expect(token).toBe('eval:1700000000000');
  });

  it('usa fallback de ultimaActualizacion de directores/regiones/consolidado si falta reporteUltimaActualizacion', () => {
    const regMap = new Map<number, any>();
    regMap.set(1, { ultimaActualizacion: { toMillis: () => 2000 } });
    const token = computeVersionTokenFromEvalData({
      evalDoc: {},
      directoresList: [
        { ultimaActualizacion: { toMillis: () => 1000 } },
        { ultimaActualizacion: { toMillis: () => 3000 } },
      ],
      regionStatsMap: regMap,
      consolidadoDoc: { ultimaActualizacion: { toMillis: () => 4000 } },
    });
    expect(token).toBe('fb:3000:2000:4000');
  });

  it('fetchEvaluacionVersionToken realiza solo 1 getDoc cuando existe reporteUltimaActualizacion', async () => {
    const firestore = require('firebase/firestore');
    firestore.getDoc.mockResolvedValueOnce({
      exists: () => true,
      id: 'eval-1',
      data: () => ({
        reporteUltimaActualizacion: { toMillis: () => 999999 },
      }),
    });

    const result = await fetchEvaluacionVersionToken({} as any, 'eval-1', 2026, 5, {
      checkRegiones: true,
    });

    expect(result.token).toBe('eval:999999');
    expect(firestore.getDoc).toHaveBeenCalledTimes(1);
    expect(firestore.getDocs).not.toHaveBeenCalled();
  });

  it('invalida la caché de escuelas de la evaluación cuando cambia el versionToken', () => {
    setBrechasEvalCachedEntry('eval-1', {
      evaluacion: { id: 'eval-1' } as any,
      preguntas: [],
      directores: [],
      versionToken: 'eval:100',
    });
    setBrechasSchoolCachedEntry('eval-1_12345678', {
      estudiantes: [],
      metricas: {} as any,
      versionToken: 'eval:100',
    });
    expect(getBrechasSchoolCacheSnapshot()['eval-1_12345678']).toBeDefined();

    // Actualiza con versión nueva -> limpia escuelas de eval-1
    setBrechasEvalCachedEntry('eval-1', {
      evaluacion: { id: 'eval-1' } as any,
      preguntas: [],
      directores: [],
      versionToken: 'eval:200',
    });
    expect(getBrechasSchoolCacheSnapshot()['eval-1_12345678']).toBeUndefined();
    expect(getBrechasEvalCachedEntry('eval-1')?.versionToken).toBe('eval:200');
  });

  it('isCacheEntryFresh valida coincidencia exacta y maneja sesiones legacy', () => {
    expect(isCacheEntryFresh({ versionToken: 'eval:100', fromMemory: false }, 'eval:100')).toBe(
      true
    );
    expect(isCacheEntryFresh({ versionToken: 'eval:100', fromMemory: true }, 'eval:200')).toBe(
      false
    );
    expect(isCacheEntryFresh({ versionToken: null, fromMemory: true }, null)).toBe(true);
    expect(isCacheEntryFresh({ versionToken: null, fromMemory: false }, null)).toBe(false);
    expect(isCacheEntryFresh({ versionToken: null, fromMemory: true }, 'eval:300')).toBe(false);
  });

  it('persiste y recupera entradas de tendencia en caché', () => {
    setTendenciaCachedEntry('eval-t1', {
      bundle: { global: { totalEstudiantes: 50 }, byUgel: {} },
      versionToken: 'eval:500',
      year: 2026,
      month: 4,
    });
    expect(getTendenciaCachedEntry('eval-t1')?.bundle.global.totalEstudiantes).toBe(50);
  });
});
