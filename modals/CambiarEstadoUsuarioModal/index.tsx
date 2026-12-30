import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MdClose, MdInfoOutline } from 'react-icons/md';
import { RiLoader4Line, RiUserFollowLine, RiUserUnfollowLine } from 'react-icons/ri';
import { User } from '@/features/types/types';

export interface CambiarEstadoUsuarioModalProps {
  isOpen: boolean;
  user: User | null;
  onClose: () => void;
  onConfirm: (dni: string, targetActivo: boolean, motivoBaja?: string) => Promise<void> | void;
}

const MOTIVOS_SUGERIDOS = ['Jubilación', 'Retiro', 'Cese', 'Reasignación', 'Otro'];

const CambiarEstadoUsuarioModal: React.FC<CambiarEstadoUsuarioModalProps> = ({
  isOpen,
  user,
  onClose,
  onConfirm,
}) => {
  const [container, setContainer] = useState<Element | null>(null);
  const [motivoSeleccionado, setMotivoSeleccionado] = useState<string>('');
  const [motivoPersonalizado, setMotivoPersonalizado] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const isCurrentlyActive = user?.activo !== false;
  const targetActivo = !isCurrentlyActive;

  useEffect(() => {
    setContainer(document.getElementById('portal-modal') || document.body);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setMotivoSeleccionado('');
    setMotivoPersonalizado('');
    setIsSaving(false);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !user || !container) return null;

  const fullName = (`${user.nombres || ''} ${user.apellidos || ''}`.trim() || 'USUARIO').toUpperCase();
  const dni = String(user.dni || '').trim();

  const resolveMotivoFinal = (): string => {
    if (targetActivo) return '';
    if (motivoSeleccionado === 'Otro') {
      return motivoPersonalizado.trim() || 'Otro';
    }
    if (motivoPersonalizado.trim()) {
      return motivoSeleccionado
        ? `${motivoSeleccionado}: ${motivoPersonalizado.trim()}`
        : motivoPersonalizado.trim();
    }
    return motivoSeleccionado;
  };

  const handleConfirmClick = async () => {
    if (!dni || isSaving) return;
    try {
      setIsSaving(true);
      await onConfirm(dni, targetActivo, resolveMotivoFinal());
      onClose();
    } catch {
      // El componente padre ya muestra el toast de error correspondiente
    } finally {
      setIsSaving(false);
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[1200] flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="cambiar-estado-usuario-title"
      onClick={() => {
        if (!isSaving) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                targetActivo
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-600'
                  : 'bg-amber-50 border-amber-200 text-amber-600'
              }`}
            >
              {targetActivo ? (
                <RiUserFollowLine className="w-5 h-5" />
              ) : (
                <RiUserUnfollowLine className="w-5 h-5" />
              )}
            </div>
            <div>
              <h2
                id="cambiar-estado-usuario-title"
                className="text-base font-bold text-slate-900 leading-snug"
              >
                {targetActivo ? 'Reactivar cuenta de usuario' : 'Dar de baja cuenta de usuario'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {fullName} · DNI {dni || 'N/A'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            aria-label="Cerrar modal"
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            <MdClose className="w-5 h-5" />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="p-5 space-y-4">
          <div
            className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-xs leading-relaxed ${
              targetActivo
                ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                : 'bg-amber-50/70 border-amber-200 text-amber-900'
            }`}
          >
            <MdInfoOutline className="w-4 h-4 shrink-0 mt-0.5" />
            <p>
              {targetActivo ? (
                <>
                  El usuario podrá volver a iniciar sesión en la plataforma con su cuenta y
                  conservará toda su información previa.
                </>
              ) : (
                <>
                  El usuario <strong>ya no podrá ingresar</strong> a la plataforma, pero{' '}
                  <strong>no se eliminará ningún dato</strong> ni historial de evaluaciones o
                  estudiantes. Podrás reactivar la cuenta en cualquier momento.
                </>
              )}
            </p>
          </div>

          {!targetActivo && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="motivo-baja-input"
                  className="text-xs font-semibold text-slate-700"
                >
                  Motivo de baja <span className="font-normal text-slate-400">(opcional)</span>
                </label>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {MOTIVOS_SUGERIDOS.map((motivo) => {
                  const isSelected = motivoSeleccionado === motivo;
                  return (
                    <button
                      key={motivo}
                      type="button"
                      disabled={isSaving}
                      onClick={() => setMotivoSeleccionado(isSelected ? '' : motivo)}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {motivo}
                    </button>
                  );
                })}
              </div>

              <input
                id="motivo-baja-input"
                type="text"
                value={motivoPersonalizado}
                onChange={(e) => setMotivoPersonalizado(e.target.value)}
                disabled={isSaving}
                maxLength={140}
                placeholder="Detalle adicional opcional (ej. jubilación 2026)..."
                className="w-full px-3 py-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-500/30 focus:border-amber-500"
              />
            </div>
          )}

          {targetActivo && user.motivoBaja && (
            <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
              <span className="font-semibold text-slate-700">Motivo de baja registrado:</span>{' '}
              {user.motivoBaja}
            </div>
          )}
        </div>

        {/* Pie */}
        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-slate-100 bg-slate-50/70">
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            disabled={isSaving || !dni}
            onClick={handleConfirmClick}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50 ${
              targetActivo
                ? 'bg-emerald-600 hover:bg-emerald-700'
                : 'bg-amber-600 hover:bg-amber-700'
            }`}
          >
            {isSaving && <RiLoader4Line className="w-4 h-4 animate-spin" />}
            <span>
              {isSaving
                ? 'Procesando...'
                : targetActivo
                ? 'Sí, reactivar cuenta'
                : 'Sí, dar de baja'}
            </span>
          </button>
        </div>
      </div>
    </div>,
    container
  );
};

export default CambiarEstadoUsuarioModal;
