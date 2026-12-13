import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import MatrizResultadosSpotlightTour, {
  MATRIZ_ONBOARDING_STORAGE_KEY,
} from '../MatrizResultadosSpotlightTour';

describe('MatrizResultadosSpotlightTour', () => {
  beforeEach(() => {
    window.localStorage.removeItem(MATRIZ_ONBOARDING_STORAGE_KEY);
    Element.prototype.scrollIntoView = jest.fn();
  });

  it('recorre los pasos de configuración incluyendo Campaña, Grado/Área, Etapas y Guardar para admin', () => {
    const onClose = jest.fn();
    const setMainViewMode = jest.fn();

    render(
      <MatrizResultadosSpotlightTour
        isOpen={true}
        onClose={onClose}
        isAdminMatriz={true}
        mainViewMode="configuracion"
        setMainViewMode={setMainViewMode}
      />
    );

    expect(screen.getByText(/Bienvenido a Matriz de Resultados/i)).toBeInTheDocument();

    // Avanzar al paso de Pestañas
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Pestañas Principales de Vista/i)).toBeInTheDocument();

    // Avanzar al paso de Título Personalizable
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Título Personalizable \(DREP\)/i)).toBeInTheDocument();

    // Avanzar al paso de Dropdown de Campaña
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Dropdown de Campaña Independiente/i)).toBeInTheDocument();

    // Avanzar a Botones de Gestión de Campaña
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Botones de Gestión de Campaña/i)).toBeInTheDocument();

    // Avanzar a Grado y Área
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Dropdowns de Grado y Área/i)).toBeInTheDocument();

    // Avanzar a Etapas
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Asignación de Evaluaciones por Etapa/i)).toBeInTheDocument();

    // Avanzar a Guardar
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Guardar y Ver Tabla Comparativa/i)).toBeInTheDocument();

    // Avanzar a Filtros de Tabla/Gráficos (cambia a tabla)
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Filtros de Tabla Comparativa y Gráficos/i)).toBeInTheDocument();

    // Avanzar a Botón Buscar
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    expect(screen.getByText(/Consultar Resultados con el Botón Buscar/i)).toBeInTheDocument();
  });

  it('omite los pasos exclusivos de configuración cuando el usuario no es administrador y guarda localStorage al omitir', () => {
    const onClose = jest.fn();

    render(
      <MatrizResultadosSpotlightTour
        isOpen={true}
        onClose={onClose}
        isAdminMatriz={false}
        mainViewMode="tabla"
        setMainViewMode={jest.fn()}
      />
    );

    expect(screen.getByText(/Paso 1 de 5/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Omitir guía/i }));
    expect(window.localStorage.getItem(MATRIZ_ONBOARDING_STORAGE_KEY)).toBe('true');
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
