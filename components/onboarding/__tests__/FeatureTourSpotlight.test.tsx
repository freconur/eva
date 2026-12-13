import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { MdSearch, MdTableChart } from 'react-icons/md';
import {
  FeatureTourSpotlight,
  FeatureTourStep,
  computeCollisionFreeCardPosition,
} from '../FeatureTourSpotlight';

describe('FeatureTourSpotlight', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    Element.prototype.scrollIntoView = jest.fn();
  });

  afterEach(() => {
    jest.useRealTimers();
    window.localStorage.clear();
  });

  const buildMockDomAndSteps = (): FeatureTourStep[] => [
    {
      id: 'paso-1',
      target: 'demo-target-1',
      title: 'Primer Control',
      badge: 'PASO UNO',
      badgeColor: '#2563eb',
      icon: <MdTableChart />,
      pointerText: 'Haz clic en Control 1',
      actionHint: 'Explicación de acción 1',
      instruction: 'Instrucción clara del primer botón.',
      whatItDoes: 'Permite cambiar la vista.',
    },
    {
      id: 'paso-2',
      target: 'demo-target-2',
      title: 'Botón Buscar',
      badge: 'PASO DOS',
      badgeColor: '#059669',
      icon: <MdSearch />,
      pointerText: 'Pulsa Buscar aquí',
      actionHint: 'Explicación de acción 2',
      instruction: 'Instrucción clara del segundo botón.',
      whatItDoes: 'Consulta los datos del servidor.',
    },
  ];

  it('posiciona el spotlight y mueve el cursor animado de un objetivo a otro', () => {
    const onClose = jest.fn();

    render(
      <div>
        <div
          data-tour="demo-target-1"
          ref={(el) => {
            if (el) {
              el.getBoundingClientRect = () =>
                ({
                  top: 60,
                  left: 80,
                  right: 280,
                  bottom: 100,
                  width: 200,
                  height: 40,
                  x: 80,
                  y: 60,
                  toJSON: () => {},
                } as DOMRect);
            }
          }}
        >
          Target 1
        </div>
        <div
          data-tour="demo-target-2"
          ref={(el) => {
            if (el) {
              el.getBoundingClientRect = () =>
                ({
                  top: 240,
                  left: 420,
                  right: 540,
                  bottom: 280,
                  width: 120,
                  height: 40,
                  x: 420,
                  y: 240,
                  toJSON: () => {},
                } as DOMRect);
            }
          }}
        >
          Target 2
        </div>
        <FeatureTourSpotlight
          isOpen={true}
          onClose={onClose}
          steps={buildMockDomAndSteps()}
          storageKey="test_feature_tour_key"
        />
      </div>
    );

    act(() => {
      jest.advanceTimersByTime(250);
    });

    const cursor1 = screen.getByTestId('tour-animated-cursor');
    expect(cursor1).toBeInTheDocument();
    expect(screen.getByText('Haz clic en Control 1')).toBeInTheDocument();
    const firstLeft = parseFloat(cursor1.style.left);
    const firstTop = parseFloat(cursor1.style.top);

    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));

    act(() => {
      jest.advanceTimersByTime(250);
    });

    const cursor2 = screen.getByTestId('tour-animated-cursor');
    expect(screen.getByText('Pulsa Buscar aquí')).toBeInTheDocument();
    const secondLeft = parseFloat(cursor2.style.left);
    const secondTop = parseFloat(cursor2.style.top);

    expect(secondLeft).toBeGreaterThan(firstLeft);
    expect(secondTop).toBeGreaterThan(firstTop);

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(window.localStorage.getItem('test_feature_tour_key')).toBe('true');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('evita cubrir el elemento objetivo cambiando al lado libre y mantiene el modal visible en pantallas pequeñas', () => {
    // 1. Elemento cerca del borde inferior: aunque prefiera 'bottom', debe ubicarse arriba sin tapar el botón
    const bottomTargetPos = computeCollisionFreeCardPosition({
      targetRect: { left: 480, top: 610, width: 220, height: 48 },
      cardWidth: 396,
      cardHeight: 340,
      viewWidth: 1280,
      viewHeight: 720,
      preferredPosition: 'bottom',
    });
    expect(bottomTargetPos.overlapArea).toBe(0);
    expect(bottomTargetPos.top + 340).toBeLessThanOrEqual(610);

    // 2. Pantalla baja donde no entra ni arriba ni abajo: debe ubicarse al costado (izquierda o derecha) sin solapar
    const tightVerticalPos = computeCollisionFreeCardPosition({
      targetRect: { left: 520, top: 250, width: 200, height: 60 },
      cardWidth: 396,
      cardHeight: 340,
      viewWidth: 1280,
      viewHeight: 540,
      preferredPosition: 'top',
    });
    expect(tightVerticalPos.overlapArea).toBe(0);
    expect(tightVerticalPos.top).toBeGreaterThanOrEqual(12);
    expect(tightVerticalPos.top + 340).toBeLessThanOrEqual(540);

    // 3. Pantalla móvil pequeña: se mantiene 100% dentro de los límites visibles sin salirse
    const mobilePos = computeCollisionFreeCardPosition({
      targetRect: { left: 20, top: 200, width: 320, height: 60 },
      cardWidth: 336,
      cardHeight: 320,
      viewWidth: 360,
      viewHeight: 640,
      preferredPosition: 'bottom',
    });
    expect(mobilePos.left).toBeGreaterThanOrEqual(12);
    expect(mobilePos.left + 336).toBeLessThanOrEqual(348);
    expect(mobilePos.top).toBeGreaterThanOrEqual(12);
    expect(mobilePos.top + 320).toBeLessThanOrEqual(628);
  });
});
