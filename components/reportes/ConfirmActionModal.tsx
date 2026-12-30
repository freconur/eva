import React, { useEffect, useRef } from 'react';
import { MdClose, MdWarningAmber, MdAnalytics, MdFileDownload } from 'react-icons/md';

export type ConfirmModalVariant = 'primary' | 'warning' | 'danger';

export interface ConfirmActionModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: ConfirmModalVariant;
  isLoading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel: () => void;
}

const VARIANT_STYLES: Record<
  ConfirmModalVariant,
  { iconBg: string; iconColor: string; confirmBtn: string }
> = {
  primary: {
    iconBg: 'bg-blue-50 border-blue-200',
    iconColor: 'text-blue-600',
    confirmBtn:
      'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 focus-visible:ring-blue-500 text-white',
  },
  warning: {
    iconBg: 'bg-amber-50 border-amber-200',
    iconColor: 'text-amber-600',
    confirmBtn:
      'bg-amber-600 hover:bg-amber-700 active:bg-amber-800 focus-visible:ring-amber-500 text-white',
  },
  danger: {
    iconBg: 'bg-rose-50 border-rose-200',
    iconColor: 'text-rose-600',
    confirmBtn:
      'bg-rose-600 hover:bg-rose-700 active:bg-rose-800 focus-visible:ring-rose-500 text-white',
  },
};

const ConfirmActionModal: React.FC<ConfirmActionModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Confirmar',
  cancelLabel = 'Cancelar',
  variant = 'primary',
  isLoading = false,
  onConfirm,
  onCancel,
}) => {
  const cancelBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    cancelBtnRef.current?.focus();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isLoading) {
        onCancel();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isLoading, onCancel]);

  if (!isOpen) return null;

  const palette = VARIANT_STYLES[variant];
  const Icon =
    variant === 'danger'
      ? MdWarningAmber
      : variant === 'warning'
      ? MdAnalytics
      : MdFileDownload;

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-action-modal-title"
      aria-describedby="confirm-action-modal-desc"
      onClick={() => {
        if (!isLoading) onCancel();
      }}
    >
      <div
        className="w-full max-w-md bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-100">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${palette.iconBg}`}
            >
              <Icon className={`w-5 h-5 ${palette.iconColor}`} aria-hidden="true" />
            </div>
            <div>
              <h3
                id="confirm-action-modal-title"
                className="text-base font-bold text-slate-900 leading-snug"
              >
                {title}
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            aria-label="Cerrar diálogo de confirmación"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 transition-colors cursor-pointer"
          >
            <MdClose className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-5">
          <p
            id="confirm-action-modal-desc"
            className="text-sm text-slate-600 leading-relaxed whitespace-pre-line"
          >
            {description}
          </p>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 bg-slate-50 border-t border-slate-100">
          <button
            ref={cancelBtnRef}
            type="button"
            onClick={onCancel}
            disabled={isLoading}
            className="inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 focus-visible:ring-offset-1 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={isLoading}
            className={`inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-lg text-sm font-semibold shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:opacity-50 transition-colors cursor-pointer ${palette.confirmBtn}`}
          >
            {isLoading ? 'Procesando...' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmActionModal;
