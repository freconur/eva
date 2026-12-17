import React, { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import {
  ArbolObjetivosCell,
  ArbolObjetivosData,
  ArbolProblemasCell,
  ArbolProblemasData,
  EMPTY_ARBOL_OBJETIVOS,
  EMPTY_ARBOL_PROBLEMAS,
} from '../ArbolesMatriz';

const ProblemesHarness = ({ initial }: { initial?: ArbolProblemasData }) => {
  const [val, setVal] = useState<ArbolProblemasData>(initial || { ...EMPTY_ARBOL_PROBLEMAS });
  return (
    <ArbolProblemasCell
      value={val}
      rowKey="row_1"
      onChangeByRow={(_rk, field, text) =>
        setVal((prev) => ({ ...prev, [field]: text }))
      }
      onReplaceByRow={(_rk, nextVal) => setVal(nextVal)}
      idPrefix="Test"
    />
  );
};

const ObjetivosHarness = ({ initial }: { initial?: ArbolObjetivosData }) => {
  const [val, setVal] = useState<ArbolObjetivosData>(initial || { ...EMPTY_ARBOL_OBJETIVOS });
  return (
    <ArbolObjetivosCell
      value={val}
      rowKey="row_1"
      onChangeByRow={(_rk, field, text) =>
        setVal((prev) => ({ ...prev, [field]: text }))
      }
      onReplaceByRow={(_rk, nextVal) => setVal(nextVal)}
      idPrefix="Obj"
    />
  );
};

describe('ArbolesMatriz dinámico (mínimo 1 obligatorio, 3 por defecto)', () => {
  it('inicia por defecto con 3 efectos, 3 causas directas y 1 causa indirecta por rama', () => {
    render(<ProblemesHarness />);

    expect(screen.getByText('Efectos directos (3)')).toBeInTheDocument();
    expect(screen.getByText('Causas directas e indirectas (3)')).toBeInTheDocument();
    expect(screen.getByLabelText('Test Efecto directo 1:')).toBeInTheDocument();
    expect(screen.getByLabelText('Test Efecto directo 2:')).toBeInTheDocument();
    expect(screen.getByLabelText('Test Efecto directo 3:')).toBeInTheDocument();
    expect(screen.getByLabelText('Test Causa directa 1:')).toBeInTheDocument();
    expect(screen.getByLabelText('Test Causa directa 3:')).toBeInTheDocument();
    expect(screen.getByLabelText('Test Causa indirecta 1.1.')).toBeInTheDocument();
    expect(screen.getByLabelText('Test Causa indirecta 3.1.')).toBeInTheDocument();
  });

  it('permite agregar efectos, causas directas y subcausas de manera independiente', () => {
    render(<ProblemesHarness />);

    // Agregar 4to efecto sin cambiar las causas
    fireEvent.click(screen.getByRole('button', { name: /Test \+ Agregar efecto/i }));
    expect(screen.getByText('Efectos directos (4)')).toBeInTheDocument();
    expect(screen.getByLabelText('Test Efecto directo 4:')).toBeInTheDocument();
    expect(screen.getByText('Causas directas e indirectas (3)')).toBeInTheDocument();

    // Agregar 4ta causa directa sin cambiar los efectos
    fireEvent.click(screen.getByRole('button', { name: /Test \+ Agregar causa/i }));
    expect(screen.getByText('Causas directas e indirectas (4)')).toBeInTheDocument();
    expect(screen.getByLabelText('Test Causa directa 4:')).toBeInTheDocument();
    expect(screen.getByLabelText('Test Causa indirecta 4.1.')).toBeInTheDocument();
    expect(screen.getByText('Efectos directos (4)')).toBeInTheDocument();

    // Agregar subcausa 1.2 debajo de Causa directa 1
    fireEvent.click(screen.getByRole('button', { name: /Test \+ Subcausa 1/i }));
    expect(screen.getByLabelText('Test Causa indirecta 1.2.')).toBeInTheDocument();
    expect(screen.queryByLabelText('Test Causa indirecta 2.2.')).not.toBeInTheDocument();
  });

  it('permite eliminar ítems renumerando los restantes y obliga a mantener mínimo 1 en cada nivel', () => {
    render(
      <ProblemesHarness
        initial={{
          ...EMPTY_ARBOL_PROBLEMAS,
          efectoDirecto1: 'Ef A',
          efectoDirecto2: 'Ef B',
          efectoDirecto3: 'Ef C',
          causaDirecta1: 'Causa A',
          causaDirecta2: 'Causa B',
          causaDirecta3: 'Causa C',
          causaIndirecta1_1: 'Sub A1',
          causaIndirecta3_1: 'Sub C1',
        }}
      />
    );

    // Eliminar Efecto directo 2 -> Efecto 3 pasa a ser Efecto 2 ('Ef C')
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Efecto directo 2' }));
    expect(screen.getByText('Efectos directos (2)')).toBeInTheDocument();
    expect(screen.getByLabelText('Test Efecto directo 2:')).toHaveValue('Ef C');

    // Eliminar Efecto directo 2 -> queda solo 1 y ya no se puede eliminar (desaparece botón eliminar)
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Efecto directo 2' }));
    expect(screen.getByText('Efectos directos (1)')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Eliminar Efecto directo 1' })
    ).not.toBeInTheDocument();

    // Agregar subcausa 1.2 y probar eliminación hasta mínimo 1
    fireEvent.click(screen.getByRole('button', { name: /Test \+ Subcausa 1/i }));
    fireEvent.change(screen.getByLabelText('Test Causa indirecta 1.2.'), {
      target: { value: 'Sub A2' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Causa indirecta 1.1' }));
    expect(screen.getByLabelText('Test Causa indirecta 1.1.')).toHaveValue('Sub A2');
    expect(
      screen.queryByRole('button', { name: 'Eliminar Causa indirecta 1.1' })
    ).not.toBeInTheDocument();

    // Eliminar Causa directa 2 y Causa directa 2 -> Causa 3 pasa a 2 y luego queda 1 obligatoria
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Causa directa 2' }));
    expect(screen.getByLabelText('Test Causa directa 2:')).toHaveValue('Causa C');
    fireEvent.click(screen.getByRole('button', { name: 'Eliminar Causa directa 2' }));
    expect(screen.getByText('Causas directas e indirectas (1)')).toBeInTheDocument();
    expect(
      screen.queryByRole('button', { name: 'Eliminar Causa directa 1' })
    ).not.toBeInTheDocument();
  });

  it('funciona de forma simétrica en Árbol de Objetivos con botones independientes y mínimo 1', () => {
    render(<ObjetivosHarness />);

    expect(screen.getByText('Fines directos (3)')).toBeInTheDocument();
    expect(screen.getByText('Medios y estrategias de solución (3)')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Obj \+ Agregar fin/i }));
    expect(screen.getByText('Fines directos (4)')).toBeInTheDocument();
    expect(screen.getByLabelText('Obj Fin directo 4:')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Obj \+ Agregar medio/i }));
    expect(screen.getByText('Medios y estrategias de solución (4)')).toBeInTheDocument();
    expect(screen.getByLabelText('Obj Estrategia de solución 4:')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Obj \+ Medio fund\. 2/i }));
    expect(screen.getByLabelText('Obj Medio fundamental 2.2.')).toBeInTheDocument();
  });
});
