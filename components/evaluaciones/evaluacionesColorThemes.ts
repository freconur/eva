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
export const CUSTOM_EVALUACIONES_PALETTE_ID = 'custom' as const
export const DEFAULT_CUSTOM_EVALUACIONES_COLOR = '#0d9488'

export type EvaluacionesColorThemeId = EvaluacionesPaletteId | typeof CUSTOM_EVALUACIONES_PALETTE_ID

export interface CustomEvaluacionesColorTheme extends Omit<EvaluacionesColorTheme, 'id'> {
  id: EvaluacionesColorThemeId
  isCustom?: boolean
  customColorHex?: string
}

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

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)))
}

function toHexChannel(n: number): string {
  return clampByte(n).toString(16).padStart(2, '0')
}

function rgbToHex(r: number, g: number, b: number): string {
  return `#${toHexChannel(r)}${toHexChannel(g)}${toHexChannel(b)}`
}

function parseHexColorRgb(rawHex?: string | null): [number, number, number] {
  if (!rawHex || typeof rawHex !== 'string') return [13, 148, 136]
  let clean = rawHex.trim().replace(/^#/, '')
  if (/^[0-9a-fA-F]{3}$/.test(clean)) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('')
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [13, 148, 136]
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ]
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255
  const gn = g / 255
  const bn = b / 255
  const max = Math.max(rn, gn, bn)
  const min = Math.min(rn, gn, bn)
  const l = (max + min) / 2
  if (max === min) return [0, 0, l]
  const d = max - min
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min)
  let h = 0
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0)
  else if (max === gn) h = (bn - rn) / d + 2
  else h = (rn - gn) / d + 4
  h /= 6
  return [h * 360, s, l]
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360 / 360
  if (s === 0) {
    const val = Math.round(l * 255)
    return [val, val, val]
  }
  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t
    if (tt < 0) tt += 1
    if (tt > 1) tt -= 1
    if (tt < 1 / 6) return p + (q - p) * 6 * tt
    if (tt < 1 / 2) return q
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6
    return p
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  return [
    Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    Math.round(hue2rgb(p, q, hn) * 255),
    Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  ]
}

function getRelativeLuminance([r, g, b]: [number, number, number]): number {
  const linearize = (v: number) => {
    const s = v / 255
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4)
  }
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b)
}

export function isValidPaletteHexColor(rawHex?: string | null): boolean {
  if (!rawHex || typeof rawHex !== 'string') return false
  const clean = rawHex.trim().replace(/^#/, '')
  return /^[0-9a-fA-F]{3}$/.test(clean) || /^[0-9a-fA-F]{6}$/.test(clean)
}

export function normalizePaletteHexColor(rawHex?: string | null): string {
  const [r, g, b] = parseHexColorRgb(rawHex)
  return rgbToHex(r, g, b)
}

export function generateCustomPaletteShades(rawHex?: string | null): PaletteShadesMap {
  const normalized = normalizePaletteHexColor(rawHex || DEFAULT_CUSTOM_EVALUACIONES_COLOR)
  const [r, g, b] = parseHexColorRgb(normalized)
  const [h, s] = rgbToHsl(r, g, b)

  const targetLightness: Record<PaletteShadeKey, number> = {
    '50': 0.96,
    '100': 0.91,
    '200': 0.83,
    '300': 0.73,
    '400': 0.62,
    '500': 0.50,
    '600': 0.41,
    '700': 0.33,
    '800': 0.25,
    '900': 0.18,
    '950': 0.11,
  }

  const shades = {} as PaletteShadesMap
  PALETTE_SHADES.forEach((shade) => {
    let l = targetLightness[shade]
    // Mantener contraste mínimo WCAG AA (4.5:1 con texto blanco) en tonos oscuros (600-950)
    const minDarkContrast = shade === '600' ? 4.5 : shade === '700' ? 5.8 : 7.0
    if (shade === '600' || shade === '700' || shade === '800' || shade === '900' || shade === '950') {
      while (l > 0.06) {
        const candidateRgb = hslToRgb(h, s, l)
        const contrastWithWhite = 1.05 / (getRelativeLuminance(candidateRgb) + 0.05)
        if (contrastWithWhite >= minDarkContrast) break
        l -= 0.025
      }
    }
    const [sr, sg, sb] = hslToRgb(h, s, l)
    shades[shade] = rgbToHex(sr, sg, sb)
  })

  return shades
}

export function buildCustomEvaluacionesColorTheme(
  rawHex?: string | null
): CustomEvaluacionesColorTheme {
  const normalized = normalizePaletteHexColor(rawHex || DEFAULT_CUSTOM_EVALUACIONES_COLOR)
  const shades = generateCustomPaletteShades(normalized)
  return {
    id: CUSTOM_EVALUACIONES_PALETTE_ID,
    name: 'Personalizado',
    description: `Color manual (${normalized.toUpperCase()})`,
    shades,
    cssVars: buildCssVars(shades),
    isCustom: true,
    customColorHex: normalized,
  }
}

export function isValidEvaluacionesPaletteId(value: unknown): value is EvaluacionesPaletteId {
  return typeof value === 'string' && THEME_MAP.has(value as EvaluacionesPaletteId)
}

export function getEvaluacionesColorTheme(
  paletteId?: string | null,
  customColorHex?: string | null
): CustomEvaluacionesColorTheme {
  if (paletteId === CUSTOM_EVALUACIONES_PALETTE_ID) {
    return buildCustomEvaluacionesColorTheme(customColorHex)
  }
  if (isValidEvaluacionesPaletteId(paletteId)) {
    return THEME_MAP.get(paletteId)!
  }
  return THEME_MAP.get(DEFAULT_EVALUACIONES_PALETTE_ID)!
}
