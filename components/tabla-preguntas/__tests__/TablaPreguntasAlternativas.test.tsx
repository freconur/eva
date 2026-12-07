import React, { useState } from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import TablaPreguntas from '../TablaPreguntas';
import { PreguntasRespuestas } from '@/features/types/types';

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    currentUserData: { dni: '12345678', rol: 3 },
  }),
}));

const mockPreguntas: PreguntasRespuestas[] = [
  { id: 'p1', order: 1, respuesta: 'c' },
  { id: 'p2', order: 2, respuesta: 'a' },
  { id: 'p3', order: 3, respuesta: 'd' },
];

const mockEstudiantes = [
  {
    dni: '99887766',
    nombresApellidos: 'Ana Pérez',
    puntaje: 10,
    nivel: 'En Proceso',
    respuestas: [
      {
        id: 'p1',
        order: 1,
        alternativas: [
          { alternativa: 'a', selected: false },
          { alternativa: 'b', selected: true },
          { alternativa: 'c', selected: false },
        ],
      },
      {
        id: 'p2',
        order: 2,
        alternativas: [
          { alternativa: 'a', selected: true },
          { alternativa: 'b', selected: false },
        ],
      },
      {
        id: 'p3',
        order: 3,
        alternativas: [
          { alternativa: 'a', selected: false },
          { alternativa: 'd', selected: false },
        ],
      },
    ],
  },
];

describe('TablaPreguntas - Alternativa marcada en celdas', () => {
  it('muestra la letra de la alternativa marcada y tooltip detallado cuando showAlternativas es true', () => {
    render(
      <TablaPreguntas
        estudiantes={mockEstudiantes}
        preguntasRespuestas={mockPreguntas}
        allowVerAlternativas={true}
        allowVerRespuestaCorrecta={true}
        customColumns={{ showAlternativas: true }}
      />
    );

    const incorrectCell = screen.getByTitle('Incorrecto — Marcó: B | Correcta: C');
    expect(incorrectCell).toHaveTextContent('B');

    const correctCell = screen.getByTitle('Correcto — Marcó: A | Correcta: A');
    expect(correctCell).toHaveTextContent('A');

    const emptyCell = screen.getByTitle('Sin respuesta | Correcta: D');
    expect(emptyCell).toHaveTextContent('—');
  });

  it('oculta las letras visibles cuando showAlternativas es false pero mantiene el tooltip informativo', () => {
    render(
      <TablaPreguntas
        estudiantes={mockEstudiantes}
        preguntasRespuestas={mockPreguntas}
        allowVerAlternativas={true}
        allowVerRespuestaCorrecta={true}
        customColumns={{ showAlternativas: false }}
      />
    );

    const incorrectCell = screen.getByTitle('Incorrecto — Marcó: B | Correcta: C');
    expect(incorrectCell).toHaveTextContent('');

    const correctCell = screen.getByTitle('Correcto — Marcó: A | Correcta: A');
    expect(correctCell).toHaveTextContent('');
  });

  it('inicia el switch activo y muestra las letras por defecto cuando no se especifica showAlternativas', () => {
    render(
      <TablaPreguntas
        estudiantes={mockEstudiantes}
        preguntasRespuestas={mockPreguntas}
        allowVerAlternativas={true}
        allowVerRespuestaCorrecta={true}
        onToggleAlternativas={jest.fn()}
      />
    );

    const switchControl = screen.getByRole('switch', { name: /Mostrar alternativas marcadas/i });
    expect(switchControl).toBeChecked();
    expect(screen.getByTitle('Incorrecto — Marcó: B | Correcta: C')).toHaveTextContent('B');
  });

  it('permite alternar la visibilidad de las letras usando el switch', () => {
    const Wrapper = () => {
      const [showAlternativas, setShowAlternativas] = useState(true);
      return (
        <TablaPreguntas
          estudiantes={mockEstudiantes}
          preguntasRespuestas={mockPreguntas}
          allowVerAlternativas={true}
          allowVerRespuestaCorrecta={true}
          customColumns={{ showAlternativas }}
          onToggleAlternativas={() => setShowAlternativas((prev) => !prev)}
        />
      );
    };

    render(<Wrapper />);

    const switchControl = screen.getByRole('switch', { name: /Mostrar alternativas marcadas/i });
    expect(switchControl).toBeChecked();
    expect(screen.getByTitle('Incorrecto — Marcó: B | Correcta: C')).toHaveTextContent('B');

    fireEvent.click(switchControl);
    expect(switchControl).not.toBeChecked();
    expect(screen.getByTitle('Incorrecto — Marcó: B | Correcta: C')).toHaveTextContent('');

    fireEvent.click(switchControl);
    expect(switchControl).toBeChecked();
    expect(screen.getByTitle('Incorrecto — Marcó: B | Correcta: C')).toHaveTextContent('B');
  });

  it('oculta switch, letras y detalles cuando allowVerAlternativas y allowVerRespuestaCorrecta son false', () => {
    render(
      <TablaPreguntas
        estudiantes={mockEstudiantes}
        preguntasRespuestas={mockPreguntas}
        allowVerAlternativas={false}
        allowVerRespuestaCorrecta={false}
        customColumns={{ showAlternativas: true }}
        onToggleAlternativas={jest.fn()}
      />
    );

    expect(screen.queryByRole('switch', { name: /Mostrar alternativas marcadas/i })).not.toBeInTheDocument();
    const incorrectCell = screen.getByTitle('Incorrecto');
    expect(incorrectCell).toHaveTextContent('');
    const correctCell = screen.getByTitle('Correcto');
    expect(correctCell).toHaveTextContent('');
  });
});
