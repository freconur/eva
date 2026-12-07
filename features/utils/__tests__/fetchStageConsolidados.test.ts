import { fetchStageConsolidados } from '../fetchStageConsolidados';
import { fetchConsolidadoJson } from '../fetchConsolidadoJson';

const mockGetDocs = jest.fn();
const mockGetDoc = jest.fn();

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_, path) => ({ path })),
  doc: jest.fn((_, path, id) => ({ path: `${path}/${id}` })),
  getDocs: (...args: any[]) => mockGetDocs(...args),
  getDoc: (...args: any[]) => mockGetDoc(...args),
}));

jest.mock('../fetchConsolidadoJson', () => ({
  fetchConsolidadoJson: jest.fn(),
}));

const makeSnap = (docs: Array<{ id: string; data: any }>) => ({
  empty: docs.length === 0,
  forEach: (cb: (d: any) => void) => {
    docs.forEach((item) => cb({ id: item.id, data: () => item.data }));
  },
});

describe('fetchStageConsolidados', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('resuelve en la fase 1 sin consultar meses alternativos cuando el mes principal tiene Storage JSON y regiones', async () => {
    mockGetDocs.mockImplementation((ref: { path: string }) => {
      if (ref.path.endsWith('/consolidados_realtime_regiones_2026_2')) {
        return Promise.resolve(
          makeSnap([{ id: '1', data: { regionId: 1, totalEstudiantes: 115 } }])
        );
      }
      return Promise.resolve(makeSnap([]));
    });

    mockGetDoc.mockImplementation((ref: { path: string }) => {
      if (ref.path.endsWith('/consolidados/directores_2026_2')) {
        return Promise.resolve({
          exists: () => true,
          data: () => ({ url: 'https://storage.googleapis.com/bucket/directores.json' }),
        });
      }
      return Promise.resolve({ exists: () => false });
    });

    (fetchConsolidadoJson as jest.Mock).mockResolvedValue({
      success: true,
      data: [{ dniDirector: '123', region: 1, totalEstudiantes: 10, promedioGlobal: 45 }],
    });

    const result = await fetchStageConsolidados({} as any, 'T3VxRlISJX2Mvo6IYf50', 2026, [2, 3, 4, 5]);

    // Solo las 4 llamadas getDocs + 1 getDoc de Fase 1 (ninguna llamada a meses 3, 4, 5)
    expect(mockGetDocs).toHaveBeenCalledTimes(4);
    expect(mockGetDoc).toHaveBeenCalledTimes(1);
    expect(fetchConsolidadoJson).toHaveBeenCalledWith(
      'T3VxRlISJX2Mvo6IYf50',
      'directores_2026_2',
      'https://storage.googleapis.com/bucket/directores.json'
    );
    expect(result.directoresList).toHaveLength(1);
    expect(result.regionStatsMap.get(1)?.totalEstudiantes).toBe(115);
  });

  it('prioriza consolidados_realtime_directores base cuando existe sin sufijo de mes', async () => {
    mockGetDocs.mockImplementation((ref: { path: string }) => {
      if (ref.path.endsWith('/consolidados_realtime_directores')) {
        return Promise.resolve(
          makeSnap([{ id: 'dir-1', data: { region: 3, totalEstudiantes: 50, sumaPuntajes: 2500 } }])
        );
      }
      if (ref.path.endsWith('/consolidados_realtime_regiones')) {
        return Promise.resolve(makeSnap([{ id: '3', data: { regionId: 3, totalEstudiantes: 50 } }]));
      }
      return Promise.resolve(makeSnap([]));
    });
    mockGetDoc.mockResolvedValue({ exists: () => false });

    const result = await fetchStageConsolidados({} as any, 'eval-ep1', 2026, [6, 3, 4]);

    expect(fetchConsolidadoJson).not.toHaveBeenCalled();
    expect(result.directoresList).toHaveLength(1);
    expect(result.directoresList[0].sumaPuntajes).toBe(2500);
    expect(result.regionStatsMap.get(3)?.totalEstudiantes).toBe(50);
  });

  it('consulta meses alternativos en paralelo cuando el mes principal no tiene datos', async () => {
    mockGetDocs.mockImplementation((ref: { path: string }) => {
      if (ref.path.endsWith('/consolidados_realtime_directores_2026_4')) {
        return Promise.resolve(
          makeSnap([{ id: 'dir-4', data: { region: 2, totalEstudiantes: 20 } }])
        );
      }
      if (ref.path.endsWith('/consolidados_realtime_regiones_2026_4')) {
        return Promise.resolve(makeSnap([{ id: '2', data: { regionId: 2, totalEstudiantes: 20 } }]));
      }
      return Promise.resolve(makeSnap([]));
    });
    mockGetDoc.mockResolvedValue({ exists: () => false });

    const result = await fetchStageConsolidados({} as any, 'eval-fallback', 2026, [12, 3, 4]);

    expect(result.directoresList).toHaveLength(1);
    expect(result.directoresList[0].id).toBe('dir-4');
    expect(result.regionStatsMap.get(2)?.totalEstudiantes).toBe(20);
  });
});
