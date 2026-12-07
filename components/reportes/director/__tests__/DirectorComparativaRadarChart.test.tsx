import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import '@testing-library/jest-dom';

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

import { DirectorComparativaRadarChart } from '../DirectorComparativaRadarChart';
import { createRadarHoverStore } from '@/components/reportes/shared/seccionAnalyticsUtils';
import type { CategoriaHabilidadRango } from '@/features/types/types';

describe('DirectorComparativaRadarChart', () => {
  const mockCatalogo = [
    { order: 1, actuacion: 'Agrupa objetos por tamaño' },
    { order: 2, actuacion: 'Realiza seriaciones hasta con 3 objetos' },
    { order: 3, actuacion: 'Establece correspondencia uno a uno' },
  ];

  const mockSeries = [
    {
      id: 'sec-1',
      label: 'Sección A (15.5 pts)',
      color: '#2563eb',
      tasaLogroPorActuacion: { 1: 85, 2: 75, 3: 60 },
    },
    {
      id: 'sec-2',
      label: 'Sección B (17.2 pts)',
      color: '#059669',
      tasaLogroPorActuacion: { 1: 92, 2: 88, 3: 70 },
    },
  ];

  const mockIeSeries = {
    label: 'Promedio I.E. Global (16.3 pts)',
    tasaLogroPorActuacion: { 1: 88.5, 2: 81.5, 3: 65 },
  };

  const mockCategorias: CategoriaHabilidadRango[] = [
    { id: 'cat-1', nombre: 'Cantidad', desde: 1, hasta: 2, color: '#3b82f6' },
    { id: 'cat-2', nombre: 'Forma', desde: 3, hasta: 3, color: '#10b981' },
  ];

  beforeEach(() => {
    window.localStorage.removeItem('eva_director_comparativa_radar_theme');
  });

  test('renderiza el radar SVG en Modo Claro con series por sección, Promedio I.E. y conmuta a Modo Oscuro', () => {
    render(
      <DirectorComparativaRadarChart
        catalogoActuaciones={mockCatalogo}
        series={mockSeries}
        ieSeries={mockIeSeries}
        etapaLabel="Global (Consolidado de todas las etapas)"
        etapasEvaluadas={[
          { key: 'edi', label: 'EDI' },
          { key: 'ep1', label: 'EP1' },
        ]}
        totalEtapasCount={2}
      />
    );

    expect(screen.getByTestId('director-comparativa-claro-svg')).toBeInTheDocument();
    expect(screen.getAllByTestId('comparativa-section-polygon')).toHaveLength(2);
    expect(screen.getByTestId('comparativa-ie-polygon')).toBeInTheDocument();
    expect(
      screen.getAllByTestId('comparativa-vertex-label').map((el) => el.textContent)
    ).toEqual(['1', '2', '3']);

    // Cambiar a Modo Oscuro
    fireEvent.click(screen.getByRole('button', { name: /Oscuro/i }));
    expect(screen.getByTestId('director-comparativa-oscuro-svg')).toBeInTheDocument();
    expect(screen.getAllByTestId('comparativa-section-polygon')).toHaveLength(2);
  });

  test('muestra el anillo exterior de categorías con estadísticas Opción A en Modo Claro y Oscuro', () => {
    const statsMap = {
      'cat-1': {
        totalPreguntas: 20,
        enAutonomia: 15,
        porcentajeAutonomia: 75,
        porcentajeRestante: 25,
      },
      'cat-2': {
        totalPreguntas: 10,
        enAutonomia: 4,
        porcentajeAutonomia: 40,
        porcentajeRestante: 60,
      },
    };

    render(
      <DirectorComparativaRadarChart
        catalogoActuaciones={mockCatalogo}
        series={mockSeries}
        ieSeries={mockIeSeries}
        etapaLabel="Global (Consolidado de todas las etapas)"
        etapasEvaluadas={[
          { key: 'edi', label: 'EDI' },
          { key: 'ep1', label: 'EP1' },
        ]}
        totalEtapasCount={2}
        categoriasHabilidades={mockCategorias}
        aulaCategoriasStatsMap={statsMap}
      />
    );

    expect(screen.getByTestId('diana-categorias-outer-ring')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('diana-categoria-sector-cat-1'));
    const popup = screen.getByTestId('diana-categoria-pinned-popup');
    expect(popup).toHaveTextContent('Cantidad');
    expect(popup).toHaveTextContent('75%');
    expect(popup).toHaveTextContent('25%');

    // También en Modo Oscuro conserva el anillo exterior
    fireEvent.click(screen.getByRole('button', { name: /Oscuro/i }));
    expect(screen.getByTestId('director-comparativa-oscuro-svg')).toBeInTheDocument();
    expect(screen.getByTestId('diana-categorias-outer-ring')).toBeInTheDocument();
  });

  test('sincroniza hoverStore instantáneamente mostrando overlay SVG', () => {
    const hoverStore = createRadarHoverStore();
    render(
      <DirectorComparativaRadarChart
        catalogoActuaciones={mockCatalogo}
        series={mockSeries}
        etapaLabel="Global (Consolidado de todas las etapas)"
        etapasEvaluadas={[{ key: 'edi', label: 'EDI' }]}
        totalEtapasCount={1}
        hoverStore={hoverStore}
      />
    );

    expect(screen.queryByTestId('comparativa-radar-hover-overlay')).not.toBeInTheDocument();
    // Simular hover desde la tabla
    act(() => {
      hoverStore.setHovered(2, 'table');
    });
    expect(screen.getByTestId('comparativa-radar-hover-overlay')).toBeInTheDocument();
    act(() => {
      hoverStore.setHovered(null);
    });
    expect(screen.queryByTestId('comparativa-radar-hover-overlay')).not.toBeInTheDocument();
  });
});
