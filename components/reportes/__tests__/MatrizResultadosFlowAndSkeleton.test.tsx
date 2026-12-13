import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import TablaMatrizComparativa from '../TablaMatrizComparativa';
import MatrizResultadosPage from '@/pages/admin/matriz-resultados';
import { DEFAULT_CAMPANA_ID } from '@/features/hooks/useMatrizResultados';

const mockApplyFilters = jest.fn();
const mockReloadMatriz = jest.fn();
const mockSaveTituloComponente = jest.fn();
const mockUseMatrizResultados = jest.fn();
let mockCurrentUserData = { dni: '12345678', rol: 4 };

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
  functions: {},
}));

jest.mock('@/components/layouts/PrivateRoutesAdmin', () => ({
  __esModule: true,
  default: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

jest.mock('@/components/reportes/PanelVisualizacionesMatriz', () => ({
  __esModule: true,
  default: () => <div data-testid="panel-visualizaciones">Visualizaciones</div>,
}));

jest.mock('@/components/reportes/MatrizResultadosSpotlightTour', () => ({
  __esModule: true,
  MATRIZ_ONBOARDING_STORAGE_KEY: 'eva_onboarding_matriz_resultados_v1',
  default: () => null,
}));

jest.mock('@/components/modals/ConfigurarMatrizModal', () => ({
  __esModule: true,
  getEtapasFromConfig: () => [
    { id: 'edi', codigo: 'EDI', nombre: 'Evaluación Diagnóstica', evaluacionId: 'ev-1' },
    { id: 'ep1', codigo: 'EP1', nombre: 'Evaluación Progresiva 1', evaluacionId: '' },
  ],
  default: () => null,
}));

jest.mock('@/components/modals/DiagnosticoIAModal', () => ({
  __esModule: true,
  default: () => null,
}));

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    categorias: [
      { id: 1, categoria: 'lee', niveles: [0, 1] },
      { id: 2, categoria: 'resuelve problemas', niveles: [0, 1] },
    ],
    currentUserData: mockCurrentUserData,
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
    loading: false,
  }),
  canUserAccessMatriz: () => true,
  isAdminMatrizRole: (rol: any) => Number(rol) === 4,
  getMatrizScopeUgelId: () => null,
  getUserInstitutionLevels: () => null,
  getAllowedMatrizGradoIds: () => null,
}));

jest.mock('@/features/hooks/useMatrizResultados', () => {
  const actual = jest.requireActual('@/features/hooks/useMatrizResultados');
  return {
    ...actual,
    useMatrizResultados: (opts: any) => mockUseMatrizResultados(opts),
  };
});

describe('TablaMatrizComparativa Skeleton y flujo de búsqueda manual', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockCurrentUserData = { dni: '12345678', rol: 4 };
    window.localStorage.setItem('eva_onboarding_matriz_resultados_v1', 'seen');

    mockSaveTituloComponente.mockResolvedValue('MATRIZ REGIONAL DREP 2026');

    mockUseMatrizResultados.mockImplementation(() => ({
      evaluacionesDisponibles: [
        { id: 'ev-1', nombre: 'EDI 2do Mat', grado: 2, categoria: 2, active: true },
      ],
      loadingEvaluaciones: false,
      campanas: [
        {
          id: DEFAULT_CAMPANA_ID,
          nombre: 'Campaña Principal',
          grados: { '2_2': { gradoId: 2, categoriaId: 2, ediId: 'ev-1' } },
          isDefault: true,
        },
      ],
      selectedCampanaId: DEFAULT_CAMPANA_ID,
      selectedCampana: {
        id: DEFAULT_CAMPANA_ID,
        nombre: 'Campaña Principal',
        grados: { '2_2': { gradoId: 2, categoriaId: 2, ediId: 'ev-1' } },
        isDefault: true,
      },
      setSelectedCampanaId: jest.fn(),
      createCampana: jest.fn(),
      renameCampana: jest.fn(),
      deleteCampana: jest.fn(),
      configGrados: { '2_2': { gradoId: 2, categoriaId: 2, ediId: 'ev-1' } },
      loadingConfig: false,
      selectedGrado: 2,
      setSelectedGrado: jest.fn(),
      selectedCategoria: 2,
      setSelectedCategoria: jest.fn(),
      yearSelected: 2026,
      setYearSelected: jest.fn(),
      matrizRows: [],
      loadingMatriz: false,
      etapasConfiguradas: [],
      evaluacionesPorEtapa: [],
      evaluacionEdi: null,
      evaluacionEp1: null,
      evaluacionEp2: null,
      preguntasUnificadas: [],
      saveGradoConfig: jest.fn(),
      baremoDecisiones: { critico: 40, alto: 55, medio: 70 },
      saveBaremoDecisiones: jest.fn(),
      tituloComponente: '',
      saveTituloComponente: mockSaveTituloComponente,
      applyFilters: mockApplyFilters,
      reloadMatriz: mockReloadMatriz,
    }));
  });

  it('muestra skeleton rows (animate-pulse) en lugar de spinner cuando TablaMatrizComparativa está cargando', () => {
    const { container } = render(
      <TablaMatrizComparativa
        data={[]}
        loading={true}
        evaluacionEdi={null}
        evaluacionEp1={null}
        evaluacionEp2={null}
        preguntas={[]}
      />
    );

    expect(
      screen.queryByText(/Cargando y sincronizando datos de las evaluaciones/i)
    ).not.toBeInTheDocument();

    const tableContainer = container.querySelector('[aria-busy="true"]');
    expect(tableContainer).toBeInTheDocument();

    const skeletonRows = container.querySelectorAll('tbody tr[aria-hidden="true"]');
    expect(skeletonRows).toHaveLength(8);
    expect(container.querySelectorAll('.animate-pulse').length).toBeGreaterThan(10);
  });

  it('no dispara la carga al abrir Tabla Comparativa hasta que el usuario hace clic en Buscar', () => {
    render(<MatrizResultadosPage />);

    // Inicia en Configuración con shouldLoadMatrix: false
    expect(mockUseMatrizResultados).toHaveBeenLastCalledWith(
      expect.objectContaining({ shouldLoadMatrix: false })
    );

    // Al ir a Tabla Comparativa tampoco debe cargar automáticamente
    fireEvent.click(screen.getByRole('button', { name: /^Tabla Comparativa$/i }));

    expect(mockUseMatrizResultados).toHaveBeenLastCalledWith(
      expect.objectContaining({ shouldLoadMatrix: false })
    );
    expect(
      screen.getByText(/Selecciona los filtros para consultar la Matriz/i)
    ).toBeInTheDocument();

    // El usuario selecciona un grado distinto sin disparar aún la búsqueda
    fireEvent.click(screen.getByRole('button', { name: /Grado Escolar:/i }));
    fireEvent.click(screen.getByRole('option', { name: /4TO GRADO/i }));

    expect(mockApplyFilters).not.toHaveBeenCalled();
    expect(mockUseMatrizResultados).toHaveBeenLastCalledWith(
      expect.objectContaining({ shouldLoadMatrix: false })
    );

    // Al hacer clic en Buscar recién aplica filtros y habilita shouldLoadMatrix: true
    fireEvent.click(screen.getByRole('button', { name: /^Buscar$/i }));

    expect(mockApplyFilters).toHaveBeenCalledWith(
      expect.objectContaining({
        campanaId: DEFAULT_CAMPANA_ID,
        grado: 4,
      })
    );
    expect(mockUseMatrizResultados).toHaveBeenLastCalledWith(
      expect.objectContaining({ shouldLoadMatrix: true })
    );
  });

  it('permite al DREP (rol 4) editar y guardar el título persistente del componente', async () => {
    render(<MatrizResultadosPage />);

    const editBtn = screen.getByRole('button', { name: /Editar título de la matriz/i });
    fireEvent.click(editBtn);

    const input = screen.getByLabelText(/Título del componente/i);
    fireEvent.change(input, { target: { value: '  MATRIZ REGIONAL DREP 2026  ' } });
    fireEvent.click(screen.getByRole('button', { name: /^Guardar$/i }));

    await waitFor(() => {
      expect(mockSaveTituloComponente).toHaveBeenCalledWith('MATRIZ REGIONAL DREP 2026');
      expect(screen.queryByLabelText(/Título del componente/i)).not.toBeInTheDocument();
    });
  });

  it('oculta el botón de edición de título para especialistas no DREP y muestra el título guardado', () => {
    mockCurrentUserData = { dni: '87654321', rol: 1 };
    const prevImpl = mockUseMatrizResultados.getMockImplementation();
    mockUseMatrizResultados.mockImplementation((opts: any) => ({
      ...(prevImpl ? prevImpl(opts) : {}),
      tituloComponente: 'TÍTULO PERSONALIZADO DREP',
    }));

    render(<MatrizResultadosPage />);

    expect(screen.getByRole('heading', { name: 'TÍTULO PERSONALIZADO DREP' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Editar título de la matriz/i })).not.toBeInTheDocument();
  });
});
