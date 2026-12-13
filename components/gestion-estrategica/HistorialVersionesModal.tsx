import React, { useEffect, useState } from 'react';
import { MdClose, MdRestore } from 'react-icons/md';
import {
  RiCalendarLine,
  RiHistoryLine,
  RiLoader4Line,
  RiShieldCheckLine,
} from 'react-icons/ri';
import {
  FodaVersionSnapshot,
  formatAuditDateTime,
} from '@/components/gestion-estrategica/ugelGovernanceUtils';

interface HistorialVersionesModalProps {
  isOpen: boolean;
  onClose: () => void;
  scopeLabel: string;
  versiones: FodaVersionSnapshot[];
  loading: boolean;
  onRestore: (snapshot: FodaVersionSnapshot) => Promise<boolean>;
}

const TIPO_LABELS: Record<
  FodaVersionSnapshot['tipo'],
  { label: string; className: string }
> = {
  aprobacion: {
    label: 'Aprobación de especialista',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  edicion_directa: {
    label: 'Edición directa DREP',
    className: 'bg-blue-50 text-blue-700 border-blue-200',
  },
  restauracion: {
    label: 'Respaldo antes de restaurar',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  eliminacion: {
    label: 'Respaldo antes de eliminar',
    className: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export const HistorialVersionesModal: React.FC<HistorialVersionesModalProps> = ({
  isOpen,
  onClose,
  scopeLabel,
  versiones,
  loading,
  onRestore,
}) => {
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [previewId, setPreviewId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmingId(null);
      setPreviewId(null);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !restoringId) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, restoringId]);

  if (!isOpen) return null;

  const handleConfirmRestore = async (snap: FodaVersionSnapshot) => {
    if (restoringId) return;
    setRestoringId(snap.id);
    try {
      const ok = await onRestore(snap);
      if (ok) {
        setConfirmingId(null);
        onClose();
      }
    } finally {
      setRestoringId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="historial-versiones-modal-title"
      className="fixed inset-0 z-[55000] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-slate-800 to-slate-900 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <RiHistoryLine className="text-xl" />
            </div>
            <div className="min-w-0">
              <h2
                id="historial-versiones-modal-title"
                className="text-lg sm:text-xl font-extrabold tracking-tight"
              >
                Historial de Versiones — {scopeLabel}
              </h2>
              <p className="text-xs sm:text-sm text-slate-300">
                Puedes volver a cualquier versión anterior; la versión actual se guardará automáticamente como respaldo.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={!!restoringId}
            aria-label="Cerrar modal de historial"
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors disabled:opacity-50"
          >
            <MdClose className="text-xl" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3">
          {loading ? (
            <div className="py-12 text-center text-slate-500 text-sm flex flex-col items-center gap-2">
              <RiLoader4Line className="text-2xl animate-spin text-teal-600" />
              <span>Cargando historial de versiones...</span>
            </div>
          ) : versiones.length === 0 ? (
            <div className="py-12 text-center max-w-md mx-auto">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                <RiHistoryLine className="text-2xl" />
              </div>
              <h3 className="text-base font-bold text-slate-800">
                Aún no hay versiones anteriores registradas
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Cada vez que apruebes una propuesta o modifiques esta matriz, se guardará un punto de restauración aquí.
              </p>
            </div>
          ) : (
            versiones.map((snap) => {
              const tipoMeta = TIPO_LABELS[snap.tipo] || TIPO_LABELS.edicion_directa;
              const rowKeys = Object.keys(snap.rows || {});
              const isConfirming = confirmingId === snap.id;
              const isBusy = restoringId === snap.id;
              const isPreview = previewId === snap.id;

              return (
                <article
                  key={snap.id}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs"
                >
                  <div className="p-4 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-slate-800 text-white text-xs font-extrabold">
                          Versión {snap.version}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${tipoMeta.className}`}
                        >
                          {tipoMeta.label}
                        </span>
                        <span className="text-xs text-slate-600 font-semibold">
                          {rowKeys.length} {rowKeys.length === 1 ? 'fila con datos' : 'filas con datos'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <RiCalendarLine className="text-slate-400" />
                          <strong>Respaldado:</strong> {formatAuditDateTime(snap.createdAtIso)}
                        </span>
                        <span>
                          <strong>Autor anterior:</strong> {snap.autorNombre} (DNI: {snap.autorDni})
                        </span>
                        {snap.aprobadoPorNombre && (
                          <span className="inline-flex items-center gap-1">
                            <RiShieldCheckLine className="text-teal-600" />
                            <strong>Gestionado por:</strong> {snap.aprobadoPorNombre}
                          </span>
                        )}
                      </div>

                      {snap.summary && (
                        <p className="text-xs text-slate-500">{snap.summary}</p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPreviewId(isPreview ? null : snap.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                      >
                        {isPreview ? 'Ocultar contenido' : 'Ver contenido'}
                      </button>
                      {!isConfirming && (
                        <button
                          type="button"
                          disabled={!!restoringId}
                          onClick={() => setConfirmingId(snap.id)}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          <MdRestore className="text-base" />
                          <span>Volver a esta versión</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {isConfirming && (
                    <div className="px-4 py-3 bg-amber-50 border-t border-amber-200 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs font-semibold text-amber-900">
                        ¿Restaurar la <strong>Versión {snap.version}</strong> en {scopeLabel}? La versión actual se conservará en el historial.
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmingId(null)}
                          className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleConfirmRestore(snap)}
                          className="min-h-[36px] px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <RiLoader4Line className="animate-spin text-sm" />
                          ) : (
                            <MdRestore className="text-sm" />
                          )}
                          <span>{isBusy ? 'Restaurando...' : 'Confirmar restauración'}</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {isPreview && (
                    <div className="p-4 border-t border-slate-200 bg-slate-50/40 space-y-2 max-h-64 overflow-y-auto">
                      {rowKeys.length === 0 ? (
                        <p className="text-xs italic text-slate-500">
                          Esta versión no contenía filas con datos (matriz vacía).
                        </p>
                      ) : (
                        rowKeys.map((rk) => {
                          const entry = snap.rows[rk] || {};
                          return (
                            <div
                              key={rk}
                              className="p-3 rounded-xl bg-white border border-slate-200 text-xs space-y-1"
                            >
                              <div className="font-bold text-slate-800">{rk}</div>
                              {entry.objetivo && (
                                <p>
                                  <strong className="text-slate-600">Objetivo:</strong>{' '}
                                  {entry.objetivo}
                                </p>
                              )}
                              {entry.fortalezas && (
                                <p>
                                  <strong className="text-slate-600">Fortalezas:</strong>{' '}
                                  {entry.fortalezas}
                                </p>
                              )}
                              {entry.debilidades && (
                                <p>
                                  <strong className="text-slate-600">Debilidades:</strong>{' '}
                                  {entry.debilidades}
                                </p>
                              )}
                              {entry.oportunidades && (
                                <p>
                                  <strong className="text-slate-600">Oportunidades:</strong>{' '}
                                  {entry.oportunidades}
                                </p>
                              )}
                              {entry.amenazas && (
                                <p>
                                  <strong className="text-slate-600">Amenazas:</strong>{' '}
                                  {entry.amenazas}
                                </p>
                              )}
                            </div>
                          );
                        })
                      )}
                    </div>
                  )}
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
