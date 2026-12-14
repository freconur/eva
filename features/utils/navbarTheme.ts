export interface NavbarPalettePreset {
  id: string;
  name: string;
  hex: string;
  deepHex: string;
  ringHex: string;
  accentTextHex: string;
}

export interface DerivedNavbarTheme {
  barHex: string;
  barGradientEndHex: string;
  barContrastHex: string;
  deepHex: string;
  deepEndHex: string;
  ringHex: string;
  accentTextHex: string;
  tintBgHex: string;
  tintBorderHex: string;
}

export const DEFAULT_NAVBAR_COLOR = '#163297';

export const NAVBAR_PALETTES: NavbarPalettePreset[] = [
  {
    id: 'azul-institucional',
    name: 'Azul Institucional',
    hex: '#163297',
    deepHex: '#10246e',
    ringHex: '#3b5ccc',
    accentTextHex: '#163297',
  },
  {
    id: 'azul-ejecutivo',
    name: 'Azul Ejecutivo',
    hex: '#0f294a',
    deepHex: '#0a1c34',
    ringHex: '#2f5a8f',
    accentTextHex: '#0f294a',
  },
  {
    id: 'cobalto-moderno',
    name: 'Cobalto Moderno',
    hex: '#1d4ed8',
    deepHex: '#15399f',
    ringHex: '#4f7df0',
    accentTextHex: '#1d4ed8',
  },
  {
    id: 'teal-territorial',
    name: 'Teal Territorial',
    hex: '#0f766e',
    deepHex: '#0a524c',
    ringHex: '#2ca399',
    accentTextHex: '#0f766e',
  },
  {
    id: 'esmeralda-pedagogico',
    name: 'Esmeralda Pedagógico',
    hex: '#047857',
    deepHex: '#03543d',
    ringHex: '#26a67f',
    accentTextHex: '#047857',
  },
  {
    id: 'indigo-academico',
    name: 'Índigo Académico',
    hex: '#4338ca',
    deepHex: '#2e268f',
    ringHex: '#6c63e0',
    accentTextHex: '#4338ca',
  },
  {
    id: 'violeta-innovacion',
    name: 'Violeta Innovación',
    hex: '#6d28d9',
    deepHex: '#4b1a99',
    ringHex: '#935ce8',
    accentTextHex: '#6d28d9',
  },
  {
    id: 'carmesi-institucional',
    name: 'Carmesí Institucional',
    hex: '#9f1239',
    deepHex: '#6e0c27',
    ringHex: '#cf4268',
    accentTextHex: '#9f1239',
  },
  {
    id: 'ambar-dorado',
    name: 'Ámbar Dorado',
    hex: '#b45309',
    deepHex: '#733405',
    ringHex: '#d47f2e',
    accentTextHex: '#9a4406',
  },
  {
    id: 'pizarra-oscura',
    name: 'Pizarra Oscura',
    hex: '#0f172a',
    deepHex: '#090e1a',
    ringHex: '#3b4a66',
    accentTextHex: '#1e293b',
  },
];

const parseHexRgb = (hex?: string): [number, number, number] => {
  if (!hex || typeof hex !== 'string') return [22, 50, 151];
  let clean = hex.trim().replace(/^#/, '');
  if (clean.length === 3) {
    clean = clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return [22, 50, 151];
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

export const normalizeHexColor = (hex?: string): string => {
  const [r, g, b] = parseHexRgb(hex);
  return toHex(r, g, b);
};

export const deriveNavbarTheme = (rawColor?: string): DerivedNavbarTheme => {
  const normalized = normalizeHexColor(rawColor || DEFAULT_NAVBAR_COLOR);
  const rgb = parseHexRgb(normalized);
  const yiq = getYiq(rgb);
  const barContrastHex = yiq >= 145 ? '#0f172a' : '#ffffff';

  const preset = NAVBAR_PALETTES.find(
    (p) => p.hex.toLowerCase() === normalized.toLowerCase()
  );

  const isNearGray = Math.max(...rgb) - Math.min(...rgb) < 16;

  let deepHex: string;
  let ringHex: string;
  let accentTextHex: string;

  if (preset) {
    deepHex = preset.deepHex;
    ringHex = preset.ringHex;
    accentTextHex = preset.accentTextHex;
  } else {
    if (isNearGray && yiq > 180) {
      deepHex = '#1e293b';
      ringHex = '#475569';
    } else if (yiq < 22) {
      deepHex = '#111827';
      ringHex = '#374151';
    } else {
      const targetDeepYiq = 52;
      const scale = yiq > targetDeepYiq ? targetDeepYiq / yiq : 0.78;
      const deepRgb: [number, number, number] = [
        rgb[0] * scale,
        rgb[1] * scale,
        rgb[2] * scale,
      ];
      deepHex = toHex(...deepRgb);
      ringHex = toHex(...mixRgb(deepRgb, [255, 255, 255], 0.3));
    }

    if (isNearGray && yiq > 160) {
      accentTextHex = '#334155';
    } else if (yiq > 118) {
      const targetAccentYiq = 95;
      const accentScale = targetAccentYiq / yiq;
      accentTextHex = toHex(
        rgb[0] * accentScale,
        rgb[1] * accentScale,
        rgb[2] * accentScale
      );
    } else if (yiq < 25) {
      accentTextHex = '#1e293b';
    } else {
      accentTextHex = normalized;
    }
  }

  const accentRgb = parseHexRgb(accentTextHex);
  const barGradientEndHex =
    isNearGray && yiq > 210
      ? toHex(...mixRgb(rgb, [226, 232, 240], 0.3))
      : yiq < 22
      ? '#0b1120'
      : toHex(
          rgb[0] * (yiq > 165 ? 0.95 : 0.92),
          rgb[1] * (yiq > 165 ? 0.95 : 0.92),
          rgb[2] * (yiq > 165 ? 0.95 : 0.92)
        );
  const deepRgbParsed = parseHexRgb(deepHex);
  const deepEndHex = toHex(
    deepRgbParsed[0] * 0.72,
    deepRgbParsed[1] * 0.72,
    deepRgbParsed[2] * 0.72
  );
  const tintBgHex =
    isNearGray && yiq > 215
      ? '#f8fafc'
      : `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${yiq > 170 ? 0.12 : 0.08})`;
  const tintBorderHex = `rgba(${accentRgb[0]}, ${accentRgb[1]}, ${accentRgb[2]}, 0.24)`;

  return {
    barHex: normalized,
    barGradientEndHex,
    barContrastHex,
    deepHex,
    deepEndHex,
    ringHex,
    accentTextHex,
    tintBgHex,
    tintBorderHex,
  };
};

export const applyNavbarThemeToRoot = (root: HTMLElement, rawColor?: string): void => {
  const theme = deriveNavbarTheme(rawColor);
  root.style.setProperty('--color-navbar-bg', theme.barHex);
  root.style.setProperty('--color-navbar-end', theme.barGradientEndHex);
  root.style.setProperty('--color-navbar-contrast', theme.barContrastHex);
  root.style.setProperty('--color-navbar-deep', theme.deepHex);
  root.style.setProperty('--color-navbar-deep-end', theme.deepEndHex);
  root.style.setProperty('--color-navbar-ring', theme.ringHex);
  root.style.setProperty('--color-navbar-accent', theme.accentTextHex);
  root.style.setProperty('--color-navbar-tint-bg', theme.tintBgHex);
  root.style.setProperty('--color-navbar-tint-border', theme.tintBorderHex);
};
