import React from 'react';
import { render, screen, waitFor, fireEvent, act, within } from '@testing-library/react';
import {
  DirectorMatrizFoda,
  filterEffectiveGradosEntries,
} from '../DirectorMatrizFoda';

const mockGetDoc = jest.fn();
const mockGetDocs = jest.fn();
const mockSetDoc = jest.fn();
const mockDeleteDoc = jest.fn();
const mockUpdateDoc = jest.fn();
let onSnapshotCallback: ((snap: any) => void) | null = null;
const mockOnSnapshot = jest.fn((ref: any, cb: (snap: any) => void) => {
  const pathStr = String(ref?.path || ref?.ref?.path || '');
  if (!pathStr.startsWith('gestion-estrategica-foda')) {
    onSnapshotCallback = cb;
  }
  cb({ exists: () => false, data: () => ({}) });
  return jest.fn();
});
const mockCollection = jest.fn((_db, ...segments: string[]) => ({ path: segments.join('/') }));
const mockDoc = jest.fn((_db, ...segments: string[]) => ({ path: segments.join('/') }));
const mockQuery = jest.fn((ref, ...constraints: any[]) => ({ ref, constraints }));
const mockWhere = jest.fn((field: string, op: string, value: any) => ({ field, op, value }));
const mockHttpsCallable = jest.fn();

jest.mock('firebase/firestore', () => ({
  collection: (db: any, ...segments: string[]) => mockCollection(db, ...segments),
  deleteDoc: (...args: any[]) => mockDeleteDoc(...args),
  deleteField: () => '__deleteField__',
  doc: (db: any, ...segments: string[]) => mockDoc(db, ...segments),
  getDoc: (...args: any[]) => mockGetDoc(...args),
  getDocs: (...args: any[]) => mockGetDocs(...args),
  onSnapshot: (...args: [any, (snap: any) => void]) => mockOnSnapshot(...args),
  query: (ref: any, ...constraints: any[]) => mockQuery(ref, ...constraints),
  setDoc: (...args: any[]) => mockSetDoc(...args),
  updateDoc: (...args: any[]) => mockUpdateDoc(...args),
  where: (field: string, op: string, value: any) => mockWhere(field, op, value),
}));

jest.mock('firebase/functions', () => ({
  getFunctions: jest.fn(() => ({})),
  httpsCallable: (...args: any[]) => mockHttpsCallable(...args),
}));

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

const mockCurrentUserData = {
  dni: '87654321',
  institucion: 'IE 101 Prueba',
  rol: 3,
};
const mockCategorias = [{ id: 1, descripcion: 'Matemática' }];
const mockCampanas = [
  {
    id: 'camp_1',
    nombre: 'Campaña Diagnóstica',
    grados: {
      '4_1': {
        etapas: [
          { nombre: 'Inicio', evaluacionId: 'eval_1' },
        ],
      },
    },
  },
];

let mockAllCampanas = mockCampanas;
let mockCampanasDirector = mockCampanas;
let mockCampanasEspecialista = mockCampanas;
let mockCampanasDocente = mockCampanas;

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    currentUserData: mockCurrentUserData,
    categorias: mockCategorias,
  }),
}));

const mockIndicadoresPorCampana = {
  camp_1: {
    director: 'Meta institucional general',
    docente: 'Meta de aula general',
    porCategoria: {
      '1': {
        director: 'Meta institucional Matemática: 80% satisfactorio',
        docente: 'Meta de aula Matemática: 85% en nivel esperado',
      },
    },
    porGradoCategoria: {
      '4_1': {
        director: 'Meta institucional 4° Matemática: 82% satisfactorio',
        docente: 'Meta de aula 4° Matemática: 88% en nivel esperado',
      },
    },
  },
};

let mockMesesVirtualesPorCampana: Record<string, number[]> = {};
let mockAccionUnificadaDirectorPorCampana: Record<string, boolean> = {};

jest.mock('@/features/hooks/useGestionEstrategicaConfig', () => ({
  useGestionEstrategicaConfig: () => ({
    loading: false,
    campanas: mockAllCampanas,
    campanasHabilitadasParaDirector: mockCampanasDirector,
    campanasHabilitadasParaEspecialista: mockCampanasEspecialista,
    campanasHabilitadasParaDocente: mockCampanasDocente,
    indicadoresPorCampana: mockIndicadoresPorCampana,
    mesesVirtualesPorCampana: mockMesesVirtualesPorCampana,
    accionUnificadaDirectorPorCampana: mockAccionUnificadaDirectorPorCampana,
  }),
}));

jest.mock('@/components/modals/ConfigurarMatrizModal', () => ({
  getEtapasFromConfig: (asgn: any) => asgn?.etapas || [],
}));

jest.mock('@/components/gestion-estrategica/GraficoProyeccionFodaModal', () => ({
  GraficoProyeccionFodaModal: () => null,
}));

const mockExportExcel = jest.fn();
jest.mock('@/components/gestion-estrategica/exportGestionEstrategicaMatrices', () => {
  const actual = jest.requireActual('@/components/gestion-estrategica/exportGestionEstrategicaMatrices');
  return {
    ...actual,
    exportGestionEstrategicaToExcel: (...args: any[]) => mockExportExcel(...args),
  };
});

jest.mock('react-toastify', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
    warning: jest.fn(),
  },
}));

describe('DirectorMatrizFoda (role="docente")', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (ref.path === 'evaluaciones/eval_1') {
        return {
          exists: () => true,
          data: () => ({
            nombre: 'Evaluación Matemática 4°',
            grado: 4,
            categoria: 1,
            mesDelExamen: 3,
            añoDelExamen: '2027',
            nivelYPuntaje: [
              { nivel: 'Previo al Inicio', min: 0, max: 5, color: 'nivelPrevioInicio' },
              { nivel: 'Inicio', min: 6, max: 10, color: 'nivelEnInicio' },
              { nivel: 'Proceso', min: 11, max: 15, color: 'nivelEnProceso' },
              { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    mockGetDocs.mockResolvedValue({
      empty: false,
      docs: [
        { id: 'est_1', data: () => ({ seccion: 'A', puntaje: 18 }) },
        { id: 'est_2', data: () => ({ seccion: 'A', puntaje: 14 }) },
      ],
    });
    mockSetDoc.mockResolvedValue(undefined);
  });

  it('consulta solo los estudiantes del docente por dniDocente sin llamar a getReporteDirector', async () => {
    render(<DirectorMatrizFoda role="docente" />);

    expect(
      await screen.findByText('Liderazgo pedagógico centrado en el aprendizaje')
    ).toBeInTheDocument();
    expect(screen.queryByText('Docente')).not.toBeInTheDocument();

    await waitFor(() => {
      expect(mockWhere).toHaveBeenCalledWith('dniDocente', '==', '87654321');
    });

    expect(mockHttpsCallable).not.toHaveBeenCalled();
    expect(await screen.findByText('4°')).toBeInTheDocument();
    expect(screen.queryByText('4° A')).not.toBeInTheDocument();
    expect(screen.getByText('Sección')).toBeInTheDocument();
    expect(screen.getByTestId('doc-sec-counts-4_1__A').closest('td')).toHaveTextContent(/^A/);
    expect(screen.getByText('Objetivo')).toBeInTheDocument();
    expect(screen.getByText('Indicadores')).toBeInTheDocument();
    expect(screen.getByLabelText('Evaluación de cierre')).toBeChecked();
    expect(screen.getByLabelText('Matriz FODA')).toBeChecked();
    expect(screen.getByLabelText('Árbol de Problemas')).toBeChecked();
    expect(screen.getByLabelText('Árbol de Objetivos')).toBeChecked();
    expect(screen.getByLabelText('Hitos y Proyección')).toBeChecked();
    expect(
      screen.getByText('EFECTO FINAL (CONSECUENCIAS EN LA TRAYECTORIA EDUCATIVA)')
    ).toBeInTheDocument();
    expect(screen.getByText('FIN ÚLTIMO')).toBeInTheDocument();
    expect(screen.getByText('Meta de aula Matemática: 85% en nivel esperado')).toBeInTheDocument();
    expect(screen.getByText('Máx: 20')).toBeInTheDocument();
    expect(screen.getByText('Satisfactorio')).toBeInTheDocument();
    expect(screen.getByText('Satisfactorio')).toHaveStyle({ backgroundColor: '#9bbb58' });
    expect(screen.getByText('Proceso')).toHaveStyle({ backgroundColor: '#f89646' });
    const inicioNivelCell = screen
      .getAllByText('Inicio')
      .find((el) => el.style.backgroundColor !== '');
    expect(inicioNivelCell).toHaveStyle({ backgroundColor: '#a64e4d' });
    expect(screen.getByText('Previo al Inicio')).toHaveStyle({ backgroundColor: '#a5a5a5' });
    expect(screen.getAllByText('50%')).toHaveLength(3);
    expect(screen.queryByText('Promedio')).not.toBeInTheDocument();
    expect(screen.getByText('Proyección por grado y sección')).toBeInTheDocument();
    const docHeaderLabels = Array.from(
      screen.getByText('Sección').closest('tr')!.querySelectorAll('th')
    ).map((th) => th.textContent?.trim() || '');
    const secHeaderIdx = docHeaderLabels.indexOf('Sección');
    const proyHeaderIdx = docHeaderLabels.indexOf('Proyección por grado y sección');
    const tendHeaderIdx = docHeaderLabels.indexOf('Tendencia / Gráfico');
    const metasHeaderIdx = docHeaderLabels.findIndex((txt) =>
      txt.startsWith('Metas de nivel satisfactorio')
    );
    expect(secHeaderIdx).toBeGreaterThanOrEqual(0);
    expect(proyHeaderIdx).toBe(secHeaderIdx + 1);
    expect(tendHeaderIdx).toBe(proyHeaderIdx + 1);
    expect(metasHeaderIdx).toBe(tendHeaderIdx + 1);
    expect(screen.queryByText('Proy.')).not.toBeInTheDocument();
    expect(screen.getByText('Evaluación de cierre 2027')).toBeInTheDocument();
    expect(screen.getByText('Metas de nivel satisfactorio 2027-2028')).toBeInTheDocument();
    expect(screen.getByText('2028')).toBeInTheDocument();
    expect(
      screen.getByText(/Actividades a implementar para incrementar el nivel satisfactorio el año 2028/i)
    ).toBeInTheDocument();
  });

  it('guarda la matriz FODA incluyendo dniDocente y rol docente', async () => {
    render(<DirectorMatrizFoda role="docente" />);

    await screen.findByText('4°');

    const saveBtn = screen.getByRole('button', { name: /enviar versión definitiva/i });
    fireEvent.click(saveBtn);
    expect(await screen.findByText(/confirmar envío definitivo/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /confirmar y enviar/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: expect.stringMatching(/^gestion-estrategica-foda\/87654321_camp_1_/),
        }),
        expect.objectContaining({
          dniDocente: '87654321',
          rol: 'docente',
          campanaId: 'camp_1',
        }),
        { merge: true }
      );
    });
  });

  it('divide la matriz en pestaña General y pestañas independientes con animación y navegación por teclado', async () => {
    render(<DirectorMatrizFoda role="docente" />);

    await screen.findByText('4°');

    // Pestaña General activa por defecto
    const generalTab = screen.getByRole('tab', { name: /general/i });
    expect(generalTab).toHaveAttribute('aria-selected', 'true');

    // Cambiar a la pestaña Matriz FODA (viaje hacia adelante)
    const fodaTab = screen.getByRole('tab', { name: /matriz foda/i });
    fireEvent.click(fodaTab);

    expect(fodaTab).toHaveAttribute('aria-selected', 'true');
    expect(generalTab).toHaveAttribute('aria-selected', 'false');

    const fodaPanel = screen.getByRole('tabpanel');
    expect(fodaPanel.className).toContain('tabPanelForward');
    expect(screen.getByPlaceholderText('Fortalezas internas...')).toBeInTheDocument();
    expect(screen.queryByText('FIN ÚLTIMO')).not.toBeInTheDocument();

    // Escribir un valor en Fortalezas y verificar que persiste al volver a General
    const fortalezasInput = screen.getByPlaceholderText('Fortalezas internas...');
    fireEvent.change(fortalezasInput, { target: { value: 'Buena participación' } });

    // Navegación por teclado (ArrowRight -> Árbol de Problemas)
    fireEvent.keyDown(fodaTab, { key: 'ArrowRight' });
    const arbolProbTab = screen.getByRole('tab', { name: /árbol de problemas/i });
    expect(arbolProbTab).toHaveAttribute('aria-selected', 'true');
    expect(
      screen.getByText('EFECTO FINAL (CONSECUENCIAS EN LA TRAYECTORIA EDUCATIVA)')
    ).toBeInTheDocument();
    expect(screen.queryByPlaceholderText('Fortalezas internas...')).not.toBeInTheDocument();

    // Volver hacia atrás (General) -> aplica clase backward y conserva lo escrito
    fireEvent.click(generalTab);
    expect(generalTab).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel').className).toContain('tabPanelBackward');
    expect(screen.getByPlaceholderText('Fortalezas internas...')).toHaveValue('Buena participación');
  });

  it('usa dropdowns custom en lugar de select nativos para Campaña, Año y Área', async () => {
    const { container } = render(<DirectorMatrizFoda role="docente" />);

    await screen.findByText('4°');

    // Cero <select> nativos en la vista
    expect(container.querySelectorAll('select')).toHaveLength(0);

    // Abrir dropdown custom de Área
    const areaBtn = screen.getByRole('button', { name: /área: todas las áreas/i });
    fireEvent.click(areaBtn);

    expect(screen.getByRole('option', { name: 'Área 1' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: 'Área 1' }));

    expect(screen.getByRole('button', { name: /área: área 1/i })).toBeInTheDocument();
  });

  it('permite activar y salir de la vista completa por pestaña mostrando solo la matriz', async () => {
    render(<DirectorMatrizFoda role="docente" />);

    await screen.findByText('4°');

    // Cambiar a una pestaña independiente y verificar que tiene su botón Vista completa
    fireEvent.click(screen.getByRole('tab', { name: /matriz foda/i }));

    const fullscreenBtn = screen.getByRole('button', { name: /vista completa/i });
    fireEvent.click(fullscreenBtn);

    const panel = screen.getByRole('tabpanel');
    expect(screen.getByRole('button', { name: /salir vista completa/i })).toBeInTheDocument();
    expect(panel.className).toContain('fixed inset-0 z-[50000]');

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.getByRole('button', { name: /vista completa/i })).toBeInTheDocument();
    expect(screen.getByRole('tabpanel').className).not.toContain('fixed inset-0');
  });

  it('oculta el lápiz de edición de pestañas para docente y refleja cambios en tiempo real', async () => {
    render(<DirectorMatrizFoda role="docente" />);

    await screen.findByText('4°');

    expect(
      screen.queryByRole('button', { name: /editar nombre de pestaña/i })
    ).not.toBeInTheDocument();

    // Simular actualización en tiempo real desde Admin/DREP vía onSnapshot
    act(() => {
      onSnapshotCallback?.({
        exists: () => true,
        data: () => ({
          tabs: { foda: 'FODA Tiempo Real' },
        }),
      });
    });

    expect(screen.getByRole('tab', { name: /foda tiempo real/i })).toBeInTheDocument();
    expect(screen.getByLabelText('FODA Tiempo Real')).toBeChecked();
  });

  it('permite editar Objetivos con textarea, respalda borrador local al recargar y guarda solo campos llenos', async () => {
    const { unmount } = render(<DirectorMatrizFoda role="docente" />);

    await screen.findByText('4°');

    const objetivoTextarea = screen.getByPlaceholderText(
      /escribe el objetivo de aprendizaje/i
    );
    fireEvent.change(objetivoTextarea, {
      target: { value: 'Elevar al 85% el logro satisfactorio en Matemática' },
    });

    expect(screen.getByText(/borrador local \(sin guardar\)/i)).toBeInTheDocument();
    const draftKey = 'eva_gestion_estrategica_draft_87654321_camp_1_2027';
    await waitFor(() => {
      expect(window.localStorage.getItem(draftKey)).toContain(
        'Elevar al 85% el logro satisfactorio en Matemática'
      );
    });

    // Simular recarga / cierre sin guardar y reapertura para continuar después
    unmount();
    render(<DirectorMatrizFoda role="docente" />);

    const recoveredTextarea = await screen.findByPlaceholderText(
      /escribe el objetivo de aprendizaje/i
    );
    await waitFor(() => {
      expect(recoveredTextarea).toHaveValue(
        'Elevar al 85% el logro satisfactorio en Matemática'
      );
    });
    expect(
      screen.getByText(/borrador recuperado \(sin guardar\)/i)
    ).toBeInTheDocument();

    // Guardar avance parcial: abre confirmación y envía solo el campo con contenido (sin strings vacíos) y limpia borrador
    fireEvent.click(screen.getByRole('button', { name: /enviar versión definitiva/i }));
    fireEvent.click(await screen.findByRole('button', { name: /confirmar y enviar/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'gestion-estrategica-foda/87654321_camp_1_2027',
        }),
        expect.objectContaining({
          rows: {
            GLOBAL_CAMPANA: {
              objetivo: 'Elevar al 85% el logro satisfactorio en Matemática',
            },
          },
        }),
        { merge: true }
      );
      expect(window.localStorage.getItem(draftKey)).toBeNull();
    });
  });

  it('elimina subcampos vaciados con deleteField y omite subcampos vacíos en metasProximoAnio', async () => {
    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (ref.path === 'evaluaciones/eval_1') {
        return {
          exists: () => true,
          data: () => ({
            nombre: 'Evaluación Matemática 4°',
            grado: 4,
            categoria: 1,
            mesDelExamen: 3,
            añoDelExamen: '2027',
            nivelYPuntaje: [
              { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      if (ref.path === 'gestion-estrategica-foda/87654321_camp_1_2027') {
        return {
          exists: () => true,
          data: () => ({
            rows: {
              GLOBAL_CAMPANA: {
                arbolProblemas: {
                  efectoFinal: 'Efecto previo',
                  problema: 'Problema a borrar',
                },
              },
            },
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    render(<DirectorMatrizFoda role="docente" />);
    await screen.findByText('4°');

    // Borrar solo `problema` dentro de arbolProblemas y llenar solo `N°` en metasProximoAnio
    const problemaTextarea = await screen.findByDisplayValue('Problema a borrar');
    fireEvent.change(problemaTextarea, { target: { value: '' } });

    const metaCantidadInput = screen.getByLabelText(/meta n° 2028 inicio/i);
    fireEvent.change(metaCantidadInput, { target: { value: '18' } });

    fireEvent.click(screen.getByRole('button', { name: /enviar versión definitiva/i }));
    fireEvent.click(await screen.findByRole('button', { name: /confirmar y enviar/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'gestion-estrategica-foda/87654321_camp_1_2027',
        }),
        expect.objectContaining({
          dniDocente: '87654321',
          rows: {
            GLOBAL_CAMPANA: {
              arbolProblemas: {
                efectoFinal: 'Efecto previo',
                problema: '__deleteField__',
              },
            },
            '4_1__A': {
              metasProximoAnio: {
                0: { cantidad: '18', porcentaje: '100' },
              },
            },
          },
        }),
        { merge: true }
      );
    });
  });

  it('muestra evaluados y total de estudiantes en Sección antes de la primera etapa y calcula automáticamente % al ingresar N° en Docente', async () => {
    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (ref.path === 'evaluaciones/eval_1') {
        return {
          exists: () => true,
          data: () => ({
            nombre: 'Evaluación Matemática 4°',
            grado: 4,
            categoria: 1,
            mesDelExamen: 3,
            añoDelExamen: '2027',
            nivelYPuntaje: [
              { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    mockGetDocs.mockImplementation(async (target: any) => {
      const targetPath = target?.path || target?.ref?.path || '';
      if (targetPath === 'usuarios/87654321/estudiantes-docentes') {
        return {
          empty: false,
          docs: Array.from({ length: 25 }, (_, idx) => ({
            id: `roster_${idx + 1}`,
            data: () => ({
              dni: `roster_${idx + 1}`,
              grado: 4,
              seccion: 'A',
            }),
          })),
        };
      }
      return {
        empty: false,
        docs: Array.from({ length: 18 }, (_, idx) => ({
          id: `eval_est_${idx + 1}`,
          data: () => ({
            seccion: 'A',
            puntaje: idx < 10 ? 18 : 12,
          }),
        })),
      };
    });

    render(<DirectorMatrizFoda role="docente" />);

    expect(await screen.findByText('4°')).toBeInTheDocument();
    expect(screen.queryByText('4° A')).not.toBeInTheDocument();

    const docCounts = await screen.findByTestId('doc-sec-counts-4_1__A');
    const secCell = docCounts.closest('td');
    expect(secCell).toBeInTheDocument();
    expect(secCell).toHaveTextContent('A');
    expect(screen.getByText('4°').closest('td')).not.toContainElement(docCounts);
    await waitFor(() => {
      expect(docCounts).toHaveTextContent('Evaluados: 18');
      expect(docCounts).toHaveTextContent('Estudiantes: 25');
    });

    const metaNInput = screen.getByLabelText(/meta n° 2028 inicio/i);
    const metaPctInput = screen.getByLabelText(/meta % 2028 inicio/i);
    expect(metaPctInput).toHaveAttribute('readonly');

    // 15 / 25 = 60% (protegido y con símbolo %)
    fireEvent.change(metaNInput, { target: { value: '15' } });
    expect(metaPctInput).toHaveValue('60%');

    // Intentar modificar manualmente el % no altera el valor protegido
    fireEvent.change(metaPctInput, { target: { value: '40' } });
    expect(metaPctInput).toHaveValue('60%');

    // Limpiar N° limpia el %
    fireEvent.change(metaNInput, { target: { value: '' } });
    expect(metaPctInput).toHaveValue('');

    // En pestaña sin Proyección (Evaluación de cierre), Grado vuelve a mostrar "4° A" con sus conteos
    fireEvent.click(screen.getByRole('tab', { name: /evaluación de cierre/i }));
    expect(await screen.findByText('4° A')).toBeInTheDocument();
    expect(screen.getByTestId('doc-sec-counts-4_1__A')).toHaveTextContent('Evaluados: 18');
  });

  it('permite a Docente guardar borrador en Firestore y luego enviar la versión definitiva con modal de confirmación', async () => {
    render(<DirectorMatrizFoda role="docente" />);
    expect(await screen.findByText('4°')).toBeInTheDocument();

    // 1. Editar Fortalezas y pulsar "Guardar" (borrador individual en Firestore)
    fireEvent.change(screen.getByPlaceholderText('Fortalezas internas...'), {
      target: { value: 'Estudiantes participativos en Matemática' },
    });
    fireEvent.click(screen.getByRole('button', { name: /guardar cambios en borrador/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'gestion-estrategica-foda-borradores/docente_87654321_camp_1_2027',
        }),
        expect.objectContaining({
          fodaDocId: 'docente_87654321_camp_1_2027',
          scopeTipo: 'docente',
          dniDocente: '87654321',
          version: 1,
          rows: {
            GLOBAL_CAMPANA: {
              fortalezas: 'Estudiantes participativos en Matemática',
            },
          },
          lastEditMeta: expect.objectContaining({
            autorDni: '87654321',
          }),
        }),
        { merge: true }
      );
    });

    // No se publicó versión definitiva todavía
    expect(mockSetDoc).not.toHaveBeenCalledWith(
      expect.objectContaining({ path: 'gestion-estrategica-foda/87654321_camp_1_2027' }),
      expect.anything(),
      expect.anything()
    );

    // Banner refleja borrador v1 individual (sin etiquetas de "equipo")
    expect(await screen.findByText('Borrador v1')).toBeInTheDocument();
    expect(screen.getByText(/guardado en borrador \(1 cambio listo para enviar\)/i)).toBeInTheDocument();
    expect(screen.queryByText(/última edición del equipo/i)).not.toBeInTheDocument();

    // 2. Pulsar Enviar -> modal de confirmación -> Confirmar y enviar -> publica versión definitiva v1 editable
    fireEvent.click(screen.getByRole('button', { name: /enviar versión definitiva/i }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/se guardará tu avance actual/i)).toBeInTheDocument();
    expect(screen.getByText(/\(docente\)/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /confirmar y enviar/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'gestion-estrategica-foda/87654321_camp_1_2027',
        }),
        expect.objectContaining({
          dniDocente: '87654321',
          rol: 'docente',
          version: 1,
          lastChangeMeta: expect.objectContaining({
            autorDni: '87654321',
            autorRol: 'docente',
          }),
          rows: expect.objectContaining({
            GLOBAL_CAMPANA: {
              fortalezas: 'Estudiantes participativos en Matemática',
            },
          }),
        }),
        { merge: true }
      );
    });

    expect(await screen.findByText('Versión definitiva v1')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Estudiantes participativos en Matemática')).not.toBeDisabled();
  });
});

describe('DirectorMatrizFoda (role="director")', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (ref.path === 'evaluaciones/eval_1') {
        return {
          exists: () => true,
          data: () => ({
            nombre: 'Evaluación Matemática 4°',
            grado: 4,
            categoria: 1,
            mesDelExamen: 3,
            añoDelExamen: '2026',
            nivelYPuntaje: [
              { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
              { nivel: 'Proceso', min: 11, max: 15, color: 'nivelEnProceso' },
              { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    mockHttpsCallable.mockReturnValue(async () => ({
      data: {
        success: true,
        estudiantes: [
          { id: 'est_1', seccion: 'A', puntaje: 18 },
          { id: 'est_2', seccion: 'B', puntaje: 17 },
          { id: 'est_3', seccion: 'B', puntaje: 12 },
        ],
      },
    }));
    mockSetDoc.mockResolvedValue(undefined);
  });

  it('muestra evaluaciones consolidadas por grado, proyecciones por sección + P y las 3 columnas nuevas', async () => {
    render(<DirectorMatrizFoda role="director" />);

    expect(await screen.findByText('4°')).toBeInTheDocument();
    // Evaluación de cierre y tabla principal no muestran filas separadas por sección "4° A" / "4° B"
    expect(screen.queryByText('4° A')).not.toBeInTheDocument();
    expect(screen.queryByText('4° B')).not.toBeInTheDocument();

    // En Proyección sí desglosa secciones A, B y fila institucional P + 3 columnas nuevas
    expect(screen.getByText('Sección')).toBeInTheDocument();
    expect(screen.getByText('Proyección por sección / institución')).toBeInTheDocument();

    // Verificar que las pestañas Evaluación de cierre, Matriz FODA, Árbol de Problemas y Árbol de Objetivos
    // muestran SOLO por grado ("4°") y NO desglosan secciones ("Sección", "4° A", "4° B")
    for (const tabRegex of [
      /evaluación de cierre/i,
      /matriz foda/i,
      /árbol de problemas/i,
      /árbol de objetivos/i,
    ]) {
      fireEvent.click(screen.getByRole('tab', { name: tabRegex }));
      expect(screen.getByText('4°')).toBeInTheDocument();
      expect(screen.queryByText('4° A')).not.toBeInTheDocument();
      expect(screen.queryByText('Sección')).not.toBeInTheDocument();
    }

    // Volver a pestaña General para completar edición y guardado
    fireEvent.click(screen.getByRole('tab', { name: /general/i }));
    expect(screen.getByText('Sección')).toBeInTheDocument();
    expect(screen.getByText('Acción estratégica')).toBeInTheDocument();
    expect(screen.getByText('Actividades operativas')).toBeInTheDocument();
    expect(screen.getByText('Cronograma / Responsable')).toBeInTheDocument();

    expect(screen.getByText('A')).toBeInTheDocument();
    expect(screen.getByText('B')).toBeInTheDocument();
    expect(screen.getByText('Proy.')).toBeInTheDocument();
    expect(screen.getAllByText('2026 (4°)')).toHaveLength(2);
    expect(screen.getAllByText('2027 (5°)')).toHaveLength(2);
    expect(screen.getByText('Institución al 2026 (4°)')).toBeInTheDocument();
    expect(screen.getByText('Institución al 2027 (5°)')).toBeInTheDocument();

    // Director edita Objetivo, metas por sección A/B (auto-suma P), y las 3 nuevas columnas
    fireEvent.change(screen.getByPlaceholderText(/escribe el objetivo de aprendizaje/i), {
      target: { value: 'OE1: Mejorar competencias en Matemática' },
    });
    fireEvent.change(screen.getByLabelText(/meta n° 2027 4° a inicio/i), {
      target: { value: '12' },
    });
    fireEvent.change(screen.getByLabelText(/meta n° 2027 4° b inicio/i), {
      target: { value: '15' },
    });
    // La fila institucional P muestra como placeholder la suma automática (12 + 15 = 27)
    expect(
      screen.getByLabelText(/meta n° institucional 2027 4° inicio/i)
    ).toHaveAttribute('placeholder', '27');

    fireEvent.change(screen.getByPlaceholderText(/acción estratégica/i), {
      target: { value: 'Acompañamiento pedagógico mensual' },
    });
    fireEvent.change(screen.getByPlaceholderText(/actividades operativas/i), {
      target: { value: 'Jornadas de interaprendizaje' },
    });
    fireEvent.change(screen.getByPlaceholderText(/cronograma y responsable/i), {
      target: { value: 'Marzo - Diciembre / Dirección' },
    });

    fireEvent.click(screen.getByRole('button', { name: /enviar versión definitiva/i }));
    expect(await screen.findByText(/confirmar envío definitivo/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /confirmar y enviar/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'gestion-estrategica-foda/87654321_camp_1_2026',
        }),
        expect.objectContaining({
          dniDirector: '87654321',
          rol: 'director',
          rows: {
            GLOBAL_CAMPANA: {
              objetivo: 'OE1: Mejorar competencias en Matemática',
            },
            __AREA_ACCION__1: {
              accionEstrategica: 'Acompañamiento pedagógico mensual',
              actividadesOperativas: 'Jornadas de interaprendizaje',
              cronogramaResponsable: 'Marzo - Diciembre / Dirección',
            },
            '4_1__PROMEDIO_GRADO': expect.objectContaining({
              metasDirectorPorSeccion: {
                A: { 0: { cantidad: '12', porcentaje: '100' } },
                B: { 0: { cantidad: '15', porcentaje: '100' } },
              },
            }),
          },
        }),
        { merge: true }
      );
    });
  });

  it('usa getResumenDirectorMatriz en un solo batch con buckets agregados y carga lazy de hitos anteriores', async () => {
    const origGrados = mockCampanas[0].grados;
    (mockCampanas[0] as any).grados = {
      '4_1': {
        etapas: [
          { nombre: 'Inicio', evaluacionId: 'eval_0' },
          { nombre: 'Cierre', evaluacionId: 'eval_1' },
        ],
      },
      '5_1': {
        etapas: [
          { nombre: 'Inicio', evaluacionId: 'eval_0' },
          { nombre: 'Cierre', evaluacionId: 'eval_5' },
        ],
      },
    };

    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (
        ref.path === 'evaluaciones/eval_0' ||
        ref.path === 'evaluaciones/eval_1' ||
        ref.path === 'evaluaciones/eval_5'
      ) {
        return {
          exists: () => true,
          data: () => ({
            nombre: `Eval ${ref.path}`,
            grado: ref.path.endsWith('eval_5') ? 5 : 4,
            categoria: 1,
            mesDelExamen: ref.path.endsWith('eval_0') ? 3 : 11,
            añoDelExamen: '2026',
            nivelYPuntaje: [
              { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
              { nivel: 'Proceso', min: 11, max: 15, color: 'nivelEnProceso' },
              { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    const batchSpy = jest.fn(async (payload: any) => {
      const results: Record<string, any> = {};
      (payload?.items || []).forEach((it: any) => {
        if (it.idEvaluacion === 'eval_1') {
          results[it.key] = {
            key: it.key,
            idEvaluacion: 'eval_1',
            year: it.year,
            month: it.month,
            success: true,
            cached: false,
            totalEstudiantes: 3,
            buckets: [
              {
                seccion: 'A',
                count: 1,
                sumPuntaje: 18,
                satCount: 1,
                nivelCounts: { Satisfactorio: 1 },
              },
              {
                seccion: 'B',
                count: 2,
                sumPuntaje: 29,
                satCount: 1,
                nivelCounts: { Satisfactorio: 1, Proceso: 1 },
              },
            ],
          };
        } else if (it.idEvaluacion === 'eval_5') {
          results[it.key] = {
            key: it.key,
            idEvaluacion: 'eval_5',
            year: it.year,
            month: it.month,
            success: true,
            cached: true,
            totalEstudiantes: 2,
            buckets: [
              {
                seccion: 'A',
                count: 2,
                sumPuntaje: 34,
                satCount: 2,
                nivelCounts: { Satisfactorio: 2 },
              },
            ],
          };
        } else if (it.idEvaluacion === 'eval_0') {
          results[it.key] = {
            key: it.key,
            idEvaluacion: 'eval_0',
            year: it.year,
            month: it.month,
            success: true,
            cached: true,
            totalEstudiantes: 2,
            buckets: [
              {
                seccion: 'A',
                count: 1,
                sumPuntaje: 12,
                satCount: 0,
                nivelCounts: { Proceso: 1 },
              },
              {
                seccion: 'B',
                count: 1,
                sumPuntaje: 10,
                satCount: 0,
                nivelCounts: { 'En Inicio': 1 },
              },
            ],
          };
        }
      });
      return { data: { success: true, cached: false, results } };
    });

    mockHttpsCallable.mockReturnValue(batchSpy);

    try {
      render(<DirectorMatrizFoda role="director" />);

      expect(await screen.findByText('4°')).toBeInTheDocument();
      expect(screen.getByText('5°')).toBeInTheDocument();

      // Solo debe usar la Cloud Function liviana getResumenDirectorMatriz y en 1 sola llamada batch para Fase 1
      expect(mockHttpsCallable).toHaveBeenCalledWith(
        expect.anything(),
        'getResumenDirectorMatriz',
        { timeout: 300000 }
      );
      expect(mockHttpsCallable).not.toHaveBeenCalledWith(
        expect.anything(),
        'getReporteDirector'
      );
      expect(batchSpy).toHaveBeenCalledTimes(1);
      expect(batchSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          dniDirector: '87654321',
          items: [
            expect.objectContaining({ idEvaluacion: 'eval_1' }),
            expect.objectContaining({ idEvaluacion: 'eval_5' }),
          ],
        })
      );

      // Abrir pestaña Hitos y Proyección -> dispara Fase 2 en 1 llamada batch deduplicada SOLO para eval_0
      fireEvent.click(screen.getByRole('tab', { name: /hitos y proyección/i }));

      await waitFor(() => {
        expect(batchSpy).toHaveBeenCalledTimes(2);
      });
      expect(batchSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({
          dniDirector: '87654321',
          items: [expect.objectContaining({ idEvaluacion: 'eval_0' })],
        })
      );
      // Tendencia calculada tras cargar eval_0 (16 - 11 = +5)
      expect(await screen.findByText('+5 ↗')).toBeInTheDocument();
    } finally {
      mockCampanas[0].grados = origGrados;
    }
  });

  it('muestra evaluados y total de estudiantes en Sección y calcula automáticamente % al ingresar N° en Director', async () => {
    const buildRosterDocs = (
      count: number,
      grado: number,
      seccion: string,
      prefix: string
    ) =>
      Array.from({ length: count }, (_, idx) => ({
        id: `${prefix}_${idx + 1}`,
        data: () => ({
          dni: `${prefix}_${idx + 1}`,
          grado,
          seccion,
        }),
      }));

    mockGetDocs.mockImplementation(async (target: any) => {
      const targetPath = target?.path || target?.ref?.path || '';
      if (targetPath === 'usuarios') {
        return {
          empty: false,
          docs: [
            { id: 'doc_1', data: () => ({ dni: 'doc_1' }) },
            { id: 'doc_2', data: () => ({ dni: 'doc_2' }) },
          ],
        };
      }
      if (targetPath === 'usuarios/doc_1/estudiantes-docentes') {
        return {
          empty: false,
          docs: [
            ...buildRosterDocs(20, 4, 'A', 'est_a'),
            ...buildRosterDocs(10, 4, 'B', 'est_b'),
          ],
        };
      }
      if (targetPath === 'usuarios/doc_2/estudiantes-docentes') {
        return {
          empty: false,
          docs: [
            // Incluye un estudiante repetido (est_a_1) para validar deduplicación y 15 adicionales en B (total B = 25)
            ...buildRosterDocs(1, 4, 'A', 'est_a'),
            ...buildRosterDocs(15, 4, 'B', 'est_b2'),
          ],
        };
      }
      return { empty: true, docs: [] };
    });

    mockHttpsCallable.mockReturnValue(async () => ({
      data: {
        success: true,
        cached: false,
        totalEstudiantes: 31,
        buckets: [
          {
            seccion: 'A',
            count: 16,
            sumPuntaje: 272,
            satCount: 10,
            nivelCounts: { Satisfactorio: 10, Proceso: 6 },
          },
          {
            seccion: 'B',
            count: 15,
            sumPuntaje: 210,
            satCount: 5,
            nivelCounts: { Satisfactorio: 5, Proceso: 10 },
          },
        ],
      },
    }));

    render(<DirectorMatrizFoda role="director" />);

    expect(await screen.findByText('4°')).toBeInTheDocument();

    const secACounts = await screen.findByTestId(
      'dir-sec-counts-4_1__PROMEDIO_GRADO-A'
    );
    await waitFor(() => {
      expect(secACounts).toHaveTextContent('Evaluados: 16');
      expect(secACounts).toHaveTextContent('Estudiantes: 20');
    });

    const secBCounts = screen.getByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-B');
    expect(secBCounts).toHaveTextContent('Evaluados: 15');
    expect(secBCounts).toHaveTextContent('Estudiantes: 25');

    const secPCounts = screen.getByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-Proy');
    expect(secPCounts).toHaveTextContent('Evaluados: 31');
    expect(secPCounts).toHaveTextContent('Estudiantes: 45');

    // Ingresar N° = 12 en A (12/20 = 60%) y N° = 15 en B (15/25 = 60%)
    const metaNAInput = screen.getByLabelText(/meta n° 2027 4° a inicio/i);
    const metaPctAInput = screen.getByLabelText(/meta % 2027 4° a inicio/i);
    expect(metaPctAInput).toHaveAttribute('readonly');
    fireEvent.change(metaNAInput, { target: { value: '12' } });
    expect(metaPctAInput).toHaveValue('60%');
    fireEvent.change(metaPctAInput, { target: { value: '40' } });
    expect(metaPctAInput).toHaveValue('60%');

    const metaNBInput = screen.getByLabelText(/meta n° 2027 4° b inicio/i);
    const metaPctBInput = screen.getByLabelText(/meta % 2027 4° b inicio/i);
    expect(metaPctBInput).toHaveAttribute('readonly');
    fireEvent.change(metaNBInput, { target: { value: '15' } });
    expect(metaPctBInput).toHaveValue('60%');

    // La fila consolidada P calcula placeholders: N° = 27 y % = 60% (27/45)
    const metaNPInput = screen.getByLabelText(/meta n° institucional 2027 4° inicio/i);
    const metaPctPInput = screen.getByLabelText(/meta % institucional 2027 4° inicio/i);
    expect(metaPctPInput).toHaveAttribute('readonly');
    expect(metaNPInput).toHaveAttribute('placeholder', '27');
    expect(metaPctPInput).toHaveAttribute('placeholder', '60%');

    // Al editar N° directamente en P (36 / 45 = 80%), actualiza su % automáticamente y lo protege
    fireEvent.change(metaNPInput, { target: { value: '36' } });
    expect(metaPctPInput).toHaveValue('80%');
    fireEvent.change(metaPctPInput, { target: { value: '40' } });
    expect(metaPctPInput).toHaveValue('80%');

    // Al limpiar N° en A, se limpia su % automáticamente
    fireEvent.change(metaNAInput, { target: { value: '' } });
    expect(metaPctAInput).toHaveValue('');
  });

  it('permite colaboración en tiempo real entre Director y Sub-director vinculado, con Guardar en equipo y Enviar con modal de confirmación', async () => {
    const prevDni = mockCurrentUserData.dni;
    const prevRol = mockCurrentUserData.rol;
    mockCurrentUserData.dni = '33334444';
    mockCurrentUserData.rol = 2;
    (mockCurrentUserData as any).rolDirectivo = 2;
    (mockCurrentUserData as any).dniDirectorTitular = '11112222';
    (mockCurrentUserData as any).nombres = 'Elena';
    (mockCurrentUserData as any).apellidos = 'Torres Rojas';

    let ieDraftListener: ((snap: any) => void) | null = null;
    mockOnSnapshot.mockImplementation((ref: any, cb: (snap: any) => void) => {
      if (ref?.path === 'gestion-estrategica-foda-borradores/11112222_camp_1_2026') {
        ieDraftListener = cb;
      }
      cb({ exists: () => false, data: () => ({}) });
      return jest.fn();
    });

    try {
      render(<DirectorMatrizFoda role="director" />);
      expect(await screen.findByText('4°')).toBeInTheDocument();

      // Verifica que consulta el resumen usando el DNI del Director titular (11112222)
      expect(mockHttpsCallable).toHaveBeenCalled();

      // 1. Sub-director edita Fortalezas y guarda en el borrador compartido de la IE
      fireEvent.change(screen.getByPlaceholderText('Fortalezas internas...'), {
        target: { value: 'Docentes comprometidos con la mejora' },
      });
      fireEvent.click(
        screen.getByRole('button', { name: /guardar cambios en el borrador del equipo/i })
      );

      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.objectContaining({
            path: 'gestion-estrategica-foda-borradores/11112222_camp_1_2026',
          }),
          expect.objectContaining({
            fodaDocId: '11112222_camp_1_2026',
            scopeTipo: 'ie',
            dniDirector: '11112222',
            version: 1,
            rows: {
              GLOBAL_CAMPANA: {
                fortalezas: 'Docentes comprometidos con la mejora',
              },
            },
            lastEditMeta: expect.objectContaining({
              autorDni: '33334444',
            }),
          }),
          { merge: true }
        );
      });

      // No se publicó versión definitiva todavía
      expect(mockSetDoc).not.toHaveBeenCalledWith(
        expect.objectContaining({ path: 'gestion-estrategica-foda/11112222_camp_1_2026' }),
        expect.anything(),
        expect.anything()
      );

      // 2. Simular que el Director titular (11112222) guarda Objetivo en tiempo real
      await act(async () => {
        ieDraftListener?.({
          exists: () => true,
          metadata: { hasPendingWrites: false },
          data: () => ({
            version: 2,
            scopeTipo: 'ie',
            dniDirector: '11112222',
            lastEditMeta: {
              autorDni: '11112222',
              autorNombre: 'Luis Mendoza Quispe',
              fechaIso: '2026-12-20T15:10:00.000Z',
            },
            fieldAuthors: {
              'GLOBAL_CAMPANA__FPATH__fortalezas': {
                autorDni: '33334444',
                autorNombre: 'Elena Torres Rojas',
                fechaIso: '2026-12-20T15:05:00.000Z',
              },
              'GLOBAL_CAMPANA__FPATH__objetivo': {
                autorDni: '11112222',
                autorNombre: 'Luis Mendoza Quispe',
                fechaIso: '2026-12-20T15:10:00.000Z',
              },
            },
            rows: {
              GLOBAL_CAMPANA: {
                fortalezas: 'Docentes comprometidos con la mejora',
                objetivo: 'Meta IE consensuada',
              },
            },
          }),
        });
      });

      expect(await screen.findByDisplayValue('Meta IE consensuada')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Docentes comprometidos con la mejora')).toBeInTheDocument();
      expect(screen.getByText('Luis Mendoza')).toBeInTheDocument();
      expect(screen.getByText(/borrador de equipo v2/i)).toBeInTheDocument();

      // 3. Sub-director presiona Enviar -> aparece modal de confirmación -> confirma -> publica versión definitiva v1 sin revisión
      fireEvent.click(screen.getByRole('button', { name: /enviar versión definitiva/i }));
      expect(await screen.findByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText(/confirmar envío definitivo/i)).toBeInTheDocument();
      expect(screen.getByText(/versión definitiva v1/i)).toBeInTheDocument();
      expect(screen.getByText(/elena torres rojas \(sub-director\)/i)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /confirmar y enviar/i }));

      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.objectContaining({
            path: 'gestion-estrategica-foda/11112222_camp_1_2026',
          }),
          expect.objectContaining({
            dniDirector: '11112222',
            rol: 'director',
            version: 1,
            lastChangeMeta: expect.objectContaining({
              autorDni: '33334444',
              autorRol: 'subdirector',
            }),
            rows: expect.objectContaining({
              GLOBAL_CAMPANA: expect.objectContaining({
                fortalezas: 'Docentes comprometidos con la mejora',
                objetivo: 'Meta IE consensuada',
              }),
            }),
          }),
          { merge: true }
        );
      });

      // La matriz sigue editable después de enviar la versión definitiva
      expect(await screen.findByText(/versión definitiva v1/i)).toBeInTheDocument();
      expect(screen.getByDisplayValue('Meta IE consensuada')).not.toBeDisabled();
    } finally {
      mockCurrentUserData.dni = prevDni;
      mockCurrentUserData.rol = prevRol;
      delete (mockCurrentUserData as any).rolDirectivo;
      delete (mockCurrentUserData as any).dniDirectorTitular;
      delete (mockCurrentUserData as any).nombres;
      delete (mockCurrentUserData as any).apellidos;
    }
  });

  it('refleja en solo lectura las proyecciones definitivas enviadas por docentes por sección y actualiza la suma institucional', async () => {
    let docenteQueryListener: ((snap: any) => void) | null = null;
    mockOnSnapshot.mockImplementation((ref: any, cb: (snap: any) => void) => {
      const isDocenteQuery =
        ref?.ref?.path === 'gestion-estrategica-foda' &&
        Array.isArray(ref?.constraints) &&
        ref.constraints.some((c: any) => c.field === 'rol' && c.value === 'docente');
      if (isDocenteQuery) {
        docenteQueryListener = cb;
        cb({
          docs: [
            {
              id: '55556666_camp_1_2026',
              data: () => ({
                rol: 'docente',
                dniDirector: '87654321',
                dniDocente: '55556666',
                campanaId: 'camp_1',
                year: 2026,
                version: 1,
                lastChangeMeta: {
                  autorDni: '55556666',
                  autorNombre: 'Ana Quispe Flores',
                  autorRol: 'docente',
                  tipo: 'edicion_directa',
                  fechaIso: '2026-12-20T15:00:00.000Z',
                },
                rows: {
                  '4_1__A': {
                    metasProximoAnio: {
                      0: { cantidad: '1', porcentaje: '50' },
                    },
                  },
                },
              }),
            },
          ],
        });
        return jest.fn();
      }
      cb({ exists: () => false, data: () => ({}) });
      return jest.fn();
    });

    render(<DirectorMatrizFoda role="director" />);
    expect(await screen.findByText('4°')).toBeInTheDocument();

    // Sección A · Hito 0 viene de versión definitiva del docente -> solo lectura
    const secAInicioInput = screen.getByLabelText(/meta n° 2027 4° a inicio/i);
    expect(secAInicioInput).toHaveValue(1);
    expect(secAInicioInput).toHaveAttribute('readonly');
    expect(secAInicioInput).toHaveAttribute('aria-readonly', 'true');
    expect(secAInicioInput).toHaveAttribute('data-docente-reflected', 'true');
    expect(secAInicioInput.getAttribute('title')).toMatch(/Ana Quispe Flores/i);

    // Badge en columna Sección indicando proyección enviada por Docente
    const docBadge = screen.getByTestId('dir-sec-docente-badge-4_1__PROMEDIO_GRADO-A');
    expect(docBadge).toHaveTextContent('Docente');
    expect(docBadge.getAttribute('title')).toMatch(/Ana Quispe Flores/i);

    // Intentar modificar la celda bloqueada no altera el valor
    fireEvent.change(secAInicioInput, { target: { value: '9' } });
    expect(secAInicioInput).toHaveValue(1);

    // Sección B · Hito 0 no tiene envío docente -> sigue editable
    const secBInicioInput = screen.getByLabelText(/meta n° 2027 4° b inicio/i);
    expect(secBInicioInput).not.toHaveAttribute('readonly');
    fireEvent.change(secBInicioInput, { target: { value: '2' } });
    expect(secBInicioInput).toHaveValue(2);

    // El placeholder consolidado institucional suma la proyección docente (1) + la del director (2) = 3
    const instInicioInput = screen.getByLabelText(/meta n° institucional 2027 4° inicio/i);
    expect(instInicioInput).toHaveAttribute('placeholder', '3');

    // Actualización en tiempo real: el docente envía un nuevo valor (2) y se refleja inmediatamente
    await act(async () => {
      docenteQueryListener?.({
        docs: [
          {
            id: '55556666_camp_1_2026',
            data: () => ({
              rol: 'docente',
              dniDirector: '87654321',
              dniDocente: '55556666',
              campanaId: 'camp_1',
              year: 2026,
              version: 2,
              lastChangeMeta: {
                autorDni: '55556666',
                autorNombre: 'Ana Quispe Flores',
                autorRol: 'docente',
                tipo: 'edicion_directa',
                fechaIso: '2026-12-20T16:30:00.000Z',
              },
              rows: {
                '4_1__A': {
                  metasProximoAnio: {
                    0: { cantidad: '2', porcentaje: '100' },
                  },
                },
              },
            }),
          },
        ],
      });
    });

    expect(screen.getByLabelText(/meta n° 2027 4° a inicio/i)).toHaveValue(2);
    expect(screen.getByLabelText(/meta n° institucional 2027 4° inicio/i)).toHaveAttribute(
      'placeholder',
      '4'
    );
  });
});

describe('DirectorMatrizFoda (role="especialista")', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    (mockCurrentUserData as any).region = 1;
    (mockCurrentUserData as any).rol = 1;

    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (ref.path === 'evaluaciones/eval_1') {
        return {
          exists: () => true,
          data: () => ({
            nombre: 'Evaluación Matemática 4°',
            grado: 4,
            categoria: 1,
            mesDelExamen: 3,
            añoDelExamen: '2026',
            nivelYPuntaje: [
              { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
              { nivel: 'Proceso', min: 11, max: 15, color: 'nivelEnProceso' },
              { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    mockGetDocs.mockImplementation(async (target: any) => {
      const targetPath = target?.path || target?.ref?.path || '';
      if (targetPath === 'caracteristica-curricular') {
        return {
          docs: [
            { id: '1', data: () => ({ id: 1, name: 'Polidocente' }) },
            { id: '2', data: () => ({ id: 2, name: 'Multigrado' }) },
            { id: '3', data: () => ({ id: 3, name: 'Unidocente' }) },
          ],
        };
      }
      if (targetPath === 'evaluaciones/eval_1/estudiantes-evaluados/2026/3') {
        return {
          docs: [
            // Alumno con distrito + característica numérica directa
            {
              id: 'est_1',
              data: () => ({
                region: 1,
                seccion: 'A',
                puntaje: 18,
                distrito: 'Tacna',
                caracteristicaCurricular: 1,
                dniDirector: 'dir_1',
              }),
            },
            // Alumno sin distrito ni característica -> se completa desde perfil usuarios/dir_2
            {
              id: 'est_2',
              data: () => ({
                region: 1,
                seccion: 'B',
                puntaje: 17,
                dniDirector: 'dir_2',
              }),
            },
            // Alumno cuyo director tampoco tiene distrito ni característica -> "Sin especificar"
            {
              id: 'est_3',
              data: () => ({
                region: 1,
                seccion: 'B',
                puntaje: 10,
                dniDirector: 'dir_3',
              }),
            },
          ],
        };
      }
      if (targetPath === 'usuarios') {
        return {
          docs: [
            {
              id: 'dir_2',
              data: () => ({
                dni: 'dir_2',
                distrito: 'Pocollay',
                caracteristicaCurricular: '2',
              }),
            },
            {
              id: 'dir_3',
              data: () => ({
                dni: 'dir_3',
                distrito: '',
                caracteristicaCurricular: '',
              }),
            },
          ],
        };
      }
      return { docs: [] };
    });

    mockHttpsCallable.mockReturnValue(async () => ({
      data: {
        success: true,
        cached: false,
        totalEstudiantes: 3,
        buckets: [
          {
            seccion: 'A',
            distrito: 'Tacna',
            caracteristica: 'Polidocente',
            count: 1,
            sumPuntaje: 18,
            satCount: 1,
            nivelCounts: { Satisfactorio: 1 },
          },
          {
            seccion: 'B',
            distrito: 'Pocollay',
            caracteristica: 'Multigrado',
            count: 1,
            sumPuntaje: 17,
            satCount: 1,
            nivelCounts: { Satisfactorio: 1 },
          },
          {
            seccion: 'B',
            distrito: 'Sin especificar',
            caracteristica: 'Sin especificar',
            count: 1,
            sumPuntaje: 10,
            satCount: 0,
            nivelCounts: { 'En Inicio': 1 },
          },
        ],
      },
    }));

    mockSetDoc.mockResolvedValue(undefined);
  });

  afterEach(() => {
    delete (mockCurrentUserData as any).region;
    (mockCurrentUserData as any).rol = 3;
  });

  it('consolida UGEL por grado, resuelve metadatos faltantes, filtra por característica/distrito, articula CAME parcial y guarda Proy.', async () => {
    render(<DirectorMatrizFoda role="especialista" />);

    expect(await screen.findByText('4°')).toBeInTheDocument();
    // Sin desglose por sección en grado consolidado
    expect(screen.queryByText('4° A')).not.toBeInTheDocument();

    // Solo muestra consolidado por grado (sin columna Sección ni subfilas A/B)
    expect(screen.queryByText('Proy.')).not.toBeInTheDocument();
    expect(screen.getByText('UGEL 2026 (4°)')).toBeInTheDocument();
    expect(screen.getByText('UGEL 2027 (5°)')).toBeInTheDocument();
    expect(screen.getByText('Proyección por grado / UGEL')).toBeInTheDocument();
    expect(screen.queryByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-A')).not.toBeInTheDocument();
    expect(screen.queryByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-B')).not.toBeInTheDocument();
    expect(screen.getByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-Proy')).toHaveTextContent(
      'Evaluados: 3'
    );

    // Pestaña Matriz CAME existe y en General se muestra columna Matriz CAME Puente con sus subcabeceras
    expect(screen.getByRole('tab', { name: /matriz came/i })).toBeInTheDocument();
    expect(screen.getByText(/matriz came puente/i)).toBeInTheDocument();
    const cameSubheaderGeneral = screen.getByTestId('came-subheader-row');
    expect(within(cameSubheaderGeneral).getByText('Eje CAME')).toBeInTheDocument();
    expect(within(cameSubheaderGeneral).getByText('Insumos que articula')).toBeInTheDocument();
    expect(within(cameSubheaderGeneral).getByText('Estrategias institucionales')).toBeInTheDocument();
    expect(within(cameSubheaderGeneral).getByText('Acción estratégica')).toBeInTheDocument();

    // Verificar opciones resueltas en los filtros custom (Polidocente, Multigrado, Sin especificar, Pocollay, Tacna)
    const carFilterBtn = screen.getByRole('button', { name: /característica:/i });
    fireEvent.click(carFilterBtn);
    expect(screen.getByRole('option', { name: 'Polidocente' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Multigrado' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Sin especificar' })).toBeInTheDocument();

    // Filtrar por Multigrado (dir_2 resuelto desde usuarios) -> consolidado del grado baja de 3 a 1 evaluado
    fireEvent.click(screen.getByRole('option', { name: 'Multigrado' }));
    expect(screen.getByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-Proy')).toHaveTextContent(
      'Evaluados: 1'
    );

    // Volver a Todas las características y probar filtro por Distrito "Sin especificar"
    fireEvent.click(screen.getByRole('button', { name: /característica:/i }));
    fireEvent.click(screen.getByRole('option', { name: 'Todas las características' }));

    const distFilterBtn = screen.getByRole('button', { name: /distrito:/i });
    fireEvent.click(distFilterBtn);
    expect(screen.getByRole('option', { name: 'Tacna' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Pocollay' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Sin especificar' })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('option', { name: 'Sin especificar' }));
    expect(screen.getByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-Proy')).toHaveTextContent(
      'Evaluados: 1'
    );

    // Resetear distrito a todos (3 evaluados en grado) y verificar cálculo automático de % al ingresar N° = 1 -> 33%
    fireEvent.click(screen.getByRole('button', { name: /distrito:/i }));
    fireEvent.click(screen.getByRole('option', { name: /todos los distritos/i }));
    fireEvent.change(screen.getByLabelText(/meta n° institucional 2027 4° inicio/i), {
      target: { value: '1' },
    });
    const espPctInput = screen.getByLabelText(/meta % institucional 2027 4° inicio/i);
    expect(espPctInput).toHaveAttribute('readonly');
    expect(espPctInput).toHaveValue('33%');
    // Limpiar para no afectar el envío posterior de propuesta CAME/FODA
    fireEvent.change(screen.getByLabelText(/meta n° institucional 2027 4° inicio/i), {
      target: { value: '' },
    });

    // Llenar SOLO Debilidades en FODA (llenado parcial) y verificar que Matriz CAME lo articula en vivo
    fireEvent.change(screen.getByPlaceholderText('Debilidades internas...'), {
      target: { value: 'Bajo dominio en resolución de problemas' },
    });

    // Cambiar a la pestaña Matriz CAME para verificar la articulación parcial, subcabeceras y editar estrategia
    fireEvent.click(screen.getByRole('tab', { name: /matriz came/i }));
    const cameSubheaderTab = screen.getByTestId('came-subheader-row');
    expect(within(cameSubheaderTab).getByText('Estrategias institucionales')).toBeInTheDocument();
    expect(within(cameSubheaderTab).getByText('Acción estratégica')).toBeInTheDocument();
    expect(screen.getByText(/Debilidades \(FODA\):/i)).toBeInTheDocument();
    expect(screen.getAllByText('Bajo dominio en resolución de problemas').length).toBeGreaterThanOrEqual(1);

    const strategyInput = screen.getByLabelText(/campaña completa.*came.*corregir.*estrategias/i);
    fireEvent.change(strategyInput, {
      target: { value: 'Plan UGEL de acompañamiento en resolución de problemas' },
    });

    fireEvent.click(screen.getByRole('button', { name: /enviar cambios a revisión \(drep\)/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: expect.stringMatching(/^gestion-estrategica-foda-propuestas\/ugel_1_camp_1_2026_87654321_/),
        }),
        expect.objectContaining({
          fodaDocId: 'ugel_1_camp_1_2026',
          ugelId: '1',
          ugelNombre: 'UGEL Puno',
          autorDni: '87654321',
          autorRol: 'especialista',
          estado: 'pendiente',
          changes: expect.arrayContaining([
            expect.objectContaining({
              rowKey: '__AREA_FODA__1',
              fieldLabel: 'FODA → Debilidades',
              afterText: 'Bajo dominio en resolución de problemas',
            }),
            expect.objectContaining({
              rowKey: 'GLOBAL_CAMPANA',
              fieldLabel: 'Matriz CAME → Corregir (Estrategias)',
              afterText: 'Plan UGEL de acompañamiento en resolución de problemas',
            }),
          ]),
        })
      );
    });

    // El especialista no escribe directo al documento oficial de la UGEL
    expect(mockSetDoc).not.toHaveBeenCalledWith(
      expect.objectContaining({ path: 'gestion-estrategica-foda/ugel_1_camp_1_2026' }),
      expect.anything(),
      expect.anything()
    );

    // Puede abrir su modal de Envíos y ver su propuesta pendiente con DNI/UGEL
    fireEvent.click(screen.getByRole('button', { name: /envíos/i }));
    expect(await screen.findByText(/envíos a revisión — ugel puno/i)).toBeInTheDocument();
    expect(screen.getByText(/pendiente de revisión drep/i)).toBeInTheDocument();
  });

  it('sincroniza en tiempo real los cambios publicados por DREP en la UGEL sin pisar borradores locales', async () => {
    let docSnapshotListener: ((snap: any) => void) | null = null;
    mockOnSnapshot.mockImplementation((ref: any, cb: (snap: any) => void) => {
      if (ref?.path === 'gestion-estrategica-foda/ugel_1_camp_1_2026') {
        docSnapshotListener = cb;
      }
      cb({ exists: () => false, data: () => ({}) });
      return jest.fn();
    });

    render(<DirectorMatrizFoda role="especialista" />);
    expect(await screen.findByText('4°')).toBeInTheDocument();

    // Especialista empieza a escribir localmente en Debilidades
    const debilidadesInput = screen.getByPlaceholderText('Debilidades internas...');
    fireEvent.change(debilidadesInput, {
      target: { value: 'Borrador local del especialista' },
    });

    // Mientras tanto, el DREP guarda/publica un Objetivo en tiempo real para esa UGEL
    await act(async () => {
      docSnapshotListener?.({
        exists: () => true,
        metadata: { hasPendingWrites: false },
        data: () => ({
          version: 2,
          lastChangeMeta: {
            autorDni: '99999999',
            autorNombre: 'DREP Puno',
            autorRol: 'admin',
            tipo: 'edicion_directa',
            fechaIso: '2026-12-12T16:50:00.000Z',
          },
          rows: {
            '4_1__PROMEDIO_GRADO': {
              objetivo: 'Objetivo oficial publicado en vivo por DREP',
            },
          },
        }),
      });
    });

    // El especialista ve el nuevo objetivo oficial al instante y conserva su borrador en Debilidades
    expect(
      await screen.findByDisplayValue('Objetivo oficial publicado en vivo por DREP')
    ).toBeInTheDocument();
    expect(screen.getByDisplayValue('Borrador local del especialista')).toBeInTheDocument();
    expect(screen.getByText('Versión oficial v2')).toBeInTheDocument();

    // Si la versión fue aprobada por un administrador, muestra el rol y oculta el nombre completo
    await act(async () => {
      docSnapshotListener?.({
        exists: () => true,
        metadata: { hasPendingWrites: false },
        data: () => ({
          version: 3,
          lastChangeMeta: {
            autorDni: '01316160',
            autorNombre: 'Marino Agustin HUANCA MAMANI',
            autorRol: 'especialista',
            aprobadoPorDni: '99999999',
            aprobadoPorNombre: 'Franco Ernesto Condori Huaraya',
            tipo: 'aprobacion',
            fechaIso: '2026-12-20T14:54:00.000Z',
          },
          rows: {
            '4_1__PROMEDIO_GRADO': {
              objetivo: 'Objetivo oficial publicado en vivo por DREP',
            },
          },
        }),
      });
    });

    expect(await screen.findByText(/Aprobado por Administrador/i)).toBeInTheDocument();
    expect(screen.queryByText(/Franco Ernesto Condori Huaraya/i)).not.toBeInTheDocument();
  });

  it('permite guardar cambios en el borrador compartido del equipo, muestra autor y luego enviarlos a revisión sin bloquear', async () => {
    let teamDraftListener: ((snap: any) => void) | null = null;
    mockOnSnapshot.mockImplementation((ref: any, cb: (snap: any) => void) => {
      if (ref?.path === 'gestion-estrategica-foda-borradores/ugel_1_camp_1_2026') {
        teamDraftListener = cb;
      }
      cb({ exists: () => false, data: () => ({}) });
      return jest.fn();
    });

    render(<DirectorMatrizFoda role="especialista" />);
    expect(await screen.findByText('4°')).toBeInTheDocument();

    // 1. Editar Debilidades y hacer clic en el botón "Guardar" del equipo
    fireEvent.change(screen.getByPlaceholderText('Debilidades internas...'), {
      target: { value: 'Avance colaborativo UGEL en debilidades' },
    });

    fireEvent.click(
      screen.getByRole('button', { name: /guardar cambios en el borrador del equipo/i })
    );

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'gestion-estrategica-foda-borradores/ugel_1_camp_1_2026',
        }),
        expect.objectContaining({
          fodaDocId: 'ugel_1_camp_1_2026',
          ugelId: '1',
          campanaId: 'camp_1',
          version: 1,
          rows: {
            __AREA_FODA__1: {
              debilidades: 'Avance colaborativo UGEL en debilidades',
            },
          },
          lastEditMeta: expect.objectContaining({
            autorDni: '87654321',
          }),
        }),
        { merge: true }
      );
    });

    // No tocó la matriz oficial ni creó propuesta todavía
    expect(mockSetDoc).not.toHaveBeenCalledWith(
      expect.objectContaining({ path: 'gestion-estrategica-foda/ugel_1_camp_1_2026' }),
      expect.anything(),
      expect.anything()
    );
    expect(mockSetDoc).not.toHaveBeenCalledWith(
      expect.objectContaining({
        path: expect.stringMatching(/^gestion-estrategica-foda-propuestas\//),
      }),
      expect.anything()
    );

    // Banner y badge reflejan borrador de equipo y cambio listo para enviar
    expect(await screen.findByText(/borrador de equipo v1/i)).toBeInTheDocument();
    expect(screen.getByText(/guardado en equipo \(1 cambio listo para enviar\)/i)).toBeInTheDocument();

    // 2. Simular que otro especialista de la misma UGEL guarda Fortalezas en tiempo real
    await act(async () => {
      teamDraftListener?.({
        exists: () => true,
        metadata: { hasPendingWrites: false },
        data: () => ({
          version: 2,
          lastEditMeta: {
            autorDni: '55555555',
            autorNombre: 'Carlos Quispe Mamani',
            fechaIso: '2026-12-20T14:15:00.000Z',
          },
          fieldAuthors: {
            '__AREA_FODA__1__FPATH__debilidades': {
              autorDni: '87654321',
              autorNombre: 'Especialista Uno',
              fechaIso: '2026-12-20T14:10:00.000Z',
            },
            '__AREA_FODA__1__FPATH__fortalezas': {
              autorDni: '55555555',
              autorNombre: 'Carlos Quispe Mamani',
              fechaIso: '2026-12-20T14:15:00.000Z',
            },
          },
          rows: {
            __AREA_FODA__1: {
              debilidades: 'Avance colaborativo UGEL en debilidades',
              fortalezas: 'Fortaleza aportada por Carlos',
            },
          },
        }),
      });
    });

    expect(await screen.findByDisplayValue('Fortaleza aportada por Carlos')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Avance colaborativo UGEL en debilidades')).toBeInTheDocument();
    expect(screen.getByText(/borrador de equipo v2/i)).toBeInTheDocument();
    expect(screen.getByText('Carlos Quispe')).toBeInTheDocument();

    // 3. Enviar a revisión DREP después de haber guardado: incluye ambos cambios acumulados
    fireEvent.click(screen.getByRole('button', { name: /enviar cambios a revisión \(drep\)/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: expect.stringMatching(/^gestion-estrategica-foda-propuestas\/ugel_1_camp_1_2026_87654321_/),
        }),
        expect.objectContaining({
          fodaDocId: 'ugel_1_camp_1_2026',
          estado: 'pendiente',
          changes: expect.arrayContaining([
            expect.objectContaining({
              rowKey: '__AREA_FODA__1',
              afterText: 'Avance colaborativo UGEL en debilidades',
            }),
            expect.objectContaining({
              rowKey: '__AREA_FODA__1',
              afterText: 'Fortaleza aportada por Carlos',
            }),
          ]),
        })
      );
    });

    // Sigue editable sin bloqueos y conserva el avance en pantalla
    const debInputAfterSend = screen.getByDisplayValue('Avance colaborativo UGEL en debilidades');
    expect(debInputAfterSend).not.toBeDisabled();
    expect(screen.getByDisplayValue('Fortaleza aportada por Carlos')).toBeInTheDocument();

    // 4. Cancelar el envío pendiente desde la barra superior para rectificar
    mockDeleteDoc.mockResolvedValue(undefined);
    const cancelBannerBtn = await screen.findByRole('button', {
      name: /cancelar envío pendiente/i,
    });
    fireEvent.click(cancelBannerBtn);
    expect(
      screen.getByText(/¿cancelar tu envío pendiente para rectificar\?/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /sí, cancelar/i }));

    await waitFor(() => {
      expect(mockDeleteDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: expect.stringMatching(/^gestion-estrategica-foda-propuestas\/ugel_1_camp_1_2026_87654321_/),
        })
      );
    });

    // Los cambios siguen intactos en pantalla para que el equipo pueda rectificarlos
    expect(screen.getByDisplayValue('Avance colaborativo UGEL en debilidades')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Fortaleza aportada por Carlos')).toBeInTheDocument();
  });

  it('consulta getPadronEstudiantesTerritorial en Especialista, muestra Estudiantes + Evaluados y autocalcula % al filtrar', async () => {
    mockHttpsCallable.mockImplementation((_fn: any, name: string) => {
      if (name === 'getReporteEspecialista') {
        return async () => ({
          data: {
            success: true,
            cached: false,
            totalEstudiantes: 3,
            buckets: [
              {
                seccion: 'A',
                distrito: 'Tacna',
                caracteristica: 'Polidocente',
                count: 1,
                sumPuntaje: 18,
                satCount: 1,
                nivelCounts: { Satisfactorio: 1 },
              },
              {
                seccion: 'B',
                distrito: 'Pocollay',
                caracteristica: 'Multigrado',
                count: 1,
                sumPuntaje: 17,
                satCount: 1,
                nivelCounts: { Satisfactorio: 1 },
              },
              {
                seccion: 'B',
                distrito: 'Sin especificar',
                caracteristica: 'Sin especificar',
                count: 1,
                sumPuntaje: 10,
                satCount: 0,
                nivelCounts: { 'En Inicio': 1 },
              },
            ],
          },
        });
      }
      if (name === 'getPadronEstudiantesTerritorial') {
        return async () => ({
          data: {
            success: true,
            cached: true,
            totalEstudiantes: 30,
            buckets: [
              {
                regionId: '1',
                grado: 4,
                seccion: 'A',
                distrito: 'Tacna',
                caracteristica: 'Polidocente',
                count: 10,
              },
              {
                regionId: '1',
                grado: 4,
                seccion: 'B',
                distrito: 'Pocollay',
                caracteristica: 'Multigrado',
                count: 12,
              },
              {
                regionId: '1',
                grado: 4,
                seccion: 'B',
                distrito: 'Sin especificar',
                caracteristica: 'Sin especificar',
                count: 8,
              },
            ],
          },
        });
      }
      return async () => ({ data: { success: false } });
    });

    render(<DirectorMatrizFoda role="especialista" />);
    expect(await screen.findByText('4°')).toBeInTheDocument();

    expect(screen.queryByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-A')).not.toBeInTheDocument();
    expect(screen.queryByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-B')).not.toBeInTheDocument();

    const proyCounts = await screen.findByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-Proy');
    await waitFor(() => {
      expect(proyCounts).toHaveTextContent('Evaluados: 3');
      expect(proyCounts).toHaveTextContent('Estudiantes: 30');
    });

    // Ingresar N° = 15 en consolidado del grado (15 / 30 estudiantes = 50%)
    fireEvent.change(screen.getByLabelText(/meta n° institucional 2027 4° inicio/i), {
      target: { value: '15' },
    });
    expect(screen.getByLabelText(/meta % institucional 2027 4° inicio/i)).toHaveValue('50%');

    // Filtrar por Multigrado -> grado pasa a tener Estudiantes: 12 y Evaluados: 1
    fireEvent.click(screen.getByRole('button', { name: /característica:/i }));
    fireEvent.click(screen.getByRole('option', { name: 'Multigrado' }));
    expect(screen.getByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-Proy')).toHaveTextContent(
      'Evaluados: 1'
    );
    expect(screen.getByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-Proy')).toHaveTextContent(
      'Estudiantes: 12'
    );
    // Con el filtro activo (12 estudiantes en Multigrado), ingresar N° = 6 -> 50%
    fireEvent.change(screen.getByLabelText(/meta n° institucional 2027 4° inicio/i), {
      target: { value: '6' },
    });
    expect(screen.getByLabelText(/meta % institucional 2027 4° inicio/i)).toHaveValue('50%');
  });
});

describe('DirectorMatrizFoda (role="admin" - DREP Regional)', () => {
  const callableSpy = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    window.localStorage.clear();
    (mockCurrentUserData as any).rol = 4;

    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (ref.path === 'evaluaciones/eval_1') {
        return {
          exists: () => true,
          data: () => ({
            nombre: 'Evaluación Matemática 4°',
            grado: 4,
            categoria: 1,
            mesDelExamen: 3,
            añoDelExamen: '2026',
            nivelYPuntaje: [
              { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
              { nivel: 'Proceso', min: 11, max: 15, color: 'nivelEnProceso' },
              { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    mockGetDocs.mockImplementation(async (target: any) => {
      const targetPath = target?.path || target?.ref?.path || '';
      if (targetPath === 'caracteristica-curricular') {
        return {
          docs: [
            { id: '1', data: () => ({ id: 1, name: 'Polidocente' }) },
            { id: '2', data: () => ({ id: 2, name: 'Multigrado' }) },
          ],
        };
      }
      return { docs: [] };
    });

    callableSpy.mockResolvedValue({
      data: {
        success: true,
        cached: true,
        totalEstudiantes: 3,
        buckets: [
          {
            regionId: '1',
            seccion: 'A',
            distrito: 'Puno',
            caracteristica: 'Polidocente',
            count: 1,
            sumPuntaje: 18,
            satCount: 1,
            nivelCounts: { Satisfactorio: 1 },
          },
          {
            regionId: '2',
            seccion: 'B',
            distrito: 'Juliaca',
            caracteristica: 'Multigrado',
            count: 2,
            sumPuntaje: 28,
            satCount: 1,
            nivelCounts: { Satisfactorio: 1, Proceso: 1 },
          },
        ],
      },
    });
    mockHttpsCallable.mockImplementation((_fn: any, name: string) => {
      if (name === 'getReporteEspecialista') return callableSpy;
      return async () => ({ data: { success: true, buckets: [] } });
    });
    mockSetDoc.mockResolvedValue(undefined);
  });

  afterEach(() => {
    (mockCurrentUserData as any).rol = 3;
  });

  it('permite a DREP ver Todas las áreas tanto en una UGEL específica como en Regional (Todas las UGELs) y filtrar en memoria sin llamadas extra', async () => {
    render(<DirectorMatrizFoda role="admin" />);

    // Al entrar: NO debe llamar a getReporteEspecialista; pide elegir UGEL o Regional
    expect(
      await screen.findByText(/selecciona una ugel o regional para comenzar/i)
    ).toBeInTheDocument();
    expect(callableSpy).not.toHaveBeenCalled();
    expect(mockGetDocs).not.toHaveBeenCalled();

    // En estado inicial, Área muestra Todas las áreas y UGEL está habilitado
    expect(screen.getByRole('button', { name: /área: todas las áreas/i })).toBeInTheDocument();
    const ugelBtn = screen.getByRole('button', {
      name: /ugel: selecciona ugel o regional/i,
    });
    expect(ugelBtn).not.toBeDisabled();

    // Paso A: Elegir UGEL puntual ("San Román") manteniendo "Todas las áreas" -> consulta region='2' directo sin bloquear por área
    fireEvent.click(ugelBtn);
    fireEvent.click(screen.getByRole('option', { name: 'San Román' }));

    expect(await screen.findByText('UGEL San Román 2026 (4°)')).toBeInTheDocument();
    expect(callableSpy).toHaveBeenCalledTimes(1);
    expect(callableSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        idEvaluacion: 'eval_1',
        region: '2',
      })
    );

    // Paso B: Cambiar a "Regional (Todas las UGELs)" manteniendo "Todas las áreas" -> carga directo en modo Regional
    fireEvent.click(screen.getByRole('button', { name: /ugel: san román/i }));
    fireEvent.click(screen.getByRole('option', { name: /regional \(todas las ugels\)/i }));

    expect(await screen.findByText('Proyección por grado / Regional')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /área: todas las áreas/i })).toBeInTheDocument();
    expect(callableSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        idEvaluacion: 'eval_1',
        region: 'all',
      })
    );
    expect(screen.getByText('Regional 2026 (4°)')).toBeInTheDocument();
    expect(screen.getByText('Regional 2027 (5°)')).toBeInTheDocument();
    expect(screen.queryByText('Proy.')).not.toBeInTheDocument();
    expect(screen.getByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-Proy')).toHaveTextContent(
      'Evaluados: 3'
    );

    // Al volver a filtrar por UGEL San Román teniendo Regional "all" cacheado -> filtra en memoria (0 llamadas nuevas)
    const callsBeforeSwitch = callableSpy.mock.calls.length;
    fireEvent.click(screen.getByRole('button', { name: /ugel: regional/i }));
    fireEvent.click(screen.getByRole('option', { name: 'San Román' }));

    expect(await screen.findByText('UGEL San Román 2026 (4°)')).toBeInTheDocument();
    expect(callableSpy).toHaveBeenCalledTimes(callsBeforeSwitch);
    expect(screen.getByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-Proy')).toHaveTextContent(
      'Evaluados: 2'
    );

    // Volver a Regional y guardar matriz propia DREP
    fireEvent.click(screen.getByRole('button', { name: /ugel: san román/i }));
    fireEvent.click(screen.getByRole('option', { name: /regional \(todas las ugels\)/i }));
    expect(await screen.findByText('Regional 2026 (4°)')).toBeInTheDocument();

    fireEvent.change(screen.getByPlaceholderText(/escribe el objetivo de aprendizaje/i), {
      target: { value: 'OE Regional: Elevar el nivel satisfactorio en toda la región Puno' },
    });

    fireEvent.click(screen.getByRole('button', { name: /guardar matriz foda/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'gestion-estrategica-foda/drep_regional_camp_1_2026',
        }),
        expect.objectContaining({
          dniDirector: '87654321',
          rol: 'admin',
          ugelId: 'all',
          rows: {
            GLOBAL_CAMPANA: expect.objectContaining({
              objetivo: 'OE Regional: Elevar el nivel satisfactorio en toda la región Puno',
            }),
          },
        }),
        { merge: true }
      );
    });
  });

  it('permite al DREP/Admin revisar, aprobar, rechazar (motivo opcional), restaurar historial y eliminar datos por UGEL', async () => {
    const propuestaPendienteA = {
      id: 'prop_1',
      fodaDocId: 'ugel_2_camp_1_2026',
      ugelId: '2',
      ugelNombre: 'UGEL San Román',
      campanaId: 'camp_1',
      campanaNombre: 'Campaña Diagnóstica',
      year: 2026,
      autorDni: '44556677',
      autorNombre: 'Carlos Quispe Flores',
      autorRol: 'especialista',
      createdAtIso: '2026-12-12T15:00:00.000Z',
      estado: 'pendiente',
      summary: '1 cambio en 1 fila',
      changes: [
        {
          rowKey: '4_1__PROMEDIO_GRADO',
          rowLabel: 'Área 1 · 4°',
          path: ['objetivo'],
          fieldLabel: 'Objetivo de Aprendizaje',
          beforeText: 'Objetivo oficial previo',
          afterText: 'Objetivo propuesto para UGEL San Román',
        },
      ],
    };

    const propuestaPendienteB = {
      ...propuestaPendienteA,
      id: 'prop_2',
      autorDni: '99887766',
      autorNombre: 'Ana Mamani Luque',
      createdAtIso: '2026-12-12T14:00:00.000Z',
      changes: [
        {
          rowKey: '4_1__PROMEDIO_GRADO',
          rowLabel: 'Área 1 · 4°',
          path: ['fortalezas'],
          fieldLabel: 'FODA → Fortalezas',
          beforeText: '',
          afterText: 'Propuesta a descartar',
        },
      ],
    };

    let currentUgelDocData: any = {
      version: 1,
      lastChangeMeta: {
        autorDni: '87654321',
        autorNombre: 'Admin DREP',
        autorRol: 'admin',
        tipo: 'edicion_directa',
        fechaIso: '2026-12-10T10:00:00.000Z',
      },
      rows: {
        '4_1__PROMEDIO_GRADO': {
          objetivo: 'Objetivo oficial previo',
        },
      },
    };

    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (ref.path === 'evaluaciones/eval_1') {
        return {
          exists: () => true,
          data: () => ({
            nombre: 'Evaluación Matemática 4°',
            grado: 4,
            categoria: 1,
            mesDelExamen: 3,
            añoDelExamen: '2026',
            nivelYPuntaje: [
              { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
              { nivel: 'Proceso', min: 11, max: 15, color: 'nivelEnProceso' },
              { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      if (ref.path === 'gestion-estrategica-foda/ugel_2_camp_1_2026') {
        return {
          exists: () => currentUgelDocData !== null,
          data: () => currentUgelDocData || {},
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    mockGetDocs.mockImplementation(async (target: any) => {
      const targetPath = target?.path || target?.ref?.path || '';
      if (targetPath === 'caracteristica-curricular') {
        return {
          docs: [
            { id: '1', data: () => ({ id: 1, name: 'Polidocente' }) },
            { id: '2', data: () => ({ id: 2, name: 'Multigrado' }) },
          ],
        };
      }
      if (targetPath === 'gestion-estrategica-foda-propuestas') {
        return {
          docs: [
            { id: 'prop_1', data: () => propuestaPendienteA },
            { id: 'prop_2', data: () => propuestaPendienteB },
          ],
        };
      }
      if (targetPath === 'gestion-estrategica-foda/ugel_2_camp_1_2026/historial') {
        return {
          docs: [
            {
              id: 'v1_123',
              data: () => ({
                id: 'v1_123',
                version: 1,
                fodaDocId: 'ugel_2_camp_1_2026',
                ugelId: '2',
                ugelNombre: 'UGEL San Román',
                campanaId: 'camp_1',
                campanaNombre: 'Campaña Diagnóstica',
                year: 2026,
                rows: {
                  '4_1__PROMEDIO_GRADO': {
                    objetivo: 'Objetivo oficial previo',
                  },
                },
                tipo: 'aprobacion',
                autorDni: '87654321',
                autorNombre: 'Admin DREP',
                aprobadoPorNombre: 'Admin DREP',
                createdAtIso: '2026-12-10T10:00:00.000Z',
                summary: 'Versión anterior estable',
              }),
            },
          ],
        };
      }
      return { docs: [] };
    });

    mockDeleteDoc.mockResolvedValue(undefined);

    render(<DirectorMatrizFoda role="admin" />);

    // Seleccionar Área 1 y UGEL San Román
    expect(
      await screen.findByText(/selecciona una ugel o regional para comenzar/i)
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /área: todas las áreas/i }));
    fireEvent.click(screen.getByRole('option', { name: 'Área 1' }));
    fireEvent.click(screen.getByRole('button', { name: /ugel: selecciona ugel o regional/i }));
    fireEvent.click(screen.getByRole('option', { name: 'San Román' }));

    expect(await screen.findByText('UGEL San Román 2026 (4°)')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Objetivo oficial previo')).toBeInTheDocument();

    // Abrir Revisiones DREP
    fireEvent.click(screen.getByRole('button', { name: /revisiones drep/i }));
    expect(
      await screen.findByText(/revisión de cambios de especialistas \(drep\)/i)
    ).toBeInTheDocument();
    expect(screen.getByText('Carlos Quispe Flores')).toBeInTheDocument();
    expect(screen.getByText('44556677')).toBeInTheDocument();
    expect(screen.getByText('Objetivo propuesto para UGEL San Román')).toBeInTheDocument();

    // Probar botón "Ver en matriz" -> cierra el modal, resalta la celda, abre el inspector comparativo y permite volver a Revisiones DREP
    fireEvent.click(screen.getByRole('button', { name: /ver en matriz/i }));
    expect(
      await screen.findByRole('complementary', {
        name: /inspector comparativo de cambio propuesto/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText(/propuesto por especialista/i)).toBeInTheDocument();
    expect(screen.getByText('Objetivo propuesto para UGEL San Román')).toBeInTheDocument();
    const targetCell = screen.getByDisplayValue('Objetivo oficial previo');
    expect(targetCell.className).toContain('ring-emerald-500');

    fireEvent.click(screen.getByRole('button', { name: /volver a revisiones drep/i }));
    expect(
      await screen.findByText(/revisión de cambios de especialistas \(drep\)/i)
    ).toBeInTheDocument();

    // Aprobar propuesta 1 -> respalda en historial, fusiona en ugel_2_camp_1_2026 y marca aprobada
    fireEvent.click(screen.getByRole('button', { name: /aceptar y publicar/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'gestion-estrategica-foda/ugel_2_camp_1_2026',
        }),
        expect.objectContaining({
          ugelId: '2',
          version: 2,
          rows: expect.objectContaining({
            '4_1__PROMEDIO_GRADO': expect.objectContaining({
              objetivo: 'Objetivo propuesto para UGEL San Román',
            }),
          }),
        }),
        { merge: true }
      );
    });

    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({
        path: expect.stringMatching(/^gestion-estrategica-foda\/ugel_2_camp_1_2026\/historial\//),
      }),
      expect.objectContaining({
        version: 1,
        tipo: 'aprobacion',
      })
    );

    expect(mockSetDoc).toHaveBeenCalledWith(
      expect.objectContaining({
        path: 'gestion-estrategica-foda-propuestas/prop_1',
      }),
      expect.objectContaining({
        estado: 'aprobada',
      }),
      { merge: true }
    );

    // Propuesta 2 (celda vacía "Fortalezas"): abrir "Ver en matriz" -> muestra vista previa inline "Propuesto" + inspector y rechazar directo sin motivo
    fireEvent.click(await screen.findByRole('button', { name: /ver en matriz/i }));
    expect(
      await screen.findByRole('complementary', {
        name: /inspector comparativo de cambio propuesto/i,
      })
    ).toBeInTheDocument();
    expect(screen.getByText('Propuesto')).toBeInTheDocument();
    expect(screen.getAllByText('Propuesta a descartar').length).toBeGreaterThanOrEqual(2);

    fireEvent.click(screen.getByRole('button', { name: /rechazar y descartar/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirmar descarte/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'gestion-estrategica-foda-propuestas/prop_2',
        }),
        expect.objectContaining({
          estado: 'rechazada',
          motivoRechazo: null,
        }),
        { merge: true }
      );
    });

    // Volver a la pestaña General y verificar que el nuevo objetivo publicado de la propuesta 1 se refleja en pantalla
    fireEvent.click(screen.getByRole('tab', { name: /general/i }));
    expect(screen.getByDisplayValue('Objetivo propuesto para UGEL San Román')).toBeInTheDocument();

    // Abrir Historial y restaurar la versión 1 anterior
    fireEvent.click(screen.getByRole('button', { name: /historial/i }));
    expect(await screen.findByText(/historial de versiones/i)).toBeInTheDocument();
    expect(screen.getByText('Versión 1')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /volver a esta versión/i }));
    fireEvent.click(screen.getByRole('button', { name: /confirmar restauración/i }));

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'gestion-estrategica-foda/ugel_2_camp_1_2026',
        }),
        expect.objectContaining({
          version: 3,
          rows: expect.objectContaining({
            '4_1__PROMEDIO_GRADO': expect.objectContaining({
              objetivo: 'Objetivo oficial previo',
            }),
          }),
        }),
        { merge: true }
      );
    });
    expect(screen.getByDisplayValue('Objetivo oficial previo')).toBeInTheDocument();

    // Eliminar datos guardados de la UGEL
    fireEvent.click(screen.getByRole('button', { name: /eliminar ugel/i }));
    expect(await screen.findByText(/eliminar datos de ugel san román/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /sí, eliminar datos/i }));

    await waitFor(() => {
      expect(mockDeleteDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'gestion-estrategica-foda/ugel_2_camp_1_2026',
        })
      );
    });
  });

  it('carga solo la última etapa al inicio y difiere etapas anteriores hasta abrir Hitos y Proyección (lazy)', async () => {
    const origEtapas = mockCampanas[0].grados['4_1'].etapas;
    mockCampanas[0].grados['4_1'].etapas = [
      { nombre: 'Inicio', evaluacionId: 'eval_0' },
      { nombre: 'Cierre', evaluacionId: 'eval_1' },
    ];
    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (ref.path === 'evaluaciones/eval_0' || ref.path === 'evaluaciones/eval_1') {
        return {
          exists: () => true,
          data: () => ({
            nombre: ref.path.endsWith('eval_0') ? 'Evaluación Inicio 4°' : 'Evaluación Cierre 4°',
            grado: 4,
            categoria: 1,
            mesDelExamen: ref.path.endsWith('eval_0') ? 3 : 11,
            añoDelExamen: '2026',
            nivelYPuntaje: [
              { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
              { nivel: 'Proceso', min: 11, max: 15, color: 'nivelEnProceso' },
              { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    try {
      (mockCurrentUserData as any).region = 1;
      (mockCurrentUserData as any).rol = 1;
      render(<DirectorMatrizFoda role="especialista" />);

      expect(await screen.findByText('4°')).toBeInTheDocument();

      // Fase 1: SOLO debe consultar la última evaluación ('eval_1'), NO 'eval_0'
      expect(callableSpy).toHaveBeenCalledTimes(1);
      expect(callableSpy).toHaveBeenCalledWith(
        expect.objectContaining({ idEvaluacion: 'eval_1', region: 1 })
      );

      // Abrir pestaña Hitos y Proyección -> dispara Fase 2 SOLO para 'eval_0' (no re-consulta 'eval_1')
      fireEvent.click(screen.getByRole('tab', { name: /hitos y proyección/i }));

      await waitFor(() => {
        expect(callableSpy).toHaveBeenCalledTimes(2);
      });
      expect(callableSpy).toHaveBeenLastCalledWith(
        expect.objectContaining({ idEvaluacion: 'eval_0', region: 1 })
      );
      expect(screen.getAllByText('Inicio').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('EDC').length).toBeGreaterThanOrEqual(1);
    } finally {
      mockCampanas[0].grados['4_1'].etapas = origEtapas;
      delete (mockCurrentUserData as any).region;
    }
  });

  it('filtra claves legado sin categoría cuando existen claves compuestas y prioriza grado de la clave', async () => {
    const filtered = filterEffectiveGradosEntries({
      '1': { ep1Id: 'legacy_1' },
      '1_1': { etapas: [] },
      '1_2': { etapas: [] },
      '2': { ep1Id: 'only_legacy_2' },
    });
    expect(filtered.map(([k]) => k).sort()).toEqual(['1_1', '1_2', '2']);

    const origGrados = mockCampanas[0].grados;
    (mockCampanas[0] as any).grados = {
      '4': { etapas: [{ nombre: 'Evaluación Progresiva 1', evaluacionId: 'eval_legacy' }] },
      '4_1': { etapas: [{ nombre: 'Evaluación Progresiva 3', evaluacionId: 'eval_1' }] },
      '2_1': { etapas: [{ nombre: 'Evaluación Progresiva 1', evaluacionId: 'eval_mismatch' }] },
    };

    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (ref.path === 'evaluaciones/eval_1' || ref.path === 'evaluaciones/eval_mismatch') {
        return {
          exists: () => true,
          data: () => ({
            nombre: ref.path.endsWith('eval_1') ? 'Eval 4°' : 'Eval mal etiquetada',
            grado: 4,
            categoria: 1,
            mesDelExamen: 11,
            añoDelExamen: '2026',
            nivelYPuntaje: [
              { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    try {
      (mockCurrentUserData as any).region = 1;
      (mockCurrentUserData as any).rol = 1;
      render(<DirectorMatrizFoda role="especialista" />);

      expect(await screen.findByText('4°')).toBeInTheDocument();
      expect(await screen.findByText('2°')).toBeInTheDocument();
      expect(screen.getAllByText('4°')).toHaveLength(1);
      expect(
        mockGetDoc.mock.calls.some(([r]) => r?.path === 'evaluaciones/eval_legacy')
      ).toBe(false);
    } finally {
      mockCampanas[0].grados = origGrados;
      delete (mockCurrentUserData as any).region;
    }
  });

  it('muestra el indicador específico de Especialista tanto para role="especialista" como para role="admin"', async () => {
    const gcMock = mockIndicadoresPorCampana.camp_1.porGradoCategoria['4_1'] as any;
    gcMock.especialista = 'Meta territorial UGEL 4° Matemática';

    try {
      (mockCurrentUserData as any).region = 1;
      (mockCurrentUserData as any).rol = 1;
      const { unmount } = render(<DirectorMatrizFoda role="especialista" />);
      expect(await screen.findByText('Meta territorial UGEL 4° Matemática')).toBeInTheDocument();
      unmount();

      (mockCurrentUserData as any).rol = 4;
      render(<DirectorMatrizFoda role="admin" />);
      fireEvent.click(screen.getByRole('button', { name: /área: todas las áreas/i }));
      fireEvent.click(screen.getByRole('option', { name: 'Área 1' }));
      fireEvent.click(screen.getByRole('button', { name: /ugel: selecciona ugel o regional/i }));
      fireEvent.click(screen.getByRole('option', { name: 'San Román' }));
      expect(await screen.findByText('Meta territorial UGEL 4° Matemática')).toBeInTheDocument();
    } finally {
      delete gcMock.especialista;
      delete (mockCurrentUserData as any).region;
    }
  });

  it('muestra acrónimos EDI/EP1 y EDC para la última evaluación en el thead de Proyección', async () => {
    const origEtapas = mockCampanas[0].grados['4_1'].etapas;
    (mockCampanas[0].grados['4_1'] as any).etapas = [
      { id: 'edi', codigo: 'EDI', nombre: 'Evaluación Diagnóstica / de Inicio', evaluacionId: 'eval_0' },
      { id: 'ep1', codigo: 'EP1', nombre: 'Evaluación Progresiva 1', evaluacionId: 'eval_p1' },
      { id: 'ep2', codigo: 'EP2', nombre: 'Evaluación Progresiva 2', evaluacionId: 'eval_1' },
    ];
    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (
        ref.path === 'evaluaciones/eval_0' ||
        ref.path === 'evaluaciones/eval_p1' ||
        ref.path === 'evaluaciones/eval_1'
      ) {
        return {
          exists: () => true,
          data: () => ({
            nombre: 'Evaluación prueba',
            grado: 4,
            categoria: 1,
            mesDelExamen: ref.path.endsWith('eval_0') ? 3 : ref.path.endsWith('eval_p1') ? 7 : 11,
            añoDelExamen: '2026',
            nivelYPuntaje: [
              { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    try {
      (mockCurrentUserData as any).region = 1;
      (mockCurrentUserData as any).rol = 1;
      render(<DirectorMatrizFoda role="especialista" />);

      expect(await screen.findByText('EDI')).toBeInTheDocument();
      expect(screen.getByText('EP1')).toBeInTheDocument();
      expect(screen.getByText('EDC')).toBeInTheDocument();
      expect(screen.queryByText('EP2')).not.toBeInTheDocument();
      expect(screen.queryByText('Evaluación Diagnóstica / de Inicio')).not.toBeInTheDocument();
      expect(screen.queryByText('Evaluación Progresiva 2')).not.toBeInTheDocument();
    } finally {
      mockCampanas[0].grados['4_1'].etapas = origEtapas;
      delete (mockCurrentUserData as any).region;
    }
  });

  it('evita duplicar la propuesta en MisPropuestasModal cuando onSnapshot responde al setDoc y bloquea doble clic simultáneo', async () => {
    let propuestasListener: ((snap: any) => void) | null = null;
    mockOnSnapshot.mockImplementation((ref: any, cb: (snap: any) => void) => {
      if (ref?.ref?.path === 'gestion-estrategica-foda-propuestas') {
        propuestasListener = cb;
        cb({ docs: [] });
        return jest.fn();
      }
      cb({ exists: () => false, data: () => ({}) });
      return jest.fn();
    });

    let resolveWrite: (() => void) | null = null;
    mockSetDoc.mockImplementation((ref: any, payload: any) => {
      if (String(ref?.path || '').startsWith('gestion-estrategica-foda-propuestas/')) {
        // Simula la latencia de compensación real de Firestore (onSnapshot dispara antes de resolver setDoc)
        propuestasListener?.({
          docs: [{ id: payload.id, data: () => payload }],
        });
        return new Promise<void>((res) => {
          resolveWrite = res;
        });
      }
      return Promise.resolve(undefined);
    });

    try {
      (mockCurrentUserData as any).region = 1;
      (mockCurrentUserData as any).rol = 1;
      render(<DirectorMatrizFoda role="especialista" />);

      expect(await screen.findByPlaceholderText('Debilidades internas...')).toBeInTheDocument();
      fireEvent.change(screen.getByPlaceholderText('Debilidades internas...'), {
        target: { value: 'Cambio único en prueba de duplicidad' },
      });

      const sendBtn = screen.getByRole('button', { name: /enviar cambios a revisión \(drep\)/i });
      // Simular doble clic rápido en el mismo frame antes de completar setDoc
      fireEvent.click(sendBtn);
      fireEvent.click(sendBtn);

      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledTimes(1);
      });

      await act(async () => {
        resolveWrite?.();
      });

      fireEvent.click(screen.getByRole('button', { name: /envíos/i }));
      expect(await screen.findByText(/envíos a revisión —/i)).toBeInTheDocument();
      expect(screen.getAllByText(/pendiente de revisión drep/i)).toHaveLength(1);
    } finally {
      delete (mockCurrentUserData as any).region;
    }
  });

  it('permite editar el título únicamente al rol DREP (admin) y lo oculta para docente, director y especialista', async () => {
    const { unmount: unmountDoc } = render(<DirectorMatrizFoda role="docente" />);
    expect(
      screen.queryByRole('button', { name: /Editar título/i })
    ).not.toBeInTheDocument();
    unmountDoc();

    const { unmount: unmountDir } = render(<DirectorMatrizFoda role="director" />);
    expect(
      screen.queryByRole('button', { name: /Editar título/i })
    ).not.toBeInTheDocument();
    unmountDir();

    const { unmount: unmountEsp } = render(<DirectorMatrizFoda role="especialista" />);
    expect(
      screen.queryByRole('button', { name: /Editar título/i })
    ).not.toBeInTheDocument();
    unmountEsp();

    render(<DirectorMatrizFoda role="admin" />);
    expect(
      await screen.findByRole('button', { name: /Editar título/i })
    ).toBeInTheDocument();
  });

  it('muestra y permite editar el título del hero de forma independiente por rol desde DREP (admin)', async () => {
    const prevOnSnapshotImpl = mockOnSnapshot.getMockImplementation();
    mockOnSnapshot.mockImplementation((ref: any, cb: (snap: any) => void) => {
      if (ref?.path === 'configuraciones/gestion_estrategica_tabs') {
        cb({
          exists: () => true,
          data: () => ({
            heroTitle: 'Título legado común',
            heroTitles: {
              admin: 'Gestión Regional DREP',
              especialista: 'Acompañamiento Territorial UGEL',
              director: 'Liderazgo Directivo Institucional',
            },
          }),
        });
        return jest.fn();
      }
      cb({ exists: () => false, data: () => ({}) });
      return jest.fn();
    });

    try {
      // Cada rol muestra su título configurado y docente hereda el título legado si aún no tiene uno propio
      const { unmount: unmountDoc } = render(<DirectorMatrizFoda role="docente" />);
      expect(await screen.findByText('Título legado común')).toBeInTheDocument();
      unmountDoc();

      const { unmount: unmountDir } = render(<DirectorMatrizFoda role="director" />);
      expect(
        await screen.findByText('Liderazgo Directivo Institucional')
      ).toBeInTheDocument();
      unmountDir();

      const { unmount: unmountEsp } = render(<DirectorMatrizFoda role="especialista" />);
      expect(
        await screen.findByText('Acompañamiento Territorial UGEL')
      ).toBeInTheDocument();
      unmountEsp();

      render(<DirectorMatrizFoda role="admin" />);
      expect(await screen.findByText('Gestión Regional DREP')).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Editar título por rol/i }));
      const dialog = await screen.findByRole('dialog');
      expect(dialog).toBeInTheDocument();

      const docenteInput = screen.getByLabelText(/Docente/i);
      const directorInput = screen.getByLabelText(/Director/i);
      expect(docenteInput).toHaveValue('Título legado común');
      expect(directorInput).toHaveValue('Liderazgo Directivo Institucional');

      fireEvent.change(docenteInput, {
        target: { value: 'Mediación Pedagógica Docente' },
      });
      fireEvent.click(screen.getByRole('button', { name: /Guardar títulos/i }));

      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.objectContaining({
            path: 'configuraciones/gestion_estrategica_tabs',
          }),
          expect.objectContaining({
            heroTitles: {
              admin: 'Gestión Regional DREP',
              especialista: 'Acompañamiento Territorial UGEL',
              director: 'Liderazgo Directivo Institucional',
              docente: 'Mediación Pedagógica Docente',
            },
          }),
          { merge: true }
        );
      });
    } finally {
      if (prevOnSnapshotImpl) {
        mockOnSnapshot.mockImplementation(prevOnSnapshotImpl);
      }
    }
  });

  it('permite configurar la paleta de 11 tonos y color personalizado por rol desde admin y tiñe cada rol con su configuración', async () => {
    const prevOnSnapshotImpl = mockOnSnapshot.getMockImplementation();
    mockOnSnapshot.mockImplementation((ref: any, cb: (snap: any) => void) => {
      if (ref?.path === 'configuraciones/gestion_estrategica_tabs') {
        cb({
          exists: () => true,
          data: () => ({
            paletteId: 'teal-institucional',
            paletteIds: {
              admin: 'indigo',
              especialista: 'emerald',
              director: 'custom',
            },
            customColors: {
              director: '#8b5cf6',
            },
          }),
        });
        return jest.fn();
      }
      cb({ exists: () => false, data: () => ({}) });
      return jest.fn();
    });

    try {
      // Docente sin entrada propia hereda la paleta legada (teal-institucional -> teal #0d9488)
      const { container: docContainer, unmount: unmountDoc } = render(
        <DirectorMatrizFoda role="docente" />
      );
      await screen.findByText('Liderazgo pedagógico centrado en el aprendizaje');
      const docRoot = docContainer.querySelector('[style*="--eva-600"]') as HTMLElement | null;
      expect(docRoot?.style.getPropertyValue('--eva-600')).toBe('#0d9488');
      expect(screen.queryByRole('button', { name: /Cambiar paleta cromática/i })).not.toBeInTheDocument();
      unmountDoc();

      // Director usa su color personalizado (#8b5cf6)
      const { container: dirContainer, unmount: unmountDir } = render(
        <DirectorMatrizFoda role="director" />
      );
      await screen.findByText('Liderazgo directivo centrado en el aprendizaje');
      const dirRoot = dirContainer.querySelector('[style*="--eva-600"]') as HTMLElement | null;
      expect(dirRoot?.style.getPropertyValue('--eva-600')).toMatch(/^#[0-9a-f]{6}$/i);
      expect(dirRoot?.style.getPropertyValue('--eva-600')).not.toBe('#0d9488');
      unmountDir();

      // Admin ve el botón Paleta completo con pestañas por rol y color personalizado
      const { container: adminContainer } = render(<DirectorMatrizFoda role="admin" />);
      await screen.findByText('Liderazgo territorial centrado en el aprendizaje');
      const adminRoot = adminContainer.querySelector('[style*="--eva-600"]') as HTMLElement | null;
      expect(adminRoot?.style.getPropertyValue('--eva-600')).toBe('#4f46e5');

      const paletteBtn = await screen.findByRole('button', {
        name: /Cambiar paleta cromática/i,
      });
      fireEvent.click(paletteBtn);

      // Cambiar a pestaña Docentes y elegir paleta Violeta
      fireEvent.click(screen.getByTestId('palette-role-tab-docente'));
      fireEvent.click(screen.getByTestId('palette-option-violet'));

      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.objectContaining({
            path: 'configuraciones/gestion_estrategica_tabs',
          }),
          expect.objectContaining({
            paletteIds: { docente: 'violet' },
          }),
          { merge: true }
        );
      });

      // Cambiar a pestaña Director, ingresar color manual y pulsar Aplicar
      mockSetDoc.mockClear();
      fireEvent.click(screen.getByTestId('palette-role-tab-director'));
      const hexInput = screen.getByLabelText(/Código hexadecimal personalizado/i);
      fireEvent.change(hexInput, { target: { value: '#E11D48' } });
      fireEvent.click(screen.getByTestId('palette-apply-custom-color-btn'));

      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.objectContaining({
            path: 'configuraciones/gestion_estrategica_tabs',
          }),
          expect.objectContaining({
            paletteIds: { director: 'custom' },
            customColors: { director: '#e11d48' },
          }),
          { merge: true }
        );
      });
    } finally {
      if (prevOnSnapshotImpl) {
        mockOnSnapshot.mockImplementation(prevOnSnapshotImpl);
      }
    }
  });

  it('muestra el lápiz de edición de pestañas únicamente al rol admin/DREP y lo oculta para docente, director y especialista', async () => {
    for (const nonAdminRole of ['docente', 'director', 'especialista'] as const) {
      const { unmount } = render(<DirectorMatrizFoda role={nonAdminRole} />);
      await screen.findByRole('tablist', { name: /pestañas de gestión estratégica/i });
      expect(
        screen.queryAllByRole('button', { name: /editar nombre de pestaña/i })
      ).toHaveLength(0);
      unmount();
    }

    render(<DirectorMatrizFoda role="admin" />);
    const editIcon = await screen.findByRole('button', {
      name: /editar nombre de pestaña "matriz foda"/i,
    });
    fireEvent.click(editIcon);

    const input = screen.getByLabelText(/editar nombre de matriz foda/i);
    fireEvent.change(input, { target: { value: 'Diagnóstico FODA DREP' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    await waitFor(() => {
      expect(mockSetDoc).toHaveBeenCalledWith(
        expect.objectContaining({
          path: 'configuraciones/gestion_estrategica_tabs',
        }),
        expect.objectContaining({
          tabs: { foda: 'Diagnóstico FODA DREP' },
        }),
        { merge: true }
      );
    });
  });

  it('muestra todas las campañas al rol admin/DREP aunque Director, Especialista y Docente tengan acceso restringido', async () => {
    const todasLasCampanas = [
      ...mockCampanas,
      {
        id: 'camp_eib',
        nombre: 'LEE-EIB PRIMARIA',
        grados: { '4_1': { etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_1' }] } },
      },
      {
        id: 'camp_ejemplo',
        nombre: 'campana de ejemplo',
        grados: { '4_1': { etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_1' }] } },
      },
    ];
    mockAllCampanas = todasLasCampanas;
    mockCampanasDirector = [mockCampanas[0]];
    mockCampanasEspecialista = [mockCampanas[0]];
    mockCampanasDocente = [mockCampanas[0]];

    try {
      // Admin / DREP debe ver las 3 campañas aunque Director/Especialista/Docente solo vean 1
      const { unmount: unmountAdmin } = render(<DirectorMatrizFoda role="admin" />);
      const adminCampanaBtn = await screen.findByRole('button', {
        name: /campaña:\s*campaña diagnóstica/i,
      });
      fireEvent.click(adminCampanaBtn);
      expect(screen.getByRole('option', { name: 'Campaña Diagnóstica' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'LEE-EIB PRIMARIA' })).toBeInTheDocument();
      expect(screen.getByRole('option', { name: 'campana de ejemplo' })).toBeInTheDocument();
      unmountAdmin();

      // Director, Especialista y Docente siguen viendo solo su campaña habilitada
      for (const restrictedRole of ['director', 'especialista', 'docente'] as const) {
        const { unmount } = render(<DirectorMatrizFoda role={restrictedRole} />);
        const campanaBtn = await screen.findByRole('button', {
          name: /campaña:\s*campaña diagnóstica/i,
        });
        fireEvent.click(campanaBtn);
        expect(screen.getByRole('option', { name: 'Campaña Diagnóstica' })).toBeInTheDocument();
        expect(screen.queryByRole('option', { name: 'LEE-EIB PRIMARIA' })).not.toBeInTheDocument();
        expect(
          screen.queryByRole('option', { name: 'campana de ejemplo' })
        ).not.toBeInTheDocument();
        unmount();
      }
    } finally {
      mockAllCampanas = mockCampanas;
      mockCampanasDirector = mockCampanas;
      mockCampanasEspecialista = mockCampanas;
      mockCampanasDocente = mockCampanas;
    }
  });

  it('muestra columnas extra configuradas por campaña con continuidad EDI -> EP1 -> EP2 -> EDC para los 4 roles sin cruzar índices', async () => {
    const origEtapas = mockCampanas[0].grados['4_1'].etapas;
    (mockCampanas[0].grados['4_1'] as any).etapas = [
      { id: 'edi', codigo: 'EDI', nombre: 'Inicio', evaluacionId: 'eval_0' },
      { id: 'ep1', codigo: 'EP1', nombre: 'Progresiva 1', evaluacionId: 'eval_p1' },
      { id: 'ep2', codigo: 'EP2', nombre: 'Cierre', evaluacionId: 'eval_1' },
    ];
    mockMesesVirtualesPorCampana = { camp_1: [4] }; // Mayo configurado para camp_1

    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (
        ref.path === 'evaluaciones/eval_0' ||
        ref.path === 'evaluaciones/eval_p1' ||
        ref.path === 'evaluaciones/eval_1'
      ) {
        return {
          exists: () => true,
          data: () => ({
            nombre: 'Evaluación prueba',
            grado: 4,
            categoria: 1,
            mesDelExamen: ref.path.endsWith('eval_0') ? 2 : ref.path.endsWith('eval_p1') ? 6 : 11,
            añoDelExamen: '2026',
            nivelYPuntaje: [
              { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    mockGetDocs.mockImplementation(async (target: any) => {
      const targetPath = target?.path || target?.ref?.path || '';
      if (targetPath === 'caracteristica-curricular') {
        return {
          docs: [{ id: '1', data: () => ({ id: 1, name: 'Polidocente' }) }],
        };
      }
      return {
        empty: false,
        docs: [{ id: 'est_1', data: () => ({ seccion: 'A', puntaje: 18 }) }],
      };
    });

    mockHttpsCallable.mockImplementation((_fns: any, fnName: string) => {
      if (fnName === 'getResumenDirectorMatriz') {
        return async (payload: any) => {
          const results: Record<string, any> = {};
          (payload?.items || []).forEach((it: any) => {
            results[it.key] = {
              key: it.key,
              idEvaluacion: it.idEvaluacion,
              year: it.year,
              month: it.month,
              success: true,
              buckets: [
                {
                  seccion: 'A',
                  count: 1,
                  sumPuntaje: 18,
                  satCount: 1,
                  nivelCounts: { Satisfactorio: 1 },
                },
              ],
            };
          });
          return { data: { success: true, results } };
        };
      }
      return callableSpy;
    });

    try {
      // 1. Docente: Mayo toma EP1, Julio pasa a ser EP2, Diciembre queda como EDC, y se guarda en índice 105
      (mockCurrentUserData as any).rol = 3;
      const { unmount: unmountDoc } = render(<DirectorMatrizFoda role="docente" />);
      expect(await screen.findByText('May')).toBeInTheDocument();
      expect(screen.getByText('EDI')).toBeInTheDocument();
      expect(screen.getByText('EP1')).toBeInTheDocument();
      expect(screen.getByText('EP2')).toBeInTheDocument();
      expect(screen.getByText('EDC')).toBeInTheDocument();

      fireEvent.change(screen.getByLabelText(/meta n° 2027 evaluación progresiva \(mayo\)/i), {
        target: { value: '19' },
      });
      fireEvent.click(screen.getByRole('button', { name: /enviar versión definitiva/i }));
      fireEvent.click(await screen.findByRole('button', { name: /confirmar y enviar/i }));
      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            rows: expect.objectContaining({
              '4_1__A': expect.objectContaining({
                metasProximoAnio: {
                  105: { cantidad: '19', porcentaje: '100' },
                },
              }),
            }),
          }),
          { merge: true }
        );
      });
      unmountDoc();

      // 2. Director: edita y guarda meta de Mayo en sección A bajo índice 105
      (mockCurrentUserData as any).rol = 2;
      delete (mockCurrentUserData as any).region;
      mockSetDoc.mockClear();
      const { unmount: unmountDir } = render(<DirectorMatrizFoda role="director" />);
      expect(await screen.findByText('May')).toBeInTheDocument();
      expect(screen.getByText('EP1')).toBeInTheDocument();
      expect(screen.getByText('EP2')).toBeInTheDocument();
      fireEvent.change(screen.getByLabelText(/meta n° 2027 4° a evaluación progresiva \(mayo\)/i), {
        target: { value: '14' },
      });
      fireEvent.click(screen.getByRole('button', { name: /enviar versión definitiva/i }));
      fireEvent.click(await screen.findByRole('button', { name: /confirmar y enviar/i }));
      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.objectContaining({
            path: 'gestion-estrategica-foda/87654321_camp_1_2026',
          }),
          expect.objectContaining({
            rows: expect.objectContaining({
              '4_1__PROMEDIO_GRADO': expect.objectContaining({
                metasDirectorPorSeccion: {
                  A: { 105: { cantidad: '14', porcentaje: '100' } },
                },
              }),
            }),
          }),
          { merge: true }
        );
      });
      unmountDir();

      // 3. Especialista: edita Mayo en consolidado del grado y envía propuesta etiquetada como Mayo (MAY) al DREP
      (mockCurrentUserData as any).region = 1;
      (mockCurrentUserData as any).rol = 1;
      mockSetDoc.mockClear();
      const { unmount: unmountEsp } = render(<DirectorMatrizFoda role="especialista" />);
      expect(await screen.findByText('May')).toBeInTheDocument();
      fireEvent.change(
        screen.getByLabelText(/meta n° institucional 2027 4° evaluación progresiva \(mayo\)/i),
        {
          target: { value: '16' },
        }
      );
      fireEvent.click(screen.getByRole('button', { name: /enviar cambios a revisión \(drep\)/i }));
      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.objectContaining({
            path: expect.stringMatching(/^gestion-estrategica-foda-propuestas\//),
          }),
          expect.objectContaining({
            autorRol: 'especialista',
            changes: expect.arrayContaining([
              expect.objectContaining({
                path: ['metasDirectorPorSeccion', 'INSTITUCIONAL_CONSOLIDADO', '105', 'cantidad'],
                fieldLabel: 'Metas Consolidado del Grado · Mayo (MAY) (N°)',
                afterText: '16',
              }),
              expect.objectContaining({
                path: ['metasDirectorPorSeccion', 'INSTITUCIONAL_CONSOLIDADO', '105', 'porcentaje'],
                fieldLabel: 'Metas Consolidado del Grado · Mayo (MAY) (%)',
                afterText: '100',
              }),
            ]),
          })
        );
      });
      unmountEsp();

      // 4. DREP (admin): tras elegir Área y UGEL San Román, edita Mayo en consolidado del grado y guarda directo en índice 105
      (mockCurrentUserData as any).rol = 4;
      delete (mockCurrentUserData as any).region;
      mockSetDoc.mockClear();
      const { unmount: unmountAdmin } = render(<DirectorMatrizFoda role="admin" />);
      fireEvent.click(await screen.findByRole('button', { name: /área: todas las áreas/i }));
      fireEvent.click(screen.getByRole('option', { name: 'Área 1' }));
      fireEvent.click(await screen.findByRole('button', { name: /ugel: selecciona ugel o regional/i }));
      fireEvent.click(screen.getByRole('option', { name: 'San Román' }));
      expect(await screen.findByText('May')).toBeInTheDocument();
      expect(screen.getByText('EP1')).toBeInTheDocument();
      expect(screen.getByText('EP2')).toBeInTheDocument();
      expect(screen.queryByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-B')).not.toBeInTheDocument();
      expect(screen.getByTestId('dir-sec-counts-4_1__PROMEDIO_GRADO-Proy')).toHaveTextContent(
        'Evaluados: 2'
      );
      fireEvent.change(
        screen.getByLabelText(/meta n° institucional 2027 4° evaluación progresiva \(mayo\)/i),
        {
          target: { value: '22' },
        }
      );
      const drepPctInput = screen.getByLabelText(
        /meta % institucional 2027 4° evaluación progresiva \(mayo\)/i
      );
      expect(drepPctInput).toHaveAttribute('readonly');
      expect(drepPctInput).toHaveValue('100%');
      fireEvent.click(screen.getByRole('button', { name: /guardar matriz foda/i }));
      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.objectContaining({
            path: 'gestion-estrategica-foda/ugel_2_camp_1_2026',
          }),
          expect.objectContaining({
            rol: 'admin',
            rows: expect.objectContaining({
              '4_1__PROMEDIO_GRADO': expect.objectContaining({
                metasDirectorPorSeccion: {
                  INSTITUCIONAL_CONSOLIDADO: { 105: { cantidad: '22', porcentaje: '100' } },
                },
              }),
            }),
          }),
          { merge: true }
        );
      });
      unmountAdmin();
    } finally {
      mockCampanas[0].grados['4_1'].etapas = origEtapas;
      mockMesesVirtualesPorCampana = {};
      (mockCurrentUserData as any).rol = 3;
      delete (mockCurrentUserData as any).region;
    }
  });

  it('Director y Docente ven por defecto 1 solo FODA/Árboles (Opción A con rowSpan en General y 1 fila en pestañas)', async () => {
    const origGrados = { ...mockCampanas[0].grados };
    const origCats = [...mockCategorias];
    mockCategorias.push({ id: 2, descripcion: 'Lee' });
    (mockCampanas[0].grados as Record<string, any>)['5_2'] = {
      etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_2' }],
    };

    try {
      mockGetDoc.mockImplementation(async (ref: { path: string }) => {
        if (ref.path === 'evaluaciones/eval_1' || ref.path === 'evaluaciones/eval_2') {
          const isSecond = ref.path === 'evaluaciones/eval_2';
          return {
            exists: () => true,
            data: () => ({
              nombre: isSecond ? 'Evaluación Lee 5°' : 'Evaluación Matemática 4°',
              grado: isSecond ? 5 : 4,
              categoria: isSecond ? 2 : 1,
              mesDelExamen: 3,
              añoDelExamen: '2026',
              nivelYPuntaje: [
                { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
                { nivel: 'Satisfactorio', min: 11, max: 20, color: 'nivelSatisfactorio' },
              ],
            }),
          };
        }
        return { exists: () => false, data: () => ({}) };
      });
      mockGetDocs.mockImplementation(async (target: any) => {
        const targetPath = target?.path || target?.ref?.path || '';
        if (targetPath === 'caracteristica-curricular') {
          return {
            docs: [{ id: '1', data: () => ({ id: 1, name: 'Polidocente' }) }],
          };
        }
        return {
          empty: false,
          docs: [{ id: 'est_1', data: () => ({ seccion: 'A', puntaje: 18 }) }],
        };
      });
      mockHttpsCallable.mockReturnValue(async () => ({
        data: {
          success: true,
          cached: true,
          totalEstudiantes: 1,
          estudiantes: [{ id: 'est_1', seccion: 'A', puntaje: 18 }],
          buckets: [
            {
              regionId: '1',
              seccion: 'A',
              distrito: 'Puno',
              caracteristica: 'Polidocente',
              count: 1,
              sumPuntaje: 18,
              satCount: 1,
              nivelCounts: { Satisfactorio: 1 },
            },
          ],
        },
      }));
      mockSetDoc.mockResolvedValue(undefined);

      const { unmount: unmountDir } = render(<DirectorMatrizFoda role="director" />);
      expect(await screen.findByText('4°')).toBeInTheDocument();
      expect(screen.getByText('5°')).toBeInTheDocument();

      // General (Opción A): 2 filas por grado/área pero solo 1 set de FODA y Árboles con rowSpan=2
      expect(screen.getAllByPlaceholderText('Fortalezas internas...')).toHaveLength(1);
      expect(screen.getAllByPlaceholderText('Describe el problema central...')).toHaveLength(1);
      expect(screen.getAllByPlaceholderText('Describe el objetivo central...')).toHaveLength(1);
      expect(
        screen.getByPlaceholderText('Fortalezas internas...').closest('td')
      ).toHaveAttribute('rowspan', '2');

      // Editar FODA único y guardar -> persiste bajo GLOBAL_CAMPANA
      fireEvent.change(screen.getByPlaceholderText('Fortalezas internas...'), {
        target: { value: 'Trabajo colegiado institucional' },
      });
      fireEvent.click(screen.getByRole('button', { name: /enviar versión definitiva/i }));
      fireEvent.click(await screen.findByRole('button', { name: /confirmar y enviar/i }));

      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            rows: expect.objectContaining({
              GLOBAL_CAMPANA: expect.objectContaining({
                fortalezas: 'Trabajo colegiado institucional',
              }),
            }),
          }),
          { merge: true }
        );
      });

      // En pestaña Matriz FODA individual muestra 1 indicador por área sin badges, compartiendo el FODA único (rowSpan=2)
      fireEvent.click(screen.getByRole('tab', { name: /matriz foda/i }));
      expect(screen.getByTestId('unified-diagnostico-single-row')).toBeInTheDocument();
      expect(screen.getByText('Área 1')).toBeInTheDocument();
      expect(screen.getByText('Área 2')).toBeInTheDocument();
      expect(screen.getByText('4°')).toBeInTheDocument();
      expect(screen.getByText('5°')).toBeInTheDocument();
      expect(screen.queryByText('Todas las áreas')).not.toBeInTheDocument();
      expect(
        screen.getByPlaceholderText('Fortalezas internas...').closest('td')
      ).toHaveAttribute('rowspan', '2');

      unmountDir();

      // Docente también mantiene FODA/Árboles unificados por defecto (1 set único con rowSpan=2)
      mockGetDocs.mockResolvedValue({
        docs: [
          {
            data: () => ({ seccion: 'A', puntaje: 18 }),
          },
        ],
      });
      const { unmount: unmountDoc } = render(<DirectorMatrizFoda role="docente" />);
      await waitFor(() => {
        expect(screen.getAllByPlaceholderText('Fortalezas internas...')).toHaveLength(1);
      });
      expect(
        screen.getByPlaceholderText('Fortalezas internas...').closest('td')
      ).toHaveAttribute('rowspan', '2');
      unmountDoc();
    } finally {
      mockCampanas[0].grados = origGrados;
      mockCategorias.splice(0, mockCategorias.length, ...origCats);
    }
  });

  it('asigna colores distintos a cada etapa de Proyección para todos los roles (Docente y Director)', async () => {
    const origEtapas = [...mockCampanas[0].grados['4_1'].etapas];
    const origRol = (mockCurrentUserData as any).rol;
    mockCampanas[0].grados['4_1'].etapas = [
      { nombre: 'Inicio', codigo: 'EDI', evaluacionId: 'eval_1' } as any,
      { nombre: 'Proceso', evaluacionId: 'eval_1' },
      { nombre: 'Cierre', evaluacionId: 'eval_1' },
    ];
    (mockCurrentUserData as any).rol = 3;

    try {
      mockGetDoc.mockImplementation(async (ref: { path: string }) => {
        if (ref.path === 'evaluaciones/eval_1') {
          return {
            exists: () => true,
            data: () => ({
              nombre: 'Evaluación Matemática 4°',
              grado: 4,
              categoria: 1,
              mesDelExamen: 3,
              añoDelExamen: '2026',
              nivelYPuntaje: [
                { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
                { nivel: 'Satisfactorio', min: 11, max: 20, color: 'nivelSatisfactorio' },
              ],
            }),
          };
        }
        return { exists: () => false, data: () => ({}) };
      });
      mockGetDocs.mockResolvedValue({
        empty: false,
        docs: [{ id: 'est_1', data: () => ({ seccion: 'A', puntaje: 18 }) }],
      });
      mockGetDocs.mockImplementation(async (target: any) => {
        const targetPath = target?.path || target?.ref?.path || '';
        if (targetPath === 'caracteristica-curricular') {
          return {
            docs: [{ id: '1', data: () => ({ id: 1, name: 'Polidocente' }) }],
          };
        }
        return {
          empty: false,
          docs: [{ id: 'est_1', data: () => ({ seccion: 'A', puntaje: 18 }) }],
        };
      });
      mockHttpsCallable.mockReturnValue(async () => ({
        data: {
          success: true,
          cached: true,
          totalEstudiantes: 1,
          estudiantes: [{ id: 'est_1', seccion: 'A', puntaje: 18 }],
          buckets: [
            {
              regionId: '1',
              seccion: 'A',
              distrito: 'Puno',
              caracteristica: 'Polidocente',
              count: 1,
              sumPuntaje: 18,
              satCount: 1,
              nivelCounts: { Satisfactorio: 1 },
            },
          ],
        },
      }));

      // Docente
      const { unmount: unmountDoc } = render(<DirectorMatrizFoda role="docente" />);
      await screen.findByText('4°');
      fireEvent.click(screen.getByRole('tab', { name: /hitos y proyección/i }));
      const docEdiTh = (await screen.findByText('EDI')).closest('th');
      const docEp1Th = (await screen.findByText('EP1')).closest('th');
      const docEdcTh = screen
        .getAllByText('EDC')
        .find((el) => el.closest('th'))
        ?.closest('th');
      expect(docEdiTh).toHaveClass('bg-sky-100');
      expect(docEp1Th).toHaveClass('bg-emerald-100');
      expect(docEdcTh).toHaveClass('bg-amber-100');
      unmountDoc();

      // Director
      const { unmount: unmountDir } = render(<DirectorMatrizFoda role="director" />);
      await screen.findByText('4°');
      fireEvent.click(screen.getByRole('tab', { name: /hitos y proyección/i }));
      const dirEdiTh = (await screen.findByText('EDI')).closest('th');
      const dirEp1Th = (await screen.findByText('EP1')).closest('th');
      const dirEdcTh = screen
        .getAllByText('EDC')
        .find((el) => el.closest('th'))
        ?.closest('th');
      expect(dirEdiTh).toHaveClass('bg-sky-100');
      expect(dirEp1Th).toHaveClass('bg-emerald-100');
      expect(dirEdcTh).toHaveClass('bg-amber-100');
      unmountDir();
    } finally {
      mockCampanas[0].grados['4_1'].etapas = origEtapas;
      (mockCurrentUserData as any).rol = origRol;
    }
  });

  it('ubica la columna Tendencia / Gráfico inmediatamente después de Proyección por sección y antes de Metas para todos los roles', async () => {
    const origRol = (mockCurrentUserData as any).rol;
    const origRegion = (mockCurrentUserData as any).region;

    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (ref.path === 'evaluaciones/eval_1') {
        return {
          exists: () => true,
          data: () => ({
            nombre: 'Evaluación Matemática 4°',
            grado: 4,
            categoria: 1,
            mesDelExamen: 3,
            añoDelExamen: '2026',
            nivelYPuntaje: [
              { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
              { nivel: 'Satisfactorio', min: 11, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    mockGetDocs.mockImplementation(async (target: any) => {
      const targetPath = target?.path || target?.ref?.path || '';
      if (targetPath === 'caracteristica-curricular') {
        return {
          docs: [{ id: '1', data: () => ({ id: 1, name: 'Polidocente' }) }],
        };
      }
      return {
        empty: false,
        docs: [{ id: 'est_1', data: () => ({ seccion: 'A', puntaje: 18 }) }],
      };
    });

    mockHttpsCallable.mockReturnValue(async () => ({
      data: {
        success: true,
        cached: true,
        totalEstudiantes: 1,
        buckets: [
          {
            regionId: '1',
            seccion: 'A',
            distrito: 'Puno',
            caracteristica: 'Polidocente',
            count: 1,
            sumPuntaje: 18,
            satCount: 1,
            nivelCounts: { Satisfactorio: 1 },
          },
        ],
      },
    }));

    const assertOrderForRole = async (r: 'docente' | 'director' | 'especialista' | 'admin') => {
      const tendTh = (await screen.findByText('Tendencia / Gráfico')).closest('th');
      expect(tendTh).toBeInTheDocument();
      const headerLabels = Array.from(
        tendTh!.closest('tr')!.querySelectorAll('th')
      ).map((th) => th.textContent?.trim() || '');

      const proyIdx = headerLabels.findIndex((txt) => txt.startsWith('Proyección por'));
      const metasIdx = headerLabels.findIndex((txt) =>
        txt.startsWith('Metas de nivel satisfactorio')
      );
      const tendIdx = headerLabels.indexOf('Tendencia / Gráfico');
      expect(proyIdx).toBeGreaterThanOrEqual(0);
      expect(tendIdx).toBe(proyIdx + 1);
      expect(metasIdx).toBe(tendIdx + 1);

      if (r !== 'docente') {
        const accionIdx = headerLabels.indexOf('Acción estratégica');
        expect(accionIdx).toBe(metasIdx + 1);
      }
    };

    try {
      // Docente
      (mockCurrentUserData as any).rol = 3;
      delete (mockCurrentUserData as any).region;
      const docRender = render(<DirectorMatrizFoda role="docente" />);
      await screen.findByText('4°');
      fireEvent.click(screen.getByRole('tab', { name: /hitos y proyección/i }));
      await assertOrderForRole('docente');
      docRender.unmount();

      // Director
      (mockCurrentUserData as any).rol = 2;
      const dirRender = render(<DirectorMatrizFoda role="director" />);
      await screen.findByText('4°');
      fireEvent.click(screen.getByRole('tab', { name: /hitos y proyección/i }));
      await assertOrderForRole('director');
      dirRender.unmount();

      // Especialista
      (mockCurrentUserData as any).rol = 1;
      (mockCurrentUserData as any).region = 1;
      const espRender = render(<DirectorMatrizFoda role="especialista" />);
      await screen.findByText('4°');
      fireEvent.click(screen.getByRole('tab', { name: /hitos y proyección/i }));
      await assertOrderForRole('especialista');
      espRender.unmount();

      // DREP (admin)
      (mockCurrentUserData as any).rol = 4;
      delete (mockCurrentUserData as any).region;
      const adminRender = render(<DirectorMatrizFoda role="admin" />);
      fireEvent.click(await screen.findByRole('button', { name: /área: todas las áreas/i }));
      fireEvent.click(screen.getByRole('option', { name: 'Área 1' }));
      fireEvent.click(await screen.findByRole('button', { name: /ugel: selecciona ugel o regional/i }));
      fireEvent.click(screen.getByRole('option', { name: /todas las ugel/i }));
      await screen.findByText('4°');
      fireEvent.click(screen.getByRole('tab', { name: /hitos y proyección/i }));
      await assertOrderForRole('admin');
      adminRender.unmount();
    } finally {
      (mockCurrentUserData as any).rol = origRol;
      if (origRegion === undefined) {
        delete (mockCurrentUserData as any).region;
      } else {
        (mockCurrentUserData as any).region = origRegion;
      }
    }
  });

  it('unifica Acción estratégica, Actividades operativas y Cronograma / Responsable por área para Director, Especialista y DREP (cruzando niveles y grados)', async () => {
    const origGrados = { ...mockCampanas[0].grados };
    const origCats = [...mockCategorias];
    const origRol = mockCurrentUserData.rol;
    const origRegion = (mockCurrentUserData as any).region;

    mockCategorias.push({ id: 2, descripcion: 'Lee' });
    (mockCampanas[0].grados as Record<string, any>)['4_1'] = {
      etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_mat_4' }],
    };
    (mockCampanas[0].grados as Record<string, any>)['5_1'] = {
      etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_mat_5' }],
    };
    (mockCampanas[0].grados as Record<string, any>)['7_1'] = {
      etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_mat_7' }],
    };
    (mockCampanas[0].grados as Record<string, any>)['12_1'] = {
      etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_mat_12' }],
    };
    (mockCampanas[0].grados as Record<string, any>)['4_2'] = {
      etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_lee_4' }],
    };
    (mockCampanas[0].grados as Record<string, any>)['5_2'] = {
      etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_lee_5' }],
    };

    const evalMetaByPath: Record<string, { nombre: string; grado: number; categoria: number }> = {
      'evaluaciones/eval_mat_4': { nombre: 'Mat 4° Prim', grado: 4, categoria: 1 },
      'evaluaciones/eval_mat_5': { nombre: 'Mat 5° Prim', grado: 5, categoria: 1 },
      'evaluaciones/eval_mat_7': { nombre: 'Mat 1° Sec', grado: 7, categoria: 1 },
      'evaluaciones/eval_mat_12': { nombre: 'Mat 5 años', grado: 12, categoria: 1 },
      'evaluaciones/eval_lee_4': { nombre: 'Lee 4° Prim', grado: 4, categoria: 2 },
      'evaluaciones/eval_lee_5': { nombre: 'Lee 5° Prim', grado: 5, categoria: 2 },
    };

    try {
      mockGetDoc.mockImplementation(async (ref: { path: string }) => {
        const meta = evalMetaByPath[ref.path];
        if (meta) {
          return {
            exists: () => true,
            data: () => ({
              nombre: meta.nombre,
              grado: meta.grado,
              categoria: meta.categoria,
              mesDelExamen: 3,
              añoDelExamen: '2026',
              nivelYPuntaje: [
                { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
                { nivel: 'Satisfactorio', min: 11, max: 20, color: 'nivelSatisfactorio' },
              ],
            }),
          };
        }
        return { exists: () => false, data: () => ({}) };
      });
      mockGetDocs.mockImplementation(async (target: any) => {
        const targetPath = target?.path || target?.ref?.path || '';
        if (targetPath === 'caracteristica-curricular') {
          return {
            docs: [{ id: '1', data: () => ({ id: 1, name: 'Polidocente' }) }],
          };
        }
        return {
          empty: false,
          docs: [{ id: 'est_1', data: () => ({ seccion: 'A', puntaje: 18 }) }],
        };
      });
      mockHttpsCallable.mockReturnValue(async () => ({
        data: {
          success: true,
          cached: true,
          totalEstudiantes: 1,
          estudiantes: [{ id: 'est_1', seccion: 'A', puntaje: 18 }],
          buckets: [
            {
              regionId: '1',
              seccion: 'A',
              distrito: 'Puno',
              caracteristica: 'Polidocente',
              count: 1,
              sumPuntaje: 18,
              satCount: 1,
              nivelCounts: { Satisfactorio: 1 },
            },
          ],
        },
      }));
      mockSetDoc.mockResolvedValue(undefined);

      // 1. Director: 6 filas (Lee 4°/5° + Mat 12/4°/5°/7°) -> 2 bloques por área (Área 1 [rowSpan=4], Área 2 [rowSpan=2])
      (mockCurrentUserData as any).rol = 2;
      delete (mockCurrentUserData as any).region;
      const dirRender = render(<DirectorMatrizFoda role="director" />);
      expect(await screen.findByText('12°')).toBeInTheDocument();
      expect(screen.getByText('7°')).toBeInTheDocument();

      expect(screen.getAllByPlaceholderText('Acción estratégica...')).toHaveLength(2);
      expect(screen.getAllByPlaceholderText('Actividades operativas...')).toHaveLength(2);
      expect(screen.getAllByPlaceholderText('Cronograma y responsable...')).toHaveLength(2);

      const dirArea1Input = screen.getByLabelText('Acción estratégica para Área 1');
      expect(dirArea1Input.closest('td')).toHaveAttribute('rowspan', '4');

      const dirArea2Input = screen.getByLabelText('Acción estratégica para Área 2');
      expect(dirArea2Input.closest('td')).toHaveAttribute('rowspan', '2');

      // Editar Área 1 y guardar -> persiste en __AREA_ACCION__1
      fireEvent.change(dirArea1Input, {
        target: { value: 'Plan lector y resolución de problemas Área 1' },
      });
      fireEvent.change(screen.getByLabelText('Actividades operativas para Área 1'), {
        target: { value: 'Talleres semanales de Inicial a Secundaria' },
      });
      fireEvent.change(screen.getByLabelText('Cronograma y responsable para Área 1'), {
        target: { value: 'Abril - Noviembre / Dirección' },
      });

      fireEvent.click(screen.getByRole('button', { name: /enviar versión definitiva/i }));
      fireEvent.click(await screen.findByRole('button', { name: /confirmar y enviar/i }));

      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            rows: expect.objectContaining({
              __AREA_ACCION__1: expect.objectContaining({
                accionEstrategica: 'Plan lector y resolución de problemas Área 1',
                actividadesOperativas: 'Talleres semanales de Inicial a Secundaria',
                cronogramaResponsable: 'Abril - Noviembre / Dirección',
              }),
            }),
          }),
          { merge: true }
        );
      });

      dirRender.unmount();

      // 2. Especialista: también unifica por área (2 inputs, rowSpan=4 y rowSpan=2) y propone cambios en __AREA_ACCION__1
      mockSetDoc.mockClear();
      (mockCurrentUserData as any).rol = 5;
      (mockCurrentUserData as any).region = 1;
      const espRender = render(<DirectorMatrizFoda role="especialista" />);
      await screen.findByText('12°');
      expect(screen.getAllByPlaceholderText('Acción estratégica...')).toHaveLength(2);
      const espArea1Input = screen.getByLabelText('Acción estratégica para Área 1');
      expect(espArea1Input.closest('td')).toHaveAttribute('rowspan', '4');
      expect(screen.getByLabelText('Acción estratégica para Área 2').closest('td')).toHaveAttribute(
        'rowspan',
        '2'
      );

      fireEvent.change(espArea1Input, {
        target: { value: 'Asistencia técnica UGEL Área 1' },
      });
      fireEvent.click(screen.getByRole('button', { name: /enviar cambios a revisión \(drep\)/i }));

      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.objectContaining({
            path: expect.stringMatching(/^gestion-estrategica-foda-propuestas\//),
          }),
          expect.objectContaining({
            changes: expect.arrayContaining([
              expect.objectContaining({
                rowKey: '__AREA_ACCION__1',
                fieldLabel: 'Proyección → Acción Estratégica',
                afterText: 'Asistencia técnica UGEL Área 1',
              }),
            ]),
          })
        );
      });
      espRender.unmount();

      // 3. DREP (admin): también unifica por área (rowSpan=4 y rowSpan=2) y guarda en __AREA_ACCION__1
      mockSetDoc.mockClear();
      (mockCurrentUserData as any).rol = 4;
      delete (mockCurrentUserData as any).region;
      const drepRender = render(<DirectorMatrizFoda role="admin" />);
      fireEvent.click(
        await screen.findByRole('button', { name: /ugel: selecciona ugel o regional/i })
      );
      fireEvent.click(screen.getByRole('option', { name: 'Puno' }));
      expect(await screen.findByText('12°')).toBeInTheDocument();

      expect(screen.getAllByPlaceholderText('Acción estratégica...')).toHaveLength(2);
      const drepArea1Input = screen.getByLabelText('Acción estratégica para Área 1');
      expect(drepArea1Input.closest('td')).toHaveAttribute('rowspan', '4');
      expect(screen.getByLabelText('Acción estratégica para Área 2').closest('td')).toHaveAttribute(
        'rowspan',
        '2'
      );

      fireEvent.change(drepArea1Input, {
        target: { value: 'Estrategia DREP Área 1' },
      });
      fireEvent.click(screen.getByRole('button', { name: /guardar matriz foda/i }));

      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            rows: expect.objectContaining({
              __AREA_ACCION__1: expect.objectContaining({
                accionEstrategica: 'Estrategia DREP Área 1',
              }),
            }),
          }),
          { merge: true }
        );
      });
      drepRender.unmount();
    } finally {
      mockAccionUnificadaDirectorPorCampana = {};
      mockCampanas[0].grados = origGrados;
      mockCategorias.splice(0, mockCategorias.length, ...origCats);
      (mockCurrentUserData as any).rol = origRol;
      if (origRegion === undefined) {
        delete (mockCurrentUserData as any).region;
      } else {
        (mockCurrentUserData as any).region = origRegion;
      }
    }
  });

  it('Docente con múltiples secciones ve 1 solo FODA y Árboles por defecto (Opción A con rowSpan en General y 1 fila en pestañas)', async () => {
    const origGrados = { ...mockCampanas[0].grados };
    const origRol = (mockCurrentUserData as any).rol;
    (mockCurrentUserData as any).rol = 3;

    try {
      mockGetDoc.mockImplementation(async (ref: { path: string }) => {
        if (ref.path === 'evaluaciones/eval_1') {
          return {
            exists: () => true,
            data: () => ({
              nombre: 'Evaluación Matemática 4°',
              grado: 4,
              categoria: 1,
              mesDelExamen: 3,
              añoDelExamen: '2026',
              nivelYPuntaje: [
                { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
                { nivel: 'Satisfactorio', min: 11, max: 20, color: 'nivelSatisfactorio' },
              ],
            }),
          };
        }
        return { exists: () => false, data: () => ({}) };
      });
      // Docente con 2 secciones (4° A y 4° B)
      mockGetDocs.mockResolvedValue({
        empty: false,
        docs: [
          { id: 'est_1', data: () => ({ seccion: 'A', puntaje: 18 }) },
          { id: 'est_2', data: () => ({ seccion: 'B', puntaje: 12 }) },
        ],
      });
      mockSetDoc.mockResolvedValue(undefined);

      const { unmount } = render(<DirectorMatrizFoda role="docente" />);
      expect(await screen.findByText('4°')).toBeInTheDocument();
      expect(screen.getByText('4°').closest('td')).toHaveAttribute('rowspan', '2');
      expect(screen.getByTestId('doc-sec-counts-4_1__A').closest('td')).toHaveTextContent(/^A/);
      expect(screen.getByTestId('doc-sec-counts-4_1__B').closest('td')).toHaveTextContent(/^B/);
      expect(screen.queryByText('Proy.')).not.toBeInTheDocument();

      // General (Opción A): 2 filas por sección pero 1 único FODA y Árboles con rowSpan=2
      expect(screen.getAllByPlaceholderText('Fortalezas internas...')).toHaveLength(1);
      expect(screen.getAllByPlaceholderText('Describe el problema central...')).toHaveLength(1);
      expect(screen.getAllByPlaceholderText('Describe el objetivo central...')).toHaveLength(1);
      expect(
        screen.getByPlaceholderText('Fortalezas internas...').closest('td')
      ).toHaveAttribute('rowspan', '2');

      // Editar y guardar persiste en GLOBAL_CAMPANA
      fireEvent.change(screen.getByPlaceholderText('Fortalezas internas...'), {
        target: { value: 'Estrategias compartidas de aula' },
      });
      fireEvent.click(screen.getByRole('button', { name: /enviar versión definitiva/i }));
      fireEvent.click(await screen.findByRole('button', { name: /confirmar y enviar/i }));

      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            dniDocente: '87654321',
            rows: expect.objectContaining({
              GLOBAL_CAMPANA: expect.objectContaining({
                fortalezas: 'Estrategias compartidas de aula',
              }),
            }),
          }),
          { merge: true }
        );
      });

      // En pestaña FODA individual muestra el indicador del área sin badges y ambas secciones
      fireEvent.click(screen.getByRole('tab', { name: /matriz foda/i }));
      expect(screen.getByTestId('unified-diagnostico-single-row')).toBeInTheDocument();
      expect(screen.getByText('4° A, 4° B')).toBeInTheDocument();
      expect(screen.getByText('Área 1')).toBeInTheDocument();
      expect(screen.queryByText('Todas las áreas')).not.toBeInTheDocument();

      unmount();
    } finally {
      mockCampanas[0].grados = origGrados;
      (mockCurrentUserData as any).rol = origRol;
    }
  });

  it('muestra un solo Objetivo por área (rowSpan=areaSpan) tanto para Directores como para Docentes', async () => {
    const origGrados = { ...mockCampanas[0].grados };
    const origCats = [...mockCategorias];
    const origRol = (mockCurrentUserData as any).rol;

    mockCategorias.push({ id: 2, descripcion: 'Lee' });
    mockCampanas[0].grados = {
      '4_1': { etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_1' }] },
      '5_1': { etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_2' }] },
      '4_2': { etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_3' }] },
    } as any;

    try {
      mockGetDoc.mockImplementation(async (ref: { path: string }) => {
        const evalMeta: Record<string, { nombre: string; grado: number; categoria: number }> = {
          'evaluaciones/eval_1': { nombre: 'Mat 4', grado: 4, categoria: 1 },
          'evaluaciones/eval_2': { nombre: 'Mat 5', grado: 5, categoria: 1 },
          'evaluaciones/eval_3': { nombre: 'Lee 4', grado: 4, categoria: 2 },
        };
        const found = evalMeta[ref.path];
        if (found) {
          return {
            exists: () => true,
            data: () => ({
              ...found,
              mesDelExamen: 3,
              añoDelExamen: '2026',
              nivelYPuntaje: [
                { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
                { nivel: 'Satisfactorio', min: 11, max: 20, color: 'nivelSatisfactorio' },
              ],
            }),
          };
        }
        return { exists: () => false, data: () => ({}) };
      });
      mockHttpsCallable.mockReturnValue(async () => ({
        data: {
          success: true,
          cached: true,
          totalEstudiantes: 1,
          estudiantes: [{ id: 'est_1', seccion: 'A', puntaje: 18 }],
          buckets: [
            {
              regionId: '1',
              seccion: 'A',
              distrito: 'Puno',
              caracteristica: 'Polidocente',
              count: 1,
              sumPuntaje: 18,
              satCount: 1,
              nivelCounts: { Satisfactorio: 1 },
            },
          ],
        },
      }));
      mockSetDoc.mockResolvedValue(undefined);

      // 1. Director: 3 filas (4° Mat, 5° Mat, 4° Lee) -> 1 único Objetivo para todas las áreas (rowSpan=3)
      (mockCurrentUserData as any).rol = 2;
      const dirRender = render(<DirectorMatrizFoda role="director" />);
      expect(await screen.findByText('5°')).toBeInTheDocument();
      const dirObjInputs = screen.getAllByPlaceholderText(/escribe el objetivo de aprendizaje/i);
      expect(dirObjInputs).toHaveLength(1);
      expect(screen.getByLabelText('Objetivo para todas las áreas').closest('td')).toHaveAttribute(
        'rowspan',
        '3'
      );

      fireEvent.change(screen.getByLabelText('Objetivo para todas las áreas'), {
        target: { value: 'Objetivo único campaña Director' },
      });
      fireEvent.click(screen.getByRole('button', { name: /enviar versión definitiva/i }));
      fireEvent.click(await screen.findByRole('button', { name: /confirmar y enviar/i }));
      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            rows: expect.objectContaining({
              GLOBAL_CAMPANA: { objetivo: 'Objetivo único campaña Director' },
            }),
          }),
          { merge: true }
        );
      });
      dirRender.unmount();

      // 2. Docente: 2 secciones en Mat (4° A/B, 5° A/B) + 2 secciones en Lee (4° A/B) -> 1 único Objetivo (rowSpan=6)
      (mockCurrentUserData as any).rol = 3;
      mockGetDocs.mockResolvedValue({
        empty: false,
        docs: [
          { id: 'est_1', data: () => ({ seccion: 'A', puntaje: 18 }) },
          { id: 'est_2', data: () => ({ seccion: 'B', puntaje: 16 }) },
        ],
      });
      const docRender = render(<DirectorMatrizFoda role="docente" />);
      await waitFor(() => {
        const grade4Cells = screen.getAllByText('4°');
        expect(grade4Cells).toHaveLength(2);
        grade4Cells.forEach((el) => {
          expect(el.closest('td')).toHaveAttribute('rowspan', '2');
        });
      });
      const docObjInputs = screen.getAllByPlaceholderText(/escribe el objetivo de aprendizaje/i);
      expect(docObjInputs).toHaveLength(1);
      expect(screen.getByLabelText('Objetivo para todas las áreas').closest('td')).toHaveAttribute(
        'rowspan',
        '6'
      );
      docRender.unmount();

      // 3. Especialista: múltiples grados/áreas -> 1 único Objetivo y 1 única Matriz CAME (rowSpan=3 en General y 1 fila en pestaña CAME)
      (mockCurrentUserData as any).rol = 5;
      (mockCurrentUserData as any).region = 1;
      const espRender = render(<DirectorMatrizFoda role="especialista" />);
      expect(await screen.findByText('5°')).toBeInTheDocument();
      expect(screen.getAllByPlaceholderText(/escribe el objetivo de aprendizaje/i)).toHaveLength(1);
      const espObjTextarea = screen.getByLabelText('Objetivo para todas las áreas');
      expect(espObjTextarea).toHaveClass('text-center');
      expect(espObjTextarea.parentElement).toHaveClass(
        'sticky',
        'flex',
        'flex-col',
        'items-center',
        'justify-center'
      );
      expect(espObjTextarea.closest('td')).toHaveAttribute('rowspan', '3');
      const espAreaCell = screen.getByText('Área 1').closest('td');
      expect(espAreaCell?.firstElementChild).toHaveClass(
        'sticky',
        'flex',
        'flex-col',
        'items-center',
        'justify-center',
        'text-center'
      );
      const espCameInputs = screen.getAllByLabelText(/came corregir estrategias/i);
      expect(espCameInputs).toHaveLength(1);
      const espCameTdGeneral = espCameInputs[0].closest('td');
      expect(espCameTdGeneral).toHaveAttribute('rowspan', '3');
      expect(espCameTdGeneral?.closest('table')).toHaveClass('w-full', 'h-px');
      const espStickyGeneral = espCameTdGeneral?.firstElementChild as HTMLElement | null;
      expect(espStickyGeneral).toHaveAttribute('data-testid', 'came-sticky-wrapper');
      expect(espStickyGeneral).toHaveClass('sticky', 'flex', 'flex-col', 'w-full');
      expect(espStickyGeneral?.firstElementChild).toHaveClass('w-full', 'flex-1', 'h-full', 'flex', 'flex-col');

      const espFortInputsGeneral = screen.getAllByPlaceholderText('Fortalezas internas...');
      expect(espFortInputsGeneral).toHaveLength(2);
      expect(espFortInputsGeneral[0]).toHaveAttribute('data-foda-cell', '__AREA_FODA__1::fortalezas');
      expect(espFortInputsGeneral[0].closest('td')).toHaveAttribute('rowspan', '2');
      expect(espFortInputsGeneral[1]).toHaveAttribute('data-foda-cell', '__AREA_FODA__2::fortalezas');
      expect(espFortInputsGeneral[1].closest('td')).not.toHaveAttribute('rowspan');

      fireEvent.click(screen.getByRole('tab', { name: /matriz foda/i }));
      const espFortInputsTab = screen.getAllByPlaceholderText('Fortalezas internas...');
      expect(espFortInputsTab).toHaveLength(2);
      expect(espFortInputsTab[0]).toHaveAttribute('data-foda-cell', '__AREA_FODA__1::fortalezas');
      expect(espFortInputsTab[1]).toHaveAttribute('data-foda-cell', '__AREA_FODA__2::fortalezas');

      fireEvent.click(screen.getByRole('tab', { name: /matriz came/i }));
      expect(screen.getByTestId('unified-diagnostico-single-row')).toBeInTheDocument();
      expect(screen.getByText('Área 1')).toBeInTheDocument();
      expect(screen.getByText('Área 2')).toBeInTheDocument();
      expect(screen.getByText('4° - 5°')).toBeInTheDocument();
      expect(screen.queryByText('Todas las áreas')).not.toBeInTheDocument();
      const espCameTdTab = screen.getByLabelText(/came corregir estrategias/i).closest('td');
      expect(espCameTdTab).toHaveAttribute('rowspan', '2');
      const espStickyTab = espCameTdTab?.firstElementChild as HTMLElement | null;
      expect(espStickyTab).toHaveAttribute('data-testid', 'came-sticky-wrapper');
      expect(espStickyTab).toHaveClass('sticky', 'flex', 'flex-col', 'w-full');
      expect(espStickyTab?.firstElementChild).toHaveClass('w-full', 'flex-1', 'h-full', 'flex', 'flex-col');
      espRender.unmount();

      // 4. DREP (admin): al elegir UGEL puntual (Puno) ve TODAS las áreas juntas (rowSpan=3) igual que Especialista
      (mockCurrentUserData as any).rol = 4;
      delete (mockCurrentUserData as any).region;
      const adminRender = render(<DirectorMatrizFoda role="admin" />);
      fireEvent.click(await screen.findByRole('button', { name: /ugel: selecciona ugel o regional/i }));
      fireEvent.click(screen.getByRole('option', { name: 'Puno' }));

      expect(await screen.findByText('5°')).toBeInTheDocument();
      expect(screen.getByText('Área 1')).toBeInTheDocument();
      expect(screen.getByText('Área 2')).toBeInTheDocument();
      expect(screen.getAllByPlaceholderText(/escribe el objetivo de aprendizaje/i)).toHaveLength(1);
      expect(screen.getByLabelText('Objetivo para todas las áreas').closest('td')).toHaveAttribute(
        'rowspan',
        '3'
      );
      const adminCameInputs = screen.getAllByLabelText(/came corregir estrategias/i);
      expect(adminCameInputs).toHaveLength(1);
      expect(adminCameInputs[0].closest('td')).toHaveAttribute('rowspan', '3');
      const adminFortInputs = screen.getAllByPlaceholderText('Fortalezas internas...');
      expect(adminFortInputs).toHaveLength(2);
      fireEvent.change(adminFortInputs[0], {
        target: { value: 'Fortaleza Área 1 DREP' },
      });
      fireEvent.change(adminFortInputs[1], {
        target: { value: 'Fortaleza Área 2 DREP' },
      });

      fireEvent.change(adminCameInputs[0], {
        target: { value: 'Estrategia CAME regional unificada' },
      });
      fireEvent.click(screen.getByRole('button', { name: /guardar matriz foda/i }));
      await waitFor(() => {
        expect(mockSetDoc).toHaveBeenCalledWith(
          expect.anything(),
          expect.objectContaining({
            rows: expect.objectContaining({
              __AREA_FODA__1: expect.objectContaining({
                fortalezas: 'Fortaleza Área 1 DREP',
              }),
              __AREA_FODA__2: expect.objectContaining({
                fortalezas: 'Fortaleza Área 2 DREP',
              }),
              GLOBAL_CAMPANA: expect.objectContaining({
                matrizCame: expect.objectContaining({
                  corregir: { estrategias: 'Estrategia CAME regional unificada' },
                }),
              }),
            }),
          }),
          { merge: true }
        );
      });
      adminRender.unmount();
    } finally {
      mockCampanas[0].grados = origGrados;
      mockCategorias.splice(0, mockCategorias.length, ...origCats);
      (mockCurrentUserData as any).rol = origRol;
      delete (mockCurrentUserData as any).region;
    }
  });

  it('envía en la exportación el título, rol e institución/UGEL correctos para Docente, Director, Especialista y DREP', async () => {
    const origRol = (mockCurrentUserData as any).rol;
    const origRegion = (mockCurrentUserData as any).region;
    const prevOnSnapshotImpl = mockOnSnapshot.getMockImplementation();
    mockExportExcel.mockReset().mockResolvedValue(undefined);

    mockOnSnapshot.mockImplementation((ref: any, cb: (snap: any) => void) => {
      if (ref?.path === 'configuraciones/gestion_estrategica_tabs') {
        cb({
          exists: () => true,
          data: () => ({
            heroTitles: {
              admin: 'Título DREP Regional',
              especialista: 'Título Especialista UGEL',
              director: 'Título Director IE',
              docente: 'Título Docente Aula',
            },
          }),
        });
        return jest.fn();
      }
      cb({ exists: () => false, data: () => ({}) });
      return jest.fn();
    });

    mockGetDoc.mockImplementation(async (ref: { path: string }) => {
      if (ref.path === 'evaluaciones/eval_1') {
        return {
          exists: () => true,
          data: () => ({
            nombre: 'Evaluación Matemática 4°',
            grado: 4,
            categoria: 1,
            mesDelExamen: 3,
            añoDelExamen: '2026',
            nivelYPuntaje: [
              { nivel: 'Satisfactorio', min: 11, max: 20, color: 'nivelSatisfactorio' },
            ],
          }),
        };
      }
      return { exists: () => false, data: () => ({}) };
    });

    mockGetDocs.mockResolvedValue({
      empty: false,
      docs: [{ id: 'est_1', data: () => ({ seccion: 'A', puntaje: 18 }) }],
    });

    mockHttpsCallable.mockReturnValue(async () => ({
      data: {
        success: true,
        cached: true,
        totalEstudiantes: 1,
        estudiantes: [{ id: 'est_1', seccion: 'A', puntaje: 18 }],
        buckets: [
          {
            regionId: '1',
            seccion: 'A',
            distrito: 'Puno',
            caracteristica: 'Polidocente',
            count: 1,
            sumPuntaje: 18,
            satCount: 1,
            nivelCounts: { Satisfactorio: 1 },
          },
        ],
      },
    }));

    const triggerExcelExport = async () => {
      fireEvent.click(screen.getByRole('button', { name: /exportar/i }));
      fireEvent.click(await screen.findByRole('menuitem', { name: /excel/i }));
      await waitFor(() => expect(mockExportExcel).toHaveBeenCalled());
    };

    try {
      // 1. Docente
      (mockCurrentUserData as any).rol = 3;
      delete (mockCurrentUserData as any).region;
      const docRender = render(<DirectorMatrizFoda role="docente" />);
      await screen.findByText('Título Docente Aula');
      await screen.findByText('4°');
      await triggerExcelExport();
      expect(mockExportExcel).toHaveBeenLastCalledWith(
        expect.objectContaining({
          heroTitle: 'Título Docente Aula',
          roleLabel: 'Docente',
          institucion: 'IE 101 Prueba',
          isDocente: true,
          rows: expect.arrayContaining([
            expect.objectContaining({
              gradoLabel: '4°',
              seccion: 'A',
              evaluadosCount: 1,
            }),
          ]),
        })
      );
      docRender.unmount();

      // 2. Director
      mockExportExcel.mockClear();
      (mockCurrentUserData as any).rol = 2;
      const dirRender = render(<DirectorMatrizFoda role="director" />);
      await screen.findByText('Título Director IE');
      await screen.findByText('4°');
      await triggerExcelExport();
      expect(mockExportExcel).toHaveBeenLastCalledWith(
        expect.objectContaining({
          heroTitle: 'Título Director IE',
          roleLabel: 'Director',
          institucion: 'IE 101 Prueba',
          isDocente: false,
          isEspecialista: false,
        })
      );
      dirRender.unmount();

      // 3. Especialista
      mockExportExcel.mockClear();
      (mockCurrentUserData as any).rol = 1;
      (mockCurrentUserData as any).region = 1;
      const espRender = render(<DirectorMatrizFoda role="especialista" />);
      await screen.findByText('Título Especialista UGEL');
      await screen.findByText('4°');
      await triggerExcelExport();
      expect(mockExportExcel).toHaveBeenLastCalledWith(
        expect.objectContaining({
          heroTitle: 'Título Especialista UGEL',
          roleLabel: 'Especialista UGEL',
          institucion: 'UGEL Puno',
          isDocente: false,
          isEspecialista: true,
        })
      );
      espRender.unmount();

      // 4. DREP (admin) con UGEL específica
      mockExportExcel.mockClear();
      (mockCurrentUserData as any).rol = 4;
      delete (mockCurrentUserData as any).region;
      const adminRender = render(<DirectorMatrizFoda role="admin" />);
      await screen.findByText('Título DREP Regional');
      fireEvent.click(await screen.findByRole('button', { name: /área: todas las áreas/i }));
      fireEvent.click(screen.getByRole('option', { name: 'Área 1' }));
      fireEvent.click(await screen.findByRole('button', { name: /ugel: selecciona ugel o regional/i }));
      fireEvent.click(screen.getByRole('option', { name: 'Puno' }));
      await screen.findByText('4°');
      await triggerExcelExport();
      expect(mockExportExcel).toHaveBeenLastCalledWith(
        expect.objectContaining({
          heroTitle: 'Título DREP Regional',
          roleLabel: 'DREP',
          institucion: 'DREP - UGEL Puno',
          isDocente: false,
          isEspecialista: true,
        })
      );
      adminRender.unmount();
    } finally {
      if (prevOnSnapshotImpl) {
        mockOnSnapshot.mockImplementation(prevOnSnapshotImpl);
      }
      (mockCurrentUserData as any).rol = origRol;
      if (origRegion === undefined) {
        delete (mockCurrentUserData as any).region;
      } else {
        (mockCurrentUserData as any).region = origRegion;
      }
    }
  });

  it('aplica autoajuste (scroll snap) horizontal con scrollPaddingLeft para columnas fijas y encaje independiente en filas y columnas', async () => {
    const origRol = (mockCurrentUserData as any).rol;
    (mockCurrentUserData as any).rol = 2;

    try {
      mockGetDoc.mockImplementation(async (ref: { path: string }) => {
        if (ref.path === 'evaluaciones/eval_1') {
          return {
            exists: () => true,
            data: () => ({
              nombre: 'Evaluación Matemática 4°',
              grado: 4,
              categoria: 1,
              mesDelExamen: 3,
              añoDelExamen: '2026',
              nivelYPuntaje: [
                { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
                { nivel: 'Satisfactorio', min: 11, max: 20, color: 'nivelSatisfactorio' },
              ],
            }),
          };
        }
        return { exists: () => false, data: () => ({}) };
      });
      mockGetDocs.mockResolvedValue({
        empty: false,
        docs: [{ id: 'est_1', data: () => ({ seccion: 'A', puntaje: 18 }) }],
      });
      mockHttpsCallable.mockReturnValue(async () => ({
        data: {
          success: true,
          cached: true,
          totalEstudiantes: 1,
          buckets: [
            {
              seccion: 'A',
              count: 1,
              sumPuntaje: 18,
              satCount: 1,
              nivelCounts: { Satisfactorio: 1 },
            },
          ],
        },
      }));

      const { unmount } = render(<DirectorMatrizFoda role="director" />);
      await screen.findByText('4°');

      const table = screen.getByRole('table');
      const scrollContainer = table.parentElement as HTMLElement;
      expect(scrollContainer).toHaveClass('snap-proximity');
      // En pestaña General (con Objetivo 200 + Indicadores 250 + Grado 112 + 2px = 564px)
      expect(scrollContainer.style.scrollPaddingLeft).toBe('564px');

      // Columnas fijas (Grado) no tienen encaje horizontal; columnas desplazables sí
      const gradoTh = screen.getByText('Grado').closest('th') as HTMLElement;
      expect(gradoTh.style.scrollSnapAlign).toBe('');

      const fortTh = screen.getByText('Fortalezas').closest('th') as HTMLElement;
      const tendTh = screen.getByText('Tendencia / Gráfico').closest('th') as HTMLElement;
      const accionTh = screen.getByText('Acción estratégica').closest('th') as HTMLElement;
      const stageTh = table.querySelector('th[data-stage-color-idx="0"]') as HTMLElement;
      expect(stageTh).toBeInTheDocument();
      expect(fortTh.style.scrollSnapAlign).toBe('none start');
      expect(tendTh.style.scrollSnapAlign).toBe('none start');
      expect(accionTh.style.scrollSnapAlign).toBe('none start');
      expect(stageTh.style.scrollSnapAlign).toBe('none start');

      // Filas del cuerpo solo encajan verticalmente ('start none') para no interferir con X
      const firstBodyRow = table.querySelector('tbody tr') as HTMLElement;
      expect(firstBodyRow.style.scrollSnapAlign).toBe('start none');

      // Al cambiar a pestaña Matriz FODA (sin columna Objetivo -> Indicadores 250 + Grado 112 + 2px = 364px)
      fireEvent.click(screen.getByRole('tab', { name: /matriz foda/i }));
      const fodaScrollContainer = screen.getByRole('table').parentElement as HTMLElement;
      expect(fodaScrollContainer.style.scrollPaddingLeft).toBe('364px');
      expect(screen.getByText('Debilidades').closest('th')?.style.scrollSnapAlign).toBe('none start');

      unmount();
    } finally {
      (mockCurrentUserData as any).rol = origRol;
    }
  });

  it('evita que el título legado de directivo pise a Especialista, DREP y Docente asignando el título correspondiente por rol', async () => {
    const prevOnSnapshotImpl = mockOnSnapshot.getMockImplementation();
    mockOnSnapshot.mockImplementation((ref: any, cb: (snap: any) => void) => {
      if (ref?.path === 'configuraciones/gestion_estrategica_tabs') {
        cb({
          exists: () => true,
          data: () => ({
            heroTitle: 'Liderazgo directivo centrado en el aprendizaje',
            heroTitles: {
              admin: 'Liderazgo directivo centrado en el aprendizaje',
              especialista: 'Liderazgo directivo centrado en el aprendizaje',
              director: 'Liderazgo directivo centrado en el aprendizaje',
              docente: 'Liderazgo directivo centrado en el aprendizaje',
            },
          }),
        });
        return jest.fn();
      }
      cb({ exists: () => false, data: () => ({}) });
      return jest.fn();
    });

    try {
      const { unmount: unmountEsp } = render(<DirectorMatrizFoda role="especialista" />);
      expect(
        await screen.findByText('Liderazgo territorial centrado en el aprendizaje')
      ).toBeInTheDocument();
      unmountEsp();

      const { unmount: unmountAdmin } = render(<DirectorMatrizFoda role="admin" />);
      expect(
        await screen.findByText('Liderazgo territorial centrado en el aprendizaje')
      ).toBeInTheDocument();
      unmountAdmin();

      const { unmount: unmountDir } = render(<DirectorMatrizFoda role="director" />);
      expect(
        await screen.findByText('Liderazgo directivo centrado en el aprendizaje')
      ).toBeInTheDocument();
      unmountDir();

      const { unmount: unmountDoc } = render(<DirectorMatrizFoda role="docente" />);
      expect(
        await screen.findByText('Liderazgo pedagógico centrado en el aprendizaje')
      ).toBeInTheDocument();
      unmountDoc();
    } finally {
      if (prevOnSnapshotImpl) {
        mockOnSnapshot.mockImplementation(prevOnSnapshotImpl);
      }
    }
  });

  it('en DREP Regional + Todas las áreas carga cada área en paralelo progresivo y preserva ediciones mientras llega la segunda área', async () => {
    const origGrados = { ...mockCampanas[0].grados };
    const origCats = [...mockCategorias];
    const origRol = (mockCurrentUserData as any).rol;

    (mockCampanas[0] as any).grados = {
      '4_1': { etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_area1' }] },
      '4_2': { etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_area2' }] },
    };
    mockCategorias.splice(
      0,
      mockCategorias.length,
      { id: 1, descripcion: 'Matemática', categoria: 'Matemática' } as any,
      { id: 2, descripcion: 'Comunicación', categoria: 'Comunicación' } as any
    );
    (mockCurrentUserData as any).rol = 4;

    let resolveArea2!: (val: any) => void;
    const area2Promise = new Promise((res) => {
      resolveArea2 = res;
    });

    const buildMockEvalDoc = (nombre: string, cat: number) => ({
      exists: () => true,
      data: () => ({
        nombre,
        grado: 4,
        categoria: cat,
        mesDelExamen: 3,
        añoDelExamen: '2026',
        nivelYPuntaje: [
          { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
          { nivel: 'Satisfactorio', min: 11, max: 20, color: 'nivelSatisfactorio' },
        ],
      }),
    });

    try {
      mockGetDoc.mockImplementation(async (ref: { path: string }) => {
        if (ref.path === 'evaluaciones/eval_area1') return buildMockEvalDoc('Eval Mat', 1);
        if (ref.path === 'evaluaciones/eval_area2') return buildMockEvalDoc('Eval Com', 2);
        return { exists: () => false, data: () => ({}) };
      });

      mockGetDocs.mockResolvedValue({ docs: [] });

      mockHttpsCallable.mockImplementation((_fn: any, name: string) => {
        if (name === 'getPadronEstudiantesTerritorial') {
          return async () => ({
            data: {
              success: true,
              cached: true,
              totalEstudiantes: 10,
              buckets: [
                {
                  regionId: '1',
                  grado: 4,
                  seccion: 'A',
                  distrito: 'Puno',
                  caracteristica: 'Polidocente',
                  count: 10,
                },
              ],
            },
          });
        }
        return async (params: any) => {
          if (params?.idEvaluacion === 'eval_area1') {
            return {
              data: {
                success: true,
                cached: true,
                totalEstudiantes: 4,
                buckets: [
                  {
                    regionId: '1',
                    seccion: 'A',
                    distrito: 'Puno',
                    caracteristica: 'Polidocente',
                    count: 4,
                    sumPuntaje: 68,
                    satCount: 3,
                    nivelCounts: { Satisfactorio: 3, 'En Inicio': 1 },
                  },
                ],
              },
            };
          }
          if (params?.idEvaluacion === 'eval_area2') {
            return area2Promise;
          }
          return { data: { success: true, buckets: [] } };
        };
      });

      const { unmount } = render(<DirectorMatrizFoda role="admin" />);

      // Elegir Regional (Todas las UGELs) manteniendo Todas las áreas
      fireEvent.click(await screen.findByRole('button', { name: /ugel: selecciona ugel o regional/i }));
      fireEvent.click(screen.getByRole('option', { name: /regional \(todas las ugels\)/i }));

      // Matemática responde primero mientras Comunicación sigue cargando
      expect(await screen.findByText('Matemática')).toBeInTheDocument();
      expect(screen.getByText(/cargando áreas \(1\/2\): comunicación/i)).toBeInTheDocument();

      // Exportar y Guardar quedan protegidos mientras falta Comunicación, pero el DREP SÍ puede editar Matemática
      expect(screen.getByRole('button', { name: /exportar/i })).toBeDisabled();
      expect(screen.getByRole('button', { name: /guardar matriz foda/i })).toBeDisabled();

      const objTextarea = screen.getByLabelText('Objetivo para todas las áreas');
      fireEvent.change(objTextarea, { target: { value: 'Edición hecha durante carga progresiva' } });
      const fortMatTextarea = screen.getByPlaceholderText('Fortalezas internas...');
      expect(fortMatTextarea).toHaveAttribute('data-foda-cell', '__AREA_FODA__1::fortalezas');
      fireEvent.change(fortMatTextarea, { target: { value: 'Fortaleza Matemática sin perderse' } });

      // Ahora llega Comunicación (Área 2)
      await act(async () => {
        resolveArea2({
          data: {
            success: true,
            cached: true,
            totalEstudiantes: 5,
            buckets: [
              {
                regionId: '1',
                seccion: 'A',
                distrito: 'Puno',
                caracteristica: 'Polidocente',
                count: 5,
                sumPuntaje: 90,
                satCount: 4,
                nivelCounts: { Satisfactorio: 4, 'En Inicio': 1 },
              },
            ],
          },
        });
      });

      expect(await screen.findByText('Comunicación')).toBeInTheDocument();
      expect(screen.queryByText(/cargando áreas/i)).not.toBeInTheDocument();

      // Ediciones previas intactas y botones habilitados
      expect(screen.getByLabelText('Objetivo para todas las áreas')).toHaveValue(
        'Edición hecha durante carga progresiva'
      );
      const fortInputsAfter = screen.getAllByPlaceholderText('Fortalezas internas...');
      const matFortAfter = fortInputsAfter.find(
        (el) => el.getAttribute('data-foda-cell') === '__AREA_FODA__1::fortalezas'
      );
      expect(matFortAfter).toHaveValue('Fortaleza Matemática sin perderse');
      expect(screen.getByRole('button', { name: /exportar/i })).not.toBeDisabled();
      expect(screen.getByRole('button', { name: /guardar matriz foda/i })).not.toBeDisabled();

      unmount();
    } finally {
      mockCampanas[0].grados = origGrados;
      mockCategorias.splice(0, mockCategorias.length, ...origCats);
      (mockCurrentUserData as any).rol = origRol;
    }
  });

  it('muestra la subfila 2027 (1°) dentro de la fila de 1° (en General y Hitos y Proyección) para los 4 roles con N° y % editables', async () => {
    const origRol = (mockCurrentUserData as any).rol;
    const origRegion = (mockCurrentUserData as any).region;
    const origGrados = { ...mockCampanas[0].grados };
    const prevCallableImpl = mockHttpsCallable.getMockImplementation();
    const prevGetDocImpl = mockGetDoc.getMockImplementation();

    try {
      // Primero verificar que si NO existe 1° (solo 4°), no se agrega nada
      (mockCurrentUserData as any).rol = 2;
      delete (mockCurrentUserData as any).region;
      mockHttpsCallable.mockImplementation(() => async () => ({
        data: {
          success: true,
          buckets: [
            {
              evalId: 'eval_1',
              grado: 4,
              seccion: 'A',
              categoria: 1,
              count: 10,
              sumPuntaje: 150,
              satCount: 7,
              nivelCounts: { Satisfactorio: 7, Proceso: 3 },
            },
          ],
        },
      }));
      const noG1Render = render(<DirectorMatrizFoda role="director" />);
      await screen.findByText('4°');
      expect(screen.queryByTestId('incoming-grade-subrow-1-nivel_1')).not.toBeInTheDocument();
      fireEvent.click(screen.getByRole('tab', { name: /hitos y proyección/i }));
      expect(screen.queryByTestId('incoming-grade-subrow-1-nivel_1')).not.toBeInTheDocument();
      noG1Render.unmount();

      // Configurar campaña con 1° Primaria (1_1)
      (mockCampanas[0] as any).grados = {
        '1_1': { etapas: [{ nombre: 'Inicio', evaluacionId: 'eval_1' }] },
      };
      mockGetDoc.mockImplementation(async (ref: { path: string }) => {
        if (ref.path === 'evaluaciones/eval_1') {
          return {
            exists: () => true,
            data: () => ({
              nombre: 'Evaluación Matemática 1°',
              grado: 1,
              categoria: 1,
              mesDelExamen: 3,
              añoDelExamen: '2026',
              nivel: 1,
              nivelYPuntaje: [
                { nivel: 'En Inicio', min: 0, max: 10, color: 'nivelEnInicio' },
                { nivel: 'Proceso', min: 11, max: 15, color: 'nivelEnProceso' },
                { nivel: 'Satisfactorio', min: 16, max: 20, color: 'nivelSatisfactorio' },
              ],
            }),
          };
        }
        return { exists: () => false, data: () => ({}) };
      });

      // 1. Docente (con 2 secciones A y B -> 2027 (1°) aparece una sola vez en 1°)
      (mockCurrentUserData as any).rol = 3;
      delete (mockCurrentUserData as any).region;
      mockGetDocs.mockResolvedValue({
        docs: [
          {
            id: 'est_1a',
            data: () => ({
              grado: 1,
              seccion: 'A',
              dniDocente: '87654321',
              puntaje: 18,
              nivel: 'Satisfactorio',
            }),
          },
          {
            id: 'est_1b',
            data: () => ({
              grado: 1,
              seccion: 'B',
              dniDocente: '87654321',
              puntaje: 14,
              nivel: 'Proceso',
            }),
          },
        ],
      });
      const docRender = render(<DirectorMatrizFoda role="docente" />);
      await screen.findByText('1°');
      // Aparece en General dentro de la misma fila 1° (sin fila extra)
      const docSubGeneral = screen.getAllByTestId('incoming-grade-subrow-1-nivel_1');
      expect(docSubGeneral).toHaveLength(1);
      expect(docSubGeneral[0]).toHaveTextContent('2027 (1°)');
      expect(docSubGeneral[0].closest('tbody')?.children).toHaveLength(2); // Solo A y B

      // En Matriz FODA no aparece
      fireEvent.click(screen.getByRole('tab', { name: /matriz foda/i }));
      expect(screen.queryByTestId('incoming-grade-subrow-1-nivel_1')).not.toBeInTheDocument();

      // En Hitos y Proyección aparece y permite editar N° y % (acotado a 100)
      fireEvent.click(screen.getByRole('tab', { name: /hitos y proyección/i }));
      const docMetas = await screen.findByTestId('incoming-grade-metas-1-nivel_1');
      const docQty = within(docMetas).getByLabelText(/meta n° 2027 1°.*inicio/i);
      const docPct = within(docMetas).getByLabelText(/meta % 2027 1°.*inicio/i);
      expect(docQty).not.toHaveAttribute('readonly');
      expect(docPct).not.toHaveAttribute('readonly');
      fireEvent.change(docQty, { target: { value: '24' } });
      fireEvent.change(docPct, { target: { value: '125' } });
      expect(docQty).toHaveValue(24);
      expect(docPct).toHaveValue(100);
      docRender.unmount();

      // 2. Director (con 2 secciones A y B; solo docente de A envió 2027 (1°))
      const prevOnSnapshotImpl = mockOnSnapshot.getMockImplementation();
      mockOnSnapshot.mockImplementation((ref: any, cb: (snap: any) => void) => {
        const isDocenteQuery =
          ref?.ref?.path === 'gestion-estrategica-foda' &&
          Array.isArray(ref?.constraints) &&
          ref.constraints.some((c: any) => c.field === 'rol' && c.value === 'docente');
        if (isDocenteQuery) {
          cb({
            docs: [
              {
                id: '55556666_camp_1_2026',
                data: () => ({
                  rol: 'docente',
                  dniDirector: '87654321',
                  dniDocente: '55556666',
                  campanaId: 'camp_1',
                  year: 2026,
                  version: 1,
                  lastChangeMeta: {
                    autorDni: '55556666',
                    autorNombre: 'Rosa Mamani Quispe',
                    autorRol: 'docente',
                    tipo: 'edicion_directa',
                    fechaIso: '2026-12-20T18:00:00.000Z',
                  },
                  rows: {
                    '1_1__A': {
                      metasProximoAnio: { 0: { cantidad: '10', porcentaje: '80' } },
                    },
                    INGRESO_1_1__nivel_1__2027: {
                      metasProximoAnio: { 0: { cantidad: '18', porcentaje: '72' } },
                    },
                  },
                }),
              },
            ],
          });
          return jest.fn();
        }
        cb({ exists: () => false, data: () => ({}) });
        return jest.fn();
      });
      (mockCurrentUserData as any).rol = 2;
      delete (mockCurrentUserData as any).region;
      mockHttpsCallable.mockImplementation(() => async () => ({
        data: {
          success: true,
          buckets: [
            {
              evalId: 'eval_1',
              grado: 1,
              seccion: 'A',
              categoria: 1,
              count: 10,
              sumPuntaje: 150,
              satCount: 7,
              nivelCounts: { Satisfactorio: 7, Proceso: 3 },
            },
            {
              evalId: 'eval_1',
              grado: 1,
              seccion: 'B',
              categoria: 1,
              count: 12,
              sumPuntaje: 160,
              satCount: 8,
              nivelCounts: { Satisfactorio: 8, Proceso: 4 },
            },
          ],
        },
      }));
      const dirRender = render(<DirectorMatrizFoda role="director" />);
      await screen.findByText('1°');
      const dirSub = screen.getByTestId('incoming-grade-subrow-1-nivel_1');
      expect(dirSub).toHaveTextContent('2027 (1°)');
      expect(dirSub.closest('tbody')?.children).toHaveLength(1); // Solo la fila de 1°
      expect(within(dirSub).queryByText(/sin datos/i)).not.toBeInTheDocument();
      // Badge 1/2 y placeholder de suma en la celda N° del Director
      expect(screen.getByTestId('incoming-grade-count-1-nivel_1')).toHaveTextContent('1/2');
      const dirMetas = screen.getByTestId('incoming-grade-metas-1-nivel_1');
      expect(within(dirMetas).getByLabelText(/meta n° 2027 1°.*inicio/i)).toHaveAttribute(
        'placeholder',
        '18'
      );
      // Abrir modal de detalle al hacer clic en 2027 (1°)
      fireEvent.click(dirSub);
      const modal = await screen.findByRole('dialog');
      expect(within(modal).getByText(/proyecciones 2027 \(1°\) por sección/i)).toBeInTheDocument();
      expect(within(modal).getByText('Rosa Mamani Quispe')).toBeInTheDocument();
      expect(within(modal).getAllByText('18').length).toBeGreaterThanOrEqual(1);
      expect(within(modal).getAllByText('72%').length).toBeGreaterThanOrEqual(1);
      expect(within(modal).getByText(/pendiente de envío/i)).toBeInTheDocument();
      // Cerrar modal con Escape
      fireEvent.keyDown(window, { key: 'Escape' });
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      if (prevOnSnapshotImpl) mockOnSnapshot.mockImplementation(prevOnSnapshotImpl);
      dirRender.unmount();

      // 3. Especialista
      mockHttpsCallable.mockImplementation((_fn: any, name: string) => {
        if (name === 'getReporteEspecialista' || name === 'getResumenTerritorialMatriz') {
          return async () => ({
            data: {
              success: true,
              cached: true,
              totalEstudiantes: 10,
              buckets: [
                {
                  evalId: 'eval_1',
                  regionId: '1',
                  grado: 1,
                  seccion: 'A',
                  distrito: 'Tacna',
                  caracteristica: 'Polidocente',
                  count: 10,
                  sumPuntaje: 150,
                  satCount: 7,
                  nivelCounts: { Satisfactorio: 7, Proceso: 3 },
                },
              ],
            },
          });
        }
        return async () => ({ data: { success: true, totalEstudiantes: 10, buckets: [] } });
      });
      (mockCurrentUserData as any).rol = 1;
      (mockCurrentUserData as any).region = 1;
      const espRender = render(<DirectorMatrizFoda role="especialista" />);
      await screen.findByText('1°');
      const espSub = screen.getByTestId('incoming-grade-subrow-1-nivel_1');
      expect(espSub).toHaveTextContent('2027 (1°)');
      expect(espSub.closest('tbody')?.children).toHaveLength(1);
      espRender.unmount();

      // 4. Admin (DREP)
      (mockCurrentUserData as any).rol = 4;
      delete (mockCurrentUserData as any).region;
      const admRender = render(<DirectorMatrizFoda role="admin" />);
      expect(
        await screen.findByText(/selecciona una ugel o regional para comenzar/i)
      ).toBeInTheDocument();
      fireEvent.click(screen.getByRole('button', { name: /área: todas las áreas/i }));
      fireEvent.click(screen.getByRole('option', { name: 'Área 1' }));
      fireEvent.click(screen.getByRole('button', { name: /ugel: selecciona ugel o regional/i }));
      fireEvent.click(screen.getByRole('option', { name: /todas las ugels/i }));
      await screen.findByText('1°');
      const admSub = screen.getByTestId('incoming-grade-subrow-1-nivel_1');
      expect(admSub).toHaveTextContent('2027 (1°)');
      expect(admSub.closest('tbody')?.children).toHaveLength(1);
      admRender.unmount();
    } finally {
      mockCampanas[0].grados = origGrados;
      if (prevGetDocImpl) mockGetDoc.mockImplementation(prevGetDocImpl);
      if (prevCallableImpl) mockHttpsCallable.mockImplementation(prevCallableImpl);
      (mockCurrentUserData as any).rol = origRol;
      if (origRegion === undefined) {
        delete (mockCurrentUserData as any).region;
      } else {
        (mockCurrentUserData as any).region = origRegion;
      }
    }
  });
});
