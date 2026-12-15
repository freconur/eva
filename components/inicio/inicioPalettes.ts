import type { CSSProperties } from 'react';
import {
  CustomEvaluacionesColorTheme,
  PaletteShadesMap,
  buildCustomEvaluacionesColorTheme,
  getEvaluacionesColorTheme,
  isValidEvaluacionesPaletteId,
} from '@/components/evaluaciones/evaluacionesColorThemes';

export interface InicioPalette {
  id: string;
  name: string;
  description: string;
  swatches: [string, string, string, string];
  pageBgHex: string;
  gridStrokeHex: string;
  blobColors: [string, string, string];
  ugelStrokeHex: string;
  ugelFillHex: string;
  ugelBarHex: string;
  cardSurfaceHex: string;
  cardRingHex: string;
  kickerText: string;
  accentText: string;
  badgeClass: string;
  ugelPillClass: string;
  institucionPillClass: string;
  quoteBorder: string;
  accentBgSoft: string;
  accentBorder: string;
  primaryBtn: string;
  paletteBtnClass: string;
  selectedOptionClass: string;
  selectedCheckClass: string;
  isCustom?: boolean;
  customColorHex?: string;
  accentHex?: string;
  accentSoftHex?: string;
  accentBorderHex?: string;
  btnBgHex?: string;
  btnTextHex?: string;
  shades?: PaletteShadesMap;
  cssVars?: CSSProperties & Record<string, string>;
}

export const DEFAULT_INICIO_PALETTE_ID = 'blue';
export const CUSTOM_INICIO_PALETTE_ID = 'custom';
export const DEFAULT_CUSTOM_INICIO_COLOR = '#2563eb';

export const INICIO_PALETTES: InicioPalette[] = [
  {
    id: 'azul-institucional',
    name: 'Azul Institucional',
    description: 'Fondo celeste luminoso con acento cobalto y marino',
    swatches: ['#effbfe', '#1d4ed8', '#06b6d4', '#153a60'],
    pageBgHex: '#effbfe',
    gridStrokeHex: '#bfd9e2',
    blobColors: ['#2563eb', '#06b6d4', '#34d399'],
    ugelStrokeHex: '#1e40af',
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: '#2563eb',
    cardSurfaceHex: '#153a60',
    cardRingHex: '#3b6ea5',
    kickerText: 'text-blue-700',
    accentText: 'text-blue-700',
    badgeClass: 'bg-white/90 text-slate-800 border-slate-200/90',
    ugelPillClass: 'bg-blue-600 text-white border-blue-700 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-slate-200/90',
    quoteBorder: 'border-l-blue-600',
    accentBgSoft: 'bg-blue-50',
    accentBorder: 'border-blue-200/80',
    primaryBtn:
      'bg-blue-700 hover:bg-blue-800 text-white focus-visible:ring-blue-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-slate-200/90 shadow-xs',
    selectedOptionClass: 'border-blue-500 bg-blue-50/70',
    selectedCheckClass: 'text-blue-600',
  },
  {
    id: 'teal-territorial',
    name: 'Teal Territorial',
    description: 'Menta suave con acento turquesa y verde agua',
    swatches: ['#eefcf9', '#0d9488', '#2f7c79', '#114242'],
    pageBgHex: '#eefcf9',
    gridStrokeHex: '#b8e0d8',
    blobColors: ['#0d9488', '#0284c7', '#34d399'],
    ugelStrokeHex: '#0f766e',
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: '#0d9488',
    cardSurfaceHex: '#114242',
    cardRingHex: '#2f7c79',
    kickerText: 'text-teal-700',
    accentText: 'text-teal-700',
    badgeClass: 'bg-white/90 text-slate-800 border-teal-200/80',
    ugelPillClass: 'bg-teal-600 text-white border-teal-700 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-teal-200/70',
    quoteBorder: 'border-l-teal-600',
    accentBgSoft: 'bg-teal-50',
    accentBorder: 'border-teal-200/80',
    primaryBtn:
      'bg-teal-700 hover:bg-teal-800 text-white focus-visible:ring-teal-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-teal-200/80 shadow-xs',
    selectedOptionClass: 'border-teal-500 bg-teal-50/70',
    selectedCheckClass: 'text-teal-600',
  },
  {
    id: 'esmeralda-pedagogico',
    name: 'Esmeralda Pedagógico',
    description: 'Verde aireado y bosque profundo orientado al aprendizaje',
    swatches: ['#eefcf3', '#059669', '#2f8268', '#114536'],
    pageBgHex: '#eefcf3',
    gridStrokeHex: '#b9e2c9',
    blobColors: ['#059669', '#0ea5e9', '#6ee7b7'],
    ugelStrokeHex: '#047857',
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: '#059669',
    cardSurfaceHex: '#114536',
    cardRingHex: '#2f8268',
    kickerText: 'text-emerald-700',
    accentText: 'text-emerald-700',
    badgeClass: 'bg-white/90 text-slate-800 border-emerald-200/80',
    ugelPillClass: 'bg-emerald-600 text-white border-emerald-700 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-emerald-200/70',
    quoteBorder: 'border-l-emerald-600',
    accentBgSoft: 'bg-emerald-50',
    accentBorder: 'border-emerald-200/80',
    primaryBtn:
      'bg-emerald-700 hover:bg-emerald-800 text-white focus-visible:ring-emerald-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-emerald-200/80 shadow-xs',
    selectedOptionClass: 'border-emerald-500 bg-emerald-50/70',
    selectedCheckClass: 'text-emerald-600',
  },
  {
    id: 'oliva-andino',
    name: 'Oliva Andino',
    description: 'Salvia natural y verde oliva sereno de identidad regional',
    swatches: ['#f5f9ec', '#4d7c0f', '#6b8e3e', '#2b4011'],
    pageBgHex: '#f5f9ec',
    gridStrokeHex: '#cfdfae',
    blobColors: ['#4d7c0f', '#65a30d', '#84cc16'],
    ugelStrokeHex: '#3f6212',
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: '#4d7c0f',
    cardSurfaceHex: '#2b4011',
    cardRingHex: '#5a7a2e',
    kickerText: 'text-lime-800',
    accentText: 'text-lime-800',
    badgeClass: 'bg-white/90 text-slate-800 border-lime-200/80',
    ugelPillClass: 'bg-lime-700 text-white border-lime-800 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-lime-200/70',
    quoteBorder: 'border-l-lime-700',
    accentBgSoft: 'bg-lime-50',
    accentBorder: 'border-lime-200/80',
    primaryBtn:
      'bg-lime-700 hover:bg-lime-800 text-white focus-visible:ring-lime-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-lime-200/80 shadow-xs',
    selectedOptionClass: 'border-lime-600 bg-lime-50/70',
    selectedCheckClass: 'text-lime-700',
  },
  {
    id: 'ambar-solar',
    name: 'Ámbar Dorado',
    description: 'Crema solar luminoso con acento ocre y bronce cálido',
    swatches: ['#fff9ef', '#d97706', '#9c6228', '#593310'],
    pageBgHex: '#fff9ef',
    gridStrokeHex: '#edd6b1',
    blobColors: ['#d97706', '#e11d48', '#d4c36a'],
    ugelStrokeHex: '#b45309',
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: '#d97706',
    cardSurfaceHex: '#593310',
    cardRingHex: '#9c6228',
    kickerText: 'text-amber-800',
    accentText: 'text-amber-800',
    badgeClass: 'bg-white/90 text-slate-800 border-amber-200/80',
    ugelPillClass: 'bg-amber-600 text-white border-amber-700 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-amber-200/70',
    quoteBorder: 'border-l-amber-600',
    accentBgSoft: 'bg-amber-50',
    accentBorder: 'border-amber-200/80',
    primaryBtn:
      'bg-amber-700 hover:bg-amber-800 text-white focus-visible:ring-amber-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-amber-200/80 shadow-xs',
    selectedOptionClass: 'border-amber-500 bg-amber-50/70',
    selectedCheckClass: 'text-amber-700',
  },
  {
    id: 'terracota-sur',
    name: 'Terracota Sur',
    description: 'Arena cálida con acento arcilla y ladrillo editorial',
    swatches: ['#fff4ee', '#ea580c', '#c2410c', '#5e230d'],
    pageBgHex: '#fff4ee',
    gridStrokeHex: '#f2ccb9',
    blobColors: ['#ea580c', '#d97706', '#fb923c'],
    ugelStrokeHex: '#c2410c',
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: '#ea580c',
    cardSurfaceHex: '#5e230d',
    cardRingHex: '#9d4c2c',
    kickerText: 'text-orange-700',
    accentText: 'text-orange-700',
    badgeClass: 'bg-white/90 text-slate-800 border-orange-200/80',
    ugelPillClass: 'bg-orange-600 text-white border-orange-700 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-orange-200/70',
    quoteBorder: 'border-l-orange-600',
    accentBgSoft: 'bg-orange-50',
    accentBorder: 'border-orange-200/80',
    primaryBtn:
      'bg-orange-700 hover:bg-orange-800 text-white focus-visible:ring-orange-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-orange-200/80 shadow-xs',
    selectedOptionClass: 'border-orange-500 bg-orange-50/70',
    selectedCheckClass: 'text-orange-600',
  },
  {
    id: 'carmesi-institucional',
    name: 'Carmesí Institucional',
    description: 'Rosa porcelana editorial con acento granate y vino',
    swatches: ['#fff3f6', '#be123c', '#9b3a56', '#5c182c'],
    pageBgHex: '#fff3f6',
    gridStrokeHex: '#f1c7d2',
    blobColors: ['#be123c', '#7e22ce', '#f59e0b'],
    ugelStrokeHex: '#9f1239',
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: '#be123c',
    cardSurfaceHex: '#5c182c',
    cardRingHex: '#9b3a56',
    kickerText: 'text-rose-700',
    accentText: 'text-rose-700',
    badgeClass: 'bg-white/90 text-slate-800 border-rose-200/80',
    ugelPillClass: 'bg-rose-600 text-white border-rose-700 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-rose-200/70',
    quoteBorder: 'border-l-rose-600',
    accentBgSoft: 'bg-rose-50',
    accentBorder: 'border-rose-200/80',
    primaryBtn:
      'bg-rose-700 hover:bg-rose-800 text-white focus-visible:ring-rose-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-rose-200/80 shadow-xs',
    selectedOptionClass: 'border-rose-500 bg-rose-50/70',
    selectedCheckClass: 'text-rose-600',
  },
  {
    id: 'fucsia-creativo',
    name: 'Fucsia Creativo',
    description: 'Orquídea luminosa con matiz magenta y ciruela vibrante',
    swatches: ['#fdf2fa', '#c026d3', '#9d43a8', '#52155c'],
    pageBgHex: '#fdf2fa',
    gridStrokeHex: '#ecc4e8',
    blobColors: ['#c026d3', '#db2777', '#e879f9'],
    ugelStrokeHex: '#a21caf',
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: '#c026d3',
    cardSurfaceHex: '#52155c',
    cardRingHex: '#8d3a99',
    kickerText: 'text-fuchsia-700',
    accentText: 'text-fuchsia-700',
    badgeClass: 'bg-white/90 text-slate-800 border-fuchsia-200/80',
    ugelPillClass: 'bg-fuchsia-600 text-white border-fuchsia-700 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-fuchsia-200/70',
    quoteBorder: 'border-l-fuchsia-600',
    accentBgSoft: 'bg-fuchsia-50',
    accentBorder: 'border-fuchsia-200/80',
    primaryBtn:
      'bg-fuchsia-700 hover:bg-fuchsia-800 text-white focus-visible:ring-fuchsia-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-fuchsia-200/80 shadow-xs',
    selectedOptionClass: 'border-fuchsia-500 bg-fuchsia-50/70',
    selectedCheckClass: 'text-fuchsia-600',
  },
  {
    id: 'violeta-innovacion',
    name: 'Violeta Innovación',
    description: 'Lavanda contemporáneo con púrpura profundo y amatista',
    swatches: ['#f8f3ff', '#7c3aed', '#6c48a3', '#351f59'],
    pageBgHex: '#f8f3ff',
    gridStrokeHex: '#d9c5f5',
    blobColors: ['#9333ea', '#ec4899', '#93c5fd'],
    ugelStrokeHex: '#6d28d9',
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: '#7c3aed',
    cardSurfaceHex: '#351f59',
    cardRingHex: '#6c48a3',
    kickerText: 'text-violet-700',
    accentText: 'text-violet-700',
    badgeClass: 'bg-white/90 text-slate-800 border-violet-200/80',
    ugelPillClass: 'bg-violet-600 text-white border-violet-700 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-violet-200/70',
    quoteBorder: 'border-l-violet-600',
    accentBgSoft: 'bg-violet-50',
    accentBorder: 'border-violet-200/80',
    primaryBtn:
      'bg-violet-700 hover:bg-violet-800 text-white focus-visible:ring-violet-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-violet-200/80 shadow-xs',
    selectedOptionClass: 'border-violet-500 bg-violet-50/70',
    selectedCheckClass: 'text-violet-600',
  },
  {
    id: 'pizarra-ejecutiva',
    name: 'Pizarra Ejecutiva',
    description: 'Blanco humo minimalista con retícula neutra y grafito sobrio',
    swatches: ['#f4f6f9', '#475569', '#334155', '#1e293b'],
    pageBgHex: '#f4f6f9',
    gridStrokeHex: '#cbd5e1',
    blobColors: ['#64748b', '#475569', '#94a3b8'],
    ugelStrokeHex: '#1e293b',
    ugelFillHex: 'rgba(255, 255, 255, 0.75)',
    ugelBarHex: '#334155',
    cardSurfaceHex: '#1e293b',
    cardRingHex: '#475569',
    kickerText: 'text-slate-700',
    accentText: 'text-slate-800',
    badgeClass: 'bg-white/90 text-slate-800 border-slate-300/80',
    ugelPillClass: 'bg-slate-900 text-white border-slate-950 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-slate-300/70',
    quoteBorder: 'border-l-slate-800',
    accentBgSoft: 'bg-slate-100',
    accentBorder: 'border-slate-300/80',
    primaryBtn:
      'bg-slate-800 hover:bg-slate-900 text-white focus-visible:ring-slate-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-slate-300/80 shadow-xs',
    selectedOptionClass: 'border-slate-600 bg-slate-100/80',
    selectedCheckClass: 'text-slate-700',
  },
];

const parseHexRgb = (hex?: string): [number, number, number] => {
  if (!hex || typeof hex !== 'string') return [37, 99, 235];
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [37, 99, 235];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
};

const toHex = (r: number, g: number, b: number): string => {
  const clamp = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
};

const mixRgb = (
  rgbA: [number, number, number],
  rgbB: [number, number, number],
  weightB: number
): [number, number, number] => [
  rgbA[0] * (1 - weightB) + rgbB[0] * weightB,
  rgbA[1] * (1 - weightB) + rgbB[1] * weightB,
  rgbA[2] * (1 - weightB) + rgbB[2] * weightB,
];

const getYiq = ([r, g, b]: [number, number, number]): number =>
  (r * 299 + g * 587 + b * 114) / 1000;

export const isValidInicioHexColor = (rawHex?: string): boolean => {
  if (!rawHex || typeof rawHex !== 'string') return false;
  const clean = rawHex.trim().replace(/^#/, '');
  return /^[0-9a-fA-F]{3}$/.test(clean) || /^[0-9a-fA-F]{6}$/.test(clean);
};

export const normalizeInicioHexColor = (rawHex?: string): string => {
  const [r, g, b] = parseHexRgb(rawHex);
  return toHex(r, g, b);
};

export const buildCustomInicioPalette = (rawHex?: string): InicioPalette =>
  buildInicioPaletteFromTheme(
    buildCustomEvaluacionesColorTheme(rawHex || DEFAULT_CUSTOM_INICIO_COLOR)
  );

const LEGACY_INICIO_PALETTE_MAP: Record<
  string,
  { paletteId: string; customColor?: string }
> = {
  'azul-institucional': { paletteId: 'blue' },
  'teal-territorial': { paletteId: 'teal' },
  'esmeralda-pedagogico': { paletteId: 'emerald' },
  'oliva-andino': { paletteId: 'custom', customColor: '#4d7c0f' },
  'ambar-solar': { paletteId: 'amber' },
  'terracota-sur': { paletteId: 'orange' },
  'carmesi-institucional': { paletteId: 'crimson' },
  'fucsia-creativo': { paletteId: 'fuchsia' },
  'violeta-innovacion': { paletteId: 'violet' },
  'pizarra-ejecutiva': { paletteId: 'custom', customColor: '#475569' },
};

export const normalizeInicioPaletteSelection = (
  paletteId?: string | null,
  customColor?: string | null
): { paletteId: string; customColor?: string } => {
  if (paletteId === CUSTOM_INICIO_PALETTE_ID) {
    return {
      paletteId: CUSTOM_INICIO_PALETTE_ID,
      customColor: customColor || DEFAULT_CUSTOM_INICIO_COLOR,
    };
  }
  if (isValidEvaluacionesPaletteId(paletteId)) {
    return { paletteId };
  }
  if (paletteId && LEGACY_INICIO_PALETTE_MAP[paletteId]) {
    return LEGACY_INICIO_PALETTE_MAP[paletteId];
  }
  return { paletteId: DEFAULT_INICIO_PALETTE_ID };
};

export const buildInicioPaletteFromTheme = (
  theme: CustomEvaluacionesColorTheme
): InicioPalette => {
  const accentHex = theme.shades['700'];
  const accentRgb = parseHexRgb(theme.shades['600']);
  const accentBorderHex = `rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, 0.28)`;

  return {
    id: theme.id,
    name: theme.name,
    description: theme.description,
    swatches: [
      theme.shades['50'],
      theme.shades['600'],
      theme.shades['700'],
      theme.shades['900'],
    ],
    pageBgHex: theme.shades['50'],
    gridStrokeHex: theme.shades['200'],
    blobColors: [theme.shades['500'], theme.shades['600'], theme.shades['300']],
    ugelStrokeHex: theme.shades['700'],
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: theme.shades['600'],
    cardSurfaceHex: theme.shades['900'],
    cardRingHex: theme.shades['700'],
    kickerText: 'text-[var(--eva-700)]',
    accentText: 'text-[var(--eva-700)]',
    badgeClass: 'bg-white/90 text-slate-800 border-slate-200/90',
    ugelPillClass: 'bg-[var(--eva-600)] text-white border-[var(--eva-700)] shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-[var(--eva-200)]',
    quoteBorder: 'border-l-[var(--eva-600)]',
    accentBgSoft: 'bg-[var(--eva-50)]',
    accentBorder: 'border-[var(--eva-200)]',
    primaryBtn:
      'text-white shadow-sm hover:brightness-95 focus-visible:ring-[var(--eva-600)]',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-[var(--eva-200)] shadow-xs',
    selectedOptionClass: 'border-[var(--eva-500)] bg-[var(--eva-50)]',
    selectedCheckClass: 'text-[var(--eva-600)]',
    isCustom: true,
    customColorHex: theme.customColorHex || theme.shades['600'],
    accentHex,
    accentSoftHex: theme.shades['50'],
    accentBorderHex,
    btnBgHex: theme.shades['700'],
    btnTextHex: '#ffffff',
    shades: theme.shades,
    cssVars: theme.cssVars,
  };
};

export const getInicioPalette = (
  paletteId?: string,
  customColor?: string
): InicioPalette => {
  const normalized = normalizeInicioPaletteSelection(paletteId, customColor);
  const theme = getEvaluacionesColorTheme(
    normalized.paletteId,
    normalized.customColor
  );
  return buildInicioPaletteFromTheme(theme);
};
