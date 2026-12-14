import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import Navbar from '../Navbar';
import { INICIO_PALETTES } from '@/components/inicio/inicioPalettes';
import {
  applyNavbarThemeToRoot,
  deriveNavbarTheme,
  NAVBAR_PALETTES,
} from '@/features/utils/navbarTheme';

const mockShowSidebarValue = jest.fn();
const mockLogout = jest.fn();
const mockPush = jest.fn();

let mockAsPath = '/admin/evaluaciones/detalle';
let mockCurrentUserData: any = {
  dni: '12345678',
  nombres: 'Ana María',
  apellidos: 'Torres Quispe',
  region: 2,
  rol: 4,
  institucion: 'IE Emblemática San Carlos',
  nivelDeInstitucion: [1, 2],
  perfil: { rol: 4, nombre: 'Especialista DREP' },
};

jest.mock('next/router', () => ({
  useRouter: () => ({
    asPath: mockAsPath,
    pathname: mockAsPath,
    push: mockPush,
  }),
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, prefetch: _prefetch, ...rest }: any) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    showSidebar: false,
    currentUserData: mockCurrentUserData,
  }),
}));

jest.mock('@/features/hooks/useRolUsers', () => ({
  useRolUsers: () => ({
    showSidebarValue: mockShowSidebarValue,
  }),
}));

jest.mock('@/features/hooks/useUsuario', () => ({
  __esModule: true,
  default: () => ({
    logout: mockLogout,
  }),
}));

jest.mock('@/features/hooks/useActiveUsers', () => ({
  useActiveUsers: () => ({
    activeUsers: 14,
    isLoading: false,
  }),
}));

let mockPalette = INICIO_PALETTES[0];
jest.mock('@/features/hooks/useInicioConfig', () => ({
  useInicioConfig: () => ({
    palette: mockPalette,
  }),
}));

jest.mock('@/modals/ModalConfirmarLogout', () => ({
  __esModule: true,
  default: ({ onClose, onConfirm }: any) => (
    <div data-testid="logout-modal">
      <button type="button" onClick={onConfirm}>
        Confirmar salida
      </button>
      <button type="button" onClick={onClose}>
        Cancelar
      </button>
    </div>
  ),
}));

describe('Navbar con patrón de diseño de /inicio', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAsPath = '/admin/evaluaciones/detalle';
    mockPalette = INICIO_PALETTES[0];
    mockCurrentUserData = {
      dni: '12345678',
      nombres: 'Ana María',
      apellidos: 'Torres Quispe',
      region: 2,
      rol: 4,
      institucion: 'IE Emblemática San Carlos',
      nivelDeInstitucion: [1, 2],
      perfil: { rol: 4, nombre: 'Especialista DREP' },
    };
  });

  it('sincroniza todo el navbar (barra, breadcrumbs y dropdown de usuario) con la configuración de branding (--color-navbar-*)', () => {
    expect(NAVBAR_PALETTES).toHaveLength(10);

    // Simular paleta manual amarilla configurada en Personalización
    applyNavbarThemeToRoot(document.documentElement, '#f5c518');
    const customYellowTheme = deriveNavbarTheme('#f5c518');
    expect(customYellowTheme.barContrastHex).toBe('#0f172a');
    expect(customYellowTheme.barGradientEndHex).not.toBe('#f5c518');
    expect(document.documentElement.style.getPropertyValue('--color-navbar-bg')).toBe('#f5c518');
    expect(document.documentElement.style.getPropertyValue('--color-navbar-end')).toBe(
      customYellowTheme.barGradientEndHex
    );
    expect(document.documentElement.style.getPropertyValue('--color-navbar-deep')).toBe(
      customYellowTheme.deepHex
    );

    render(<Navbar />);

    const navbar = screen.getByTestId('main-navbar');
    expect(navbar.style.backgroundColor).toBe(
      'var(--color-navbar-bg, var(--color-principal, #163297))'
    );
    expect(navbar.style.backgroundImage).toContain('linear-gradient');
    expect(navbar.style.backgroundImage).toContain('var(--color-navbar-end');
    expect(navbar.style.color).toBe(
      'var(--color-navbar-contrast, var(--color-principal-contrast, #ffffff))'
    );

    const navBreadcrumbs = screen.getByRole('navigation', { name: 'Ruta de navegación' });
    expect(navBreadcrumbs).toHaveClass('hidden', 'md:block');

    const currentCrumb = screen.getByTestId('navbar-breadcrumb-current');
    expect(currentCrumb).toHaveTextContent('Detalle');
    expect(currentCrumb).toHaveAttribute('aria-current', 'page');
    expect(currentCrumb.style.color).toBe(
      'var(--color-navbar-contrast, var(--color-principal-contrast, #ffffff))'
    );

    const activeBadge = screen.getByTestId('active-users-badge');
    expect(activeBadge.style.color).toBe(
      'var(--color-navbar-contrast, var(--color-principal-contrast, #ffffff))'
    );

    const userTrigger = screen.getByRole('button', { name: 'Menú de usuario' });
    expect(userTrigger.style.color).toBe('rgb(255, 255, 255)');

    fireEvent.click(screen.getByRole('button', { name: 'Menú de usuario' }));
    const dropdownHeader = screen.getByTestId('navbar-user-dropdown-header');
    expect(dropdownHeader.style.backgroundColor).toBe('var(--color-navbar-deep, #10246e)');

    const homeLink = screen.getByRole('link', { name: 'Ir a Inicio' });
    expect(homeLink).toHaveAttribute('href', '/inicio');
  });

  it('muestra el badge de usuarios en línea solo para administradores/DREP y oculta rutas no navegables como enlace', () => {
    const { rerender } = render(<Navbar />);
    expect(screen.getByText('14')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Evaluaciones' })).toHaveAttribute(
      'href',
      '/admin/evaluaciones'
    );

    mockCurrentUserData = {
      ...mockCurrentUserData,
      rol: 3,
      perfil: { rol: 3, nombre: 'Docente' },
    };
    rerender(<Navbar />);
    expect(screen.queryByText('14')).not.toBeInTheDocument();
  });

  it('expande el dropdown reemplazando visualmente la píldora, anima el cierre y devuelve el foco al botón', () => {
    jest.useFakeTimers();
    try {
      render(<Navbar />);

      const navbar = screen.getByTestId('main-navbar');
      const trigger = screen.getByRole('button', { name: 'Menú de usuario' });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(trigger).not.toHaveAttribute('aria-haspopup');
      expect(navbar.style.zIndex).toBe('');

      fireEvent.click(trigger);
      expect(trigger).toHaveAttribute('aria-expanded', 'true');
      expect(navbar.style.zIndex).toBe('700');
      const dropdown = screen.getByTestId('navbar-user-dropdown');
      expect(dropdown).toHaveClass('top-0', 'right-0');
      expect(dropdown).toHaveAttribute('data-state', 'open');
      expect(screen.getByText('DNI: 12345678')).toBeInTheDocument();
      expect(screen.getByText('IE Emblemática San Carlos')).toBeInTheDocument();
      expect(screen.getByText('Primaria y Secundaria')).toBeInTheDocument();
      expect(screen.getByText('Dirección Regional de Educación de Puno')).toBeInTheDocument();
      expect(screen.getAllByText('DREP').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByRole('link', { name: /Mi cuenta/i })).toHaveAttribute('href', '/mi-cuenta');

      fireEvent.keyDown(document, { key: 'Escape' });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(document.activeElement).toBe(trigger);
      expect(dropdown).toHaveAttribute('data-state', 'closing');
      expect(navbar.style.zIndex).toBe('700');

      // Al completar la animación de cierre se desmonta limpiamente
      React.act(() => {
        jest.advanceTimersByTime(250);
      });
      expect(screen.queryByTestId('navbar-user-dropdown')).not.toBeInTheDocument();
      expect(navbar.style.zIndex).toBe('');

      // También permite cerrar con el botón contraer en la cabecera del card
      fireEvent.click(trigger);
      fireEvent.click(screen.getByRole('button', { name: 'Contraer menú de usuario' }));
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByTestId('navbar-user-dropdown')).toHaveAttribute('data-state', 'closing');
    } finally {
      jest.useRealTimers();
    }
  });

  it('permite abrir el modal de cierre de sesión y confirmar logout', () => {
    render(<Navbar />);

    fireEvent.click(screen.getByRole('button', { name: 'Menú de usuario' }));
    fireEvent.click(screen.getByRole('button', { name: /Cerrar sesión/i }));

    expect(screen.getByTestId('logout-modal')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Confirmar salida' }));

    expect(mockLogout).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith('/login');
  });

  it('dispara toggle del menú lateral desde el botón móvil', () => {
    render(<Navbar />);
    const menuBtn = screen.getByRole('button', { name: 'Abrir menú lateral' });
    fireEvent.click(menuBtn);
    expect(mockShowSidebarValue).toHaveBeenCalledWith(false);
  });

  it('aplica el filtro tonal de paleta a la foto del trigger y del dropdown cuando el usuario tiene foto', () => {
    mockCurrentUserData = {
      ...mockCurrentUserData,
      foto: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    };

    render(<Navbar />);
    expect(screen.getByTestId('navbar-trigger-avatar')).toHaveClass('rounded-full');
    expect(screen.getAllByTestId('navbar-avatar-photo-tint')).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Menú de usuario' }));
    expect(screen.getByTestId('navbar-dropdown-avatar')).toHaveClass('rounded-full');
    expect(screen.getAllByTestId('navbar-avatar-photo-tint')).toHaveLength(2);
  });
});
