import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { AdminGestionEstrategica } from '../AdminGestionEstrategica';

const mockToggleCampanaDirector = jest.fn();
const mockSetCampanasVisiblesDirectorBulk = jest.fn();
const mockToggleCampanaRol = jest.fn();
const mockSetCampanasVisiblesRolBulk = jest.fn();
const mockSaveIndicadoresCampana = jest.fn();

const mockCampanas = [
  {
    id: 'default',
    nombre: 'Campaña Principal 2026',
    isDefault: true,
    updatedAt: '2026-12-10T10:00:00.000Z',
    grados: {
      '1': { ep1Id: 'legacy_eval' },
      '1_1': { etapas: [] },
      '1_2': { etapas: [] },
    },
  },
  {
    id: 'camp_eib',
    nombre: 'Lee EIB Secundaria',
    isDefault: false,
    createdAt: '2026-11-15T10:00:00.000Z',
    grados: {
      '7_3': { etapas: [] },
    },
  },
  {
    id: 'camp_vacia',
    nombre: 'Campaña Piloto Borrador',
    isDefault: false,
    grados: {},
  },
];

let mockVisibles = ['default'];
let mockVisiblesEspecialista = ['default'];
let mockVisiblesDocente = ['default'];
const mockIndicadoresPorCampana = {};

jest.mock('next/head', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, prefetch: _prefetch, children, ...rest }: any) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

jest.mock('@/components/gestion-estrategica/DirectorMatrizFoda', () => ({
  DirectorMatrizFoda: () => <div data-testid="director-matriz-foda-mock" />,
}));

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    categorias: [
      { id: 1, categoria: 'Lee' },
      { id: 2, categoria: 'Resuelve problemas' },
      { id: 3, categoria: 'Comunicación-Secundaria' },
    ],
  }),
}));

jest.mock('@/features/hooks/useGestionEstrategicaConfig', () => ({
  useGestionEstrategicaConfig: () => ({
    campanas: mockCampanas,
    campanasVisiblesDirector: mockVisibles,
    campanasVisiblesEspecialista: mockVisiblesEspecialista,
    campanasVisiblesDocente: mockVisiblesDocente,
    indicadoresPorCampana: mockIndicadoresPorCampana,
    loading: false,
    isSaving: false,
    toggleCampanaDirector: mockToggleCampanaDirector,
    setCampanasVisiblesDirectorBulk: mockSetCampanasVisiblesDirectorBulk,
    toggleCampanaRol: mockToggleCampanaRol,
    setCampanasVisiblesRolBulk: mockSetCampanasVisiblesRolBulk,
    saveIndicadoresCampana: mockSaveIndicadoresCampana,
  }),
}));

describe('AdminGestionEstrategica - Campañas Visibles en Matriz FODA', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    Element.prototype.scrollIntoView = jest.fn();
    mockVisibles = ['default'];
    mockVisiblesEspecialista = ['default'];
    mockVisiblesDocente = ['default'];
    mockToggleCampanaDirector.mockResolvedValue(true);
    mockSetCampanasVisiblesDirectorBulk.mockResolvedValue(true);
    mockToggleCampanaRol.mockResolvedValue(true);
    mockSetCampanasVisiblesRolBulk.mockResolvedValue(true);
  });

  const openConfigTab = () => {
    render(<AdminGestionEstrategica />);
    fireEvent.click(
      screen.getByRole('tab', { name: /Configuración de Campañas e Indicadores/i })
    );
  };

  it('muestra la tabla estructurada con cobertura real, sin duplicar claves legado, y aviso para campañas vacías', () => {
    openConfigTab();

    expect(screen.getAllByText('Campaña Principal 2026').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Lee EIB Secundaria').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Campaña Piloto Borrador').length).toBeGreaterThanOrEqual(1);

    // La campaña principal tiene 3 claves raw ('1', '1_1', '1_2') -> filtrando legado quedan 2 grados/áreas
    expect(screen.getByText('2 grados/áreas')).toBeInTheDocument();
    expect(screen.getByText('1 grado/área')).toBeInTheDocument();
    expect(screen.getByText('Sin grados configurados')).toBeInTheDocument();
  });

  it('filtra por texto y por pestañas de visibilidad con opción de restablecer', () => {
    openConfigTab();

    fireEvent.click(screen.getByRole('button', { name: /Visibles \(1\)/i }));
    expect(
      screen.getByRole('switch', { name: /Visibilidad de Campaña Principal 2026 para Director/i })
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('switch', { name: /Visibilidad de Lee EIB Secundaria para Director/i })
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ocultas \(2\)/i }));
    expect(
      screen.getByRole('switch', { name: /Visibilidad de Lee EIB Secundaria para Director/i })
    ).toBeInTheDocument();
    expect(
      screen.getByRole('switch', {
        name: /Visibilidad de Campaña Piloto Borrador para Director/i,
      })
    ).toBeInTheDocument();

    const searchInput = screen.getByLabelText(/Buscar campaña visible por nombre, área o grado/i);
    fireEvent.change(searchInput, { target: { value: 'inexistente' } });
    expect(screen.getByText(/No se encontraron campañas con ese criterio/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Restablecer filtros/i }));
    expect(
      screen.getByRole('switch', { name: /Visibilidad de Campaña Principal 2026 para Director/i })
    ).toBeInTheDocument();
  });

  it('permite alternar visibilidad independiente para Director, Especialista y Docente y acciones masivas por rol', async () => {
    openConfigTab();

    // Switch Director
    const dirEibSwitch = screen.getByRole('switch', {
      name: /Visibilidad de Lee EIB Secundaria para Director/i,
    });
    expect(dirEibSwitch).not.toBeChecked();
    fireEvent.click(dirEibSwitch);
    await waitFor(() => {
      expect(mockToggleCampanaRol).toHaveBeenCalledWith('director', 'camp_eib', true);
    });

    // Switch Especialista
    const espEibSwitch = screen.getByRole('switch', {
      name: /Visibilidad de Lee EIB Secundaria para Especialista/i,
    });
    expect(espEibSwitch).not.toBeChecked();
    fireEvent.click(espEibSwitch);
    await waitFor(() => {
      expect(mockToggleCampanaRol).toHaveBeenCalledWith('especialista', 'camp_eib', true);
    });

    // Switch Docente
    const docEibSwitch = screen.getByRole('switch', {
      name: /Visibilidad de Lee EIB Secundaria para Docente/i,
    });
    expect(docEibSwitch).not.toBeChecked();
    fireEvent.click(docEibSwitch);
    await waitFor(() => {
      expect(mockToggleCampanaRol).toHaveBeenCalledWith('docente', 'camp_eib', true);
    });

    // Acciones masivas por defecto sobre Director
    fireEvent.click(screen.getByRole('button', { name: /Habilitar filtradas \(2\)/i }));
    expect(mockSetCampanasVisiblesRolBulk).toHaveBeenCalledWith(
      'director',
      ['default', 'camp_eib', 'camp_vacia'],
      '2 campañas habilitadas para Director'
    );

    fireEvent.click(screen.getByRole('button', { name: /Ocultar filtradas \(1\)/i }));
    expect(mockSetCampanasVisiblesRolBulk).toHaveBeenCalledWith(
      'director',
      [],
      '1 campaña ocultada para Director'
    );

    // Cambiar rol del filtro masivo a Especialista y Docente
    const roleFilterGroup = screen.getByRole('group', {
      name: /Seleccionar rol para filtrar o aplicar en lote/i,
    });
    fireEvent.click(
      Array.from(roleFilterGroup.querySelectorAll('button')).find(
        (b) => b.textContent === 'Especialista'
      )!
    );
    fireEvent.click(screen.getByRole('button', { name: /Habilitar filtradas \(2\)/i }));
    expect(mockSetCampanasVisiblesRolBulk).toHaveBeenCalledWith(
      'especialista',
      ['default', 'camp_eib', 'camp_vacia'],
      '2 campañas habilitadas para Especialista'
    );
  });

  it('soporta rol Especialista, filtros por área/rol, duplicación múltiple, aplicación masiva y descarte de cambios', () => {
    openConfigTab();

    // Expandir la campaña principal en la sección de Indicadores
    fireEvent.click(screen.getByRole('button', { name: /Campaña Principal 2026/i }));

    // Escribir en Director de 1° LEE ('1_1')
    const dirLeeInput = screen.getByLabelText(/Director \(1° · LEE\)/i);
    fireEvent.change(dirLeeInput, {
      target: { value: 'Meta 1° Lectura: 80% satisfactorio' },
    });

    // En la fila 1° LEE aparecen botones "Copiar de Director" para Docente y Especialista
    const copyBtns = screen.getAllByRole('button', { name: /Copiar de Director/i });
    expect(copyBtns).toHaveLength(2);
    fireEvent.click(copyBtns[0]);
    const docLeeInput = screen.getByLabelText(/Docente \(1° · LEE\)/i) as HTMLTextAreaElement;
    expect(docLeeInput.value).toBe('Meta 1° Lectura: 80% satisfactorio');

    // Escribir en Director de 1° RESUELVE PROBLEMAS ('1_2') y usar Duplicar en vista hacia los otros 2 roles
    const dirMatInput = screen.getByLabelText(/Director \(1° · RESUELVE PROBLEMAS\)/i);
    fireEvent.change(dirMatInput, {
      target: { value: 'Meta 1° Matemática: 75% satisfactorio' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Duplicar en vista/i }));

    const docMatInput = screen.getByLabelText(
      /Docente \(1° · RESUELVE PROBLEMAS\)/i
    ) as HTMLTextAreaElement;
    const espMatInput = screen.getByLabelText(
      /Especialista \(1° · RESUELVE PROBLEMAS\)/i
    ) as HTMLTextAreaElement;
    expect(docMatInput.value).toBe('Meta 1° Matemática: 75% satisfactorio');
    expect(espMatInput.value).toBe('Meta 1° Matemática: 75% satisfactorio');

    // Probar filtro interno por rol ("Solo Especialista") y luego por área ("RESUELVE PROBLEMAS")
    fireEvent.click(screen.getByRole('button', { name: /Solo Especialista/i }));
    expect(screen.queryByLabelText(/Director \(1° · LEE\)/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Especialista \(1° · LEE\)/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /RESUELVE PROBLEMAS \(1\)/i }));
    expect(screen.queryByLabelText(/Especialista \(1° · LEE\)/i)).not.toBeInTheDocument();
    expect(screen.getByLabelText(/Especialista \(1° · RESUELVE PROBLEMAS\)/i)).toBeInTheDocument();

    // Volver a "Todas" las áreas y "Todos los roles (3)"
    fireEvent.click(screen.getByRole('button', { name: /Todas \(2\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Todos los roles \(3\)/i }));

    // Abrir aplicación masiva a varios grados/roles y aplicar un indicador común a los 3 roles
    fireEvent.click(
      screen.getByRole('button', { name: /Aplicar mismo indicador a varios grados/i })
    );
    const bulkTextarea = screen.getByLabelText(/Texto del indicador común:/i);
    fireEvent.change(bulkTextarea, {
      target: { value: 'Indicador regional unificado 2026' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Aplicar a 2 grados\/áreas/i }));

    expect((screen.getByLabelText(/Especialista \(1° · LEE\)/i) as HTMLTextAreaElement).value).toBe(
      'Indicador regional unificado 2026'
    );

    // Guardar indicadores con los 3 roles incluidos
    fireEvent.click(screen.getByRole('button', { name: /Guardar Indicadores/i }));
    expect(mockSaveIndicadoresCampana).toHaveBeenCalledWith('default', {
      director: '',
      docente: '',
      especialista: '',
      porCategoria: {},
      porGradoCategoria: {
        '1_1': {
          director: 'Indicador regional unificado 2026',
          docente: 'Indicador regional unificado 2026',
          especialista: 'Indicador regional unificado 2026',
        },
        '1_2': {
          director: 'Indicador regional unificado 2026',
          docente: 'Indicador regional unificado 2026',
          especialista: 'Indicador regional unificado 2026',
        },
      },
    });

    // Probar Descartar cambios
    fireEvent.click(screen.getByRole('button', { name: /Descartar cambios/i }));
    expect((screen.getByLabelText(/Especialista \(1° · LEE\)/i) as HTMLTextAreaElement).value).toBe('');
  });

  it('abre el onboarding continuo DREP desde Configuración y permite volver a Matriz con Atrás', async () => {
    window.localStorage.setItem(
      'eva_onboarding_gestion_estrategica_v1_admin_continuo',
      'true'
    );
    openConfigTab();

    // Abrir la guía desde el botón Guía de la pestaña de Configuración
    fireEvent.click(screen.getByRole('button', { name: /Guía/i }));

    expect(
      await screen.findByText('Resumen de Campañas Activas por Rol')
    ).toBeInTheDocument();

    // Retroceder desde el primer paso de Configuración cambia automáticamente la vista activa a Matriz DREP
    fireEvent.click(screen.getByRole('button', { name: /Atrás/i }));

    expect(
      await screen.findByText('Continuar a Configuración de Campañas')
    ).toBeInTheDocument();
    expect(screen.getByTestId('director-matriz-foda-mock')).toBeInTheDocument();
  });
});
