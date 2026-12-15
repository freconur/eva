import React, { useEffect, useState } from 'react';
import { MdClose, MdEdit } from 'react-icons/md';
import { RiFileCopyLine, RiLoader4Line, RiSave2Line } from 'react-icons/ri';
import type { GestionEstrategicaHeroRole } from '@/features/hooks/useGestionEstrategicaTabsConfig';

export interface HeroTitlesByRoleModalProps {
  isOpen: boolean;
  onClose: () => void;
  heroTitles: Record<GestionEstrategicaHeroRole, string>;
  isSaving: boolean;
  onSave: (nextTitles: Record<GestionEstrategicaHeroRole, string>) => Promise<boolean>;
}

const ROLE_FIELDS: Array<{
  key: GestionEstrategicaHeroRole;
  label: string;
  routeHint: string;
  badgeClass: string;
  ringClass: string;
}> = [
  {
    key: 'admin',
    label: 'Administrador / DREP',
    routeHint: '/admin/gestion-estrategica',
    badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
    ringClass: 'focus:ring-teal-500',
  },
  {
    key: 'especialista',
    label: 'Especialista UGEL',
    routeHint: '/especialistas/gestion-estrategica',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    ringClass: 'focus:ring-emerald-500',
  },
  {
    key: 'director',
    label: 'Director',
    routeHint: '/directores/gestion-estrategica',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
    ringClass: 'focus:ring-sky-500',
  },
  {
    key: 'docente',
    label: 'Docente',
    routeHint: '/docentes/gestion-estrategica',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    ringClass: 'focus:ring-indigo-500',
  },
];

const MAX_TITLE_LENGTH = 200;

export const HeroTitlesByRoleModal: React.FC<HeroTitlesByRoleModalProps> = ({
  isOpen,
  onClose,
  heroTitles,
  isSaving,
  onSave,
}) => {
  const [draft, setDraft] = useState<Record<GestionEstrategicaHeroRole, string>>(heroTitles);
  const [touched, setTouched] = useState<Partial<Record<GestionEstrategicaHeroRole, boolean>>>({});

  useEffect(() => {
    if (!isOpen) return;
    setDraft({
      admin: heroTitles.admin || '',
      especialista: heroTitles.especialista || '',
      director: heroTitles.director || '',
      docente: heroTitles.docente || '',
    });
    setTouched({});
  }, [isOpen, heroTitles]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  const hasEmptyField = ROLE_FIELDS.some((r) => !draft[r.key].trim());
  const canApplyAdminToAll =
    Boolean(draft.admin.trim()) &&
    ROLE_FIELDS.some((r) => r.key !== 'admin' && draft[r.key] !== draft.admin);

  const handleApplyAdminToAll = () => {
    setDraft({
      admin: draft.admin,
      especialista: draft.admin,
      director: draft.admin,
      docente: draft.admin,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    if (hasEmptyField) {
      setTouched({
        admin: true,
        especialista: true,
        director: true,
        docente: true,
      });
      return;
    }

    const ok = await onSave({
      admin: draft.admin.trim(),
      especialista: draft.especialista.trim(),
      director: draft.director.trim(),
      docente: draft.docente.trim(),
    });
    if (ok) {
      onClose();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hero-titles-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !isSaving) {
          onClose();
        }
      }}
      className="fixed inset-0 z-[55000] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden">
        <div className="px-5 py-4 sm:px-6 border-b border-slate-100 bg-slate-50/70 flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center shrink-0">
              <MdEdit className="text-xl" />
            </div>
            <div className="min-w-0">
              <h3
                id="hero-titles-modal-title"
                className="text-base sm:text-lg font-extrabold text-slate-900"
              >
                Editar título del hero por rol
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5 leading-relaxed">
                Define el título principal que verá cada perfil en su vista de Gestión Estratégica y en sus exportaciones.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Cerrar modal de títulos por rol"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-teal-500"
          >
            <MdClose className="text-lg" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-medium text-slate-500">
              Máximo {MAX_TITLE_LENGTH} caracteres por rol
            </span>
            {canApplyAdminToAll && (
              <button
                type="button"
                disabled={isSaving}
                onClick={handleApplyAdminToAll}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-semibold transition-colors disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-teal-500"
              >
                <RiFileCopyLine className="text-sm" />
                <span>Aplicar título DREP a todos</span>
              </button>
            )}
          </div>

          <div className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1">
            {ROLE_FIELDS.map((roleCfg, idx) => {
              const value = draft[roleCfg.key];
              const isEmpty = !value.trim();
              const showError = Boolean(touched[roleCfg.key]) && isEmpty;
              const inputId = `hero-title-role-${roleCfg.key}`;

              return (
                <div
                  key={roleCfg.key}
                  className="p-3.5 rounded-2xl border border-slate-200/90 bg-slate-50/40 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <label
                      htmlFor={inputId}
                      className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-800"
                    >
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold border ${roleCfg.badgeClass}`}
                      >
                        {roleCfg.label}
                      </span>
                      <span className="text-xs font-normal text-slate-400 hidden sm:inline">
                        {roleCfg.routeHint}
                      </span>
                    </label>
                    <span className="text-xs text-slate-400 tabular-nums">
                      {value.length}/{MAX_TITLE_LENGTH}
                    </span>
                  </div>

                  <input
                    id={inputId}
                    type="text"
                    autoFocus={idx === 0}
                    maxLength={MAX_TITLE_LENGTH}
                    disabled={isSaving}
                    value={value}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        [roleCfg.key]: e.target.value,
                      }))
                    }
                    onBlur={() =>
                      setTouched((prev) => ({
                        ...prev,
                        [roleCfg.key]: true,
                      }))
                    }
                    placeholder={`Título para ${roleCfg.label}...`}
                    aria-invalid={showError}
                    className={`w-full min-h-[42px] px-3 py-2 rounded-xl border bg-white text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 transition-colors disabled:opacity-60 ${
                      showError
                        ? 'border-rose-400 focus:ring-rose-500'
                        : `border-slate-200 ${roleCfg.ringClass}`
                    }`}
                  />
                  {showError && (
                    <p className="text-xs font-medium text-rose-600">
                      El título para {roleCfg.label} no puede estar vacío.
                    </p>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              disabled={isSaving}
              onClick={onClose}
              className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-slate-400"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isSaving || hasEmptyField}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2"
            >
              {isSaving ? (
                <RiLoader4Line className="animate-spin text-base" />
              ) : (
                <RiSave2Line className="text-base" />
              )}
              <span>{isSaving ? 'Guardando...' : 'Guardar títulos'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
