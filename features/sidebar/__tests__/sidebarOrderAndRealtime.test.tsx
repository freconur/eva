import React from 'react';
import { render, screen, act } from '@testing-library/react';
import {
  DEFAULT_SIDEBAR_ORDER,
  SIDEBAR_SECTIONS_BY_ROLE,
  normalizeSidebarOrder,
  sortItemsByOrder,
  getResolvedItemsForScope,
  canMoveItemToScope,
  moveItemToScope,
} from '../sidebarOrderConfig';
import {
  SIDEBAR_ROLES_METADATA,
  mergeSidebarLabelsWithLegacy,
} from '../sidebarLabelsConfig';
import { SidebarLabelsProvider, useSidebarLabels } from '@/features/context/SidebarLabelsContext';
import SidebarEspecialistas from '@/components/sidebar/SidebarEspecialistas';
import SidebarDocentes from '@/components/sidebar/SidebarDocentes';

let snapshotCallback: ((snap: any) => void) | null = null;
const mockUnsubscribe = jest.fn();
const mockUpdateDoc = jest.fn().mockResolvedValue(undefined);
const mockSetDoc = jest.fn().mockResolvedValue(undefined);

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

jest.mock('firebase/firestore', () => ({
  doc: jest.fn((_db, col, id) => ({ path: `${col}/${id}` })),
  onSnapshot: jest.fn((_ref, onNext) => {
    snapshotCallback = onNext;
    return mockUnsubscribe;
  }),
  setDoc: (...args: any[]) => mockSetDoc(...args),
  updateDoc: (...args: any[]) => mockUpdateDoc(...args),
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
}));

jest.mock('next/router', () => ({
  useRouter: () => ({
    pathname: '/mi-cuenta',
    query: {},
    events: { on: jest.fn(), off: jest.fn() },
  }),
}));

jest.mock('@/features/hooks/useRolUsers', () => ({
  useRolUsers: () => ({
    showSidebarValue: jest.fn(),
    toggleSidebarCollapsed: jest.fn(),
  }),
}));

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    currentUserData: { dni: '12345678', rol: 1, region: 1 },
    isSidebarCollapsed: false,
  }),
}));

jest.mock('@/features/hooks/useMatrizAccesoConfig', () => ({
  useMatrizAccesoConfig: () => ({
    accesoRoles: {
      especialistaUgel: true,
      especialistaRegional: true,
      nivelesEspecialistaUgel: { 0: true, 1: true, 2: true },
      nivelesEspecialistaRegional: { 0: true, 1: true, 2: true },
    },
  }),
  canUserAccessMatriz: () => true,
  getUserInstitutionLevels: () => null,
}));

jest.mock('@/features/hooks/useGestionEstrategicaConfig', () => ({
  useGestionEstrategicaConfig: () => ({
    accesoConfig: {},
  }),
  canUserAccessGestionEstrategica: () => true,
}));

jest.mock('@/components/sidebar/SidebarRegional', () => ({
  __esModule: true,
  default: () => <div data-testid="sidebar-regional" />,
}));

jest.mock('@/features/hooks/useSidebarFlyoutPosition', () => ({
  useSidebarFlyoutPosition: jest.fn(),
}));

describe('Sidebar ordenamiento, secciones editables y tiempo real', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    snapshotCallback = null;
    window.localStorage.clear();
  });

  it('sortItemsByOrder ordena según savedIds, ignora IDs eliminados y mantiene nuevos elementos al final', () => {
    const items = [
      { id: 'a', name: 'A' },
      { id: 'b', name: 'B' },
      { id: 'c', name: 'C' },
      { id: 'nuevo', name: 'Nuevo' },
    ];

    const sorted = sortItemsByOrder(items, ['c', 'eliminado', 'a', 'b']);
    expect(sorted.map((i) => i.id)).toEqual(['c', 'a', 'b', 'nuevo']);
  });

  it('normalizeSidebarOrder limpia entradas inválidas y elimina duplicados', () => {
    const normalized = normalizeSidebarOrder({
      admin_principal: ['admin_pizarra', '', 'admin_miCuenta', 'admin_pizarra'],
      invalido: 'no-array',
      vacio: [],
    });

    expect(normalized).toEqual({
      admin_principal: ['admin_pizarra', 'admin_miCuenta'],
    });
  });

  it('expone claves de sección independientes por cada rol en catálogo y configuración de secciones', () => {
    const getItems = (roleId: string) =>
      SIDEBAR_ROLES_METADATA.find((r) => r.roleId === roleId)?.categories.flatMap((c) => c.items) ||
      [];

    expect(getItems('admin').find((i) => i.key === 'admin_seccionPrincipal')?.isHeader).toBe(true);
    expect(getItems('admin').find((i) => i.key === 'admin_perfiles')?.isHeader).toBe(true);
    expect(getItems('director').find((i) => i.key === 'director_seccionPrincipal')?.isHeader).toBe(true);
    expect(getItems('director').find((i) => i.key === 'director_seccionGestion')?.isHeader).toBe(true);
    expect(getItems('docente').find((i) => i.key === 'docente_seccionPrincipal')?.isHeader).toBe(true);
    expect(getItems('docente').find((i) => i.key === 'docente_seccionGestion')?.isHeader).toBe(true);
    expect(
      getItems('especialista').find((i) => i.key === 'especialista_seccionPrincipal')?.isHeader
    ).toBe(true);
    expect(
      getItems('especialista').find((i) => i.key === 'especialista_seccionGestion')?.isHeader
    ).toBe(true);

    expect(SIDEBAR_SECTIONS_BY_ROLE.admin.map((s) => s.sectionLabelKey)).toEqual([
      'admin_seccionPrincipal',
      'admin_perfiles',
    ]);
    expect(SIDEBAR_SECTIONS_BY_ROLE.director.map((s) => s.sectionLabelKey)).toEqual([
      'director_seccionPrincipal',
      'director_seccionGestion',
    ]);
    expect(SIDEBAR_SECTIONS_BY_ROLE.docente.map((s) => s.sectionLabelKey)).toEqual([
      'docente_seccionPrincipal',
      'docente_seccionGestion',
    ]);
    expect(SIDEBAR_SECTIONS_BY_ROLE.especialista.map((s) => s.sectionLabelKey)).toEqual([
      'especialista_seccionPrincipal',
      'especialista_seccionGestion',
    ]);
  });

  it('mergeSidebarLabelsWithLegacy migra etiquetas legacy solo cuando la clave del rol no está definida', () => {
    const merged = mergeSidebarLabelsWithLegacy({
      sidebar_seccionPrincipal: 'Global Legacy',
      sidebar_seccionGestion: 'Gestión Legacy',
      especialista_seccionPrincipal: 'Inicio UGEL',
    });

    expect(merged.admin_seccionPrincipal).toBe('Global Legacy');
    expect(merged.director_seccionPrincipal).toBe('Global Legacy');
    expect(merged.docente_seccionPrincipal).toBe('Global Legacy');
    expect(merged.especialista_seccionPrincipal).toBe('Inicio UGEL');
    expect(merged.director_seccionGestion).toBe('Gestión Legacy');
    expect(merged.especialista_seccionGestion).toBe('Gestión Legacy');
    expect(merged.docente_seccionGestion).toBe('Gestión Legacy');
  });

  it('actualiza en tiempo real las secciones independientes del rol y el orden de menús y submenús al recibir snapshot de Firestore', () => {
    const OrderConsumer = () => {
      const { getLabel, sidebarOrder } = useSidebarLabels();
      return (
        <div>
          <span data-testid="sec-esp-principal">{getLabel('especialista_seccionPrincipal')}</span>
          <span data-testid="sec-esp-gestion">{getLabel('especialista_seccionGestion')}</span>
          <span data-testid="sec-admin-principal">{getLabel('admin_seccionPrincipal')}</span>
          <span data-testid="sec-dir-gestion">{getLabel('director_seccionGestion')}</span>
          <span data-testid="order-esp">{JSON.stringify(sidebarOrder.especialista_gestion || [])}</span>
        </div>
      );
    };

    const { container } = render(
      <SidebarLabelsProvider>
        <OrderConsumer />
        <SidebarEspecialistas showSidebar={true} />
      </SidebarLabelsProvider>
    );

    expect(screen.getByTestId('sec-esp-principal')).toHaveTextContent('Principal');
    expect(screen.getByTestId('sec-esp-gestion')).toHaveTextContent('Gestión');
    expect(screen.getByTestId('sec-admin-principal')).toHaveTextContent('Principal');
    expect(screen.getByTestId('sec-dir-gestion')).toHaveTextContent('Gestión');

    // Simular actualización en tiempo real desde Firestore (onSnapshot) solo para Especialistas
    act(() => {
      snapshotCallback?.({
        exists: () => true,
        data: () => ({
          sidebarLabels: {
            especialista_seccionPrincipal: 'Inicio Rápido',
            especialista_seccionGestion: 'Monitoreo UGEL',
          },
          sidebarOrder: {
            especialista_gestion: [
              'especialista_estudiantes',
              'especialista_docentes',
              'especialista_directivos',
            ],
            'sub:especialista_estudiantes': [
              'especialista_estudiantes_matriz',
              'especialista_estudiantes_seguimiento',
            ],
          },
        }),
      });
    });

    expect(screen.getByTestId('sec-esp-principal')).toHaveTextContent('Inicio Rápido');
    expect(screen.getByTestId('sec-esp-gestion')).toHaveTextContent('Monitoreo UGEL');
    // Los otros roles permanecen independientes sin alterarse
    expect(screen.getByTestId('sec-admin-principal')).toHaveTextContent('Principal');
    expect(screen.getByTestId('sec-dir-gestion')).toHaveTextContent('Gestión');
    expect(screen.getByTestId('order-esp')).toHaveTextContent(
      JSON.stringify([
        'especialista_estudiantes',
        'especialista_docentes',
        'especialista_directivos',
      ])
    );

    // Verificar que en el SidebarEspecialistas real los encabezados y el orden cambiaron en vivo
    const sectionHeaders = Array.from(container.querySelectorAll('.sectionHeader')).map(
      (el) => el.textContent
    );
    expect(sectionHeaders).toEqual(['Inicio Rápido', 'Monitoreo UGEL']);

    const groupTitles = Array.from(container.querySelectorAll('.menuHeader .link')).map(
      (el) => el.textContent
    );
    expect(groupTitles).toEqual(['Estudiantes', 'Docentes', 'Directivos']);

    const estSublinks = screen
      .getAllByRole('link')
      .filter((a) =>
        ['Matriz de Resultados', 'Seguimiento de aprendizaje'].includes(a.textContent || '')
      )
      .map((a) => a.textContent);
    expect(estSublinks).toEqual(['Matriz de Resultados', 'Seguimiento de aprendizaje']);

    // Verificar persistencia en localStorage
    expect(window.localStorage.getItem('sidebar_order')).toContain('especialista_estudiantes');
    expect(DEFAULT_SIDEBAR_ORDER.especialista_gestion).toEqual([
      'especialista_directivos',
      'especialista_docentes',
      'especialista_estudiantes',
    ]);
  });

  it('moveItemToScope mueve submenús entre menús padre, de raíz a submenú y de submenú a raíz', () => {
    // 1. Submenú a otro submenú en rol especialista
    const res1 = moveItemToScope({
      role: 'especialista',
      itemId: 'especialista_autorreporte',
      targetScopeKey: 'sub:especialista_estudiantes',
      targetIndex: 0,
    });
    expect(res1.moved).toBe(true);
    expect(res1.nextPlacements.especialista_autorreporte).toBe('sub:especialista_estudiantes');

    const estSubs = getResolvedItemsForScope('especialista', 'sub:especialista_estudiantes', {
      sidebarOrder: res1.nextOrder,
      sidebarPlacements: res1.nextPlacements,
    });
    expect(estSubs.map((i) => i.id)).toEqual([
      'especialista_autorreporte',
      'especialista_estudiantes_seguimiento',
      'especialista_estudiantes_matriz',
    ]);

    const docSubs = getResolvedItemsForScope('especialista', 'sub:especialista_docentes', {
      sidebarOrder: res1.nextOrder,
      sidebarPlacements: res1.nextPlacements,
    });
    expect(docSubs.map((i) => i.id)).toEqual(['especialista_docentes_usuarios']);

    // 2. Raíz hoja (admin_pizarra) -> Submenú (sub:admin_especialistas)
    const res2 = moveItemToScope({
      role: 'admin',
      itemId: 'admin_pizarra',
      targetScopeKey: 'sub:admin_especialistas',
    });
    expect(res2.moved).toBe(true);
    expect(res2.nextPlacements.admin_pizarra).toBe('sub:admin_especialistas');
    expect(
      getResolvedItemsForScope('admin', 'admin_principal', {
        sidebarOrder: res2.nextOrder,
        sidebarPlacements: res2.nextPlacements,
      }).map((i) => i.id)
    ).not.toContain('admin_pizarra');

    // 3. Regresar a su ubicación por defecto limpia el entry de sidebarPlacements
    const res3 = moveItemToScope({
      role: 'admin',
      itemId: 'admin_pizarra',
      targetScopeKey: 'admin_principal',
      sidebarOrder: res2.nextOrder,
      sidebarPlacements: res2.nextPlacements,
    });
    expect(res3.moved).toBe(true);
    expect(res3.nextPlacements.admin_pizarra).toBeUndefined();
  });

  it('canMoveItemToScope impide anidar grupos con hijos activos ni auto-anidarse, pero permite mover grupos entre secciones raíz', () => {
    expect(
      canMoveItemToScope('especialista', 'especialista_docentes', 'sub:especialista_estudiantes')
    ).toBe(false);
    expect(
      canMoveItemToScope('especialista', 'especialista_docentes', 'sub:especialista_docentes')
    ).toBe(false);
    expect(
      canMoveItemToScope('especialista', 'especialista_docentes', 'especialista_principal')
    ).toBe(true);
  });

  it('propaga sidebarPlacements en tiempo real en SidebarEspecialistas moviendo un submenú a otro grupo y promoviendo un submenú a raíz', () => {
    const { container } = render(
      <SidebarLabelsProvider>
        <SidebarEspecialistas showSidebar={true} />
      </SidebarLabelsProvider>
    );

    act(() => {
      snapshotCallback?.({
        exists: () => true,
        data: () => ({
          sidebarPlacements: {
            especialista_autorreporte: 'sub:especialista_estudiantes',
            especialista_estudiantes_matriz: 'especialista_principal',
          },
          sidebarOrder: {
            'sub:especialista_estudiantes': [
              'especialista_autorreporte',
              'especialista_estudiantes_seguimiento',
            ],
          },
        }),
      });
    });

    // Matriz de Resultados fue promovido a la sección Principal como .dashboardMenuItem
    const principalLinks = Array.from(container.querySelectorAll('.dashboardMenuItem')).map((el) =>
      el.textContent?.replace(/\s+/g, ' ').trim()
    );
    expect(principalLinks.some((txt) => txt?.includes('Matriz de Resultados'))).toBe(true);

    // Autorreporte debe aparecer ahora dentro del ul.submenu de Estudiantes
    const submenus = Array.from(container.querySelectorAll('ul.submenu'));
    const estudiantesSubmenu = submenus.find(
      (ul) => ul.querySelector('.flyoutHeader')?.textContent === 'Estudiantes'
    );
    expect(estudiantesSubmenu).toBeTruthy();
    const estSubTexts = Array.from(estudiantesSubmenu?.querySelectorAll('a.submenuLink') || []).map(
      (a) => a.textContent
    );
    expect(estSubTexts).toEqual(['Autorreporte', 'Seguimiento de aprendizaje']);
    expect(window.localStorage.getItem('sidebar_placements')).toContain('especialista_autorreporte');
  });

  it('renderiza en SidebarDocentes la sección Gestión con Gestión Estratégica, Seguimiento, Mis Estudiantes y menús personalizados', () => {
    const { container } = render(
      <SidebarLabelsProvider>
        <SidebarDocentes showSidebar={true} />
      </SidebarLabelsProvider>
    );

    act(() => {
      snapshotCallback?.({
        exists: () => true,
        data: () => ({
          customSidebarItems: [
            {
              id: 'custom_planificacion',
              label: 'Planificación curricular',
              role: 'docente',
              targetType: 'none',
              route: '',
              order: 1,
            },
            {
              id: 'custom_planificacion_child',
              label: 'Sesiones',
              role: 'docente',
              parentId: 'custom_planificacion',
              targetType: 'internal',
              route: '/docentes/evaluaciones',
            },
            {
              id: 'custom_mediacion',
              label: 'Mediación Didactica',
              role: 'docente',
              targetType: 'none',
              route: '',
              order: 2,
            },
            {
              id: 'custom_mediacion_child',
              label: 'Fichas',
              role: 'docente',
              parentId: 'custom_mediacion',
              targetType: 'internal',
              route: '/docentes/estudiantes',
            },
          ],
        }),
      });
    });

    const sectionHeaders = Array.from(container.querySelectorAll('.sectionHeader'));
    expect(sectionHeaders.map((el) => el.textContent)).toEqual(['Principal', 'Gestión']);

    const principalContainer = sectionHeaders[0].nextElementSibling;
    const gestionContainer = sectionHeaders[1].nextElementSibling;

    expect(principalContainer?.textContent).toContain('Mi cuenta');
    expect(principalContainer?.textContent).not.toContain('Gestión Estratégica');

    expect(gestionContainer?.textContent).toContain('Gestión Estratégica');
    expect(gestionContainer?.textContent).toContain('Seguimiento de aprendizajes');
    expect(gestionContainer?.textContent).toContain('Mis Estudiantes');
    expect(gestionContainer?.textContent).toContain('Planificación curricular');
    expect(gestionContainer?.textContent).toContain('Mediación Didactica');

    // También debe permitir renombrar la nueva sección docente_seccionGestion en tiempo real
    act(() => {
      snapshotCallback?.({
        exists: () => true,
        data: () => ({
          sidebarLabels: {
            docente_seccionGestion: 'Gestión Pedagógica',
          },
        }),
      });
    });

    const updatedHeaders = Array.from(container.querySelectorAll('.sectionHeader')).map(
      (el) => el.textContent
    );
    expect(updatedHeaders).toEqual(['Principal', 'Gestión Pedagógica']);
  });

  it('coloca Inicio (/inicio) primero antes que Mi cuenta en todos los roles', () => {
    expect(DEFAULT_SIDEBAR_ORDER.admin_principal[0]).toBe('admin_inicio');
    expect(DEFAULT_SIDEBAR_ORDER.admin_principal[1]).toBe('admin_miCuenta');
    expect(DEFAULT_SIDEBAR_ORDER.director_principal[0]).toBe('director_inicio');
    expect(DEFAULT_SIDEBAR_ORDER.director_principal[1]).toBe('director_miCuenta');
    expect(DEFAULT_SIDEBAR_ORDER.docente_principal[0]).toBe('docente_inicio');
    expect(DEFAULT_SIDEBAR_ORDER.docente_principal[1]).toBe('docente_miCuenta');
    expect(DEFAULT_SIDEBAR_ORDER.especialista_principal[0]).toBe('especialista_inicio');
    expect(DEFAULT_SIDEBAR_ORDER.especialista_principal[1]).toBe('especialista_miCuenta');

    const { container } = render(
      <SidebarLabelsProvider>
        <SidebarDocentes showSidebar={true} />
      </SidebarLabelsProvider>
    );

    const principalLinks = Array.from(
      container.querySelector('.sectionHeader')?.nextElementSibling?.querySelectorAll('a') || []
    ).map((a) => ({
      text: a.querySelector('.dashboardLink')?.textContent,
      href: a.getAttribute('href'),
    }));

    expect(principalLinks).toEqual([
      { text: 'Inicio', href: '/inicio' },
      { text: 'Mi cuenta', href: '/mi-cuenta' },
    ]);
  });

  it('mantiene Inicio inmediatamente arriba de Mi cuenta incluso si Firestore tiene un sidebarOrder antiguo sin *_inicio', () => {
    for (const role of ['admin', 'director', 'docente', 'especialista'] as const) {
      const scopeKey = `${role}_principal`;
      const legacyOrder = (DEFAULT_SIDEBAR_ORDER[scopeKey] || []).filter(
        (id) => id !== `${role}_inicio`
      );

      const resolved = getResolvedItemsForScope(role, scopeKey, {
        sidebarOrder: { [scopeKey]: legacyOrder },
      });
      const ids = resolved.map((i) => i.id);

      const inicioIdx = ids.indexOf(`${role}_inicio`);
      const miCuentaIdx = ids.indexOf(`${role}_miCuenta`);
      expect(inicioIdx).toBeGreaterThanOrEqual(0);
      expect(miCuentaIdx).toBeGreaterThanOrEqual(0);
      expect(inicioIdx).toBe(miCuentaIdx - 1);
    }

    // También si alguien guardó Inicio después de Mi cuenta, lo reubica arriba de Mi cuenta
    const reordered = getResolvedItemsForScope('admin', 'admin_principal', {
      sidebarOrder: {
        admin_principal: [
          'admin_pizarra',
          'admin_miCuenta',
          'admin_configuracion',
          'admin_inicio',
        ],
      },
    }).map((i) => i.id);

    expect(reordered).toEqual([
      'admin_pizarra',
      'admin_inicio',
      'admin_miCuenta',
      'admin_configuracion',
      'admin_gestionEstrategica',
      'admin_gestionUsuarios',
      'admin_costos',
    ]);
  });
});
