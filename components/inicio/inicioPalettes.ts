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
}

export const DEFAULT_INICIO_PALETTE_ID = 'azul-institucional';

export const INICIO_PALETTES: InicioPalette[] = [
  {
    id: 'azul-institucional',
    name: 'Azul Institucional',
    description: 'Fondo celeste luminoso con bruma orgánica azul y verdosa',
    swatches: ['#effbfe', '#1d4ed8', '#06b6d4', '#34d399'],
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
    description: 'Menta suave con bruma turquesa, azul y verde agua',
    swatches: ['#eefcf9', '#0d9488', '#0284c7', '#34d399'],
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
    id: 'indigo-ejecutivo',
    name: 'Índigo Ejecutivo',
    description: 'Lavanda claro editorial con acento índigo y violeta',
    swatches: ['#f3f4ff', '#4f46e5', '#7c3aed', '#38bdf8'],
    pageBgHex: '#f3f4ff',
    gridStrokeHex: '#c7ccf0',
    blobColors: ['#6366f1', '#a855f7', '#7dd3fc'],
    ugelStrokeHex: '#3730a3',
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: '#4f46e5',
    cardSurfaceHex: '#23285c',
    cardRingHex: '#4f56a3',
    kickerText: 'text-indigo-700',
    accentText: 'text-indigo-700',
    badgeClass: 'bg-white/90 text-slate-800 border-indigo-200/80',
    ugelPillClass: 'bg-indigo-600 text-white border-indigo-700 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-indigo-200/70',
    quoteBorder: 'border-l-indigo-600',
    accentBgSoft: 'bg-indigo-50',
    accentBorder: 'border-indigo-200/80',
    primaryBtn:
      'bg-indigo-700 hover:bg-indigo-800 text-white focus-visible:ring-indigo-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-indigo-200/80 shadow-xs',
    selectedOptionClass: 'border-indigo-500 bg-indigo-50/70',
    selectedCheckClass: 'text-indigo-600',
  },
  {
    id: 'esmeralda-pedagogico',
    name: 'Esmeralda Pedagógico',
    description: 'Verde aireado y azul océano orientado al aprendizaje',
    swatches: ['#eefcf3', '#059669', '#0ea5e9', '#6ee7b7'],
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
    id: 'cielo-andino',
    name: 'Cielo Andino',
    description: 'Azul cielo despejado con bruma aguamarina y cobalto',
    swatches: ['#eff8ff', '#0284c7', '#2563eb', '#2dd4bf'],
    pageBgHex: '#eff8ff',
    gridStrokeHex: '#bddaf2',
    blobColors: ['#0284c7', '#2563eb', '#2dd4bf'],
    ugelStrokeHex: '#0369a1',
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: '#0284c7',
    cardSurfaceHex: '#123e5e',
    cardRingHex: '#3574a3',
    kickerText: 'text-sky-700',
    accentText: 'text-sky-700',
    badgeClass: 'bg-white/90 text-slate-800 border-sky-200/80',
    ugelPillClass: 'bg-sky-600 text-white border-sky-700 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-sky-200/70',
    quoteBorder: 'border-l-sky-600',
    accentBgSoft: 'bg-sky-50',
    accentBorder: 'border-sky-200/80',
    primaryBtn:
      'bg-sky-700 hover:bg-sky-800 text-white focus-visible:ring-sky-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-sky-200/80 shadow-xs',
    selectedOptionClass: 'border-sky-500 bg-sky-50/70',
    selectedCheckClass: 'text-sky-600',
  },
  {
    id: 'violeta-innovacion',
    name: 'Violeta Innovación',
    description: 'Lila suave contemporáneo con aura púrpura y coral',
    swatches: ['#f8f3ff', '#7c3aed', '#db2777', '#60a5fa'],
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
    description: 'Blanco humo minimalista con retícula neutra y bruma sobria',
    swatches: ['#f4f6f9', '#0f172a', '#475569', '#0284c7'],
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
  {
    id: 'ambar-solar',
    name: 'Ámbar Cálido',
    description: 'Crema cálido solar con acento terracota y oro suave',
    swatches: ['#fff9ef', '#d97706', '#ea580c', '#84cc16'],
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
    id: 'carmesi-institucional',
    name: 'Carmesí Institucional',
    description: 'Rosa porcelana editorial con acento granate y ciruela',
    swatches: ['#fff3f6', '#be123c', '#7c3aed', '#fb923c'],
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
    id: 'oceano-profundo',
    name: 'Océano Profundo',
    description: 'Aguamarina clara con retícula cian y bruma marina',
    swatches: ['#eefafe', '#0e7490', '#1d4ed8', '#14b8a6'],
    pageBgHex: '#eefafe',
    gridStrokeHex: '#b8dce6',
    blobColors: ['#0e7490', '#2563eb', '#6ee7b7'],
    ugelStrokeHex: '#0e7490',
    ugelFillHex: 'rgba(255, 255, 255, 0.72)',
    ugelBarHex: '#0e7490',
    cardSurfaceHex: '#12404f',
    cardRingHex: '#2c768e',
    kickerText: 'text-cyan-800',
    accentText: 'text-cyan-800',
    badgeClass: 'bg-white/90 text-slate-800 border-cyan-200/80',
    ugelPillClass: 'bg-cyan-700 text-white border-cyan-800 shadow-xs',
    institucionPillClass: 'bg-white/85 text-slate-700 border-cyan-200/70',
    quoteBorder: 'border-l-cyan-700',
    accentBgSoft: 'bg-cyan-50',
    accentBorder: 'border-cyan-200/80',
    primaryBtn:
      'bg-cyan-700 hover:bg-cyan-800 text-white focus-visible:ring-cyan-600',
    paletteBtnClass:
      'bg-white/90 hover:bg-white text-slate-800 border-cyan-200/80 shadow-xs',
    selectedOptionClass: 'border-cyan-500 bg-cyan-50/70',
    selectedCheckClass: 'text-cyan-700',
  },
];

export const getInicioPalette = (paletteId?: string): InicioPalette => {
  if (!paletteId) return INICIO_PALETTES[0];
  return INICIO_PALETTES.find((p) => p.id === paletteId) || INICIO_PALETTES[0];
};
