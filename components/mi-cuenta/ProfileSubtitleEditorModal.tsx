import React, { useEffect, useId, useRef, useState } from 'react';
import { FiEdit3 } from 'react-icons/fi';
import { MdClose, MdRestartAlt, MdSave } from 'react-icons/md';
import { InicioPalette } from '@/components/inicio/inicioPalettes';
import {
  buildEditableProfileSubtitleDrafts,
  getDefaultProfileSubtitle,
  MI_CUENTA_PROFILE_ROLES,
  MiCuentaRoleKey,
  ProfileSubtitlesByRole,
} from './miCuentaProfileSubtitles';
import styles from './MiCuenta.module.css';

interface ProfileSubtitleEditorModalProps {
  isOpen: boolean;
  initialRoleKey: MiCuentaRoleKey;
  savedSubtitles: ProfileSubtitlesByRole;
  palette: InicioPalette;
  isSaving: boolean;
  onClose: () => void;
  onSave: (nextSubtitles: ProfileSubtitlesByRole) => Promise<boolean>;
}

const MAX_SUBTITLE_LENGTH = 120;

export const ProfileSubtitleEditorModal: React.FC<ProfileSubtitleEditorModalProps> = ({
  isOpen,
  initialRoleKey,
  savedSubtitles,
  palette,
  isSaving,
  onClose,
  onSave,
}) => {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const pressedOutsideRef = useRef(false);

  const titleId = useId();
  const inputId = useId();
  const helperId = useId();
  const errorId = useId();

  const [activeRole, setActiveRole] = useState<MiCuentaRoleKey>(initialRoleKey);
  const [drafts, setDrafts] = useState<Record<MiCuentaRoleKey, string>>(() =>
    buildEditableProfileSubtitleDrafts(savedSubtitles)
  );
  const [validationError, setValidationError] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;

    setDrafts(buildEditableProfileSubtitleDrafts(savedSubtitles));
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
      inputRef.current?.focus();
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
  }, [isOpen, initialRoleKey, savedSubtitles]);

  if (!isOpen) return null;

  const activeMeta =
    MI_CUENTA_PROFILE_ROLES.find((r) => r.key === activeRole) ?? MI_CUENTA_PROFILE_ROLES[0];
  const activeDefaultText = getDefaultProfileSubtitle(activeRole);
  const currentDraft = drafts[activeRole] ?? '';
  const isCustomDraft = currentDraft.trim() !== activeDefaultText;

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>, dialogEl: HTMLDialogElement) => {
    const rect = dialogEl.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (isSaving || typeof HTMLDialogElement === 'undefined' || 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;
    pressedOutsideRef.current = isOutsideDialog(e, dialogEl);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDialogElement>) => {
    if (isSaving || typeof HTMLDialogElement === 'undefined' || 'closedBy' in HTMLDialogElement.prototype) {
      return;
    }
    const dialogEl = dialogRef.current;
    if (!dialogEl) return;
    const releasedOutside = isOutsideDialog(e, dialogEl);
    if (pressedOutsideRef.current && releasedOutside) {
      onClose();
    }
    pressedOutsideRef.current = false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    for (const roleSpec of MI_CUENTA_PROFILE_ROLES) {
      if (!drafts[roleSpec.key]?.trim()) {
        setActiveRole(roleSpec.key);
        setValidationError(
          `El texto para ${roleSpec.label} no puede quedar vacío. Escribe un título o usa "Restablecer predeterminado".`
        );
        window.setTimeout(() => inputRef.current?.focus(), 0);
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
    inputRef.current?.focus();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onCancel={(e) => {
        e.preventDefault();
        if (!isSaving) onClose();
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={`${styles.subtitleDialog} w-[min(640px,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl`}
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col max-h-[calc(100vh-2rem)]">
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
              <FiEdit3 aria-hidden="true" className="h-4 w-4" />
            </div>
            <div>
              <h1
                id={titleId}
                className="text-base sm:text-lg font-bold text-slate-900"
              >
                Editar perfil institucional por rol
              </h1>
              <p className="mt-0.5 text-xs text-slate-500">
                Configura el texto superior mostrado en /mi-cuenta para cada rol. Solo visible para DREP.
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Cerrar modal"
            title="Cerrar"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-700 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 disabled:opacity-50"
          >
            <MdClose aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>

        {/* Selector de roles + Editor */}
        <div className="overflow-y-auto px-5 py-4 sm:px-6 space-y-4">
          <div
            role="tablist"
            aria-label="Roles configurables"
            className="grid grid-cols-2 sm:grid-cols-3 gap-2"
          >
            {MI_CUENTA_PROFILE_ROLES.map((roleSpec) => {
              const isSelected = roleSpec.key === activeRole;
              const hasCustomValue =
                (drafts[roleSpec.key] ?? '').trim() !== getDefaultProfileSubtitle(roleSpec.key);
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
                    window.setTimeout(() => inputRef.current?.focus(), 0);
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
                      title="Texto personalizado"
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
                htmlFor={inputId}
                className="text-xs font-bold uppercase tracking-wider text-slate-700"
              >
                Texto para {activeMeta.label}
              </label>
              <span className="text-xs text-slate-500">
                {currentDraft.length}/{MAX_SUBTITLE_LENGTH}
              </span>
            </div>

            <input
              ref={inputRef}
              id={inputId}
              name="profileSubtitle"
              type="text"
              autoFocus
              required
              maxLength={MAX_SUBTITLE_LENGTH}
              disabled={isSaving}
              value={currentDraft}
              aria-invalid={Boolean(validationError)}
              aria-describedby={validationError ? `${helperId} ${errorId}` : helperId}
              onChange={(e) => {
                const nextValue = e.target.value;
                setValidationError('');
                setDrafts((prev) => ({
                  ...prev,
                  [activeRole]: nextValue,
                }));
              }}
              placeholder="Ej. Mi perfil institucional"
              className="w-full min-h-[44px] rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-800 shadow-2xs focus:border-slate-500 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500/30 disabled:bg-slate-50 disabled:text-slate-500"
            />

            <p id={helperId} className="text-xs text-slate-500">
              {activeMeta.helper}
            </p>

            {/* Vista previa en tiempo real */}
            <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5">
              <span className="block text-xs font-medium text-slate-500 mb-1">
                Vista previa en cabecera
              </span>
              <p className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-slate-700 break-words">
                {currentDraft.trim() || activeDefaultText}
              </p>
            </div>

            {validationError && (
              <p id={errorId} role="alert" className="text-xs font-semibold text-rose-600">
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
            className="min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 disabled:opacity-45 disabled:cursor-not-allowed"
          >
            <MdRestartAlt aria-hidden="true" className="h-4 w-4 shrink-0" />
            <span>Restablecer predeterminado</span>
          </button>

          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="min-h-[40px] rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving}
              className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold shadow-xs transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 disabled:cursor-not-allowed ${palette.primaryBtn}`}
              style={
                palette.isCustom
                  ? { backgroundColor: palette.btnBgHex, color: palette.btnTextHex }
                  : undefined
              }
            >
              <MdSave aria-hidden="true" className="h-4 w-4 shrink-0" />
              <span>{isSaving ? 'Guardando...' : 'Guardar cambios'}</span>
            </button>
          </div>
        </div>
      </form>
    </dialog>
  );
};
