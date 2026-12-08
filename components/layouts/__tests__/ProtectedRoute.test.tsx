import React from 'react';
import { render, act } from '@testing-library/react';
import ProtectedRoute from '../ProtectedRoute';

const mockPush = jest.fn();
const mockGetUserData = jest.fn();
const mockUnsubscribe = jest.fn();
let mockAuthStateCallback: ((user: any) => void) | null = null;
let mockCurrentUserData: any = {};

jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/admin/evaluaciones/evaluacion/reporte',
    push: mockPush,
  }),
}));

jest.mock('@/firebase/firebase.config', () => ({
  app: {},
  authPersistenceReady: Promise.resolve(),
}));

jest.mock('firebase/auth', () => ({
  getAuth: jest.fn(() => ({
    authStateReady: jest.fn(() => Promise.resolve()),
  })),
  onAuthStateChanged: jest.fn((_auth, cb) => {
    mockAuthStateCallback = cb;
    return mockUnsubscribe;
  }),
}));

jest.mock('@/features/hooks/useUsuario', () => () => ({
  getUserData: mockGetUserData,
}));

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    currentUserData: mockCurrentUserData,
  }),
}));

describe('ProtectedRoute', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthStateCallback = null;
    mockCurrentUserData = {};
  });

  it('limpia onAuthStateChanged al desmontarse y no redirige si el rol aún no está hidratado', async () => {
    mockCurrentUserData = { dni: '12345678' }; // sin rol todavía

    let unmountFn: () => void;
    await act(async () => {
      const rendered = render(
        <ProtectedRoute allowedRoles={[1, 4, 5, 0]}>
          <div>Contenido protegido</div>
        </ProtectedRoute>
      );
      unmountFn = rendered.unmount;
    });

    await act(async () => {
      mockAuthStateCallback?.({ uid: 'user-1' });
    });

    expect(mockGetUserData).toHaveBeenCalledTimes(1);
    expect(mockPush).not.toHaveBeenCalled();

    unmountFn!();
    expect(mockUnsubscribe).toHaveBeenCalledTimes(1);
  });

  it('redirige a /login si el rol está hidratado y no tiene permiso', async () => {
    mockCurrentUserData = { dni: '12345678', perfil: { rol: 3 } }; // docente en ruta especialista

    await act(async () => {
      render(
        <ProtectedRoute allowedRoles={[1, 4, 5, 0]}>
          <div>Contenido protegido</div>
        </ProtectedRoute>
      );
    });

    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  it('redirige a /login si authStateReady confirma que no hay usuario autenticado', async () => {
    await act(async () => {
      render(
        <ProtectedRoute allowedRoles={[1, 4, 5, 0]}>
          <div>Contenido protegido</div>
        </ProtectedRoute>
      );
    });

    await act(async () => {
      mockAuthStateCallback?.(null);
    });

    expect(mockPush).toHaveBeenCalledWith('/login');
  });
});
