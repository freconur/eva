import React, {
  useState,
  useEffect,
  useLayoutEffect,
  useCallback,
  useMemo,
  useRef,
} from 'react';
import { createPortal } from 'react-dom';
import {
  MdClose,
  MdChevronRight,
  MdChevronLeft,
  MdCheck,
  MdAutoAwesome,
} from 'react-icons/md';

export interface FeatureTourStep {
  id?: string;
  target?: string;
  title: string;
  badge: string;
  badgeColor: string;
  icon: React.ReactNode;
  instruction: string;
  whatItDoes: string;
  actionHint?: string;
  pointerText?: string;
  preferredPosition?: 'top' | 'bottom' | 'left' | 'right';
  actionBefore?: () => void;
}

export interface FeatureTourSpotlightProps {
  isOpen: boolean;
  onClose: () => void;
  steps: FeatureTourStep[];
  storageKey?: string;
  ariaLabelledBy?: string;
  showCursor?: boolean;
  initialStepId?: string;
}

interface CursorPoint {
  x: number;
  y: number;
  visible: boolean;
  flipLeft: boolean;
  flipTop: boolean;
}

interface BoxRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

type PlacementSide = 'top' | 'bottom' | 'left' | 'right';

/**
 * Calcula la posición óptima de la tarjeta para evitar solapar el elemento
 * destacado y mantener el modal 100% visible dentro del viewport.
 */
export function computeCollisionFreeCardPosition(params: {
  targetRect: BoxRect;
  cardWidth: number;
  cardHeight: number;
  viewWidth: number;
  viewHeight: number;
  preferredPosition?: PlacementSide;
}): { top: number; left: number; overlapArea: number } {
  const {
    targetRect,
    cardWidth,
    cardHeight,
    viewWidth,
    viewHeight,
    preferredPosition = 'bottom',
  } = params;

  const margin = 12;
  const spotlightPad = 9;
  const gap = 14;

  const spotLeft = targetRect.left - spotlightPad;
  const spotRight = targetRect.left + targetRect.width + spotlightPad;
  const spotTop = targetRect.top - spotlightPad;
  const spotBottom = targetRect.top + targetRect.height + spotlightPad;

  const centerAlignX = targetRect.left + (targetRect.width - cardWidth) / 2;
  const centerAlignY = targetRect.top + (targetRect.height - cardHeight) / 2;

  const rawBySide: Record<PlacementSide, { left: number; top: number }> = {
    bottom: { left: centerAlignX, top: spotBottom + gap },
    top: { left: centerAlignX, top: spotTop - gap - cardHeight },
    right: { left: spotRight + gap, top: centerAlignY },
    left: { left: spotLeft - gap - cardWidth, top: centerAlignY },
  };

  const orderMap: Record<PlacementSide, PlacementSide[]> = {
    bottom: ['bottom', 'top', 'right', 'left'],
    top: ['top', 'bottom', 'right', 'left'],
    right: ['right', 'left', 'bottom', 'top'],
    left: ['left', 'right', 'bottom', 'top'],
  };

  const maxLeft = Math.max(margin, viewWidth - cardWidth - margin);
  const maxTop = Math.max(margin, viewHeight - cardHeight - margin);

  const candidates = orderMap[preferredPosition].map((side, priorityIdx) => {
    const raw = rawBySide[side];
    const left = Math.max(margin, Math.min(maxLeft, raw.left));
    const top = Math.max(margin, Math.min(maxTop, raw.top));

    const overlapX = Math.max(
      0,
      Math.min(left + cardWidth, spotRight) - Math.max(left, spotLeft)
    );
    const overlapY = Math.max(
      0,
      Math.min(top + cardHeight, spotBottom) - Math.max(top, spotTop)
    );
    const overlapArea = overlapX * overlapY;
    const displacement = Math.abs(left - raw.left) + Math.abs(top - raw.top);

    return { side, priorityIdx, left, top, overlapArea, displacement };
  });

  candidates.sort((a, b) => {
    if (a.overlapArea !== b.overlapArea) return a.overlapArea - b.overlapArea;
    if (a.displacement !== b.displacement) return a.displacement - b.displacement;
    return a.priorityIdx - b.priorityIdx;
  });

  const best = candidates[0];
  return {
    top: best.top,
    left: best.left,
    overlapArea: best.overlapArea,
  };
}

export const FeatureTourSpotlight: React.FC<FeatureTourSpotlightProps> = ({
  isOpen,
  onClose,
  steps,
  storageKey,
  ariaLabelledBy = 'feature-tour-title',
  showCursor = true,
  initialStepId,
}) => {
  const initialStepIndex = useMemo(() => {
    if (!initialStepId) return 0;
    const foundIdx = steps.findIndex((step) => step.id === initialStepId);
    return foundIdx >= 0 ? foundIdx : 0;
  }, [steps, initialStepId]);

  const [currentStep, setCurrentStep] = useState<number>(() => initialStepIndex);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [cardSize, setCardSize] = useState<{ width: number; height: number }>({
    width: 396,
    height: 330,
  });
  const [cursorPoint, setCursorPoint] = useState<CursorPoint>({
    x: 0,
    y: 0,
    visible: false,
    flipLeft: false,
    flipTop: false,
  });
  const [mounted, setMounted] = useState<boolean>(false);
  const actionBeforeRef = useRef<(() => void) | undefined>(undefined);
  const cardRef = useRef<HTMLDivElement>(null);
  const wasOpenRef = useRef<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen && !wasOpenRef.current) {
      setCurrentStep(initialStepIndex);
    } else if (!isOpen) {
      setCursorPoint((prev) => ({ ...prev, visible: false }));
    }
    wasOpenRef.current = isOpen;
  }, [isOpen, initialStepIndex]);

  const computeRectAndCursor = useCallback((targetSelector?: string) => {
    if (!targetSelector || typeof document === 'undefined') {
      setTargetRect(null);
      setCursorPoint((prev) => ({ ...prev, visible: false }));
      return;
    }

    const el = document.querySelector(`[data-tour="${targetSelector}"]`);
    if (!el) {
      setTargetRect(null);
      setCursorPoint((prev) => ({ ...prev, visible: false }));
      return;
    }

    const rect = el.getBoundingClientRect();
    setTargetRect(rect);

    const viewW = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const viewH = typeof window !== 'undefined' ? window.innerHeight : 720;

    // Ubicar la punta del dedo índice justo sobre una zona visible del elemento
    const rawX = rect.left + Math.min(rect.width * 0.65, Math.max(20, rect.width - 24));
    const rawY = rect.top + Math.min(rect.height * 0.62, Math.max(14, rect.height - 10));

    const clampedX = Math.max(18, Math.min(viewW - 42, rawX));
    const clampedY = Math.max(18, Math.min(viewH - 42, rawY));

    setCursorPoint({
      x: clampedX,
      y: clampedY,
      visible: true,
      flipLeft: clampedX > viewW - 220,
      flipTop: clampedY > viewH - 96,
    });
  }, []);

  const currentStepData = useMemo(
    () => steps[currentStep] || steps[0],
    [steps, currentStep]
  );

  actionBeforeRef.current = currentStepData?.actionBefore;

  // Medir tamaño real del modal para evitar que invada el área iluminada o se corte fuera de pantalla
  useLayoutEffect(() => {
    if (!isOpen || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      setCardSize((prev) =>
        Math.abs(prev.width - rect.width) > 1 || Math.abs(prev.height - rect.height) > 1
          ? { width: rect.width, height: rect.height }
          : prev
      );
    }
  }, [isOpen, currentStep, targetRect]);

  useEffect(() => {
    if (!isOpen || !currentStepData) {
      setTargetRect(null);
      return;
    }

    actionBeforeRef.current?.();

    const targetId = currentStepData.target;

    const scrollTargetAndSync = () => {
      if (targetId) {
        const el = document.querySelector(`[data-tour="${targetId}"]`);
        if (el && typeof el.scrollIntoView === 'function') {
          el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'nearest' });
        }
      }
      computeRectAndCursor(targetId);
    };

    // Sincronizar tras el cambio de vista y al asentarse el scroll suave
    const t1 = setTimeout(scrollTargetAndSync, 90);
    const t2 = setTimeout(() => computeRectAndCursor(targetId), 280);
    const t3 = setTimeout(() => computeRectAndCursor(targetId), 540);

    const handleSync = () => computeRectAndCursor(targetId);
    window.addEventListener('resize', handleSync);
    window.addEventListener('scroll', handleSync, { passive: true, capture: true });

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      window.removeEventListener('resize', handleSync);
      window.removeEventListener('scroll', handleSync, true);
    };
  }, [isOpen, currentStep, currentStepData, computeRectAndCursor]);

  const handleFinish = useCallback(() => {
    if (storageKey && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(storageKey, 'true');
      } catch {
        // Ignorar errores de almacenamiento
      }
    }
    onClose();
  }, [storageKey, onClose]);

  const handleNext = useCallback(() => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleFinish();
    }
  }, [currentStep, steps.length, handleFinish]);

  const handlePrev = useCallback(() => {
    if (currentStep > 0) {
      setCurrentStep((prev) => prev - 1);
    }
  }, [currentStep]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleFinish();
      } else if (e.key === 'ArrowRight') {
        handleNext();
      } else if (e.key === 'ArrowLeft') {
        handlePrev();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, handleNext, handlePrev, handleFinish]);

  if (!isOpen || !mounted || !currentStepData) return null;

  const isCenteredModal = !currentStepData.target || !targetRect;

  const getTooltipStyle = (): React.CSSProperties => {
    if (isCenteredModal || !targetRect) {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }

    const viewW = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const viewH = typeof window !== 'undefined' ? window.innerHeight : 720;
    const effectiveCardW = Math.min(cardSize.width || 396, viewW - 24);
    const effectiveCardH = Math.min(cardSize.height || 330, viewH - 24);

    const { top, left } = computeCollisionFreeCardPosition({
      targetRect: {
        left: targetRect.left,
        top: targetRect.top,
        width: targetRect.width,
        height: targetRect.height,
      },
      cardWidth: effectiveCardW,
      cardHeight: effectiveCardH,
      viewWidth: viewW,
      viewHeight: viewH,
      preferredPosition: currentStepData.preferredPosition || 'bottom',
    });

    return {
      top: `${top}px`,
      left: `${left}px`,
      transform: 'none',
    };
  };

  const tourContent = (
    <div
      className="fixed inset-0 z-[10000] overflow-hidden"
      onClick={handleFinish}
    >
      {isCenteredModal && (
        <div className="fixed inset-0 bg-slate-950/65 backdrop-blur-[3px] z-[10000] transition-opacity duration-300" />
      )}

      {/* Spotlight iluminado alrededor del elemento objetivo */}
      {!isCenteredModal && targetRect && (
        <div
          data-testid="tour-spotlight-ring"
          className="fixed rounded-2xl border-2 pointer-events-none z-[10001] transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]"
          style={{
            top: `${Math.max(0, targetRect.top - 7)}px`,
            left: `${Math.max(0, targetRect.left - 7)}px`,
            width: `${targetRect.width + 14}px`,
            height: `${targetRect.height + 14}px`,
            borderColor: currentStepData.badgeColor,
            boxShadow: `0 0 0 9999px rgba(15, 23, 42, 0.72), 0 0 0 5px ${currentStepData.badgeColor}28, 0 16px 36px rgba(15, 23, 42, 0.45)`,
          }}
        />
      )}

      {/* Cursor guía con ícono de manito animada que se desliza suavemente */}
      {showCursor && !isCenteredModal && cursorPoint.visible && (
        <div
          data-testid="tour-animated-cursor"
          aria-hidden="true"
          className="fixed z-[10003] pointer-events-none"
          style={{
            left: `${cursorPoint.x}px`,
            top: `${cursorPoint.y}px`,
            transition:
              'left 620ms cubic-bezier(0.22, 1, 0.36, 1), top 620ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        >
          {/* Halo expansivo desde la punta del dedo índice */}
          <span
            className="animate-tour-cursor-ripple absolute left-1 top-0.5 w-10 h-10 rounded-full border-2"
            style={{
              borderColor: currentStepData.badgeColor,
              backgroundColor: `${currentStepData.badgeColor}24`,
            }}
          />

          {/* Ícono vectorial de manito apuntando */}
          <div className="animate-tour-cursor-tap relative -ml-2 -mt-1 drop-shadow-[0_8px_16px_rgba(15,23,42,0.48)]">
            <svg
              width="32"
              height="34"
              viewBox="0 0 32 34"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <path
                d="M11.6 3.2C11.6 2.1 12.5 1.2 13.6 1.2C14.7 1.2 15.6 2.1 15.6 3.2V13.4C16.1 12.8 16.9 12.4 17.8 12.4C19.1 12.4 20.2 13.2 20.6 14.3C21.2 13.9 21.9 13.6 22.7 13.6C24.2 13.6 25.4 14.6 25.7 16C26.2 15.7 26.8 15.6 27.4 15.6C29.1 15.6 30.4 16.9 30.4 18.6V23.4C30.4 28.4 26.4 32.4 21.4 32.4H16.5C13.6 32.4 10.9 31.1 9.1 28.8L4.3 22.8C3.5 21.8 3.7 20.3 4.7 19.5C5.7 18.7 7.1 18.9 7.9 19.9L11.6 24.1V3.2Z"
                fill="#FFFFFF"
                stroke="#0F172A"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <circle cx="13.6" cy="3.6" r="1.6" fill={currentStepData.badgeColor} />
            </svg>
          </div>

          {currentStepData.pointerText && (
            <div
              className={`whitespace-nowrap px-3 py-1 rounded-full bg-slate-900/90 text-white text-[11px] font-bold shadow-xl border border-white/20 backdrop-blur-md flex items-center gap-1.5 ${
                cursorPoint.flipTop ? '-mt-14' : 'mt-1'
              } ${cursorPoint.flipLeft ? '-translate-x-full -ml-1' : 'ml-5'}`}
            >
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: currentStepData.badgeColor }}
              />
              <span>{currentStepData.pointerText}</span>
            </div>
          )}
        </div>
      )}

      {/* Tarjeta explicativa premium con límite automático para pantallas pequeñas */}
      <div
        ref={cardRef}
        className="fixed z-[10002] w-[396px] max-w-[calc(100vw-24px)] max-h-[calc(100vh-24px)] overflow-y-auto rounded-[22px] bg-white/95 backdrop-blur-xl border border-white/80 ring-1 ring-slate-900/10 shadow-[0_32px_72px_-16px_rgba(15,23,42,0.58)] transition-all duration-300"
        style={getTooltipStyle()}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby={ariaLabelledBy}
      >
        {/* Cabecera con resplandor ambiental sutil según acento del paso */}
        <div
          className="relative px-5 pt-4 pb-3 border-b border-slate-100/90 flex items-center justify-between gap-2 overflow-hidden"
          style={{
            background: `linear-gradient(135deg, ${currentStepData.badgeColor}14 0%, rgba(255,255,255,0.92) 70%)`,
          }}
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wider border backdrop-blur-xs"
              style={{
                backgroundColor: `${currentStepData.badgeColor}12`,
                color: currentStepData.badgeColor,
                borderColor: `${currentStepData.badgeColor}30`,
              }}
            >
              <span
                className="w-1.5 h-1.5 rounded-full shrink-0"
                style={{ backgroundColor: currentStepData.badgeColor }}
              />
              <span className="truncate">{currentStepData.badge}</span>
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-bold text-slate-500 tabular-nums">
              {currentStep + 1} / {steps.length}
            </span>
            <button
              type="button"
              onClick={handleFinish}
              title="Cerrar guía (Esc)"
              aria-label="Cerrar guía"
              className="w-7 h-7 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <MdClose className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Contenido editorial limpio */}
        <div className="px-5 py-4 space-y-3.5">
          <div className="flex items-start gap-3.5">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center text-xl shrink-0 border shadow-xs"
              style={{
                backgroundColor: `${currentStepData.badgeColor}14`,
                borderColor: `${currentStepData.badgeColor}28`,
              }}
            >
              {currentStepData.icon}
            </div>
            <div className="min-w-0 flex-1 pt-0.5">
              <h3
                id={ariaLabelledBy}
                className="text-[16px] font-extrabold text-slate-900 tracking-tight leading-snug"
              >
                {currentStepData.title}
              </h3>
              {currentStepData.actionHint && (
                <p
                  className="mt-0.5 text-[11px] font-bold tracking-tight"
                  style={{ color: currentStepData.badgeColor }}
                >
                  {currentStepData.actionHint}
                </p>
              )}
            </div>
          </div>

          <p className="text-[13.5px] text-slate-600 leading-[1.6]">
            {currentStepData.instruction}
          </p>

          <div
            className="pl-3.5 pr-3 py-2.5 rounded-r-xl border-l-[3px] text-xs text-slate-600 leading-relaxed flex items-start gap-2"
            style={{
              borderLeftColor: currentStepData.badgeColor,
              backgroundColor: `${currentStepData.badgeColor}08`,
            }}
          >
            <MdAutoAwesome
              className="w-3.5 h-3.5 shrink-0 mt-0.5"
              style={{ color: currentStepData.badgeColor }}
            />
            <div>
              <span className="font-bold text-slate-800">¿Para qué sirve? </span>
              <span>{currentStepData.whatItDoes}</span>
            </div>
          </div>
        </div>

        {/* Pie con puntos interactivos y botones estilizados */}
        <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-slate-50/75 border-t border-slate-100">
          <div className="flex items-center gap-2 min-w-0">
            <span className="sr-only">
              Paso {currentStep + 1} de {steps.length}
            </span>
            <div className="flex items-center gap-1.5">
              {steps.map((s, idx) => (
                <button
                  key={s.id || idx}
                  type="button"
                  onClick={() => setCurrentStep(idx)}
                  aria-label={`Ir al paso ${idx + 1}`}
                  className="h-1.5 rounded-full transition-all duration-300 cursor-pointer"
                  style={{
                    width: idx === currentStep ? '20px' : '6px',
                    backgroundColor:
                      idx === currentStep ? currentStepData.badgeColor : '#cbd5e1',
                  }}
                />
              ))}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {currentStep > 0 ? (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <MdChevronLeft className="w-4 h-4" />
                <span>Atrás</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="px-3 py-1.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/60 text-xs font-semibold transition-colors cursor-pointer"
              >
                Omitir guía
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl text-white text-xs font-bold shadow-md hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
              style={{
                backgroundColor: currentStepData.badgeColor,
                boxShadow: `0 6px 16px -4px ${currentStepData.badgeColor}66`,
              }}
            >
              <span>
                {currentStep === steps.length - 1 ? '¡Entendido!' : 'Siguiente'}
              </span>
              {currentStep < steps.length - 1 ? (
                <MdChevronRight className="w-4 h-4" />
              ) : (
                <MdCheck className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(tourContent, document.body);
};

export default FeatureTourSpotlight;
