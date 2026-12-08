import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { DirectorEvolucionEstudiantesTab } from '../DirectorEvolucionEstudiantesTab';

jest.mock('react-chartjs-2', () => ({
  Line: () => <div data-testid="mock-line-chart" />,
  Radar: () => <div data-testid="mock-radar-chart" />,
}));

jest.mock('@/features/hooks/useNivelesActuacionesConfig', () => ({
  useNivelesActuacionesConfig: () => ({ niveles: [] }),
  determinarNivelActuacion: () => ({ key: 'autonomia', label: 'Autonomía' }),
}));

const mockResolverCategorias = jest.fn((..._args: any[]) => null as any);
jest.mock('@/features/hooks/useCategoriasHabilidadesConfig', () => ({
  useCategoriasHabilidadesConfig: () => ({ esquemas: [] }),
  resolverCategoriasParaEvaluacion: (...args: any[]) => mockResolverCategorias(...args),
}));

jest.mock('@/components/reportes/estudiante/DocenteActuacionesRadarChart', () => ({
  DocenteActuacionesRadarChart: (props: any) => (
    <div
      data-testid="mock-actuaciones-radar"
      data-cats-count={props.categoriasHabilidades?.length ?? 0}
    />
  ),
  DocenteRadarControls: () => <div data-testid="mock-radar-controls" />,
  loadStoredCardAdjustments: () => ({}),
  saveStoredTextScale: jest.fn(),
  loadStoredCenterChartType: () => 'bar',
}));

jest.mock('../DirectorSeccionRadarChart', () => ({
  DirectorSeccionRadarChart: (props: any) => (
    <div
      data-testid="mock-director-seccion-radar"
      data-cats-count={props.categoriasHabilidades?.length ?? 0}
    />
  ),
}));

const buildMockStudent = (overrides: {
  dni: string;
  nombres: string;
  apellidos: string;
  grado?: string;
  seccion?: string;
  dniDocente?: string;
  puntaje?: number;
  nivel?: string;
}) => {
  const puntaje = overrides.puntaje ?? 10;
  const nivel = overrides.nivel ?? 'En Inicio';
  const nivelColor = puntaje >= 14 ? '#10b981' : '#ef4444';
  const etapa = {
    etapaKey: 'edi',
    label: 'EDI (Diagnóstica)',
    evaluacionId: 'eval-edi-1',
    puntaje,
    maxPuntaje: 20,
    nivel,
    nivelColor,
    respuestasCorrectas: puntaje,
    totalPreguntas: 20,
    porcentaje: (puntaje / 20) * 100,
    actuacionesResultados: { 1: puntaje >= 14 ? 2 : 1 },
  };
  const nombreCompleto = `${overrides.apellidos} ${overrides.nombres}`;
  return {
    dni: overrides.dni,
    nombres: overrides.nombres,
    apellidos: overrides.apellidos,
    nombresApellidos: nombreCompleto,
    nombreCompleto,
    seccion: overrides.seccion ?? '2',
    grado: overrides.grado ?? '1',
    dniDocente: overrides.dniDocente ?? '77777777',
    etapas: { edi: etapa },
    historial: [etapa],
    puntajeInicial: puntaje,
    puntajeFinal: puntaje,
    deltaPuntaje: 0,
    nivelInicial: nivel,
    nivelFinal: nivel,
    estadoTrayectoria: puntaje >= 14 ? 'superacion' : 'estable',
    porcentajeAsistencia: 100,
    diferenciaConAula: 0,
  };
};

const defaultMockStudents = [
  buildMockStudent({
    dni: '1001',
    nombres: 'ANA',
    apellidos: 'PEREZ',
    grado: '1',
    seccion: '2',
    dniDocente: '77777777',
    puntaje: 10,
    nivel: 'En Inicio',
  }),
  buildMockStudent({
    dni: '6001',
    nombres: 'CARLOS SEXTO',
    apellidos: 'LOPEZ',
    grado: '6',
    seccion: '2',
    dniDocente: '77777777',
    puntaje: 20,
    nivel: 'Satisfactorio',
  }),
];

let mockStudentsData = [...defaultMockStudents];
let mockEtapasConfiguradas = [
  { key: 'edi', id: 'eval-edi-1', label: 'EDI (Diagnóstica)', order: 1 },
];

jest.mock('@/components/reportes/estudiante/useDocenteEvolucionEstudiantes', () => {
  const actual = jest.requireActual('@/components/reportes/estudiante/useDocenteEvolucionEstudiantes');
  return {
    ...actual,
    useDocenteEvolucionEstudiantes: () => ({
      etapasConfiguradas: mockEtapasConfiguradas,
      catalogoActuaciones: [{ order: 1, actuacion: 'Actuación 1', pregunta: 'Pregunta 1' }],
      kpis: {
        totalEstudiantes: mockStudentsData.length,
        totalSuperacion: mockStudentsData.length,
        totalEstable: 0,
        totalAlerta: 0,
        promedioAulaActual: 15,
        deltaPromedioAula: 0,
        promediosPorEtapa: { edi: 15 },
        conteosPorEtapa: { edi: mockStudentsData.length },
      },
      loading: false,
      error: null,
      refetch: jest.fn(),
      estudiantesEvolutivos: mockStudentsData,
    }),
  };
});

describe('DirectorEvolucionEstudiantesTab - Aislamiento por grado y docente', () => {
  beforeEach(() => {
    mockStudentsData = [...defaultMockStudents];
  });
  it('excluye estudiantes de otros grados en el resumen de salón, modal Evolución del Salón y Vista por Estudiante', () => {
    const docentesMap = new Map<string, string>([['77777777', 'NORMA MAMANI OCHOA']]);

    render(
      <DirectorEvolucionEstudiantesTab
        evaluacion={{
          id: 'eval-edi-1',
          nombre: 'EDI 1ro',
          grado: 1,
          categoria: 1,
          añoDelExamen: '2026',
          mesDelExamen: '4',
          tipoDeEvaluacion: '1',
        }}
        dniDirector="12345678"
        docentesMap={docentesMap}
        currentEstudiantes={[]}
        yearSelected={2026}
        monthSelected={4}
      />
    );

    // Abrir el modal haciendo clic en la fila de Sección b y validar que sólo contabiliza 1 alumno (1° grado)
    const row = screen.getByText(/Prof\. NORMA MAMANI OCHOA/i).closest('tr');
    expect(row).not.toBeNull();
    expect(row?.textContent).toMatch(/1\s*alumnos/i);
    expect(row?.textContent).not.toMatch(/2\s*alumnos/i);
    fireEvent.click(row!);

    // En el modal "Evolución del Salón" debe mostrar 1 estudiante (no 2) y promedio 10 (no 15)
    expect(screen.getByText(/1 estudiantes • 1ro grado/i)).toBeInTheDocument();
    expect(screen.getByText('Sección b (1 alumnos)')).toBeInTheDocument();

    // Cambiar a "Vista por Estudiante" y confirmar que sólo existe PEREZ ANA y NO LOPEZ CARLOS SEXTO
    fireEvent.click(screen.getByRole('tab', { name: /Vista por Estudiante/i }));
    expect(screen.getByText('PEREZ ANA')).toBeInTheDocument();
    expect(screen.queryByText('LOPEZ CARLOS SEXTO')).not.toBeInTheDocument();
    expect(screen.getByText(/Estudiante 1 de 1/i)).toBeInTheDocument();
  });

  it('filtra estudiantes cuyos docentes no pertenecen al Director cuando se pasa docentesDeDirectores', () => {
    mockStudentsData = [
      buildMockStudent({
        dni: '1001',
        nombres: 'ANA',
        apellidos: 'PEREZ',
        grado: '1',
        seccion: '2',
        dniDocente: '02424194',
        puntaje: 14,
        nivel: 'En Proceso',
      }),
      buildMockStudent({
        dni: '1002',
        nombres: 'MARIA',
        apellidos: 'QUISPE',
        grado: '1',
        seccion: '2',
        dniDocente: '2424194',
        puntaje: 16,
        nivel: 'Satisfactorio',
      }),
      buildMockStudent({
        dni: '1003',
        nombres: 'PEDRO EXTERNO',
        apellidos: 'SOTO',
        grado: '1',
        seccion: '2',
        dniDocente: '20038053',
        puntaje: 8,
        nivel: 'En Inicio',
      }),
    ];

    const docentesMap = new Map<string, string>([
      ['02424194', 'NORMA MAMANI OCHOA'],
      ['20038053', 'DOCENTE OTRO COLEGIO'],
    ]);

    render(
      <DirectorEvolucionEstudiantesTab
        evaluacion={{
          id: 'eval-edi-1',
          nombre: 'EDI 1ro',
          grado: 1,
          categoria: 1,
          añoDelExamen: '2026',
          mesDelExamen: '4',
          tipoDeEvaluacion: '1',
        }}
        dniDirector="12345678"
        docentesMap={docentesMap}
        docentesDeDirectores={[{ dni: '02424194', nombres: 'NORMA', apellidos: 'MAMANI OCHOA' }]}
        currentEstudiantes={[]}
        yearSelected={2026}
        monthSelected={4}
      />
    );

    const row = screen.getByText(/Prof\. NORMA MAMANI OCHOA/i).closest('tr');
    expect(row).not.toBeNull();
    expect(row?.textContent).toMatch(/2\s*alumnos/i);
    expect(screen.queryByText(/DOCENTE OTRO COLEGIO/i)).not.toBeInTheDocument();

    fireEvent.click(row!);
    expect(screen.getByText('Sección b (2 alumnos)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Vista por Estudiante/i }));
    expect(screen.getByText('PEREZ ANA')).toBeInTheDocument();
    expect(screen.getByText(/Estudiante 1 de 2/i)).toBeInTheDocument();
    fireEvent.click(screen.getByTitle(/Siguiente estudiante/i));
    expect(screen.getByText('QUISPE MARIA')).toBeInTheDocument();
    expect(screen.queryByText('SOTO PEDRO EXTERNO')).not.toBeInTheDocument();
  });

  it('separa la misma sección en filas independientes cuando hay más de un docente perteneciente al Director', () => {
    mockStudentsData = [
      buildMockStudent({
        dni: '1001',
        nombres: 'ANA',
        apellidos: 'PEREZ',
        grado: '1',
        seccion: '2',
        dniDocente: '02424194',
        puntaje: 14,
      }),
      buildMockStudent({
        dni: '1002',
        nombres: 'LUIS',
        apellidos: 'RAMOS',
        grado: '1',
        seccion: '2',
        dniDocente: '20038053',
        puntaje: 18,
      }),
    ];

    const docentesMap = new Map<string, string>([
      ['02424194', 'NORMA MAMANI OCHOA'],
      ['20038053', 'CARLOS VEGA RUIZ'],
    ]);

    render(
      <DirectorEvolucionEstudiantesTab
        evaluacion={{
          id: 'eval-edi-1',
          nombre: 'EDI 1ro',
          grado: 1,
          categoria: 1,
          añoDelExamen: '2026',
          mesDelExamen: '4',
          tipoDeEvaluacion: '1',
        }}
        dniDirector="12345678"
        docentesMap={docentesMap}
        docentesDeDirectores={[
          { dni: '02424194', nombres: 'NORMA', apellidos: 'MAMANI OCHOA' },
          { dni: '20038053', nombres: 'CARLOS', apellidos: 'VEGA RUIZ' },
        ]}
        currentEstudiantes={[]}
        yearSelected={2026}
        monthSelected={4}
      />
    );

    const normaRow = screen.getByText(/Prof\. NORMA MAMANI OCHOA/i).closest('tr');
    const carlosRow = screen.getByText(/Prof\. CARLOS VEGA RUIZ/i).closest('tr');
    expect(normaRow).not.toBeNull();
    expect(carlosRow).not.toBeNull();
    expect(normaRow).not.toBe(carlosRow);
    expect(normaRow?.textContent).toMatch(/1\s*alumnos/i);
    expect(carlosRow?.textContent).toMatch(/1\s*alumnos/i);

    fireEvent.click(normaRow!);
    expect(screen.getByText('Sección b • Prof. NORMA MAMANI OCHOA (1 alumnos)')).toBeInTheDocument();
    expect(screen.getByText('Sección b • Prof. CARLOS VEGA RUIZ (1 alumnos)')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('tab', { name: /Vista por Estudiante/i }));
    expect(screen.getByText('PEREZ ANA')).toBeInTheDocument();
    expect(screen.getByText(/Estudiante 1 de 1/i)).toBeInTheDocument();
    expect(screen.queryByText('RAMOS LUIS')).not.toBeInTheDocument();
  });

  it('inicia la Comparativa de Salones en etapa Global con el radar SVG y botón Global activo', () => {
    render(
      <DirectorEvolucionEstudiantesTab
        evaluacion={{
          id: 'eval-edi-1',
          nombre: 'EDI 1ro',
          grado: 1,
          categoria: 1,
          añoDelExamen: '2026',
          mesDelExamen: '4',
          tipoDeEvaluacion: '1',
        }}
        dniDirector="12345678"
        currentEstudiantes={[]}
        yearSelected={2026}
        monthSelected={4}
      />
    );

    const globalBtn = screen.getByTestId('comp-etapa-global-btn');
    expect(globalBtn).toHaveTextContent('Global');
    expect(globalBtn.className).toContain('bg-slate-900');
    expect(screen.getByTestId('director-comparativa-radar-container')).toBeInTheDocument();
    expect(screen.getByTestId('director-comparativa-claro-svg')).toBeInTheDocument();
  });

  it('propaga categoriasHabilidades hacia el radar de salón y el radar individual de estudiante en el modal', () => {
    mockResolverCategorias.mockReturnValue({
      id: 'esq-1',
      nombre: 'Esquema Test',
      totalPreguntas: 1,
      categorias: [
        { id: 'c1', nombre: 'Cat 1', desde: 1, hasta: 1, color: '#3b82f6' },
        { id: 'c2', nombre: 'Cat 2', desde: 2, hasta: 2, color: '#10b981' },
      ],
    });

    try {
      render(
        <DirectorEvolucionEstudiantesTab
          evaluacion={{
            id: 'eval-edi-1',
            nombre: 'EDI 1ro',
            grado: 1,
            categoria: 1,
            añoDelExamen: '2026',
            mesDelExamen: '4',
            tipoDeEvaluacion: '1',
          }}
          dniDirector="12345678"
          currentEstudiantes={[]}
          yearSelected={2026}
          monthSelected={4}
        />
      );

      // Abrir modal de la primera sección
      const evolucionButtons = screen.getAllByRole('button', { name: /^Evolución$/i });
      fireEvent.click(evolucionButtons[0]);

      expect(screen.getByTestId('mock-director-seccion-radar')).toHaveAttribute(
        'data-cats-count',
        '2'
      );

      // Cambiar a Vista por Estudiante -> muestra DocenteActuacionesRadarChart con las 2 categorías
      fireEvent.click(screen.getByRole('tab', { name: /Vista por Estudiante/i }));
      expect(screen.getByTestId('mock-actuaciones-radar')).toHaveAttribute(
        'data-cats-count',
        '2'
      );
    } finally {
      mockResolverCategorias.mockReset();
      mockResolverCategorias.mockReturnValue(null);
    }
  });

  it('oculta el anillo exterior de categorías en todos los gráficos cuando showCategoriasOuterRing es false', () => {
    mockResolverCategorias.mockReturnValue({
      id: 'esq-1',
      nombre: 'Esquema Test',
      totalPreguntas: 1,
      categorias: [{ id: 'c1', nombre: 'Cat 1', desde: 1, hasta: 1, color: '#3b82f6' }],
    });

    try {
      render(
        <DirectorEvolucionEstudiantesTab
          evaluacion={{
            id: 'eval-edi-1',
            nombre: 'EDI 1ro',
            grado: 1,
            categoria: 1,
            añoDelExamen: '2026',
            mesDelExamen: '4',
            tipoDeEvaluacion: '1',
          }}
          dniDirector="12345678"
          currentEstudiantes={[]}
          yearSelected={2026}
          monthSelected={4}
          showCategoriasOuterRing={false}
        />
      );

      expect(screen.queryByTestId('diana-categorias-outer-ring')).not.toBeInTheDocument();

      const evolucionButtons = screen.getAllByRole('button', { name: /^Evolución$/i });
      fireEvent.click(evolucionButtons[0]);
      expect(screen.getByTestId('mock-director-seccion-radar')).toHaveAttribute(
        'data-cats-count',
        '0'
      );

      fireEvent.click(screen.getByRole('tab', { name: /Vista por Estudiante/i }));
      expect(screen.getByTestId('mock-actuaciones-radar')).toHaveAttribute(
        'data-cats-count',
        '0'
      );
    } finally {
      mockResolverCategorias.mockReset();
      mockResolverCategorias.mockReturnValue(null);
    }
  });

  it('permite seleccionar múltiples etapas en la Comparativa de Salones para comparar una misma sección entre etapas', () => {
    const prevEtapas = mockEtapasConfiguradas;
    mockEtapasConfiguradas = [
      { key: 'edi', id: 'eval-edi-1', label: 'EDI (Diagnóstica)', order: 1 },
      { key: 'ep1', id: 'eval-ep1-1', label: 'EP1 (Progresiva 1)', order: 2 },
    ];
    try {
      render(
        <DirectorEvolucionEstudiantesTab
          evaluacion={{
            id: 'eval-edi',
            nombre: 'Evaluación Diagnóstica',
            grado: 1,
            categoria: 1,
            añoDelExamen: '2026',
            mesDelExamen: '4',
            tipoDeEvaluacion: '1',
          }}
          dniDirector="12345678"
          currentEstudiantes={[]}
          yearSelected={2026}
          monthSelected={4}
        />
      );

      const btnGlobal = screen.getByTestId('comp-etapa-global-btn');
      const btnEdi = screen.getByTestId('comp-etapa-edi-btn');
      const btnEp1 = screen.getByTestId('comp-etapa-ep1-btn');

      expect(btnGlobal).toHaveAttribute('aria-pressed', 'true');

      // Seleccionar EDI y luego EP1 al mismo tiempo
      fireEvent.click(btnEdi);
      expect(btnEdi).toHaveAttribute('aria-pressed', 'true');
      expect(btnGlobal).toHaveAttribute('aria-pressed', 'false');

      fireEvent.click(btnEp1);
      expect(btnEdi).toHaveAttribute('aria-pressed', 'true');
      expect(btnEp1).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByText('2 etapas comparadas')).toBeInTheDocument();

      // La leyenda del radar debe mostrar series combinadas sección · etapa (ej. 1° A · EDI y 1° A · EP1)
      expect(screen.getAllByText(/· EDI/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/· EP1/i).length).toBeGreaterThan(0);

      // Deseleccionar ambas etapas vuelve automáticamente a Global
      fireEvent.click(btnEdi);
      fireEvent.click(btnEp1);
      expect(btnGlobal).toHaveAttribute('aria-pressed', 'true');
    } finally {
      mockEtapasConfiguradas = prevEtapas;
    }
  });
});
