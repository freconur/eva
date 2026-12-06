import React, { useEffect, useRef, useState } from 'react';
import styles from './QuestionNavigator.module.css';

interface QuestionNavigatorProps {
  totalQuestions: number;
  onQuestionClick?: (index: number) => void;
  activeQuestion?: number;
}

/**
 * Encuentra el contenedor padre con scroll activo (p. ej. `.contentWrapper` con `overflow: auto`).
 * Devuelve `null` si el desplazamiento corresponde al `window` global.
 */
export function findScrollContainer(element: HTMLElement | null): HTMLElement | null {
  if (typeof window === 'undefined') return null;
  let current: HTMLElement | null = element?.parentElement ?? null;
  while (current && current !== document.body && current !== document.documentElement) {
    const style = window.getComputedStyle(current);
    const overflowY = style.overflowY;
    const isScrollable = overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay';
    if (isScrollable && current.scrollHeight > current.clientHeight + 1) {
      return current;
    }
    current = current.parentElement;
  }
  return null;
}

/**
 * Calcula qué índice de pregunta `[id^="question-"]` está visible en la parte superior del área de scroll.
 */
export function detectActiveQuestionIndex(
  scrollContainer: HTMLElement | null,
  stickyTopOffset: number = 110
): number {
  const questionElements = document.querySelectorAll('[id^="question-"]');
  if (questionElements.length === 0) return 0;

  const containerTop = scrollContainer ? scrollContainer.getBoundingClientRect().top : 0;
  const threshold = containerTop + stickyTopOffset;
  let visibleQuestionIndex = 0;

  for (let i = 0; i < questionElements.length; i++) {
    const rect = questionElements[i].getBoundingClientRect();
    if (rect.top <= threshold + 120) {
      visibleQuestionIndex = i;
    } else {
      break;
    }
  }

  return visibleQuestionIndex;
}

const QuestionNavigator = ({
  totalQuestions,
  onQuestionClick,
  activeQuestion = 0,
}: QuestionNavigatorProps) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const navigatorRef = useRef<HTMLDivElement | null>(null);
  const buttonsContainerRef = useRef<HTMLDivElement | null>(null);
  const highlightTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Detectar scroll en el contenedor real (`.contentWrapper` o `window`) para activar estilos sticky elevados
  useEffect(() => {
    if (totalQuestions === 0) return;

    const scrollContainer = findScrollContainer(navigatorRef.current);
    const target: HTMLElement | Window = scrollContainer ?? window;

    const handleScroll = () => {
      const currentScrollTop = scrollContainer
        ? scrollContainer.scrollTop
        : window.scrollY || window.pageYOffset || 0;
      setIsScrolled(currentScrollTop > 16);
    };

    handleScroll();
    target.addEventListener('scroll', handleScroll, { passive: true });
    return () => target.removeEventListener('scroll', handleScroll);
  }, [totalQuestions]);

  // Centrar horizontalmente el botón activo en móviles si la barra tiene scroll horizontal
  useEffect(() => {
    const container = buttonsContainerRef.current;
    if (!container) return;
    const activeBtn = container.querySelector(`[data-question-index="${activeQuestion}"]`) as HTMLElement | null;
    if (!activeBtn) return;

    if (container.scrollWidth > container.clientWidth) {
      const targetLeft =
        activeBtn.offsetLeft - container.clientWidth / 2 + activeBtn.offsetWidth / 2;
      if (typeof container.scrollTo === 'function') {
        container.scrollTo({ left: Math.max(0, targetLeft), behavior: 'smooth' });
      }
    }
  }, [activeQuestion]);

  useEffect(() => {
    return () => {
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
    };
  }, []);

  const handleClick = (index: number) => {
    const element = document.getElementById(`question-${index}`);
    if (element) {
      const scrollContainer = findScrollContainer(navigatorRef.current ?? element);
      const navHeight = navigatorRef.current?.getBoundingClientRect().height ?? 76;
      const topGap = 18;

      if (scrollContainer) {
        const containerRect = scrollContainer.getBoundingClientRect();
        const elemRect = element.getBoundingClientRect();
        const targetTop =
          scrollContainer.scrollTop + (elemRect.top - containerRect.top) - navHeight - topGap;
        scrollContainer.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'smooth',
        });
      } else {
        const elemRect = element.getBoundingClientRect();
        const currentY = window.scrollY || window.pageYOffset || 0;
        const targetTop = currentY + elemRect.top - navHeight - topGap;
        window.scrollTo({
          top: Math.max(0, targetTop),
          behavior: 'smooth',
        });
      }

      // Efecto visual de enfoque breve en la tarjeta destino
      document
        .querySelectorAll('[data-nav-highlight="true"]')
        .forEach((node) => node.removeAttribute('data-nav-highlight'));
      element.setAttribute('data-nav-highlight', 'true');
      if (highlightTimerRef.current) {
        clearTimeout(highlightTimerRef.current);
      }
      highlightTimerRef.current = setTimeout(() => {
        element.removeAttribute('data-nav-highlight');
      }, 1150);
    }

    if (onQuestionClick) {
      onQuestionClick(index);
    }
  };

  if (totalQuestions === 0) return null;

  const clampedActive = Math.min(Math.max(activeQuestion, 0), Math.max(0, totalQuestions - 1));
  const progressPct = totalQuestions > 0 ? ((clampedActive + 1) / totalQuestions) * 100 : 0;

  return (
    <nav
      ref={navigatorRef}
      aria-label="Navegación rápida de preguntas"
      data-testid="question-navigator"
      className={`${styles.navigatorContainer} ${isScrolled ? styles.scrolled : ''}`}
    >
      <div className={styles.scrollWrapper}>
        <div className={styles.metaRow}>
          <span className={styles.metaLabel}>Navegador de preguntas</span>
          <span className={styles.metaCounter} data-testid="question-navigator-counter">
            Pregunta {clampedActive + 1} de {totalQuestions}
          </span>
        </div>

        <div ref={buttonsContainerRef} className={styles.buttonsContainer}>
          {Array.from({ length: totalQuestions }).map((_, index) => {
            const isActive = clampedActive === index;
            return (
              <button
                key={index}
                type="button"
                data-question-index={index}
                aria-label={`Ir a la pregunta ${index + 1}`}
                aria-current={isActive ? 'true' : undefined}
                className={`${styles.navButton} ${isActive ? styles.active : ''}`}
                onClick={() => handleClick(index)}
                title={`Ir a la pregunta ${index + 1}`}
              >
                <span className={styles.navButtonText}>{index + 1}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Barra sutil de progreso en la base del navegador sticky */}
      <div className={styles.progressTrack} aria-hidden="true">
        <div className={styles.progressFill} style={{ width: `${progressPct}%` }} />
      </div>
    </nav>
  );
};

export default QuestionNavigator;
