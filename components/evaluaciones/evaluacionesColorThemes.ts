import type { CSSProperties } from 'react'

export const PALETTE_SHADES = [
  '50',
  '100',
  '200',
  '300',
  '400',
  '500',
  '600',
  '700',
  '800',
  '900',
  '950',
] as const

export type PaletteShadeKey = (typeof PALETTE_SHADES)[number]

export type EvaluacionesPaletteId =
  | 'blue'
  | 'indigo'
  | 'violet'
  | 'fuchsia'
  | 'rose'
  | 'crimson'
  | 'orange'
  | 'amber'
  | 'emerald'
  | 'teal'
  | 'cyan'

export type PaletteShadesMap = Record<PaletteShadeKey, string>

export interface EvaluacionesColorTheme {
  id: EvaluacionesPaletteId
  name: string
  description: string
  shades: PaletteShadesMap
  cssVars: CSSProperties & Record<string, string>
}

function hexToRgbTriplet(hex: string): string {
  const clean = hex.replace('#', '').trim()
  if (clean.length !== 6) return '37, 99, 235'
  const r = parseInt(clean.slice(0, 2), 16)
  const g = parseInt(clean.slice(2, 4), 16)
  const b = parseInt(clean.slice(4, 6), 16)
  if ([r, g, b].some((n) => Number.isNaN(n))) return '37, 99, 235'
  return `${r}, ${g}, ${b}`
}

function buildCssVars(shades: PaletteShadesMap): CSSProperties & Record<string, string> {
  const vars: Record<string, string> = {}
  PALETTE_SHADES.forEach((shade) => {
    const hex = shades[shade]
    vars[`--eva-${shade}`] = hex
    vars[`--eva-${shade}-rgb`] = hexToRgbTriplet(hex)
  })
  return vars as CSSProperties & Record<string, string>
}

function createTheme(
  id: EvaluacionesPaletteId,
  name: string,
  description: string,
  shades: PaletteShadesMap
): EvaluacionesColorTheme {
  return {
    id,
    name,
    description,
    shades,
    cssVars: buildCssVars(shades),
  }
}

export const EVALUACIONES_COLOR_THEMES: readonly EvaluacionesColorTheme[] = [
  createTheme('blue', 'Azul', 'Institucional clásico y equilibrado', {
    '50': '#eff6ff',
    '100': '#dbeafe',
    '200': '#bfdbfe',
    '300': '#93c5fd',
    '400': '#60a5fa',
    '500': '#3b82f6',
    '600': '#2563eb',
    '700': '#1d4ed8',
    '800': '#163297',
    '900': '#0c367a',
    '950': '#071e4a',
  }),
  createTheme('indigo', 'Índigo', 'Profundo, técnico y editorial', {
    '50': '#eef2ff',
    '100': '#e0e7ff',
    '200': '#c7d2fe',
    '300': '#a5b4fc',
    '400': '#818cf8',
    '500': '#6366f1',
    '600': '#4f46e5',
    '700': '#4338ca',
    '800': '#3730a3',
    '900': '#312e81',
    '950': '#1e1b4b',
  }),
  createTheme('violet', 'Violeta', 'Creativo y de alto contraste', {
    '50': '#f5f3ff',
    '100': '#ede9fe',
    '200': '#ddd6fe',
    '300': '#c4b5fd',
    '400': '#a78bfa',
    '500': '#8b5cf6',
    '600': '#7c3aed',
    '700': '#6d28d9',
    '800': '#5b21b6',
    '900': '#4c1d95',
    '950': '#2e1065',
  }),
  createTheme('fuchsia', 'Fucsia', 'Vibrante y moderno', {
    '50': '#fdf4ff',
    '100': '#fae8ff',
    '200': '#f5d0fe',
    '300': '#f0abfc',
    '400': '#e879f9',
    '500': '#d946ef',
    '600': '#c026d3',
    '700': '#a21caf',
    '800': '#86198f',
    '900': '#701a75',
    '950': '#4a044e',
  }),
  createTheme('rose', 'Rosa', 'Cálido y expresivo', {
    '50': '#fff1f2',
    '100': '#ffe4e6',
    '200': '#fecdd3',
    '300': '#fda4af',
    '400': '#fb7185',
    '500': '#f43f5e',
    '600': '#e11d48',
    '700': '#be123c',
    '800': '#9f1239',
    '900': '#881337',
    '950': '#4c0519',
  }),
  createTheme('crimson', 'Carmesí', 'Intenso, firme y ceremonial', {
    '50': '#fef2f2',
    '100': '#fee2e2',
    '200': '#fecaca',
    '300': '#fca5a5',
    '400': '#f87171',
    '500': '#ef4444',
    '600': '#dc2626',
    '700': '#b91c1c',
    '800': '#991b1b',
    '900': '#7f1d1d',
    '950': '#450a0a',
  }),
  createTheme('orange', 'Naranja', 'Dinámico y energético', {
    '50': '#fff7ed',
    '100': '#ffedd5',
    '200': '#fed7aa',
    '300': '#fdba74',
    '400': '#fb923c',
    '500': '#f97316',
    '600': '#ea580c',
    '700': '#c2410c',
    '800': '#9a3412',
    '900': '#7c2d12',
    '950': '#431407',
  }),
  createTheme('amber', 'Ámbar', 'Dorado institucional y cálido', {
    '50': '#fffbeb',
    '100': '#fef3c7',
    '200': '#fde68a',
    '300': '#fcd34d',
    '400': '#fbbf24',
    '500': '#f59e0b',
    '600': '#d97706',
    '700': '#b45309',
    '800': '#92400e',
    '900': '#78350f',
    '950': '#451a03',
  }),
  createTheme('emerald', 'Esmeralda', 'Académico, fresco y orgánico', {
    '50': '#ecfdf5',
    '100': '#d1fae5',
    '200': '#a7f3d0',
    '300': '#6ee7b7',
    '400': '#34d399',
    '500': '#10b981',
    '600': '#059669',
    '700': '#047857',
    '800': '#065f46',
    '900': '#064e3b',
    '950': '#022c22',
  }),
  createTheme('teal', 'Teal', 'Sereno, nítido y profesional', {
    '50': '#f0fdfa',
    '100': '#ccfbf1',
    '200': '#99f6e4',
    '300': '#5eead4',
    '400': '#2dd4bf',
    '500': '#14b8a6',
    '600': '#0d9488',
    '700': '#0f766e',
    '800': '#115e59',
    '900': '#134e4a',
    '950': '#042f2e',
  }),
  createTheme('cyan', 'Cian', 'Luminoso y tecnológico', {
    '50': '#ecfeff',
    '100': '#cffafe',
    '200': '#a5f3fc',
    '300': '#67e8f9',
    '400': '#22d3ee',
    '500': '#06b6d4',
    '600': '#0891b2',
    '700': '#0e7490',
    '800': '#155e75',
    '900': '#164e63',
    '950': '#083344',
  }),
] as const

export const DEFAULT_EVALUACIONES_PALETTE_ID: EvaluacionesPaletteId = 'blue'

export type EvaluacionesBannerRouteKey =
  | 'admin'
  | 'especialistas'
  | 'directores'
  | 'docentes'

export const EVALUACIONES_BANNER_ROUTE_KEYS: readonly EvaluacionesBannerRouteKey[] = [
  'admin',
  'especialistas',
  'directores',
  'docentes',
] as const

export const EVALUACIONES_BANNER_ROLE_LABELS: Record<EvaluacionesBannerRouteKey, string> = {
  admin: 'Admin',
  especialistas: 'Especialistas',
  directores: 'Director',
  docentes: 'Docentes',
}

export type RolePalettesMap = Record<EvaluacionesBannerRouteKey, EvaluacionesPaletteId>

export const buildDefaultRolePalettes = (): RolePalettesMap => ({
  admin: DEFAULT_EVALUACIONES_PALETTE_ID,
  especialistas: DEFAULT_EVALUACIONES_PALETTE_ID,
  directores: DEFAULT_EVALUACIONES_PALETTE_ID,
  docentes: DEFAULT_EVALUACIONES_PALETTE_ID,
})

const THEME_MAP = new Map<EvaluacionesPaletteId, EvaluacionesColorTheme>(
  EVALUACIONES_COLOR_THEMES.map((theme) => [theme.id, theme])
)

export function isValidEvaluacionesPaletteId(value: unknown): value is EvaluacionesPaletteId {
  return typeof value === 'string' && THEME_MAP.has(value as EvaluacionesPaletteId)
}

export function getEvaluacionesColorTheme(paletteId?: string | null): EvaluacionesColorTheme {
  if (isValidEvaluacionesPaletteId(paletteId)) {
    return THEME_MAP.get(paletteId)!
  }
  return THEME_MAP.get(DEFAULT_EVALUACIONES_PALETTE_ID)!
}
