import React, { useEffect, useState } from 'react';
import { MdClose, MdDeleteOutline, MdPerson } from 'react-icons/md';
import {
  RiCalendarLine,
  RiFileList3Line,
  RiLoader4Line,
} from 'react-icons/ri';
import {
  FodaPropuesta,
  formatAuditDateTime,
} from '@/components/gestion-estrategica/ugelGovernanceUtils';

interface MisPropuestasModalProps {
  isOpen: boolean;
  onClose: () => void;
  ugelNombre: string;
  currentUserDni: string;
  propuestas: FodaPropuesta[];
  loading: boolean;
  onWithdraw: (propuesta: FodaPropuesta) => Promise<boolean>;
}

const ESTADO_META: Record<
  FodaPropuesta['estado'],
  { label: string; className: string }
> = {
  pendiente: {
    label: 'Pendiente de revisión DREP',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  aprobada: {
    label: 'Aprobada y publicada',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  rechazada: {
    label: 'Descartada por DREP',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export const MisPropuestasModal: React.FC<MisPropuestasModalProps> = ({
  isOpen,
  onClose,
  ugelNombre,
  currentUserDni,
  propuestas,
  loading,
  onWithdraw,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [withdrawingId, setWithdrawingId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setConfirmCancelId(null);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !withdrawingId) {
        if (confirmCancelId) {
          setConfirmCancelId(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, withdrawingId, confirmCancelId]);

  if (!isOpen) return null;

  const sorted = Array.from(
    new Map(propuestas.map((p) => [p.id, p])).values()
  ).sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mis-propuestas-modal-title"
      className="fixed inset-0 z-[55000] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-4xl max-h-[88vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 bg-gradient-to-r from-teal-700 to-cyan-700 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <RiFileList3Line className="text-xl" />
            </div>
            <div className="min-w-0">
              <h2
                id="mis-propuestas-modal-title"
                className="text-lg sm:text-xl font-extrabold tracking-tight"
              >
                Envíos a Revisión — {ugelNombre}
              </h2>
              <p className="text-xs sm:text-sm text-teal-50/90">
                Seguimiento de propuestas enviadas para esta UGEL. Solo se publican cuando el DREP/Administrador las aprueba.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={!!withdrawingId}
            aria-label="Cerrar modal de envíos"
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors disabled:opacity-50"
          >
            <MdClose className="text-xl" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3">
          {loading ? (
            <div className="py-12 text-center text-slate-500 text-sm flex flex-col items-center gap-2">
              <RiLoader4Line className="text-2xl animate-spin text-teal-600" />
              <span>Cargando envíos...</span>
            </div>
          ) : sorted.length === 0 ? (
            <div className="py-12 text-center max-w-md mx-auto">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                <RiFileList3Line className="text-2xl" />
              </div>
              <h3 className="text-base font-bold text-slate-800">
                No hay propuestas registradas en esta campaña
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                Cuando guardes tus avances en el borrador del equipo y pulses &quot;Enviar a revisión&quot;, aparecerán aquí.
              </p>
            </div>
          ) : (
            sorted.map((prop) => {
              const badge = ESTADO_META[prop.estado];
              const isExpanded = expandedId === prop.id;
              const isMine = String(prop.autorDni) === String(currentUserDni);
              const isBusy = withdrawingId === prop.id;

              return (
                <article
                  key={prop.id}
                  className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs"
                >
                  <div className="p-4 bg-slate-50/80 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        {isMine && (
                          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            Tu envío
                          </span>
                        )}
                        <span className="text-xs font-semibold text-teal-700">
                          {prop.summary}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                          <MdPerson className="text-slate-500" />
                          {prop.autorNombre}
                        </span>
                        <span>
                          <strong>DNI:</strong> {prop.autorDni}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <RiCalendarLine className="text-slate-400" />
                          {formatAuditDateTime(prop.createdAtIso)}
                        </span>
                      </div>
                      {prop.estado === 'rechazada' && prop.motivoRechazo && (
                        <p className="text-xs text-rose-700 font-medium">
                          <strong>Motivo del DREP:</strong> {prop.motivoRechazo}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : prop.id)}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                      >
                        {isExpanded ? 'Ocultar' : `Ver detalle (${prop.changes.length})`}
                      </button>
                      {prop.estado === 'pendiente' && isMine && (
                        confirmCancelId === prop.id ? (
                          <div
                            role="group"
                            aria-label="Confirmar cancelación de envío"
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl border border-rose-200 bg-rose-50"
                          >
                            <span className="text-xs font-semibold text-rose-800 whitespace-nowrap">
                              ¿Cancelar envío?
                            </span>
                            <button
                              type="button"
                              disabled={!!withdrawingId}
                              onClick={async () => {
                                setWithdrawingId(prop.id);
                                try {
                                  const ok = await onWithdraw(prop);
                                  if (ok) setConfirmCancelId(null);
                                } finally {
                                  setWithdrawingId(null);
                                }
                              }}
                              className="min-h-[30px] px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50"
                            >
                              {isBusy && <RiLoader4Line className="animate-spin text-sm" />}
                              <span>{isBusy ? 'Cancelando...' : 'Sí, cancelar'}</span>
                            </button>
                            <button
                              type="button"
                              disabled={!!withdrawingId}
                              onClick={() => setConfirmCancelId(null)}
                              className="min-h-[30px] px-2.5 py-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:opacity-50"
                            >
                              No
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            disabled={!!withdrawingId}
                            onClick={() => setConfirmCancelId(prop.id)}
                            className="min-h-[36px] px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50"
                            title="Cancelar este envío pendiente para rectificar tus matrices y volver a enviarlo"
                          >
                            <MdDeleteOutline className="text-sm" />
                            <span>Cancelar envío</span>
                          </button>
                        )
                      )}
                      {prop.estado === 'pendiente' && !isMine && (
                        <span className="text-xs text-slate-500 italic">
                          Solo el autor puede cancelarlo
                        </span>
                      )}
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="p-4 border-t border-slate-200 space-y-2">
                      {prop.changes.map((chg, idx) => (
                        <div
                          key={`${prop.id}-c-${idx}`}
                          className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-slate-800">{chg.rowLabel}</span>
                            <span className="px-2 py-0.5 rounded bg-white border border-slate-200 font-semibold text-slate-600">
                              {chg.fieldLabel}
                            </span>
                          </div>
                          <p className="text-slate-800 whitespace-pre-wrap">
                            <strong>Propuesto:</strong>{' '}
                            {chg.afterText || (
                              <span className="italic text-rose-600">
                                (Vaciar contenido)
                              </span>
                            )}
                          </p>
                        </div>
                      ))}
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
