import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MdClose, MdInfoOutline } from 'react-icons/md';
import { RiCompass3Line, RiLoader4Line } from 'react-icons/ri';
import { MatrizCampana } from '@/features/hooks/useMatrizResultados';

export interface ConfigurarCampanasGestionEstrategicaProps {
  showModal: boolean;
  handleClose: () => void;
  campanas: MatrizCampana[];
  campanasVisiblesDirector: string[];
  loading?: boolean;
  isSaving?: boolean;
  onToggleCampana: (campanaId: string, enabled: boolean) => Promise<boolean> | void;
}

export const ConfigurarCampanasGestionEstrategicaModal: React.FC<
  ConfigurarCampanasGestionEstrategicaProps
> = ({
  showModal,
  handleClose,
  campanas,
  campanasVisiblesDirector,
  loading = false,
  isSaving = false,
  onToggleCampana,
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!showModal) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showModal, handleClose]);

  if (!showModal || !mounted) return null;

  const visibleSet = new Set(campanasVisiblesDirector);

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-campanas-ge-title"
      onClick={handleClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-100 w-full max-w-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="px-6 py-5 border-b border-slate-100 flex items-center justify-between gap-4 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
              <RiCompass3Line className="text-xl" />
            </div>
            <div>
              <h2
                id="modal-campanas-ge-title"
                className="text-lg font-bold text-slate-800"
              >
                Campañas en Gestión Estratégica
              </h2>
              <p className="text-xs text-slate-500">
                Selecciona qué campañas puede ver el Director en su Matriz FODA.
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

        {/* Contenido */}
        <div className="p-6 space-y-4 max-h-[65vh] overflow-y-auto">
          <div className="p-3.5 rounded-2xl bg-teal-50/70 border border-teal-200/70 flex items-start gap-2.5 text-xs text-teal-900">
            <MdInfoOutline className="text-base text-teal-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              La Matriz FODA del Director mostrará automáticamente los puntajes y niveles de la <strong>última evaluación de la etapa</strong> de cada campaña habilitada aquí.
            </p>
          </div>

          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-slate-500 text-sm">
              <RiLoader4Line className="animate-spin text-lg text-teal-600" />
              <span>Cargando campañas configuradas...</span>
            </div>
          ) : campanas.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
              No hay campañas registradas en Matriz de Resultados.
            </div>
          ) : (
            <div className="space-y-2.5">
              {campanas.map((camp) => {
                const isEnabled = visibleSet.has(camp.id);
                const gradosCount = Object.keys(camp.grados || {}).length;

                return (
                  <label
                    key={camp.id}
                    className={`p-4 rounded-2xl border flex items-center justify-between gap-4 cursor-pointer transition-all ${
                      isEnabled
                        ? 'bg-teal-50/40 border-teal-300 shadow-xs'
                        : 'bg-white border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-800">
                          {camp.nombre}
                        </span>
                        {camp.isDefault && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            Principal
                          </span>
                        )}
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            isEnabled
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-slate-100 text-slate-500 border-slate-200'
                          }`}
                        >
                          {isEnabled ? 'VISIBLE PARA DIRECTOR' : 'OCULTA'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {gradosCount}{' '}
                        {gradosCount === 1
                          ? 'grado/área configurado'
                          : 'grados/áreas configurados'}
                      </p>
                    </div>

                    <span className="relative inline-flex items-center shrink-0">
                      <input
                        type="checkbox"
                        role="switch"
                        aria-checked={isEnabled}
                        disabled={isSaving}
                        checked={isEnabled}
                        onChange={(e) => onToggleCampana(camp.id, e.target.checked)}
                        className="sr-only peer"
                      />
                      <span
                        aria-hidden="true"
                        className={`w-11 h-6 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-teal-500 peer-focus-visible:ring-offset-2 transition-colors duration-150 ${
                          isEnabled ? 'bg-teal-600' : 'bg-slate-300'
                        }`}
                      />
                      <span
                        aria-hidden="true"
                        className={`absolute left-0.5 top-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                          isEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </span>
                  </label>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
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

export default ConfigurarCampanasGestionEstrategicaModal;
