import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import TablaPreguntas from '../TablaPreguntas';
import { PreguntasRespuestas } from '@/features/types/types';

jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => ({
    currentUserData: { dni: '12345678', rol: 3 },
  }),
}));

const mockPreguntas: PreguntasRespuestas[] = [
  {
    id: 'p1',
    order: 1,
    respuesta: 'a',
    preguntaDocente: 'Establece relaciones entre datos de un patrón numérico.',
    alternativas: [
      { alternativa: 'a', descripcion: 'Alternativa correcta A', selected: false },
      { alternativa: 'b', descripcion: 'Alternativa B', selected: false },
    ],
  },
  {
    id: 'p2',
    order: 2,
    respuesta: 'b',
    preguntaDocente: 'Resuelve problemas de proporcionalidad directa.',
  },
];

const mockEstudiantes = [
  {
    dni: '99887766',
    nombresApellidos: 'Ana Pérez',
    puntaje: 10,
    nivel: 'En Proceso',
    respuestas: [
      { id: 'p1', order: 1, alternativas: [{ alternativa: 'a', selected: true }] },
      { id: 'p2', order: 2, alternativas: [{ alternativa: 'b', selected: true }] },
    ],
  },
];

describe('TablaPreguntas - Popover de pregunta instantáneo y arrastrable', () => {
  it('abre el popover de inmediato sin remontar filas de la tabla y permite cerrarlo', () => {
    const { container } = render(
      <TablaPreguntas
        estudiantes={mockEstudiantes}
        preguntasRespuestas={mockPreguntas}
        allowVerRespuestaCorrecta={true}
      />
    );

    const rowBefore = container.querySelector('tbody tr');
    expect(rowBefore).not.toBeNull();

    const btnP1 = screen.getByRole('button', { name: /Ver detalle de pregunta 1/i });
    fireEvent.click(btnP1);

    const dialog = screen.getByRole('dialog', { name: /Detalle de Pregunta 1/i });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText(/Establece relaciones entre datos/i)).toBeInTheDocument();
    expect(screen.getByText(/Respuesta correcta:/i)).toBeInTheDocument();
    expect(dialog).toHaveTextContent('A');
    expect(screen.getByText('Alternativa correcta A')).toBeInTheDocument();

    // La fila DOM debe mantenerse exactamente igual (sin desmontaje/remontaje)
    const rowAfter = container.querySelector('tbody tr');
    expect(rowAfter).toBe(rowBefore);

    // Cerrar con el botón ×
    fireEvent.click(screen.getByRole('button', { name: /Cerrar detalle de pregunta/i }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('permite arrastrar el popover con pointer events y moverlo con teclado (flechas)', () => {
    Object.defineProperty(window, 'innerWidth', { writable: true, configurable: true, value: 1200 });
    Object.defineProperty(window, 'innerHeight', { writable: true, configurable: true, value: 800 });

    render(<TablaPreguntas estudiantes={mockEstudiantes} preguntasRespuestas={mockPreguntas} />);

    fireEvent.click(screen.getByRole('button', { name: /Ver detalle de pregunta 1/i }));
    const dialog = screen.getByRole('dialog', { name: /Detalle de Pregunta 1/i });

    jest.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
      left: 800,
      top: 250,
      right: 1120,
      bottom: 430,
      width: 320,
      height: 180,
      x: 800,
      y: 250,
      toJSON: () => {},
    });
    Object.defineProperty(dialog, 'offsetWidth', { configurable: true, value: 320 });
    Object.defineProperty(dialog, 'offsetHeight', { configurable: true, value: 180 });

    const dragHandle = screen.getByRole('button', {
      name: /Mover ventana de pregunta\. Usa las flechas del teclado para mover\./i,
    });

    const headerBar = dragHandle.parentElement!.parentElement!;

    // Arrastre con puntero (usando MouseEvent con bubbles en jsdom para preservar clientX/clientY)
    fireEvent(
      headerBar,
      new MouseEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        button: 0,
        clientX: 840,
        clientY: 270,
      })
    );
    fireEvent(
      headerBar,
      new MouseEvent('pointermove', {
        bubbles: true,
        cancelable: true,
        clientX: 540,
        clientY: 170,
      })
    );
    fireEvent(
      headerBar,
      new MouseEvent('pointerup', {
        bubbles: true,
        cancelable: true,
        clientX: 540,
        clientY: 170,
      })
    );

    expect(dialog.style.left).toBe('0px');
    expect(dialog.style.top).toBe('0px');
    expect(dialog.style.transform).toBe('translate3d(500px, 150px, 0)');

    // Movimiento con teclado (flecha izquierda -16px)
    fireEvent.keyDown(dragHandle, { key: 'ArrowLeft' });
    expect(dialog.style.transform).toBe('translate3d(484px, 150px, 0)');

    // Cierre con Escape
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('oculta la respuesta correcta en el popup cuando allowVerRespuestaCorrecta es false', () => {
    render(
      <TablaPreguntas
        estudiantes={mockEstudiantes}
        preguntasRespuestas={mockPreguntas}
        allowVerRespuestaCorrecta={false}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: /Ver detalle de pregunta 1/i }));
    const dialog = screen.getByRole('dialog', { name: /Detalle de Pregunta 1/i });
    expect(dialog).toBeInTheDocument();
    expect(screen.getByText(/Establece relaciones entre datos/i)).toBeInTheDocument();
    expect(screen.queryByText(/Respuesta correcta:/i)).not.toBeInTheDocument();
    expect(screen.queryByText('Alternativa correcta A')).not.toBeInTheDocument();
  });
});
