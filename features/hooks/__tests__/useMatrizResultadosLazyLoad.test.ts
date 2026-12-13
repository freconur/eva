import { renderHook, waitFor, act } from '@testing-library/react';
import { useMatrizResultados } from '../useMatrizResultados';
import { fetchStageConsolidados } from '@/features/utils/fetchStageConsolidados';

const mockGetDocs = jest.fn();
const mockGetDoc = jest.fn();
const mockSetDoc = jest.fn();
const mockHttpsCallableFn = jest.fn();
const mockHttpsCallableFactory = jest.fn((..._args: any[]) => mockHttpsCallableFn);

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
  functions: {},
}));

jest.mock('firebase/functions', () => ({
  httpsCallable: (...args: any[]) => mockHttpsCallableFactory(...args),
}));

jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/admin/matriz-resultados',
    query: {},
    push: jest.fn(),
  }),
}));

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    categorias: [],
  }),
}));

jest.mock('@/features/utils/fetchStageConsolidados', () => ({
  fetchStageConsolidados: jest.fn().mockResolvedValue({
    directoresList: [],
    regionStatsMap: new Map(),
  }),
}));

jest.mock('firebase/firestore', () => ({
  collection: jest.fn((_db, path) => ({ path })),
  query: jest.fn((col) => col),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  doc: jest.fn((_db, col, id) => ({ path: `${col}/${id}` })),
  setDoc: (...args: any[]) => mockSetDoc(...args),
  updateDoc: jest.fn(),
  deleteField: jest.fn(),
  getDocs: (...args: any[]) => mockGetDocs(...args),
  getDoc: (...args: any[]) => mockGetDoc(...args),
}));

describe('useMatrizResultados lazy loading y Cloud Function', () => {
  beforeEach(() => {
    jest.clearAllMocks();

    mockHttpsCallableFn.mockResolvedValue({
      data: {
        success: true,
        cached: false,
        evaluacionesPorEtapa: [
          {
            etapa: { id: 'edi', codigo: 'EDI', nombre: 'Evaluación Diagnóstica', evaluacionId: 'eval-edi-2' },
            evaluacion: { id: 'eval-edi-2', nombre: 'EDI 2do Matemática' },
          },
        ],
        preguntasUnificadas: [{ id: 'q1', order: 1, pregunta: '¿Cuánto es 2+2?' }],
        matrizRows: [
          {
            index: 1,
            id: 1,
            nombre: 'Puno',
            nombreCorto: 'Puno',
            totalEstudiantes: { edi: 10 },
            rc: { edi: 4 },
            puntaje: { edi: 15 },
            niveles: [],
            preguntas: {},
          },
        ],
      },
    });

    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (ref.path === 'configuraciones/matriz_resultados') {
        return {
          exists: () => true,
          data: () => ({
            tituloComponente: 'MATRIZ REGIONAL GUARDADA',
            grados: {
              '2_2': {
                gradoId: 2,
                categoriaId: 2,
                ediId: 'eval-edi-2',
              },
            },
          }),
        };
      }
      if (ref.path === 'evaluaciones/eval-edi-2') {
        return {
          exists: () => true,
          id: 'eval-edi-2',
          data: () => ({
            nombre: 'EDI 2do Matemática',
            añoDelExamen: 2026,
            mesDelExamen: 3,
            nivelYPuntaje: [],
          }),
        };
      }
      return { exists: () => false, data: () => null };
    });

    mockGetDocs.mockImplementation(async () => ({
      empty: true,
      forEach: () => {},
    }));
  });

  it('no invoca Cloud Function ni consolidados mientras shouldLoadMatrix es false, y usa caché de sesión hasta reloadMatriz', async () => {
    const { result, rerender } = renderHook(
      ({ shouldLoadMatrix }) => useMatrizResultados({ shouldLoadMatrix }),
      { initialProps: { shouldLoadMatrix: false } }
    );

    await waitFor(() => {
      expect(result.current.loadingConfig).toBe(false);
      expect(result.current.loadingEvaluaciones).toBe(false);
    });

    // Mientras esté en Configuración, no debe llamar a la Cloud Function ni al fallback de cliente
    expect(mockHttpsCallableFn).not.toHaveBeenCalled();
    expect(fetchStageConsolidados).not.toHaveBeenCalled();
    expect(result.current.matrizRows).toEqual([]);
    expect(result.current.loadingMatriz).toBe(false);

    // Al hacer click en Tabla Comparativa, invoca getMatrizResultadosComparativa con forceRefresh: false
    rerender({ shouldLoadMatrix: true });

    await waitFor(() => {
      expect(mockHttpsCallableFn).toHaveBeenCalledTimes(1);
      expect(result.current.loadingMatriz).toBe(false);
    });

    expect(mockHttpsCallableFactory).toHaveBeenCalledWith(
      expect.anything(),
      'getMatrizResultadosComparativa',
      { timeout: 300000 }
    );
    expect(mockHttpsCallableFn).toHaveBeenCalledWith(
      expect.objectContaining({
        forceRefresh: false,
      })
    );
    expect(fetchStageConsolidados).not.toHaveBeenCalled();
    expect(result.current.matrizRows).toHaveLength(1);
    expect(result.current.matrizRows[0].nombre).toBe('Puno');

    // Volver a Configuración y regresar sin cambios no vuelve a llamar a la Cloud Function
    rerender({ shouldLoadMatrix: false });
    rerender({ shouldLoadMatrix: true });

    await waitFor(() => {
      expect(result.current.loadingMatriz).toBe(false);
    });
    expect(mockHttpsCallableFn).toHaveBeenCalledTimes(1);

    // El botón Actualizar (reloadMatriz) fuerza recarga con forceRefresh: true
    await act(async () => {
      await result.current.reloadMatriz();
    });
    expect(mockHttpsCallableFn).toHaveBeenCalledTimes(2);
    expect(mockHttpsCallableFn).toHaveBeenLastCalledWith(
      expect.objectContaining({
        forceRefresh: true,
      })
    );
  });

  it('usa fallback en cliente cuando la Cloud Function aún no está disponible (functions/not-found)', async () => {
    mockHttpsCallableFn.mockRejectedValueOnce({
      code: 'functions/not-found',
      message: 'not found',
    });

    const { result } = renderHook(() => useMatrizResultados({ shouldLoadMatrix: true }));

    await waitFor(() => {
      expect(result.current.loadingConfig).toBe(false);
      expect(fetchStageConsolidados).toHaveBeenCalledTimes(1);
      expect(result.current.loadingMatriz).toBe(false);
    });

    expect(result.current.matrizRows.length).toBe(14);
  });

  it('carga tituloComponente desde Firestore y lo persiste con saveTituloComponente', async () => {
    mockSetDoc.mockResolvedValueOnce(undefined);

    const { result } = renderHook(() => useMatrizResultados({ shouldLoadMatrix: false }));

    await waitFor(() => {
      expect(result.current.loadingConfig).toBe(false);
    });

    expect(result.current.tituloComponente).toBe('MATRIZ REGIONAL GUARDADA');

    await act(async () => {
      await result.current.saveTituloComponente('  NUEVO TÍTULO DREP  ');
    });

    expect(mockSetDoc).toHaveBeenCalledWith(
      { path: 'configuraciones/matriz_resultados' },
      expect.objectContaining({
        tituloComponente: 'NUEVO TÍTULO DREP',
      }),
      { merge: true }
    );
    expect(result.current.tituloComponente).toBe('NUEVO TÍTULO DREP');
  });
});
