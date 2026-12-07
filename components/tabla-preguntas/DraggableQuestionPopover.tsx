import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MdDragIndicator } from 'react-icons/md';
import styles from './TablaPreguntas.module.css';

export interface DraggableQuestionPopoverProps {
  questionNumber: number;
  preguntaDocente?: string;
  respuestaCorrecta?: string;
  alternativaCorrectaDescripcion?: string;
  showRespuestaCorrecta?: boolean;
  onClose: () => void;
}

const VIEWPORT_PADDING = 8;
const KEYBOARD_STEP = 16;

const DraggableQuestionPopover: React.FC<DraggableQuestionPopoverProps> = ({
  questionNumber,
  preguntaDocente,
  respuestaCorrecta,
  alternativaCorrectaDescripcion,
  showRespuestaCorrecta = false,
  onClose,
}) => {
  const popoverRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLButtonElement>(null);
  const rafIdRef = useRef<number | null>(null);
  const dragStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    offsetX: number;
    offsetY: number;
    maxLeft: number;
    maxTop: number;
    currentLeft: number;
    currentTop: number;
  }>({
    active: false,
    pointerId: null,
    offsetX: 0,
    offsetY: 0,
    maxLeft: 0,
    maxTop: 0,
    currentLeft: 0,
    currentTop: 0,
  });

  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [liveAnnouncement, setLiveAnnouncement] = useState('');

  const clampWithBounds = (left: number, top: number, maxLeft: number, maxTop: number) => ({
    left: Math.max(VIEWPORT_PADDING, Math.min(left, maxLeft)),
    top: Math.max(VIEWPORT_PADDING, Math.min(top, maxTop)),
  });

  const clampPosition = useCallback((left: number, top: number) => {
    if (typeof window === 'undefined') return { left, top };
    const el = popoverRef.current;
    const width = el?.offsetWidth || 320;
    const height = el?.offsetHeight || 180;
    const maxLeft = Math.max(VIEWPORT_PADDING, window.innerWidth - width - VIEWPORT_PADDING);
    const maxTop = Math.max(VIEWPORT_PADDING, window.innerHeight - height - VIEWPORT_PADDING);

    return clampWithBounds(left, top, maxLeft, maxTop);
  }, []);

  // Re-clamp on viewport resize so the popup never falls off-screen
  useEffect(() => {
    const handleResize = () => {
      setPosition((prev) => (prev ? clampPosition(prev.left, prev.top) : prev));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [clampPosition]);

  // Dismiss with Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // Cleanup pending animation frame on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  const applyTransform = (el: HTMLDivElement, left: number, top: number) => {
    el.style.left = '0px';
    el.style.top = '0px';
    el.style.right = 'auto';
    el.style.transform = `translate3d(${left}px, ${top}px, 0)`;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== undefined && e.button !== 0) return;
    const target = e.target as HTMLElement | null;
    // Do not start dragging when pressing the close button
    if (target?.closest('[data-close-popover="true"]')) return;

    const el = popoverRef.current;
    if (!el) return;

    if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return;
    const pointerId = e.pointerId ?? 0;
    const rect = el.getBoundingClientRect();
    const width = el.offsetWidth || rect.width || 320;
    const height = el.offsetHeight || rect.height || 180;
    const maxLeft = Math.max(VIEWPORT_PADDING, window.innerWidth - width - VIEWPORT_PADDING);
    const maxTop = Math.max(VIEWPORT_PADDING, window.innerHeight - height - VIEWPORT_PADDING);
    const initialPos = clampWithBounds(rect.left, rect.top, maxLeft, maxTop);

    dragStateRef.current = {
      active: true,
      pointerId,
      offsetX: e.clientX - initialPos.left,
      offsetY: e.clientY - initialPos.top,
      maxLeft,
      maxTop,
      currentLeft: initialPos.left,
      currentTop: initialPos.top,
    };

    // Anchor to (0, 0) once and move exclusively via GPU translate3d
    applyTransform(el, initialPos.left, initialPos.top);

    if (typeof e.currentTarget.setPointerCapture === 'function' && e.pointerId !== undefined) {
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Ignore if pointer capture is unavailable in synthetic test environments
      }
    }

    setPosition(initialPos);
    setIsDragging(true);
  };

  const updateDragPosition = useCallback((clientX: number, clientY: number, pointerId: number) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== pointerId) return;
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return;

    const next = clampWithBounds(
      clientX - drag.offsetX,
      clientY - drag.offsetY,
      drag.maxLeft,
      drag.maxTop
    );
    drag.currentLeft = next.left;
    drag.currentTop = next.top;

    // Coalesce high-frequency pointermove updates to 1 GPU transform per frame
    if (rafIdRef.current !== null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      const el = popoverRef.current;
      if (el && dragStateRef.current.active) {
        el.style.transform = `translate3d(${dragStateRef.current.currentLeft}px, ${dragStateRef.current.currentTop}px, 0)`;
      }
    });
  }, []);

  const endDrag = useCallback((pointerId: number) => {
    const drag = dragStateRef.current;
    if (!drag.active || drag.pointerId !== pointerId) return;

    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }

    drag.active = false;
    drag.pointerId = null;
    if (popoverRef.current) {
      applyTransform(popoverRef.current, drag.currentLeft, drag.currentTop);
    }
    setPosition({ left: drag.currentLeft, top: drag.currentTop });
    setIsDragging(false);
  }, []);

  // Document/window fallback listeners so fast drags never drop even without pointer capture
  useEffect(() => {
    if (!isDragging) return;
    const onMove = (ev: PointerEvent) => updateDragPosition(ev.clientX, ev.clientY, ev.pointerId ?? 0);
    const onUp = (ev: PointerEvent) => endDrag(ev.pointerId ?? 0);

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    };
  }, [isDragging, updateDragPosition, endDrag]);

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    updateDragPosition(e.clientX, e.clientY, e.pointerId ?? 0);
  };

  const finishDrag = (e: React.PointerEvent<HTMLElement>) => {
    endDrag(e.pointerId ?? 0);
  };

  const handleHandleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    let dx = 0;
    let dy = 0;
    let directionText = '';

    if (e.key === 'ArrowLeft') {
      dx = -KEYBOARD_STEP;
      directionText = 'movida a la izquierda';
    } else if (e.key === 'ArrowRight') {
      dx = KEYBOARD_STEP;
      directionText = 'movida a la derecha';
    } else if (e.key === 'ArrowUp') {
      dy = -KEYBOARD_STEP;
      directionText = 'movida arriba';
    } else if (e.key === 'ArrowDown') {
      dy = KEYBOARD_STEP;
      directionText = 'movida abajo';
    } else {
      return;
    }

    e.preventDefault();
    const el = popoverRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const baseLeft = position ? position.left : rect.left;
    const baseTop = position ? position.top : rect.top;
    const next = clampPosition(baseLeft + dx, baseTop + dy);
    setPosition(next);
    setLiveAnnouncement(`Ventana de pregunta ${directionText}`);
  };

  const inlineStyle: React.CSSProperties | undefined = position
    ? {
        left: '0px',
        top: '0px',
        right: 'auto',
        transform: `translate3d(${position.left}px, ${position.top}px, 0)`,
      }
    : undefined;

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={`Detalle de Pregunta ${questionNumber}`}
      className={`${styles.questionPopover} ${isDragging ? styles.questionPopoverDragging : ''}`}
      style={inlineStyle}
      onClick={(e) => e.stopPropagation()}
    >
      <div className={styles.popoverContent}>
        <div
          className={`${styles.popoverHeader} ${styles.popoverDragHandle} ${isDragging ? styles.dragging : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onLostPointerCapture={finishDrag}
          title="Arrastra para mover esta ventana"
        >
          <div className={styles.headerLeft}>
            <button
              ref={handleRef}
              type="button"
              data-drag-handle="true"
              className={`${styles.dragGripButton} ${isDragging ? styles.dragging : ''}`}
              aria-label="Mover ventana de pregunta. Usa las flechas del teclado para mover."
              onKeyDown={handleHandleKeyDown}
            >
              <MdDragIndicator aria-hidden="true" />
            </button>
            <span className={styles.questionNumber}>Pregunta {questionNumber}</span>
          </div>
          <div className={styles.headerRight}>
            <button
              type="button"
              data-close-popover="true"
              className={styles.closeButton}
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              aria-label="Cerrar detalle de pregunta"
            >
              ×
            </button>
          </div>
        </div>
        <div className={styles.popoverBody}>
          <span className={styles.questionLabel}>Actuación:</span>
          <p className={styles.questionText}>
            {preguntaDocente || 'Sin descripción de actuación registrada.'}
          </p>

          {showRespuestaCorrecta && (
            <div className="mt-2 pt-2.5 border-t border-slate-100">
              <span className={styles.questionLabel}>Respuesta correcta:</span>
              {respuestaCorrecta ? (
                <div className="mt-1.5 flex items-start gap-2 rounded-lg bg-emerald-50 border border-emerald-200/80 px-2.5 py-2">
                  <span className="inline-flex items-center justify-center min-w-[24px] h-6 px-1.5 rounded-md bg-emerald-600 text-white text-xs font-bold shrink-0">
                    {respuestaCorrecta}
                  </span>
                  {alternativaCorrectaDescripcion && (
                    <span className="text-xs text-emerald-900 leading-snug">
                      {alternativaCorrectaDescripcion}
                    </span>
                  )}
                </div>
              ) : (
                <p className="mt-1 text-xs text-slate-500">Sin clave registrada.</p>
              )}
            </div>
          )}
        </div>
      </div>
      <div className={styles.visuallyHidden} aria-live="polite">
        {liveAnnouncement}
      </div>
    </div>
  );
};

export default React.memo(DraggableQuestionPopover);
