import {
  SIDEBAR_ROLES_METADATA,
  DEFAULT_SIDEBAR_LABELS,
} from '../sidebarLabelsConfig';

describe('SidebarRolesNavigation & Catalog Verification', () => {
  it('contiene la ruta de evaluación de mediación didáctica para directores en el catálogo', () => {
    const directorMeta = SIDEBAR_ROLES_METADATA.find((s) => s.roleId === 'director');
    expect(directorMeta).toBeDefined();

    const allDirectorItems = directorMeta?.categories.flatMap((c) => c.items) || [];
    const rutaMediacion = allDirectorItems.find(
      (item) => item.route === '/directores/evaluaciones-docentes'
    );
    expect(rutaMediacion).toBeDefined();
    expect(rutaMediacion?.key).toBe('director_docentes_mediacion');
    expect(DEFAULT_SIDEBAR_LABELS.director_docentes_mediacion).toBe('Mediación didáctica');
  });

  it('no contiene la ruta "Mi desempeño" para directores en el sidebar', () => {
    const directorMeta = SIDEBAR_ROLES_METADATA.find((s) => s.roleId === 'director');
    expect(directorMeta).toBeDefined();

    const allDirectorItems = directorMeta?.categories.flatMap((c) => c.items) || [];
    const rutaMiDesempeno = allDirectorItems.find(
      (item) => item.route === '/directores/mi-desempeno'
    );
    expect(rutaMiDesempeno).toBeUndefined();
  });

  it('no contiene la ruta "Mi desempeño" para docentes en el sidebar', () => {
    const docenteMeta = SIDEBAR_ROLES_METADATA.find((s) => s.roleId === 'docente');
    expect(docenteMeta).toBeDefined();

    const allDocenteItems = docenteMeta?.categories.flatMap((c) => c.items) || [];
    const rutaMiDesempeno = allDocenteItems.find(
      (item) => item.route === '/docentes/mi-desempeno'
    );
    expect(rutaMiDesempeno).toBeUndefined();
  });

  it('contiene las rutas de evaluación de desempeño para especialistas en el catálogo', () => {
    const especialistaMeta = SIDEBAR_ROLES_METADATA.find((s) => s.roleId === 'especialista');
    expect(especialistaMeta).toBeDefined();

    const allEspecialistaItems = especialistaMeta?.categories.flatMap((c) => c.items) || [];
    const rutaEspecialista = allEspecialistaItems.find(
      (item) => item.route === '/especialistas/evaluaciones-director'
    );
    expect(rutaEspecialista).toBeDefined();
  });

  it('contiene el grupo Costos con Matriz de Costos y Estimación de Costos en el catálogo admin', () => {
    const adminMeta = SIDEBAR_ROLES_METADATA.find((s) => s.roleId === 'admin');
    expect(adminMeta).toBeDefined();

    const allAdminItems = adminMeta?.categories.flatMap((c) => c.items) || [];
    expect(allAdminItems.find((item) => item.key === 'admin_costos')).toBeDefined();
    expect(
      allAdminItems.find((item) => item.route === '/admin/matriz-costos')?.key
    ).toBe('admin_matrizCostos');
    expect(
      allAdminItems.find((item) => item.route === '/admin/estimacion-costos')?.key
    ).toBe('admin_estimacionCostos');
    expect(DEFAULT_SIDEBAR_LABELS.admin_costos).toBe('Costos');
    expect(DEFAULT_SIDEBAR_LABELS.admin_estimacionCostos).toBe('Estimación de Costos');
  });

  it('contiene la ruta de Matriz de Resultados para especialistas UGEL en el catálogo', () => {
    const especialistaMeta = SIDEBAR_ROLES_METADATA.find((s) => s.roleId === 'especialista');
    expect(especialistaMeta).toBeDefined();

    const allEspecialistaItems = especialistaMeta?.categories.flatMap((c) => c.items) || [];
    const rutaMatriz = allEspecialistaItems.find(
      (item) => item.route === '/admin/matriz-resultados'
    );
    expect(rutaMatriz).toBeDefined();
    expect(rutaMatriz?.key).toBe('especialista_estudiantes_matriz');
    expect(DEFAULT_SIDEBAR_LABELS.especialista_estudiantes_matriz).toBe('Matriz de Resultados');
  });
});
