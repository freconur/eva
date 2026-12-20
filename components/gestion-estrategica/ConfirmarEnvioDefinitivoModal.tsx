import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MdClose, MdCheckCircleOutline } from 'react-icons/md';
import { RiLoader4Line, RiSendPlaneLine, RiShieldCheckLine } from 'react-icons/ri';

export interface ConfirmarEnvioDefinitivoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  campanaNombre: string;
  year: number;
  institucion?: string;
  nextVersion: number;
  changesCount: number;
  isSubmitting: boolean;
  autorCargoLabel: string;
  isIndividual?: boolean;
}

export const ConfirmarEnvioDefinitivoModal: React.FC<
  ConfirmarEnvioDefinitivoModalProps
> = ({
  isOpen,
  onClose,
  onConfirm,
  campanaNombre,
  year,
  institucion,
  nextVersion,
  changesCount,
  isSubmitting,
  autorCargoLabel,
  isIndividual = false,
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-envio-definitivo-title"
      className="fixed inset-0 z-[56000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <RiShieldCheckLine className="text-xl" />
            </div>
            <div className="min-w-0">
              <h2
                id="confirm-envio-definitivo-title"
                className="text-lg font-extrabold tracking-tight"
              >
                Confirmar envío definitivo
              </h2>
              <p className="text-xs text-emerald-50/90">
                {campanaNombre} · {year}
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            aria-label="Cerrar modal de confirmación"
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50"
          >
            <MdClose className="text-xl" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <p className="text-sm text-slate-700 leading-relaxed">
            Se guardará{' '}
            {isIndividual
              ? 'tu avance actual'
              : 'el avance colaborativo del equipo directivo'}{' '}
            como la{' '}
            <strong className="text-slate-900">
              versión definitiva v{nextVersion}
            </strong>{' '}
            de esta campaña{institucion ? ` para ${institucion}` : ''}. No requiere
            aprobación externa.
          </p>

          <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-2 text-xs text-slate-700">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-500">Cambios incluidos</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-bold">
                {changesCount}{' '}
                {changesCount === 1 ? 'cambio' : 'cambios'}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-slate-500">Publica como</span>
              <span className="font-bold text-slate-800">{autorCargoLabel}</span>
            </div>
            <div className="pt-2 border-t border-slate-200 flex items-start gap-2 text-slate-600">
              <MdCheckCircleOutline className="text-base text-emerald-600 shrink-0 mt-0.5" />
              <span>
                {isIndividual
                  ? 'Podrás '
                  : 'El equipo directivo (Director y Sub-director) podrá '}
                <strong>seguir editando</strong> y publicar una nueva versión más
                adelante si {isIndividual ? 'necesitas' : 'necesita'} hacer ajustes.
              </span>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-sm font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => onConfirm()}
            className="min-h-[40px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSubmitting ? (
              <>
                <RiLoader4Line className="text-base animate-spin" />
                <span>Publicando...</span>
              </>
            ) : (
              <>
                <RiSendPlaneLine className="text-base" />
                <span>Confirmar y enviar</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default ConfirmarEnvioDefinitivoModal;
