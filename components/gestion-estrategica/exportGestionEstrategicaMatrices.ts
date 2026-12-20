import type ExcelJS from 'exceljs';
import type {
  TableCell as DocxTableCell,
  TableRow as DocxTableRow,
} from 'docx';
import { GestionEstrategicaTabKey } from '@/features/hooks/useGestionEstrategicaTabsConfig';
import {
  GestionEstrategicaPalette,
  getHitoStageColorTheme,
} from '@/components/gestion-estrategica/gestionEstrategicaPalettes';
import {
  ArbolObjetivosData,
  ArbolProblemasData,
  EMPTY_ARBOL_OBJETIVOS,
  EMPTY_ARBOL_PROBLEMAS,
  OBJETIVOS_TREE_SPEC,
  PROBLEMAS_TREE_SPEC,
  resolveTreeLowerSubCounts,
  resolveTreeUpperCount,
} from '@/components/gestion-estrategica/ArbolesMatriz';
import {
  buildCameAxisInsumos,
  CAME_AXES,
  MatrizCameData,
} from '@/components/gestion-estrategica/MatrizCameCell';
import {
  INSTITUCIONAL_META_KEY,
  LEGACY_INSTITUCIONAL_META_KEY,
} from '@/components/gestion-estrategica/ugelGovernanceUtils';

export interface ExportNivelItem {
  nivel: string;
  count: number;
  percentage: number;
  bgHex: string;
  textHex: string;
}

export interface ExportMatrizRowData {
  rowKey: string;
  areaKey?: string;
  areaNombre: string;
  nivelKey?: string;
  nivelLabel?: string;
  etapaNombre: string;
  indicador: string;
  gradoText: string;
  gradoLabel?: string;
  isGradoPromedio?: boolean;
  puntajeMaximo?: number | null;
  seccionesData?: Array<{
    seccion: string;
    evaluadosCount?: number;
    rosterTotalCount?: number;
    hitos: Record<
      number,
      {
        puntaje: number;
        totalEstudiantes: number;
        satisfactorioCount?: number;
        satisfactorioPct?: number;
      }
    >;
  }>;
  seccion?: string;
  evaluadosCount?: number;
  rosterTotalCount?: number;
  objetivo: string;
  fortalezas: string;
  debilidades: string;
  amenazas: string;
  oportunidades: string;
  arbolProblemas: ArbolProblemasData;
  arbolObjetivos: ArbolObjetivosData;
  matrizCame?: MatrizCameData;
  levels: ExportNivelItem[];
  hitos: Record<
    number,
    {
      puntaje: number;
      totalEstudiantes: number;
      satisfactorioCount?: number;
      satisfactorioPct?: number;
    }
  >;
  metasProximoAnio: Record<number, { cantidad?: string; porcentaje?: string }>;
  metasDirectorPorSeccion?: Record<
    string,
    Record<number, { cantidad?: string; porcentaje?: string }>
  >;
  proyeccionesPorHito: Record<number, string>;
  actividadesProximoAnio: string;
  accionEstrategica?: string;
  actividadesOperativas?: string;
  cronogramaResponsable?: string;
  tendenciaDelta: number | null;
}

export interface ExportMatricesPayload {
  heroTitle: string;
  roleLabel?: string;
  institucion?: string;
  campanaNombre: string;
  year: number;
  isDocente: boolean;
  isEspecialista?: boolean;
  unifiedFodaDiagnostico?: boolean;
  unifiedFodaPorArea?: boolean;
  unifiedAccionPorArea?: boolean;
  unifiedAccionPorNivelArea?: boolean;
  unifiedObjetivoGlobal?: boolean;
  unifiedObjetivoPorArea?: boolean;
  unifiedIndicadorPorArea?: boolean;
  unifiedMatrizCame?: boolean;
  territorioLabel?: string;
  tabLabels: Record<GestionEstrategicaTabKey, string>;
  palette: GestionEstrategicaPalette;
  rows: ExportMatrizRowData[];
  hitoColumns: Array<{
    index: number;
    nombre: string;
    codigo?: string;
    mesLabel?: string;
    isVirtual?: boolean;
  }>;
}

const TAILWIND_HEX: Record<string, Record<string, string>> = {
  slate: {
    '50': 'F8FAFC',
    '100': 'F1F5F9',
    '200': 'E2E8F0',
    '300': 'CBD5E1',
    '500': '64748B',
    '600': '475569',
    '700': '334155',
    '800': '1E293B',
    '900': '0F172A',
  },
  zinc: {
    '50': 'FAFAFA',
    '100': 'F4F4F5',
    '200': 'E4E4E7',
    '500': '71717A',
    '700': '3F3F46',
    '800': '27272A',
    '900': '18181B',
  },
  stone: {
    '50': 'FAFAF9',
    '100': 'F5F5F4',
    '200': 'E7E5E4',
    '300': 'D6D3D1',
    '600': '57534E',
    '800': '292524',
    '900': '1C1917',
  },
  red: {
    '50': 'FEF2F2',
    '600': 'DC2626',
    '900': '7F1D1D',
  },
  rose: {
    '50': 'FFF1F2',
    '100': 'FFE4E6',
    '600': 'E11D48',
    '700': 'BE123C',
    '800': '9F1239',
    '900': '881337',
    '950': '4C0519',
  },
  orange: {
    '50': 'FFF7ED',
    '100': 'FFEDD5',
    '600': 'EA580C',
    '800': '9A3412',
    '900': '7C2D12',
    '950': '431407',
  },
  amber: {
    '50': 'FFFBEB',
    '100': 'FEF3C7',
    '200': 'FDE68A',
    '300': 'FCD34D',
    '600': 'D97706',
    '700': 'B45309',
    '800': '92400E',
    '900': '78350F',
    '950': '451A03',
  },
  lime: {
    '50': 'F7FEE7',
    '100': 'ECFCCB',
    '200': 'D9F99D',
    '900': '365314',
    '950': '1A2E05',
  },
  emerald: {
    '50': 'ECFDF5',
    '100': 'D1FAE5',
    '200': 'A7F3D0',
    '600': '059669',
    '700': '047857',
    '800': '065F46',
    '900': '064E3B',
    '950': '022C22',
  },
  teal: {
    '50': 'F0FDFA',
    '100': 'CCFBF1',
    '200': '99F6E4',
    '600': '0D9488',
    '700': '0F766E',
    '800': '115E59',
    '900': '134E4A',
    '950': '042F2E',
  },
  cyan: {
    '50': 'ECFEFF',
    '100': 'CFFAFE',
    '200': 'A5F3FC',
    '600': '0891B2',
    '700': '0E7490',
    '800': '155E75',
    '900': '164E63',
    '950': '083344',
  },
  sky: {
    '50': 'F0F9FF',
    '100': 'E0F2FE',
    '200': 'BAE6FD',
    '600': '0284C7',
    '700': '0369A1',
    '800': '075985',
    '900': '0C4A6E',
    '950': '082F49',
  },
  blue: {
    '50': 'EFF6FF',
    '100': 'DBEAFE',
    '600': '2563EB',
    '700': '1D4ED8',
    '800': '1E40AF',
    '900': '1E3A8A',
    '950': '172554',
  },
  indigo: {
    '50': 'EEF2FF',
    '100': 'E0E7FF',
    '600': '4F46E5',
    '700': '4338CA',
    '800': '3730A3',
    '900': '312E81',
    '950': '1E1B4B',
  },
  violet: {
    '50': 'F5F3FF',
    '100': 'EDE9FE',
    '200': 'DDD6FE',
    '600': '7C3AED',
    '700': '6D28D9',
    '800': '5B21B6',
    '900': '4C1D95',
    '950': '2E1065',
  },
  purple: {
    '50': 'FAF5FF',
    '100': 'F3E8FF',
    '600': '9333EA',
    '700': '7E22CE',
    '800': '6B21A8',
    '900': '581C87',
    '950': '3B0764',
  },
  fuchsia: {
    '50': 'FDF4FF',
    '100': 'FAE8FF',
    '200': 'F5D0FE',
    '900': '701A75',
    '950': '4A044E',
  },
};

function resolvePaletteTokenStr(
  str: string,
  shades?: Record<string, string>
): string {
  if (!shades || typeof str !== 'string') return str;
  return str
    .replace(/\[rgba\(var\(--eva-(\d{2,3})-rgb\),\s*[\d.]+\)\]/g, (_m, shade) => {
      const hex = shades[shade];
      return hex ? `[${hex}]` : _m;
    })
    .replace(/var\(--eva-(\d{2,3})\)/g, (_m, shade) => shades[shade] || _m);
}

function resolvePaletteForExport(
  palette: GestionEstrategicaPalette
): GestionEstrategicaPalette {
  const shades = palette.shades;
  if (!shades) return palette;

  const mapStr = (s: string) => resolvePaletteTokenStr(s, shades);
  return {
    ...palette,
    heroGradient: mapStr(palette.heroGradient),
    heroBorder: mapStr(palette.heroBorder),
    heroPrimaryBtn: mapStr(palette.heroPrimaryBtn),
    objetivoTh: mapStr(palette.objetivoTh),
    objetivoTd: mapStr(palette.objetivoTd),
    objetivoFocusRing: mapStr(palette.objetivoFocusRing),
    indicadoresTh: mapStr(palette.indicadoresTh),
    indicadoresTd: mapStr(palette.indicadoresTd),
    gradoTh: mapStr(palette.gradoTh),
    gradoTd: mapStr(palette.gradoTd),
    gradoBadge: mapStr(palette.gradoBadge),
    evalHeaderTh: mapStr(palette.evalHeaderTh),
    evalSubTh: mapStr(palette.evalSubTh),
    fodaFortalezasTh: mapStr(palette.fodaFortalezasTh),
    fodaFortalezasTd: mapStr(palette.fodaFortalezasTd),
    fodaDebilidadesTh: mapStr(palette.fodaDebilidadesTh),
    fodaDebilidadesTd: mapStr(palette.fodaDebilidadesTd),
    fodaAmenazasTh: mapStr(palette.fodaAmenazasTh),
    fodaAmenazasTd: mapStr(palette.fodaAmenazasTd),
    fodaOportunidadesTh: mapStr(palette.fodaOportunidadesTh),
    fodaOportunidadesTd: mapStr(palette.fodaOportunidadesTd),
    arbolProblemasTh: mapStr(palette.arbolProblemasTh),
    arbolObjetivosTh: mapStr(palette.arbolObjetivosTh),
    matrizCameTh: mapStr(palette.matrizCameTh),
    treeProblemas: {
      topBar: mapStr(palette.treeProblemas.topBar),
      upperBar: mapStr(palette.treeProblemas.upperBar),
      centerBar: mapStr(palette.treeProblemas.centerBar),
      centerBody: mapStr(palette.treeProblemas.centerBody),
      lowerUpperBar: mapStr(palette.treeProblemas.lowerUpperBar),
      lowerBottomBar: mapStr(palette.treeProblemas.lowerBottomBar),
      focusRing: mapStr(palette.treeProblemas.focusRing),
    },
    treeObjetivos: {
      topBar: mapStr(palette.treeObjetivos.topBar),
      upperBar: mapStr(palette.treeObjetivos.upperBar),
      centerBar: mapStr(palette.treeObjetivos.centerBar),
      centerBody: mapStr(palette.treeObjetivos.centerBody),
      lowerUpperBar: mapStr(palette.treeObjetivos.lowerUpperBar),
      lowerBottomBar: mapStr(palette.treeObjetivos.lowerBottomBar),
      focusRing: mapStr(palette.treeObjetivos.focusRing),
    },
    proyHeaderTh: mapStr(palette.proyHeaderTh),
    proyMetasHeaderTh: mapStr(palette.proyMetasHeaderTh),
    proyHitoSubTh: mapStr(palette.proyHitoSubTh),
    proyHitoMesText: mapStr(palette.proyHitoMesText),
    proySubRowTh: mapStr(palette.proySubRowTh),
    proyYear1Bg: mapStr(palette.proyYear1Bg),
    proyYear2Bg: mapStr(palette.proyYear2Bg),
    proyYear2Text: mapStr(palette.proyYear2Text),
    proyInputClass: mapStr(palette.proyInputClass),
    proyActividadesBg: mapStr(palette.proyActividadesBg),
    proyTendenciaTh: mapStr(palette.proyTendenciaTh),
    proyTendenciaTd: mapStr(palette.proyTendenciaTd),
    proyChartBtn: mapStr(palette.proyChartBtn),
  };
}

function resolveTwBgHex(classStr: string, fallback = 'F1F5F9'): string {
  const hexMatch = classStr.match(/(?:^|\s)(?:bg|from)-\[#([0-9A-Fa-f]{6})\]/);
  if (hexMatch) return hexMatch[1].toUpperCase();
  const match = classStr.match(/(?:^|\s)(?:bg|from)-([a-z]+)-(\d{2,3})(?:\/\d+)?/);
  if (!match) return fallback;
  return TAILWIND_HEX[match[1]]?.[match[2]] || fallback;
}

function resolveTwTextHex(classStr: string, fallback = '0F172A'): string {
  if (/(?:^|\s)text-white(?:\s|$)/.test(classStr)) return 'FFFFFF';
  const hexMatch = classStr.match(/(?:^|\s)text-\[#([0-9A-Fa-f]{6})\]/);
  if (hexMatch) return hexMatch[1].toUpperCase();
  const match = classStr.match(/(?:^|\s)text-([a-z]+)-(\d{2,3})(?:\/\d+)?/);
  if (!match) return fallback;
  return TAILWIND_HEX[match[1]]?.[match[2]] || fallback;
}

function stripHash(hex: string, fallback = 'FFFFFF'): string {
  const clean = (hex || '').replace('#', '').trim().toUpperCase();
  if (/^[0-9A-F]{6}$/.test(clean)) return clean;
  if (/^[0-9A-F]{3}$/.test(clean)) {
    return clean
      .split('')
      .map((c) => c + c)
      .join('');
  }
  return fallback;
}

function hexToRgbTuple(hex: string): [number, number, number] {
  const clean = stripHash(hex, 'FFFFFF');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function sanitizeFilename(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 60);
}

function sanitizeSheetName(raw: string, used: Set<string>): string {
  let clean = (raw || 'Hoja')
    .replace(/[\\/*?:[\]]/g, '')
    .trim()
    .slice(0, 31);
  if (!clean) clean = 'Hoja';
  let candidate = clean;
  let counter = 2;
  while (used.has(candidate.toLowerCase())) {
    const suffix = ` (${counter++})`;
    candidate = `${clean.slice(0, 31 - suffix.length)}${suffix}`;
  }
  used.add(candidate.toLowerCase());
  return candidate;
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function formatTendencia(delta: number | null): string {
  if (delta === null) return '1 hito';
  if (delta > 0) return `+${delta} ↗`;
  if (delta < 0) return `${delta} ↘`;
  return '0 →';
}

interface TreeExportCellSpec {
  label: string;
  value: string;
  headerBg: string;
  headerTxt: string;
  bodyBg: string;
}

interface TreeExportTierSpec {
  merged?: boolean;
  cols: TreeExportCellSpec[];
}

function resolveMaxTreeColsForRows(
  rows: ExportMatrizRowData[],
  type: 'problemas' | 'objetivos'
): number {
  const spec = type === 'problemas' ? PROBLEMAS_TREE_SPEC : OBJETIVOS_TREE_SPEC;
  let maxCols = 3;
  rows.forEach((row) => {
    const raw = (type === 'problemas' ? row.arbolProblemas : row.arbolObjetivos) as Record<string, any> | undefined;
    const upperCount = resolveTreeUpperCount(raw, spec.upperPrefix);
    const subCounts = resolveTreeLowerSubCounts(raw, spec);
    maxCols = Math.max(maxCols, upperCount, subCounts.length);
  });
  return maxCols;
}

function buildDynamicTreeTiers(
  type: 'problemas' | 'objetivos',
  data: ArbolProblemasData | ArbolObjetivosData,
  tc: GestionEstrategicaPalette['treeProblemas'],
  colSlots: number
): TreeExportTierSpec[] {
  const isProb = type === 'problemas';
  const spec = isProb ? PROBLEMAS_TREE_SPEC : OBJETIVOS_TREE_SPEC;
  const raw = (data || {}) as Record<string, any>;
  const upperCount = resolveTreeUpperCount(raw, spec.upperPrefix);
  const subCounts = resolveTreeLowerSubCounts(raw, spec);
  const safeSlots = Math.max(1, colSlots);

  const upperBarBg = resolveTwBgHex(tc.upperBar);
  const upperBarTxt = resolveTwTextHex(tc.upperBar);
  const lowerUpperBg = resolveTwBgHex(tc.lowerUpperBar);
  const lowerUpperTxt = resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF');
  const lowerBottomBg = resolveTwBgHex(tc.lowerBottomBar);
  const lowerBottomTxt = resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF');

  const upperCols: TreeExportCellSpec[] = [];
  if (upperCount <= safeSlots) {
    for (let i = 1; i <= safeSlots; i++) {
      const exists = i <= upperCount;
      upperCols.push({
        label: exists ? (isProb ? `Efecto directo ${i}:` : `Fin directo ${i}:`) : ' ',
        value: exists ? String(raw[`${spec.upperPrefix}${i}`] || '') : '',
        headerBg: upperBarBg,
        headerTxt: upperBarTxt,
        bodyBg: 'FFFFFF',
      });
    }
  } else {
    for (let i = 1; i < safeSlots; i++) {
      upperCols.push({
        label: isProb ? `Efecto directo ${i}:` : `Fin directo ${i}:`,
        value: String(raw[`${spec.upperPrefix}${i}`] || ''),
        headerBg: upperBarBg,
        headerTxt: upperBarTxt,
        bodyBg: 'FFFFFF',
      });
    }
    const extraItems: string[] = [];
    for (let i = safeSlots; i <= upperCount; i++) {
      const itemText = String(raw[`${spec.upperPrefix}${i}`] || '').trim();
      const itemLbl = isProb ? `Efecto directo ${i}` : `Fin directo ${i}`;
      extraItems.push(itemText ? `${itemLbl}: ${itemText}` : `${itemLbl}: —`);
    }
    upperCols.push({
      label: isProb
        ? `Efectos directos ${safeSlots}–${upperCount}:`
        : `Fines directos ${safeSlots}–${upperCount}:`,
      value: extraItems.join('\n'),
      headerBg: upperBarBg,
      headerTxt: upperBarTxt,
      bodyBg: 'FFFFFF',
    });
  }

  const formatParentLbl = (idx: number) =>
    isProb
      ? `Causa directa ${idx}:`
      : idx === 1
        ? 'Medio (Estrategia de solución) 1:'
        : `Estrategia de solución ${idx}:`;

  const formatChildHeader = (pIdx: number, subCount: number) =>
    subCount <= 1
      ? isProb
        ? `Causa indirecta ${pIdx}.1.`
        : `Medio fundamental ${pIdx}.1.`
      : isProb
        ? `Causas indirectas ${pIdx}.1–${pIdx}.${subCount}`
        : `Medios fund. ${pIdx}.1–${pIdx}.${subCount}`;

  const formatChildValue = (pIdx: number, subCount: number) => {
    if (subCount <= 1) {
      return String(raw[`${spec.childPrefix}${pIdx}_1`] || '');
    }
    const parts: string[] = [];
    for (let j = 1; j <= subCount; j++) {
      const v = String(raw[`${spec.childPrefix}${pIdx}_${j}`] || '').trim();
      parts.push(`${pIdx}.${j}: ${v || '—'}`);
    }
    return parts.join('\n');
  };

  const lowerParentCols: TreeExportCellSpec[] = [];
  const lowerChildCols: TreeExportCellSpec[] = [];
  if (subCounts.length <= safeSlots) {
    for (let i = 1; i <= safeSlots; i++) {
      const exists = i <= subCounts.length;
      const sc = exists ? subCounts[i - 1] : 1;
      lowerParentCols.push({
        label: exists ? formatParentLbl(i) : ' ',
        value: exists ? String(raw[`${spec.parentPrefix}${i}`] || '') : '',
        headerBg: lowerUpperBg,
        headerTxt: lowerUpperTxt,
        bodyBg: 'FFFFFF',
      });
      lowerChildCols.push({
        label: exists ? formatChildHeader(i, sc) : ' ',
        value: exists ? formatChildValue(i, sc) : '',
        headerBg: lowerBottomBg,
        headerTxt: lowerBottomTxt,
        bodyBg: 'FFFFFF',
      });
    }
  } else {
    for (let i = 1; i < safeSlots; i++) {
      const sc = subCounts[i - 1];
      lowerParentCols.push({
        label: formatParentLbl(i),
        value: String(raw[`${spec.parentPrefix}${i}`] || ''),
        headerBg: lowerUpperBg,
        headerTxt: lowerUpperTxt,
        bodyBg: 'FFFFFF',
      });
      lowerChildCols.push({
        label: formatChildHeader(i, sc),
        value: formatChildValue(i, sc),
        headerBg: lowerBottomBg,
        headerTxt: lowerBottomTxt,
        bodyBg: 'FFFFFF',
      });
    }
    const extraParents: string[] = [];
    const extraChildren: string[] = [];
    for (let i = safeSlots; i <= subCounts.length; i++) {
      const pText = String(raw[`${spec.parentPrefix}${i}`] || '').trim();
      extraParents.push(`${formatParentLbl(i)} ${pText || '—'}`);
      const sc = subCounts[i - 1];
      for (let j = 1; j <= sc; j++) {
        const cText = String(raw[`${spec.childPrefix}${i}_${j}`] || '').trim();
        extraChildren.push(`${i}.${j}: ${cText || '—'}`);
      }
    }
    lowerParentCols.push({
      label: isProb
        ? `Causas directas ${safeSlots}–${subCounts.length}:`
        : `Medios ${safeSlots}–${subCounts.length}:`,
      value: extraParents.join('\n'),
      headerBg: lowerUpperBg,
      headerTxt: lowerUpperTxt,
      bodyBg: 'FFFFFF',
    });
    lowerChildCols.push({
      label: isProb ? 'Causas indirectas asociadas' : 'Medios fundamentales asociados',
      value: extraChildren.join('\n'),
      headerBg: lowerBottomBg,
      headerTxt: lowerBottomTxt,
      bodyBg: 'FFFFFF',
    });
  }

  return [
    {
      merged: true,
      cols: [
        {
          label: isProb
            ? 'EFECTO FINAL (CONSECUENCIAS EN LA TRAYECTORIA EDUCATIVA)'
            : 'FIN ÚLTIMO',
          value: String(raw[isProb ? 'efectoFinal' : 'finUltimo'] || ''),
          headerBg: resolveTwBgHex(tc.topBar),
          headerTxt: resolveTwTextHex(tc.topBar),
          bodyBg: 'FFFFFF',
        },
      ],
    },
    { cols: upperCols },
    {
      merged: true,
      cols: [
        {
          label: isProb ? 'PROBLEMA' : 'OBJETIVO CENTRAL',
          value: String(raw[isProb ? 'problema' : 'objetivoCentral'] || ''),
          headerBg: resolveTwBgHex(tc.centerBar),
          headerTxt: resolveTwTextHex(tc.centerBar, 'FFFFFF'),
          bodyBg: resolveTwBgHex(tc.centerBody, isProb ? 'FFF1F2' : 'F0FDFA'),
        },
      ],
    },
    { cols: lowerParentCols },
    { cols: lowerChildCols },
  ];
}

function buildUnifiedIndicadoresText(rows: ExportMatrizRowData[]): string {
  const seen = new Map<string, string>();
  rows.forEach((r) => {
    const key = String(r.areaNombre || r.areaKey || '');
    if (!key) return;
    const text = r.indicador ? `${r.areaNombre.toUpperCase()}\n${r.indicador}` : `${r.areaNombre.toUpperCase()}\nSin indicador configurado`;
    if (!seen.has(key) || (r.indicador && seen.get(key)?.endsWith('Sin indicador configurado'))) {
      seen.set(key, text);
    }
  });
  return Array.from(seen.values()).join('\n\n');
}

function buildUnifiedAreaRowsForFoda(rows: ExportMatrizRowData[]): ExportMatrizRowData[] {
  if (rows.length === 0) return [];
  const grouped = new Map<
    string,
    { first: ExportMatrizRowData; indicador: string; grados: string[] }
  >();
  rows.forEach((r) => {
    const key = String(r.areaNombre || r.areaKey || '');
    const gLbl = r.gradoLabel || r.gradoText;
    const existing = grouped.get(key);
    if (!existing) {
      grouped.set(key, {
        first: r,
        indicador: r.indicador || '',
        grados: gLbl ? [gLbl] : [],
      });
    } else {
      if (!existing.indicador && r.indicador) existing.indicador = r.indicador;
      if (gLbl && !existing.grados.includes(gLbl)) existing.grados.push(gLbl);
    }
  });
  return Array.from(grouped.values()).map(({ first, indicador, grados }) => ({
    ...first,
    indicador,
    gradoText:
      grados.length > 1
        ? `${grados[0]} - ${grados[grados.length - 1]}`
        : grados[0] || first.gradoText,
    isGradoPromedio: false,
    puntajeMaximo: null,
  }));
}

function buildUnifiedDiagnosticoRows(
  rows: ExportMatrizRowData[]
): ExportMatrizRowData[] {
  if (rows.length === 0) return [];
  const grados = Array.from(new Set(rows.map((r) => r.gradoLabel || r.gradoText).filter(Boolean)));
  const first = rows[0];
  return [
    {
      ...first,
      rowKey: '__UNIFIED_AREAS_INDICADOR__',
      areaNombre: '',
      indicador: buildUnifiedIndicadoresText(rows),
      gradoText:
        grados.length > 1
          ? `${grados[0]} - ${grados[grados.length - 1]}`
          : grados[0] || 'Todos los grados',
      gradoLabel: 'Todos',
      isGradoPromedio: false,
      puntajeMaximo: null,
    },
  ];
}

function createExcelColMergeTracker(
  ws: ExcelJS.Worksheet,
  col: number,
  bgHex: string,
  getText: (row: ExportMatrizRowData) => string,
  align: 'left' | 'center' | 'right' = 'left',
  vAlign: 'top' | 'middle' | 'bottom' = 'top'
) {
  let leader: ExportMatrizRowData | null = null;
  let groupKey = '';
  let startRow = 0;
  let endRow = 0;

  const flush = () => {
    if (leader && endRow >= startRow) {
      writeExcelMergedSingleColBlock(
        ws,
        col,
        startRow,
        endRow,
        getText(leader),
        bgHex,
        align,
        vAlign
      );
    }
  };

  return {
    push(row: ExportMatrizRowData, key: string, rStart: number, rEnd: number, isLast: boolean) {
      if (!leader) {
        leader = row;
        groupKey = key;
        startRow = rStart;
        endRow = rEnd;
      } else if (key === groupKey) {
        endRow = rEnd;
      } else {
        flush();
        leader = row;
        groupKey = key;
        startRow = rStart;
        endRow = rEnd;
      }
      if (isLast) flush();
    },
  };
}

function getExportAreaNivelKey(row: ExportMatrizRowData): string {
  return `${row.areaNombre}__${row.nivelKey || 'nivel_general'}`;
}

function computeGroupedSubrowSpans(
  rows: ExportMatrizRowData[],
  getRowSubCount: (row: ExportMatrizRowData) => number,
  getGroupKey: (row: ExportMatrizRowData) => string
): Array<{ isGroupStart: boolean; groupTotalSubrows: number }> {
  const counts = rows.map((row) => Math.max(1, getRowSubCount(row)));
  return rows.map((row, idx) => {
    const curKey = getGroupKey(row);
    const isGroupStart = idx === 0 || getGroupKey(rows[idx - 1]) !== curKey;
    let groupTotalSubrows = 0;
    if (isGroupStart) {
      for (let j = idx; j < rows.length; j++) {
        if (getGroupKey(rows[j]) === curKey) {
          groupTotalSubrows += counts[j];
        } else {
          break;
        }
      }
    }
    return { isGroupStart, groupTotalSubrows };
  });
}

function computeAreaActionSubrowSpans(
  rows: ExportMatrizRowData[],
  hitos: Array<{
    index: number;
    nombre: string;
    codigo?: string;
    mesLabel?: string;
    isVirtual?: boolean;
  }>,
  year: number,
  isEspecialista: boolean,
  territorioLabel: string
): Array<{ isGroupStart: boolean; groupTotalSubrows: number }> {
  return computeGroupedSubrowSpans(
    rows,
    (row) => buildDirectorSectionSubrows(row, hitos, year, isEspecialista, territorioLabel).length,
    (row) => String(row.areaNombre || row.areaKey || '')
  );
}

function computeAreaNivelSubrowSpans(
  rows: ExportMatrizRowData[],
  hitos: Array<{
    index: number;
    nombre: string;
    codigo?: string;
    mesLabel?: string;
    isVirtual?: boolean;
  }>,
  year: number,
  isEspecialista: boolean,
  territorioLabel: string
): Array<{ isGroupStart: boolean; groupTotalSubrows: number }> {
  return computeGroupedSubrowSpans(
    rows,
    (row) => buildDirectorSectionSubrows(row, hitos, year, isEspecialista, territorioLabel).length,
    getExportAreaNivelKey
  );
}

function writeExcelMergedSingleColBlock(
  ws: ExcelJS.Worksheet,
  col: number,
  startRow: number,
  endRow: number,
  val: string,
  bgHex: string,
  align: 'left' | 'center' | 'right' = 'left',
  vAlign: 'top' | 'middle' | 'bottom' = 'top'
) {
  if (endRow > startRow) {
    ws.mergeCells(startRow, col, endRow, col);
  }
  const cell = ws.getCell(startRow, col);
  cell.value = val;
  styleExcelCell(cell, {
    bgHex,
    textHex: '0F172A',
    size: 9,
    align,
    vAlign,
  });
}

function writeExcelActionColumnsMerge(
  ws: ExcelJS.Worksheet,
  metasEndCol: number,
  startRow: number,
  endRow: number,
  row: ExportMatrizRowData
) {
  [
    { col: metasEndCol + 1, val: row.accionEstrategica || '' },
    { col: metasEndCol + 2, val: row.actividadesOperativas || '' },
    { col: metasEndCol + 3, val: row.cronogramaResponsable || '' },
  ].forEach((tx) => {
    if (endRow > startRow) ws.mergeCells(startRow, tx.col, endRow, tx.col);
    const cell = ws.getCell(startRow, tx.col);
    cell.value = tx.val;
    styleExcelCell(cell, { bgHex: 'FFFFFF', size: 9, vAlign: 'top' });
  });
}

function formatIndicadorText(row: ExportMatrizRowData): string {
  if (row.rowKey === '__UNIFIED_AREAS_INDICADOR__') {
    return row.indicador || 'Sin indicador configurado';
  }
  const header = row.areaNombre.toUpperCase();
  return row.indicador ? `${header}\n${row.indicador}` : `${header}\nSin indicador configurado`;
}

function formatGradoText(row: ExportMatrizRowData): string {
  const base = row.isGradoPromedio ? `${row.gradoText} (Promedio)` : row.gradoText;
  return row.puntajeMaximo !== null && row.puntajeMaximo !== undefined
    ? `${base}\nMáx: ${row.puntajeMaximo}`
    : base;
}

function resolveGradoOnlyLabel(row: ExportMatrizRowData): string {
  if (row.gradoLabel && row.gradoLabel.trim()) return row.gradoLabel.trim();
  const raw = (row.gradoText || '').trim();
  if (row.seccion && raw.endsWith(` ${row.seccion}`)) {
    return raw.slice(0, raw.length - row.seccion.length - 1).trim();
  }
  const match = raw.match(/^(.+?)\s+[A-Za-zÁÉÍÓÚÑ0-9]+$/);
  return match ? match[1].trim() : raw;
}

function formatGradoOnlyText(row: ExportMatrizRowData): string {
  const grado = resolveGradoOnlyLabel(row);
  const base = row.isGradoPromedio ? `${grado} (Promedio)` : grado;
  return row.puntajeMaximo !== null && row.puntajeMaximo !== undefined
    ? `${base}\nMáx: ${row.puntajeMaximo}`
    : base;
}

function resolveDocenteSeccionLabel(row: ExportMatrizRowData): string {
  if (row.seccion && row.seccion.trim()) return row.seccion.trim();
  const raw = (row.gradoText || '').trim();
  const match = raw.match(/^.+?\s+([A-Za-zÁÉÍÓÚÑ0-9]+)$/);
  return match ? match[1] : '—';
}

function formatSeccionWithCounts(
  label: string,
  evaluadosCount?: number,
  rosterTotalCount?: number
): string {
  if (evaluadosCount === undefined && rosterTotalCount === undefined) {
    return label;
  }
  return `${label}\nEvaluados: ${evaluadosCount ?? 0}\nEstudiantes: ${rosterTotalCount ?? 0}`;
}

function formatMetaPctExport(rawPct?: string): string {
  const clean = String(rawPct ?? '').trim().replace(/%$/, '');
  return clean ? `${clean}%` : '';
}

function getDocenteGradoGroupKey(row: ExportMatrizRowData): string {
  return `${row.areaNombre || row.areaKey || ''}__${row.nivelKey || ''}__${resolveGradoOnlyLabel(row)}`;
}

function buildExportBannerMeta(
  payload: ExportMatricesPayload,
  includeRowCount = false
): string {
  return [
    payload.roleLabel ? `Rol: ${payload.roleLabel}` : null,
    payload.institucion || null,
    `Campaña: ${payload.campanaNombre}`,
    `Año: ${payload.year}`,
    includeRowCount ? `Filas: ${payload.rows.length}` : null,
  ]
    .filter(Boolean)
    .join('   |   ');
}

interface DirectorSubrowSpec {
  seccionLabel: string;
  showSeccionCell: boolean;
  seccionRowSpan: number;
  isYear2: boolean;
  isInstitucional: boolean;
  proyLabel: string;
  cells: Array<{ n: string; pct: string }>;
}

function buildDirectorSectionSubrows(
  row: ExportMatrizRowData,
  hitos: Array<{
    index: number;
    nombre: string;
    codigo?: string;
    mesLabel?: string;
    isVirtual?: boolean;
  }>,
  year: number,
  isEspecialista = false,
  territorioLabel = 'UGEL'
): DirectorSubrowSpec[] {
  const gradoLbl = row.gradoLabel || row.gradoText || '';
  const gradoNum = parseInt(gradoLbl, 10);
  const nextGradoSuffix =
    Number.isFinite(gradoNum) && gradoNum > 0 && gradoNum < 6
      ? ` (${gradoNum + 1}°)`
      : '';
  const secciones = isEspecialista ? [] : row.seccionesData || [];
  const secMetas = row.metasDirectorPorSeccion || {};
  const specs: DirectorSubrowSpec[] = [];

  secciones.forEach((sec) => {
    specs.push({
      seccionLabel: formatSeccionWithCounts(
        sec.seccion,
        sec.evaluadosCount,
        sec.rosterTotalCount
      ),
      showSeccionCell: true,
      seccionRowSpan: 2,
      isYear2: false,
      isInstitucional: false,
      proyLabel: `${year} (${gradoLbl})`,
      cells: hitos.map((h) => {
        const st = sec.hitos[h.index];
        return {
          n: st ? String(st.satisfactorioCount ?? 0) : '—',
          pct: st ? `${st.satisfactorioPct ?? 0}%` : '—',
        };
      }),
    });
    specs.push({
      seccionLabel: sec.seccion,
      showSeccionCell: false,
      seccionRowSpan: 0,
      isYear2: true,
      isInstitucional: false,
      proyLabel: `${year + 1}${nextGradoSuffix}`,
      cells: hitos.map((h) => {
        const m = secMetas[sec.seccion]?.[h.index] || {};
        return {
          n: m.cantidad || '',
          pct: formatMetaPctExport(m.porcentaje),
        };
      }),
    });
  });

  specs.push({
    seccionLabel: formatSeccionWithCounts(
      'Proy.',
      row.evaluadosCount,
      row.rosterTotalCount
    ),
    showSeccionCell: !isEspecialista,
    seccionRowSpan: 2,
    isYear2: false,
    isInstitucional: true,
    proyLabel: isEspecialista
      ? `${territorioLabel} ${year} (${gradoLbl})`
      : `Institución al ${year} (${gradoLbl})`,
    cells: hitos.map((h) => {
      const st = row.hitos[h.index];
      return {
        n: st ? String(st.satisfactorioCount ?? 0) : '—',
        pct: st ? `${st.satisfactorioPct ?? 0}%` : '—',
      };
    }),
  });
  specs.push({
    seccionLabel: 'Proy.',
    showSeccionCell: false,
    seccionRowSpan: 0,
    isYear2: true,
    isInstitucional: true,
    proyLabel: isEspecialista
      ? `${territorioLabel} ${year + 1}${nextGradoSuffix}`
      : `Institución al ${year + 1}${nextGradoSuffix}`,
    cells: hitos.map((h) => {
      const m =
        secMetas[INSTITUCIONAL_META_KEY]?.[h.index] ||
        secMetas[LEGACY_INSTITUCIONAL_META_KEY]?.[h.index] ||
        {};
      const autoSum = isEspecialista
        ? 0
        : secciones.reduce((acc, s) => {
            const v = Number(secMetas[s.seccion]?.[h.index]?.cantidad);
            return Number.isFinite(v) && v > 0 ? acc + v : acc;
          }, 0);
      return {
        n: m.cantidad || (autoSum > 0 ? String(autoSum) : ''),
        pct: formatMetaPctExport(m.porcentaje),
      };
    }),
  });

  return specs;
}

const THIN_BORDER = {
  top: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
  left: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
  bottom: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
  right: { style: 'thin' as const, color: { argb: 'FFCBD5E1' } },
};

function styleExcelCell(
  cell: ExcelJS.Cell,
  opts: {
    bgHex?: string;
    textHex?: string;
    bold?: boolean;
    size?: number;
    align?: 'left' | 'center' | 'right';
    vAlign?: 'top' | 'middle' | 'bottom';
  }
) {
  cell.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: `FF${stripHash(opts.bgHex || 'FFFFFF')}` },
  };
  cell.font = {
    name: 'Calibri',
    size: opts.size ?? 10,
    bold: opts.bold ?? false,
    color: { argb: `FF${stripHash(opts.textHex || '0F172A')}` },
  };
  cell.alignment = {
    horizontal: opts.align ?? 'left',
    vertical: opts.vAlign ?? 'middle',
    wrapText: true,
  };
  cell.border = THIN_BORDER;
}

function addExcelBanner(
  ws: ExcelJS.Worksheet,
  totalCols: number,
  payload: ExportMatricesPayload,
  sheetTitle: string
): number {
  const heroBg = resolveTwBgHex(payload.palette.heroGradient, '0F766E');

  ws.mergeCells(1, 1, 1, totalCols);
  const titleCell = ws.getCell(1, 1);
  titleCell.value = `${payload.heroTitle} — ${sheetTitle}`;
  styleExcelCell(titleCell, {
    bgHex: heroBg,
    textHex: 'FFFFFF',
    bold: true,
    size: 13,
    align: 'left',
  });
  ws.getRow(1).height = 28;

  ws.mergeCells(2, 1, 2, totalCols);
  const subCell = ws.getCell(2, 1);
  subCell.value = buildExportBannerMeta(payload, true);
  styleExcelCell(subCell, {
    bgHex: 'F1F5F9',
    textHex: '334155',
    bold: false,
    size: 9,
    align: 'left',
  });
  ws.getRow(2).height = 20;

  return 4;
}

// ---------------------------------------------------------------------------
// 1. EXPORTAR A EXCEL (.xlsx) — 1 HOJA POR PESTAÑA MANTENIENDO ESTILO Y ESTRUCTURA
// ---------------------------------------------------------------------------
export async function exportGestionEstrategicaToExcel(
  rawPayload: ExportMatricesPayload
): Promise<void> {
  const payload: ExportMatricesPayload = {
    ...rawPayload,
    palette: resolvePaletteForExport(rawPayload.palette),
  };
  const ExcelJSMod = await import('exceljs');
  const ExcelJSRuntime = ExcelJSMod.default || ExcelJSMod;
  const workbook = new ExcelJSRuntime.Workbook();
  workbook.creator = 'EVA - Gestión Estratégica';
  workbook.created = new Date();

  const { palette, tabLabels, rows, hitos } = (() => ({
    palette: payload.palette,
    tabLabels: payload.tabLabels,
    rows: payload.rows,
    hitos:
      payload.hitoColumns.length > 0
        ? payload.hitoColumns
        : [{ index: 0, nombre: 'Hito' }],
  }))();

  const usedNames = new Set<string>();
  const heroBg = resolveTwBgHex(palette.heroGradient, '0F766E');

  const initSheet = (name: string) => {
    const ws = workbook.addWorksheet(sanitizeSheetName(name, usedNames), {
      pageSetup: {
        orientation: 'landscape',
        paperSize: 9,
        fitToPage: true,
        fitToWidth: 1,
        fitToHeight: 0,
      },
    });
    ws.views = [{ showGridLines: true }];
    return ws;
  };

  // --- Helper para escribir un árbol de 5 niveles (10 filas en Excel, 3 cols) ---
  const writeExcelTreeBlock = (
    ws: ExcelJS.Worksheet,
    startRow: number,
    startCol: number,
    type: 'problemas' | 'objetivos',
    data: ArbolProblemasData | ArbolObjetivosData,
    colSlots: number = 3
  ) => {
    const tc = type === 'problemas' ? palette.treeProblemas : palette.treeObjetivos;
    const tiers = buildDynamicTreeTiers(type, data, tc, colSlots);

    let curRow = startRow;
    tiers.forEach((tier) => {
      if (tier.merged) {
        const c = tier.cols[0];
        ws.mergeCells(curRow, startCol, curRow, startCol + colSlots - 1);
        const hCell = ws.getCell(curRow, startCol);
        hCell.value = c.label;
        styleExcelCell(hCell, {
          bgHex: c.headerBg,
          textHex: c.headerTxt,
          bold: true,
          size: 9,
          align: 'center',
        });
        ws.getRow(curRow).height = 20;

        ws.mergeCells(curRow + 1, startCol, curRow + 1, startCol + colSlots - 1);
        const bCell = ws.getCell(curRow + 1, startCol);
        bCell.value = c.value;
        styleExcelCell(bCell, {
          bgHex: c.bodyBg,
          textHex: '0F172A',
          size: 9,
          align: 'left',
          vAlign: 'top',
        });
        ws.getRow(curRow + 1).height = 28;
      } else {
        tier.cols.forEach((c, idx) => {
          const hCell = ws.getCell(curRow, startCol + idx);
          hCell.value = c.label;
          styleExcelCell(hCell, {
            bgHex: c.headerBg,
            textHex: c.headerTxt,
            bold: true,
            size: 9,
            align: 'center',
          });
          const bCell = ws.getCell(curRow + 1, startCol + idx);
          bCell.value = c.value;
          styleExcelCell(bCell, {
            bgHex: c.bodyBg,
            textHex: '0F172A',
            size: 9,
            align: 'left',
            vAlign: 'top',
          });
        });
        ws.getRow(curRow).height = 20;
        ws.getRow(curRow + 1).height = 28;
      }
      curRow += 2;
    });
  };

  // =========================================================================
  // HOJA 1: GENERAL (Matriz completa combinada fielmente)
  // =========================================================================
  {
    const ws = initSheet(tabLabels.general);
    const showSeccionColGen = !payload.isEspecialista;
    const proyColsCount =
      (showSeccionColGen ? 3 : 2) +
      hitos.length * 2 +
      (payload.isDocente ? 0 : 3);
    const totalCols = 3 + 3 + 4 + 3 + 3 + proyColsCount;
    let r = addExcelBanner(ws, totalCols, payload, tabLabels.general);

    const colWidths = [
      28, 34, 15, 18, 12, 10, 26, 26, 26, 26, 22, 22, 22, 22, 22, 22,
      ...(showSeccionColGen ? [14, 20, 14] : [24, 14]),
      ...hitos.flatMap(() => [9, 9]),
      ...(payload.isDocente ? [] : [26, 26, 24]),
    ];
    colWidths.forEach((w, i) => {
      ws.getColumn(i + 1).width = w;
    });

    const headerDepth = 3;
    const topHeaders: Array<{ label: string; col: number; span?: number; bg: string; txt: string; vSpan?: number }> = [
      { label: 'OBJETIVO', col: 1, vSpan: headerDepth, bg: resolveTwBgHex(palette.objetivoTh), txt: resolveTwTextHex(palette.objetivoTh) },
      { label: 'INDICADORES', col: 2, vSpan: headerDepth, bg: resolveTwBgHex(palette.indicadoresTh), txt: resolveTwTextHex(palette.indicadoresTh) },
      { label: 'GRADO', col: 3, vSpan: headerDepth, bg: resolveTwBgHex(palette.gradoTh), txt: resolveTwTextHex(palette.gradoTh) },
      { label: `EVALUACIÓN DE CIERRE ${payload.year}`, col: 4, span: 3, bg: resolveTwBgHex(palette.evalHeaderTh), txt: resolveTwTextHex(palette.evalHeaderTh) },
      { label: 'FORTALEZAS', col: 7, vSpan: headerDepth, bg: resolveTwBgHex(palette.fodaFortalezasTh), txt: resolveTwTextHex(palette.fodaFortalezasTh) },
      { label: 'DEBILIDADES', col: 8, vSpan: headerDepth, bg: resolveTwBgHex(palette.fodaDebilidadesTh), txt: resolveTwTextHex(palette.fodaDebilidadesTh) },
      { label: 'AMENAZAS', col: 9, vSpan: headerDepth, bg: resolveTwBgHex(palette.fodaAmenazasTh), txt: resolveTwTextHex(palette.fodaAmenazasTh) },
      { label: 'OPORTUNIDADES', col: 10, vSpan: headerDepth, bg: resolveTwBgHex(palette.fodaOportunidadesTh), txt: resolveTwTextHex(palette.fodaOportunidadesTh) },
      { label: 'ÁRBOL DE PROBLEMAS', col: 11, span: 3, vSpan: headerDepth, bg: resolveTwBgHex(palette.arbolProblemasTh), txt: resolveTwTextHex(palette.arbolProblemasTh) },
      { label: 'ÁRBOL DE OBJETIVOS', col: 14, span: 3, vSpan: headerDepth, bg: resolveTwBgHex(palette.arbolObjetivosTh), txt: resolveTwTextHex(palette.arbolObjetivosTh) },
    ];

    const proyLabelColGen = showSeccionColGen ? 18 : 17;
    const tendColGen = proyLabelColGen + 1;
    const metasStartCol = tendColGen + 1;
    const metasEndCol = metasStartCol + hitos.length * 2 - 1;
    if (showSeccionColGen) {
      topHeaders.push({
        label: 'SECCIÓN',
        col: 17,
        vSpan: headerDepth,
        bg: resolveTwBgHex(palette.proyHeaderTh),
        txt: resolveTwTextHex(palette.proyHeaderTh),
      });
    }
    topHeaders.push(
      {
        label: payload.isDocente
          ? 'PROYECCIÓN POR INSTITUCIÓN Y SECCIÓN'
          : payload.isEspecialista
            ? `PROYECCIÓN POR GRADO / ${(payload.territorioLabel || 'UGEL').toUpperCase()}`
            : 'PROYECCIÓN POR SECCIÓN / INSTITUCIÓN',
        col: proyLabelColGen,
        vSpan: headerDepth,
        bg: resolveTwBgHex(palette.proyHeaderTh),
        txt: resolveTwTextHex(palette.proyHeaderTh),
      },
      {
        label: 'TENDENCIA',
        col: tendColGen,
        vSpan: headerDepth,
        bg: resolveTwBgHex(palette.proyTendenciaTh),
        txt: resolveTwTextHex(palette.proyTendenciaTh),
      },
      {
        label: `METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`,
        col: metasStartCol,
        span: hitos.length * 2,
        bg: resolveTwBgHex(palette.proyMetasHeaderTh),
        txt: resolveTwTextHex(palette.proyMetasHeaderTh),
      }
    );
    if (!payload.isDocente) {
      topHeaders.push(
        { label: 'ACCIÓN ESTRATÉGICA', col: metasEndCol + 1, vSpan: headerDepth, bg: resolveTwBgHex(palette.proyHeaderTh), txt: resolveTwTextHex(palette.proyHeaderTh) },
        { label: 'ACTIVIDADES OPERATIVAS', col: metasEndCol + 2, vSpan: headerDepth, bg: resolveTwBgHex(palette.proyHeaderTh), txt: resolveTwTextHex(palette.proyHeaderTh) },
        { label: 'CRONOGRAMA / RESPONSABLE', col: metasEndCol + 3, vSpan: headerDepth, bg: resolveTwBgHex(palette.proyHeaderTh), txt: resolveTwTextHex(palette.proyHeaderTh) }
      );
    }

    topHeaders.forEach((h) => {
      const endCol = h.col + (h.span || 1) - 1;
      const endRow = r + (h.vSpan || 1) - 1;
      if (endCol > h.col || endRow > r) {
        ws.mergeCells(r, h.col, endRow, endCol);
      }
      const cell = ws.getCell(r, h.col);
      cell.value = h.label;
      styleExcelCell(cell, { bgHex: h.bg, textHex: h.txt, bold: true, size: 9, align: 'center' });
    });

    // Subcabeceras Eval Cierre
    const evalSubLabels = ['NIVEL', 'CANTIDAD', '%'];
    evalSubLabels.forEach((lbl, idx) => {
      ws.mergeCells(r + 1, 4 + idx, r + 2, 4 + idx);
      const cell = ws.getCell(r + 1, 4 + idx);
      cell.value = lbl;
      styleExcelCell(cell, {
        bgHex: resolveTwBgHex(palette.evalSubTh),
        textHex: resolveTwTextHex(palette.evalSubTh),
        bold: true,
        size: 8,
        align: 'center',
      });
    });

    hitos.forEach((h, idx) => {
      const st = getHitoStageColorTheme(idx);
      const c = metasStartCol + idx * 2;
      ws.mergeCells(r + 1, c, r + 1, c + 1);
      const hCell = ws.getCell(r + 1, c);
      hCell.value = h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre;
      styleExcelCell(hCell, {
        bgHex: st.headerBgHex,
        textHex: st.headerTextHex,
        bold: true,
        size: 8,
        align: 'center',
      });

      const nCell = ws.getCell(r + 2, c);
      nCell.value = 'N°';
      styleExcelCell(nCell, {
        bgHex: st.subHeaderBgHex,
        textHex: st.subHeaderTextHex,
        bold: true,
        size: 8,
        align: 'center',
      });
      const pCell = ws.getCell(r + 2, c + 1);
      pCell.value = '%';
      styleExcelCell(pCell, {
        bgHex: st.subHeaderBgHex,
        textHex: st.subHeaderTextHex,
        bold: true,
        size: 8,
        align: 'center',
      });
    });

    r += headerDepth;

    const isUnifiedDiagnostico = Boolean(payload.unifiedFodaDiagnostico) && rows.length > 0;
    const isUnifiedFodaPorArea = Boolean(payload.unifiedFodaPorArea);
    const isUnifiedFodaGlobal = isUnifiedDiagnostico && !isUnifiedFodaPorArea;
    const isUnifiedAccionPorAreaExcelGeneral =
      Boolean(payload.unifiedAccionPorArea) && !payload.isDocente;
    const isUnifiedAccionExcelGeneral =
      isUnifiedAccionPorAreaExcelGeneral ||
      (Boolean(payload.unifiedAccionPorNivelArea) &&
        !payload.isDocente &&
        !payload.isEspecialista);
    const isUnifiedObjetivoGlobal = Boolean(payload.unifiedObjetivoGlobal);
    const isUnifiedObjetivoExcelGeneral =
      isUnifiedObjetivoGlobal || Boolean(payload.unifiedObjetivoPorArea);
    const isUnifiedIndicadorExcelGeneral = payload.unifiedIndicadorPorArea ?? true;
    const generalFirstDataRow = r;
    let generalLastDataRow = r - 1;
    let genObjGroupStartRow = r;
    let genObjGroupEndRow = r - 1;
    let genObjGroupLeader: ExportMatrizRowData | null = null;
    let genObjGroupKey = '';
    const genIndTracker = createExcelColMergeTracker(
      ws,
      2,
      resolveTwBgHex(palette.indicadoresTd),
      formatIndicadorText
    );
    const genFodaTrackers = isUnifiedFodaPorArea
      ? [
          createExcelColMergeTracker(ws, 7, resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF'), (row) => row.fortalezas || ''),
          createExcelColMergeTracker(ws, 8, resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF'), (row) => row.debilidades || ''),
          createExcelColMergeTracker(ws, 9, resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF'), (row) => row.amenazas || ''),
          createExcelColMergeTracker(ws, 10, resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF'), (row) => row.oportunidades || ''),
        ]
      : [];
    let genActionGroupStartRow = r;
    let genActionGroupEndRow = r - 1;
    let genActionGroupLeader: ExportMatrizRowData | null = null;
    let genActionGroupKey = '';

    rows.forEach((row, rowIdx) => {
      const dirSubrows = !payload.isDocente
        ? buildDirectorSectionSubrows(
            row,
            hitos,
            payload.year,
            Boolean(payload.isEspecialista),
            payload.territorioLabel || 'UGEL'
          )
        : [];
      const rowHeightSpan = payload.isDocente
        ? 10
        : Math.max(10, dirSubrows.length);
      const startRow = r;
      const endRow = r + rowHeightSpan - 1;
      generalLastDataRow = endRow;

      const fixedCols: Array<{ col: number; val: string; bg: string; align?: 'left' | 'center' }> = [
        ...(isUnifiedObjetivoExcelGeneral
          ? []
          : [{ col: 1, val: row.objetivo || '', bg: resolveTwBgHex(palette.objetivoTd) }]),
        ...(isUnifiedIndicadorExcelGeneral
          ? []
          : [{ col: 2, val: formatIndicadorText(row), bg: resolveTwBgHex(palette.indicadoresTd) }]),
        {
          col: 3,
          val: payload.isDocente ? formatGradoOnlyText(row) : formatGradoText(row),
          bg: resolveTwBgHex(palette.gradoTd),
          align: 'center',
        },
        ...(isUnifiedDiagnostico || isUnifiedFodaPorArea
          ? []
          : [
              { col: 7, val: row.fortalezas || '', bg: resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF') },
              { col: 8, val: row.debilidades || '', bg: resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF') },
              { col: 9, val: row.amenazas || '', bg: resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF') },
              { col: 10, val: row.oportunidades || '', bg: resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF') },
            ]),
      ];
      fixedCols.forEach((fc) => {
        ws.mergeCells(startRow, fc.col, endRow, fc.col);
        const cell = ws.getCell(startRow, fc.col);
        cell.value = fc.val;
        styleExcelCell(cell, { bgHex: fc.bg, textHex: '0F172A', size: 9, align: fc.align || 'left', vAlign: 'top' });
      });

      if (isUnifiedObjetivoExcelGeneral) {
        const curObjKey = isUnifiedObjetivoGlobal
          ? '__GLOBAL__'
          : String(row.areaNombre || row.areaKey || '');
        if (!genObjGroupLeader) {
          genObjGroupLeader = row;
          genObjGroupKey = curObjKey;
          genObjGroupStartRow = startRow;
          genObjGroupEndRow = endRow;
        } else if (curObjKey === genObjGroupKey) {
          genObjGroupEndRow = endRow;
        } else {
          writeExcelMergedSingleColBlock(
            ws,
            1,
            genObjGroupStartRow,
            genObjGroupEndRow,
            genObjGroupLeader.objetivo || '',
            resolveTwBgHex(palette.objetivoTd)
          );
          genObjGroupLeader = row;
          genObjGroupKey = curObjKey;
          genObjGroupStartRow = startRow;
          genObjGroupEndRow = endRow;
        }
        if (rowIdx === rows.length - 1 && genObjGroupLeader) {
          writeExcelMergedSingleColBlock(
            ws,
            1,
            genObjGroupStartRow,
            genObjGroupEndRow,
            genObjGroupLeader.objetivo || '',
            resolveTwBgHex(palette.objetivoTd)
          );
        }
      }

      if (isUnifiedIndicadorExcelGeneral) {
        genIndTracker.push(
          row,
          String(row.areaNombre || row.areaKey || ''),
          startRow,
          endRow,
          rowIdx === rows.length - 1
        );
      }

      if (isUnifiedFodaPorArea) {
        const fodaAreaKey = String(row.areaNombre || row.areaKey || '');
        genFodaTrackers.forEach((tracker) =>
          tracker.push(row, fodaAreaKey, startRow, endRow, rowIdx === rows.length - 1)
        );
      }

      // Evaluación de cierre niveles distribuidos proporcionalmente en las 10 filas
      const lvls = row.levels.length > 0 ? row.levels : [{ nivel: 'Sin datos', count: 0, percentage: 0, bgHex: '#F1F5F9', textHex: '#0F172A' }];
      const step = Math.floor(rowHeightSpan / lvls.length);
      lvls.forEach((lvl, idx) => {
        const lStart = startRow + idx * step;
        const lEnd = idx === lvls.length - 1 ? endRow : lStart + step - 1;
        ws.mergeCells(lStart, 4, lEnd, 4);
        ws.mergeCells(lStart, 5, lEnd, 5);
        ws.mergeCells(lStart, 6, lEnd, 6);

        const c1 = ws.getCell(lStart, 4);
        c1.value = lvl.nivel;
        styleExcelCell(c1, { bgHex: lvl.bgHex, textHex: lvl.textHex, bold: true, size: 9, align: 'left' });

        const c2 = ws.getCell(lStart, 5);
        c2.value = lvl.count;
        styleExcelCell(c2, { bgHex: 'FFFFFF', textHex: '0F172A', bold: true, size: 9, align: 'center' });

        const c3 = ws.getCell(lStart, 6);
        c3.value = `${lvl.percentage}%`;
        styleExcelCell(c3, { bgHex: 'FFFFFF', textHex: '334155', bold: true, size: 9, align: 'center' });
      });

      // Árboles completos (cols 11..13 y 14..16)
      if (!isUnifiedDiagnostico) {
        writeExcelTreeBlock(ws, startRow, 11, 'problemas', row.arbolProblemas);
        writeExcelTreeBlock(ws, startRow, 14, 'objetivos', row.arbolObjetivos);
      }

      // Proyección y Tendencia
      if (payload.isDocente) {
        // Col 17: Sección
        ws.mergeCells(startRow, 17, endRow, 17);
        const secCell = ws.getCell(startRow, 17);
        secCell.value = formatSeccionWithCounts(
          resolveDocenteSeccionLabel(row),
          row.evaluadosCount,
          row.rosterTotalCount
        );
        styleExcelCell(secCell, {
          bgHex: resolveTwBgHex(palette.proyYear1Bg),
          bold: true,
          size: 9,
          align: 'center',
        });

        // Col 18: Proyección (año vigente, próximo año y relleno de actividades)
        const y1Cell = ws.getCell(startRow, 18);
        y1Cell.value = payload.year;
        styleExcelCell(y1Cell, { bgHex: resolveTwBgHex(palette.proyYear1Bg), bold: true, size: 9 });

        const y2Cell = ws.getCell(startRow + 1, 18);
        y2Cell.value = payload.year + 1;
        styleExcelCell(y2Cell, {
          bgHex: resolveTwBgHex(palette.proyYear2Bg),
          textHex: resolveTwTextHex(palette.proyYear2Text),
          bold: true,
          size: 9,
        });

        ws.mergeCells(startRow + 2, 18, endRow, 18);
        const fillerCell = ws.getCell(startRow + 2, 18);
        fillerCell.value = '';
        styleExcelCell(fillerCell, {
          bgHex: resolveTwBgHex(palette.proyActividadesBg),
          size: 8,
        });

        // Col 19: Tendencia
        ws.mergeCells(startRow, tendColGen, endRow, tendColGen);
        const tendCell = ws.getCell(startRow, tendColGen);
        tendCell.value = formatTendencia(row.tendenciaDelta);
        styleExcelCell(tendCell, {
          bgHex: resolveTwBgHex(palette.proyTendenciaTd),
          bold: true,
          size: 9,
          align: 'center',
        });

        // Col 20..: Metas y Actividades
        hitos.forEach((h, idx) => {
          const st = getHitoStageColorTheme(idx);
          const stat = row.hitos[h.index];
          const cN = ws.getCell(startRow, metasStartCol + idx * 2);
          cN.value = stat ? stat.satisfactorioCount ?? 0 : '—';
          styleExcelCell(cN, { bgHex: st.bodyTintHex, bold: true, size: 9, align: 'center' });
          const cP = ws.getCell(startRow, metasStartCol + 1 + idx * 2);
          cP.value = stat ? `${stat.satisfactorioPct ?? 0}%` : '—';
          styleExcelCell(cP, { bgHex: st.bodyTintHex, bold: true, size: 9, align: 'center' });
        });

        hitos.forEach((h, idx) => {
          const st = getHitoStageColorTheme(idx);
          const m = row.metasProximoAnio[h.index] || {};
          const cN = ws.getCell(startRow + 1, metasStartCol + idx * 2);
          cN.value = m.cantidad || '';
          styleExcelCell(cN, { bgHex: st.bodyTintHex, bold: true, size: 9, align: 'center' });
          const cP = ws.getCell(startRow + 1, metasStartCol + 1 + idx * 2);
          cP.value = formatMetaPctExport(m.porcentaje);
          styleExcelCell(cP, { bgHex: st.bodyTintHex, bold: true, size: 9, align: 'center' });
        });

        ws.mergeCells(startRow + 2, metasStartCol, startRow + 2, metasEndCol);
        const actLbl = ws.getCell(startRow + 2, metasStartCol);
        actLbl.value = `ACTIVIDADES A IMPLEMENTAR PARA INCREMENTAR EL NIVEL SATISFACTORIO EL AÑO ${payload.year + 1}:`;
        styleExcelCell(actLbl, {
          bgHex: resolveTwBgHex(palette.proyActividadesBg),
          bold: true,
          size: 8,
        });
        ws.mergeCells(startRow + 3, metasStartCol, endRow, metasEndCol);
        const actVal = ws.getCell(startRow + 3, metasStartCol);
        actVal.value = row.actividadesProximoAnio || '';
        styleExcelCell(actVal, { bgHex: 'FFFFFF', size: 9, vAlign: 'top' });
      } else {
        dirSubrows.forEach((sub, sIdx) => {
          const curR = startRow + sIdx;
          if (showSeccionColGen && sub.showSeccionCell) {
            ws.mergeCells(curR, 17, curR + sub.seccionRowSpan - 1, 17);
            const cSec = ws.getCell(curR, 17);
            cSec.value = sub.seccionLabel;
            styleExcelCell(cSec, {
              bgHex: sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : resolveTwBgHex(palette.proyYear1Bg),
              bold: true,
              size: 9,
              align: 'center',
            });
          }
          const cLbl = ws.getCell(curR, proyLabelColGen);
          cLbl.value = sub.proyLabel;
          styleExcelCell(cLbl, {
            bgHex: sub.isYear2 || sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : resolveTwBgHex(palette.proyYear1Bg),
            textHex: sub.isYear2 ? resolveTwTextHex(palette.proyYear2Text) : '0F172A',
            bold: true,
            size: 8,
          });
          sub.cells.forEach((cellVal, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            const cN = ws.getCell(curR, metasStartCol + hIdx * 2);
            cN.value = cellVal.n;
            styleExcelCell(cN, { bgHex: st.bodyTintHex, bold: true, size: 9, align: 'center' });
            const cP = ws.getCell(curR, metasStartCol + 1 + hIdx * 2);
            cP.value = cellVal.pct;
            styleExcelCell(cP, { bgHex: st.bodyTintHex, bold: true, size: 9, align: 'center' });
          });
        });

        ws.mergeCells(startRow, tendColGen, endRow, tendColGen);
        const tendCell = ws.getCell(startRow, tendColGen);
        tendCell.value = formatTendencia(row.tendenciaDelta);
        styleExcelCell(tendCell, { bgHex: resolveTwBgHex(palette.proyTendenciaTd), bold: true, size: 9, align: 'center' });
        if (isUnifiedAccionExcelGeneral) {
          const curGroupKey = isUnifiedAccionPorAreaExcelGeneral
            ? String(row.areaNombre || row.areaKey || '')
            : getExportAreaNivelKey(row);
          if (!genActionGroupLeader) {
            genActionGroupLeader = row;
            genActionGroupKey = curGroupKey;
            genActionGroupStartRow = startRow;
            genActionGroupEndRow = endRow;
          } else if (curGroupKey === genActionGroupKey) {
            genActionGroupEndRow = endRow;
          } else {
            writeExcelActionColumnsMerge(
              ws,
              metasEndCol,
              genActionGroupStartRow,
              genActionGroupEndRow,
              genActionGroupLeader
            );
            genActionGroupLeader = row;
            genActionGroupKey = curGroupKey;
            genActionGroupStartRow = startRow;
            genActionGroupEndRow = endRow;
          }
          if (rowIdx === rows.length - 1 && genActionGroupLeader) {
            writeExcelActionColumnsMerge(
              ws,
              metasEndCol,
              genActionGroupStartRow,
              genActionGroupEndRow,
              genActionGroupLeader
            );
          }
        } else {
          writeExcelActionColumnsMerge(ws, metasEndCol, startRow, endRow, row);
        }
      }

      r = endRow + 1;
    });

    if (isUnifiedDiagnostico && generalLastDataRow >= generalFirstDataRow) {
      const firstRow = rows[0];
      if (isUnifiedFodaGlobal) {
        const fodaUnifiedCols: Array<{ col: number; val: string; bg: string }> = [
          { col: 7, val: firstRow.fortalezas || '', bg: resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF') },
          { col: 8, val: firstRow.debilidades || '', bg: resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF') },
          { col: 9, val: firstRow.amenazas || '', bg: resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF') },
          { col: 10, val: firstRow.oportunidades || '', bg: resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF') },
        ];
        fodaUnifiedCols.forEach((fc) => {
          ws.mergeCells(generalFirstDataRow, fc.col, generalLastDataRow, fc.col);
          const cell = ws.getCell(generalFirstDataRow, fc.col);
          cell.value = fc.val;
          styleExcelCell(cell, { bgHex: fc.bg, textHex: '0F172A', size: 9, align: 'left', vAlign: 'top' });
        });
      }

      writeExcelTreeBlock(ws, generalFirstDataRow, 11, 'problemas', firstRow.arbolProblemas);
      writeExcelTreeBlock(ws, generalFirstDataRow, 14, 'objetivos', firstRow.arbolObjetivos);
      if (generalLastDataRow > generalFirstDataRow + 9) {
        [11, 14].forEach((treeStartCol) => {
          ws.mergeCells(
            generalFirstDataRow + 10,
            treeStartCol,
            generalLastDataRow,
            treeStartCol + 2
          );
          const filler = ws.getCell(generalFirstDataRow + 10, treeStartCol);
          filler.value = '';
          styleExcelCell(filler, { bgHex: 'F8FAFC', size: 8 });
        });
      }
    }
  }

  // =========================================================================
  // HOJA 2: EVALUACIÓN DE CIERRE
  // =========================================================================
  {
    const ws = initSheet(tabLabels['evaluacion-cierre']);
    let r = addExcelBanner(ws, 5, payload, tabLabels['evaluacion-cierre']);
    [42, 16, 22, 18, 12].forEach((w, i) => (ws.getColumn(i + 1).width = w));

    ws.mergeCells(r, 1, r + 1, 1);
    ws.mergeCells(r, 2, r + 1, 2);
    ws.mergeCells(r, 3, r, 5);

    const hInd = ws.getCell(r, 1);
    hInd.value = 'INDICADORES';
    styleExcelCell(hInd, { bgHex: resolveTwBgHex(palette.indicadoresTh), textHex: resolveTwTextHex(palette.indicadoresTh), bold: true, align: 'center' });

    const hGrado = ws.getCell(r, 2);
    hGrado.value = 'GRADO';
    styleExcelCell(hGrado, { bgHex: resolveTwBgHex(palette.gradoTh), textHex: resolveTwTextHex(palette.gradoTh), bold: true, align: 'center' });

    const hEval = ws.getCell(r, 3);
    hEval.value = `EVALUACIÓN DE CIERRE ${payload.year}`;
    styleExcelCell(hEval, { bgHex: resolveTwBgHex(palette.evalHeaderTh), textHex: resolveTwTextHex(palette.evalHeaderTh), bold: true, align: 'center' });

    ['NIVEL', 'CANTIDAD DE ESTUDIANTES', '%'].forEach((lbl, idx) => {
      const c = ws.getCell(r + 1, 3 + idx);
      c.value = lbl;
      styleExcelCell(c, { bgHex: resolveTwBgHex(palette.evalSubTh), textHex: resolveTwTextHex(palette.evalSubTh), bold: true, size: 9, align: 'center' });
    });
    r += 2;

    const isUnifiedIndExcelEval = payload.unifiedIndicadorPorArea ?? true;
    const evalIndTracker = createExcelColMergeTracker(
      ws,
      1,
      resolveTwBgHex(palette.indicadoresTd),
      formatIndicadorText
    );
    rows.forEach((row, rowIdx) => {
      const lvls = row.levels.length > 0 ? row.levels : [{ nivel: 'Sin datos', count: 0, percentage: 0, bgHex: '#F1F5F9', textHex: '#0F172A' }];
      const startRow = r;
      const endRow = r + lvls.length - 1;
      if (isUnifiedIndExcelEval) {
        evalIndTracker.push(
          row,
          String(row.areaNombre || row.areaKey || ''),
          startRow,
          endRow,
          rowIdx === rows.length - 1
        );
      } else {
        if (endRow > startRow) ws.mergeCells(startRow, 1, endRow, 1);
        const cInd = ws.getCell(startRow, 1);
        cInd.value = formatIndicadorText(row);
        styleExcelCell(cInd, { bgHex: resolveTwBgHex(palette.indicadoresTd), size: 9 });
      }
      if (endRow > startRow) {
        ws.mergeCells(startRow, 2, endRow, 2);
      }

      const cGrado = ws.getCell(startRow, 2);
      cGrado.value = formatGradoText(row);
      styleExcelCell(cGrado, { bgHex: resolveTwBgHex(palette.gradoTd), bold: true, size: 9, align: 'center' });

      lvls.forEach((lvl, idx) => {
        const cur = startRow + idx;
        ws.getRow(cur).height = 24;
        const cL = ws.getCell(cur, 3);
        cL.value = lvl.nivel;
        styleExcelCell(cL, { bgHex: lvl.bgHex, textHex: lvl.textHex, bold: true, size: 9 });
        const cC = ws.getCell(cur, 4);
        cC.value = lvl.count;
        styleExcelCell(cC, { bgHex: 'FFFFFF', bold: true, size: 9, align: 'center' });
        const cP = ws.getCell(cur, 5);
        cP.value = `${lvl.percentage}%`;
        styleExcelCell(cP, { bgHex: 'FFFFFF', bold: true, size: 9, align: 'center' });
      });
      r = endRow + 1;
    });
  }

  // =========================================================================
  // HOJA 3: MATRIZ FODA
  // =========================================================================
  {
    const ws = initSheet(tabLabels.foda);
    let r = addExcelBanner(ws, 6, payload, tabLabels.foda);
    [40, 16, 30, 30, 30, 30].forEach((w, i) => (ws.getColumn(i + 1).width = w));

    const headers = [
      { label: 'INDICADORES', bg: resolveTwBgHex(palette.indicadoresTh), txt: resolveTwTextHex(palette.indicadoresTh) },
      { label: 'GRADO', bg: resolveTwBgHex(palette.gradoTh), txt: resolveTwTextHex(palette.gradoTh) },
      { label: 'FORTALEZAS', bg: resolveTwBgHex(palette.fodaFortalezasTh), txt: resolveTwTextHex(palette.fodaFortalezasTh) },
      { label: 'DEBILIDADES', bg: resolveTwBgHex(palette.fodaDebilidadesTh), txt: resolveTwTextHex(palette.fodaDebilidadesTh) },
      { label: 'AMENAZAS', bg: resolveTwBgHex(palette.fodaAmenazasTh), txt: resolveTwTextHex(palette.fodaAmenazasTh) },
      { label: 'OPORTUNIDADES', bg: resolveTwBgHex(palette.fodaOportunidadesTh), txt: resolveTwTextHex(palette.fodaOportunidadesTh) },
    ];
    ws.getRow(r).height = 26;
    headers.forEach((h, idx) => {
      const c = ws.getCell(r, idx + 1);
      c.value = h.label;
      styleExcelCell(c, { bgHex: h.bg, textHex: h.txt, bold: true, size: 9, align: 'center' });
    });
    r += 1;

    const isFodaUnifiedGlobal =
      Boolean(payload.unifiedFodaDiagnostico) && !payload.unifiedFodaPorArea;
    const fodaExportRows =
      payload.unifiedFodaDiagnostico || payload.unifiedFodaPorArea
        ? buildUnifiedAreaRowsForFoda(rows)
        : rows;
    const fodaDataStartRow = r;
    fodaExportRows.forEach((row) => {
      ws.getRow(r).height = 68;
      const vals = [
        { v: formatIndicadorText(row), bg: resolveTwBgHex(palette.indicadoresTd), align: 'left' as const },
        { v: formatGradoText(row), bg: resolveTwBgHex(palette.gradoTd), align: 'center' as const },
        ...(isFodaUnifiedGlobal
          ? []
          : [
              { v: row.fortalezas || '', bg: resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF'), align: 'left' as const },
              { v: row.debilidades || '', bg: resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF'), align: 'left' as const },
              { v: row.amenazas || '', bg: resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF'), align: 'left' as const },
              { v: row.oportunidades || '', bg: resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF'), align: 'left' as const },
            ]),
      ];
      vals.forEach((item, idx) => {
        const c = ws.getCell(r, idx + 1);
        c.value = item.v;
        styleExcelCell(c, { bgHex: item.bg, size: 9, align: item.align, vAlign: 'top' });
      });
      r += 1;
    });
    if (isFodaUnifiedGlobal && fodaExportRows.length > 0) {
      const firstRow = fodaExportRows[0];
      const fodaDataEndRow = r - 1;
      [
        { col: 3, val: firstRow.fortalezas || '', bg: resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF') },
        { col: 4, val: firstRow.debilidades || '', bg: resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF') },
        { col: 5, val: firstRow.amenazas || '', bg: resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF') },
        { col: 6, val: firstRow.oportunidades || '', bg: resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF') },
      ].forEach((fc) => {
        writeExcelMergedSingleColBlock(ws, fc.col, fodaDataStartRow, fodaDataEndRow, fc.val, fc.bg);
      });
    }
  }

  // =========================================================================
  // HOJAS 4 y 5: ÁRBOL DE PROBLEMAS y ÁRBOL DE OBJETIVOS
  // =========================================================================
  (['problemas', 'objetivos'] as const).forEach((treeType) => {
    const label = treeType === 'problemas' ? tabLabels['arbol-problemas'] : tabLabels['arbol-objetivos'];
    const treeTh = treeType === 'problemas' ? palette.arbolProblemasTh : palette.arbolObjetivosTh;
    const ws = initSheet(label);
    const treeExportRows = payload.unifiedFodaDiagnostico
      ? buildUnifiedDiagnosticoRows(rows)
      : rows;
    const treeCols = resolveMaxTreeColsForRows(treeExportRows, treeType);
    let r = addExcelBanner(ws, 2 + treeCols, payload, label);
    [38, 16, ...Array.from({ length: treeCols }, () => 28)].forEach(
      (w, i) => (ws.getColumn(i + 1).width = w)
    );

    ws.getRow(r).height = 26;
    const c1 = ws.getCell(r, 1);
    c1.value = 'INDICADORES';
    styleExcelCell(c1, { bgHex: resolveTwBgHex(palette.indicadoresTh), textHex: resolveTwTextHex(palette.indicadoresTh), bold: true, align: 'center' });

    const c2 = ws.getCell(r, 2);
    c2.value = 'GRADO';
    styleExcelCell(c2, { bgHex: resolveTwBgHex(palette.gradoTh), textHex: resolveTwTextHex(palette.gradoTh), bold: true, align: 'center' });

    ws.mergeCells(r, 3, r, 2 + treeCols);
    const c3 = ws.getCell(r, 3);
    c3.value = label.toUpperCase();
    styleExcelCell(c3, { bgHex: resolveTwBgHex(treeTh), textHex: resolveTwTextHex(treeTh), bold: true, align: 'center' });
    r += 1;

    treeExportRows.forEach((row) => {
      const startRow = r;
      const endRow = r + 9;
      ws.mergeCells(startRow, 1, endRow, 1);
      ws.mergeCells(startRow, 2, endRow, 2);

      const cellInd = ws.getCell(startRow, 1);
      cellInd.value = formatIndicadorText(row);
      styleExcelCell(cellInd, { bgHex: resolveTwBgHex(palette.indicadoresTd), size: 9 });

      const cellGrado = ws.getCell(startRow, 2);
      cellGrado.value = formatGradoText(row);
      styleExcelCell(cellGrado, { bgHex: resolveTwBgHex(palette.gradoTd), bold: true, size: 9, align: 'center' });

      writeExcelTreeBlock(
        ws,
        startRow,
        3,
        treeType,
        treeType === 'problemas' ? row.arbolProblemas : row.arbolObjetivos,
        treeCols
      );
      r = endRow + 1;
    });
  });

  // =========================================================================
  // HOJA EXTRA (ESPECIALISTA): MATRIZ CAME PUENTE
  // =========================================================================
  if (payload.isEspecialista) {
    const cameLabel = tabLabels['matriz-came'] || 'Matriz CAME';
    const ws = initSheet(cameLabel);
    let r = addExcelBanner(ws, 6, payload, cameLabel);
    [34, 14, 16, 36, 32, 32].forEach((w, i) => (ws.getColumn(i + 1).width = w));

    ws.getRow(r).height = 26;
    [
      { label: 'INDICADORES', bg: resolveTwBgHex(palette.indicadoresTh), txt: resolveTwTextHex(palette.indicadoresTh) },
      { label: 'GRADO', bg: resolveTwBgHex(palette.gradoTh), txt: resolveTwTextHex(palette.gradoTh) },
      { label: 'EJE CAME', bg: resolveTwBgHex(palette.matrizCameTh), txt: resolveTwTextHex(palette.matrizCameTh) },
      { label: 'INSUMOS QUE ARTICULA', bg: resolveTwBgHex(palette.matrizCameTh), txt: resolveTwTextHex(palette.matrizCameTh) },
      { label: 'ESTRATEGIAS INSTITUCIONALES', bg: resolveTwBgHex(palette.matrizCameTh), txt: resolveTwTextHex(palette.matrizCameTh) },
      { label: 'ACCIÓN ESTRATÉGICA', bg: resolveTwBgHex(palette.matrizCameTh), txt: resolveTwTextHex(palette.matrizCameTh) },
    ].forEach((h, idx) => {
      const c = ws.getCell(r, idx + 1);
      c.value = h.label;
      styleExcelCell(c, { bgHex: h.bg, textHex: h.txt, bold: true, size: 9, align: 'center' });
    });
    r += 1;

    const cameExportRows = payload.unifiedMatrizCame
      ? buildUnifiedDiagnosticoRows(rows)
      : rows;
    cameExportRows.forEach((row) => {
      const startRow = r;
      const endRow = r + 3;
      ws.mergeCells(startRow, 1, endRow, 1);
      ws.mergeCells(startRow, 2, endRow, 2);

      const cInd = ws.getCell(startRow, 1);
      cInd.value = formatIndicadorText(row);
      styleExcelCell(cInd, { bgHex: resolveTwBgHex(palette.indicadoresTd), size: 9 });

      const cGrado = ws.getCell(startRow, 2);
      cGrado.value = formatGradoText(row);
      styleExcelCell(cGrado, { bgHex: resolveTwBgHex(palette.gradoTd), bold: true, size: 9, align: 'center' });

      CAME_AXES.forEach((ax, axIdx) => {
        const curR = startRow + axIdx;
        ws.getRow(curR).height = 54;
        const axBg = resolveTwBgHex(ax.rowBgClass);
        const axTxt = resolveTwTextHex(ax.badgeTextClass);
        const insumos = buildCameAxisInsumos(ax.key, row);
        const insumosText = [
          ax.guiaLabel,
          ...insumos.map((it) => `• ${it.label}: ${it.text}`),
        ].join('\n');
        const cameVal = row.matrizCame?.[ax.key] || {};

        const cEje = ws.getCell(curR, 3);
        cEje.value = ax.ejeLabel;
        styleExcelCell(cEje, { bgHex: axBg, textHex: axTxt, bold: true, size: 9, align: 'center' });

        const cIns = ws.getCell(curR, 4);
        cIns.value = insumosText;
        styleExcelCell(cIns, { bgHex: axBg, textHex: '0F172A', size: 8, vAlign: 'top' });

        const cEst = ws.getCell(curR, 5);
        cEst.value = cameVal.estrategias || '';
        styleExcelCell(cEst, { bgHex: 'FFFFFF', size: 9, vAlign: 'top' });

        const cAcc = ws.getCell(curR, 6);
        cAcc.value = cameVal.accion || '';
        styleExcelCell(cAcc, { bgHex: 'FFFFFF', size: 9, vAlign: 'top' });
      });

      r = endRow + 1;
    });
  }

  // =========================================================================
  // HOJA 6: HITOS Y PROYECCIÓN
  // =========================================================================
  {
    const ws = initSheet(tabLabels.proyeccion);
    const showSeccionColProy = !payload.isEspecialista;
    const totalCols =
      3 +
      (showSeccionColProy ? 3 : 2) +
      hitos.length * 2 +
      (payload.isDocente ? 0 : 3);
    let r = addExcelBanner(ws, totalCols, payload, tabLabels.proyeccion);
    const widths = [
      28,
      34,
      14,
      ...(showSeccionColProy ? [14, 20, 14] : [24, 14]),
      ...hitos.flatMap(() => [9, 9]),
      ...(payload.isDocente ? [] : [26, 26, 24]),
    ];
    widths.forEach((w, i) => (ws.getColumn(i + 1).width = w));

    const depth = 3;
    ws.mergeCells(r, 1, r + 2, 1);
    ws.mergeCells(r, 2, r + 2, 2);
    ws.mergeCells(r, 3, r + 2, 3);

    const hObj = ws.getCell(r, 1);
    hObj.value = 'OBJETIVO';
    styleExcelCell(hObj, { bgHex: resolveTwBgHex(palette.objetivoTh), textHex: resolveTwTextHex(palette.objetivoTh), bold: true, align: 'center' });

    const hInd = ws.getCell(r, 2);
    hInd.value = 'INDICADORES';
    styleExcelCell(hInd, { bgHex: resolveTwBgHex(palette.indicadoresTh), textHex: resolveTwTextHex(palette.indicadoresTh), bold: true, align: 'center' });

    const hGrado = ws.getCell(r, 3);
    hGrado.value = 'GRADO';
    styleExcelCell(hGrado, { bgHex: resolveTwBgHex(palette.gradoTh), textHex: resolveTwTextHex(palette.gradoTh), bold: true, align: 'center' });

    const proyLabelColProy = showSeccionColProy ? 5 : 4;
    const tendColProy = proyLabelColProy + 1;
    const metasStartColProy = tendColProy + 1;
    const metasEndColProy = metasStartColProy + hitos.length * 2 - 1;

    if (showSeccionColProy) {
      ws.mergeCells(r, 4, r + 2, 4);
      const hSec = ws.getCell(r, 4);
      hSec.value = 'SECCIÓN';
      styleExcelCell(hSec, { bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, size: 9, align: 'center' });
    }
    ws.mergeCells(r, proyLabelColProy, r + 2, proyLabelColProy);
    ws.mergeCells(r, tendColProy, r + 2, tendColProy);
    ws.mergeCells(r, metasStartColProy, r, metasEndColProy);

    const hProy = ws.getCell(r, proyLabelColProy);
    hProy.value = payload.isDocente
      ? 'PROYECCIÓN POR INSTITUCIÓN Y SECCIÓN'
      : payload.isEspecialista
        ? `PROYECCIÓN POR GRADO / ${(payload.territorioLabel || 'UGEL').toUpperCase()}`
        : 'PROYECCIÓN POR SECCIÓN / INSTITUCIÓN';
    styleExcelCell(hProy, { bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, size: 9, align: 'center' });

    const hTend = ws.getCell(r, tendColProy);
    hTend.value = 'TENDENCIA';
    styleExcelCell(hTend, { bgHex: resolveTwBgHex(palette.proyTendenciaTh), textHex: resolveTwTextHex(palette.proyTendenciaTh), bold: true, size: 9, align: 'center' });

    const hMetas = ws.getCell(r, metasStartColProy);
    hMetas.value = `METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`;
    styleExcelCell(hMetas, { bgHex: resolveTwBgHex(palette.proyMetasHeaderTh), textHex: resolveTwTextHex(palette.proyMetasHeaderTh), bold: true, size: 9, align: 'center' });

    hitos.forEach((h, idx) => {
      const st = getHitoStageColorTheme(idx);
      const c = metasStartColProy + idx * 2;
      ws.mergeCells(r + 1, c, r + 1, c + 1);
      const hc = ws.getCell(r + 1, c);
      hc.value = h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre;
      styleExcelCell(hc, { bgHex: st.headerBgHex, textHex: st.headerTextHex, bold: true, size: 8, align: 'center' });

      const cn = ws.getCell(r + 2, c);
      cn.value = 'N°';
      styleExcelCell(cn, { bgHex: st.subHeaderBgHex, textHex: st.subHeaderTextHex, bold: true, size: 8, align: 'center' });
      const cp = ws.getCell(r + 2, c + 1);
      cp.value = '%';
      styleExcelCell(cp, { bgHex: st.subHeaderBgHex, textHex: st.subHeaderTextHex, bold: true, size: 8, align: 'center' });
    });

    if (!payload.isDocente) {
      ws.mergeCells(r, metasEndColProy + 1, r + 2, metasEndColProy + 1);
      ws.mergeCells(r, metasEndColProy + 2, r + 2, metasEndColProy + 2);
      ws.mergeCells(r, metasEndColProy + 3, r + 2, metasEndColProy + 3);
      [
        { col: metasEndColProy + 1, label: 'ACCIÓN ESTRATÉGICA' },
        { col: metasEndColProy + 2, label: 'ACTIVIDADES OPERATIVAS' },
        { col: metasEndColProy + 3, label: 'CRONOGRAMA / RESPONSABLE' },
      ].forEach((hdr) => {
        const cell = ws.getCell(r, hdr.col);
        cell.value = hdr.label;
        styleExcelCell(cell, { bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, size: 9, align: 'center' });
      });
    }

    r += depth;

    const isUnifiedAccionPorAreaExcelProy =
      Boolean(payload.unifiedAccionPorArea) && !payload.isDocente;
    const isUnifiedAccionExcelProy =
      isUnifiedAccionPorAreaExcelProy ||
      (Boolean(payload.unifiedAccionPorNivelArea) &&
        !payload.isDocente &&
        !payload.isEspecialista);
    const isUnifiedObjetivoGlobal = Boolean(payload.unifiedObjetivoGlobal);
    const isUnifiedObjetivoExcelProy =
      isUnifiedObjetivoGlobal || Boolean(payload.unifiedObjetivoPorArea);
    const isUnifiedIndicadorExcelProy = payload.unifiedIndicadorPorArea ?? true;
    let proyObjGroupStartRow = r;
    let proyObjGroupEndRow = r - 1;
    let proyObjGroupLeader: ExportMatrizRowData | null = null;
    let proyObjGroupKey = '';
    const proyIndTracker = createExcelColMergeTracker(
      ws,
      2,
      resolveTwBgHex(palette.indicadoresTd),
      formatIndicadorText
    );
    const proyDocGradoTracker = createExcelColMergeTracker(
      ws,
      3,
      resolveTwBgHex(palette.gradoTd),
      formatGradoOnlyText,
      'center',
      'middle'
    );
    let proyActionGroupStartRow = r;
    let proyActionGroupEndRow = r - 1;
    let proyActionGroupLeader: ExportMatrizRowData | null = null;
    let proyActionGroupKey = '';

    rows.forEach((row, rowIdx) => {
      if (payload.isDocente) {
        const startRow = r;
        const endRow = r + 3;
        [
          ...(isUnifiedObjetivoExcelProy
            ? []
            : [{ col: 1, val: row.objetivo || '', bg: resolveTwBgHex(palette.objetivoTd), align: 'left' as const }]),
          ...(isUnifiedIndicadorExcelProy
            ? []
            : [{ col: 2, val: formatIndicadorText(row), bg: resolveTwBgHex(palette.indicadoresTd), align: 'left' as const }]),
        ].forEach((fc) => {
          ws.mergeCells(startRow, fc.col, endRow, fc.col);
          const c = ws.getCell(startRow, fc.col);
          c.value = fc.val;
          styleExcelCell(c, { bgHex: fc.bg, size: 9, align: fc.align, vAlign: 'top' });
        });
        proyDocGradoTracker.push(
          row,
          getDocenteGradoGroupKey(row),
          startRow,
          endRow,
          rowIdx === rows.length - 1
        );
        if (isUnifiedIndicadorExcelProy) {
          proyIndTracker.push(
            row,
            String(row.areaNombre || row.areaKey || ''),
            startRow,
            endRow,
            rowIdx === rows.length - 1
          );
        }
        if (isUnifiedObjetivoExcelProy) {
          const curObjKey = isUnifiedObjetivoGlobal
            ? '__GLOBAL__'
            : String(row.areaNombre || row.areaKey || '');
          if (!proyObjGroupLeader) {
            proyObjGroupLeader = row;
            proyObjGroupKey = curObjKey;
            proyObjGroupStartRow = startRow;
            proyObjGroupEndRow = endRow;
          } else if (curObjKey === proyObjGroupKey) {
            proyObjGroupEndRow = endRow;
          } else {
            writeExcelMergedSingleColBlock(
              ws,
              1,
              proyObjGroupStartRow,
              proyObjGroupEndRow,
              proyObjGroupLeader.objetivo || '',
              resolveTwBgHex(palette.objetivoTd)
            );
            proyObjGroupLeader = row;
            proyObjGroupKey = curObjKey;
            proyObjGroupStartRow = startRow;
            proyObjGroupEndRow = endRow;
          }
          if (rowIdx === rows.length - 1 && proyObjGroupLeader) {
            writeExcelMergedSingleColBlock(
              ws,
              1,
              proyObjGroupStartRow,
              proyObjGroupEndRow,
              proyObjGroupLeader.objetivo || '',
              resolveTwBgHex(palette.objetivoTd)
            );
          }
        }

        ws.mergeCells(startRow, 4, endRow, 4);
        const secCell = ws.getCell(startRow, 4);
        secCell.value = formatSeccionWithCounts(
          resolveDocenteSeccionLabel(row),
          row.evaluadosCount,
          row.rosterTotalCount
        );
        styleExcelCell(secCell, { bgHex: resolveTwBgHex(palette.proyYear1Bg), bold: true, size: 9, align: 'center' });

        const y1 = ws.getCell(startRow, 5);
        y1.value = payload.year;
        styleExcelCell(y1, { bgHex: resolveTwBgHex(palette.proyYear1Bg), bold: true, size: 9 });

        const y2 = ws.getCell(startRow + 1, 5);
        y2.value = payload.year + 1;
        styleExcelCell(y2, { bgHex: resolveTwBgHex(palette.proyYear2Bg), textHex: resolveTwTextHex(palette.proyYear2Text), bold: true, size: 9 });

        ws.mergeCells(startRow + 2, 5, endRow, 5);
        const filler = ws.getCell(startRow + 2, 5);
        filler.value = '';
        styleExcelCell(filler, { bgHex: resolveTwBgHex(palette.proyActividadesBg), size: 8 });

        ws.mergeCells(startRow, tendColProy, endRow, tendColProy);
        const tend = ws.getCell(startRow, tendColProy);
        tend.value = formatTendencia(row.tendenciaDelta);
        styleExcelCell(tend, { bgHex: resolveTwBgHex(palette.proyTendenciaTd), bold: true, size: 9, align: 'center' });

        hitos.forEach((h, idx) => {
          const st = getHitoStageColorTheme(idx);
          const stat = row.hitos[h.index];
          const cn = ws.getCell(startRow, metasStartColProy + idx * 2);
          cn.value = stat ? stat.satisfactorioCount ?? 0 : '—';
          styleExcelCell(cn, { bgHex: st.bodyTintHex, bold: true, size: 9, align: 'center' });
          const cp = ws.getCell(startRow, metasStartColProy + 1 + idx * 2);
          cp.value = stat ? `${stat.satisfactorioPct ?? 0}%` : '—';
          styleExcelCell(cp, { bgHex: st.bodyTintHex, bold: true, size: 9, align: 'center' });
        });

        hitos.forEach((h, idx) => {
          const st = getHitoStageColorTheme(idx);
          const m = row.metasProximoAnio[h.index] || {};
          const cn = ws.getCell(startRow + 1, metasStartColProy + idx * 2);
          cn.value = m.cantidad || '';
          styleExcelCell(cn, { bgHex: st.bodyTintHex, bold: true, size: 9, align: 'center' });
          const cp = ws.getCell(startRow + 1, metasStartColProy + 1 + idx * 2);
          cp.value = formatMetaPctExport(m.porcentaje);
          styleExcelCell(cp, { bgHex: st.bodyTintHex, bold: true, size: 9, align: 'center' });
        });

        ws.mergeCells(startRow + 2, metasStartColProy, startRow + 2, metasEndColProy);
        const actLbl = ws.getCell(startRow + 2, metasStartColProy);
        actLbl.value = `ACTIVIDADES A IMPLEMENTAR PARA INCREMENTAR EL NIVEL SATISFACTORIO EL AÑO ${payload.year + 1}:`;
        styleExcelCell(actLbl, { bgHex: resolveTwBgHex(palette.proyActividadesBg), bold: true, size: 8 });

        ws.mergeCells(startRow + 3, metasStartColProy, endRow, metasEndColProy);
        const actVal = ws.getCell(startRow + 3, metasStartColProy);
        actVal.value = row.actividadesProximoAnio || '';
        styleExcelCell(actVal, { bgHex: 'FFFFFF', size: 9, vAlign: 'top' });
        ws.getRow(startRow + 3).height = 46;

        r = endRow + 1;
      } else {
        const dirSubrows = buildDirectorSectionSubrows(
          row,
          hitos,
          payload.year,
          Boolean(payload.isEspecialista),
          payload.territorioLabel || 'UGEL'
        );
        const startRow = r;
        const endRow = r + Math.max(1, dirSubrows.length) - 1;
        const metasEndCol = metasEndColProy;

        [
          ...(isUnifiedObjetivoExcelProy
            ? []
            : [{ col: 1, val: row.objetivo || '', bg: resolveTwBgHex(palette.objetivoTd), align: 'left' as const }]),
          ...(isUnifiedIndicadorExcelProy
            ? []
            : [{ col: 2, val: formatIndicadorText(row), bg: resolveTwBgHex(palette.indicadoresTd), align: 'left' as const }]),
          { col: 3, val: formatGradoText(row), bg: resolveTwBgHex(palette.gradoTd), align: 'center' as const },
        ].forEach((fc) => {
          if (endRow > startRow) ws.mergeCells(startRow, fc.col, endRow, fc.col);
          const c = ws.getCell(startRow, fc.col);
          c.value = fc.val;
          styleExcelCell(c, { bgHex: fc.bg, size: 9, align: fc.align, vAlign: 'top' });
        });
        if (isUnifiedIndicadorExcelProy) {
          proyIndTracker.push(
            row,
            String(row.areaNombre || row.areaKey || ''),
            startRow,
            endRow,
            rowIdx === rows.length - 1
          );
        }
        if (isUnifiedObjetivoExcelProy) {
          const curObjKey = isUnifiedObjetivoGlobal
            ? '__GLOBAL__'
            : String(row.areaNombre || row.areaKey || '');
          if (!proyObjGroupLeader) {
            proyObjGroupLeader = row;
            proyObjGroupKey = curObjKey;
            proyObjGroupStartRow = startRow;
            proyObjGroupEndRow = endRow;
          } else if (curObjKey === proyObjGroupKey) {
            proyObjGroupEndRow = endRow;
          } else {
            writeExcelMergedSingleColBlock(
              ws,
              1,
              proyObjGroupStartRow,
              proyObjGroupEndRow,
              proyObjGroupLeader.objetivo || '',
              resolveTwBgHex(palette.objetivoTd)
            );
            proyObjGroupLeader = row;
            proyObjGroupKey = curObjKey;
            proyObjGroupStartRow = startRow;
            proyObjGroupEndRow = endRow;
          }
          if (rowIdx === rows.length - 1 && proyObjGroupLeader) {
            writeExcelMergedSingleColBlock(
              ws,
              1,
              proyObjGroupStartRow,
              proyObjGroupEndRow,
              proyObjGroupLeader.objetivo || '',
              resolveTwBgHex(palette.objetivoTd)
            );
          }
        }

        dirSubrows.forEach((sub, sIdx) => {
          const curR = startRow + sIdx;
          ws.getRow(curR).height = 22;
          if (showSeccionColProy && sub.showSeccionCell) {
            ws.mergeCells(curR, 4, curR + sub.seccionRowSpan - 1, 4);
            const cSec = ws.getCell(curR, 4);
            cSec.value = sub.seccionLabel;
            styleExcelCell(cSec, {
              bgHex: sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : resolveTwBgHex(palette.proyYear1Bg),
              bold: true,
              size: 9,
              align: 'center',
            });
          }
          const cLbl = ws.getCell(curR, proyLabelColProy);
          cLbl.value = sub.proyLabel;
          styleExcelCell(cLbl, {
            bgHex: sub.isYear2 || sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : resolveTwBgHex(palette.proyYear1Bg),
            textHex: sub.isYear2 ? resolveTwTextHex(palette.proyYear2Text) : '0F172A',
            bold: true,
            size: 8,
          });
          sub.cells.forEach((cellVal, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            const cn = ws.getCell(curR, metasStartColProy + hIdx * 2);
            cn.value = cellVal.n;
            styleExcelCell(cn, { bgHex: st.bodyTintHex, bold: true, size: 9, align: 'center' });
            const cp = ws.getCell(curR, metasStartColProy + 1 + hIdx * 2);
            cp.value = cellVal.pct;
            styleExcelCell(cp, { bgHex: st.bodyTintHex, bold: true, size: 9, align: 'center' });
          });
        });

        if (endRow > startRow) ws.mergeCells(startRow, tendColProy, endRow, tendColProy);
        const tend = ws.getCell(startRow, tendColProy);
        tend.value = formatTendencia(row.tendenciaDelta);
        styleExcelCell(tend, { bgHex: resolveTwBgHex(palette.proyTendenciaTd), bold: true, size: 9, align: 'center' });

        if (isUnifiedAccionExcelProy) {
          const curGroupKey = isUnifiedAccionPorAreaExcelProy
            ? String(row.areaNombre || row.areaKey || '')
            : getExportAreaNivelKey(row);
          if (!proyActionGroupLeader) {
            proyActionGroupLeader = row;
            proyActionGroupKey = curGroupKey;
            proyActionGroupStartRow = startRow;
            proyActionGroupEndRow = endRow;
          } else if (curGroupKey === proyActionGroupKey) {
            proyActionGroupEndRow = endRow;
          } else {
            writeExcelActionColumnsMerge(
              ws,
              metasEndCol,
              proyActionGroupStartRow,
              proyActionGroupEndRow,
              proyActionGroupLeader
            );
            proyActionGroupLeader = row;
            proyActionGroupKey = curGroupKey;
            proyActionGroupStartRow = startRow;
            proyActionGroupEndRow = endRow;
          }
          if (rowIdx === rows.length - 1 && proyActionGroupLeader) {
            writeExcelActionColumnsMerge(
              ws,
              metasEndCol,
              proyActionGroupStartRow,
              proyActionGroupEndRow,
              proyActionGroupLeader
            );
          }
        } else {
          writeExcelActionColumnsMerge(ws, metasEndCol, startRow, endRow, row);
        }
        r = endRow + 1;
      }
    });
  }

  // Asegurar color base de cabecera hero para evitar warning si no se usó fuera
  void heroBg;

  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(
    blob,
    `Gestion_Estrategica_${sanitizeFilename(payload.campanaNombre)}_${payload.year}.xlsx`
  );
}

// ---------------------------------------------------------------------------
// 2. EXPORTAR A PDF (.pdf) — TODO HORIZONTAL, UNA MATRIZ POR HOJA CON ESTILOS
// ---------------------------------------------------------------------------
export async function exportGestionEstrategicaToPDF(
  rawPayload: ExportMatricesPayload
): Promise<void> {
  const payload: ExportMatricesPayload = {
    ...rawPayload,
    palette: resolvePaletteForExport(rawPayload.palette),
  };
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const { palette, tabLabels, rows } = payload;
  const hitos =
    payload.hitoColumns.length > 0
      ? payload.hitoColumns
      : [{ index: 0, nombre: 'Hito' }];
  const heroRgb = hexToRgbTuple(resolveTwBgHex(palette.heroGradient, '0F766E'));

  const drawPageHeader = (sectionName: string): number => {
    doc.setFillColor(...heroRgb);
    doc.roundedRect(10, 8, 277, 15, 2, 2, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(`${payload.heroTitle} — ${sectionName}`, 14, 14.5);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(buildExportBannerMeta(payload), 14, 20);
    return 26;
  };

  // --- MATRIZ 1: EVALUACIÓN DE CIERRE ---
  {
    const startY = drawPageHeader(tabLabels['evaluacion-cierre']);
    const evalBody: any[] = [];
    const isUnifiedIndPdfEval = payload.unifiedIndicadorPorArea ?? true;
    const pdfEvalIndSpans = isUnifiedIndPdfEval
      ? computeGroupedSubrowSpans(
          rows,
          (r) => (r.levels.length > 0 ? r.levels.length : 1),
          (r) => String(r.areaNombre || r.areaKey || '')
        )
      : [];
    rows.forEach((row, rowIdx) => {
      const lvls = row.levels.length > 0 ? row.levels : [{ nivel: 'Sin datos', count: 0, percentage: 0, bgHex: '#F1F5F9', textHex: '#0F172A' }];
      const indGroupMeta = isUnifiedIndPdfEval ? pdfEvalIndSpans[rowIdx] : null;
      lvls.forEach((lvl, idx) => {
        const rowCells: any[] = [];
        if (idx === 0) {
          if (!indGroupMeta || indGroupMeta.isGroupStart) {
            rowCells.push({
              content: formatIndicadorText(row),
              rowSpan: indGroupMeta ? indGroupMeta.groupTotalSubrows : lvls.length,
              styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTd)), textColor: [15, 23, 42] },
            });
          }
          rowCells.push({
            content: formatGradoText(row),
            rowSpan: lvls.length,
            styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTd)), textColor: [15, 23, 42], fontStyle: 'bold', halign: 'center' },
          });
        }
        rowCells.push(
          {
            content: lvl.nivel,
            styles: {
              fillColor: hexToRgbTuple(lvl.bgHex),
              textColor: hexToRgbTuple(lvl.textHex),
              fontStyle: 'bold',
            },
          },
          { content: String(lvl.count), styles: { halign: 'center', fontStyle: 'bold' } },
          { content: `${lvl.percentage}%`, styles: { halign: 'center', fontStyle: 'bold' } }
        );
        evalBody.push(rowCells);
      });
    });

    autoTable(doc, {
      startY,
      margin: { left: 10, right: 10 },
      theme: 'grid',
      styles: { fontSize: 8, cellPadding: 2, lineColor: [203, 213, 225], lineWidth: 0.2, valign: 'middle' },
      head: [
        [
          { content: 'INDICADORES', rowSpan: 2, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.indicadoresTh)), halign: 'center' } },
          { content: 'GRADO', rowSpan: 2, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.gradoTh)), halign: 'center' } },
          { content: `EVALUACIÓN DE CIERRE ${payload.year}`, colSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.evalHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.evalHeaderTh)), halign: 'center' } },
        ],
        [
          { content: 'NIVEL', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.evalSubTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.evalSubTh)), halign: 'center' } },
          { content: 'CANTIDAD', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.evalSubTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.evalSubTh)), halign: 'center' } },
          { content: '%', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.evalSubTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.evalSubTh)), halign: 'center' } },
        ],
      ],
      body: evalBody,
    });
  }

  // --- MATRIZ 2: MATRIZ FODA ---
  {
    doc.addPage();
    const startY = drawPageHeader(tabLabels.foda);
    autoTable(doc, {
      startY,
      margin: { left: 10, right: 10 },
      theme: 'grid',
      styles: { fontSize: 7.5, cellPadding: 2, lineColor: [203, 213, 225], lineWidth: 0.2, valign: 'top' },
      head: [
        [
          { content: 'INDICADORES', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.indicadoresTh)), halign: 'center' } },
          { content: 'GRADO', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.gradoTh)), halign: 'center' } },
          { content: 'FORTALEZAS', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaFortalezasTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.fodaFortalezasTh)), halign: 'center' } },
          { content: 'DEBILIDADES', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaDebilidadesTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.fodaDebilidadesTh)), halign: 'center' } },
          { content: 'AMENAZAS', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaAmenazasTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.fodaAmenazasTh)), halign: 'center' } },
          { content: 'OPORTUNIDADES', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaOportunidadesTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.fodaOportunidadesTh)), halign: 'center' } },
        ],
      ],
      body: (() => {
        const mapPdfFodaRow = (row: ExportMatrizRowData): any[] => [
          { content: formatIndicadorText(row), styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTd)), textColor: [15, 23, 42] } },
          { content: formatGradoText(row), styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTd)), textColor: [15, 23, 42], fontStyle: 'bold', halign: 'center', valign: 'middle' } },
          { content: row.fortalezas || '', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF')) } },
          { content: row.debilidades || '', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF')) } },
          { content: row.amenazas || '', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF')) } },
          { content: row.oportunidades || '', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF')) } },
        ];
        if (!payload.unifiedFodaDiagnostico && !payload.unifiedFodaPorArea) {
          return rows.map(mapPdfFodaRow);
        }
        const fodaAreaRows = buildUnifiedAreaRowsForFoda(rows);
        if (payload.unifiedFodaPorArea) {
          return fodaAreaRows.map(mapPdfFodaRow);
        }
        const firstFoda = fodaAreaRows[0];
        return fodaAreaRows.map((row, idx) => [
          { content: formatIndicadorText(row), styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTd)), textColor: [15, 23, 42] } },
          { content: formatGradoText(row), styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTd)), textColor: [15, 23, 42], fontStyle: 'bold', halign: 'center', valign: 'middle' } },
          ...(idx === 0 && firstFoda
            ? [
                { content: firstFoda.fortalezas || '', rowSpan: fodaAreaRows.length, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF')) } },
                { content: firstFoda.debilidades || '', rowSpan: fodaAreaRows.length, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF')) } },
                { content: firstFoda.amenazas || '', rowSpan: fodaAreaRows.length, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF')) } },
                { content: firstFoda.oportunidades || '', rowSpan: fodaAreaRows.length, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF')) } },
              ]
            : []),
        ]);
      })(),
    });
  }

  // --- MATRICES 3 y 4: ÁRBOL DE PROBLEMAS y ÁRBOL DE OBJETIVOS ---
  (['problemas', 'objetivos'] as const).forEach((treeType) => {
    doc.addPage();
    const label = treeType === 'problemas' ? tabLabels['arbol-problemas'] : tabLabels['arbol-objetivos'];
    const treeTh = treeType === 'problemas' ? palette.arbolProblemasTh : palette.arbolObjetivosTh;
    const tc = treeType === 'problemas' ? palette.treeProblemas : palette.treeObjetivos;
    const startY = drawPageHeader(label);

    const treeBody: any[] = [];
    const pdfTreeRows = payload.unifiedFodaDiagnostico
      ? buildUnifiedDiagnosticoRows(rows)
      : rows;
    const pdfTreeCols = resolveMaxTreeColsForRows(pdfTreeRows, treeType);
    pdfTreeRows.forEach((row) => {
      const treeData = treeType === 'problemas' ? row.arbolProblemas : row.arbolObjetivos;
      const tiers = buildDynamicTreeTiers(treeType, treeData, tc, pdfTreeCols);
      const rowsSpec: Array<any[]> = [];
      tiers.forEach((tier) => {
        if (tier.merged) {
          const c = tier.cols[0];
          rowsSpec.push([
            {
              content: c.label,
              colSpan: pdfTreeCols,
              styles: {
                fillColor: hexToRgbTuple(c.headerBg),
                textColor: hexToRgbTuple(c.headerTxt),
                fontStyle: 'bold',
                halign: 'center',
              },
            },
          ]);
          rowsSpec.push([
            {
              content: c.value || ' ',
              colSpan: pdfTreeCols,
              styles: { fillColor: hexToRgbTuple(c.bodyBg) },
            },
          ]);
        } else {
          rowsSpec.push(
            tier.cols.map((c) => ({
              content: c.label,
              styles: {
                fillColor: hexToRgbTuple(c.headerBg),
                textColor: hexToRgbTuple(c.headerTxt),
                fontStyle: 'bold',
                halign: 'center',
              },
            }))
          );
          rowsSpec.push(tier.cols.map((c) => c.value || ' '));
        }
      });

      rowsSpec.forEach((tierCells, idx) => {
        const fullRow: any[] = [];
        if (idx === 0) {
          fullRow.push({
            content: formatIndicadorText(row),
            rowSpan: 10,
            styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTd)), textColor: [15, 23, 42], valign: 'middle' },
          });
          fullRow.push({
            content: formatGradoText(row),
            rowSpan: 10,
            styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTd)), textColor: [15, 23, 42], fontStyle: 'bold', halign: 'center', valign: 'middle' },
          });
        }
        treeBody.push([...fullRow, ...tierCells]);
      });
    });

    autoTable(doc, {
      startY,
      margin: { left: 10, right: 10 },
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.5, lineColor: [203, 213, 225], lineWidth: 0.2 },
      head: [
        [
          { content: 'INDICADORES', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.indicadoresTh)), halign: 'center' } },
          { content: 'GRADO', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.gradoTh)), halign: 'center' } },
          { content: label.toUpperCase(), colSpan: pdfTreeCols, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(treeTh)), textColor: hexToRgbTuple(resolveTwTextHex(treeTh)), halign: 'center' } },
        ],
      ],
      body: treeBody,
    });
  });

  // --- MATRIZ EXTRA (ESPECIALISTA): MATRIZ CAME PUENTE ---
  if (payload.isEspecialista) {
    doc.addPage();
    const cameTitle = tabLabels['matriz-came'] || 'Matriz CAME';
    const startY = drawPageHeader(cameTitle);
    const cameBody: any[] = [];
    const pdfCameRows = payload.unifiedMatrizCame
      ? buildUnifiedDiagnosticoRows(rows)
      : rows;
    pdfCameRows.forEach((row) => {
      CAME_AXES.forEach((ax, idx) => {
        const axBg = hexToRgbTuple(resolveTwBgHex(ax.rowBgClass));
        const axTxt = hexToRgbTuple(resolveTwTextHex(ax.badgeTextClass));
        const insumos = buildCameAxisInsumos(ax.key, row);
        const insumosText = [
          ax.guiaLabel,
          ...insumos.map((it) => `• ${it.label}: ${it.text}`),
        ].join('\n');
        const cameVal = row.matrizCame?.[ax.key] || {};
        const rowCells: any[] = [];
        if (idx === 0) {
          rowCells.push(
            { content: formatIndicadorText(row), rowSpan: 4, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTd)), valign: 'middle' } },
            { content: formatGradoText(row), rowSpan: 4, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTd)), fontStyle: 'bold', halign: 'center', valign: 'middle' } }
          );
        }
        rowCells.push(
          { content: ax.ejeLabel, styles: { fillColor: axBg, textColor: axTxt, fontStyle: 'bold', halign: 'center' } },
          { content: insumosText, styles: { fillColor: axBg, textColor: [15, 23, 42] } },
          { content: cameVal.estrategias || ' ' },
          { content: cameVal.accion || ' ' }
        );
        cameBody.push(rowCells);
      });
    });

    autoTable(doc, {
      startY,
      margin: { left: 10, right: 10 },
      theme: 'grid',
      styles: { fontSize: 7, cellPadding: 1.5, lineColor: [203, 213, 225], lineWidth: 0.2 },
      head: [
        [
          { content: 'INDICADORES', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.indicadoresTh)), halign: 'center' } },
          { content: 'GRADO', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.gradoTh)), halign: 'center' } },
          { content: 'EJE CAME', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.matrizCameTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.matrizCameTh)), halign: 'center' } },
          { content: 'INSUMOS QUE ARTICULA', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.matrizCameTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.matrizCameTh)), halign: 'center' } },
          { content: 'ESTRATEGIAS INSTITUCIONALES', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.matrizCameTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.matrizCameTh)), halign: 'center' } },
          { content: 'ACCIÓN ESTRATÉGICA', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.matrizCameTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.matrizCameTh)), halign: 'center' } },
        ],
      ],
      body: cameBody,
    });
  }

  // --- MATRIZ 5: HITOS Y PROYECCIÓN ---
  {
    doc.addPage();
    const startY = drawPageHeader(tabLabels.proyeccion);
    const body: any[] = [];

    const isUnifiedObjetivoGlobal = Boolean(payload.unifiedObjetivoGlobal);
    const isUnifiedObjetivoPdf =
      isUnifiedObjetivoGlobal || Boolean(payload.unifiedObjetivoPorArea);
    const isUnifiedIndicadorPdf = payload.unifiedIndicadorPorArea ?? true;

    if (payload.isDocente) {
      const pdfDocObjSpans = isUnifiedObjetivoPdf
        ? computeGroupedSubrowSpans(
            rows,
            () => 4,
            (r) =>
              isUnifiedObjetivoGlobal
                ? '__GLOBAL__'
                : String(r.areaNombre || r.areaKey || '')
          )
        : [];
      const pdfDocIndSpans = isUnifiedIndicadorPdf
        ? computeGroupedSubrowSpans(
            rows,
            () => 4,
            (r) => String(r.areaNombre || r.areaKey || '')
          )
        : [];
      const pdfDocGradoSpans = computeGroupedSubrowSpans(
        rows,
        () => 4,
        getDocenteGradoGroupKey
      );
      rows.forEach((row, rowIdx) => {
        const docObjSpan = isUnifiedObjetivoPdf ? pdfDocObjSpans[rowIdx] : null;
        const docIndSpan = isUnifiedIndicadorPdf ? pdfDocIndSpans[rowIdx] : null;
        const docGradoSpan = pdfDocGradoSpans[rowIdx];
        const y1Cells: any[] = [
          ...(!docObjSpan || docObjSpan.isGroupStart
            ? [
                {
                  content: row.objetivo || ' ',
                  rowSpan: docObjSpan ? docObjSpan.groupTotalSubrows : 4,
                  styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.objetivoTd)) },
                },
              ]
            : []),
          ...(!docIndSpan || docIndSpan.isGroupStart
            ? [
                {
                  content: formatIndicadorText(row),
                  rowSpan: docIndSpan ? docIndSpan.groupTotalSubrows : 4,
                  styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTd)), valign: 'middle' },
                },
              ]
            : []),
          ...(!docGradoSpan || docGradoSpan.isGroupStart
            ? [
                {
                  content: formatGradoOnlyText(row),
                  rowSpan: docGradoSpan ? docGradoSpan.groupTotalSubrows : 4,
                  styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTd)), fontStyle: 'bold', halign: 'center', valign: 'middle' },
                },
              ]
            : []),
          {
            content: formatSeccionWithCounts(
              resolveDocenteSeccionLabel(row),
              row.evaluadosCount,
              row.rosterTotalCount
            ),
            rowSpan: 4,
            styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyYear1Bg)), fontStyle: 'bold', halign: 'center', valign: 'middle' },
          },
          { content: String(payload.year), styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyYear1Bg)), fontStyle: 'bold' } },
          { content: formatTendencia(row.tendenciaDelta), rowSpan: 4, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyTendenciaTd)), fontStyle: 'bold', halign: 'center', valign: 'middle' } },
          ...hitos.flatMap((h) => {
            const stat = row.hitos[h.index];
            return [
              { content: stat ? String(stat.satisfactorioCount ?? 0) : '—', styles: { halign: 'center', fontStyle: 'bold' } },
              { content: stat ? `${stat.satisfactorioPct ?? 0}%` : '—', styles: { halign: 'center', fontStyle: 'bold' } },
            ];
          }),
        ];
        const y2Cells: any[] = [
          { content: String(payload.year + 1), styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyYear2Bg)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyYear2Text)), fontStyle: 'bold' } },
          ...hitos.flatMap((h, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            const m = row.metasProximoAnio[h.index] || {};
            const bg = hexToRgbTuple(st.bodyTintHex);
            return [
              { content: m.cantidad || ' ', styles: { fillColor: bg, halign: 'center', fontStyle: 'bold' } },
              { content: formatMetaPctExport(m.porcentaje) || ' ', styles: { fillColor: bg, halign: 'center', fontStyle: 'bold' } },
            ];
          }),
        ];
        const actLabelRow = [
          {
            content: ' ',
            rowSpan: 2,
            styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyActividadesBg)) },
          },
          {
            content: `ACTIVIDADES A IMPLEMENTAR PARA INCREMENTAR EL NIVEL SATISFACTORIO EL AÑO ${payload.year + 1}:`,
            colSpan: hitos.length * 2,
            styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyActividadesBg)), fontStyle: 'bold', fontSize: 6.5 },
          },
        ];
        const actValRow = [
          {
            content: row.actividadesProximoAnio || ' ',
            colSpan: hitos.length * 2,
          },
        ];
        body.push(y1Cells, y2Cells, actLabelRow, actValRow);
      });

      autoTable(doc, {
        startY,
        margin: { left: 10, right: 10 },
        theme: 'grid',
        styles: { fontSize: 7, cellPadding: 1.5, lineColor: [203, 213, 225], lineWidth: 0.2 },
        head: [
          [
            { content: 'OBJETIVO', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.objetivoTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.objetivoTh)), halign: 'center' } },
            { content: 'INDICADORES', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.indicadoresTh)), halign: 'center' } },
            { content: 'GRADO', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.gradoTh)), halign: 'center' } },
            { content: 'SECCIÓN', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' } },
            { content: 'PROYECCIÓN POR INSTITUCIÓN Y SECCIÓN', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' } },
            { content: 'TENDENCIA', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyTendenciaTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyTendenciaTh)), halign: 'center' } },
            { content: `METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`, colSpan: hitos.length * 2, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyMetasHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyMetasHeaderTh)), halign: 'center' } },
          ],
          hitos.map((h, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            return {
              content: h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre,
              colSpan: 2,
              styles: { fillColor: hexToRgbTuple(st.headerBgHex), textColor: hexToRgbTuple(st.headerTextHex), halign: 'center' },
            };
          }),
          hitos.flatMap((_, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            return [
              { content: 'N°', styles: { fillColor: hexToRgbTuple(st.subHeaderBgHex), textColor: hexToRgbTuple(st.subHeaderTextHex), halign: 'center' } },
              { content: '%', styles: { fillColor: hexToRgbTuple(st.subHeaderBgHex), textColor: hexToRgbTuple(st.subHeaderTextHex), halign: 'center' } },
            ];
          }),
        ],
        body,
      });
    } else {
      const isUnifiedAccionPorAreaPdf = Boolean(payload.unifiedAccionPorArea);
      const isUnifiedAccionPdf =
        isUnifiedAccionPorAreaPdf ||
        (Boolean(payload.unifiedAccionPorNivelArea) && !payload.isEspecialista);
      const pdfActionSpans = isUnifiedAccionPdf
        ? isUnifiedAccionPorAreaPdf
          ? computeAreaActionSubrowSpans(
              rows,
              hitos,
              payload.year,
              Boolean(payload.isEspecialista),
              payload.territorioLabel || 'UGEL'
            )
          : computeAreaNivelSubrowSpans(
              rows,
              hitos,
              payload.year,
              Boolean(payload.isEspecialista),
              payload.territorioLabel || 'UGEL'
            )
        : [];
      const pdfDirObjSpans = isUnifiedObjetivoPdf
        ? computeGroupedSubrowSpans(
            rows,
            (r) =>
              buildDirectorSectionSubrows(
                r,
                hitos,
                payload.year,
                Boolean(payload.isEspecialista),
                payload.territorioLabel || 'UGEL'
              ).length,
            (r) =>
              isUnifiedObjetivoGlobal
                ? '__GLOBAL__'
                : String(r.areaNombre || r.areaKey || '')
          )
        : [];
      const pdfDirIndSpans = isUnifiedIndicadorPdf
        ? computeGroupedSubrowSpans(
            rows,
            (r) =>
              buildDirectorSectionSubrows(
                r,
                hitos,
                payload.year,
                Boolean(payload.isEspecialista),
                payload.territorioLabel || 'UGEL'
              ).length,
            (r) => String(r.areaNombre || r.areaKey || '')
          )
        : [];
      rows.forEach((row, rowIdx) => {
        const dirSubrows = buildDirectorSectionSubrows(
          row,
          hitos,
          payload.year,
          Boolean(payload.isEspecialista),
          payload.territorioLabel || 'UGEL'
        );
        const spanCount = Math.max(1, dirSubrows.length);
        const actionGroupMeta = isUnifiedAccionPdf ? pdfActionSpans[rowIdx] : null;
        const objGroupMeta = isUnifiedObjetivoPdf ? pdfDirObjSpans[rowIdx] : null;
        const indGroupMeta = isUnifiedIndicadorPdf ? pdfDirIndSpans[rowIdx] : null;
        dirSubrows.forEach((sub, sIdx) => {
          const cells: any[] = [];
          if (sIdx === 0) {
            if (!objGroupMeta || objGroupMeta.isGroupStart) {
              cells.push({
                content: row.objetivo || ' ',
                rowSpan: objGroupMeta ? objGroupMeta.groupTotalSubrows : spanCount,
                styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.objetivoTd)) },
              });
            }
            if (!indGroupMeta || indGroupMeta.isGroupStart) {
              cells.push({
                content: formatIndicadorText(row),
                rowSpan: indGroupMeta ? indGroupMeta.groupTotalSubrows : spanCount,
                styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTd)), valign: 'middle' },
              });
            }
            cells.push({
              content: formatGradoText(row),
              rowSpan: spanCount,
              styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTd)), fontStyle: 'bold', halign: 'center', valign: 'middle' },
            });
          }
          if (!payload.isEspecialista && sub.showSeccionCell) {
            cells.push({
              content: sub.seccionLabel,
              rowSpan: sub.seccionRowSpan,
              styles: {
                fillColor: hexToRgbTuple(resolveTwBgHex(sub.isInstitucional ? palette.proyYear2Bg : palette.proyYear1Bg)),
                fontStyle: 'bold',
                halign: 'center',
                valign: 'middle',
              },
            });
          }
          cells.push({
            content: sub.proyLabel,
            styles: {
              fillColor: hexToRgbTuple(resolveTwBgHex(sub.isYear2 || sub.isInstitucional ? palette.proyYear2Bg : palette.proyYear1Bg)),
              textColor: sub.isYear2 ? hexToRgbTuple(resolveTwTextHex(palette.proyYear2Text)) : [15, 23, 42],
              fontStyle: 'bold',
            },
          });
          if (sIdx === 0) {
            cells.push({
              content: formatTendencia(row.tendenciaDelta),
              rowSpan: spanCount,
              styles: {
                fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyTendenciaTd)),
                fontStyle: 'bold',
                halign: 'center',
                valign: 'middle',
              },
            });
          }
          sub.cells.forEach((cv, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            const bg = hexToRgbTuple(st.bodyTintHex);
            cells.push(
              { content: cv.n || ' ', styles: { fillColor: bg, halign: 'center', fontStyle: 'bold' } },
              { content: cv.pct || ' ', styles: { fillColor: bg, halign: 'center', fontStyle: 'bold' } }
            );
          });
          if (sIdx === 0) {
            if (!isUnifiedAccionPdf || actionGroupMeta?.isGroupStart) {
              const actionRowSpan =
                isUnifiedAccionPdf && actionGroupMeta
                  ? actionGroupMeta.groupTotalSubrows
                  : spanCount;
              cells.push(
                { content: row.accionEstrategica || ' ', rowSpan: actionRowSpan },
                { content: row.actividadesOperativas || ' ', rowSpan: actionRowSpan },
                { content: row.cronogramaResponsable || ' ', rowSpan: actionRowSpan }
              );
            }
          }
          body.push(cells);
        });
      });

      autoTable(doc, {
        startY,
        margin: { left: 8, right: 8 },
        theme: 'grid',
        styles: { fontSize: 6.2, cellPadding: 1.2, lineColor: [203, 213, 225], lineWidth: 0.2 },
        head: [
          [
            { content: 'OBJETIVO', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.objetivoTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.objetivoTh)), halign: 'center' as const } },
            { content: 'INDICADORES', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.indicadoresTh)), halign: 'center' as const } },
            { content: 'GRADO', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.gradoTh)), halign: 'center' as const } },
            ...(payload.isEspecialista
              ? []
              : [{ content: 'SECCIÓN', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' as const } }]),
            { content: payload.isEspecialista ? `PROYECCIÓN POR GRADO / ${(payload.territorioLabel || 'UGEL').toUpperCase()}` : 'PROYECCIÓN POR SECCIÓN / INSTITUCIÓN', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' as const } },
            { content: 'TENDENCIA', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyTendenciaTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyTendenciaTh)), halign: 'center' as const } },
            { content: `METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`, colSpan: hitos.length * 2, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyMetasHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyMetasHeaderTh)), halign: 'center' as const } },
            { content: 'ACCIÓN ESTRATÉGICA', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' as const } },
            { content: 'ACTIVIDADES OPERATIVAS', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' as const } },
            { content: 'CRONOGRAMA / RESPONSABLE', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' as const } },
          ],
          hitos.map((h, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            return {
              content: h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre,
              colSpan: 2,
              styles: { fillColor: hexToRgbTuple(st.headerBgHex), textColor: hexToRgbTuple(st.headerTextHex), halign: 'center' },
            };
          }),
          hitos.flatMap((_, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            return [
              { content: 'N°', styles: { fillColor: hexToRgbTuple(st.subHeaderBgHex), textColor: hexToRgbTuple(st.subHeaderTextHex), halign: 'center' } },
              { content: '%', styles: { fillColor: hexToRgbTuple(st.subHeaderBgHex), textColor: hexToRgbTuple(st.subHeaderTextHex), halign: 'center' } },
            ];
          }),
        ],
        body,
      });
    }
  }

  // Numeración de páginas
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(7.5);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `Página ${i} de ${pageCount}`,
      287,
      204,
      { align: 'right' }
    );
  }

  doc.save(
    `Gestion_Estrategica_${sanitizeFilename(payload.campanaNombre)}_${payload.year}.pdf`
  );
}

// ---------------------------------------------------------------------------
// 3. EXPORTAR A WORD (.docx) — TODO HORIZONTAL, UNA MATRIZ POR HOJA CON ESTILOS
// ---------------------------------------------------------------------------
export async function exportGestionEstrategicaToWord(
  rawPayload: ExportMatricesPayload
): Promise<void> {
  const payload: ExportMatricesPayload = {
    ...rawPayload,
    palette: resolvePaletteForExport(rawPayload.palette),
  };
  const {
    AlignmentType,
    BorderStyle,
    Document,
    Packer,
    PageBreak,
    PageOrientation,
    Paragraph,
    ShadingType,
    Table,
    TableCell,
    TableLayoutType,
    TableRow,
    TextRun,
    VerticalAlign,
    WidthType,
  } = await import('docx');

  const DOCX_BORDER = {
    style: BorderStyle.SINGLE,
    size: 4,
    color: 'CBD5E1',
  };

  const makeDocxCell = (
    text: string,
    opts: {
      bgHex?: string;
      textHex?: string;
      bold?: boolean;
      size?: number;
      align?: (typeof AlignmentType)[keyof typeof AlignmentType];
      colSpan?: number;
      rowSpan?: number;
      widthPct?: number;
    } = {}
  ) => {
    const lines = (text || ' ').split('\n');
    return new TableCell({
      columnSpan: opts.colSpan,
      rowSpan: opts.rowSpan,
      verticalAlign: VerticalAlign.CENTER,
      width: opts.widthPct ? { size: opts.widthPct, type: WidthType.PERCENTAGE } : undefined,
      shading: {
        type: ShadingType.CLEAR,
        color: 'auto',
        fill: stripHash(opts.bgHex || 'FFFFFF'),
      },
      borders: {
        top: DOCX_BORDER,
        bottom: DOCX_BORDER,
        left: DOCX_BORDER,
        right: DOCX_BORDER,
      },
      margins: { top: 65, bottom: 65, left: 85, right: 85 },
      children: lines.map(
        (line) =>
          new Paragraph({
            alignment: opts.align ?? AlignmentType.LEFT,
            spacing: { before: 15, after: 15 },
            children: [
              new TextRun({
                text: line || ' ',
                bold: opts.bold ?? false,
                size: (opts.size ?? 8.5) * 2,
                color: stripHash(opts.textHex || '0F172A'),
                font: 'Calibri',
              }),
            ],
          })
      ),
    });
  };

  const makeDocxBannerParagraphs = (
    bannerPayload: ExportMatricesPayload,
    sectionTitle: string,
    pageBreakBefore: boolean
  ) => {
    const heroBg = resolveTwBgHex(bannerPayload.palette.heroGradient, '0F766E');
    const meta = buildExportBannerMeta(bannerPayload);

    return [
      new Paragraph({
        pageBreakBefore,
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: heroBg },
        spacing: { before: 0, after: 40 },
        children: [
          new TextRun({
            text: `  ${bannerPayload.heroTitle} — ${sectionTitle}`,
            bold: true,
            size: 24,
            color: 'FFFFFF',
            font: 'Calibri',
          }),
        ],
      }),
      new Paragraph({
        shading: { type: ShadingType.CLEAR, color: 'auto', fill: 'F1F5F9' },
        spacing: { before: 0, after: 120 },
        children: [
          new TextRun({
            text: `  ${meta}`,
            size: 17,
            color: '334155',
            font: 'Calibri',
          }),
        ],
      }),
    ];
  };

  const { palette, tabLabels, rows } = payload;
  const hitos =
    payload.hitoColumns.length > 0
      ? payload.hitoColumns
      : [{ index: 0, nombre: 'Hito' }];

  const children: Array<InstanceType<typeof Paragraph> | InstanceType<typeof Table>> = [];

  // 1. EVALUACIÓN DE CIERRE
  children.push(...makeDocxBannerParagraphs(payload, tabLabels['evaluacion-cierre'], false));
  {
    const tableRows: DocxTableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          makeDocxCell('INDICADORES', { rowSpan: 2, bgHex: resolveTwBgHex(palette.indicadoresTh), textHex: resolveTwTextHex(palette.indicadoresTh), bold: true, align: AlignmentType.CENTER, widthPct: 36 }),
          makeDocxCell('GRADO', { rowSpan: 2, bgHex: resolveTwBgHex(palette.gradoTh), textHex: resolveTwTextHex(palette.gradoTh), bold: true, align: AlignmentType.CENTER, widthPct: 14 }),
          makeDocxCell(`EVALUACIÓN DE CIERRE ${payload.year}`, { colSpan: 3, bgHex: resolveTwBgHex(palette.evalHeaderTh), textHex: resolveTwTextHex(palette.evalHeaderTh), bold: true, align: AlignmentType.CENTER, widthPct: 50 }),
        ],
      }),
      new TableRow({
        tableHeader: true,
        children: [
          makeDocxCell('NIVEL', { bgHex: resolveTwBgHex(palette.evalSubTh), textHex: resolveTwTextHex(palette.evalSubTh), bold: true, align: AlignmentType.CENTER, widthPct: 24 }),
          makeDocxCell('CANTIDAD DE ESTUDIANTES', { bgHex: resolveTwBgHex(palette.evalSubTh), textHex: resolveTwTextHex(palette.evalSubTh), bold: true, align: AlignmentType.CENTER, widthPct: 16 }),
          makeDocxCell('%', { bgHex: resolveTwBgHex(palette.evalSubTh), textHex: resolveTwTextHex(palette.evalSubTh), bold: true, align: AlignmentType.CENTER, widthPct: 10 }),
        ],
      }),
    ];

    const isUnifiedIndWordEval = payload.unifiedIndicadorPorArea ?? true;
    const wordEvalIndSpans = isUnifiedIndWordEval
      ? computeGroupedSubrowSpans(
          rows,
          (r) => (r.levels.length > 0 ? r.levels.length : 1),
          (r) => String(r.areaNombre || r.areaKey || '')
        )
      : [];
    rows.forEach((row, rowIdx) => {
      const lvls = row.levels.length > 0 ? row.levels : [{ nivel: 'Sin datos', count: 0, percentage: 0, bgHex: '#F1F5F9', textHex: '#0F172A' }];
      const indGroupMeta = isUnifiedIndWordEval ? wordEvalIndSpans[rowIdx] : null;
      lvls.forEach((lvl, idx) => {
        const cells: DocxTableCell[] = [];
        if (idx === 0) {
          if (!indGroupMeta || indGroupMeta.isGroupStart) {
            cells.push(
              makeDocxCell(formatIndicadorText(row), {
                rowSpan: indGroupMeta ? indGroupMeta.groupTotalSubrows : lvls.length,
                bgHex: resolveTwBgHex(palette.indicadoresTd),
              })
            );
          }
          cells.push(
            makeDocxCell(formatGradoText(row), { rowSpan: lvls.length, bgHex: resolveTwBgHex(palette.gradoTd), bold: true, align: AlignmentType.CENTER })
          );
        }
        cells.push(
          makeDocxCell(lvl.nivel, { bgHex: lvl.bgHex, textHex: lvl.textHex, bold: true }),
          makeDocxCell(String(lvl.count), { bold: true, align: AlignmentType.CENTER }),
          makeDocxCell(`${lvl.percentage}%`, { bold: true, align: AlignmentType.CENTER })
        );
        tableRows.push(new TableRow({ children: cells }));
      });
    });

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        rows: tableRows,
      })
    );
  }

  // 2. MATRIZ FODA
  children.push(...makeDocxBannerParagraphs(payload, tabLabels.foda, true));
  {
    const tableRows: DocxTableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          makeDocxCell('INDICADORES', { bgHex: resolveTwBgHex(palette.indicadoresTh), textHex: resolveTwTextHex(palette.indicadoresTh), bold: true, align: AlignmentType.CENTER, widthPct: 24 }),
          makeDocxCell('GRADO', { bgHex: resolveTwBgHex(palette.gradoTh), textHex: resolveTwTextHex(palette.gradoTh), bold: true, align: AlignmentType.CENTER, widthPct: 10 }),
          makeDocxCell('FORTALEZAS', { bgHex: resolveTwBgHex(palette.fodaFortalezasTh), textHex: resolveTwTextHex(palette.fodaFortalezasTh), bold: true, align: AlignmentType.CENTER, widthPct: 16.5 }),
          makeDocxCell('DEBILIDADES', { bgHex: resolveTwBgHex(palette.fodaDebilidadesTh), textHex: resolveTwTextHex(palette.fodaDebilidadesTh), bold: true, align: AlignmentType.CENTER, widthPct: 16.5 }),
          makeDocxCell('AMENAZAS', { bgHex: resolveTwBgHex(palette.fodaAmenazasTh), textHex: resolveTwTextHex(palette.fodaAmenazasTh), bold: true, align: AlignmentType.CENTER, widthPct: 16.5 }),
          makeDocxCell('OPORTUNIDADES', { bgHex: resolveTwBgHex(palette.fodaOportunidadesTh), textHex: resolveTwTextHex(palette.fodaOportunidadesTh), bold: true, align: AlignmentType.CENTER, widthPct: 16.5 }),
        ],
      }),
      ...(() => {
        const mapDocxFodaRow = (row: ExportMatrizRowData) =>
          new TableRow({
            children: [
              makeDocxCell(formatIndicadorText(row), { bgHex: resolveTwBgHex(palette.indicadoresTd) }),
              makeDocxCell(formatGradoText(row), { bgHex: resolveTwBgHex(palette.gradoTd), bold: true, align: AlignmentType.CENTER }),
              makeDocxCell(row.fortalezas || ' ', { bgHex: resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF') }),
              makeDocxCell(row.debilidades || ' ', { bgHex: resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF') }),
              makeDocxCell(row.amenazas || ' ', { bgHex: resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF') }),
              makeDocxCell(row.oportunidades || ' ', { bgHex: resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF') }),
            ],
          });
        if (!payload.unifiedFodaDiagnostico && !payload.unifiedFodaPorArea) {
          return rows.map(mapDocxFodaRow);
        }
        const fodaAreaRows = buildUnifiedAreaRowsForFoda(rows);
        if (payload.unifiedFodaPorArea) {
          return fodaAreaRows.map(mapDocxFodaRow);
        }
        const firstFoda = fodaAreaRows[0];
        return fodaAreaRows.map(
          (row, idx) =>
            new TableRow({
              children: [
                makeDocxCell(formatIndicadorText(row), { bgHex: resolveTwBgHex(palette.indicadoresTd) }),
                makeDocxCell(formatGradoText(row), { bgHex: resolveTwBgHex(palette.gradoTd), bold: true, align: AlignmentType.CENTER }),
                ...(idx === 0 && firstFoda
                  ? [
                      makeDocxCell(firstFoda.fortalezas || ' ', { rowSpan: fodaAreaRows.length, bgHex: resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF') }),
                      makeDocxCell(firstFoda.debilidades || ' ', { rowSpan: fodaAreaRows.length, bgHex: resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF') }),
                      makeDocxCell(firstFoda.amenazas || ' ', { rowSpan: fodaAreaRows.length, bgHex: resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF') }),
                      makeDocxCell(firstFoda.oportunidades || ' ', { rowSpan: fodaAreaRows.length, bgHex: resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF') }),
                    ]
                  : []),
              ],
            })
        );
      })(),
    ];
    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        rows: tableRows,
      })
    );
  }

  // 3 & 4. ÁRBOL DE PROBLEMAS y ÁRBOL DE OBJETIVOS
  (['problemas', 'objetivos'] as const).forEach((treeType) => {
    const label = treeType === 'problemas' ? tabLabels['arbol-problemas'] : tabLabels['arbol-objetivos'];
    const treeTh = treeType === 'problemas' ? palette.arbolProblemasTh : palette.arbolObjetivosTh;
    const tc = treeType === 'problemas' ? palette.treeProblemas : palette.treeObjetivos;

    children.push(...makeDocxBannerParagraphs(payload, label, true));

    const docxTreeRows = payload.unifiedFodaDiagnostico
      ? buildUnifiedDiagnosticoRows(rows)
      : rows;
    const docxTreeCols = resolveMaxTreeColsForRows(docxTreeRows, treeType);

    const tableRows: DocxTableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          makeDocxCell('INDICADORES', { bgHex: resolveTwBgHex(palette.indicadoresTh), textHex: resolveTwTextHex(palette.indicadoresTh), bold: true, align: AlignmentType.CENTER, widthPct: 22 }),
          makeDocxCell('GRADO', { bgHex: resolveTwBgHex(palette.gradoTh), textHex: resolveTwTextHex(palette.gradoTh), bold: true, align: AlignmentType.CENTER, widthPct: 10 }),
          makeDocxCell(label.toUpperCase(), { colSpan: docxTreeCols, bgHex: resolveTwBgHex(treeTh), textHex: resolveTwTextHex(treeTh), bold: true, align: AlignmentType.CENTER, widthPct: 68 }),
        ],
      }),
    ];

    docxTreeRows.forEach((row) => {
      const treeData = treeType === 'problemas' ? row.arbolProblemas : row.arbolObjetivos;
      const tierSpecs = buildDynamicTreeTiers(treeType, treeData, tc, docxTreeCols);
      const tiers: DocxTableCell[][] = [];
      tierSpecs.forEach((tier) => {
        if (tier.merged) {
          const c = tier.cols[0];
          tiers.push([
            makeDocxCell(c.label, {
              colSpan: docxTreeCols,
              bgHex: c.headerBg,
              textHex: c.headerTxt,
              bold: true,
              align: AlignmentType.CENTER,
              size: 8,
            }),
          ]);
          tiers.push([
            makeDocxCell(c.value || ' ', {
              colSpan: docxTreeCols,
              bgHex: c.bodyBg,
              size: 8,
            }),
          ]);
        } else {
          tiers.push(
            tier.cols.map((c) =>
              makeDocxCell(c.label, {
                bgHex: c.headerBg,
                textHex: c.headerTxt,
                bold: true,
                align: AlignmentType.CENTER,
                size: 8,
              })
            )
          );
          tiers.push(tier.cols.map((c) => makeDocxCell(c.value || ' ', { size: 8 })));
        }
      });

      tiers.forEach((tierCells, idx) => {
        const leading: DocxTableCell[] = [];
        if (idx === 0) {
          leading.push(
            makeDocxCell(formatIndicadorText(row), { rowSpan: 10, bgHex: resolveTwBgHex(palette.indicadoresTd) }),
            makeDocxCell(formatGradoText(row), { rowSpan: 10, bgHex: resolveTwBgHex(palette.gradoTd), bold: true, align: AlignmentType.CENTER })
          );
        }
        tableRows.push(new TableRow({ children: [...leading, ...tierCells] }));
      });
    });

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        rows: tableRows,
      })
    );
  });

  // 4.5 MATRIZ CAME PUENTE (ESPECIALISTA)
  if (payload.isEspecialista) {
    const cameLabel = tabLabels['matriz-came'] || 'Matriz CAME';
    children.push(...makeDocxBannerParagraphs(payload, cameLabel, true));
    const cameHeaderBg = resolveTwBgHex(palette.matrizCameTh);
    const cameHeaderTxt = resolveTwTextHex(palette.matrizCameTh);
    const tableRows: DocxTableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          makeDocxCell('INDICADORES', { bgHex: resolveTwBgHex(palette.indicadoresTh), textHex: resolveTwTextHex(palette.indicadoresTh), bold: true, align: AlignmentType.CENTER, widthPct: 18 }),
          makeDocxCell('GRADO', { bgHex: resolveTwBgHex(palette.gradoTh), textHex: resolveTwTextHex(palette.gradoTh), bold: true, align: AlignmentType.CENTER, widthPct: 8 }),
          makeDocxCell('EJE CAME', { bgHex: cameHeaderBg, textHex: cameHeaderTxt, bold: true, align: AlignmentType.CENTER, widthPct: 11 }),
          makeDocxCell('INSUMOS QUE ARTICULA', { bgHex: cameHeaderBg, textHex: cameHeaderTxt, bold: true, align: AlignmentType.CENTER, widthPct: 23 }),
          makeDocxCell('ESTRATEGIAS INSTITUCIONALES', { bgHex: cameHeaderBg, textHex: cameHeaderTxt, bold: true, align: AlignmentType.CENTER, widthPct: 20 }),
          makeDocxCell('ACCIÓN ESTRATÉGICA', { bgHex: cameHeaderBg, textHex: cameHeaderTxt, bold: true, align: AlignmentType.CENTER, widthPct: 20 }),
        ],
      }),
    ];

    const docxCameRows = payload.unifiedMatrizCame
      ? buildUnifiedDiagnosticoRows(rows)
      : rows;
    docxCameRows.forEach((row) => {
      CAME_AXES.forEach((ax, idx) => {
        const axBg = resolveTwBgHex(ax.rowBgClass);
        const axTxt = resolveTwTextHex(ax.badgeTextClass);
        const insumos = buildCameAxisInsumos(ax.key, row);
        const insumosText = [
          ax.guiaLabel,
          ...insumos.map((it) => `• ${it.label}: ${it.text}`),
        ].join('\n');
        const cameVal = row.matrizCame?.[ax.key] || {};
        const cells: DocxTableCell[] = [];
        if (idx === 0) {
          cells.push(
            makeDocxCell(formatIndicadorText(row), { rowSpan: 4, bgHex: resolveTwBgHex(palette.indicadoresTd), size: 7.5 }),
            makeDocxCell(formatGradoText(row), { rowSpan: 4, bgHex: resolveTwBgHex(palette.gradoTd), bold: true, align: AlignmentType.CENTER, size: 7.5 })
          );
        }
        cells.push(
          makeDocxCell(ax.ejeLabel, { bgHex: axBg, textHex: axTxt, bold: true, align: AlignmentType.CENTER, size: 8 }),
          makeDocxCell(insumosText, { bgHex: axBg, textHex: '0F172A', size: 7.5 }),
          makeDocxCell(cameVal.estrategias || ' ', { size: 7.5 }),
          makeDocxCell(cameVal.accion || ' ', { size: 7.5 })
        );
        tableRows.push(new TableRow({ children: cells }));
      });
    });

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        rows: tableRows,
      })
    );
  }

  // 5. HITOS Y PROYECCIÓN
  children.push(...makeDocxBannerParagraphs(payload, tabLabels.proyeccion, true));
  {
    const tableRows: DocxTableRow[] = [];
    const isUnifiedObjetivoGlobal = Boolean(payload.unifiedObjetivoGlobal);
    const isUnifiedObjetivoWord =
      isUnifiedObjetivoGlobal || Boolean(payload.unifiedObjetivoPorArea);
    const isUnifiedIndicadorWord = payload.unifiedIndicadorPorArea ?? true;
    if (payload.isDocente) {
      tableRows.push(
        new TableRow({
          tableHeader: true,
          children: [
            makeDocxCell('OBJETIVO', { rowSpan: 3, bgHex: resolveTwBgHex(palette.objetivoTh), textHex: resolveTwTextHex(palette.objetivoTh), bold: true, align: AlignmentType.CENTER }),
            makeDocxCell('INDICADORES', { rowSpan: 3, bgHex: resolveTwBgHex(palette.indicadoresTh), textHex: resolveTwTextHex(palette.indicadoresTh), bold: true, align: AlignmentType.CENTER }),
            makeDocxCell('GRADO', { rowSpan: 3, bgHex: resolveTwBgHex(palette.gradoTh), textHex: resolveTwTextHex(palette.gradoTh), bold: true, align: AlignmentType.CENTER }),
            makeDocxCell('SECCIÓN', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER }),
            makeDocxCell('PROYECCIÓN POR INSTITUCIÓN Y SECCIÓN', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER }),
            makeDocxCell('TENDENCIA', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyTendenciaTh), textHex: resolveTwTextHex(palette.proyTendenciaTh), bold: true, align: AlignmentType.CENTER }),
            makeDocxCell(`METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`, { colSpan: hitos.length * 2, bgHex: resolveTwBgHex(palette.proyMetasHeaderTh), textHex: resolveTwTextHex(palette.proyMetasHeaderTh), bold: true, align: AlignmentType.CENTER }),
          ],
        }),
        new TableRow({
          tableHeader: true,
          children: hitos.map((h, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            return makeDocxCell(h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre, {
              colSpan: 2,
              bgHex: st.headerBgHex,
              textHex: st.headerTextHex,
              bold: true,
              align: AlignmentType.CENTER,
              size: 7.5,
            });
          }),
        }),
        new TableRow({
          tableHeader: true,
          children: hitos.flatMap((_, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            return [
              makeDocxCell('N°', { bgHex: st.subHeaderBgHex, textHex: st.subHeaderTextHex, bold: true, align: AlignmentType.CENTER, size: 7.5 }),
              makeDocxCell('%', { bgHex: st.subHeaderBgHex, textHex: st.subHeaderTextHex, bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            ];
          }),
        })
      );

      const docxDocObjSpans = isUnifiedObjetivoWord
        ? computeGroupedSubrowSpans(
            rows,
            () => 4,
            (r) =>
              isUnifiedObjetivoGlobal
                ? '__GLOBAL__'
                : String(r.areaNombre || r.areaKey || '')
          )
        : [];
      const docxDocIndSpans = isUnifiedIndicadorWord
        ? computeGroupedSubrowSpans(
            rows,
            () => 4,
            (r) => String(r.areaNombre || r.areaKey || '')
          )
        : [];
      const docxDocGradoSpans = computeGroupedSubrowSpans(
        rows,
        () => 4,
        getDocenteGradoGroupKey
      );
      rows.forEach((row, rowIdx) => {
        const docObjSpan = isUnifiedObjetivoWord ? docxDocObjSpans[rowIdx] : null;
        const docIndSpan = isUnifiedIndicadorWord ? docxDocIndSpans[rowIdx] : null;
        const docGradoSpan = docxDocGradoSpans[rowIdx];
        tableRows.push(
          new TableRow({
            children: [
              ...(!docObjSpan || docObjSpan.isGroupStart
                ? [
                    makeDocxCell(row.objetivo || ' ', {
                      rowSpan: docObjSpan ? docObjSpan.groupTotalSubrows : 4,
                      bgHex: resolveTwBgHex(palette.objetivoTd),
                      size: 8,
                    }),
                  ]
                : []),
              ...(!docIndSpan || docIndSpan.isGroupStart
                ? [
                    makeDocxCell(formatIndicadorText(row), {
                      rowSpan: docIndSpan ? docIndSpan.groupTotalSubrows : 4,
                      bgHex: resolveTwBgHex(palette.indicadoresTd),
                      size: 8,
                    }),
                  ]
                : []),
              ...(!docGradoSpan || docGradoSpan.isGroupStart
                ? [
                    makeDocxCell(formatGradoOnlyText(row), {
                      rowSpan: docGradoSpan ? docGradoSpan.groupTotalSubrows : 4,
                      bgHex: resolveTwBgHex(palette.gradoTd),
                      bold: true,
                      align: AlignmentType.CENTER,
                      size: 8,
                    }),
                  ]
                : []),
              makeDocxCell(
                formatSeccionWithCounts(
                  resolveDocenteSeccionLabel(row),
                  row.evaluadosCount,
                  row.rosterTotalCount
                ),
                {
                  rowSpan: 4,
                  bgHex: resolveTwBgHex(palette.proyYear1Bg),
                  bold: true,
                  align: AlignmentType.CENTER,
                  size: 8,
                }
              ),
              makeDocxCell(String(payload.year), { bgHex: resolveTwBgHex(palette.proyYear1Bg), bold: true, size: 8 }),
              makeDocxCell(formatTendencia(row.tendenciaDelta), { rowSpan: 4, bgHex: resolveTwBgHex(palette.proyTendenciaTd), bold: true, align: AlignmentType.CENTER, size: 8 }),
              ...hitos.flatMap((h, hIdx) => {
                const st = getHitoStageColorTheme(hIdx);
                const stat = row.hitos[h.index];
                return [
                  makeDocxCell(stat ? String(stat.satisfactorioCount ?? 0) : '—', { bgHex: st.bodyTintHex, bold: true, align: AlignmentType.CENTER, size: 8 }),
                  makeDocxCell(stat ? `${stat.satisfactorioPct ?? 0}%` : '—', { bgHex: st.bodyTintHex, bold: true, align: AlignmentType.CENTER, size: 8 }),
                ];
              }),
            ],
          }),
          new TableRow({
            children: [
              makeDocxCell(String(payload.year + 1), { bgHex: resolveTwBgHex(palette.proyYear2Bg), textHex: resolveTwTextHex(palette.proyYear2Text), bold: true, size: 8 }),
              ...hitos.flatMap((h, hIdx) => {
                const st = getHitoStageColorTheme(hIdx);
                const m = row.metasProximoAnio[h.index] || {};
                return [
                  makeDocxCell(m.cantidad || ' ', { bgHex: st.bodyTintHex, bold: true, align: AlignmentType.CENTER, size: 8 }),
                  makeDocxCell(formatMetaPctExport(m.porcentaje) || ' ', { bgHex: st.bodyTintHex, bold: true, align: AlignmentType.CENTER, size: 8 }),
                ];
              }),
            ],
          }),
          new TableRow({
            children: [
              makeDocxCell(' ', {
                rowSpan: 2,
                bgHex: resolveTwBgHex(palette.proyActividadesBg),
                size: 7.5,
              }),
              makeDocxCell(
                `ACTIVIDADES A IMPLEMENTAR PARA INCREMENTAR EL NIVEL SATISFACTORIO EL AÑO ${payload.year + 1}:`,
                { colSpan: hitos.length * 2, bgHex: resolveTwBgHex(palette.proyActividadesBg), bold: true, size: 7.5 }
              ),
            ],
          }),
          new TableRow({
            children: [
              makeDocxCell(row.actividadesProximoAnio || ' ', { colSpan: hitos.length * 2, size: 8 }),
            ],
          })
        );
      });
    } else {
      tableRows.push(
        new TableRow({
          tableHeader: true,
          children: [
            makeDocxCell('OBJETIVO', { rowSpan: 3, bgHex: resolveTwBgHex(palette.objetivoTh), textHex: resolveTwTextHex(palette.objetivoTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell('INDICADORES', { rowSpan: 3, bgHex: resolveTwBgHex(palette.indicadoresTh), textHex: resolveTwTextHex(palette.indicadoresTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell('GRADO', { rowSpan: 3, bgHex: resolveTwBgHex(palette.gradoTh), textHex: resolveTwTextHex(palette.gradoTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            ...(payload.isEspecialista
              ? []
              : [makeDocxCell('SECCIÓN', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER, size: 7.5 })]),
            makeDocxCell(payload.isEspecialista ? `PROYECCIÓN POR GRADO / ${(payload.territorioLabel || 'UGEL').toUpperCase()}` : 'PROYECCIÓN POR SECCIÓN / INSTITUCIÓN', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell('TENDENCIA', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyTendenciaTh), textHex: resolveTwTextHex(palette.proyTendenciaTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell(`METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`, { colSpan: hitos.length * 2, bgHex: resolveTwBgHex(palette.proyMetasHeaderTh), textHex: resolveTwTextHex(palette.proyMetasHeaderTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell('ACCIÓN ESTRATÉGICA', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell('ACTIVIDADES OPERATIVAS', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell('CRONOGRAMA / RESPONSABLE', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
          ],
        }),
        new TableRow({
          tableHeader: true,
          children: hitos.map((h, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            return makeDocxCell(h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre, {
              colSpan: 2,
              bgHex: st.headerBgHex,
              textHex: st.headerTextHex,
              bold: true,
              align: AlignmentType.CENTER,
              size: 7,
            });
          }),
        }),
        new TableRow({
          tableHeader: true,
          children: hitos.flatMap((_, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            return [
              makeDocxCell('N°', { bgHex: st.subHeaderBgHex, textHex: st.subHeaderTextHex, bold: true, align: AlignmentType.CENTER, size: 7 }),
              makeDocxCell('%', { bgHex: st.subHeaderBgHex, textHex: st.subHeaderTextHex, bold: true, align: AlignmentType.CENTER, size: 7 }),
            ];
          }),
        })
      );

      const isUnifiedAccionPorAreaWord = Boolean(payload.unifiedAccionPorArea);
      const isUnifiedAccionWord =
        isUnifiedAccionPorAreaWord ||
        (Boolean(payload.unifiedAccionPorNivelArea) && !payload.isEspecialista);
      const wordActionSpans = isUnifiedAccionWord
        ? isUnifiedAccionPorAreaWord
          ? computeAreaActionSubrowSpans(
              rows,
              hitos,
              payload.year,
              Boolean(payload.isEspecialista),
              payload.territorioLabel || 'UGEL'
            )
          : computeAreaNivelSubrowSpans(
              rows,
              hitos,
              payload.year,
              Boolean(payload.isEspecialista),
              payload.territorioLabel || 'UGEL'
            )
        : [];
      const wordDirObjSpans = isUnifiedObjetivoWord
        ? computeGroupedSubrowSpans(
            rows,
            (r) =>
              buildDirectorSectionSubrows(
                r,
                hitos,
                payload.year,
                Boolean(payload.isEspecialista),
                payload.territorioLabel || 'UGEL'
              ).length,
            (r) =>
              isUnifiedObjetivoGlobal
                ? '__GLOBAL__'
                : String(r.areaNombre || r.areaKey || '')
          )
        : [];
      const wordDirIndSpans = isUnifiedIndicadorWord
        ? computeGroupedSubrowSpans(
            rows,
            (r) =>
              buildDirectorSectionSubrows(
                r,
                hitos,
                payload.year,
                Boolean(payload.isEspecialista),
                payload.territorioLabel || 'UGEL'
              ).length,
            (r) => String(r.areaNombre || r.areaKey || '')
          )
        : [];
      rows.forEach((row, rowIdx) => {
        const dirSubrows = buildDirectorSectionSubrows(
          row,
          hitos,
          payload.year,
          Boolean(payload.isEspecialista),
          payload.territorioLabel || 'UGEL'
        );
        const spanCount = Math.max(1, dirSubrows.length);
        const actionGroupMeta = isUnifiedAccionWord ? wordActionSpans[rowIdx] : null;
        const objGroupMeta = isUnifiedObjetivoWord ? wordDirObjSpans[rowIdx] : null;
        const indGroupMeta = isUnifiedIndicadorWord ? wordDirIndSpans[rowIdx] : null;
        dirSubrows.forEach((sub, sIdx) => {
          const cells: DocxTableCell[] = [];
          if (sIdx === 0) {
            if (!objGroupMeta || objGroupMeta.isGroupStart) {
              cells.push(
                makeDocxCell(row.objetivo || ' ', {
                  rowSpan: objGroupMeta ? objGroupMeta.groupTotalSubrows : spanCount,
                  bgHex: resolveTwBgHex(palette.objetivoTd),
                  size: 7.5,
                })
              );
            }
            if (!indGroupMeta || indGroupMeta.isGroupStart) {
              cells.push(
                makeDocxCell(formatIndicadorText(row), {
                  rowSpan: indGroupMeta ? indGroupMeta.groupTotalSubrows : spanCount,
                  bgHex: resolveTwBgHex(palette.indicadoresTd),
                  size: 7.5,
                })
              );
            }
            cells.push(
              makeDocxCell(formatGradoText(row), { rowSpan: spanCount, bgHex: resolveTwBgHex(palette.gradoTd), bold: true, align: AlignmentType.CENTER, size: 7.5 })
            );
          }
          if (!payload.isEspecialista && sub.showSeccionCell) {
            cells.push(
              makeDocxCell(sub.seccionLabel, {
                rowSpan: sub.seccionRowSpan,
                bgHex: sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : resolveTwBgHex(palette.proyYear1Bg),
                bold: true,
                align: AlignmentType.CENTER,
                size: 7.5,
              })
            );
          }
          cells.push(
            makeDocxCell(sub.proyLabel, {
              bgHex: sub.isYear2 || sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : resolveTwBgHex(palette.proyYear1Bg),
              textHex: sub.isYear2 ? resolveTwTextHex(palette.proyYear2Text) : '0F172A',
              bold: true,
              size: 7,
            })
          );
          if (sIdx === 0) {
            cells.push(
              makeDocxCell(formatTendencia(row.tendenciaDelta), {
                rowSpan: spanCount,
                bgHex: resolveTwBgHex(palette.proyTendenciaTd),
                bold: true,
                align: AlignmentType.CENTER,
                size: 7.5,
              })
            );
          }
          sub.cells.forEach((cv, hIdx) => {
            const st = getHitoStageColorTheme(hIdx);
            cells.push(
              makeDocxCell(cv.n || ' ', { bgHex: st.bodyTintHex, bold: true, align: AlignmentType.CENTER, size: 7 }),
              makeDocxCell(cv.pct || ' ', { bgHex: st.bodyTintHex, bold: true, align: AlignmentType.CENTER, size: 7 })
            );
          });
          if (sIdx === 0) {
            if (!isUnifiedAccionWord || actionGroupMeta?.isGroupStart) {
              const actionRowSpan =
                isUnifiedAccionWord && actionGroupMeta
                  ? actionGroupMeta.groupTotalSubrows
                  : spanCount;
              cells.push(
                makeDocxCell(row.accionEstrategica || ' ', { rowSpan: actionRowSpan, size: 7.5 }),
                makeDocxCell(row.actividadesOperativas || ' ', { rowSpan: actionRowSpan, size: 7.5 }),
                makeDocxCell(row.cronogramaResponsable || ' ', { rowSpan: actionRowSpan, size: 7.5 })
              );
            }
          }
          tableRows.push(new TableRow({ children: cells }));
        });
      });
    }

    children.push(
      new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        layout: TableLayoutType.FIXED,
        rows: tableRows,
      })
    );
  }

  // Asegurar import usado para PageBreak en caso de compatibilidad futura
  void PageBreak;

  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            size: {
              orientation: PageOrientation.LANDSCAPE,
              width: 11906,
              height: 16838,
            },
            margin: {
              top: 560,
              bottom: 560,
              left: 560,
              right: 560,
            },
          },
        },
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerDownload(
    blob,
    `Gestion_Estrategica_${sanitizeFilename(payload.campanaNombre)}_${payload.year}.docx`
  );
}

export { EMPTY_ARBOL_OBJETIVOS, EMPTY_ARBOL_PROBLEMAS };
