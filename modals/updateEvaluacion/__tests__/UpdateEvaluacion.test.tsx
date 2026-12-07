import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import UpdateEvaluacion from '../index';

const mockUpdateEvaluacion = jest.fn(() => Promise.resolve());
const mockGetEvaluacion = jest.fn();
const mockGetCategories = jest.fn();
const mockGetTipoDeEvaluacion = jest.fn();

const mockEvaluacion = {
  id: 'eval-1',
  nombre: 'Evaluación Primaria Comunicación',
  grado: 2,
  categoria: 1,
  mesDelExamen: '3',
  tipoDeEvaluacion: '1',
  active: false,
  ugels: [],
};

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    loaderSalvarPregunta: false,
    evaluacion: mockEvaluacion,
    tiposDeEvaluacion: [
      { value: '1', name: 'Evaluación de Estudiantes' },
    ],
    categorias: [
      { id: 1, categoria: 'lee', niveles: [0, 1], activo: true },
      { id: 2, categoria: 'resuelve problemas', niveles: [0, 1], activo: true },
      { id: 3, categoria: 'Comunicación-Secundaria', niveles: [2], activo: true },
    ],
  }),
}));

jest.mock('@/features/hooks/useAgregarEvaluaciones', () => ({
  useAgregarEvaluaciones: () => ({
    updateEvaluacion: mockUpdateEvaluacion,
    getTipoDeEvaluacion: mockGetTipoDeEvaluacion,
    getCategories: mockGetCategories,
    getEvaluacion: mockGetEvaluacion,
  }),
}));

describe('UpdateEvaluacion - Edición de categoría', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    let portal = document.getElementById('portal-modal');
    if (!portal) {
      portal = document.createElement('div');
      portal.id = 'portal-modal';
      document.body.appendChild(portal);
    }
  });

  it('muestra la categoría actual filtrada por nivel y guarda la nueva categoría al actualizar', async () => {
    const handleShowInputUpdate = jest.fn();

    render(
      <UpdateEvaluacion
        idEva="eval-1"
        nameEva="Evaluación Primaria Comunicación"
        evaluacion={mockEvaluacion}
        handleShowInputUpdate={handleShowInputUpdate}
      />
    );

    const categoriaSelect = screen.getByLabelText(/Categoría \/ Especialidad:/i) as HTMLSelectElement;
    expect(categoriaSelect).toBeInTheDocument();
    expect(categoriaSelect.value).toBe('1');

    // Solo debe incluir categorías del nivel Primaria (1) y no Secundaria (2), en mayúsculas
    expect(screen.getByRole('option', { name: 'LEE' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'RESUELVE PROBLEMAS' })).toBeInTheDocument();
    expect(screen.queryByRole('option', { name: /Comunicación-Secundaria/i })).not.toBeInTheDocument();

    fireEvent.change(categoriaSelect, { target: { value: '2' } });
    expect(categoriaSelect.value).toBe('2');

    fireEvent.click(screen.getByRole('button', { name: 'ACTUALIZAR' }));

    await waitFor(() => {
      expect(mockUpdateEvaluacion).toHaveBeenCalledTimes(1);
    });

    expect(mockUpdateEvaluacion).toHaveBeenCalledWith(
      expect.objectContaining({
        nombre: 'Evaluación Primaria Comunicación',
        categoria: 2,
        mesDelExamen: '3',
        tipoDeEvaluacion: '1',
      }),
      'eval-1'
    );
    expect(handleShowInputUpdate).toHaveBeenCalledTimes(1);
  });
});
