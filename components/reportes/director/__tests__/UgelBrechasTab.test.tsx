import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import {
  UgelBrechasTab,
  buildUgelOptionsFromDirectores,
  aggregateStudentsIntoDirectors,
  calculateMetricasUgel,
} from '../UgelBrechasTab';
import { DEFAULT_BAREMO_DECISIONES } from '@/components/modals/ConfigurarBaremoModal';
import { clearReportCache } from '@/features/utils/reportCache';

// Mock de Firestore
jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  doc: jest.fn(),
  getDoc: jest.fn(() =>
    Promise.resolve({
      exists: () => true,
      data: () => ({
        grados: {
          '2_1': { ediId: 'eval-edi-1', ep1Id: 'eval-ep1-1', ep2Id: 'eval-ep2-1' },
          '2_2': { ediId: 'eval-edi-2', ep1Id: 'eval-ep1-2' },
        },
      }),
    })
  ),
  collection: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  onSnapshot: jest.fn(() => () => {}),
  setDoc: jest.fn(),
  getDocs: jest.fn(() =>
    Promise.resolve({
      empty: false,
      forEach: function (cb: any) {
        this.docs.forEach(cb);
      },
      docs: [
        {
          id: 'dir-1',
          data: () => ({
            id: 'dir-1',
            dniDirector: '11111111',
            region: 13,
            nombreInstitucion: 'I.E. SAN JUAN',
            institucion: 'I.E. SAN JUAN',
            evaluaciones: {
              'eval-ep1-1': {
                estudiantes: [
                  { id: 'est-1', seccion: 'A', respuestas: { p1: 'a', p2: 'b' } },
                ],
              },
            },
          }),
        },
      ],
    })
  ),
  orderBy: jest.fn(),
  limit: jest.fn(),
}));

// Mock de Firebase Functions
jest.mock('firebase/functions', () => ({
  getFunctions: jest.fn(() => ({})),
  httpsCallable: jest.fn(() => () =>
    Promise.resolve({ data: { success: true, estudiantes: [] } })
  ),
}));

// Mock del contexto global
jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    currentUserData: {
      dni: '99999999',
      rol: 1, // Especialista UGEL
      region: 13, // UGEL San Román
    },
    categorias: [
      { id: 1, categoria: 'LEE DIVERSOS TIPOS DE TEXTOS' },
      { id: 2, categoria: 'RESUELVE PROBLEMAS DE CANTIDAD' },
    ],
  }),
}));

// Mock de componentes secundarios
jest.mock('../DirectorBurbujasTab', () => {
  return function MockBurbujas(props: any) {
    return (
      <div
        data-testid="mock-ugel-burbujas"
        data-secciones={JSON.stringify(props.metricas?.secciones?.map((s: any) => s.id))}
      >
        <span>Burbujas UGEL Active</span>
      </div>
    );
  };
});

jest.mock('../DirectorDecisionesTab', () => {
  return function MockDecisiones(props: any) {
    return (
      <div
        data-testid="mock-ugel-decisiones"
        data-secciones={JSON.stringify(props.metricas?.secciones?.map((s: any) => s.id))}
      >
        <span>Decisiones UGEL Active</span>
      </div>
    );
  };
});

describe('UgelBrechasTab Component con SegmentedFilterBar', () => {
  const mockEvaluacion: any = {
    id: 'eval-ep1-1',
    nombre: 'Evaluación Progresiva 1 Comunicación',
    grado: 2,
    categoria: 1,
    mesDelExamen: 6,
  };

  const defaultProps: any = {
    evaluacion: mockEvaluacion,
    evaluacionesDb: [
      mockEvaluacion,
      {
        id: 'eval-edi-1',
        nombre: 'Evaluación Diagnóstica Comunicación',
        grado: 2,
        categoria: 1,
        mesDelExamen: 3,
      },
      {
        id: 'eval-ep2-1',
        nombre: 'Evaluación Progresiva 2 Comunicación',
        grado: 2,
        categoria: 1,
        mesDelExamen: 11,
      },
    ],
    preguntasRespuestas: [
      { id: 'p1', order: 1, pregunta: '¿Pregunta 1?', respuesta: 'a' },
      { id: 'p2', order: 2, pregunta: '¿Pregunta 2?', respuesta: 'b' },
    ],
    currentUserData: {
      dni: '99999999',
      rol: 1, // Especialista UGEL
      region: 13,
    },
    yearSelected: 2026,
    monthSelected: 6,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    clearReportCache();
  });

  it('renderiza la barra segmentada de filtros con Grado, Evaluación e Institución para especialista', async () => {
    await act(async () => {
      render(<UgelBrechasTab {...defaultProps} />);
    });

    // Barra de filtros segmentada y título
    const filterTitles = screen.getAllByText('Filtrar por');
    expect(filterTitles.length).toBeGreaterThan(0);

    // Filtros de Grado, Evaluación e Institución presentes
    expect(screen.getByText(/Grado:/i)).toBeInTheDocument();
    expect(screen.getByText(/Evaluación:/i)).toBeInTheDocument();
    expect(screen.getByText(/Institución:/i)).toBeInTheDocument();

    // No debe mostrar filtro de UGEL para especialista (fijada a su región)
    expect(screen.queryByText(/UGEL:/i)).not.toBeInTheDocument();
  });

  it('muestra filtro de UGEL cuando el usuario es administrador', async () => {
    const adminProps = {
      ...defaultProps,
      currentUserData: {
        dni: '00000000',
        rol: 3, // Administrador
        region: 13,
      },
    };

    await act(async () => {
      render(<UgelBrechasTab {...adminProps} />);
    });

    expect(screen.getByText(/UGEL:/i)).toBeInTheDocument();
  });

  it('permite alternar entre Matriz de Burbujas y Decisiones (UGEL)', async () => {
    await act(async () => {
      render(<UgelBrechasTab {...defaultProps} />);
    });

    const btnDecisiones = screen.getByRole('tab', { name: /Decisiones \(UGEL\)/i });
    await act(async () => {
      fireEvent.click(btnDecisiones);
    });

    expect(screen.getByTestId('mock-ugel-decisiones')).toBeInTheDocument();
    expect(screen.queryByTestId('mock-ugel-burbujas')).not.toBeInTheDocument();

    // En decisiones, el filtro de institución no se muestra
    expect(screen.queryByText(/Institución:/i)).not.toBeInTheDocument();
  });

  it('permite filtrar por institución con showSearch y restablecer con el botón Todas las I.E.', async () => {
    await act(async () => {
      render(<UgelBrechasTab {...defaultProps} />);
    });

    // Abrir dropdown de Institución
    const instBtn = screen.getByRole('button', { name: /Todas las instituciones/i });
    await act(async () => {
      fireEvent.click(instBtn);
    });

    // Debe mostrar input de búsqueda porque showSearch es true
    expect(screen.getByPlaceholderText(/Buscar institución/i)).toBeInTheDocument();

    // Seleccionar I.E. SAN JUAN
    const opcionSanJuan = screen.getByRole('option', { name: /I.E. SAN JUAN/i });
    await act(async () => {
      fireEvent.click(opcionSanJuan);
    });

    // Debe aparecer el botón de restablecer "Todas las I.E."
    const resetBtns = screen.getAllByRole('button', { name: /Todas las I.E./i });
    expect(resetBtns.length).toBeGreaterThan(0);
    const resetBtn = resetBtns[0];

    // Hacer clic en restablecer
    await act(async () => {
      fireEvent.click(resetBtn);
    });

    // Vuelve al estado inicial "Todas las instituciones"
    expect(screen.getByRole('button', { name: /Todas las instituciones/i })).toBeInTheDocument();
  });

  it('detecta automáticamente etapas nuevas de la matriz como EP3 en el selector de evaluaciones', async () => {
    const firestore = require('firebase/firestore');
    firestore.getDoc.mockResolvedValueOnce({
      exists: () => true,
      data: () => ({
        grados: {
          '2_1': {
            etapas: [
              { id: 'edi', codigo: 'EDI', nombre: 'Evaluación Diagnóstica / de Inicio', evaluacionId: 'eval-edi-1' },
              { id: 'ep1', codigo: 'EP1', nombre: 'Evaluación Progresiva 1', evaluacionId: 'eval-ep1-1' },
              { id: 'ep2', codigo: 'EP2', nombre: 'Evaluación Progresiva 2', evaluacionId: 'eval-ep2-1' },
              { id: 'ep3', codigo: 'EP3', nombre: 'Evaluación Progresiva 3', evaluacionId: 'eval-ep3-1' },
            ],
          },
        },
      }),
    });

    await act(async () => {
      render(
        <UgelBrechasTab
          {...defaultProps}
          evaluacionesDb={[
            ...(defaultProps.evaluacionesDb || []),
            { id: 'eval-ep3-1', nombre: 'Progresiva 3', grado: 2, categoria: 1, mesDelExamen: 10 },
          ]}
        />
      );
    });

    const evalBtn = screen.getByRole('button', { name: /EP1 · Progresiva 1/i });
    await act(async () => {
      fireEvent.click(evalBtn);
    });

    expect(screen.getByRole('option', { name: /EP3 · Progresiva 3/i })).toBeInTheDocument();
  });

  it('filtra el dropdown de UGEL para mostrar solo las UGELs que tienen datos reales y auto-selecciona la primera disponible', async () => {
    const firestore = require('firebase/firestore');
    firestore.getDocs.mockResolvedValueOnce({
      empty: false,
      forEach: function (cb: any) {
        this.docs.forEach(cb);
      },
      docs: [
        {
          id: 'dir-omiso',
          data: () => ({
            id: 'dir-omiso',
            dniDirector: '00000001',
            region: 1, // Puno (omiso, sin datos)
            institucion: 'I.E. OMISA',
            totalEstudiantes: 0,
            participo: false,
          }),
        },
        {
          id: 'dir-azangaro',
          data: () => ({
            id: 'dir-azangaro',
            dniDirector: '22222222',
            region: 2, // Azángaro (con datos)
            institucion: 'I.E. AZANGARO',
            totalEstudiantes: 10,
            participo: true,
            preguntas: { '1': { total: 10, A: 8, B: 2 } },
          }),
        },
      ],
    });

    const adminProps = {
      ...defaultProps,
      currentUserData: {
        dni: '00000000',
        rol: 4, // Admin
        region: 1, // Default Puno (no tiene datos)
      },
    };

    await act(async () => {
      render(<UgelBrechasTab {...adminProps} />);
    });

    // Debe haber auto-seleccionado San Román (id 2, única UGEL con datos)
    const ugelBtn = screen.getByRole('button', { name: /UGEL San Román/i });
    expect(ugelBtn).toBeInTheDocument();

    await act(async () => {
      fireEvent.click(ugelBtn);
    });

    expect(screen.getByRole('option', { name: /UGEL San Román/i })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /UGEL Puno/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /UGEL Melgar/i })).not.toBeInTheDocument();
  });

  describe('helpers de UGEL y desglose EDI', () => {
    it('buildUgelOptionsFromDirectores excluye directores omisos o sin estudiantes', () => {
      const options = buildUgelOptionsFromDirectores([
        { id: 'd1', region: 1, totalEstudiantes: 0, participo: false },
        { id: 'd2', region: 2, totalEstudiantes: 0 },
        { id: 'd3', region: 13, totalEstudiantes: 15, participo: true },
        { id: 'd4', region: 13, totalEstudiantes: 5, participo: true },
      ]);

      expect(options).toHaveLength(1);
      expect(options[0].value).toBe('13');
      expect(options[0].label).toMatch(/Azángaro/i);
      expect(options[0].badge).toBe('2 I.E.');
    });

    it('calculateMetricasUgel no genera 100% falso cuando un consolidado carece de desglose de preguntas', () => {
      const directoresSinPreguntas = [
        {
          id: 'dir-json-1',
          dniDirector: '12345678',
          institucion: 'IE 70078',
          region: 13,
          totalEstudiantes: 29,
          participo: true,
        },
      ];
      const preguntas: any[] = [
        { id: 'p1', order: 1, respuesta: 'a' },
        { id: 'p2', order: 2, respuesta: 'b' },
      ];

      const res = calculateMetricasUgel(
        directoresSinPreguntas,
        preguntas,
        DEFAULT_BAREMO_DECISIONES,
        'San Román'
      );

      expect(res.secciones[0].preguntas[1].totalEstudiantes).toBe(0);
      expect(res.secciones[0].preguntas[1].prevPct).toBe(0);
      expect(res.secciones[0].avgPrev).toBe(0);
    });

    it('aggregateStudentsIntoDirectors y reporteEstudiantes calculan aciertos reales en evaluaciones EDI', () => {
      const preguntas: any[] = [
        { id: 'q1', order: 1, respuesta: 'a' },
        { id: 'q2', order: 2, respuesta: 'b' },
      ];
      const baseDirectores = [
        {
          id: '11111111',
          dniDirector: '11111111',
          institucion: 'IE 70078',
          region: 13,
          totalEstudiantes: 2,
          participo: true,
        },
      ];
      const students = [
        { dniDirector: '11111111', region: 13, respuestas: { q1: 'a', q2: 'c' } },
        { dniDirector: '11111111', region: 13, respuestas: { q1: 'a', q2: 'b' } },
      ];

      const enriched = aggregateStudentsIntoDirectors(students, preguntas, baseDirectores);
      const res = calculateMetricasUgel(
        enriched,
        preguntas,
        DEFAULT_BAREMO_DECISIONES,
        'San Román'
      );

      expect(res.secciones[0].preguntas[1].correctas).toBe(2);
      expect(res.secciones[0].preguntas[1].prevPct).toBe(0);
      expect(res.secciones[0].preguntas[2].correctas).toBe(1);
      expect(res.secciones[0].preguntas[2].prevPct).toBe(50);

      // También soporta reporteEstudiantes legacy
      const legacyDir = [
        {
          id: '22222222',
          dniDirector: '22222222',
          institucion: 'IE LEGACY',
          region: 13,
          totalEstudiantes: 4,
          reporteEstudiantes: [
            { id: 'q1', a: 3, b: 1, c: 0, d: 0, total: 0 },
            { id: 'q2', a: 0, b: 2, c: 2, d: 0, total: 4 },
          ],
        },
      ];
      const legacyRes = calculateMetricasUgel(
        legacyDir,
        preguntas,
        DEFAULT_BAREMO_DECISIONES,
        'San Román'
      );
      expect(legacyRes.secciones[0].preguntas[1].prevPct).toBe(25);
      expect(legacyRes.secciones[0].preguntas[2].prevPct).toBe(50);
    });

    it('empareja DNI con o sin ceros iniciales y completa solo a directores sin desglose previo', () => {
      const preguntas: any[] = [
        { id: 'q1', order: 1, respuesta: 'a' },
      ];
      const existing = [
        {
          id: 'dir-con-datos',
          dniDirector: '99998888',
          region: 13,
          totalEstudiantes: 5,
          preguntas: { '1': { total: 5, A: 5 } },
        },
        {
          id: 'dir-sin-datos',
          dniDirector: '01234567',
          institucion: 'IE 70143',
          region: 13,
          totalEstudiantes: 3,
        },
      ];
      const students = [
        // DNI sin cero inicial, pero corresponde a '01234567'
        { dniDirector: '1234567', region: 13, respuestas: { q1: 'a' } },
        { dniDirector: '1234567', region: 13, respuestas: { q1: 'b' } },
        { dniDirector: '1234567', region: 13, respuestas: { q1: { alternativa: 'a' } } },
      ];

      const merged = aggregateStudentsIntoDirectors(students, preguntas, existing);
      expect(merged).toHaveLength(2);
      // Conserva los datos originales del primero
      expect(merged[0].preguntas['1'].A).toBe(5);
      // Enriquece el segundo emparejando '01234567' con '1234567'
      expect(merged[1].preguntas['1']).toEqual({ total: 3, A: 2, B: 1 });
    });
  });

  describe('caché inteligente y detección de cambios al cambiar de pestaña', () => {
    it('no vuelve a consultar consolidados si reporteUltimaActualizacion no cambió y sí recarga cuando cambia', async () => {
      const firestore = require('firebase/firestore');
      const prevDocImpl = firestore.doc.getMockImplementation();
      const prevGetDocImpl = firestore.getDoc.getMockImplementation();

      let currentVersionMs = 10000;
      firestore.doc.mockImplementation((_db: any, ...segments: string[]) => ({
        path: segments.join('/'),
      }));
      firestore.getDoc.mockImplementation((ref: any) => {
        if (ref?.path?.startsWith('evaluaciones/')) {
          return Promise.resolve({
            exists: () => true,
            id: 'eval-ep1-1',
            data: () => ({
              ...mockEvaluacion,
              reporteUltimaActualizacion: { toMillis: () => currentVersionMs },
            }),
          });
        }
        return Promise.resolve({
          exists: () => true,
          data: () => ({
            grados: {
              '2_1': { ediId: 'eval-edi-1', ep1Id: 'eval-ep1-1', ep2Id: 'eval-ep2-1' },
            },
          }),
        });
      });

      const propsWithVersion = {
        ...defaultProps,
        evaluacion: {
          ...mockEvaluacion,
          reporteUltimaActualizacion: { toMillis: () => 10000 },
        },
        evaluacionesDb: [
          {
            ...mockEvaluacion,
            reporteUltimaActualizacion: { toMillis: () => 10000 },
          },
        ],
      };

      try {
        // 1. Primer montaje: carga inicial
        let unmountFirst: () => void;
        await act(async () => {
          const rendered = render(<UgelBrechasTab {...propsWithVersion} />);
          unmountFirst = rendered.unmount;
        });
        const initialGetDocsCalls = firestore.getDocs.mock.calls.length;
        expect(initialGetDocsCalls).toBeGreaterThan(0);

        unmountFirst!();
        firestore.getDocs.mockClear();

        // 2. Segundo montaje (simulando volver a la pestaña) sin cambios en BD
        let unmountSecond: () => void;
        await act(async () => {
          const rendered = render(<UgelBrechasTab {...propsWithVersion} />);
          unmountSecond = rendered.unmount;
        });
        expect(firestore.getDocs).not.toHaveBeenCalled();

        unmountSecond!();
        firestore.getDocs.mockClear();

        // 3. Tercer montaje con nuevo timestamp en Firestore -> debe volver a leer
        currentVersionMs = 20000;
        await act(async () => {
          render(<UgelBrechasTab {...propsWithVersion} />);
        });
        expect(firestore.getDocs).toHaveBeenCalled();
      } finally {
        firestore.doc.mockImplementation(prevDocImpl);
        firestore.getDoc.mockImplementation(prevGetDocImpl);
      }
    });
  });
});
