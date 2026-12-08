import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom';
import { ConfigurarCategoriasHabilidadesModal } from '../ConfigurarCategoriasHabilidadesModal';

const mockGuardarEsquema = jest.fn();
const mockEliminarEsquema = jest.fn();
const mockAgregarValorCatalogoArea = jest.fn();
const mockEliminarValorCatalogoArea = jest.fn();
const mockGetGrades = jest.fn();
const mockGetCategories = jest.fn();

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    currentUserData: { dni: '12345678', nombresApellidos: 'Admin EVA' },
    grados: [
      { grado: 1, nombre: '1° Primaria', nivel: 1 },
      { grado: 7, nombre: '1° Secundaria', nivel: 2 },
    ],
    categorias: [
      { id: 1, categoria: 'lee', niveles: [0, 1], activo: true },
      { id: 2, categoria: 'Matemática', niveles: [1, 2], activo: true },
    ],
    evaluaciones: [],
  }),
}));

jest.mock('@/features/hooks/useAgregarEvaluaciones', () => ({
  useAgregarEvaluaciones: () => ({
    getGrades: mockGetGrades,
    getCategories: mockGetCategories,
  }),
}));

jest.mock('@/features/hooks/useCategoriasHabilidadesConfig', () => {
  const actual = jest.requireActual('@/features/hooks/useCategoriasHabilidadesConfig');
  return {
    ...actual,
    useCategoriasHabilidadesConfig: () => ({
      esquemas: [],
      catalogosPorArea: {
        '1': {
          'Tipo textual': ['Descriptivo', 'Narrativo'],
          Género: ['Anécdota', 'Cuento'],
        },
        '2': {
          solo_valor: ['Resuelve problemas de cantidad'],
        },
      },
      loading: false,
      isSaving: false,
      guardarEsquema: mockGuardarEsquema,
      eliminarEsquema: mockEliminarEsquema,
      agregarValorCatalogoArea: mockAgregarValorCatalogoArea,
      eliminarValorCatalogoArea: mockEliminarValorCatalogoArea,
    }),
  };
});

describe('ConfigurarCategoriasHabilidadesModal', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockAgregarValorCatalogoArea.mockResolvedValue(true);
    mockEliminarValorCatalogoArea.mockResolvedValue(true);
    mockGuardarEsquema.mockResolvedValue({
      ok: true,
      esquema: {
        id: 'esq_g1_c2',
        nombre: '1° Primaria - MATEMÁTICA',
        grado: 1,
        categoriaAreaId: 2,
        categorias: [],
      },
    });
    let portal = document.getElementById('portal-modal');
    if (!portal) {
      portal = document.createElement('div');
      portal.id = 'portal-modal';
      document.body.appendChild(portal);
    }
  });

  it('permite configurar por Grado y Área con propiedades Clave/Valor y Solo Valor y guardar', async () => {
    render(
      <ConfigurarCategoriasHabilidadesModal showModal={true} handleClose={jest.fn()} />
    );

    const dialog = screen.getByRole('dialog');
    expect(dialog).toHaveStyle({ zIndex: 10050 });
    expect(screen.queryByPlaceholderText(/Título en gráfico/i)).not.toBeInTheDocument();

    const gradoSelect = screen.getByLabelText('Grado') as HTMLSelectElement;
    const areaSelect = screen.getByLabelText('Área / Categoría') as HTMLSelectElement;

    expect(gradoSelect.value).toBe('1');
    // Área listada en uppercase
    expect(screen.getByRole('option', { name: 'LEE' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'MATEMÁTICA' })).toBeInTheDocument();

    // Llenar plantilla inicial de comunicación (Tipo textual / Género / Formato)
    fireEvent.change(screen.getByLabelText('Valor de propiedad 1 del bloque 1'), {
      target: { value: 'Narrativo' },
    });
    fireEvent.change(screen.getByLabelText('Valor de propiedad 2 del bloque 1'), {
      target: { value: 'Anécdota' },
    });
    fireEvent.change(screen.getByLabelText('Valor de propiedad 3 del bloque 1'), {
      target: { value: 'Continuo' },
    });

    // Cambiar a Matemática y agregar un bloque solo-valor
    fireEvent.change(areaSelect, { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: /\+ Bloque Solo Valor/i }));

    fireEvent.change(screen.getByLabelText('Valor de propiedad 1 del bloque 2'), {
      target: { value: 'Resuelve problemas de cantidad' },
    });
    fireEvent.change(screen.getByLabelText('Pregunta inicial bloque 2'), {
      target: { value: '6' },
    });
    fireEvent.change(screen.getByLabelText('Pregunta final bloque 2'), {
      target: { value: '12' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Guardar configuración/i }));

    await waitFor(() => {
      expect(mockGuardarEsquema).toHaveBeenCalledTimes(1);
    });

    const savedArg = mockGuardarEsquema.mock.calls[0][0];
    expect(savedArg.grado).toBe(1);
    expect(savedArg.categoriaAreaId).toBe(2);
    expect(savedArg.categorias).toHaveLength(2);
    expect(savedArg.categorias[0].atributos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ clave: 'Tipo textual', valor: 'Narrativo' }),
        expect.objectContaining({ clave: 'Género', valor: 'Anécdota' }),
        expect.objectContaining({ clave: 'Formato', valor: 'Continuo' }),
      ])
    );
    expect(savedArg.categorias[1].atributos).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ clave: '', valor: 'Resuelve problemas de cantidad' }),
      ])
    );
  });

  it('muestra valores existentes del catálogo del área en el selector y permite crear o quitar valores', async () => {
    render(
      <ConfigurarCategoriasHabilidadesModal showModal={true} handleClose={jest.fn()} />
    );

    const valorInput = screen.getByLabelText('Valor de propiedad 1 del bloque 1');
    fireEvent.focus(valorInput);

    // Opciones precargadas del catálogo de LEE (área 1, clave Tipo textual)
    expect(screen.getByText('Descriptivo')).toBeInTheDocument();
    expect(screen.getByText('Narrativo')).toBeInTheDocument();

    // Seleccionar opción existente
    fireEvent.mouseDown(screen.getByText('Descriptivo'));
    expect((valorInput as HTMLInputElement).value).toBe('Descriptivo');

    // Escribir nuevo valor y crearlo en el catálogo del área
    fireEvent.focus(valorInput);
    fireEvent.change(valorInput, { target: { value: 'Expositivo' } });
    const crearBtn = screen.getByText(/Crear "Expositivo" para esta área/i);
    fireEvent.mouseDown(crearBtn);

    await waitFor(() => {
      expect(mockAgregarValorCatalogoArea).toHaveBeenCalledWith(
        1,
        'Tipo textual',
        'Expositivo',
        '12345678'
      );
    });
    expect((valorInput as HTMLInputElement).value).toBe('Expositivo');
  });

  it('mantiene visible la opción Crear nuevo cuando se escribe un texto largo con scroll horizontal en el input', async () => {
    render(
      <ConfigurarCategoriasHabilidadesModal showModal={true} handleClose={jest.fn()} />
    );

    const areaSelect = screen.getByLabelText('Área / Categoría');
    fireEvent.change(areaSelect, { target: { value: '2' } });
    fireEvent.click(screen.getByRole('button', { name: /\+ Bloque Solo Valor/i }));

    const valorInput = screen.getByLabelText('Valor de propiedad 1 del bloque 2');
    const fraseLarga = 'Resuelve problemas de regularidad, equivalencia y cambio en situaciones diversas';
    fireEvent.focus(valorInput);
    fireEvent.change(valorInput, { target: { value: fraseLarga } });
    // Simular scroll horizontal disparado por el propio input cuando el cursor llega al final
    fireEvent.scroll(valorInput);

    const crearBtn = screen.getByText(new RegExp(`Crear "${fraseLarga}" para esta área`, 'i'));
    expect(crearBtn).toBeInTheDocument();

    fireEvent.mouseDown(crearBtn);
    await waitFor(() => {
      expect(mockAgregarValorCatalogoArea).toHaveBeenCalledWith(2, '', fraseLarga, '12345678');
    });
  });

  it('permite agregar un color a la paleta y aplicarlo con un clic a un bloque', () => {
    render(
      <ConfigurarCategoriasHabilidadesModal showModal={true} handleClose={jest.fn()} />
    );

    const newColorInput = screen.getByLabelText('Nuevo color para la paleta');
    fireEvent.change(newColorInput, { target: { value: '#123456' } });
    fireEvent.click(screen.getByTestId('btn-agregar-color-paleta'));

    // El nuevo color queda disponible en los swatches del bloque 1 y al hacer clic actualiza el color del bloque
    const swatchBtn = screen.getByLabelText('Usar color #123456 en bloque 1');
    expect(swatchBtn).toBeInTheDocument();
    fireEvent.click(swatchBtn);

    const bloque1Color = screen.getByLabelText('Color del bloque 1') as HTMLInputElement;
    expect(bloque1Color.value.toLowerCase()).toBe('#123456');
  });
});
