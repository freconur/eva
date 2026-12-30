import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Login from '@/pages/login';

const mockSignIn = jest.fn();
const mockDispatch = jest.fn();
const mockReplace = jest.fn();
const mockPrefetch = jest.fn().mockResolvedValue(undefined);
let mockGlobalState: any = {
  currentUserData: {},
  loaderLogin: false,
  warningLogin: '',
};
let mockAuthCallback: ((user: any) => void) | null = null;

jest.mock('next/router', () => ({
  useRouter: () => ({
    query: {},
    replace: mockReplace,
    push: jest.fn(),
    prefetch: mockPrefetch,
  }),
}));

jest.mock('next/image', () => (props: any) => <img alt={props.alt || ''} />);

jest.mock('@/features/hooks/useUsuario', () => ({
  __esModule: true,
  default: () => ({
    signIn: mockSignIn,
  }),
}));

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => mockGlobalState,
  useGlobalContextDispatch: () => mockDispatch,
}));

jest.mock('@/firebase/firebase.config', () => ({
  app: {},
}));

jest.mock('firebase/auth', () => ({
  getAuth: jest.fn(() => ({})),
  onAuthStateChanged: jest.fn((_auth, cb) => {
    mockAuthCallback = cb;
    return jest.fn();
  }),
}));

describe('Login page', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAuthCallback = null;
    mockGlobalState = {
      currentUserData: {},
      loaderLogin: false,
      warningLogin: '',
    };
  });

  it('permite alternar visibilidad de contraseña y hace trim al correo antes de llamar a signIn', () => {
    render(<Login />);

    const emailInput = screen.getByLabelText(/correo electrónico/i) as HTMLInputElement;
    const passwordInput = screen.getByLabelText(/^contraseña$/i) as HTMLInputElement;
    const toggleBtn = screen.getByRole('button', { name: /mostrar contraseña/i });

    expect(passwordInput.type).toBe('password');
    fireEvent.click(toggleBtn);
    expect(passwordInput.type).toBe('text');

    fireEvent.change(emailInput, { target: { value: '  usuario@eva.com  ' } });
    fireEvent.change(passwordInput, { target: { value: 'secret123' } });
    fireEvent.click(screen.getByRole('button', { name: /ingresar/i }));

    expect(mockSignIn).toHaveBeenCalledWith({
      usuario: 'usuario@eva.com',
      contrasena: 'secret123',
    });
  });

  it('no llama a signIn si los campos están vacíos y despacha advertencia', () => {
    render(<Login />);

    fireEvent.click(screen.getByRole('button', { name: /ingresar/i }));

    expect(mockSignIn).not.toHaveBeenCalled();
    expect(mockDispatch).toHaveBeenCalledWith(
      expect.objectContaining({
        payload: expect.stringMatching(/ingresa tu correo/i),
      })
    );
  });

  it('deshabilita inputs y botón durante loaderLogin y bloquea doble envío', () => {
    mockGlobalState = {
      currentUserData: {},
      loaderLogin: true,
      warningLogin: '',
    };

    render(<Login />);

    const submitBtn = screen.getByRole('button', { name: /validando datos/i });
    expect(submitBtn).toBeDisabled();
    expect(screen.getByLabelText(/correo electrónico/i)).toBeDisabled();
    expect(screen.getByLabelText(/^contraseña$/i)).toBeDisabled();
  });

  it('redirige con router.replace cuando el usuario está autenticado con rol 0', () => {
    mockGlobalState = {
      currentUserData: { rol: 0 },
      loaderLogin: false,
      warningLogin: '',
    };

    render(<Login />);
    mockAuthCallback?.({ uid: 'uid-admin-0' });

    expect(mockReplace).toHaveBeenCalledWith('/inicio');
  });
});
