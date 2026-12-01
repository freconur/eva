import React from 'react';
import { RiLayoutTopLine, RiSparklingLine } from 'react-icons/ri';

export type DirectorBannerMode = 'compacto' | 'ejecutivo';

export interface DirectorBannerModeSwitchProps {
  mode: DirectorBannerMode;
  onChange: (mode: DirectorBannerMode) => void;
  variant?: 'glass' | 'light';
  className?: string;
}

export const DirectorBannerModeSwitch: React.FC<DirectorBannerModeSwitchProps> = ({
  mode,
  onChange,
  variant = 'light',
  className = '',
}) => {
  const isGlass = variant === 'glass';

  return (
    <div
      className={`inline-flex items-center p-0.5 sm:p-1 rounded-xl transition-all select-none ${
        isGlass
          ? 'bg-white/10 backdrop-blur-md border border-white/20 h-9 sm:h-[38px] shadow-2xs'
          : 'bg-slate-100 border border-slate-200/90 h-[42px] shadow-2xs'
      } ${className}`}
      role="group"
      aria-label="Modo de visualización"
    >
      <button
        type="button"
        onClick={() => onChange('compacto')}
        className={`h-full flex items-center gap-1.5 px-2.5 sm:px-3 text-xs font-semibold rounded-lg transition-all duration-150 cursor-pointer ${
          mode === 'compacto'
            ? 'bg-white text-slate-900 shadow-xs'
            : isGlass
            ? 'text-white/80 hover:text-white hover:bg-white/10'
            : 'text-slate-500 hover:text-blue-700 hover:bg-blue-50/50'
        }`}
        title="Modo tradicional compacto"
        aria-pressed={mode === 'compacto'}
      >
        <RiLayoutTopLine
          className={`w-3.5 h-3.5 shrink-0 ${
            mode === 'compacto' ? 'text-blue-600' : isGlass ? 'text-blue-200' : 'text-slate-500'
          }`}
        />
        <span>Simple</span>
      </button>

      <button
        type="button"
        onClick={() => onChange('ejecutivo')}
        className={`h-full flex items-center gap-1.5 px-2.5 sm:px-3 text-xs font-semibold rounded-lg transition-all duration-150 cursor-pointer ${
          mode === 'ejecutivo'
            ? 'bg-white text-slate-900 shadow-xs'
            : isGlass
            ? 'text-white/80 hover:text-white hover:bg-white/10'
            : 'text-slate-500 hover:text-blue-700 hover:bg-blue-50/50'
        }`}
        title="Modo ejecutivo con banner y métricas clave"
        aria-pressed={mode === 'ejecutivo'}
      >
        <RiSparklingLine
          className={`w-3.5 h-3.5 shrink-0 ${
            mode === 'ejecutivo' ? 'text-amber-500' : isGlass ? 'text-amber-200' : 'text-slate-500'
          }`}
        />
        <span>Ejecutivo</span>
      </button>
    </div>
  );
};

export default DirectorBannerModeSwitch;
