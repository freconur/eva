import React from 'react';
import { render, screen } from '@testing-library/react';
import { AdminReporteSkeleton, ChartCardSkeleton } from '../AdminReporteSkeleton';

describe('AdminReporteSkeleton', () => {
  it('renderiza el skeleton principal con atributos ARIA de carga en modo ejecutivo', () => {
    render(<AdminReporteSkeleton bannerMode="ejecutivo" />);

    const mainStatus = screen.getByRole('status', { name: /cargando reporte de evaluación/i });
    expect(mainStatus).toBeInTheDocument();
    expect(mainStatus).toHaveAttribute('aria-busy', 'true');
  });

  it('renderiza el skeleton en modo compacto sin errores', () => {
    render(<AdminReporteSkeleton bannerMode="compacto" />);

    expect(
      screen.getByRole('status', { name: /cargando reporte de evaluación/i })
    ).toBeInTheDocument();
  });

  it('renderiza ChartCardSkeleton en sus variantes bar, donut y table', () => {
    const { rerender } = render(<ChartCardSkeleton title="Cargando barras" variant="bar" />);
    expect(screen.getByRole('status', { name: 'Cargando barras' })).toHaveAttribute(
      'aria-busy',
      'true'
    );

    rerender(<ChartCardSkeleton title="Cargando torta" variant="donut" />);
    expect(screen.getByRole('status', { name: 'Cargando torta' })).toBeInTheDocument();

    rerender(<ChartCardSkeleton title="Cargando tabla" variant="table" />);
    expect(screen.getByRole('status', { name: 'Cargando tabla' })).toBeInTheDocument();
  });
});
