import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MdClose, MdInfoOutline } from 'react-icons/md';
import { RiCompass3Line, RiLoader4Line } from 'react-icons/ri';
import {
  GestionEstrategicaAccesoConfig,
  GestionEstrategicaRolKey,
} from '@/features/hooks/useGestionEstrategicaConfig';
import {
  NIVELES_EDUCATIVOS_MATRIZ,
  NivelEducativoId,
} from '@/features/hooks/useMatrizAccesoConfig';

export const GESTION_ESTRATEGICA_ROLE_OPTIONS: Array<{
  key: GestionEstrategicaRolKey;
  label: string;
  description: string;
}> = [
  {
    key: 'especialista',
    label: 'Especialista (Rol 1 / 5)',
    description: 'Acceso al módulo de Gestión Estratégica territorial según los niveles habilitados.',
  },
  {
    key: 'director',
    label: 'Director (Rol 2)',
    description: 'Acceso a la Matriz FODA, hitos y proyecciones de su institución educativa.',
  },
  {
    key: 'docente',
    label: 'Docente (Rol 3)',
    description: 'Acceso al tablero de Gestión Estratégica de aula según sus niveles.',
  },
];

interface Props {
  showModal: boolean;
  handleClose: () => void;
  accesoConfig: GestionEstrategicaAccesoConfig;
  loading?: boolean;
  isSaving?: boolean;
  onToggleGlobal: (enabled: boolean) => Promise<boolean> | void;
  onToggleRol: (rolKey: GestionEstrategicaRolKey, enabled: boolean) => Promise<boolean> | void;
  onToggleNivel: (
    rolKey: GestionEstrategicaRolKey,
    nivelId: NivelEducativoId,
    enabled: boolean
  ) => Promise<boolean> | void;
}

export const ConfigurarAccesoGestionEstrategicaModal: React.FC<Props> = ({
  showModal,
  handleClose,
  accesoConfig,
  loading = false,
  isSaving = false,
  onToggleGlobal,
  onToggleRol,
  onToggleNivel,
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!showModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showModal, handleClose]);

  if (!showModal || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-acceso-ge-title"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
              <RiCompass3Line className="text-xl" />
            </div>
            <div>
              <h2 id="modal-acceso-ge-title" className="text-lg font-bold text-slate-800">
                Acceso a Gestión Estratégica
              </h2>
              <p className="text-xs text-slate-500">
                Habilita o deshabilita el módulo por rol y por nivel educativo. El Administrador siempre tiene acceso.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label="Cerrar modal"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <MdClose className="text-xl" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[70vh] overflow-y-auto">
          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <RiLoader4Line className="animate-spin text-lg text-teal-600" />
              <span>Cargando configuración...</span>
            </div>
          ) : (
            <>
              {/* Switch Global */}
              <label
                className={`p-4 rounded-2xl border flex items-center justify-between gap-4 cursor-pointer transition-all ${
                  accesoConfig.enabled
                    ? 'bg-teal-50/50 border-teal-300 shadow-xs'
                    : 'bg-rose-50/40 border-rose-200'
                }`}
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-extrabold text-slate-800">
                      Estado General de Gestión Estratégica
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        accesoConfig.enabled
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-100 text-rose-700 border-rose-200'
                      }`}
                    >
                      {accesoConfig.enabled ? 'HABILITADO' : 'INHABILITADO'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Si se apaga este switch, ningún rol (excepto Administrador) verá Gestión Estratégica en su menú.
                  </p>
                </div>

                <span className="relative inline-flex items-center shrink-0">
                  <input
                    type="checkbox"
                    role="switch"
                    aria-checked={accesoConfig.enabled}
                    disabled={isSaving}
                    checked={accesoConfig.enabled}
                    onChange={(e) => onToggleGlobal(e.target.checked)}
                    className="sr-only peer"
                  />
                  <span
                    aria-hidden="true"
                    className={`w-11 h-6 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-teal-500 peer-focus-visible:ring-offset-2 transition-colors duration-150 ${
                      accesoConfig.enabled ? 'bg-teal-600' : 'bg-slate-300'
                    }`}
                  />
                  <span
                    aria-hidden="true"
                    className={`absolute left-0.5 top-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                      accesoConfig.enabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </span>
              </label>

              {/* Configuración por Rol y Niveles */}
              <div className={`space-y-3 ${!accesoConfig.enabled ? 'opacity-50 pointer-events-none' : ''}`}>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start gap-2 text-xs text-slate-600">
                  <MdInfoOutline className="text-base text-slate-400 shrink-0 mt-0.5" />
                  <span>
                    Activa los roles autorizados y marca qué <strong>niveles educativos</strong> (Inicial, Primaria, Secundaria) pueden acceder en cada rol.
                  </span>
                </div>

                {GESTION_ESTRATEGICA_ROLE_OPTIONS.map((opt) => {
                  const roleEnabled = accesoConfig.roles[opt.key];
                  const nivelesMap = accesoConfig.nivelesPorRol[opt.key];

                  return (
                    <div
                      key={opt.key}
                      className={`p-4 rounded-2xl border transition-all ${
                        roleEnabled
                          ? 'bg-white border-teal-200 shadow-xs'
                          : 'bg-slate-50/70 border-slate-200'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-4">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-800">
                              {opt.label}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                roleEnabled
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-500 border-slate-200'
                              }`}
                            >
                              {roleEnabled ? 'ACTIVO' : 'INACTIVO'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{opt.description}</p>
                        </div>

                        <label className="relative inline-flex items-center shrink-0 cursor-pointer">
                          <input
                            type="checkbox"
                            role="switch"
                            aria-checked={roleEnabled}
                            disabled={isSaving}
                            checked={roleEnabled}
                            onChange={(e) => onToggleRol(opt.key, e.target.checked)}
                            className="sr-only peer"
                          />
                          <span
                            aria-hidden="true"
                            className={`w-10 h-5 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-teal-500 peer-focus-visible:ring-offset-2 transition-colors duration-150 ${
                              roleEnabled ? 'bg-teal-600' : 'bg-slate-300'
                            }`}
                          />
                          <span
                            aria-hidden="true"
                            className={`absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                              roleEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </label>
                      </div>

                      {roleEnabled && (
                        <div className="mt-3 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
                            Niveles:
                          </span>
                          {NIVELES_EDUCATIVOS_MATRIZ.map((niv) => {
                            const checked = Boolean(nivelesMap[niv.id]);
                            return (
                              <label
                                key={niv.id}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border cursor-pointer transition-colors ${
                                  checked
                                    ? 'bg-teal-50 text-teal-700 border-teal-300'
                                    : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  disabled={isSaving}
                                  checked={checked}
                                  onChange={(e) =>
                                    onToggleNivel(opt.key, niv.id, e.target.checked)
                                  }
                                  className="w-3.5 h-3.5 text-teal-600 rounded focus:ring-teal-500"
                                />
                                <span>{niv.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          <span className="text-xs text-slate-500">
            {isSaving ? 'Guardando cambios...' : 'Los cambios se aplican inmediatamente.'}
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-sm font-semibold transition-colors"
          >
            Listo
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ConfigurarAccesoGestionEstrategicaModal;
