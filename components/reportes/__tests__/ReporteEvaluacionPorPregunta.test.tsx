import React from 'react';
import { render, screen } from '@testing-library/react';
import ReporteEvaluacionPorPregunta from '../ReporteEvaluacionPorPregunta';
import { DataEstadisticas, PreguntasRespuestas } from '@/features/types/types';

jest.mock('@/features/hooks/useColorsFromCSS', () => ({
  useColorsFromCSS: () => ({
    getAlternativaColor: () => '#64748b',
  }),
}));

jest.mock('../SvgQuestionBarChart', () => {
  return function MockSvgQuestionBarChart({ questionId }: { questionId: string }) {
    return <div data-testid={`chart-${questionId}`} />;
  };
});

describe('ReporteEvaluacionPorPregunta', () => {
  it('renders consecutive numbering even when question.order has gaps and omits orphan items', () => {
    const preguntasMap = new Map<string, PreguntasRespuestas>([
      [
        '10',
        {
          id: '10',
          order: 22,
          pregunta: 'Pregunta veinte',
          respuesta: 'C',
          alternativas: [
            { alternativa: 'A', descripcion: 'Op A', selected: false },
            { alternativa: 'B', descripcion: 'Op B', selected: false },
            { alternativa: 'C', descripcion: 'Op C', selected: false },
          ],
        },
      ],
      [
        '7',
        {
          id: '7',
          order: 19,
          pregunta: 'Pregunta diecinueve',
          respuesta: 'B',
          alternativas: [
            { alternativa: 'A', descripcion: 'Op A', selected: false },
            { alternativa: 'B', descripcion: 'Op B', selected: false },
            { alternativa: 'C', descripcion: 'Op C', selected: false },
          ],
        },
      ],
      [
        '12',
        {
          id: '12',
          order: 23,
          pregunta: 'Pregunta veintiuno',
          respuesta: 'A',
          alternativas: [
            { alternativa: 'A', descripcion: 'Op A', selected: false },
            { alternativa: 'B', descripcion: 'Op B', selected: false },
            { alternativa: 'C', descripcion: 'Op C', selected: false },
          ],
        },
      ],
    ]);

    const data: DataEstadisticas[] = [
      { id: '1', total: 1, alternativas: [] } as unknown as DataEstadisticas,
      { id: '10', total: 100, alternativas: [] } as unknown as DataEstadisticas,
      { id: '2', total: 1, alternativas: [] } as unknown as DataEstadisticas,
      { id: '7', total: 100, alternativas: [] } as unknown as DataEstadisticas,
      { id: '12', total: 100, alternativas: [] } as unknown as DataEstadisticas,
    ];

    render(
      <ReporteEvaluacionPorPregunta
        dataEstadisticasOrdenadas={data}
        preguntasMap={preguntasMap}
      />
    );

    // El contador excluye los IDs huérfanos 1 y 2
    expect(screen.getByText('3 ítems')).toBeInTheDocument();
    expect(screen.queryByTestId('chart-1')).not.toBeInTheDocument();
    expect(screen.queryByTestId('chart-2')).not.toBeInTheDocument();

    // Se ordenan por pregunta.order (7 -> 10 -> 12) pero se numeran 1, 2, 3 sin saltar
    const headings = screen.getAllByRole('heading', { level: 3 }).map((el) => el.textContent);
    expect(headings).toEqual([
      'Pregunta diecinueve',
      'Pregunta veinte',
      'Pregunta veintiuno',
    ]);

    expect(screen.getByText('1')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.queryByText('19')).not.toBeInTheDocument();
    expect(screen.queryByText('22')).not.toBeInTheDocument();
    expect(screen.queryByText('23')).not.toBeInTheDocument();
  });

  it('keeps items rendered as fallback when preguntasMap is empty', () => {
    const data: DataEstadisticas[] = [
      { id: '10', total: 50, alternativas: [] } as unknown as DataEstadisticas,
      { id: '12', total: 60, alternativas: [] } as unknown as DataEstadisticas,
    ];

    render(
      <ReporteEvaluacionPorPregunta
        dataEstadisticasOrdenadas={data}
        preguntasMap={new Map()}
      />
    );

    expect(screen.getByText('2 ítems')).toBeInTheDocument();
    expect(screen.getByText('Pregunta N° 1')).toBeInTheDocument();
    expect(screen.getByText('Pregunta N° 2')).toBeInTheDocument();
  });
});
