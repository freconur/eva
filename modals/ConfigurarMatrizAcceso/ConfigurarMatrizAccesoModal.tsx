import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { MdClose, MdInfoOutline, MdTableChart } from 'react-icons/md';
import { RiLoader4Line } from 'react-icons/ri';
import {
  MatrizAccesoRolesConfig,
  MatrizAccesoRolKey,
  NivelEducativoId,
  NIVELES_EDUCATIVOS_MATRIZ,
} from '@/features/hooks/useMatrizAccesoConfig';

export interface MatrizAccesoRoleOption {
  key: MatrizAccesoRolKey;
  nivelesKey: 'nivelesEspecialistaUgel' | 'nivelesEspecialistaRegional';
  label: string;
  description: string;
}

export const MATRIZ_ACCESO_ROLE_OPTIONS: MatrizAccesoRoleOption[] = [
  {
    key: 'especialistaUgel',
    nivelesKey: 'nivelesEspecialistaUgel',
    label: 'Especialista UGEL (Rol 1)',
    description: 'Ve solo su UGEL y los grados de su jurisdicción según los niveles habilitados',
  },
  {
    key: 'especialistaRegional',
    nivelesKey: 'nivelesEspecialistaRegional',
    label: 'Especialista Regional (Rol 5)',
    description: 'Ve todas las UGELs y los grados de los niveles habilitados (modo solo lectura)',
  },
];

export interface ConfigurarMatrizAccesoModalProps {
  showModal: boolean;
  handleClose: () => void;
  accesoRoles: MatrizAccesoRolesConfig;
  loading?: boolean;
  isSaving?: boolean;
  onToggleAccesoRol: (rolKey: MatrizAccesoRolKey, enabled: boolean) => Promise<boolean> | void;
  onToggleAccesoNivelRol: (
    rolKey: MatrizAccesoRolKey,
    nivelId: NivelEducativoId,
    enabled: boolean
  ) => Promise<boolean> | void;
}

/**
 * Modal para administrar los permisos por rol y nivel educativo de acceso a Matriz de Resultados.
 * Mantiene la card principal compacta y permite escalar con nuevos roles o niveles.
 */
export const ConfigurarMatrizAccesoModal: React.FC<ConfigurarMatrizAccesoModalProps> = ({
  showModal,
  handleClose,
  accesoRoles,
  loading = false,
  isSaving = false,
  onToggleAccesoRol,
  onToggleAccesoNivelRol,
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

  return createPortal(
    <div
      className="fixed inset-0 z-[10050] flex items-center justify-center bg-slate-900/50 backdrop-blur-md p-4"
      style={{ zIndex: 10050, backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
      onClick={() => {
        if (!isSaving) handleClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="config-matriz-modal-title"
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-4 p-4 sm:p-6 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-cyan-100 text-cyan-700 flex items-center justify-center shrink-0">
              <MdTableChart className="text-2xl" />
            </div>
            <div>
              <h2
                id="config-matriz-modal-title"
                className="text-lg sm:text-xl font-semibold text-slate-800"
              >
                Acceso a Matriz de Resultados
              </h2>
              <p className="text-sm text-slate-500 mt-0.5">
                Controla qué roles visualizan Matriz de Resultados en el sidebar y sus reportes.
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
            className="inline-flex items-center justify-center min-h-[40px] min-w-[40px] rounded-xl text-slate-500 hover:text-slate-700 hover:bg-slate-200/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <MdClose className="w-5 h-5" />
          </button>
        </div>

        {/* Contenido */}
        <div className="p-4 sm:p-6 space-y-5">
          <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-cyan-50/80 border border-cyan-200 text-cyan-900 text-xs sm:text-sm">
            <MdInfoOutline className="w-5 h-5 text-cyan-700 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Los roles habilitados acceden en modo <strong>solo lectura</strong>. La pestaña
              Configuración (etapas y baremo) sigue siendo exclusiva del Administrador (Rol 4).
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
              Permisos globales por rol
            </h3>
            <div className="rounded-xl border border-slate-200 overflow-hidden divide-y divide-slate-200/80">
              {MATRIZ_ACCESO_ROLE_OPTIONS.map(({ key, nivelesKey, label, description }) => {
                const isRoleEnabled = Boolean(accesoRoles[key]);
                const nivelesMap = accesoRoles[nivelesKey];
                const enabledNivelesCount = NIVELES_EDUCATIVOS_MATRIZ.filter(
                  (n) => Boolean(nivelesMap?.[n.id])
                ).length;

                return (
                  <div
                    key={key}
                    className="p-4 space-y-3 hover:bg-slate-50/40 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-sm font-semibold text-slate-800">{label}</span>
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${
                              isRoleEnabled
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                            }`}
                          >
                            {isRoleEnabled ? 'Habilitado' : 'Restringido'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 mt-1 leading-relaxed">{description}</p>
                      </div>

                      <button
                        type="button"
                        role="switch"
                        aria-label={`Habilitar Matriz de Resultados para ${label}`}
                        aria-checked={isRoleEnabled}
                        disabled={loading || isSaving}
                        onClick={() => onToggleAccesoRol(key, !isRoleEnabled)}
                        className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                          isRoleEnabled ? 'bg-cyan-600' : 'bg-slate-300'
                        }`}
                        title={
                          isRoleEnabled
                            ? `Deshabilitar Matriz de Resultados para ${label}`
                            : `Habilitar Matriz de Resultados para ${label}`
                        }
                      >
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                            isRoleEnabled ? 'translate-x-5' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>

                    {/* Switches de acceso por nivel educativo (Inicial, Primaria, Secundaria) */}
                    <div
                      className={`rounded-xl border p-3 transition-opacity ${
                        isRoleEnabled
                          ? 'bg-slate-50/80 border-slate-200'
                          : 'bg-slate-100/70 border-slate-200/60 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                          Acceso por nivel / jurisdicción
                        </span>
                        {!isRoleEnabled ? (
                          <span className="text-[11px] font-medium text-slate-400">
                            Activa el rol para configurar niveles
                          </span>
                        ) : enabledNivelesCount === 0 ? (
                          <span className="text-[11px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                            Sin niveles activos (nadie verá la opción)
                          </span>
                        ) : (
                          <span className="text-[11px] font-medium text-slate-500">
                            {enabledNivelesCount} de {NIVELES_EDUCATIVOS_MATRIZ.length} niveles activos
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                        {NIVELES_EDUCATIVOS_MATRIZ.map((nivel) => {
                          const isNivelEnabled = Boolean(nivelesMap?.[nivel.id]);
                          const isDisabled = !isRoleEnabled || loading || isSaving;

                          return (
                            <button
                              key={nivel.id}
                              type="button"
                              role="switch"
                              aria-checked={isNivelEnabled}
                              aria-label={`Habilitar nivel ${nivel.label} para ${label}`}
                              disabled={isDisabled}
                              onClick={() =>
                                onToggleAccesoNivelRol(key, nivel.id, !isNivelEnabled)
                              }
                              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border text-xs font-semibold transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-1 disabled:cursor-not-allowed ${
                                isNivelEnabled && isRoleEnabled
                                  ? 'bg-white border-cyan-300 text-cyan-900 shadow-sm hover:border-cyan-400'
                                  : 'bg-white/60 border-slate-200 text-slate-500 hover:bg-white'
                              }`}
                              title={`${
                                isNivelEnabled ? 'Deshabilitar' : 'Habilitar'
                              } nivel ${nivel.label} para ${label}`}
                            >
                              <span>{nivel.label}</span>
                              <span
                                aria-hidden="true"
                                className={`relative inline-flex h-4 w-7 shrink-0 rounded-full border border-transparent transition-colors duration-200 ${
                                  isNivelEnabled ? 'bg-cyan-600' : 'bg-slate-300'
                                }`}
                              >
                                <span
                                  className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow transition duration-200 ${
                                    isNivelEnabled ? 'translate-x-3' : 'translate-x-0'
                                  }`}
                                />
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Pie */}
        <div className="flex items-center justify-between gap-4 p-4 sm:px-6 border-t border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            {isSaving ? (
              <>
                <RiLoader4Line className="w-4 h-4 animate-spin text-cyan-600" />
                <span>Guardando cambios...</span>
              </>
            ) : (
              <span>Los cambios se aplican automáticamente en tiempo real.</span>
            )}
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={handleClose}
            className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg text-sm font-medium text-white bg-cyan-600 hover:bg-cyan-700 active:bg-cyan-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
          >
            Listo
          </button>
        </div>
      </div>
    </div>,
    container
  );
};

export default ConfigurarMatrizAccesoModal;
