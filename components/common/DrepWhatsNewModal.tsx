import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import {
  MdAutoAwesome,
  MdCheckCircle,
  MdClose,
  MdTableChart,
  MdViewSidebar,
} from 'react-icons/md';
import { RiArrowRightUpLine, RiCompass3Line } from 'react-icons/ri';
import { CURRENT_CLIENT_VERSION } from '@/features/version/version.config';
import styles from './DrepWhatsNewModal.module.css';

export const DREP_WHATS_NEW_RELEASE_TAG = `${CURRENT_CLIENT_VERSION}-drep-suite`;

export const getDrepWhatsNewStorageKey = (dni?: string | number | null): string => {
  const safeDni = dni ? String(dni).trim() : 'drep';
  return `eva_drep_whats_new_v${DREP_WHATS_NEW_RELEASE_TAG}_${safeDni}`;
};

export interface DrepWhatsNewModalProps {
  isDrepUser: boolean;
  userDni?: string | number | null;
  forceOpen?: boolean;
  onDismiss?: () => void;
}

interface ReleaseFeatureSection {
  id: string;
  badge: string;
  title: string;
  href: string;
  linkLabel: string;
  accentBg: string;
  accentText: string;
  accentBorder: string;
  badgeBg: string;
  icon: React.ReactNode;
  highlights: string[];
}

const RELEASE_SECTIONS: ReleaseFeatureSection[] = [
  {
    id: 'gestion-estrategica',
    badge: 'GESTIÓN ESTRATÉGICA',
    title: 'Control por rol, gobernanza UGEL y onboarding continuo',
    href: '/admin/gestion-estrategica',
    linkLabel: 'Ir a Gestión Estratégica',
    accentBg: 'bg-teal-50',
    accentText: 'text-teal-700',
    accentBorder: 'border-teal-200/80',
    badgeBg: 'bg-teal-100/80 text-teal-800',
    icon: <RiCompass3Line className="text-xl text-teal-600" />,
    highlights: [
      'Switches independientes por campaña para habilitar o restringir visibilidad hacia Director, Especialista y Docente, junto con filtros y acciones masivas.',
      'Título editable y 10 paletas institucionales exclusivas para DREP, además de revisión con comparativa antes/después e historial de versiones.',
      'Guía interactiva continua con manito animada desde la Matriz Regional DREP hasta la Configuración de Campañas e Indicadores.',
    ],
  },
  {
    id: 'matriz-resultados',
    badge: 'MATRIZ DE RESULTADOS',
    title: 'Carga bajo demanda, Skeletons y mejor orden de configuración',
    href: '/admin/matriz-resultados',
    linkLabel: 'Ir a Matriz de Resultados',
    accentBg: 'bg-sky-50',
    accentText: 'text-sky-700',
    accentBorder: 'border-sky-200/80',
    badgeBg: 'bg-sky-100/80 text-sky-800',
    icon: <MdTableChart className="text-xl text-sky-600" />,
    highlights: [
      'Tabla Comparativa optimizada: ahora eliges Campaña, Grado y Área y presionas Buscar para cargar datos con Skeletons de carga.',
      'Pestaña de Configuración organizada por bloques visuales claros, acceso habilitable para especialistas y selectores en mayúsculas.',
      'Título editable persistente en la nube para DREP y recorrido visual guiado con spotlight sin solapar controles.',
    ],
  },
  {
    id: 'personalizacion-sidebar',
    badge: 'PERSONALIZACIÓN DEL SIDEBAR',
    title: 'Drag & Drop entre secciones, nombres por rol y acabado visual',
    href: '/admin/configuracion/menu-lateral',
    linkLabel: 'Personalizar Menú Lateral',
    accentBg: 'bg-indigo-50',
    accentText: 'text-indigo-700',
    accentBorder: 'border-indigo-200/80',
    badgeBg: 'bg-indigo-100/80 text-indigo-800',
    icon: <MdViewSidebar className="text-xl text-indigo-600" />,
    highlights: [
      'Reordena menús principales y submenús mediante arrastrar y soltar, incluyendo mover ítems hacia otros submenús en tiempo real.',
      'Edita los nombres de cada sección del sidebar de forma independiente por rol.',
      'Nuevo diseño visual con ramificación vertical uniforme, fondo SVG sutil y resaltado translúcido solo en el menú activo o desplegado.',
    ],
  },
];

export const DrepWhatsNewModal: React.FC<DrepWhatsNewModalProps> = ({
  isDrepUser,
  userDni,
  forceOpen,
  onDismiss,
}) => {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef<boolean>(false);

  const storageKey = getDrepWhatsNewStorageKey(userDni);

  useEffect(() => {
    if (!isDrepUser || typeof window === 'undefined') {
      setIsOpen(false);
      return;
    }

    if (forceOpen) {
      setIsOpen(true);
      return;
    }

    try {
      const seen = window.localStorage.getItem(storageKey);
      if (seen !== 'true') {
        setIsOpen(true);
      }
    } catch {
      setIsOpen(true);
    }
  }, [isDrepUser, storageKey, forceOpen]);

  const handleAcknowledge = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(storageKey, 'true');
      } catch {
        // Ignorar errores de almacenamiento
      }
    }
    setIsOpen(false);
    onDismiss?.();
  }, [storageKey, onDismiss]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isOpen) {
      if (typeof dialog.showModal === 'function') {
        if (!dialog.open) {
          dialog.showModal();
        }
      } else {
        dialog.setAttribute('open', '');
      }
    } else if (dialog.open || dialog.hasAttribute('open')) {
      if (typeof dialog.close === 'function') {
        dialog.close();
      } else {
        dialog.removeAttribute('open');
      }
    }
  }, [isOpen]);

  if (!isDrepUser || !isOpen) {
    return null;
  }

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>): boolean => {
    const dialog = dialogRef.current;
    if (!dialog) return false;
    const rect = dialog.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="drep-whats-new-title"
      aria-describedby="drep-whats-new-subtitle"
      onCancel={(e) => {
        e.preventDefault();
        handleAcknowledge();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutsideDialog(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutsideDialog(e)) {
          handleAcknowledge();
        }
        pressedOutsideRef.current = false;
      }}
      className={styles.dialog}
    >
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col max-h-[calc(100dvh-24px)]">
        {/* Cabecera institucional */}
        <header className="relative px-5 sm:px-7 py-5 bg-gradient-to-r from-teal-700 via-teal-600 to-sky-700 text-white shrink-0">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-2xl bg-white/15 border border-white/25 backdrop-blur-xs flex items-center justify-center shrink-0 shadow-xs">
                <MdAutoAwesome className="text-2xl text-amber-200" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold tracking-wider uppercase bg-white/20 text-white border border-white/25">
                    Novedades DREP
                  </span>
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-400/20 text-emerald-100 border border-emerald-300/30">
                    v{CURRENT_CLIENT_VERSION}
                  </span>
                </div>
                <h1
                  id="drep-whats-new-title"
                  className="text-lg sm:text-xl font-extrabold tracking-tight leading-snug text-white"
                >
                  Nuevas funciones y mejoras en tu portal
                </h1>
                <p
                  id="drep-whats-new-subtitle"
                  className="text-xs sm:text-sm text-teal-50/90 mt-1 leading-relaxed"
                >
                  Preparamos herramientas renovadas para fortalecer el seguimiento regional, el control por roles y la personalización de tu menú.
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleAcknowledge}
              aria-label="Cerrar novedades"
              title="Cerrar novedades"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 text-white flex items-center justify-center transition-colors shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
            >
              <MdClose className="text-xl" />
            </button>
          </div>
        </header>

        {/* Contenido desplazable con las 3 áreas de mejora */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-4 bg-slate-50/70">
          {RELEASE_SECTIONS.map((section) => (
            <section
              key={section.id}
              aria-label={section.badge}
              className={`rounded-2xl bg-white border ${section.accentBorder} p-4 sm:p-5 shadow-xs space-y-3`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl ${section.accentBg} border ${section.accentBorder} flex items-center justify-center shrink-0`}
                  >
                    {section.icon}
                  </div>
                  <div className="min-w-0">
                    <span
                      className={`inline-block px-2 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider ${section.badgeBg}`}
                    >
                      {section.badge}
                    </span>
                    <h2 className="text-sm sm:text-base font-bold text-slate-800 mt-0.5">
                      {section.title}
                    </h2>
                  </div>
                </div>

                <Link
                  href={section.href}
                  onClick={handleAcknowledge}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold ${section.accentBg} ${section.accentText} hover:opacity-90 transition-opacity shrink-0`}
                >
                  <span>{section.linkLabel}</span>
                  <RiArrowRightUpLine className="text-sm" />
                </Link>
              </div>

              <ul className="space-y-1.5 text-xs sm:text-sm text-slate-600 leading-relaxed pl-1">
                {section.highlights.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <MdCheckCircle className="text-base text-emerald-500 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {/* Pie fijo con acción principal */}
        <footer className="px-5 sm:px-7 py-4 bg-white border-t border-slate-200/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shrink-0">
          <p className="text-xs text-slate-500">
            Este resumen aparece una sola vez al ingresar con esta versión.
          </p>
          <button
            type="button"
            onClick={handleAcknowledge}
            autoFocus
            className="min-h-[44px] px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 active:bg-teal-800 text-white font-bold text-sm inline-flex items-center justify-center gap-2 shadow-sm hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 transition-all cursor-pointer shrink-0"
          >
            <MdCheckCircle className="text-lg" />
            <span>Entendido</span>
          </button>
        </footer>
      </div>
    </dialog>
  );
};

export default DrepWhatsNewModal;
