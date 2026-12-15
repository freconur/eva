import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { RiPaletteLine, RiCloseLine, RiCheckLine, RiLoader4Line } from 'react-icons/ri';
import {
  CUSTOM_EVALUACIONES_PALETTE_ID,
  DEFAULT_CUSTOM_EVALUACIONES_COLOR,
  DEFAULT_EVALUACIONES_PALETTE_ID,
  EVALUACIONES_COLOR_THEMES,
  EvaluacionesPaletteId,
  PALETTE_SHADES,
  generateCustomPaletteShades,
  getEvaluacionesColorTheme,
  isValidPaletteHexColor,
  normalizePaletteHexColor,
} from '@/components/evaluaciones/evaluacionesColorThemes';

export interface PaletteRoleOption {
  key: string;
  label: string;
}

export interface BannerPaletteControlProps {
  /** Paleta activa actual de la ruta visible */
  paletteId?: EvaluacionesPaletteId | string;
  /** Callback simple para actualizar la paleta de la ruta actual */
  onPaletteChange?: (nextPaletteId: EvaluacionesPaletteId) => Promise<void> | void;
  /** Opciones de rol para editar múltiples vistas desde una sola pantalla */
  roleOptions?: readonly PaletteRoleOption[];
  /** Rol inicial seleccionado cuando se usa selector multi-rol */
  defaultRoleKey?: string;
  /** Mapa actual de paletas por rol */
  rolePalettes?: Partial<Record<string, EvaluacionesPaletteId | string>>;
  /** Callback para guardar paleta de un rol específico */
  onRolePaletteChange?: (
    targetRouteKey: string,
    nextPaletteId: EvaluacionesPaletteId
  ) => Promise<void> | void;
  /** Habilita el selector manual de color personalizado (#HEX + color picker) */
  enableCustomColor?: boolean;
  /** Color hexadecimal personalizado actual (modo sin selector por rol) */
  customColor?: string;
  /** Mapa de colores personalizados por rol */
  roleCustomColors?: Partial<Record<string, string>>;
  /** Callback para guardar color personalizado de la vista actual */
  onCustomColorChange?: (hexColor: string) => Promise<void> | void;
  /** Callback para guardar color personalizado de un rol específico */
  onRoleCustomColorChange?: (
    targetRouteKey: string,
    hexColor: string
  ) => Promise<void> | void;
  /** Vista previa en vivo mientras se ajusta el color manual */
  onLivePreviewColorChange?: (
    preview: { roleKey: string; hexColor: string } | null
  ) => void;
  /** Variante visual del botón disparador */
  triggerVariant?: 'compact' | 'hero-pill' | 'light-pill';
  /** Indicador de guardado en curso */
  isSavingPalette?: boolean;
  /** Ocultar etiqueta de texto en pantallas menores a `md` (default: true) */
  compactTriggerLabel?: boolean;
}

export const BannerPaletteControl: React.FC<BannerPaletteControlProps> = ({
  paletteId = DEFAULT_EVALUACIONES_PALETTE_ID,
  onPaletteChange,
  roleOptions,
  defaultRoleKey,
  rolePalettes,
  onRolePaletteChange,
  enableCustomColor = false,
  customColor = DEFAULT_CUSTOM_EVALUACIONES_COLOR,
  roleCustomColors,
  onCustomColorChange,
  onRoleCustomColorChange,
  onLivePreviewColorChange,
  triggerVariant = 'compact',
  isSavingPalette = false,
  compactTriggerLabel = true,
}) => {
  const activeTheme = getEvaluacionesColorTheme(paletteId, customColor);
  const hasRoleSwitcher = Boolean(
    rolePalettes && onRolePaletteChange && roleOptions && roleOptions.length > 0
  );

  const [isPaletteMenuOpen, setIsPaletteMenuOpen] = useState(false);
  const [selectedPaletteRole, setSelectedPaletteRole] = useState<string>(
    defaultRoleKey || roleOptions?.[0]?.key || 'admin'
  );
  const [draftCustomColor, setDraftCustomColor] = useState<string>(
    customColor || DEFAULT_CUSTOM_EVALUACIONES_COLOR
  );
  const [paletteMenuPos, setPaletteMenuPos] = useState<{
    top: number;
    left: number;
  } | null>(null);
  const [portalContainer, setPortalContainer] = useState<Element | null>(null);

  const paletteTriggerRef = useRef<HTMLButtonElement | null>(null);
  const palettePopoverRef = useRef<HTMLDivElement | null>(null);

  const closeMenu = useCallback(() => {
    setIsPaletteMenuOpen(false);
    onLivePreviewColorChange?.(null);
  }, [onLivePreviewColorChange]);

  const activeCustomColorForRole = hasRoleSwitcher
    ? roleCustomColors?.[selectedPaletteRole] ||
      (selectedPaletteRole === (defaultRoleKey || roleOptions?.[0]?.key)
        ? customColor
        : DEFAULT_CUSTOM_EVALUACIONES_COLOR)
    : customColor || DEFAULT_CUSTOM_EVALUACIONES_COLOR;

  useEffect(() => {
    if (isPaletteMenuOpen) {
      setDraftCustomColor(activeCustomColorForRole);
    }
  }, [isPaletteMenuOpen, selectedPaletteRole, activeCustomColorForRole]);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      setPortalContainer(document.getElementById('portal-modal') || document.body);
    }
  }, []);

  const calculatePalettePosition = useCallback(() => {
    if (!paletteTriggerRef.current || typeof window === 'undefined') return;
    const rect = paletteTriggerRef.current.getBoundingClientRect();
    const menuWidth = palettePopoverRef.current?.offsetWidth || 360;
    const menuHeight = palettePopoverRef.current?.offsetHeight || 420;

    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const openUpward = spaceBelow < menuHeight + 16 && spaceAbove > spaceBelow;

    let left = rect.right - menuWidth;
    if (left < 12) left = 12;
    if (left + menuWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - menuWidth - 12);
    }

    const top = openUpward
      ? Math.max(12, rect.top - menuHeight - 8)
      : Math.min(window.innerHeight - menuHeight - 12, rect.bottom + 8);

    setPaletteMenuPos({ top, left });
  }, []);

  useEffect(() => {
    if (!isPaletteMenuOpen) return;
    calculatePalettePosition();

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        paletteTriggerRef.current &&
        !paletteTriggerRef.current.contains(target) &&
        palettePopoverRef.current &&
        !palettePopoverRef.current.contains(target)
      ) {
        closeMenu();
      }
    };

    const handleScrollOrResize = (e: Event) => {
      if (palettePopoverRef.current && palettePopoverRef.current.contains(e.target as Node)) {
        return;
      }
      calculatePalettePosition();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeMenu();
        paletteTriggerRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPaletteMenuOpen, calculatePalettePosition, closeMenu]);

  if (!onPaletteChange && !onRolePaletteChange) return null;

  const activeRoleOption = roleOptions?.find((r) => r.key === selectedPaletteRole);
  const targetPaletteId = hasRoleSwitcher
    ? rolePalettes?.[selectedPaletteRole] ||
      (selectedPaletteRole === (defaultRoleKey || roleOptions?.[0]?.key)
        ? paletteId
        : DEFAULT_EVALUACIONES_PALETTE_ID)
    : activeTheme.id;
  const targetTheme = getEvaluacionesColorTheme(targetPaletteId, activeCustomColorForRole);
  const pos = paletteMenuPos || { top: 80, left: 24 };
  const isCustomHexValid = isValidPaletteHexColor(draftCustomColor);
  const normalizedDraftHex = isCustomHexValid
    ? normalizePaletteHexColor(draftCustomColor)
    : DEFAULT_CUSTOM_EVALUACIONES_COLOR;
  const customPreviewShades = generateCustomPaletteShades(normalizedDraftHex);

  const popoverJSX = isPaletteMenuOpen ? (
    <div
      ref={palettePopoverRef}
      role="dialog"
      aria-modal="false"
      aria-label="Selector de paleta cromática de 11 tonalidades"
      style={{
        position: 'fixed',
        top: `${pos.top}px`,
        left: `${pos.left}px`,
        zIndex: 99998,
        ...targetTheme.cssVars,
      }}
      className={`${
        roleOptions && roleOptions.length > 4
          ? 'w-[340px] sm:w-[420px]'
          : 'w-[340px] sm:w-[388px]'
      } max-w-[calc(100vw-24px)] bg-white rounded-2xl shadow-2xl border border-slate-200/90 text-slate-800 overflow-hidden`}
    >
      <div
        className="h-1.5 w-full"
        style={{
          background:
            'linear-gradient(to right, var(--eva-400), var(--eva-600), var(--eva-900))',
        }}
      />
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 bg-slate-50/70">
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <RiPaletteLine
              className="w-4 h-4 shrink-0"
              style={{ color: 'var(--eva-600)' }}
            />
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
              Paleta Cromática
            </h3>
            <span
              className="px-1.5 py-0.5 rounded-full text-[10px] font-bold border"
              style={{
                backgroundColor: 'var(--eva-50)',
                color: 'var(--eva-700)',
                borderColor: 'var(--eva-200)',
              }}
            >
              11 tonos
            </span>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
            {hasRoleSwitcher && activeRoleOption
              ? `Configurando vista de ${activeRoleOption.label} · guarda directo en Firestore.`
              : 'Aplica sus 11 tonalidades (50–950) a toda la vista y se guarda en Firestore.'}
          </p>
        </div>
        <button
          type="button"
          onClick={closeMenu}
          aria-label="Cerrar selector de paleta"
          className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 transition-colors cursor-pointer shrink-0"
        >
          <RiCloseLine className="w-4 h-4" />
        </button>
      </div>

      {hasRoleSwitcher && roleOptions && (
        <div
          className="px-2.5 pt-2.5 pb-1.5 border-b border-slate-100 bg-slate-50/40"
          role="tablist"
          aria-label="Seleccionar rol para configurar paleta"
        >
          <div
            className={`grid gap-1 bg-slate-100/90 p-1 rounded-xl border border-slate-200/70 ${
              roleOptions.length > 4
                ? 'grid-cols-3 sm:grid-cols-5'
                : ''
            }`}
            style={
              roleOptions.length <= 4
                ? {
                    gridTemplateColumns: `repeat(${roleOptions.length}, minmax(0, 1fr))`,
                  }
                : undefined
            }
          >
            {roleOptions.map((roleOpt) => {
              const isRoleActive = selectedPaletteRole === roleOpt.key;
              const roleTheme = getEvaluacionesColorTheme(
                rolePalettes?.[roleOpt.key] ||
                  (roleOpt.key === (defaultRoleKey || roleOptions[0]?.key)
                    ? paletteId
                    : DEFAULT_EVALUACIONES_PALETTE_ID),
                roleCustomColors?.[roleOpt.key] || customColor
              );
              return (
                <button
                  key={roleOpt.key}
                  type="button"
                  role="tab"
                  aria-selected={isRoleActive}
                  data-testid={`palette-role-tab-${roleOpt.key}`}
                  onClick={() => {
                    setSelectedPaletteRole(roleOpt.key);
                    onLivePreviewColorChange?.(null);
                  }}
                  className={`flex items-center justify-center gap-1.5 px-1.5 py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer truncate ${
                    isRoleActive
                      ? 'bg-white text-slate-900 shadow-xs border border-slate-200/80'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
                  }`}
                  title={`Configurar paleta de ${roleOpt.label} (${roleTheme.name})`}
                >
                  <span
                    className="w-2 h-2 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: roleTheme.shades['500'] }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{roleOpt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="p-2.5 max-h-[360px] overflow-y-auto space-y-1.5">
        {EVALUACIONES_COLOR_THEMES.map((theme) => {
          const isSelected = theme.id === targetTheme.id;
          return (
            <button
              key={theme.id}
              type="button"
              disabled={isSavingPalette}
              aria-pressed={isSelected}
              data-testid={`palette-option-${theme.id}`}
              onClick={() => {
                onLivePreviewColorChange?.(null);
                if (hasRoleSwitcher && onRolePaletteChange) {
                  onRolePaletteChange(selectedPaletteRole, theme.id);
                } else if (onPaletteChange) {
                  onPaletteChange(theme.id);
                  setIsPaletteMenuOpen(false);
                }
              }}
              className={`w-full min-h-[44px] flex flex-col gap-1.5 px-3 py-2 rounded-xl border text-left transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
                isSelected
                  ? 'shadow-xs'
                  : 'bg-white border-slate-200/80 hover:border-slate-300 hover:bg-slate-50/70'
              }`}
              style={
                isSelected
                  ? {
                      backgroundColor: theme.shades['50'],
                      borderColor: theme.shades['400'],
                    }
                  : undefined
              }
            >
              <div className="flex items-center justify-between gap-2 w-full">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: theme.shades['600'] }}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-bold text-slate-900 truncate">
                    {theme.name}
                  </span>
                  <span className="text-[11px] text-slate-500 truncate hidden sm:inline">
                    · {theme.description}
                  </span>
                </div>
                {isSelected && (
                  <span
                    className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: theme.shades['600'],
                      color: '#ffffff',
                    }}
                  >
                    <RiCheckLine className="w-3 h-3" />
                    Activa
                  </span>
                )}
              </div>

              <div
                className="grid grid-cols-11 gap-0.5 w-full h-3 rounded-md overflow-hidden border border-black/5"
                aria-hidden="true"
              >
                {PALETTE_SHADES.map((shade) => (
                  <span
                    key={shade}
                    title={`${theme.name} ${shade}: ${theme.shades[shade]}`}
                    style={{ backgroundColor: theme.shades[shade] }}
                    className="h-full w-full block"
                  />
                ))}
              </div>
            </button>
          );
        })}

        {enableCustomColor && (onRoleCustomColorChange || onCustomColorChange) && (
          <div className="mt-2.5 pt-2.5 border-t border-slate-200/80 px-1 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-700">
                Color personalizado
              </span>
              {targetTheme.id === CUSTOM_EVALUACIONES_PALETTE_ID && (
                <span
                  className="inline-flex items-center gap-0.5 text-[10px] font-bold px-1.5 py-0.5 rounded-full"
                  style={{
                    backgroundColor: customPreviewShades['600'],
                    color: '#ffffff',
                  }}
                >
                  <RiCheckLine className="w-3 h-3" />
                  Activa
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              <input
                type="color"
                aria-label="Selector de color personalizado"
                value={normalizedDraftHex}
                disabled={isSavingPalette}
                onChange={(e) => {
                  const next = e.target.value;
                  setDraftCustomColor(next);
                  onLivePreviewColorChange?.({
                    roleKey: selectedPaletteRole,
                    hexColor: next,
                  });
                }}
                className="w-10 h-10 p-0.5 rounded-xl border border-slate-200 bg-white cursor-pointer shrink-0 disabled:opacity-50"
              />
              <input
                type="text"
                aria-label="Código hexadecimal personalizado"
                value={draftCustomColor}
                maxLength={7}
                disabled={isSavingPalette}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraftCustomColor(val);
                  if (isValidPaletteHexColor(val)) {
                    onLivePreviewColorChange?.({
                      roleKey: selectedPaletteRole,
                      hexColor: normalizePaletteHexColor(val),
                    });
                  }
                }}
                placeholder="#0D9488"
                className="flex-1 min-w-0 h-10 px-2.5 rounded-xl border border-slate-200 font-mono text-xs text-slate-800 uppercase focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-500 disabled:opacity-50"
              />
              <button
                type="button"
                data-testid="palette-apply-custom-color-btn"
                disabled={isSavingPalette || !isCustomHexValid}
                onClick={async () => {
                  const cleanHex = normalizePaletteHexColor(draftCustomColor);
                  onLivePreviewColorChange?.(null);
                  if (hasRoleSwitcher && onRoleCustomColorChange) {
                    await onRoleCustomColorChange(selectedPaletteRole, cleanHex);
                  } else if (onCustomColorChange) {
                    await onCustomColorChange(cleanHex);
                    setIsPaletteMenuOpen(false);
                  }
                }}
                className="min-h-[40px] px-3 rounded-xl text-xs font-bold text-white shadow-xs transition-all cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
                style={{
                  backgroundColor: isCustomHexValid
                    ? customPreviewShades['600']
                    : '#64748b',
                }}
              >
                Aplicar
              </button>
            </div>

            {isCustomHexValid && (
              <div className="space-y-1">
                <div className="flex items-center justify-between text-[10px] text-slate-500">
                  <span>Escala generada (50–950)</span>
                  <span className="font-mono font-semibold uppercase">
                    {normalizedDraftHex}
                  </span>
                </div>
                <div
                  className="grid grid-cols-11 gap-0.5 w-full h-3 rounded-md overflow-hidden border border-black/5"
                  aria-hidden="true"
                >
                  {PALETTE_SHADES.map((shade) => (
                    <span
                      key={shade}
                      title={`Personalizado ${shade}: ${customPreviewShades[shade]}`}
                      style={{ backgroundColor: customPreviewShades[shade] }}
                      className="h-full w-full block"
                    />
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  ) : null;

  const renderedPopover =
    popoverJSX && portalContainer
      ? createPortal(popoverJSX, portalContainer)
      : popoverJSX;

  const isHeroPill = triggerVariant === 'hero-pill';
  const isLightPill = triggerVariant === 'light-pill';
  const isPillTrigger = isHeroPill || isLightPill;

  return (
    <div className={isPillTrigger ? 'inline-flex items-center' : 'inline-flex items-center pl-1 border-l border-white/15'}>
      <button
        ref={paletteTriggerRef}
        type="button"
        disabled={isSavingPalette}
        onClick={() => {
          if (isPaletteMenuOpen) {
            closeMenu();
          } else {
            setIsPaletteMenuOpen(true);
          }
        }}
        aria-haspopup="dialog"
        aria-expanded={isPaletteMenuOpen}
        aria-label={`Cambiar paleta cromática (actual: ${activeTheme.name})`}
        title={`Paleta cromática oficial: ${activeTheme.name}`}
        className={
          isLightPill
            ? `min-h-[34px] px-3.5 py-1.5 rounded-xl border font-semibold text-xs transition-all inline-flex items-center gap-2 backdrop-blur-md cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 shadow-xs ${
                isPaletteMenuOpen
                  ? 'bg-white text-slate-900 font-bold'
                  : 'bg-white/90 hover:bg-white text-slate-800'
              } ${isSavingPalette ? 'opacity-60 cursor-not-allowed' : ''}`
            : isHeroPill
            ? `min-h-[38px] px-3 py-1.5 rounded-xl border border-white/25 transition-all inline-flex items-center gap-2 text-xs sm:text-sm font-semibold backdrop-blur-sm cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
                isPaletteMenuOpen
                  ? 'bg-white text-slate-900 shadow-xs font-bold'
                  : 'bg-white/15 hover:bg-white/25 text-white'
              } ${isSavingPalette ? 'opacity-60 cursor-not-allowed' : ''}`
            : `inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
                isPaletteMenuOpen
                  ? 'bg-white shadow-xs font-bold'
                  : 'text-white/85 hover:text-white hover:bg-white/10'
              } ${isSavingPalette ? 'opacity-60 cursor-not-allowed' : ''}`
        }
        style={
          isLightPill
            ? {
                borderColor: isPaletteMenuOpen
                  ? activeTheme.shades['400']
                  : activeTheme.shades['200'],
              }
            : isPaletteMenuOpen
            ? { color: 'var(--eva-900, #0c367a)' }
            : undefined
        }
      >
        {isSavingPalette ? (
          <RiLoader4Line
            className={
              isLightPill
                ? 'w-3.5 h-3.5 animate-spin text-amber-500'
                : isHeroPill
                ? 'w-4 h-4 animate-spin text-amber-300'
                : 'w-3.5 h-3.5 animate-spin text-amber-300'
            }
          />
        ) : (
          <RiPaletteLine
            className={
              isLightPill
                ? 'w-3.5 h-3.5 shrink-0'
                : isHeroPill
                ? 'w-4 h-4 shrink-0'
                : 'w-3.5 h-3.5 shrink-0'
            }
            style={
              isLightPill
                ? { color: activeTheme.shades['700'] }
                : !isPaletteMenuOpen
                ? { color: isHeroPill ? '#ffffff' : activeTheme.shades['300'] }
                : { color: activeTheme.shades['600'] }
            }
          />
        )}
        {isPillTrigger ? (
          <>
            <span>Paleta</span>
            <span className="flex items-center gap-0.5 ml-0.5" aria-hidden="true">
              {(isLightPill
                ? [activeTheme.shades['50'], activeTheme.shades['600'], activeTheme.shades['900']]
                : [activeTheme.shades['700'], activeTheme.shades['500'], activeTheme.shades['300']]
              ).map((hex, i) => (
                <span
                  key={i}
                  className={`w-2.5 h-2.5 rounded-full border ${
                    isLightPill ? 'border-slate-300' : 'border-white/60'
                  }`}
                  style={{ backgroundColor: hex }}
                />
              ))}
            </span>
          </>
        ) : (
          <>
            <span
              className="w-2.5 h-2.5 rounded-full border border-white/60 shrink-0"
              style={{ backgroundColor: activeTheme.shades['500'] }}
              aria-hidden="true"
            />
            <span className={compactTriggerLabel ? 'hidden md:inline' : ''}>
              {activeTheme.name}
            </span>
          </>
        )}
      </button>
      {renderedPopover}
    </div>
  );
};

export default BannerPaletteControl;
