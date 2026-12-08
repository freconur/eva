import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import PanelConfiguracionMatriz from '../PanelConfiguracionMatriz';
import { DEFAULT_CAMPANA_ID, MatrizCampana } from '@/features/hooks/useMatrizResultados';

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    categorias: [
      { id: 1, categoria: 'lee', niveles: [0, 1] },
      { id: 2, categoria: 'resuelve problemas', niveles: [0, 1] },
    ],
  }),
}));

const campanaPrincipal: MatrizCampana = {
  id: DEFAULT_CAMPANA_ID,
  nombre: 'Campaña Principal',
  grados: {
    '2_2': { gradoId: 2, categoriaId: 2, ediId: 'ev-1' },
  },
  isDefault: true,
};

const campanaPiloto: MatrizCampana = {
  id: 'piloto_2026',
  nombre: 'Piloto 2026',
  grados: {},
  isDefault: false,
};

describe('PanelConfiguracionMatriz - Gestión de Campañas', () => {
  it('oculta el botón de eliminar en la campaña principal y permite crear una nueva campaña', async () => {
    const onCreateCampana = jest.fn().mockResolvedValue(campanaPiloto);

    render(
      <PanelConfiguracionMatriz
        evaluaciones={[]}
        configGrados={campanaPrincipal.grados}
        onSaveConfig={jest.fn()}
        selectedGrado={2}
        setSelectedGrado={jest.fn()}
        selectedCategoria={2}
        setSelectedCategoria={jest.fn()}
        campanas={[campanaPrincipal]}
        selectedCampanaId={DEFAULT_CAMPANA_ID}
        onSelectCampana={jest.fn()}
        onCreateCampana={onCreateCampana}
        onRenameCampana={jest.fn()}
        onDeleteCampana={jest.fn()}
      />
    );

    expect(screen.getByLabelText(/Campaña de Evaluación Independiente/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Eliminar campaña seleccionada/i })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Nueva Campaña/i }));
    const input = screen.getByPlaceholderText(/Nombre de la nueva campaña/i);
    fireEvent.change(input, { target: { value: 'Piloto 2026' } });
    fireEvent.click(screen.getByRole('button', { name: /Crear Campaña/i }));

    await waitFor(() => {
      expect(onCreateCampana).toHaveBeenCalledWith('Piloto 2026');
    });
    expect(await screen.findByText(/Campaña "Piloto 2026" creada/i)).toBeInTheDocument();
  });

  it('permite eliminar una campaña personalizada tras confirmar explícitamente', async () => {
    const onDeleteCampana = jest.fn().mockResolvedValue(undefined);

    render(
      <PanelConfiguracionMatriz
        evaluaciones={[]}
        configGrados={{}}
        onSaveConfig={jest.fn()}
        selectedGrado={2}
        setSelectedGrado={jest.fn()}
        selectedCategoria={2}
        setSelectedCategoria={jest.fn()}
        campanas={[campanaPrincipal, campanaPiloto]}
        selectedCampanaId="piloto_2026"
        onSelectCampana={jest.fn()}
        onCreateCampana={jest.fn()}
        onRenameCampana={jest.fn()}
        onDeleteCampana={onDeleteCampana}
      />
    );

    const deleteBtn = screen.getByRole('button', { name: /Eliminar campaña seleccionada/i });
    fireEvent.click(deleteBtn);

    expect(screen.getByText(/¿Eliminar la campaña/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Sí, eliminar/i }));

    await waitFor(() => {
      expect(onDeleteCampana).toHaveBeenCalledWith('piloto_2026');
    });
  });

  it('permite renombrar una campaña existente', async () => {
    const onRenameCampana = jest.fn().mockResolvedValue(undefined);

    render(
      <PanelConfiguracionMatriz
        evaluaciones={[]}
        configGrados={{}}
        onSaveConfig={jest.fn()}
        selectedGrado={2}
        setSelectedGrado={jest.fn()}
        selectedCategoria={2}
        setSelectedCategoria={jest.fn()}
        campanas={[campanaPrincipal, campanaPiloto]}
        selectedCampanaId="piloto_2026"
        onSelectCampana={jest.fn()}
        onCreateCampana={jest.fn()}
        onRenameCampana={onRenameCampana}
        onDeleteCampana={jest.fn()}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Renombrar campaña seleccionada/i }));
    const input = screen.getByPlaceholderText(/Nuevo nombre para la campaña/i);
    fireEvent.change(input, { target: { value: 'Piloto 2026 Actualizado' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar Nombre/i }));

    await waitFor(() => {
      expect(onRenameCampana).toHaveBeenCalledWith('piloto_2026', 'Piloto 2026 Actualizado');
    });
  });

  it('muestra nombres de evaluaciones en UPPERCASE, ACTIVO en verde y CERRADO en lugar de Borrador', () => {
    const evaluacionesMock: any[] = [
      { id: 'ev-1', nombre: 'Evaluación Diagnóstica', grado: 2, categoria: 2, active: true },
      { id: 'ev-2', nombre: 'Evaluación Progresiva 1', grado: 2, categoria: 2, active: false },
      { id: 'ev-3', nombre: 'Evaluación Otro Grado', grado: 4, categoria: 2, active: false },
    ];

    render(
      <PanelConfiguracionMatriz
        evaluaciones={evaluacionesMock}
        configGrados={{}}
        onSaveConfig={jest.fn()}
        selectedGrado={2}
        setSelectedGrado={jest.fn()}
        selectedCategoria={2}
        setSelectedCategoria={jest.fn()}
      />
    );

    const dropdownBtn = screen.getByRole('button', {
      name: /Seleccionar evaluación para Evaluación Diagnóstica \/ de Inicio/i,
    });
    fireEvent.click(dropdownBtn);

    const sameGradeText = screen.getByText('EVALUACIÓN DIAGNÓSTICA');
    expect(sameGradeText).toBeInTheDocument();
    expect(sameGradeText).toHaveClass('text-blue-700');

    const otherGradeText = screen.getByText('EVALUACIÓN OTRO GRADO');
    expect(otherGradeText).toBeInTheDocument();
    expect(otherGradeText).not.toHaveClass('text-blue-700');

    expect(screen.getByText('EVALUACIÓN PROGRESIVA 1')).toBeInTheDocument();

    const activoBadge = screen.getByText('ACTIVO');
    expect(activoBadge).toBeInTheDocument();
    expect(activoBadge).toHaveClass('text-emerald-700');

    expect(screen.getAllByText('CERRADO').length).toBeGreaterThan(0);
    expect(screen.queryByText(/Borrador/i)).not.toBeInTheDocument();
  });

  it('abre el dropdown hacia arriba cuando hay poco espacio debajo en el viewport', () => {
    const evaluacionesMock: any[] = [
      { id: 'ev-1', nombre: 'Evaluación Diagnóstica', grado: 2, categoria: 2, active: true },
    ];

    const origInnerHeight = window.innerHeight;
    Object.defineProperty(window, 'innerHeight', { value: 700, configurable: true });
    const rectSpy = jest
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({
        top: 520,
        bottom: 560,
        left: 0,
        right: 300,
        width: 300,
        height: 40,
        x: 0,
        y: 520,
        toJSON: () => ({}),
      });

    try {
      render(
        <PanelConfiguracionMatriz
          evaluaciones={evaluacionesMock}
          configGrados={{}}
          onSaveConfig={jest.fn()}
          selectedGrado={2}
          setSelectedGrado={jest.fn()}
          selectedCategoria={2}
          setSelectedCategoria={jest.fn()}
        />
      );

      const dropdownBtn = screen.getByRole('button', {
        name: /Seleccionar evaluación para Evaluación Diagnóstica \/ de Inicio/i,
      });
      fireEvent.click(dropdownBtn);

      const listbox = screen.getByRole('listbox', {
        name: /Seleccionar evaluación para Evaluación Diagnóstica \/ de Inicio/i,
      });
      expect(listbox).toHaveAttribute('data-placement', 'top');
    } finally {
      rectSpy.mockRestore();
      Object.defineProperty(window, 'innerHeight', { value: origInnerHeight, configurable: true });
    }
  });
});
