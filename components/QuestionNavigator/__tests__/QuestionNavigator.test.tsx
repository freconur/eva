import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import QuestionNavigator, {
  findScrollContainer,
  detectActiveQuestionIndex,
} from '../QuestionNavigator';

describe('QuestionNavigator', () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('no renderiza nada cuando totalQuestions es 0', () => {
    const { container } = render(<QuestionNavigator totalQuestions={0} />);
    expect(container.firstChild).toBeNull();
  });

  it('renderiza los botones numerados y el contador de pregunta activa', () => {
    render(<QuestionNavigator totalQuestions={5} activeQuestion={2} />);

    expect(screen.getByTestId('question-navigator')).toBeInTheDocument();
    expect(screen.getByTestId('question-navigator-counter')).toHaveTextContent('Pregunta 3 de 5');

    const btn3 = screen.getByRole('button', { name: 'Ir a la pregunta 3' });
    expect(btn3).toHaveAttribute('aria-current', 'true');
  });

  it('hace scroll en el contenedor padre con overflow-y auto al hacer clic en una pregunta', () => {
    const scrollWrapper = document.createElement('div');
    scrollWrapper.style.overflowY = 'auto';
    Object.defineProperty(scrollWrapper, 'scrollHeight', { value: 2000, configurable: true });
    Object.defineProperty(scrollWrapper, 'clientHeight', { value: 600, configurable: true });
    Object.defineProperty(scrollWrapper, 'scrollTop', { value: 100, writable: true, configurable: true });
    scrollWrapper.getBoundingClientRect = jest.fn(() => ({
      top: 0,
      bottom: 600,
      left: 0,
      right: 1000,
      width: 1000,
      height: 600,
      x: 0,
      y: 0,
      toJSON: () => {},
    }));
    const containerScrollToMock = jest.fn();
    scrollWrapper.scrollTo = containerScrollToMock;

    const targetQuestion = document.createElement('div');
    targetQuestion.id = 'question-4';
    targetQuestion.getBoundingClientRect = jest.fn(() => ({
      top: 520,
      bottom: 700,
      left: 0,
      right: 900,
      width: 900,
      height: 180,
      x: 0,
      y: 520,
      toJSON: () => {},
    }));

    const navHost = document.createElement('div');
    scrollWrapper.appendChild(navHost);
    scrollWrapper.appendChild(targetQuestion);
    document.body.appendChild(scrollWrapper);

    const onQuestionClick = jest.fn();
    render(
      <QuestionNavigator
        totalQuestions={6}
        activeQuestion={0}
        onQuestionClick={onQuestionClick}
      />,
      { container: navHost }
    );

    const navEl = screen.getByTestId('question-navigator');
    navEl.getBoundingClientRect = jest.fn(() => ({
      top: 0,
      bottom: 82,
      left: 0,
      right: 1000,
      width: 1000,
      height: 82,
      x: 0,
      y: 0,
      toJSON: () => {},
    }));

    expect(findScrollContainer(navEl)).toBe(scrollWrapper);

    fireEvent.click(screen.getByRole('button', { name: 'Ir a la pregunta 5' }));

    // targetTop = 100 + (520 - 0) - 82 - 18 = 520
    expect(containerScrollToMock).toHaveBeenCalledWith({
      top: 520,
      behavior: 'smooth',
    });
    expect(onQuestionClick).toHaveBeenCalledWith(4);
    expect(targetQuestion).toHaveAttribute('data-nav-highlight', 'true');

    document.body.removeChild(scrollWrapper);
  });

  it('detecta la pregunta activa según su posición respecto al contenedor de scroll', () => {
    const q0 = document.createElement('div');
    q0.id = 'question-0';
    q0.getBoundingClientRect = jest.fn(() => ({ top: -250 } as DOMRect));

    const q1 = document.createElement('div');
    q1.id = 'question-1';
    q1.getBoundingClientRect = jest.fn(() => ({ top: 140 } as DOMRect));

    const q2 = document.createElement('div');
    q2.id = 'question-2';
    q2.getBoundingClientRect = jest.fn(() => ({ top: 450 } as DOMRect));

    document.body.append(q0, q1, q2);

    expect(detectActiveQuestionIndex(null, 120)).toBe(1);

    q0.remove();
    q1.remove();
    q2.remove();
  });
});
