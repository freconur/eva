import { renderHook, act } from '@testing-library/react';
import {
  useDirectorTabsConfig,
  DEFAULT_DIRECTOR_TAB_VISIBILITY,
  DEFAULT_EVOLUCION_VISIBILITY_BY_ROLE,
  DEFAULT_EVOLUCION_NIVELES_BY_ROLE,
  DEFAULT_EVOLUCION_ESPECIALISTA_NIVELES,
  DEFAULT_EVOLUCION_EXPORT_BY_ROLE,
  DEFAULT_EVOLUCION_QR_BY_ROLE,
  DEFAULT_EVOLUCION_PHOTOS_BY_ROLE,
  DEFAULT_EVOLUCION_CATEGORIAS_RING_BY_ROLE,
  isEvolucionVisibleForRole,
  isEvolucionExportAllowedForRole,
  isEvolucionCategoriasRingEnabledForRole,
  isEvolucionVisibleForEspecialista,
  resolveEvaluacionNivel,
} from '../useDirectorTabsConfig';

// Mock de Firestore
const mockSetDoc = jest.fn().mockResolvedValue(undefined);
let snapshotCallback: ((snap: any) => void) | null = null;

jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  doc: jest.fn((_db, collection, docId) => ({ path: `${collection}/${docId}` })),
  setDoc: (...args: any[]) => mockSetDoc(...args),
  onSnapshot: jest.fn((_docRef, cb) => {
    snapshotCallback = cb;
    return () => {};
  }),
}));

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: jest.fn(() => ({
    currentUserData: { dni: 'admin123', rol: 4 },
  })),
}));

jest.mock('react-toastify', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    warning: jest.fn(),
  },
}));

describe('useDirectorTabsConfig Hook', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    snapshotCallback = null;
  });

  it('inicia con todas las pestañas visibles por defecto (tabVisibility)', () => {
    const { result } = renderHook(() => useDirectorTabsConfig());
    expect(result.current.tabVisibility).toEqual(DEFAULT_DIRECTOR_TAB_VISIBILITY);
    expect(result.current.tabVisibility.evolucion).toBe(true);
  });

  it('actualiza la visibilidad de una pestaña cuando llega un snapshot con tabVisibility', () => {
    const { result } = renderHook(() => useDirectorTabsConfig());

    expect(result.current.tabVisibility.evolucion).toBe(true);

    // Simular actualización en tiempo real desde Firestore
    act(() => {
      if (snapshotCallback) {
        snapshotCallback({
          exists: () => true,
          data: () => ({
            tabVisibility: {
              evolucion: false,
            },
          }),
        });
      }
    });

    expect(result.current.tabVisibility.evolucion).toBe(false);
    expect(result.current.tabVisibility.grilla).toBe(true);
  });

  it('guarda correctamente la visibilidad con saveTabVisibility y setDoc en Firestore', async () => {
    const { result } = renderHook(() => useDirectorTabsConfig());

    let success = false;
    await act(async () => {
      success = await result.current.saveTabVisibility('evolucion', false);
    });

    expect(success).toBe(true);
    expect(result.current.tabVisibility.evolucion).toBe(false);
    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'configuraciones/reporte_director_tabs' }),
      expect.objectContaining({
        tabVisibility: {
          evolucion: false,
        },
      }),
      { merge: true }
    );
  });

  it('inicia evolucionExportByRole habilitado por defecto para docente y director', () => {
    const { result } = renderHook(() => useDirectorTabsConfig());
    expect(result.current.evolucionExportByRole).toEqual(DEFAULT_EVOLUCION_EXPORT_BY_ROLE);
    expect(result.current.evolucionExportByRole.docente).toBe(true);
    expect(result.current.evolucionExportByRole.director).toBe(true);
    expect(result.current.evolucionExportByRole.especialista).toBe(true);
  });

  it('actualiza evolucionExportByRole en tiempo real desde snapshot y guarda por rol', async () => {
    const { result } = renderHook(() => useDirectorTabsConfig());

    act(() => {
      if (snapshotCallback) {
        snapshotCallback({
          exists: () => true,
          data: () => ({
            evolucionExportByRole: {
              docente: false,
            },
          }),
        });
      }
    });

    expect(result.current.evolucionExportByRole.docente).toBe(false);
    expect(result.current.evolucionExportByRole.director).toBe(true);

    let success = false;
    await act(async () => {
      success = await result.current.saveEvolucionExportByRole('director', false);
    });

    expect(success).toBe(true);
    expect(result.current.evolucionExportByRole.director).toBe(false);
    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'configuraciones/reporte_director_tabs' }),
      expect.objectContaining({
        evolucionExportByRole: {
          director: false,
        },
      }),
      { merge: true }
    );
  });

  it('maneja evolucionQrByRole y evolucionPhotosByRole por defecto, en snapshots y al guardar por rol', async () => {
    const { result } = renderHook(() => useDirectorTabsConfig());
    expect(result.current.evolucionQrByRole).toEqual(DEFAULT_EVOLUCION_QR_BY_ROLE);
    expect(result.current.evolucionPhotosByRole).toEqual(DEFAULT_EVOLUCION_PHOTOS_BY_ROLE);

    act(() => {
      if (snapshotCallback) {
        snapshotCallback({
          exists: () => true,
          data: () => ({
            evolucionQrByRole: { docente: false },
            evolucionPhotosByRole: { director: false },
          }),
        });
      }
    });

    expect(result.current.evolucionQrByRole.docente).toBe(false);
    expect(result.current.evolucionQrByRole.director).toBe(true);
    expect(result.current.evolucionPhotosByRole.docente).toBe(true);
    expect(result.current.evolucionPhotosByRole.director).toBe(false);

    await act(async () => {
      await result.current.saveEvolucionExportByRole('especialista', false);
      await result.current.saveEvolucionQrByRole('director', false);
      await result.current.saveEvolucionPhotosByRole('docente', false);
    });

    expect(result.current.evolucionExportByRole.especialista).toBe(false);
    expect(result.current.evolucionQrByRole.director).toBe(false);
    expect(result.current.evolucionPhotosByRole.docente).toBe(false);
    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'configuraciones/reporte_director_tabs' }),
      expect.objectContaining({
        evolucionExportByRole: { especialista: false },
      }),
      { merge: true }
    );
    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'configuraciones/reporte_director_tabs' }),
      expect.objectContaining({
        evolucionQrByRole: { director: false },
      }),
      { merge: true }
    );
    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'configuraciones/reporte_director_tabs' }),
      expect.objectContaining({
        evolucionPhotosByRole: { docente: false },
      }),
      { merge: true }
    );
  });

  it('maneja evolucionVisibilityByRole por defecto, en snapshots, al guardar por rol y en isEvolucionVisibleForRole', async () => {
    const { result } = renderHook(() => useDirectorTabsConfig());
    expect(result.current.evolucionVisibilityByRole).toEqual(DEFAULT_EVOLUCION_VISIBILITY_BY_ROLE);

    act(() => {
      if (snapshotCallback) {
        snapshotCallback({
          exists: () => true,
          data: () => ({
            tabVisibility: { evolucion: true },
            evolucionVisibilityByRole: { especialista: false },
          }),
        });
      }
    });

    expect(
      isEvolucionVisibleForRole(result.current.evolucionVisibilityByRole, 'docente')
    ).toBe(true);
    expect(
      isEvolucionVisibleForRole(result.current.evolucionVisibilityByRole, 'especialista')
    ).toBe(false);

    await act(async () => {
      await result.current.saveEvolucionVisibilityByRole('director', false);
    });

    expect(result.current.evolucionVisibilityByRole.director).toBe(false);
    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'configuraciones/reporte_director_tabs' }),
      expect.objectContaining({
        evolucionVisibilityByRole: { director: false },
      }),
      { merge: true }
    );
  });

  it('maneja evolucionNivelesByRole por rol (docente, director, especialista), compatibilidad con evolucionEspecialistaNiveles e isEvolucionVisibleForRole', async () => {
    const { result } = renderHook(() => useDirectorTabsConfig());
    expect(result.current.evolucionNivelesByRole).toEqual(DEFAULT_EVOLUCION_NIVELES_BY_ROLE);
    expect(result.current.evolucionEspecialistaNiveles).toEqual(
      DEFAULT_EVOLUCION_ESPECIALISTA_NIVELES
    );

    act(() => {
      if (snapshotCallback) {
        snapshotCallback({
          exists: () => true,
          data: () => ({
            evolucionVisibilityByRole: { docente: true, director: true, especialista: true },
            evolucionNivelesByRole: {
              docente: { 0: true, 1: false, 2: true },
              director: { 0: false, 1: true, 2: false },
            },
            evolucionEspecialistaNiveles: { 0: false, 1: true, 2: false },
          }),
        });
      }
    });

    expect(result.current.evolucionNivelesByRole.docente).toEqual({ 0: true, 1: false, 2: true });
    expect(result.current.evolucionNivelesByRole.director).toEqual({ 0: false, 1: true, 2: false });
    expect(result.current.evolucionEspecialistaNiveles).toEqual({ 0: false, 1: true, 2: false });

    expect(resolveEvaluacionNivel({ nivel: 1 })).toBe(1);
    expect(resolveEvaluacionNivel({ grado: 8 })).toBe(2);

    expect(
      isEvolucionVisibleForRole(
        result.current.evolucionVisibilityByRole,
        'docente',
        result.current.evolucionNivelesByRole,
        { nivel: 1 }
      )
    ).toBe(false);
    expect(
      isEvolucionVisibleForRole(
        result.current.evolucionVisibilityByRole,
        'docente',
        result.current.evolucionNivelesByRole,
        { nivel: 2 }
      )
    ).toBe(true);
    expect(
      isEvolucionVisibleForRole(
        result.current.evolucionVisibilityByRole,
        'director',
        result.current.evolucionNivelesByRole,
        { nivel: 1 }
      )
    ).toBe(true);
    expect(
      isEvolucionVisibleForRole(
        result.current.evolucionVisibilityByRole,
        'director',
        result.current.evolucionNivelesByRole,
        { nivel: 2 }
      )
    ).toBe(false);
    expect(
      isEvolucionVisibleForEspecialista(
        result.current.evolucionVisibilityByRole,
        result.current.evolucionEspecialistaNiveles,
        { nivel: 1 }
      )
    ).toBe(true);
    expect(
      isEvolucionVisibleForEspecialista(
        result.current.evolucionVisibilityByRole,
        result.current.evolucionEspecialistaNiveles,
        { nivel: 2 }
      )
    ).toBe(false);

    await act(async () => {
      await result.current.saveEvolucionNivelByRole('docente', 1, true);
      await result.current.saveEvolucionEspecialistaNivel(2, true);
    });

    expect(result.current.evolucionNivelesByRole.docente[1]).toBe(true);
    expect(result.current.evolucionEspecialistaNiveles[2]).toBe(true);
    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'configuraciones/reporte_director_tabs' }),
      expect.objectContaining({
        evolucionNivelesByRole: { docente: { 1: true } },
      }),
      { merge: true }
    );
    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'configuraciones/reporte_director_tabs' }),
      expect.objectContaining({
        evolucionNivelesByRole: { especialista: { 2: true } },
        evolucionEspecialistaNiveles: { 2: true },
      }),
      { merge: true }
    );
  });

  it('maneja evolucionExportNivelesByRole, saveEvolucionExportNivelByRole e isEvolucionExportAllowedForRole', async () => {
    const { result } = renderHook(() => useDirectorTabsConfig());
    expect(result.current.evolucionExportNivelesByRole).toEqual(DEFAULT_EVOLUCION_NIVELES_BY_ROLE);

    act(() => {
      if (snapshotCallback) {
        snapshotCallback({
          exists: () => true,
          data: () => ({
            evolucionExportByRole: { docente: true, director: false, especialista: true },
            evolucionExportNivelesByRole: {
              docente: { 0: true, 1: true, 2: false },
              especialista: { 0: false, 1: true, 2: true },
            },
          }),
        });
      }
    });

    expect(
      isEvolucionExportAllowedForRole(
        result.current.evolucionExportByRole,
        'docente',
        result.current.evolucionExportNivelesByRole,
        { nivel: 1 }
      )
    ).toBe(true);
    expect(
      isEvolucionExportAllowedForRole(
        result.current.evolucionExportByRole,
        'docente',
        result.current.evolucionExportNivelesByRole,
        { nivel: 2 }
      )
    ).toBe(false);
    expect(
      isEvolucionExportAllowedForRole(
        result.current.evolucionExportByRole,
        'director',
        result.current.evolucionExportNivelesByRole,
        { nivel: 1 }
      )
    ).toBe(false);
    expect(
      isEvolucionExportAllowedForRole(
        result.current.evolucionExportByRole,
        'especialista',
        result.current.evolucionExportNivelesByRole,
        { grado: 12 }
      )
    ).toBe(false);

    await act(async () => {
      await result.current.saveEvolucionExportNivelByRole('docente', 2, true);
    });

    expect(result.current.evolucionExportNivelesByRole.docente[2]).toBe(true);
    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'configuraciones/reporte_director_tabs' }),
      expect.objectContaining({
        evolucionExportNivelesByRole: { docente: { 2: true } },
      }),
      { merge: true }
    );
  });

  it('maneja evolucionCategoriasRingByRole, evolucionCategoriasRingNivelesByRole e isEvolucionCategoriasRingEnabledForRole', async () => {
    const { result } = renderHook(() => useDirectorTabsConfig());
    expect(result.current.evolucionCategoriasRingByRole).toEqual(
      DEFAULT_EVOLUCION_CATEGORIAS_RING_BY_ROLE
    );
    expect(result.current.evolucionCategoriasRingNivelesByRole).toEqual(
      DEFAULT_EVOLUCION_NIVELES_BY_ROLE
    );

    act(() => {
      if (snapshotCallback) {
        snapshotCallback({
          exists: () => true,
          data: () => ({
            evolucionCategoriasRingByRole: { docente: true, director: false, especialista: true },
            evolucionCategoriasRingNivelesByRole: {
              docente: { 0: true, 1: true, 2: false },
              especialista: { 0: false, 1: true, 2: true },
            },
          }),
        });
      }
    });

    expect(
      isEvolucionCategoriasRingEnabledForRole(
        result.current.evolucionCategoriasRingByRole,
        'docente',
        result.current.evolucionCategoriasRingNivelesByRole,
        { nivel: 1 }
      )
    ).toBe(true);
    expect(
      isEvolucionCategoriasRingEnabledForRole(
        result.current.evolucionCategoriasRingByRole,
        'docente',
        result.current.evolucionCategoriasRingNivelesByRole,
        { nivel: 2 }
      )
    ).toBe(false);
    expect(
      isEvolucionCategoriasRingEnabledForRole(
        result.current.evolucionCategoriasRingByRole,
        'director',
        result.current.evolucionCategoriasRingNivelesByRole,
        { nivel: 1 }
      )
    ).toBe(false);
    expect(
      isEvolucionCategoriasRingEnabledForRole(
        result.current.evolucionCategoriasRingByRole,
        'especialista',
        result.current.evolucionCategoriasRingNivelesByRole,
        { nivel: 0 }
      )
    ).toBe(false);

    await act(async () => {
      await result.current.saveEvolucionCategoriasRingByRole('director', true);
      await result.current.saveEvolucionCategoriasRingNivelByRole('docente', 2, true);
    });

    expect(result.current.evolucionCategoriasRingByRole.director).toBe(true);
    expect(result.current.evolucionCategoriasRingNivelesByRole.docente[2]).toBe(true);
    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'configuraciones/reporte_director_tabs' }),
      expect.objectContaining({
        evolucionCategoriasRingByRole: { director: true },
      }),
      { merge: true }
    );
    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({ path: 'configuraciones/reporte_director_tabs' }),
      expect.objectContaining({
        evolucionCategoriasRingNivelesByRole: { docente: { 2: true } },
      }),
      { merge: true }
    );
  });
});
