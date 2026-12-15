import React from 'react';
import { act, render, screen, fireEvent, waitFor } from '@testing-library/react';
import { InicioBienvenida } from '../InicioBienvenida';
import { buildCustomInicioPalette, getInicioPalette } from '../inicioPalettes';
import { EVALUACIONES_COLOR_THEMES } from '@/components/evaluaciones/evaluacionesColorThemes';
import { DEFAULT_WELCOME_MESSAGES_BY_ROLE } from '../inicioWelcomeMessages';

const mockSetDoc = jest.fn().mockResolvedValue(undefined);
let snapshotCallback: ((snap: any) => void) | null = null;

const mockCurrentUserData: any = {
  dni: '12345678',
  nombres: 'María Elena',
  apellidos: 'Quispe Mamani',
  region: 2,
  rol: 1,
  perfil: { rol: 1, nombre: 'Especialista UGEL' },
};

jest.mock('next/head', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: any) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn((_db, col, id) => ({ path: `${col}/${id}` })),
  onSnapshot: jest.fn((_ref, onNext) => {
    snapshotCallback = onNext;
    return jest.fn();
  }),
  setDoc: (...args: any[]) => mockSetDoc(...args),
}));

jest.mock('react-toastify', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    currentUserData: mockCurrentUserData,
    showSidebar: false,
  }),
}));

jest.mock('@/features/hooks/useRolUsers', () => ({
  useRolUsers: () => ({
    showSidebarValue: jest.fn(),
    toggleSidebarCollapsed: jest.fn(),
  }),
}));

const mockCanAccessGe = jest.fn((..._args: any[]) => true);
const mockCanAccessMatriz = jest.fn((..._args: any[]) => true);
const mockHasPermission = jest.fn((..._args: any[]) => true);
let mockCustomItems: any[] = [];

jest.mock('@/features/context/SidebarLabelsContext', () => ({
  useSidebarLabels: () => ({
    getLabel: (_key: string, fallback?: string) => fallback || '',
    customItems: mockCustomItems,
    sidebarOrder: {},
    sidebarPlacements: {},
  }),
}));

jest.mock('@/features/hooks/useGestionEstrategicaConfig', () => ({
  useGestionEstrategicaConfig: () => ({
    accesoConfig: {},
  }),
  canUserAccessGestionEstrategica: (...args: any[]) => mockCanAccessGe(...args),
}));

jest.mock('@/features/hooks/useMatrizAccesoConfig', () => ({
  useMatrizAccesoConfig: () => ({
    accesoRoles: {},
  }),
  canUserAccessMatriz: (...args: any[]) => mockCanAccessMatriz(...args),
  getUserInstitutionLevels: () => null,
}));

jest.mock('@/features/hooks/usePermissions', () => ({
  usePermissions: () => ({
    hasPermission: (...args: any[]) => mockHasPermission(...args),
  }),
}));

describe('InicioBienvenida (/inicio)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    snapshotCallback = null;
    mockCurrentUserData.rol = 1;
    mockCurrentUserData.perfil = { rol: 1, nombre: 'Especialista UGEL' };
    mockCurrentUserData.region = 2;
    delete mockCurrentUserData.institucion;
    mockCustomItems = [];
    mockCanAccessGe.mockReturnValue(true);
    mockCanAccessMatriz.mockReturnValue(true);
    mockHasPermission.mockReturnValue(true);
  });

  it('muestra la UGEL del usuario en el hero y un mensaje de bienvenida independiente para cada rol', () => {
    const roleCases = [
      {
        rol: 1,
        label: 'Especialista UGEL',
        region: 2,
        expectedUgel: 'UGEL San Román',
        expectedWelcome: DEFAULT_WELCOME_MESSAGES_BY_ROLE.especialista,
      },
      {
        rol: 2,
        label: 'Director',
        region: 1,
        expectedUgel: 'UGEL Puno',
        expectedWelcome: DEFAULT_WELCOME_MESSAGES_BY_ROLE.director,
      },
      {
        rol: 3,
        label: 'Docente',
        region: 5,
        expectedUgel: 'UGEL El Collao',
        expectedWelcome: DEFAULT_WELCOME_MESSAGES_BY_ROLE.docente,
      },
      {
        rol: 4,
        label: 'admin',
        region: 2,
        expectedUgel: 'Dirección Regional de Educación de Puno',
        expectedRoleBadge: 'DREP',
        expectedWelcome: DEFAULT_WELCOME_MESSAGES_BY_ROLE.admin,
      },
      {
        rol: 5,
        label: 'Especialista Regional',
        region: undefined,
        expectedUgel: 'Dirección Regional de Educación de Puno',
        expectedRoleBadge: 'Especialista Regional',
        expectedWelcome: DEFAULT_WELCOME_MESSAGES_BY_ROLE.regional,
      },
    ];

    expect(new Set(roleCases.map((c) => c.expectedWelcome)).size).toBe(5);

    for (const roleCase of roleCases) {
      mockCurrentUserData.rol = roleCase.rol;
      mockCurrentUserData.perfil = { rol: roleCase.rol, nombre: roleCase.label };
      mockCurrentUserData.region = roleCase.region;

      const { unmount } = render(<InicioBienvenida />);

      const defaultPalette = getInicioPalette('blue');
      const heroTitle = screen.getByText('Hola, María Elena Quispe Mamani');
      expect(heroTitle).toBeInTheDocument();
      expect(heroTitle).toHaveStyle({ color: defaultPalette.cardSurfaceHex });
      const misDatosLink = screen.getByRole('link', { name: /Ir a Mis datos/i });
      expect(misDatosLink).toHaveAttribute('href', '/mi-cuenta');
      expect(misDatosLink).toHaveStyle({ backgroundColor: defaultPalette.btnBgHex });
      expect(screen.getByTestId('inicio-backdrop')).toHaveStyle({
        backgroundColor: defaultPalette.pageBgHex,
      });
      const topBanner = screen.getByTestId('inicio-top-banner-bg');
      expect(topBanner.querySelector('img')).toHaveAttribute('src', '/picture-welcome.webp');
      expect(screen.getByTestId('inicio-ugel-badge')).toHaveTextContent(roleCase.expectedUgel);
      if ('expectedRoleBadge' in roleCase && roleCase.expectedRoleBadge) {
        expect(screen.getByTestId('inicio-role-badge')).toHaveTextContent(
          roleCase.expectedRoleBadge
        );
      }
      expect(screen.getByTestId('inicio-welcome-message')).toHaveTextContent(
        roleCase.expectedWelcome
      );

      unmount();
    }
  });

  it('expone la paleta cromática de 11 temas por rol y permite al rol Admin/DREP guardarla en Firestore', async () => {
    expect(EVALUACIONES_COLOR_THEMES).toHaveLength(11);

    // Un docente no debe ver el botón de configuración de paleta
    mockCurrentUserData.rol = 3;
    mockCurrentUserData.perfil = { rol: 3, nombre: 'Docente' };
    const { unmount: unmountDocente } = render(<InicioBienvenida />);
    expect(screen.queryByRole('button', { name: /paleta/i })).not.toBeInTheDocument();
    unmountDocente();

    // Admin / DREP sí puede abrir la paleta de 11 tonos y configurar cada rol
    mockCurrentUserData.rol = 4;
    mockCurrentUserData.perfil = { rol: 4, nombre: 'Especialista DREP' };
    render(<InicioBienvenida />);

    const paletteBtn = screen.getByRole('button', { name: /Cambiar paleta cromática/i });
    fireEvent.click(paletteBtn);

    const paletteDialog = screen.getByRole('dialog', {
      name: /Selector de paleta cromática de 11 tonalidades/i,
    });
    expect(paletteDialog).toBeInTheDocument();
    expect(screen.getByText('11 tonos')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('palette-role-tab-docente'));
    fireEvent.click(screen.getByTestId('palette-option-teal'));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({ path: 'configuraciones/inicio_bienvenida' }),
        expect.objectContaining({
          paletteIds: { docente: 'teal' },
        }),
        { merge: true }
      );
    });
  });

  it('muestra primero Gestión Estratégica y luego solo los menús principales disponibles según el rol (Docente, Director y Especialista)', () => {
    // 1. Docente (incluyendo menú personalizado raíz contenedor con submenú)
    mockCurrentUserData.rol = 3;
    mockCurrentUserData.perfil = { rol: 3, nombre: 'Docente' };
    mockCustomItems = [
      {
        id: 'custom_planificacion',
        label: 'Planificación curricular',
        role: 'docente',
        targetType: 'none',
        route: '',
      },
      {
        id: 'custom_sesiones',
        label: 'Sesiones de aprendizaje',
        role: 'docente',
        parentId: 'custom_planificacion',
        targetType: 'internal',
        route: '/docentes/evaluaciones',
      },
    ];

    const { unmount: unmountDoc } = render(<InicioBienvenida />);
    const docSection = screen.getByRole('region', { name: /accesos según tu perfil/i });
    expect(docSection).toHaveClass('grid-cols-1', 'md:grid-cols-3');
    const docCardTitles = Array.from(docSection.querySelectorAll('h2')).map((h) => h.textContent);
    expect(docCardTitles).toEqual([
      'Gestión Estratégica',
      'Seguimiento de aprendizajes',
      'Mis Estudiantes',
    ]);
    expect(docCardTitles).not.toContain('Sesiones de aprendizaje');
    expect(screen.getByTestId('inicio-menu-card-docente_gestionEstrategica')).toHaveAttribute(
      'href',
      '/docentes/gestion-estrategica'
    );
    unmountDoc();

    // 2. Director (Gestión Estratégica, Seguimiento de aprendizaje y Padrón de estudiantes)
    mockCustomItems = [];
    mockCurrentUserData.rol = 2;
    mockCurrentUserData.perfil = { rol: 2, nombre: 'Director' };
    const { unmount: unmountDir } = render(<InicioBienvenida />);
    const dirSection = screen.getByRole('region', { name: /accesos según tu perfil/i });
    const dirCardTitles = Array.from(dirSection.querySelectorAll('h2')).map((h) => h.textContent);
    expect(dirCardTitles).toEqual([
      'Gestión Estratégica',
      'Seguimiento de aprendizaje',
      'Padrón de estudiantes',
    ]);
    expect(dirCardTitles).not.toContain('Mediación didáctica');
    expect(dirCardTitles).not.toContain('Docentes');
    expect(screen.getByTestId('inicio-menu-card-director_gestionEstrategica')).toHaveAttribute(
      'href',
      '/directores/gestion-estrategica'
    );
    expect(screen.getByTestId('inicio-menu-card-director_estudiantes_seguimiento')).toHaveAttribute(
      'href',
      '/directores/evaluaciones'
    );
    expect(screen.getByTestId('inicio-menu-card-director_estudiantes_nomina')).toHaveAttribute(
      'href',
      '/directores/estudiantes'
    );
    expect(screen.getByTestId('inicio-bento-rings')).toBeInTheDocument();
    unmountDir();

    // 3. Especialista UGEL y Admin DREP: máximo 3 cards en una sola fila
    mockCurrentUserData.rol = 1;
    mockCurrentUserData.perfil = { rol: 1, nombre: 'Especialista UGEL' };
    const { unmount: unmountEsp } = render(<InicioBienvenida />);
    const espSection = screen.getByRole('region', { name: /accesos según tu perfil/i });
    const espCardTitles = Array.from(espSection.querySelectorAll('h2')).map((h) => h.textContent);
    expect(espCardTitles).toEqual([
      'Gestión Estratégica',
      'Resultados de aprendizaje',
      'Desarrollo de liderazgo y docente',
    ]);
    expect(espCardTitles).not.toContain('Matriz de Resultados');
    expect(screen.getByTestId('inicio-menu-card-especialista_gestionEstrategica')).toHaveAttribute(
      'href',
      '/especialistas/gestion-estrategica'
    );
    expect(screen.getByTestId('inicio-menu-card-especialista_estudiantes')).toHaveAttribute(
      'href',
      '/especialistas/evaluaciones'
    );
    expect(
      screen.getByTestId('inicio-menu-subaction-especialista_directivos')
    ).toHaveAttribute('href', '/especialistas/evaluaciones-director');
    expect(screen.getByTestId('inicio-menu-subaction-especialista_docentes')).toHaveAttribute(
      'href',
      '/admin/docentes/usuarios'
    );
    unmountEsp();

    mockCurrentUserData.rol = 4;
    mockCurrentUserData.perfil = { rol: 4, nombre: 'Especialista DREP' };
    const { unmount: unmountAdmin } = render(<InicioBienvenida />);
    const adminSection = screen.getByRole('region', { name: /accesos según tu perfil/i });
    expect(adminSection.querySelectorAll('h2')).toHaveLength(3);
    unmountAdmin();

    mockCurrentUserData.rol = 1;
    mockCurrentUserData.perfil = { rol: 1, nombre: 'Especialista UGEL' };
    mockCanAccessGe.mockReturnValue(false);
    render(<InicioBienvenida />);
    expect(
      screen.queryByTestId('inicio-menu-card-especialista_gestionEstrategica')
    ).not.toBeInTheDocument();
  });

  it('mantiene fijos los chevrones inferiores mediante sticky viewport y renderiza la imagen superior sin parallax', () => {
    render(<InicioBienvenida />);

    const backdrop = screen.getByTestId('inicio-backdrop');
    expect(backdrop).toHaveClass('overflow-x-clip');
    expect(backdrop).not.toHaveClass('overflow-hidden');

    const stickyFrame = screen.getByTestId('inicio-chevrons-sticky-frame');
    expect(stickyFrame).toHaveClass('sticky', 'top-0', 'h-screen');

    const chevrons = screen.getByTestId('inicio-bottom-right-chevrons');
    expect(stickyFrame).toContainElement(chevrons);
    expect(chevrons).toHaveClass('absolute', 'bottom-4', 'right-0');

    expect(screen.queryByTestId('inicio-parallax-layer')).not.toBeInTheDocument();
  });

  it('permite solo al rol DREP editar el texto de bienvenida para cada rol con persistencia en Firestore', async () => {
    for (const nonDrepRol of [1, 2, 3, 5]) {
      mockCurrentUserData.rol = nonDrepRol;
      mockCurrentUserData.perfil = { rol: nonDrepRol, nombre: 'Otro rol' };
      const { unmount } = render(<InicioBienvenida />);
      expect(screen.queryByTestId('inicio-edit-welcome-btn')).not.toBeInTheDocument();
      unmount();
    }

    // DREP (rol 4) sí puede abrir el modal y guardar un texto distinto por rol
    mockCurrentUserData.rol = 4;
    mockCurrentUserData.perfil = { rol: 4, nombre: 'Especialista DREP' };
    const { unmount: unmountDrep } = render(<InicioBienvenida />);

    const editBtn = screen.getByTestId('inicio-edit-welcome-btn');
    fireEvent.click(editBtn);

    const docenteTab = screen.getByRole('tab', { name: /Docente/i });
    fireEvent.click(docenteTab);

    const textarea = screen.getByLabelText(/Mensaje para Docente/i);
    fireEvent.change(textarea, {
      target: {
        value: 'Bienvenido docente a GestorLaB para potenciar el aprendizaje en aula.',
      },
    });

    const saveBtn = screen.getByRole('button', { name: /Guardar mensajes/i });
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({ path: 'configuraciones/inicio_bienvenida' }),
        expect.objectContaining({
          welcomeMessages: expect.objectContaining({
            docente: 'Bienvenido docente a GestorLaB para potenciar el aprendizaje en aula.',
          }),
        }),
        { merge: true }
      );
    });
    unmountDrep();

    // Un Docente recibe y visualiza su mensaje personalizado desde Firestore sin alterar otros roles
    mockCurrentUserData.rol = 3;
    mockCurrentUserData.perfil = { rol: 3, nombre: 'Docente' };
    const { unmount: unmountDocenteMsg } = render(<InicioBienvenida />);

    act(() => {
      snapshotCallback?.({
        exists: () => true,
        data: () => ({
          paletteId: 'azul-institucional',
          welcomeMessages: {
            docente: 'Bienvenido docente a GestorLaB para potenciar el aprendizaje en aula.',
          },
        }),
      });
    });

    expect(screen.getByTestId('inicio-welcome-message')).toHaveTextContent(
      'Bienvenido docente a GestorLaB para potenciar el aprendizaje en aula.'
    );
    unmountDocenteMsg();

    mockCurrentUserData.rol = 2;
    mockCurrentUserData.perfil = { rol: 2, nombre: 'Director' };
    render(<InicioBienvenida />);
    expect(screen.getByTestId('inicio-welcome-message')).toHaveTextContent(
      DEFAULT_WELCOME_MESSAGES_BY_ROLE.director
    );
  });

  it('permite seleccionar y aplicar un color personalizado por rol con vista previa en vivo y persistencia en Firestore', async () => {
    mockCurrentUserData.rol = 4;
    mockCurrentUserData.perfil = { rol: 4, nombre: 'Especialista DREP' };
    const { unmount: unmountAdmin } = render(<InicioBienvenida />);

    fireEvent.click(screen.getByRole('button', { name: /Cambiar paleta cromática/i }));

    const hexInput = screen.getByLabelText('Código hexadecimal personalizado');
    fireEvent.change(hexInput, { target: { value: '#1a8b5d' } });

    const expectedCustom = buildCustomInicioPalette('#1a8b5d');
    expect(screen.getByTestId('inicio-backdrop')).toHaveStyle({
      backgroundColor: expectedCustom.pageBgHex,
    });
    expect(screen.getByTestId('inicio-hero-title')).toHaveStyle({
      color: expectedCustom.cardSurfaceHex,
    });

    fireEvent.click(screen.getByTestId('palette-apply-custom-color-btn'));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({ path: 'configuraciones/inicio_bienvenida' }),
        expect.objectContaining({
          paletteIds: { admin: 'custom' },
          customColors: { admin: '#1a8b5d' },
        }),
        { merge: true }
      );
    });

    // Configurar un color distinto para Director
    mockSetDoc.mockClear();
    fireEvent.click(screen.getByTestId('palette-role-tab-director'));
    fireEvent.change(screen.getByLabelText('Código hexadecimal personalizado'), {
      target: { value: '#e11d48' },
    });
    fireEvent.click(screen.getByTestId('palette-apply-custom-color-btn'));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({ path: 'configuraciones/inicio_bienvenida' }),
        expect.objectContaining({
          paletteIds: { director: 'custom' },
          customColors: { director: '#e11d48' },
        }),
        { merge: true }
      );
    });
    unmountAdmin();

    // Un Director recibe su paleta personalizada mientras un Docente conserva la suya
    mockCurrentUserData.rol = 2;
    mockCurrentUserData.perfil = { rol: 2, nombre: 'Director' };
    render(<InicioBienvenida />);
    act(() => {
      snapshotCallback?.({
        exists: () => true,
        data: () => ({
          paletteId: 'blue',
          paletteIds: {
            admin: 'custom',
            director: 'custom',
            docente: 'emerald',
          },
          customColors: {
            admin: '#1a8b5d',
            director: '#e11d48',
          },
        }),
      });
    });

    const expectedDirector = buildCustomInicioPalette('#e11d48');
    expect(screen.getByTestId('inicio-backdrop')).toHaveStyle({
      backgroundColor: expectedDirector.pageBgHex,
    });
  });

  it('permite aplicar negrita (**texto**) y negrita con color ([[texto]]) desde el modal con vista previa y renderizado en /inicio', async () => {
    mockCurrentUserData.rol = 4;
    mockCurrentUserData.perfil = { rol: 4, nombre: 'Especialista DREP' };
    const { unmount } = render(<InicioBienvenida />);

    fireEvent.click(screen.getByTestId('inicio-edit-welcome-btn'));
    fireEvent.click(screen.getByRole('tab', { name: /Docente/i }));

    const textarea = screen.getByLabelText(/Mensaje para Docente/i) as HTMLTextAreaElement;
    fireEvent.change(textarea, {
      target: {
        value: 'Bienvenido a nuestra comunidad pedagógica de aprendizaje.',
      },
    });

    // Seleccionar "comunidad pedagógica" y pulsar botón Negrita
    textarea.setSelectionRange(21, 41);
    fireEvent.click(screen.getByTestId('inicio-format-bold-btn'));
    expect(textarea.value).toBe(
      'Bienvenido a nuestra **comunidad pedagógica** de aprendizaje.'
    );

    // Seleccionar "aprendizaje" y aplicar Negrita con color
    const startIdx = textarea.value.indexOf('aprendizaje');
    textarea.setSelectionRange(startIdx, startIdx + 'aprendizaje'.length);
    fireEvent.click(screen.getByTestId('inicio-format-accent-btn'));
    expect(textarea.value).toBe(
      'Bienvenido a nuestra **comunidad pedagógica** de [[aprendizaje]].'
    );

    // Vista previa en vivo dentro del modal renderiza <strong> sin marcadores crudos
    const preview = screen.getByTestId('inicio-welcome-live-preview');
    expect(preview).toHaveTextContent(
      'Bienvenido a nuestra comunidad pedagógica de aprendizaje.'
    );
    const previewStrongs = preview.querySelectorAll('strong');
    expect(previewStrongs).toHaveLength(2);
    expect(previewStrongs[0]).toHaveTextContent('comunidad pedagógica');
    expect(previewStrongs[1]).toHaveTextContent('aprendizaje');

    // Guardar y verificar persistencia
    fireEvent.click(screen.getByRole('button', { name: /Guardar mensajes/i }));
    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({ path: 'configuraciones/inicio_bienvenida' }),
        expect.objectContaining({
          welcomeMessages: expect.objectContaining({
            docente: 'Bienvenido a nuestra **comunidad pedagógica** de [[aprendizaje]].',
          }),
        }),
        { merge: true }
      );
    });
    unmount();

    // Renderizar como Docente y verificar el formato en /inicio
    mockCurrentUserData.rol = 3;
    mockCurrentUserData.perfil = { rol: 3, nombre: 'Docente' };
    render(<InicioBienvenida />);
    act(() => {
      snapshotCallback?.({
        exists: () => true,
        data: () => ({
          paletteId: 'blue',
          welcomeMessages: {
            docente: 'Bienvenido a nuestra **comunidad pedagógica** de [[aprendizaje]].',
          },
        }),
      });
    });

    const msgEl = screen.getByTestId('inicio-welcome-message');
    expect(msgEl).toHaveTextContent(
      'Bienvenido a nuestra comunidad pedagógica de aprendizaje.'
    );
    const renderedStrongs = msgEl.querySelectorAll('strong');
    expect(renderedStrongs).toHaveLength(2);
    expect(renderedStrongs[0]).toHaveTextContent('comunidad pedagógica');
    expect(renderedStrongs[1]).toHaveTextContent('aprendizaje');
  });
});
