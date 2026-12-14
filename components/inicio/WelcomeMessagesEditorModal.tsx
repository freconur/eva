import React, { useEffect, useRef, useState } from 'react';
import { MdClose, MdEdit, MdRestartAlt, MdSave } from 'react-icons/md';
import {
  buildEditableWelcomeDrafts,
  getDefaultWelcomeText,
  INICIO_WELCOME_ROLES,
  InicioRoleKey,
  WelcomeMessagesByRole,
} from './inicioWelcomeMessages';
import { InicioPalette } from './inicioPalettes';
import styles from './InicioBienvenida.module.css';

interface WelcomeMessagesEditorModalProps {
  isOpen: boolean;
  initialRoleKey: InicioRoleKey;
  savedMessages: WelcomeMessagesByRole;
  palette: InicioPalette;
  isSaving: boolean;
  onClose: () => void;
  onSave: (nextMessages: WelcomeMessagesByRole) => Promise<boolean>;
}

const MAX_MESSAGE_LENGTH = 450;

export const WelcomeMessagesEditorModal: React.FC<WelcomeMessagesEditorModalProps> = ({
  isOpen,
  initialRoleKey,
  savedMessages,
  palette,
  isSaving,
  onClose,
  onSave,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [activeRole, setActiveRole] = useState<InicioRoleKey>(initialRoleKey);
  const [drafts, setDrafts] = useState<Record<InicioRoleKey, string>>(() =>
    buildEditableWelcomeDrafts(savedMessages)
  );
  const [validationError, setValidationError] = useState<string>('');

  // Sincronizar borradores y abrir el diálogo nativo en top-layer cuando isOpen pase a true
  useEffect(() => {
    if (!isOpen) return;

    setDrafts(buildEditableWelcomeDrafts(savedMessages));
    setActiveRole(initialRoleKey);
    setValidationError('');

    const dialogEl = dialogRef.current;
    if (!dialogEl) return;

    if (typeof dialogEl.showModal === 'function') {
      if (!dialogEl.open) {
        dialogEl.showModal();
      }
    } else {
      dialogEl.setAttribute('open', '');
    }

    const focusTimer = window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 10);

    return () => {
      window.clearTimeout(focusTimer);
      if (typeof dialogEl.close === 'function') {
        if (dialogEl.open) {
          dialogEl.close();
        }
      } else {
        dialogEl.removeAttribute('open');
      }
    };
  }, [isOpen, initialRoleKey, savedMessages]);

  if (!isOpen) return null;

  const activeMeta =
    INICIO_WELCOME_ROLES.find((r) => r.key === activeRole) ?? INICIO_WELCOME_ROLES[0];
  const activeDefaultText = getDefaultWelcomeText(activeRole);
  const currentDraft = drafts[activeRole] ?? '';
  const isCustomDraft = currentDraft.trim() !== activeDefaultText;

  const handleBackdropPointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (isSaving) return;
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;
    const rect = dialogEl.getBoundingClientRect();
    const clickedOutside =
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom;
    if (clickedOutside) {
      onClose();
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    for (const roleSpec of INICIO_WELCOME_ROLES) {
      if (!drafts[roleSpec.key]?.trim()) {
        setActiveRole(roleSpec.key);
        setValidationError(
          `El mensaje para ${roleSpec.label} no puede quedar vacío. Escribe un texto o usa "Restablecer".`
        );
        window.setTimeout(() => textareaRef.current?.focus(), 0);
        return;
      }
    }

    setValidationError('');
    const success = await onSave(drafts);
    if (success) {
      onClose();
    }
  };

  const handleResetActiveRole = () => {
    if (isSaving) return;
    setValidationError('');
    setDrafts((prev) => ({
      ...prev,
      [activeRole]: activeDefaultText,
    }));
    textareaRef.current?.focus();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="inicio-welcome-dialog-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!isSaving) onClose();
      }}
      onPointerDown={handleBackdropPointerDown}
      className={`${styles.welcomeDialog} w-[min(640px,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl`}
    >
      <form onSubmit={handleSubmit} className="flex flex-col max-h-[calc(100vh-2rem)]">
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 sm:px-6">
          <div className="flex items-start gap-3">
            <div
              className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${palette.accentBorder} ${palette.accentBgSoft} ${palette.accentText}`}
              style={
                palette.isCustom
                  ? {
                      borderColor: palette.accentBorderHex,
                      backgroundColor: palette.accentSoftHex,
                      color: palette.accentHex,
                    }
                  : undefined
              }
            >
              <MdEdit className="h-4 w-4" />
            </div>
            <div>
              <h1
                id="inicio-welcome-dialog-title"
                className="text-base sm:text-lg font-bold text-slate-900"
              >
                Editar texto de bienvenida por rol
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Configura el mensaje institucional que verá cada rol en /inicio. Solo visible para DREP.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Cerrar modal"
            title="Cerrar"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 disabled:opacity-50"
          >
            <MdClose className="h-5 w-5" />
          </button>
        </div>

        {/* Selector de roles + Editor */}
        <div className="overflow-y-auto px-5 py-4 sm:px-6 space-y-4">
          <div
            role="tablist"
            aria-label="Roles configurables"
            className="grid grid-cols-2 sm:grid-cols-3 gap-2"
          >
            {INICIO_WELCOME_ROLES.map((roleSpec) => {
              const isSelected = roleSpec.key === activeRole;
              const hasCustomValue =
                (drafts[roleSpec.key] ?? '').trim() !== getDefaultWelcomeText(roleSpec.key);
              return (
                <button
                  key={roleSpec.key}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  disabled={isSaving}
                  onClick={() => {
                    setActiveRole(roleSpec.key);
                    setValidationError('');
                    window.setTimeout(() => textareaRef.current?.focus(), 0);
                  }}
                  className={`min-h-[40px] px-3 py-2 rounded-xl border text-left text-xs font-bold transition-all flex items-center justify-between gap-1.5 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 focus-visible:ring-slate-700 ${
                    isSelected
                      ? `${palette.accentBorder} ${palette.accentBgSoft} ${palette.accentText} shadow-2xs`
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                  style={
                    isSelected && palette.isCustom
                      ? {
                          borderColor: palette.accentBorderHex,
                          backgroundColor: palette.accentSoftHex,
                          color: palette.accentHex,
                        }
                      : undefined
                  }
                >
                  <span className="truncate">{roleSpec.label}</span>
                  {hasCustomValue && (
                    <span
                      title="Mensaje personalizado"
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{ backgroundColor: palette.ugelStrokeHex }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="inicio-welcome-textarea"
                className="text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                Mensaje para {activeMeta.label}
              </label>
              <span className="text-xs text-slate-400">
                {currentDraft.length}/{MAX_MESSAGE_LENGTH}
              </span>
            </div>

            <textarea
              ref={textareaRef}
              id="inicio-welcome-textarea"
              autoFocus
              rows={4}
              maxLength={MAX_MESSAGE_LENGTH}
              disabled={isSaving}
              value={currentDraft}
              onChange={(e) => {
                const nextValue = e.target.value;
                setValidationError('');
                setDrafts((prev) => ({
                  ...prev,
                  [activeRole]: nextValue,
                }));
              }}
              placeholder="Escribe el mensaje de bienvenida para este rol..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 leading-relaxed shadow-2xs focus:border-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/30 disabled:bg-slate-50 disabled:text-slate-500"
            />

            <p className="text-xs text-slate-500">{activeMeta.helper}</p>

            {validationError && (
              <p role="alert" className="text-xs font-semibold text-rose-600">
                {validationError}
              </p>
            )}
          </div>
        </div>

        {/* Pie de acciones */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:px-6 rounded-b-2xl">
          <button
            type="button"
            disabled={isSaving || !isCustomDraft}
            onClick={handleResetActiveRole}
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <MdRestartAlt className="h-4 w-4 shrink-0" />
            <span>Restablecer predeterminado</span>
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-xs transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed ${palette.primaryBtn}`}
              style={
                palette.isCustom
                  ? { backgroundColor: palette.btnBgHex, color: palette.btnTextHex }
                  : undefined
              }
            >
              <MdSave className="h-4 w-4 shrink-0" />
              <span>{isSaving ? 'Guardando...' : 'Guardar mensajes'}</span>
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
};
