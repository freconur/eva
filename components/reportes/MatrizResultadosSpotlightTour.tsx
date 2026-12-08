import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  MdClose,
  MdAutoAwesome,
  MdCampaign,
  MdAddCircleOutline,
  MdSchool,
  MdAssignment,
  MdSave,
  MdFilterList,
  MdTableChart,
  MdCheckCircle,
  MdChevronRight,
  MdChevronLeft,
  MdLightbulb,
  MdTouchApp,
} from 'react-icons/md';

export const MATRIZ_ONBOARDING_STORAGE_KEY = 'eva_onboarding_matriz_resultados_v1';

export interface MatrizResultadosSpotlightTourProps {
  isOpen: boolean;
  onClose: () => void;
  isAdminMatriz: boolean;
  mainViewMode: 'configuracion' | 'tabla' | 'graficos';
  setMainViewMode: (mode: 'configuracion' | 'tabla' | 'graficos') => void;
}

interface TourStep {
  target?: string;
  title: string;
  badge: string;
  badgeColor: string;
  icon: React.ReactNode;
  instruction: string;
  whatItDoes: string;
  pointerText?: string;
  preferredPosition?: 'top' | 'bottom' | 'left' | 'right';
  actionBefore?: () => void;
}

const MatrizResultadosSpotlightTour: React.FC<MatrizResultadosSpotlightTourProps> = ({
  isOpen,
  onClose,
  isAdminMatriz,
  mainViewMode,
  setMainViewMode,
}) => {
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [targetRect, setTargetRect] = useState<DOMRect | null>(null);
  const [mounted, setMounted] = useState<boolean>(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const tourSteps: TourStep[] = useMemo(() => {
    const steps: TourStep[] = [
      {
        title: 'Bienvenido a Matriz de Resultados',
        badge: '✨ GUÍA RÁPIDA',
        badgeColor: '#4f46e5',
        icon: <MdAutoAwesome style={{ color: '#4f46e5' }} />,
        instruction:
          'Aquí puedes organizar campañas de evaluación, vincular pruebas a cada etapa longitudinal (EDI, EP1, EP2...) y comparar resultados entre etapas.',
        whatItDoes:
          'En los siguientes pasos te mostraremos para qué sirve el selector de Campaña, los demás dropdowns y cada botón principal.',
        actionBefore: () => {
          if (isAdminMatriz && mainViewMode !== 'configuracion') {
            setMainViewMode('configuracion');
          }
        },
      },
      {
        target: 'tour-matriz-tabs',
        title: 'Pestañas Principales de Vista',
        badge: '📑 NAVEGACIÓN',
        badgeColor: '#2563eb',
        icon: <MdTableChart style={{ color: '#2563eb' }} />,
        pointerText: '👆 Alterna entre vistas aquí',
        instruction:
          isAdminMatriz
            ? 'Usa estas pestañas para pasar de Configuración a la Tabla Comparativa o a los Gráficos y Visualizaciones.'
            : 'Usa estas pestañas para alternar entre la Tabla Comparativa y los Gráficos y Visualizaciones.',
        whatItDoes:
          isAdminMatriz
            ? 'En Configuración defines qué evaluaciones integran cada campaña; en Tabla y Gráficos analizas el avance entre etapas.'
            : 'Cada pestaña muestra los resultados longitudinales de la campaña, grado y área que elijas.',
        preferredPosition: 'bottom',
      },
    ];

    if (isAdminMatriz) {
      steps.push(
        {
          target: 'tour-matriz-campana-select',
          title: 'Dropdown de Campaña Independiente',
          badge: '📣 CAMPAÑA',
          badgeColor: '#4f46e5',
          icon: <MdCampaign style={{ color: '#4f46e5' }} />,
          pointerText: '👆 Selecciona la campaña',
          instruction:
            'Este dropdown te permite elegir qué campaña estás configurando (por ejemplo: Campaña Principal o campañas piloto/alternas).',
          whatItDoes:
            'Cada campaña guarda su propia configuración de grados, áreas y etapas sin mezclarse ni alterar las evaluaciones originales.',
          preferredPosition: 'bottom',
          actionBefore: () => {
            if (mainViewMode !== 'configuracion') setMainViewMode('configuracion');
          },
        },
        {
          target: 'tour-matriz-campana-actions',
          title: 'Botones de Gestión de Campaña',
          badge: '⚙️ CREAR / EDITAR',
          badgeColor: '#7c3aed',
          icon: <MdAddCircleOutline style={{ color: '#7c3aed' }} />,
          pointerText: '👆 Crea, renombra o elimina',
          instruction:
            'Usa "Nueva Campaña" para crear un seguimiento paralelo, el ícono de lápiz para renombrarla y el tacho para eliminar campañas personalizadas.',
          whatItDoes:
            'La Campaña Principal está protegida (no se puede eliminar) para resguardar la configuración oficial.',
          preferredPosition: 'bottom',
          actionBefore: () => {
            if (mainViewMode !== 'configuracion') setMainViewMode('configuracion');
          },
        },
        {
          target: 'tour-matriz-grado-categoria',
          title: 'Dropdowns de Grado y Área / Categoría',
          badge: '🎓 GRADO Y ÁREA',
          badgeColor: '#0284c7',
          icon: <MdSchool style={{ color: '#0284c7' }} />,
          pointerText: '👆 Elige el grado y área',
          instruction:
            'Selecciona primero el Grado Escolar y el Área Curricular (con indicador ✓ si ya tiene etapas guardadas).',
          whatItDoes:
            'Filtra la grilla inferior para asignar las pruebas específicas de ese grado y materia dentro de la campaña activa.',
          preferredPosition: 'bottom',
          actionBefore: () => {
            if (mainViewMode !== 'configuracion') setMainViewMode('configuracion');
          },
        },
        {
          target: 'tour-matriz-etapas-grid',
          title: 'Asignación de Evaluaciones por Etapa',
          badge: '📋 ETAPAS (EDI, EP1...)',
          badgeColor: '#0d9488',
          icon: <MdAssignment style={{ color: '#0d9488' }} />,
          pointerText: '👆 Asigna cada evaluación',
          instruction:
            'En cada fila (EDI, EP1, EP2...) abre el dropdown para elegir la evaluación correspondiente o usa "Agregar otra Etapa" para sumar más.',
          whatItDoes:
            'Las pruebas del grado seleccionado se resaltan en azul, con insignia ACTIVO en verde o CERRADO en gris, y se bloquean duplicados entre etapas.',
          preferredPosition: 'top',
          actionBefore: () => {
            if (mainViewMode !== 'configuracion') setMainViewMode('configuracion');
          },
        },
        {
          target: 'tour-matriz-save-btn',
          title: 'Guardar y Ver Tabla Comparativa',
          badge: '💾 GUARDAR',
          badgeColor: '#16a34a',
          icon: <MdSave style={{ color: '#16a34a' }} />,
          pointerText: '👆 Guarda tus cambios aquí',
          instruction:
            'Presiona "Guardar Configuración" para aplicar los cambios, o usa "Ver Tabla Comparativa" para ir directo a los resultados.',
          whatItDoes:
            'Sincroniza la configuración de esta campaña con la Tabla Comparativa, los Gráficos y los reportes por UGEL/Directores.',
          preferredPosition: 'top',
          actionBefore: () => {
            if (mainViewMode !== 'configuracion') setMainViewMode('configuracion');
          },
        }
      );
    }

    steps.push(
      {
        target: 'tour-matriz-toolbar',
        title: 'Filtros de Tabla Comparativa y Gráficos',
        badge: '🔍 FILTROS DE ANÁLISIS',
        badgeColor: '#2563eb',
        icon: <MdFilterList style={{ color: '#2563eb' }} />,
        pointerText: '👆 Filtra y recalcula aquí',
        instruction:
          'En Tabla Comparativa y Gráficos aparece esta barra para elegir Campaña, Grado, Área y Año Escolar, además del botón "Actualizar".',
        whatItDoes:
          'Permite cambiar rápidamente de campaña o grado para comparar el desempeño longitudinal sin volver a Configuración.',
        preferredPosition: 'bottom',
        actionBefore: () => {
          if (mainViewMode === 'configuracion') setMainViewMode('tabla');
        },
      },
      {
        title: '¡Listo! Ya dominas la Matriz',
        badge: '🎉 GUÍA COMPLETADA',
        badgeColor: '#10b981',
        icon: <MdCheckCircle style={{ color: '#10b981' }} />,
        instruction:
          'Ya conoces para qué sirve el dropdown de Campaña, los selectores de Grado/Área/Etapas y cada botón de acción.',
        whatItDoes:
          'Puedes volver a abrir este recorrido guiado cuando lo necesites desde el botón "Guía" en la parte superior.',
        actionBefore: () => {
          if (isAdminMatriz && mainViewMode !== 'configuracion') {
            setMainViewMode('configuracion');
          }
        },
      }
    );

    return steps;
  }, [isAdminMatriz, mainViewMode, setMainViewMode]);

  useEffect(() => {
    if (isOpen) {
      setCurrentStep(0);
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setTargetRect(null);
      return;
    }

    const step = tourSteps[currentStep];
    if (step?.actionBefore) {
      step.actionBefore();
    }

    const updateRect = () => {
      if (!step?.target) {
        setTargetRect(null);
        return;
      }
      const el = document.querySelector(`[data-tour="${step.target}"]`);
      if (el) {
        setTargetRect(el.getBoundingClientRect());
      } else {
        setTargetRect(null);
      }
    };

    const timer = setTimeout(() => {
      if (step?.target) {
        const el = document.querySelector(`[data-tour="${step.target}"]`);
        if (el) {
          el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
      updateRect();
    }, 220);

    window.addEventListener('resize', updateRect);
    window.addEventListener('scroll', updateRect, { passive: true });

    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', updateRect);
      window.removeEventListener('scroll', updateRect);
    };
  }, [currentStep, isOpen, tourSteps]);

  const handleFinish = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(MATRIZ_ONBOARDING_STORAGE_KEY, 'true');
      } catch {
        // no-op
      }
    }
    onClose();
  }, [onClose]);

  const handleNext = useCallback(() => {
    if (currentStep < tourSteps.length - 1) {
      setCurrentStep((prev) => prev + 1);
    } else {
      handleFinish();
    }
  }, [currentStep, tourSteps.length, handleFinish]);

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

  if (!isOpen || !mounted) return null;

  const currentStepData = tourSteps[currentStep] || tourSteps[0];
  const isCenteredModal = !currentStepData.target || !targetRect;

  const getTooltipStyle = (): React.CSSProperties => {
    if (isCenteredModal || !targetRect) {
      return {
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
      };
    }

    const cardWidth = 380;
    const estimatedHeight = 270;
    const margin = 16;
    const position = currentStepData.preferredPosition || 'bottom';

    let top = 0;
    let left = 0;

    if (position === 'bottom') {
      top = targetRect.bottom + margin;
      left = targetRect.left + (targetRect.width - cardWidth) / 2;
      if (top + estimatedHeight > window.innerHeight - margin) {
        top = Math.max(margin, targetRect.top - estimatedHeight - margin);
      }
    } else if (position === 'top') {
      top = targetRect.top - estimatedHeight - margin;
      left = targetRect.left + (targetRect.width - cardWidth) / 2;
      if (top < margin) {
        top = Math.min(window.innerHeight - estimatedHeight - margin, targetRect.bottom + margin);
      }
    } else if (position === 'right') {
      left = targetRect.right + margin;
      top = targetRect.top + (targetRect.height - estimatedHeight) / 2;
      if (left + cardWidth > window.innerWidth - margin) {
        left = targetRect.left - cardWidth - margin;
      }
    } else {
      left = targetRect.left - cardWidth - margin;
      top = targetRect.top + (targetRect.height - estimatedHeight) / 2;
    }

    left = Math.max(margin, Math.min(window.innerWidth - cardWidth - margin, left));
    top = Math.max(margin, Math.min(window.innerHeight - estimatedHeight - margin, top));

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
        <div className="fixed inset-0 bg-slate-900/70 backdrop-blur-xs z-[10000]" />
      )}

      {!isCenteredModal && targetRect && (
        <div
          className="fixed rounded-xl border-[2.5px] pointer-events-none z-[10001] transition-all duration-300"
          style={{
            top: `${Math.max(0, targetRect.top - 6)}px`,
            left: `${Math.max(0, targetRect.left - 6)}px`,
            width: `${targetRect.width + 12}px`,
            height: `${targetRect.height + 12}px`,
            borderColor: currentStepData.badgeColor,
            boxShadow: '0 0 0 9999px rgba(15, 23, 42, 0.72), 0 0 24px rgba(99, 102, 241, 0.45)',
          }}
        >
          {currentStepData.pointerText && (
            <div className="absolute -top-9 left-1/2 -translate-x-1/2 whitespace-nowrap px-3 py-1 rounded-full bg-slate-900 text-white text-xs font-bold shadow-lg border border-white/15">
              {currentStepData.pointerText}
            </div>
          )}
        </div>
      )}

      <div
        className="fixed z-[10002] w-[380px] max-w-[calc(100vw-24px)] rounded-2xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        style={getTooltipStyle()}
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="matriz-tour-title"
      >
        {/* Cabecera */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-slate-100 bg-slate-50/70">
          <span
            className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-extrabold tracking-wide border"
            style={{
              backgroundColor: `${currentStepData.badgeColor}15`,
              color: currentStepData.badgeColor,
              borderColor: `${currentStepData.badgeColor}35`,
            }}
          >
            {currentStepData.badge}
          </span>
          <button
            type="button"
            onClick={handleFinish}
            title="Cerrar guía"
            aria-label="Cerrar guía"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
          >
            <MdClose className="w-4 h-4" />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="p-5 space-y-3.5">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0"
              style={{ backgroundColor: `${currentStepData.badgeColor}15` }}
            >
              {currentStepData.icon}
            </div>
            <h3
              id="matriz-tour-title"
              className="text-base font-extrabold text-slate-900 leading-snug"
            >
              {currentStepData.title}
            </h3>
          </div>

          <div className="flex items-start gap-2.5 text-sm text-slate-700 leading-relaxed">
            <MdTouchApp className="w-4 h-4 text-indigo-500 shrink-0 mt-1" />
            <p>{currentStepData.instruction}</p>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs text-slate-600 leading-relaxed">
            <MdLightbulb className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <p>{currentStepData.whatItDoes}</p>
          </div>
        </div>

        {/* Pie */}
        <div className="flex items-center justify-between px-5 py-3.5 bg-slate-50 border-t border-slate-100">
          <div className="text-xs font-semibold text-slate-500">
            Paso {currentStep + 1} de {tourSteps.length}
          </div>

          <div className="flex items-center gap-2">
            {currentStep > 0 ? (
              <button
                type="button"
                onClick={handlePrev}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <MdChevronLeft className="w-4 h-4" />
                <span>Atrás</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleFinish}
                className="px-3 py-1.5 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-200/50 text-xs font-semibold transition-colors cursor-pointer"
              >
                Omitir guía
              </button>
            )}

            <button
              type="button"
              onClick={handleNext}
              className="inline-flex items-center gap-1 px-4 py-1.5 rounded-xl text-white text-xs font-bold shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
              style={{ backgroundColor: currentStepData.badgeColor }}
            >
              <span>
                {currentStep === tourSteps.length - 1 ? '¡Entendido!' : 'Siguiente'}
              </span>
              {currentStep < tourSteps.length - 1 ? (
                <MdChevronRight className="w-4 h-4" />
              ) : (
                <MdCheckCircle className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(tourContent, document.body);
};

export default MatrizResultadosSpotlightTour;
