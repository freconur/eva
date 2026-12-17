import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  GraficoProyeccionFodaModal,
  ChartFodaRow,
  HitoColumnChart,
} from '../GraficoProyeccionFodaModal';

let capturedChartData: any = null;
let capturedChartOptions: any = null;

jest.mock('react-chartjs-2', () => ({
  Line: ({ data, options }: any) => {
    capturedChartData = data;
    capturedChartOptions = options;
    return <div data-testid="mock-line-chart" />;
  },
}));

describe('GraficoProyeccionFodaModal', () => {
  const etapas: HitoColumnChart[] = [
    { index: 0, codigo: 'EDI', nombre: 'Evaluación Diagnóstica / de Inicio', mesLabel: 'Mar' },
    { index: 1, codigo: 'EP1', nombre: 'Evaluación Progresiva 1', mesLabel: 'Jul' },
    { index: 2, codigo: 'EP2', nombre: 'Evaluación Progresiva 2', mesLabel: 'Dic' },
  ];

  const rows: ChartFodaRow[] = [
    {
      rowKey: '4_1__PROMEDIO_GRADO',
      areaNombre: 'Matemática',
      gradoLabel: '4°',
      seccion: '',
      isGradoPromedio: false,
      hitos: {
        0: {
          puntaje: 12,
          puntajeMaximo: 20,
          totalEstudiantes: 40,
          nivel: 'Proceso',
          satisfactorioCount: 20,
          satisfactorioPct: 50,
        },
        1: {
          puntaje: 14,
          puntajeMaximo: 20,
          totalEstudiantes: 40,
          nivel: 'Proceso',
          satisfactorioCount: 26,
          satisfactorioPct: 65,
        },
        2: {
          puntaje: 16,
          puntajeMaximo: 20,
          totalEstudiantes: 40,
          nivel: 'Satisfactorio',
          satisfactorioCount: 28,
          satisfactorioPct: 70,
        },
      },
      seccionesData: [
        {
          seccion: 'A',
          hitos: {
            0: {
              puntaje: 13,
              puntajeMaximo: 20,
              totalEstudiantes: 20,
              nivel: 'Proceso',
              satisfactorioCount: 12,
              satisfactorioPct: 60,
            },
            2: {
              puntaje: 17,
              puntajeMaximo: 20,
              totalEstudiantes: 20,
              nivel: 'Satisfactorio',
              satisfactorioCount: 16,
              satisfactorioPct: 80,
            },
          },
        },
      ],
    },
  ];

  const fodaValuesByRow = {
    '4_1__PROMEDIO_GRADO': {
      metasDirectorPorSeccion: {
        __INSTITUCIONAL__: {
          0: { cantidad: '24', porcentaje: '60' },
          1: { cantidad: '30', porcentaje: '75' },
          2: { cantidad: '34', porcentaje: '85' },
        },
        A: {
          0: { cantidad: '14', porcentaje: '70' },
          2: { cantidad: '18', porcentaje: '90' },
        },
      },
    },
  };

  beforeEach(() => {
    capturedChartData = null;
    capturedChartOptions = null;
  });

  it('muestra años explícitos (2026 vs 2027), KPIs analíticos, datasets profesionales y no usa la palabra hito', () => {
    const onClose = jest.fn();
    render(
      <GraficoProyeccionFodaModal
        isOpen
        onClose={onClose}
        hitoColumns={etapas}
        rows={rows}
        initialRowKey="4_1__PROMEDIO_GRADO"
        proyeccionesByRow={{}}
        fodaValuesByRow={fodaValuesByRow}
        effectiveYear={2026}
        campanaNombre="Campaña Principal"
        roleLabel="Director"
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();

    // No debe aparecer la palabra "hito" o "hitos" en ningún texto visible
    expect(dialog.textContent || '').not.toMatch(/\bhitos?\b/i);

    // Título y años visibles
    expect(
      screen.getByText('Tendencia: Resultado Real (2026) vs Proyección (2027)')
    ).toBeInTheDocument();
    expect(screen.getByText('2026 – 2027')).toBeInTheDocument();
    expect(screen.getByText('Etapa / Periodo')).toBeInTheDocument();

    // KPIs y evolución
    expect(screen.getByText('Cierre Real 2026')).toBeInTheDocument();
    expect(screen.getAllByText('70%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('+20 pp')).toBeInTheDocument();
    expect(screen.getByText('Meta Proyectada 2027')).toBeInTheDocument();
    expect(screen.getAllByText('85%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Brecha 2026 vs 2027')).toBeInTheDocument();
    expect(screen.getAllByText('-15 pp').length).toBeGreaterThanOrEqual(1);

    // Bloque de lectura analítica automática
    expect(screen.getByText('Análisis de Datos (2026 – 2027)')).toBeInTheDocument();
    expect(
      screen.getByText(/En 2026, el nivel Satisfactorio avanzó \+20 pp desde EDI/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Para alcanzar la meta de 2027 \(85% en EDC\)/i)
    ).toBeInTheDocument();

    // Chart.js datasets con años y línea de tendencia
    expect(capturedChartData.labels).toEqual([
      'EDI · Mar 2026',
      'EP1 · Jul 2026',
      'EDC · Dic 2026',
    ]);
    expect(capturedChartData.datasets.map((d: any) => d.label)).toEqual([
      'Satisfactorio Real 2026 (%)',
      'Meta Proyectada 2027 (%)',
      'Tendencia Lineal 2026',
    ]);
    expect(capturedChartData.datasets[0].data).toEqual([50, 65, 70]);
    expect(capturedChartData.datasets[1].data).toEqual([60, 75, 85]);
    expect(capturedChartOptions.scales.y.ticks.callback(50)).toBe('50%');

    // Cambiar métrica a Puntaje prom.
    fireEvent.click(screen.getByRole('button', { name: 'Puntaje prom.' }));
    expect(capturedChartData.datasets[0].label).toBe('Puntaje Promedio Real 2026');
    expect(capturedChartData.datasets[0].data).toEqual([12, 14, 16]);
    expect(capturedChartOptions.scales.y.ticks.callback(14)).toBe('14 pts');

    // Volver a % Satisfactorio y filtrar por Sección A
    fireEvent.click(screen.getByRole('button', { name: '% Satisfactorio' }));
    fireEvent.click(screen.getByRole('button', { name: /alcance \/ sección/i }));
    fireEvent.click(screen.getByRole('option', { name: 'Sección A' }));
    expect(screen.getAllByText('80%').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('90%').length).toBeGreaterThanOrEqual(1);

    // Cerrar con Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('oculta el selector y etiquetas de secciones cuando hideSecciones está activo (Especialista / DREP)', () => {
    const onClose = jest.fn();
    render(
      <GraficoProyeccionFodaModal
        isOpen
        onClose={onClose}
        hideSecciones
        hitoColumns={[
          { index: 0, nombre: 'Inicio', codigo: 'EDI', mesLabel: 'Mar' },
          { index: 1, nombre: 'Cierre', codigo: 'EDC', mesLabel: 'Dic' },
        ]}
        rows={[
          {
            rowKey: '4_1__PROMEDIO_GRADO',
            areaNombre: 'Matemática',
            gradoLabel: '4°',
            seccion: '',
            seccionesData: [
              {
                seccion: 'A',
                hitos: {
                  0: { puntaje: 14, totalEstudiantes: 10, nivel: 'Proceso', satisfactorioCount: 8, satisfactorioPct: 80 },
                  1: { puntaje: 16, totalEstudiantes: 10, nivel: 'Satisfactorio', satisfactorioCount: 9, satisfactorioPct: 90 },
                },
              },
            ],
            hitos: {
              0: { puntaje: 12, totalEstudiantes: 30, nivel: 'Proceso', satisfactorioCount: 15, satisfactorioPct: 50 },
              1: { puntaje: 15, totalEstudiantes: 30, nivel: 'Satisfactorio', satisfactorioCount: 21, satisfactorioPct: 70 },
            },
          },
        ]}
        initialRowKey="4_1__PROMEDIO_GRADO"
        proyeccionesByRow={{}}
        fodaValuesByRow={{
          '4_1__PROMEDIO_GRADO': {
            metasDirectorPorSeccion: {
              __INSTITUCIONAL__: {
                0: { cantidad: '18', porcentaje: '60' },
                1: { cantidad: '24', porcentaje: '80' },
              },
            },
          },
        }}
        effectiveYear={2026}
        campanaNombre="Campaña Diagnóstica"
        roleLabel="Especialista UGEL"
      />
    );

    expect(screen.queryByRole('button', { name: /alcance \/ sección/i })).not.toBeInTheDocument();
    expect(screen.getByText(/Consolidado del Grado/i)).toBeInTheDocument();
    expect(screen.queryByText(/1 secciones/i)).not.toBeInTheDocument();
    expect(capturedChartData.datasets[0].data).toEqual([50, 70]);
    expect(capturedChartData.datasets[1].data).toEqual([60, 80]);
  });
});
