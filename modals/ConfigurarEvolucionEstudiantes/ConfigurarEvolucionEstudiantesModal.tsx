import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  MdClose,
  MdDonutLarge,
  MdPhotoCamera,
  MdPictureAsPdf,
  MdQrCode2,
  MdVisibility,
} from 'react-icons/md';
import { RiLineChartLine, RiLoader4Line } from 'react-icons/ri';
import {
  DEFAULT_EVOLUCION_CATEGORIAS_RING_BY_ROLE,
  DEFAULT_EVOLUCION_NIVELES_BY_ROLE,
  DEFAULT_EVOLUCION_PHOTOS_BY_ROLE,
  DEFAULT_EVOLUCION_QR_BY_ROLE,
  DEFAULT_EVOLUCION_VISIBILITY_BY_ROLE,
  EvolucionExportPermissions,
  EvolucionExportRole,
  EvolucionNivelId,
  EvolucionNivelesByRole,
  NIVELES_INSTITUCION_EVOLUCION,
} from '@/components/reportes/director/useDirectorTabsConfig';

export interface ConfigurarEvolucionEstudiantesModalProps {
  showModal: boolean;
  handleClose: () => void;
  evolucionVisibilityByRole?: EvolucionExportPermissions;
  evolucionNivelesByRole?: EvolucionNivelesByRole;
  evolucionExportByRole: EvolucionExportPermissions;
  evolucionExportNivelesByRole?: EvolucionNivelesByRole;
  evolucionQrByRole?: EvolucionExportPermissions;
  evolucionPhotosByRole?: EvolucionExportPermissions;
  evolucionCategoriasRingByRole?: EvolucionExportPermissions;
  evolucionCategoriasRingNivelesByRole?: EvolucionNivelesByRole;
  isSaving?: boolean;
  onToggleVisibilityRole?: (role: EvolucionExportRole, enabled: boolean) => Promise<boolean> | void;
  onToggleNivelRole?: (
    role: EvolucionExportRole,
    nivelId: EvolucionNivelId,
    enabled: boolean
  ) => Promise<boolean> | void;
  onToggleExportRole: (role: EvolucionExportRole, enabled: boolean) => Promise<boolean> | void;
  onToggleExportNivelRole?: (
    role: EvolucionExportRole,
    nivelId: EvolucionNivelId,
    enabled: boolean
  ) => Promise<boolean> | void;
  onToggleQrRole?: (role: EvolucionExportRole, enabled: boolean) => Promise<boolean> | void;
  onTogglePhotosRole?: (role: EvolucionExportRole, enabled: boolean) => Promise<boolean> | void;
  onToggleCategoriasRingRole?: (
    role: EvolucionExportRole,
    enabled: boolean
  ) => Promise<boolean> | void;
  onToggleCategoriasRingNivelRole?: (
    role: EvolucionExportRole,
    nivelId: EvolucionNivelId,
    enabled: boolean
  ) => Promise<boolean> | void;
}

interface RoleColumnConfig {
  role: EvolucionExportRole;
  title: string;
  subtitle: string;
}

interface PermissionRowConfig {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  isEnabled: (role: EvolucionExportRole) => boolean;
  onToggle: (role: EvolucionExportRole, nextValue: boolean) => void;
}

const ROLE_COLUMNS: RoleColumnConfig[] = [
  {
    role: 'docente',
    title: 'Docentes',
    subtitle: 'Primaria y Secundaria',
  },
  {
    role: 'director',
    title: 'Directores',
    subtitle: 'Reporte institucional',
  },
  {
    role: 'especialista',
    title: 'Especialistas',
    subtitle: 'UGEL y Regional',
  },
];

/**
 * Modal de matriz de permisos por rol para la pestaña Evolución de Estudiantes.
 * Permite escalar con nuevas funcionalidades (filas) manteniendo la card principal compacta.
 */
export const ConfigurarEvolucionEstudiantesModal: React.FC<
  ConfigurarEvolucionEstudiantesModalProps
> = ({
  showModal,
  handleClose,
  evolucionVisibilityByRole = DEFAULT_EVOLUCION_VISIBILITY_BY_ROLE,
  evolucionNivelesByRole = DEFAULT_EVOLUCION_NIVELES_BY_ROLE,
  evolucionExportByRole,
  evolucionExportNivelesByRole = DEFAULT_EVOLUCION_NIVELES_BY_ROLE,
  evolucionQrByRole = DEFAULT_EVOLUCION_QR_BY_ROLE,
  evolucionPhotosByRole = DEFAULT_EVOLUCION_PHOTOS_BY_ROLE,
  evolucionCategoriasRingByRole = DEFAULT_EVOLUCION_CATEGORIAS_RING_BY_ROLE,
  evolucionCategoriasRingNivelesByRole = DEFAULT_EVOLUCION_NIVELES_BY_ROLE,
  isSaving = false,
  onToggleVisibilityRole,
  onToggleNivelRole,
  onToggleExportRole,
  onToggleExportNivelRole,
  onToggleQrRole,
  onTogglePhotosRole,
  onToggleCategoriasRingRole,
  onToggleCategoriasRingNivelRole,
}) => {
  const [container, setContainer] = useState<Element | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setContainer(document.getElementById('portal-modal') || document.body);
  }, []);

  useEffect(() => {
    if (!showModal) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const timer = setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 80);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        handleClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [showModal, isSaving, handleClose]);

  if (!showModal || !container) return null;

  const permissionRows: PermissionRowConfig[] = [
    {
      id: 'tab_visibility_by_role',
      title: 'Ver pestaña Evolución de Estudiantes',
      description:
        'Muestra u oculta la pestaña Evolución de Estudiantes de forma independiente para cada rol.',
      icon: MdVisibility,
      isEnabled: (role) => evolucionVisibilityByRole?.[role] !== false,
      onToggle: (role, nextValue) => onToggleVisibilityRole?.(role, nextValue),
    },
    {
      id: 'export_and_print',
      title: 'Descargar PDF e Imprimir Ficha',
      description:
        'Controla los botones de descarga PDF e impresión directa en el modal, tarjeta y tabla (según el rol).',
      icon: MdPictureAsPdf,
      isEnabled: (role) => evolucionExportByRole?.[role] !== false,
      onToggle: (role, nextValue) => onToggleExportRole(role, nextValue),
    },
    {
      id: 'qr_in_pdf',
      title: 'Código QR en PDF',
      description:
        'Incluye u oculta el código QR de copia digital en la cabecera del PDF descargado o impreso.',
      icon: MdQrCode2,
      isEnabled: (role) => evolucionQrByRole?.[role] !== false,
      onToggle: (role, nextValue) => onToggleQrRole?.(role, nextValue),
    },
    {
      id: 'photos_in_pdf',
      title: 'Fotos (Docente y Estudiante) en PDF',
      description:
        'Habilita u oculta simultáneamente los recuadros de foto del docente y del estudiante en el PDF.',
      icon: MdPhotoCamera,
      isEnabled: (role) => evolucionPhotosByRole?.[role] !== false,
      onToggle: (role, nextValue) => onTogglePhotosRole?.(role, nextValue),
    },
    {
      id: 'categorias_ring_by_role',
      title: 'Anillo exterior de categorías en radar',
      description:
        'Muestra u oculta el anillo perimetral de categorías de habilidades en los gráficos radar y diana.',
      icon: MdDonutLarge,
      isEnabled: (role) => evolucionCategoriasRingByRole?.[role] !== false,
      onToggle: (role, nextValue) => onToggleCategoriasRingRole?.(role, nextValue),
    },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[10050] flex items-center justify-center bg-slate-900/50 backdrop-blur-md p-4"
      style={{ zIndex: 10050, backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
      onClick={() => {
        if (!isSaving) handleClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="config-evolucion-modal-title"
    >
      <div
        className="w-full max-w-3xl max-h-[90vh] flex flex-col bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-4 p-4 sm:p-6 border-b border-slate-100 bg-slate-50/70 shrink-0">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <RiLineChartLine className="text-2xl" />
            </div>
            <div>
              <h2
                id="config-evolucion-modal-title"
                className="text-lg sm:text-xl font-semibold text-slate-800"
              >
                Permisos de Evolución de Estudiantes
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Habilita o restringe funcionalidades de esta pestaña de forma independiente por rol.
              </p>
            </div>
          </div>

          <button
            ref={closeButtonRef}
            type="button"
            disabled={isSaving}
            onClick={handleClose}
            aria-label="Cerrar modal"
            title="Cerrar modal (Esc)"
            className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-200/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <MdClose className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-4 sm:p-6 overflow-y-auto">
          {/* Matriz Permiso x Rol */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              Permisos independientes por rol
            </h3>
            <div className="rounded-xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className="py-3 px-4 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    Funcionalidad
                  </th>
                  {ROLE_COLUMNS.map((col) => (
                    <th
                      key={col.role}
                      className="py-3 px-4 text-center border-l border-slate-200/80 min-w-[130px]"
                    >
                      <span className="block text-xs font-bold uppercase tracking-wider text-slate-700">
                        {col.title}
                      </span>
                      <span className="block text-xs font-normal text-slate-500 mt-0.5">
                        {col.subtitle}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {permissionRows.map((row) => {
                  const Icon = row.icon;
                  return (
                    <tr key={row.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="py-4 px-4">
                        <div className="flex items-start gap-3">
                          <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0 mt-0.5">
                            <Icon className="w-5 h-5" />
                          </div>
                          <div>
                            <span className="block text-sm font-semibold text-slate-800">
                              {row.title}
                            </span>
                            <span className="block text-xs text-slate-500 mt-0.5 leading-relaxed">
                              {row.description}
                            </span>
                          </div>
                        </div>
                      </td>

                      {ROLE_COLUMNS.map((col) => {
                        const enabled = row.isEnabled(col.role);
                        return (
                          <td
                            key={col.role}
                            className="py-4 px-4 text-center border-l border-slate-200/80 align-middle"
                          >
                            <div className="inline-flex flex-col items-center gap-1.5">
                              <button
                                type="button"
                                role="switch"
                                aria-checked={enabled}
                                aria-label={`${row.title} para ${col.title}`}
                                disabled={isSaving}
                                onClick={() => row.onToggle(col.role, !enabled)}
                                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                                  enabled ? 'bg-indigo-600' : 'bg-slate-300'
                                }`}
                                title={
                                  enabled
                                    ? `Deshabilitar ${row.title} para ${col.title}`
                                    : `Habilitar ${row.title} para ${col.title}`
                                }
                              >
                                <span
                                  aria-hidden="true"
                                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                    enabled ? 'translate-x-5' : 'translate-x-0'
                                  }`}
                                />
                              </button>
                              <span
                                className={`text-xs font-medium ${
                                  enabled ? 'text-emerald-700' : 'text-slate-500'
                                }`}
                              >
                                {enabled ? 'Activo' : 'Oculto'}
                              </span>
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>

          {/* Secciones de niveles de institución por rol (Visibilidad y Descarga PDF / Imprimir) */}
          {[
            {
              id: 'visibility_niveles',
              title: 'Niveles de institución para ver la pestaña (por rol)',
              description:
                'Define en qué niveles de evaluación cada rol visualiza la pestaña Evolución de Estudiantes.',
              disabledBadge: 'Pestaña oculta',
              ariaActionPrefix: 'Habilitar Evolución de Estudiantes',
              roleEnabledMap: evolucionVisibilityByRole,
              nivelesByRole: evolucionNivelesByRole,
              onToggleNivel: onToggleNivelRole,
            },
            {
              id: 'export_niveles',
              title: 'Niveles de institución para Descargar PDF e Imprimir (por rol)',
              description:
                'Define en qué niveles de evaluación cada rol puede descargar en PDF e imprimir la ficha.',
              disabledBadge: 'PDF e impresión ocultos',
              ariaActionPrefix: 'Habilitar descarga PDF e impresión',
              roleEnabledMap: evolucionExportByRole,
              nivelesByRole: evolucionExportNivelesByRole,
              onToggleNivel: onToggleExportNivelRole,
            },
            {
              id: 'categorias_ring_niveles',
              title: 'Niveles de institución para Anillo exterior de categorías (por rol)',
              description:
                'Define en qué niveles de evaluación cada rol visualiza el anillo exterior de categorías en los gráficos radar.',
              disabledBadge: 'Anillo oculto',
              ariaActionPrefix: 'Habilitar anillo exterior de categorías',
              roleEnabledMap: evolucionCategoriasRingByRole,
              nivelesByRole: evolucionCategoriasRingNivelesByRole,
              onToggleNivel: onToggleCategoriasRingNivelRole,
            },
          ].map((section) => (
            <div
              key={section.id}
              className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3"
            >
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  {section.title}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{section.description}</p>
              </div>

              <div className="rounded-xl border border-slate-200/90 bg-white divide-y divide-slate-200/80 overflow-hidden">
                {ROLE_COLUMNS.map((col) => {
                  const isParentEnabled = section.roleEnabledMap?.[col.role] !== false;
                  const roleNiveles = section.nivelesByRole?.[col.role];
                  const enabledCount = NIVELES_INSTITUCION_EVOLUCION.filter(
                    (n) => roleNiveles?.[n.id] !== false
                  ).length;

                  return (
                    <div
                      key={col.role}
                      className={`p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-opacity ${
                        isParentEnabled ? '' : 'bg-slate-50/80 opacity-60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-800">{col.title}</span>
                          {!isParentEnabled ? (
                            <span className="text-xs font-medium text-slate-500">
                              {section.disabledBadge}
                            </span>
                          ) : enabledCount === 0 ? (
                            <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                              Sin niveles activos
                            </span>
                          ) : (
                            <span className="text-xs font-medium text-slate-500">
                              {enabledCount}/{NIVELES_INSTITUCION_EVOLUCION.length} activos
                            </span>
                          )}
                        </div>
                        <span className="block text-xs text-slate-500">{col.subtitle}</span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 shrink-0">
                        {NIVELES_INSTITUCION_EVOLUCION.map((nivel) => {
                          const isNivelEnabled = roleNiveles?.[nivel.id] !== false;
                          const isDisabled = !isParentEnabled || isSaving;

                          return (
                            <button
                              key={nivel.id}
                              type="button"
                              role="switch"
                              aria-checked={isNivelEnabled}
                              aria-label={`${section.ariaActionPrefix} para ${col.title} en ${nivel.label}`}
                              disabled={isDisabled}
                              onClick={() =>
                                section.onToggleNivel?.(col.role, nivel.id, !isNivelEnabled)
                              }
                              className={`flex items-center justify-between gap-2 min-h-[38px] px-2.5 py-1.5 rounded-lg border text-left transition-all cursor-pointer disabled:cursor-not-allowed focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-1 ${
                                isNivelEnabled && isParentEnabled
                                  ? 'bg-indigo-50/40 border-indigo-200 text-slate-800 shadow-2xs'
                                  : 'bg-slate-50 border-slate-200 text-slate-500'
                              }`}
                            >
                              <span className="text-xs font-semibold">{nivel.label}</span>
                              <span
                                aria-hidden="true"
                                className={`relative inline-flex h-4 w-7 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${
                                  isNivelEnabled ? 'bg-indigo-600' : 'bg-slate-300'
                                }`}
                              >
                                <span
                                  className={`pointer-events-none inline-block h-3 w-3 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                    isNivelEnabled ? 'translate-x-3' : 'translate-x-0'
                                  }`}
                                />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        {/* Pie */}
        <div className="flex items-center justify-between gap-4 p-4 sm:px-6 border-t border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            {isSaving ? (
              <>
                <RiLoader4Line className="w-4 h-4 animate-spin text-indigo-600" />
                <span>Guardando cambios...</span>
              </>
            ) : (
              <span>Los cambios se guardan automáticamente en tiempo real.</span>
            )}
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={handleClose}
            className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 active:bg-indigo-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>,
    container
  );
};

export default ConfigurarEvolucionEstudiantesModal;
