import React, { useEffect, useState } from 'react';
import {
  MdArrowBack,
  MdArrowForward,
  MdCheck,
  MdClose,
  MdCompareArrows,
  MdPerson,
} from 'react-icons/md';
import {
  RiCloseCircleLine,
  RiCompass3Line,
  RiLoader4Line,
} from 'react-icons/ri';
import {
  FodaPropuesta,
  formatAuditDateTime,
} from '@/components/gestion-estrategica/ugelGovernanceUtils';

interface InspectorCambioPropuestoDockProps {
  propuesta: FodaPropuesta;
  changeIndex: number;
  currentOfficialValue: string;
  onSelectChangeIndex: (nextIndex: number) => void;
  onApprove: (propuesta: FodaPropuesta) => Promise<boolean>;
  onReject: (propuesta: FodaPropuesta, motivo?: string) => Promise<boolean>;
  onBackToModal: () => void;
  onClose: () => void;
}

export const InspectorCambioPropuestoDock: React.FC<
  InspectorCambioPropuestoDockProps
> = ({
  propuesta,
  changeIndex,
  currentOfficialValue,
  onSelectChangeIndex,
  onApprove,
  onReject,
  onBackToModal,
  onClose,
}) => {
  const [rejectMode, setRejectMode] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [processing, setProcessing] = useState(false);

  const total = propuesta.changes.length;
  const safeIndex = Math.max(0, Math.min(changeIndex, total - 1));
  const activeChange = propuesta.changes[safeIndex];

  useEffect(() => {
    setRejectMode(false);
    setMotivo('');
  }, [propuesta.id, safeIndex]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !processing) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose, processing]);

  if (!activeChange) return null;

  const handleConfirmApprove = async () => {
    if (processing) return;
    setProcessing(true);
    try {
      const ok = await onApprove(propuesta);
      if (ok) onClose();
    } finally {
      setProcessing(false);
    }
  };

  const handleConfirmReject = async () => {
    if (processing) return;
    setProcessing(true);
    try {
      const ok = await onReject(propuesta, motivo.trim() || undefined);
      if (ok) onClose();
    } finally {
      setProcessing(false);
    }
  };

  return (
    <aside
      aria-label="Inspector comparativo de cambio propuesto"
      className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[52000] w-[calc(100%-1.5rem)] max-w-4xl rounded-2xl bg-white border-2 border-teal-500 shadow-2xl overflow-hidden"
    >
      {/* Cabecera */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-teal-700 to-emerald-700 text-white flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs min-w-0">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 font-bold">
            <RiCompass3Line />
            {propuesta.ugelNombre}
          </span>
          <span className="inline-flex items-center gap-1 font-bold">
            <MdPerson className="text-sm" />
            {propuesta.autorNombre} (DNI: {propuesta.autorDni})
          </span>
          <span className="text-teal-100 hidden sm:inline">
            · {formatAuditDateTime(propuesta.createdAtIso)}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {total > 1 && (
            <div className="inline-flex items-center gap-1 bg-white/15 rounded-lg px-1.5 py-0.5 text-[11px] font-bold mr-1">
              <button
                type="button"
                disabled={safeIndex === 0 || processing}
                onClick={() => onSelectChangeIndex(safeIndex - 1)}
                aria-label="Cambio anterior"
                className="p-0.5 rounded hover:bg-white/20 disabled:opacity-40"
              >
                <MdArrowBack />
              </button>
              <span>
                {safeIndex + 1} / {total}
              </span>
              <button
                type="button"
                disabled={safeIndex >= total - 1 || processing}
                onClick={() => onSelectChangeIndex(safeIndex + 1)}
                aria-label="Siguiente cambio"
                className="p-0.5 rounded hover:bg-white/20 disabled:opacity-40"
              >
                <MdArrowForward />
              </button>
            </div>
          )}

          <button
            type="button"
            disabled={processing}
            onClick={onBackToModal}
            className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1 transition-colors"
          >
            <MdCompareArrows className="text-sm" />
            <span>Volver a Revisiones DREP</span>
          </button>

          <button
            type="button"
            disabled={processing}
            onClick={onClose}
            aria-label="Cerrar inspector de cambio"
            className="p-1 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors"
          >
            <MdClose className="text-base" />
          </button>
        </div>
      </div>

      {/* Subtítulo fila y campo */}
      <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-extrabold text-slate-800">{activeChange.rowLabel}</span>
          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-semibold text-teal-800">
            {activeChange.fieldLabel}
          </span>
        </div>
        <span className="text-[11px] text-slate-500">
          Celda resaltada arriba en la matriz
        </span>
      </div>

      {/* Comparación lado a lado */}
      <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-200 max-h-48 overflow-y-auto text-xs">
        <div className="p-3 bg-slate-50/50">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
            Valor actual (Oficial)
          </div>
          <p className="whitespace-pre-wrap text-slate-700 leading-relaxed">
            {currentOfficialValue ? (
              currentOfficialValue
            ) : (
              <span className="italic text-slate-400">Sin contenido</span>
            )}
          </p>
        </div>
        <div className="p-3 bg-emerald-50/50">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
            Propuesto por especialista
          </div>
          <p className="whitespace-pre-wrap text-slate-900 font-medium leading-relaxed">
            {activeChange.afterText ? (
              activeChange.afterText
            ) : (
              <span className="italic text-rose-600">(Vaciar / eliminar contenido)</span>
            )}
          </p>
        </div>
      </div>

      {/* Acciones directas */}
      {propuesta.estado === 'pendiente' && (
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200">
          {rejectMode ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <input
                type="text"
                value={motivo}
                onChange={(e) => setMotivo(e.target.value)}
                placeholder="Motivo del rechazo (opcional)..."
                aria-label="Motivo del rechazo (opcional)"
                className="flex-1 px-3 py-1.5 rounded-xl border border-rose-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
              />
              <div className="flex items-center gap-2 shrink-0 justify-end">
                <button
                  type="button"
                  disabled={processing}
                  onClick={() => {
                    setRejectMode(false);
                    setMotivo('');
                  }}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={handleConfirmReject}
                  className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1 disabled:opacity-50"
                >
                  {processing ? (
                    <RiLoader4Line className="animate-spin text-sm" />
                  ) : (
                    <RiCloseCircleLine className="text-sm" />
                  )}
                  <span>Confirmar descarte</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                disabled={processing}
                onClick={() => setRejectMode(true)}
                className="px-3.5 py-1.5 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                <RiCloseCircleLine className="text-sm" />
                <span>Rechazar y descartar</span>
              </button>
              <button
                type="button"
                disabled={processing}
                onClick={handleConfirmApprove}
                className="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50"
              >
                {processing ? (
                  <RiLoader4Line className="animate-spin text-sm" />
                ) : (
                  <MdCheck className="text-sm" />
                )}
                <span>{processing ? 'Publicando...' : 'Aceptar y publicar'}</span>
              </button>
            </div>
          )}
        </div>
      )}
    </aside>
  );
};
