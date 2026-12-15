import type ExcelJS from 'exceljs';
import type {
  TableCell as DocxTableCell,
  TableRow as DocxTableRow,
} from 'docx';
import { GestionEstrategicaTabKey } from '@/features/hooks/useGestionEstrategicaTabsConfig';
import { GestionEstrategicaPalette } from '@/components/gestion-estrategica/gestionEstrategicaPalettes';
import {
  ArbolObjetivosData,
  ArbolProblemasData,
  EMPTY_ARBOL_OBJETIVOS,
  EMPTY_ARBOL_PROBLEMAS,
} from '@/components/gestion-estrategica/ArbolesMatriz';
import {
  buildCameAxisInsumos,
  CAME_AXES,
  MatrizCameData,
} from '@/components/gestion-estrategica/MatrizCameCell';

export interface ExportNivelItem {
  nivel: string;
  count: number;
  percentage: number;
  bgHex: string;
  textHex: string;
}

export interface ExportMatrizRowData {
  rowKey: string;
  areaNombre: string;
  etapaNombre: string;
  indicador: string;
  gradoText: string;
  gradoLabel?: string;
  isGradoPromedio?: boolean;
  puntajeMaximo?: number | null;
  seccionesData?: Array<{
    seccion: string;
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
  institucion?: string;
  campanaNombre: string;
  year: number;
  isDocente: boolean;
  isEspecialista?: boolean;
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

function formatIndicadorText(row: ExportMatrizRowData): string {
  const header = `${row.areaNombre.toUpperCase()} (${row.etapaNombre})`;
  return row.indicador ? `${header}\n${row.indicador}` : `${header}\nSin indicador configurado`;
}

function formatGradoText(row: ExportMatrizRowData): string {
  const base = row.isGradoPromedio ? `${row.gradoText} (Promedio)` : row.gradoText;
  return row.puntajeMaximo !== null && row.puntajeMaximo !== undefined
    ? `${base}\nMáx: ${row.puntajeMaximo}`
    : base;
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
  const secciones = row.seccionesData || [];
  const secMetas = row.metasDirectorPorSeccion || {};
  const specs: DirectorSubrowSpec[] = [];

  secciones.forEach((sec) => {
    specs.push({
      seccionLabel: sec.seccion,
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
          pct: m.porcentaje ? `${m.porcentaje}%` : '',
        };
      }),
    });
  });

  specs.push({
    seccionLabel: isEspecialista ? 'Proy.' : 'P',
    showSeccionCell: true,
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
    seccionLabel: isEspecialista ? 'Proy.' : 'P',
    showSeccionCell: false,
    seccionRowSpan: 0,
    isYear2: true,
    isInstitucional: true,
    proyLabel: isEspecialista
      ? `${territorioLabel} ${year + 1}${nextGradoSuffix}`
      : `Institución al ${year + 1}${nextGradoSuffix}`,
    cells: hitos.map((h) => {
      const m = secMetas.__INSTITUCIONAL__?.[h.index] || {};
      const autoSum = secciones.reduce((acc, s) => {
        const v = Number(secMetas[s.seccion]?.[h.index]?.cantidad);
        return Number.isFinite(v) && v > 0 ? acc + v : acc;
      }, 0);
      return {
        n: m.cantidad || (autoSum > 0 ? String(autoSum) : ''),
        pct: m.porcentaje ? `${m.porcentaje}%` : '',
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
  const metaParts = [
    payload.institucion || null,
    `Campaña: ${payload.campanaNombre}`,
    `Año: ${payload.year}`,
    `Filas: ${payload.rows.length}`,
  ].filter(Boolean);
  const subCell = ws.getCell(2, 1);
  subCell.value = metaParts.join('   |   ');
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
    data: ArbolProblemasData | ArbolObjetivosData
  ) => {
    const tc = type === 'problemas' ? palette.treeProblemas : palette.treeObjetivos;
    const isProb = type === 'problemas';
    const pData = data as ArbolProblemasData;
    const oData = data as ArbolObjetivosData;

    const tiers: Array<{
      merged?: boolean;
      cols: Array<{ label: string; value: string; headerBg: string; headerTxt: string; bodyBg: string }>;
    }> = isProb
      ? [
          {
            merged: true,
            cols: [
              {
                label: 'EFECTO FINAL (CONSECUENCIAS EN LA TRAYECTORIA EDUCATIVA)',
                value: pData.efectoFinal || '',
                headerBg: resolveTwBgHex(tc.topBar),
                headerTxt: resolveTwTextHex(tc.topBar),
                bodyBg: 'FFFFFF',
              },
            ],
          },
          {
            cols: [
              {
                label: 'Efecto directo 1:',
                value: pData.efectoDirecto1 || '',
                headerBg: resolveTwBgHex(tc.upperBar),
                headerTxt: resolveTwTextHex(tc.upperBar),
                bodyBg: 'FFFFFF',
              },
              {
                label: 'Efecto directo 2:',
                value: pData.efectoDirecto2 || '',
                headerBg: resolveTwBgHex(tc.upperBar),
                headerTxt: resolveTwTextHex(tc.upperBar),
                bodyBg: 'FFFFFF',
              },
              {
                label: 'Efecto directo 3:',
                value: pData.efectoDirecto3 || '',
                headerBg: resolveTwBgHex(tc.upperBar),
                headerTxt: resolveTwTextHex(tc.upperBar),
                bodyBg: 'FFFFFF',
              },
            ],
          },
          {
            merged: true,
            cols: [
              {
                label: 'PROBLEMA',
                value: pData.problema || '',
                headerBg: resolveTwBgHex(tc.centerBar),
                headerTxt: resolveTwTextHex(tc.centerBar, 'FFFFFF'),
                bodyBg: resolveTwBgHex(tc.centerBody, 'FFF1F2'),
              },
            ],
          },
          {
            cols: [
              {
                label: 'Causa directa 1:',
                value: pData.causaDirecta1 || '',
                headerBg: resolveTwBgHex(tc.lowerUpperBar),
                headerTxt: resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF'),
                bodyBg: 'FFFFFF',
              },
              {
                label: 'Causa directa 2:',
                value: pData.causaDirecta2 || '',
                headerBg: resolveTwBgHex(tc.lowerUpperBar),
                headerTxt: resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF'),
                bodyBg: 'FFFFFF',
              },
              {
                label: 'Causa directa 3:',
                value: pData.causaDirecta3 || '',
                headerBg: resolveTwBgHex(tc.lowerUpperBar),
                headerTxt: resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF'),
                bodyBg: 'FFFFFF',
              },
            ],
          },
          {
            cols: [
              {
                label: 'Causa indirecta 1.1.',
                value: pData.causaIndirecta1_1 || '',
                headerBg: resolveTwBgHex(tc.lowerBottomBar),
                headerTxt: resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF'),
                bodyBg: 'FFFFFF',
              },
              {
                label: 'Causa indirecta 2.1.',
                value: pData.causaIndirecta2_1 || '',
                headerBg: resolveTwBgHex(tc.lowerBottomBar),
                headerTxt: resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF'),
                bodyBg: 'FFFFFF',
              },
              {
                label: 'Causa indirecta 3.1.',
                value: pData.causaIndirecta3_1 || '',
                headerBg: resolveTwBgHex(tc.lowerBottomBar),
                headerTxt: resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF'),
                bodyBg: 'FFFFFF',
              },
            ],
          },
        ]
      : [
          {
            merged: true,
            cols: [
              {
                label: 'FIN ÚLTIMO',
                value: oData.finUltimo || '',
                headerBg: resolveTwBgHex(tc.topBar),
                headerTxt: resolveTwTextHex(tc.topBar),
                bodyBg: 'FFFFFF',
              },
            ],
          },
          {
            cols: [
              {
                label: 'Fin directo 1:',
                value: oData.finDirecto1 || '',
                headerBg: resolveTwBgHex(tc.upperBar),
                headerTxt: resolveTwTextHex(tc.upperBar),
                bodyBg: 'FFFFFF',
              },
              {
                label: 'Fin directo 2:',
                value: oData.finDirecto2 || '',
                headerBg: resolveTwBgHex(tc.upperBar),
                headerTxt: resolveTwTextHex(tc.upperBar),
                bodyBg: 'FFFFFF',
              },
              {
                label: 'Fin directo 3:',
                value: oData.finDirecto3 || '',
                headerBg: resolveTwBgHex(tc.upperBar),
                headerTxt: resolveTwTextHex(tc.upperBar),
                bodyBg: 'FFFFFF',
              },
            ],
          },
          {
            merged: true,
            cols: [
              {
                label: 'OBJETIVO CENTRAL',
                value: oData.objetivoCentral || '',
                headerBg: resolveTwBgHex(tc.centerBar),
                headerTxt: resolveTwTextHex(tc.centerBar, 'FFFFFF'),
                bodyBg: resolveTwBgHex(tc.centerBody, 'F0FDFA'),
              },
            ],
          },
          {
            cols: [
              {
                label: 'Medio (Estrategia de solución) 1:',
                value: oData.medio1 || '',
                headerBg: resolveTwBgHex(tc.lowerUpperBar),
                headerTxt: resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF'),
                bodyBg: 'FFFFFF',
              },
              {
                label: 'Estrategia de solución 2:',
                value: oData.medio2 || '',
                headerBg: resolveTwBgHex(tc.lowerUpperBar),
                headerTxt: resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF'),
                bodyBg: 'FFFFFF',
              },
              {
                label: 'Estrategia de solución 3:',
                value: oData.medio3 || '',
                headerBg: resolveTwBgHex(tc.lowerUpperBar),
                headerTxt: resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF'),
                bodyBg: 'FFFFFF',
              },
            ],
          },
          {
            cols: [
              {
                label: 'Medio fundamental 1.1.',
                value: oData.medioFundamental1_1 || '',
                headerBg: resolveTwBgHex(tc.lowerBottomBar),
                headerTxt: resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF'),
                bodyBg: 'FFFFFF',
              },
              {
                label: 'Medio fundamental 2.1.',
                value: oData.medioFundamental2_1 || '',
                headerBg: resolveTwBgHex(tc.lowerBottomBar),
                headerTxt: resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF'),
                bodyBg: 'FFFFFF',
              },
              {
                label: 'Medio fundamental 3.1.',
                value: oData.medioFundamental3_1 || '',
                headerBg: resolveTwBgHex(tc.lowerBottomBar),
                headerTxt: resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF'),
                bodyBg: 'FFFFFF',
              },
            ],
          },
        ];

    let curRow = startRow;
    tiers.forEach((tier) => {
      if (tier.merged) {
        const c = tier.cols[0];
        ws.mergeCells(curRow, startCol, curRow, startCol + 2);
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

        ws.mergeCells(curRow + 1, startCol, curRow + 1, startCol + 2);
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
    const proyColsCount = payload.isDocente
      ? 1 + hitos.length * 2
      : 2 + hitos.length * 2 + 3;
    const totalCols = 3 + 3 + 4 + 3 + 3 + proyColsCount + 1;
    let r = addExcelBanner(ws, totalCols, payload, tabLabels.general);

    const colWidths = [
      28, 34, 15, 18, 12, 10, 26, 26, 26, 26, 22, 22, 22, 22, 22, 22,
      ...(payload.isDocente
        ? [18, ...hitos.flatMap(() => [9, 9])]
        : [10, 22, ...hitos.flatMap(() => [9, 9]), 26, 26, 24]),
      14,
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

    if (payload.isDocente) {
      topHeaders.push(
        { label: 'PROYECCIÓN POR INSTITUCIÓN Y SECCIÓN', col: 17, vSpan: headerDepth, bg: resolveTwBgHex(palette.proyHeaderTh), txt: resolveTwTextHex(palette.proyHeaderTh) },
        { label: `METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`, col: 18, span: hitos.length * 2, bg: resolveTwBgHex(palette.proyMetasHeaderTh), txt: resolveTwTextHex(palette.proyMetasHeaderTh) },
        { label: 'TENDENCIA', col: 18 + hitos.length * 2, vSpan: headerDepth, bg: resolveTwBgHex(palette.proyTendenciaTh), txt: resolveTwTextHex(palette.proyTendenciaTh) }
      );
    } else {
      const metasEndCol = 18 + hitos.length * 2;
      topHeaders.push(
        { label: 'SECCIÓN', col: 17, vSpan: headerDepth, bg: resolveTwBgHex(palette.proyHeaderTh), txt: resolveTwTextHex(palette.proyHeaderTh) },
        {
        label: payload.isEspecialista
          ? 'PROYECCIÓN POR SECCIÓN / UGEL'
          : 'PROYECCIÓN POR SECCIÓN / INSTITUCIÓN',
        col: 18,
        vSpan: headerDepth,
        bg: resolveTwBgHex(palette.proyHeaderTh),
        txt: resolveTwTextHex(palette.proyHeaderTh),
      },
        { label: `METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`, col: 19, span: hitos.length * 2, bg: resolveTwBgHex(palette.proyMetasHeaderTh), txt: resolveTwTextHex(palette.proyMetasHeaderTh) },
        { label: 'ACCIÓN ESTRATÉGICA', col: metasEndCol + 1, vSpan: headerDepth, bg: resolveTwBgHex(palette.proyHeaderTh), txt: resolveTwTextHex(palette.proyHeaderTh) },
        { label: 'ACTIVIDADES OPERATIVAS', col: metasEndCol + 2, vSpan: headerDepth, bg: resolveTwBgHex(palette.proyHeaderTh), txt: resolveTwTextHex(palette.proyHeaderTh) },
        { label: 'CRONOGRAMA / RESPONSABLE', col: metasEndCol + 3, vSpan: headerDepth, bg: resolveTwBgHex(palette.proyHeaderTh), txt: resolveTwTextHex(palette.proyHeaderTh) },
        { label: 'TENDENCIA', col: metasEndCol + 4, vSpan: headerDepth, bg: resolveTwBgHex(palette.proyTendenciaTh), txt: resolveTwTextHex(palette.proyTendenciaTh) }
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

    const metasStartCol = payload.isDocente ? 18 : 19;
    hitos.forEach((h, idx) => {
      const c = metasStartCol + idx * 2;
      ws.mergeCells(r + 1, c, r + 1, c + 1);
      const hCell = ws.getCell(r + 1, c);
      hCell.value = h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre;
      styleExcelCell(hCell, {
        bgHex: resolveTwBgHex(palette.proyHitoSubTh),
        textHex: resolveTwTextHex(palette.proyHitoSubTh),
        bold: true,
        size: 8,
        align: 'center',
      });

      const nCell = ws.getCell(r + 2, c);
      nCell.value = 'N°';
      styleExcelCell(nCell, {
        bgHex: resolveTwBgHex(palette.proySubRowTh),
        textHex: resolveTwTextHex(palette.proySubRowTh),
        bold: true,
        size: 8,
        align: 'center',
      });
      const pCell = ws.getCell(r + 2, c + 1);
      pCell.value = '%';
      styleExcelCell(pCell, {
        bgHex: resolveTwBgHex(palette.proySubRowTh),
        textHex: resolveTwTextHex(palette.proySubRowTh),
        bold: true,
        size: 8,
        align: 'center',
      });
    });

    r += headerDepth;

    rows.forEach((row) => {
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

      const fixedCols: Array<{ col: number; val: string; bg: string; align?: 'left' | 'center' }> = [
        { col: 1, val: row.objetivo || '', bg: resolveTwBgHex(palette.objetivoTd) },
        { col: 2, val: formatIndicadorText(row), bg: resolveTwBgHex(palette.indicadoresTd) },
        { col: 3, val: formatGradoText(row), bg: resolveTwBgHex(palette.gradoTd), align: 'center' },
        { col: 7, val: row.fortalezas || '', bg: resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF') },
        { col: 8, val: row.debilidades || '', bg: resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF') },
        { col: 9, val: row.amenazas || '', bg: resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF') },
        { col: 10, val: row.oportunidades || '', bg: resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF') },
      ];
      fixedCols.forEach((fc) => {
        ws.mergeCells(startRow, fc.col, endRow, fc.col);
        const cell = ws.getCell(startRow, fc.col);
        cell.value = fc.val;
        styleExcelCell(cell, { bgHex: fc.bg, textHex: '0F172A', size: 9, align: fc.align || 'left', vAlign: 'top' });
      });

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
      writeExcelTreeBlock(ws, startRow, 11, 'problemas', row.arbolProblemas);
      writeExcelTreeBlock(ws, startRow, 14, 'objetivos', row.arbolObjetivos);

      // Proyección y Tendencia
      if (payload.isDocente) {
        // Row startRow: año vigente
        const y1Cell = ws.getCell(startRow, 17);
        y1Cell.value = payload.year;
        styleExcelCell(y1Cell, { bgHex: resolveTwBgHex(palette.proyYear1Bg), bold: true, size: 9 });
        hitos.forEach((h, idx) => {
          const stat = row.hitos[h.index];
          const cN = ws.getCell(startRow, 18 + idx * 2);
          cN.value = stat ? stat.satisfactorioCount ?? 0 : '—';
          styleExcelCell(cN, { bgHex: 'FFFFFF', bold: true, size: 9, align: 'center' });
          const cP = ws.getCell(startRow, 19 + idx * 2);
          cP.value = stat ? `${stat.satisfactorioPct ?? 0}%` : '—';
          styleExcelCell(cP, { bgHex: 'FFFFFF', bold: true, size: 9, align: 'center' });
        });

        // Row startRow+1: próximo año metas
        const y2Cell = ws.getCell(startRow + 1, 17);
        y2Cell.value = payload.year + 1;
        styleExcelCell(y2Cell, {
          bgHex: resolveTwBgHex(palette.proyYear2Bg),
          textHex: resolveTwTextHex(palette.proyYear2Text),
          bold: true,
          size: 9,
        });
        hitos.forEach((h, idx) => {
          const m = row.metasProximoAnio[h.index] || {};
          const cN = ws.getCell(startRow + 1, 18 + idx * 2);
          cN.value = m.cantidad || '';
          styleExcelCell(cN, { bgHex: 'FFFFFF', bold: true, size: 9, align: 'center' });
          const cP = ws.getCell(startRow + 1, 19 + idx * 2);
          cP.value = m.porcentaje ? `${m.porcentaje}%` : '';
          styleExcelCell(cP, { bgHex: 'FFFFFF', bold: true, size: 9, align: 'center' });
        });

        // Rows startRow+2 .. endRow: Actividades
        ws.mergeCells(startRow + 2, 17, startRow + 2, 17 + hitos.length * 2);
        const actLbl = ws.getCell(startRow + 2, 17);
        actLbl.value = `ACTIVIDADES A IMPLEMENTAR PARA INCREMENTAR EL NIVEL SATISFACTORIO EL AÑO ${payload.year + 1}:`;
        styleExcelCell(actLbl, {
          bgHex: resolveTwBgHex(palette.proyActividadesBg),
          bold: true,
          size: 8,
        });
        ws.mergeCells(startRow + 3, 17, endRow, 17 + hitos.length * 2);
        const actVal = ws.getCell(startRow + 3, 17);
        actVal.value = row.actividadesProximoAnio || '';
        styleExcelCell(actVal, { bgHex: 'FFFFFF', size: 9, vAlign: 'top' });

        ws.mergeCells(startRow, 18 + hitos.length * 2, endRow, 18 + hitos.length * 2);
        const tendCell = ws.getCell(startRow, 18 + hitos.length * 2);
        tendCell.value = formatTendencia(row.tendenciaDelta);
        styleExcelCell(tendCell, {
          bgHex: resolveTwBgHex(palette.proyTendenciaTd),
          bold: true,
          size: 9,
          align: 'center',
        });
      } else {
        dirSubrows.forEach((sub, sIdx) => {
          const curR = startRow + sIdx;
          if (sub.showSeccionCell) {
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
          const cLbl = ws.getCell(curR, 18);
          cLbl.value = sub.proyLabel;
          styleExcelCell(cLbl, {
            bgHex: sub.isYear2 || sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : resolveTwBgHex(palette.proyYear1Bg),
            textHex: sub.isYear2 ? resolveTwTextHex(palette.proyYear2Text) : '0F172A',
            bold: true,
            size: 8,
          });
          sub.cells.forEach((cellVal, hIdx) => {
            const cN = ws.getCell(curR, 19 + hIdx * 2);
            cN.value = cellVal.n;
            styleExcelCell(cN, { bgHex: sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : 'FFFFFF', bold: true, size: 9, align: 'center' });
            const cP = ws.getCell(curR, 20 + hIdx * 2);
            cP.value = cellVal.pct;
            styleExcelCell(cP, { bgHex: sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : 'FFFFFF', bold: true, size: 9, align: 'center' });
          });
        });

        const metasEndCol = 18 + hitos.length * 2;
        [
          { col: metasEndCol + 1, val: row.accionEstrategica || '', bg: 'FFFFFF' },
          { col: metasEndCol + 2, val: row.actividadesOperativas || '', bg: 'FFFFFF' },
          { col: metasEndCol + 3, val: row.cronogramaResponsable || '', bg: 'FFFFFF' },
        ].forEach((tx) => {
          ws.mergeCells(startRow, tx.col, endRow, tx.col);
          const cell = ws.getCell(startRow, tx.col);
          cell.value = tx.val;
          styleExcelCell(cell, { bgHex: tx.bg, size: 9, vAlign: 'top' });
        });
        ws.mergeCells(startRow, metasEndCol + 4, endRow, metasEndCol + 4);
        const tendCell = ws.getCell(startRow, metasEndCol + 4);
        tendCell.value = formatTendencia(row.tendenciaDelta);
        styleExcelCell(tendCell, { bgHex: resolveTwBgHex(palette.proyTendenciaTd), bold: true, size: 9, align: 'center' });
      }

      r = endRow + 1;
    });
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

    rows.forEach((row) => {
      const lvls = row.levels.length > 0 ? row.levels : [{ nivel: 'Sin datos', count: 0, percentage: 0, bgHex: '#F1F5F9', textHex: '#0F172A' }];
      const startRow = r;
      const endRow = r + lvls.length - 1;
      if (endRow > startRow) {
        ws.mergeCells(startRow, 1, endRow, 1);
        ws.mergeCells(startRow, 2, endRow, 2);
      }
      const cInd = ws.getCell(startRow, 1);
      cInd.value = formatIndicadorText(row);
      styleExcelCell(cInd, { bgHex: resolveTwBgHex(palette.indicadoresTd), size: 9 });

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

    rows.forEach((row) => {
      ws.getRow(r).height = 68;
      const vals = [
        { v: formatIndicadorText(row), bg: resolveTwBgHex(palette.indicadoresTd), align: 'left' as const },
        { v: formatGradoText(row), bg: resolveTwBgHex(palette.gradoTd), align: 'center' as const },
        { v: row.fortalezas || '', bg: resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF'), align: 'left' as const },
        { v: row.debilidades || '', bg: resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF'), align: 'left' as const },
        { v: row.amenazas || '', bg: resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF'), align: 'left' as const },
        { v: row.oportunidades || '', bg: resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF'), align: 'left' as const },
      ];
      vals.forEach((item, idx) => {
        const c = ws.getCell(r, idx + 1);
        c.value = item.v;
        styleExcelCell(c, { bgHex: item.bg, size: 9, align: item.align, vAlign: 'top' });
      });
      r += 1;
    });
  }

  // =========================================================================
  // HOJAS 4 y 5: ÁRBOL DE PROBLEMAS y ÁRBOL DE OBJETIVOS
  // =========================================================================
  (['problemas', 'objetivos'] as const).forEach((treeType) => {
    const label = treeType === 'problemas' ? tabLabels['arbol-problemas'] : tabLabels['arbol-objetivos'];
    const treeTh = treeType === 'problemas' ? palette.arbolProblemasTh : palette.arbolObjetivosTh;
    const ws = initSheet(label);
    let r = addExcelBanner(ws, 5, payload, label);
    [38, 16, 28, 28, 28].forEach((w, i) => (ws.getColumn(i + 1).width = w));

    ws.getRow(r).height = 26;
    const c1 = ws.getCell(r, 1);
    c1.value = 'INDICADORES';
    styleExcelCell(c1, { bgHex: resolveTwBgHex(palette.indicadoresTh), textHex: resolveTwTextHex(palette.indicadoresTh), bold: true, align: 'center' });

    const c2 = ws.getCell(r, 2);
    c2.value = 'GRADO';
    styleExcelCell(c2, { bgHex: resolveTwBgHex(palette.gradoTh), textHex: resolveTwTextHex(palette.gradoTh), bold: true, align: 'center' });

    ws.mergeCells(r, 3, r, 5);
    const c3 = ws.getCell(r, 3);
    c3.value = label.toUpperCase();
    styleExcelCell(c3, { bgHex: resolveTwBgHex(treeTh), textHex: resolveTwTextHex(treeTh), bold: true, align: 'center' });
    r += 1;

    rows.forEach((row) => {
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
        treeType === 'problemas' ? row.arbolProblemas : row.arbolObjetivos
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

    rows.forEach((row) => {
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
    const totalCols = payload.isDocente
      ? 4 + hitos.length * 2 + 1
      : 3 + 2 + hitos.length * 2 + 4;
    let r = addExcelBanner(ws, totalCols, payload, tabLabels.proyeccion);
    const widths = [
      28,
      34,
      14,
      ...(payload.isDocente
        ? [18, ...hitos.flatMap(() => [9, 9])]
        : [10, 22, ...hitos.flatMap(() => [9, 9]), 26, 26, 24]),
      14,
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

    if (payload.isDocente) {
      ws.mergeCells(r, 4, r + 2, 4);
      ws.mergeCells(r, 5, r, 4 + hitos.length * 2);
      ws.mergeCells(r, 5 + hitos.length * 2, r + 2, 5 + hitos.length * 2);

      const hProy = ws.getCell(r, 4);
      hProy.value = 'PROYECCIÓN POR INSTITUCIÓN Y SECCIÓN';
      styleExcelCell(hProy, { bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, size: 9, align: 'center' });

      const hMetas = ws.getCell(r, 5);
      hMetas.value = `METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`;
      styleExcelCell(hMetas, { bgHex: resolveTwBgHex(palette.proyMetasHeaderTh), textHex: resolveTwTextHex(palette.proyMetasHeaderTh), bold: true, size: 9, align: 'center' });

      hitos.forEach((h, idx) => {
        const c = 5 + idx * 2;
        ws.mergeCells(r + 1, c, r + 1, c + 1);
        const hc = ws.getCell(r + 1, c);
        hc.value = h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre;
        styleExcelCell(hc, { bgHex: resolveTwBgHex(palette.proyHitoSubTh), textHex: resolveTwTextHex(palette.proyHitoSubTh), bold: true, size: 8, align: 'center' });

        const cn = ws.getCell(r + 2, c);
        cn.value = 'N°';
        styleExcelCell(cn, { bgHex: resolveTwBgHex(palette.proySubRowTh), textHex: resolveTwTextHex(palette.proySubRowTh), bold: true, size: 8, align: 'center' });
        const cp = ws.getCell(r + 2, c + 1);
        cp.value = '%';
        styleExcelCell(cp, { bgHex: resolveTwBgHex(palette.proySubRowTh), textHex: resolveTwTextHex(palette.proySubRowTh), bold: true, size: 8, align: 'center' });
      });

      const hTend = ws.getCell(r, 5 + hitos.length * 2);
      hTend.value = 'TENDENCIA';
      styleExcelCell(hTend, { bgHex: resolveTwBgHex(palette.proyTendenciaTh), textHex: resolveTwTextHex(palette.proyTendenciaTh), bold: true, align: 'center' });
    } else {
      const metasEndCol = 5 + hitos.length * 2;
      ws.mergeCells(r, 4, r + 2, 4);
      ws.mergeCells(r, 5, r + 2, 5);
      ws.mergeCells(r, 6, r, metasEndCol);
      ws.mergeCells(r, metasEndCol + 1, r + 2, metasEndCol + 1);
      ws.mergeCells(r, metasEndCol + 2, r + 2, metasEndCol + 2);
      ws.mergeCells(r, metasEndCol + 3, r + 2, metasEndCol + 3);
      ws.mergeCells(r, metasEndCol + 4, r + 2, metasEndCol + 4);

      const hSec = ws.getCell(r, 4);
      hSec.value = 'SECCIÓN';
      styleExcelCell(hSec, { bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, size: 9, align: 'center' });

      const hProy = ws.getCell(r, 5);
      hProy.value = payload.isEspecialista
        ? `PROYECCIÓN POR SECCIÓN / ${(payload.territorioLabel || 'UGEL').toUpperCase()}`
        : 'PROYECCIÓN POR SECCIÓN / INSTITUCIÓN';
      styleExcelCell(hProy, { bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, size: 9, align: 'center' });

      const hMetas = ws.getCell(r, 6);
      hMetas.value = `METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`;
      styleExcelCell(hMetas, { bgHex: resolveTwBgHex(palette.proyMetasHeaderTh), textHex: resolveTwTextHex(palette.proyMetasHeaderTh), bold: true, size: 9, align: 'center' });

      hitos.forEach((h, idx) => {
        const c = 6 + idx * 2;
        ws.mergeCells(r + 1, c, r + 1, c + 1);
        const hc = ws.getCell(r + 1, c);
        hc.value = h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre;
        styleExcelCell(hc, { bgHex: resolveTwBgHex(palette.proyHitoSubTh), textHex: resolveTwTextHex(palette.proyHitoSubTh), bold: true, size: 8, align: 'center' });

        const cn = ws.getCell(r + 2, c);
        cn.value = 'N°';
        styleExcelCell(cn, { bgHex: resolveTwBgHex(palette.proySubRowTh), textHex: resolveTwTextHex(palette.proySubRowTh), bold: true, size: 8, align: 'center' });
        const cp = ws.getCell(r + 2, c + 1);
        cp.value = '%';
        styleExcelCell(cp, { bgHex: resolveTwBgHex(palette.proySubRowTh), textHex: resolveTwTextHex(palette.proySubRowTh), bold: true, size: 8, align: 'center' });
      });

      [
        { col: metasEndCol + 1, label: 'ACCIÓN ESTRATÉGICA' },
        { col: metasEndCol + 2, label: 'ACTIVIDADES OPERATIVAS' },
        { col: metasEndCol + 3, label: 'CRONOGRAMA / RESPONSABLE' },
      ].forEach((hdr) => {
        const cell = ws.getCell(r, hdr.col);
        cell.value = hdr.label;
        styleExcelCell(cell, { bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, size: 9, align: 'center' });
      });

      const hTend = ws.getCell(r, metasEndCol + 4);
      hTend.value = 'TENDENCIA';
      styleExcelCell(hTend, { bgHex: resolveTwBgHex(palette.proyTendenciaTh), textHex: resolveTwTextHex(palette.proyTendenciaTh), bold: true, size: 9, align: 'center' });
    }

    r += depth;

    rows.forEach((row) => {
      if (payload.isDocente) {
        const startRow = r;
        const endRow = r + 3;
        [
          { col: 1, val: row.objetivo || '', bg: resolveTwBgHex(palette.objetivoTd), align: 'left' as const },
          { col: 2, val: formatIndicadorText(row), bg: resolveTwBgHex(palette.indicadoresTd), align: 'left' as const },
          { col: 3, val: formatGradoText(row), bg: resolveTwBgHex(palette.gradoTd), align: 'center' as const },
        ].forEach((fc) => {
          ws.mergeCells(startRow, fc.col, endRow, fc.col);
          const c = ws.getCell(startRow, fc.col);
          c.value = fc.val;
          styleExcelCell(c, { bgHex: fc.bg, size: 9, align: fc.align, vAlign: 'top' });
        });

        const y1 = ws.getCell(startRow, 4);
        y1.value = payload.year;
        styleExcelCell(y1, { bgHex: resolveTwBgHex(palette.proyYear1Bg), bold: true, size: 9 });
        hitos.forEach((h, idx) => {
          const stat = row.hitos[h.index];
          const cn = ws.getCell(startRow, 5 + idx * 2);
          cn.value = stat ? stat.satisfactorioCount ?? 0 : '—';
          styleExcelCell(cn, { bgHex: 'FFFFFF', bold: true, size: 9, align: 'center' });
          const cp = ws.getCell(startRow, 6 + idx * 2);
          cp.value = stat ? `${stat.satisfactorioPct ?? 0}%` : '—';
          styleExcelCell(cp, { bgHex: 'FFFFFF', bold: true, size: 9, align: 'center' });
        });

        const y2 = ws.getCell(startRow + 1, 4);
        y2.value = payload.year + 1;
        styleExcelCell(y2, { bgHex: resolveTwBgHex(palette.proyYear2Bg), textHex: resolveTwTextHex(palette.proyYear2Text), bold: true, size: 9 });
        hitos.forEach((h, idx) => {
          const m = row.metasProximoAnio[h.index] || {};
          const cn = ws.getCell(startRow + 1, 5 + idx * 2);
          cn.value = m.cantidad || '';
          styleExcelCell(cn, { bgHex: 'FFFFFF', bold: true, size: 9, align: 'center' });
          const cp = ws.getCell(startRow + 1, 6 + idx * 2);
          cp.value = m.porcentaje ? `${m.porcentaje}%` : '';
          styleExcelCell(cp, { bgHex: 'FFFFFF', bold: true, size: 9, align: 'center' });
        });

        ws.mergeCells(startRow + 2, 4, startRow + 2, 4 + hitos.length * 2);
        const actLbl = ws.getCell(startRow + 2, 4);
        actLbl.value = `ACTIVIDADES A IMPLEMENTAR PARA INCREMENTAR EL NIVEL SATISFACTORIO EL AÑO ${payload.year + 1}:`;
        styleExcelCell(actLbl, { bgHex: resolveTwBgHex(palette.proyActividadesBg), bold: true, size: 8 });

        ws.mergeCells(startRow + 3, 4, endRow, 4 + hitos.length * 2);
        const actVal = ws.getCell(startRow + 3, 4);
        actVal.value = row.actividadesProximoAnio || '';
        styleExcelCell(actVal, { bgHex: 'FFFFFF', size: 9, vAlign: 'top' });
        ws.getRow(startRow + 3).height = 46;

        ws.mergeCells(startRow, 5 + hitos.length * 2, endRow, 5 + hitos.length * 2);
        const tend = ws.getCell(startRow, 5 + hitos.length * 2);
        tend.value = formatTendencia(row.tendenciaDelta);
        styleExcelCell(tend, { bgHex: resolveTwBgHex(palette.proyTendenciaTd), bold: true, size: 9, align: 'center' });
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
        const metasEndCol = 5 + hitos.length * 2;

        [
          { col: 1, val: row.objetivo || '', bg: resolveTwBgHex(palette.objetivoTd), align: 'left' as const },
          { col: 2, val: formatIndicadorText(row), bg: resolveTwBgHex(palette.indicadoresTd), align: 'left' as const },
          { col: 3, val: formatGradoText(row), bg: resolveTwBgHex(palette.gradoTd), align: 'center' as const },
        ].forEach((fc) => {
          if (endRow > startRow) ws.mergeCells(startRow, fc.col, endRow, fc.col);
          const c = ws.getCell(startRow, fc.col);
          c.value = fc.val;
          styleExcelCell(c, { bgHex: fc.bg, size: 9, align: fc.align, vAlign: 'top' });
        });

        dirSubrows.forEach((sub, sIdx) => {
          const curR = startRow + sIdx;
          ws.getRow(curR).height = 22;
          if (sub.showSeccionCell) {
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
          const cLbl = ws.getCell(curR, 5);
          cLbl.value = sub.proyLabel;
          styleExcelCell(cLbl, {
            bgHex: sub.isYear2 || sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : resolveTwBgHex(palette.proyYear1Bg),
            textHex: sub.isYear2 ? resolveTwTextHex(palette.proyYear2Text) : '0F172A',
            bold: true,
            size: 8,
          });
          sub.cells.forEach((cellVal, hIdx) => {
            const cn = ws.getCell(curR, 6 + hIdx * 2);
            cn.value = cellVal.n;
            styleExcelCell(cn, { bgHex: sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : 'FFFFFF', bold: true, size: 9, align: 'center' });
            const cp = ws.getCell(curR, 7 + hIdx * 2);
            cp.value = cellVal.pct;
            styleExcelCell(cp, { bgHex: sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : 'FFFFFF', bold: true, size: 9, align: 'center' });
          });
        });

        [
          { col: metasEndCol + 1, val: row.accionEstrategica || '' },
          { col: metasEndCol + 2, val: row.actividadesOperativas || '' },
          { col: metasEndCol + 3, val: row.cronogramaResponsable || '' },
        ].forEach((tx) => {
          if (endRow > startRow) ws.mergeCells(startRow, tx.col, endRow, tx.col);
          const c = ws.getCell(startRow, tx.col);
          c.value = tx.val;
          styleExcelCell(c, { bgHex: 'FFFFFF', size: 9, vAlign: 'top' });
        });

        if (endRow > startRow) ws.mergeCells(startRow, metasEndCol + 4, endRow, metasEndCol + 4);
        const tend = ws.getCell(startRow, metasEndCol + 4);
        tend.value = formatTendencia(row.tendenciaDelta);
        styleExcelCell(tend, { bgHex: resolveTwBgHex(palette.proyTendenciaTd), bold: true, size: 9, align: 'center' });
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
    const meta = [
      payload.institucion || null,
      `Campaña: ${payload.campanaNombre}`,
      `Año: ${payload.year}`,
    ]
      .filter(Boolean)
      .join('  |  ');
    doc.text(meta, 14, 20);
    return 26;
  };

  // --- MATRIZ 1: EVALUACIÓN DE CIERRE ---
  {
    const startY = drawPageHeader(tabLabels['evaluacion-cierre']);
    const evalBody: any[] = [];
    rows.forEach((row) => {
      const lvls = row.levels.length > 0 ? row.levels : [{ nivel: 'Sin datos', count: 0, percentage: 0, bgHex: '#F1F5F9', textHex: '#0F172A' }];
      lvls.forEach((lvl, idx) => {
        const rowCells: any[] = [];
        if (idx === 0) {
          rowCells.push({
            content: formatIndicadorText(row),
            rowSpan: lvls.length,
            styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTd)), textColor: [15, 23, 42] },
          });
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
      body: rows.map((row) => [
        { content: formatIndicadorText(row), styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTd)), textColor: [15, 23, 42] } },
        { content: formatGradoText(row), styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTd)), textColor: [15, 23, 42], fontStyle: 'bold', halign: 'center', valign: 'middle' } },
        { content: row.fortalezas || '', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF')) } },
        { content: row.debilidades || '', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF')) } },
        { content: row.amenazas || '', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF')) } },
        { content: row.oportunidades || '', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF')) } },
      ]),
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
    rows.forEach((row) => {
      const pData = row.arbolProblemas;
      const oData = row.arbolObjetivos;
      const isProb = treeType === 'problemas';

      const rowsSpec: Array<any[]> = isProb
        ? [
            [{ content: 'EFECTO FINAL (CONSECUENCIAS EN LA TRAYECTORIA EDUCATIVA)', colSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.topBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.topBar)), fontStyle: 'bold', halign: 'center' } }],
            [{ content: pData.efectoFinal || ' ', colSpan: 3 }],
            [
              { content: 'Efecto directo 1:', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.upperBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.upperBar)), fontStyle: 'bold', halign: 'center' } },
              { content: 'Efecto directo 2:', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.upperBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.upperBar)), fontStyle: 'bold', halign: 'center' } },
              { content: 'Efecto directo 3:', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.upperBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.upperBar)), fontStyle: 'bold', halign: 'center' } },
            ],
            [pData.efectoDirecto1 || ' ', pData.efectoDirecto2 || ' ', pData.efectoDirecto3 || ' '],
            [{ content: 'PROBLEMA', colSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.centerBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.centerBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } }],
            [{ content: pData.problema || ' ', colSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.centerBody, 'FFF1F2')) } }],
            [
              { content: 'Causa directa 1:', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.lowerUpperBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } },
              { content: 'Causa directa 2:', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.lowerUpperBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } },
              { content: 'Causa directa 3:', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.lowerUpperBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } },
            ],
            [pData.causaDirecta1 || ' ', pData.causaDirecta2 || ' ', pData.causaDirecta3 || ' '],
            [
              { content: 'Causa indirecta 1.1.', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.lowerBottomBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } },
              { content: 'Causa indirecta 2.1.', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.lowerBottomBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } },
              { content: 'Causa indirecta 3.1.', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.lowerBottomBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } },
            ],
            [pData.causaIndirecta1_1 || ' ', pData.causaIndirecta2_1 || ' ', pData.causaIndirecta3_1 || ' '],
          ]
        : [
            [{ content: 'FIN ÚLTIMO', colSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.topBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.topBar)), fontStyle: 'bold', halign: 'center' } }],
            [{ content: oData.finUltimo || ' ', colSpan: 3 }],
            [
              { content: 'Fin directo 1:', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.upperBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.upperBar)), fontStyle: 'bold', halign: 'center' } },
              { content: 'Fin directo 2:', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.upperBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.upperBar)), fontStyle: 'bold', halign: 'center' } },
              { content: 'Fin directo 3:', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.upperBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.upperBar)), fontStyle: 'bold', halign: 'center' } },
            ],
            [oData.finDirecto1 || ' ', oData.finDirecto2 || ' ', oData.finDirecto3 || ' '],
            [{ content: 'OBJETIVO CENTRAL', colSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.centerBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.centerBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } }],
            [{ content: oData.objetivoCentral || ' ', colSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.centerBody, 'F0FDFA')) } }],
            [
              { content: 'Medio (Estrategia de solución) 1:', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.lowerUpperBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } },
              { content: 'Estrategia de solución 2:', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.lowerUpperBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } },
              { content: 'Estrategia de solución 3:', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.lowerUpperBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } },
            ],
            [oData.medio1 || ' ', oData.medio2 || ' ', oData.medio3 || ' '],
            [
              { content: 'Medio fundamental 1.1.', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.lowerBottomBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } },
              { content: 'Medio fundamental 2.1.', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.lowerBottomBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } },
              { content: 'Medio fundamental 3.1.', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(tc.lowerBottomBar)), textColor: hexToRgbTuple(resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF')), fontStyle: 'bold', halign: 'center' } },
            ],
            [oData.medioFundamental1_1 || ' ', oData.medioFundamental2_1 || ' ', oData.medioFundamental3_1 || ' '],
          ];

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
          { content: label.toUpperCase(), colSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(treeTh)), textColor: hexToRgbTuple(resolveTwTextHex(treeTh)), halign: 'center' } },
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
    rows.forEach((row) => {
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

    if (payload.isDocente) {
      rows.forEach((row) => {
        const y1Cells: any[] = [
          { content: row.objetivo || ' ', rowSpan: 4, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.objetivoTd)) } },
          { content: formatIndicadorText(row), rowSpan: 4, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTd)), valign: 'middle' } },
          { content: formatGradoText(row), rowSpan: 4, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTd)), fontStyle: 'bold', halign: 'center', valign: 'middle' } },
          { content: String(payload.year), styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyYear1Bg)), fontStyle: 'bold' } },
          ...hitos.flatMap((h) => {
            const stat = row.hitos[h.index];
            return [
              { content: stat ? String(stat.satisfactorioCount ?? 0) : '—', styles: { halign: 'center', fontStyle: 'bold' } },
              { content: stat ? `${stat.satisfactorioPct ?? 0}%` : '—', styles: { halign: 'center', fontStyle: 'bold' } },
            ];
          }),
          { content: formatTendencia(row.tendenciaDelta), rowSpan: 4, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyTendenciaTd)), fontStyle: 'bold', halign: 'center', valign: 'middle' } },
        ];
        const y2Cells: any[] = [
          { content: String(payload.year + 1), styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyYear2Bg)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyYear2Text)), fontStyle: 'bold' } },
          ...hitos.flatMap((h) => {
            const m = row.metasProximoAnio[h.index] || {};
            return [
              { content: m.cantidad || ' ', styles: { halign: 'center', fontStyle: 'bold' } },
              { content: m.porcentaje ? `${m.porcentaje}%` : ' ', styles: { halign: 'center', fontStyle: 'bold' } },
            ];
          }),
        ];
        const actLabelRow = [
          {
            content: `ACTIVIDADES A IMPLEMENTAR PARA INCREMENTAR EL NIVEL SATISFACTORIO EL AÑO ${payload.year + 1}:`,
            colSpan: 1 + hitos.length * 2,
            styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyActividadesBg)), fontStyle: 'bold', fontSize: 6.5 },
          },
        ];
        const actValRow = [
          {
            content: row.actividadesProximoAnio || ' ',
            colSpan: 1 + hitos.length * 2,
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
            { content: 'PROYECCIÓN POR INSTITUCIÓN Y SECCIÓN', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' } },
            { content: `METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`, colSpan: hitos.length * 2, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyMetasHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyMetasHeaderTh)), halign: 'center' } },
            { content: 'TENDENCIA', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyTendenciaTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyTendenciaTh)), halign: 'center' } },
          ],
          hitos.map((h) => ({
            content: h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre,
            colSpan: 2,
            styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHitoSubTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHitoSubTh)), halign: 'center' },
          })),
          hitos.flatMap(() => [
            { content: 'N°', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proySubRowTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proySubRowTh)), halign: 'center' } },
            { content: '%', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proySubRowTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proySubRowTh)), halign: 'center' } },
          ]),
        ],
        body,
      });
    } else {
      rows.forEach((row) => {
        const dirSubrows = buildDirectorSectionSubrows(
          row,
          hitos,
          payload.year,
          Boolean(payload.isEspecialista),
          payload.territorioLabel || 'UGEL'
        );
        const spanCount = Math.max(1, dirSubrows.length);
        dirSubrows.forEach((sub, sIdx) => {
          const cells: any[] = [];
          if (sIdx === 0) {
            cells.push(
              { content: row.objetivo || ' ', rowSpan: spanCount, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.objetivoTd)) } },
              { content: formatIndicadorText(row), rowSpan: spanCount, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTd)), valign: 'middle' } },
              { content: formatGradoText(row), rowSpan: spanCount, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTd)), fontStyle: 'bold', halign: 'center', valign: 'middle' } }
            );
          }
          if (sub.showSeccionCell) {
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
          sub.cells.forEach((cv) => {
            const bg = sub.isInstitucional ? hexToRgbTuple(resolveTwBgHex(palette.proyYear2Bg)) : [255, 255, 255];
            cells.push(
              { content: cv.n || ' ', styles: { fillColor: bg, halign: 'center', fontStyle: 'bold' } },
              { content: cv.pct || ' ', styles: { fillColor: bg, halign: 'center', fontStyle: 'bold' } }
            );
          });
          if (sIdx === 0) {
            cells.push(
              { content: row.accionEstrategica || ' ', rowSpan: spanCount },
              { content: row.actividadesOperativas || ' ', rowSpan: spanCount },
              { content: row.cronogramaResponsable || ' ', rowSpan: spanCount },
              { content: formatTendencia(row.tendenciaDelta), rowSpan: spanCount, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyTendenciaTd)), fontStyle: 'bold', halign: 'center', valign: 'middle' } }
            );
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
            { content: 'OBJETIVO', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.objetivoTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.objetivoTh)), halign: 'center' } },
            { content: 'INDICADORES', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.indicadoresTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.indicadoresTh)), halign: 'center' } },
            { content: 'GRADO', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.gradoTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.gradoTh)), halign: 'center' } },
            { content: 'SECCIÓN', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' } },
            { content: payload.isEspecialista ? `PROYECCIÓN POR SECCIÓN / ${(payload.territorioLabel || 'UGEL').toUpperCase()}` : 'PROYECCIÓN POR SECCIÓN / INSTITUCIÓN', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' } },
            { content: `METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`, colSpan: hitos.length * 2, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyMetasHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyMetasHeaderTh)), halign: 'center' } },
            { content: 'ACCIÓN ESTRATÉGICA', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' } },
            { content: 'ACTIVIDADES OPERATIVAS', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' } },
            { content: 'CRONOGRAMA / RESPONSABLE', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHeaderTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHeaderTh)), halign: 'center' } },
            { content: 'TENDENCIA', rowSpan: 3, styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyTendenciaTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyTendenciaTh)), halign: 'center' } },
          ],
          hitos.map((h) => ({
            content: h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre,
            colSpan: 2,
            styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proyHitoSubTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proyHitoSubTh)), halign: 'center' },
          })),
          hitos.flatMap(() => [
            { content: 'N°', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proySubRowTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proySubRowTh)), halign: 'center' } },
            { content: '%', styles: { fillColor: hexToRgbTuple(resolveTwBgHex(palette.proySubRowTh)), textColor: hexToRgbTuple(resolveTwTextHex(palette.proySubRowTh)), halign: 'center' } },
          ]),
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
    const meta = [
      bannerPayload.institucion || null,
      `Campaña: ${bannerPayload.campanaNombre}`,
      `Año: ${bannerPayload.year}`,
    ]
      .filter(Boolean)
      .join('   |   ');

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

    rows.forEach((row) => {
      const lvls = row.levels.length > 0 ? row.levels : [{ nivel: 'Sin datos', count: 0, percentage: 0, bgHex: '#F1F5F9', textHex: '#0F172A' }];
      lvls.forEach((lvl, idx) => {
        const cells: DocxTableCell[] = [];
        if (idx === 0) {
          cells.push(
            makeDocxCell(formatIndicadorText(row), { rowSpan: lvls.length, bgHex: resolveTwBgHex(palette.indicadoresTd) }),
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
      ...rows.map(
        (row) =>
          new TableRow({
            children: [
              makeDocxCell(formatIndicadorText(row), { bgHex: resolveTwBgHex(palette.indicadoresTd) }),
              makeDocxCell(formatGradoText(row), { bgHex: resolveTwBgHex(palette.gradoTd), bold: true, align: AlignmentType.CENTER }),
              makeDocxCell(row.fortalezas || ' ', { bgHex: resolveTwBgHex(palette.fodaFortalezasTd, 'FFFFFF') }),
              makeDocxCell(row.debilidades || ' ', { bgHex: resolveTwBgHex(palette.fodaDebilidadesTd, 'FFFFFF') }),
              makeDocxCell(row.amenazas || ' ', { bgHex: resolveTwBgHex(palette.fodaAmenazasTd, 'FFFFFF') }),
              makeDocxCell(row.oportunidades || ' ', { bgHex: resolveTwBgHex(palette.fodaOportunidadesTd, 'FFFFFF') }),
            ],
          })
      ),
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

    const tableRows: DocxTableRow[] = [
      new TableRow({
        tableHeader: true,
        children: [
          makeDocxCell('INDICADORES', { bgHex: resolveTwBgHex(palette.indicadoresTh), textHex: resolveTwTextHex(palette.indicadoresTh), bold: true, align: AlignmentType.CENTER, widthPct: 22 }),
          makeDocxCell('GRADO', { bgHex: resolveTwBgHex(palette.gradoTh), textHex: resolveTwTextHex(palette.gradoTh), bold: true, align: AlignmentType.CENTER, widthPct: 10 }),
          makeDocxCell(label.toUpperCase(), { colSpan: 3, bgHex: resolveTwBgHex(treeTh), textHex: resolveTwTextHex(treeTh), bold: true, align: AlignmentType.CENTER, widthPct: 68 }),
        ],
      }),
    ];

    rows.forEach((row) => {
      const p = row.arbolProblemas;
      const o = row.arbolObjetivos;
      const isProb = treeType === 'problemas';

      const tiers: DocxTableCell[][] = isProb
        ? [
            [makeDocxCell('EFECTO FINAL (CONSECUENCIAS EN LA TRAYECTORIA EDUCATIVA)', { colSpan: 3, bgHex: resolveTwBgHex(tc.topBar), textHex: resolveTwTextHex(tc.topBar), bold: true, align: AlignmentType.CENTER, size: 8 })],
            [makeDocxCell(p.efectoFinal || ' ', { colSpan: 3, size: 8 })],
            [
              makeDocxCell('Efecto directo 1:', { bgHex: resolveTwBgHex(tc.upperBar), textHex: resolveTwTextHex(tc.upperBar), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell('Efecto directo 2:', { bgHex: resolveTwBgHex(tc.upperBar), textHex: resolveTwTextHex(tc.upperBar), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell('Efecto directo 3:', { bgHex: resolveTwBgHex(tc.upperBar), textHex: resolveTwTextHex(tc.upperBar), bold: true, align: AlignmentType.CENTER, size: 8 }),
            ],
            [makeDocxCell(p.efectoDirecto1 || ' ', { size: 8 }), makeDocxCell(p.efectoDirecto2 || ' ', { size: 8 }), makeDocxCell(p.efectoDirecto3 || ' ', { size: 8 })],
            [makeDocxCell('PROBLEMA', { colSpan: 3, bgHex: resolveTwBgHex(tc.centerBar), textHex: resolveTwTextHex(tc.centerBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 })],
            [makeDocxCell(p.problema || ' ', { colSpan: 3, bgHex: resolveTwBgHex(tc.centerBody, 'FFF1F2'), size: 8 })],
            [
              makeDocxCell('Causa directa 1:', { bgHex: resolveTwBgHex(tc.lowerUpperBar), textHex: resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell('Causa directa 2:', { bgHex: resolveTwBgHex(tc.lowerUpperBar), textHex: resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell('Causa directa 3:', { bgHex: resolveTwBgHex(tc.lowerUpperBar), textHex: resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 }),
            ],
            [makeDocxCell(p.causaDirecta1 || ' ', { size: 8 }), makeDocxCell(p.causaDirecta2 || ' ', { size: 8 }), makeDocxCell(p.causaDirecta3 || ' ', { size: 8 })],
            [
              makeDocxCell('Causa indirecta 1.1.', { bgHex: resolveTwBgHex(tc.lowerBottomBar), textHex: resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell('Causa indirecta 2.1.', { bgHex: resolveTwBgHex(tc.lowerBottomBar), textHex: resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell('Causa indirecta 3.1.', { bgHex: resolveTwBgHex(tc.lowerBottomBar), textHex: resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 }),
            ],
            [makeDocxCell(p.causaIndirecta1_1 || ' ', { size: 8 }), makeDocxCell(p.causaIndirecta2_1 || ' ', { size: 8 }), makeDocxCell(p.causaIndirecta3_1 || ' ', { size: 8 })],
          ]
        : [
            [makeDocxCell('FIN ÚLTIMO', { colSpan: 3, bgHex: resolveTwBgHex(tc.topBar), textHex: resolveTwTextHex(tc.topBar), bold: true, align: AlignmentType.CENTER, size: 8 })],
            [makeDocxCell(o.finUltimo || ' ', { colSpan: 3, size: 8 })],
            [
              makeDocxCell('Fin directo 1:', { bgHex: resolveTwBgHex(tc.upperBar), textHex: resolveTwTextHex(tc.upperBar), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell('Fin directo 2:', { bgHex: resolveTwBgHex(tc.upperBar), textHex: resolveTwTextHex(tc.upperBar), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell('Fin directo 3:', { bgHex: resolveTwBgHex(tc.upperBar), textHex: resolveTwTextHex(tc.upperBar), bold: true, align: AlignmentType.CENTER, size: 8 }),
            ],
            [makeDocxCell(o.finDirecto1 || ' ', { size: 8 }), makeDocxCell(o.finDirecto2 || ' ', { size: 8 }), makeDocxCell(o.finDirecto3 || ' ', { size: 8 })],
            [makeDocxCell('OBJETIVO CENTRAL', { colSpan: 3, bgHex: resolveTwBgHex(tc.centerBar), textHex: resolveTwTextHex(tc.centerBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 })],
            [makeDocxCell(o.objetivoCentral || ' ', { colSpan: 3, bgHex: resolveTwBgHex(tc.centerBody, 'F0FDFA'), size: 8 })],
            [
              makeDocxCell('Medio (Estrategia de solución) 1:', { bgHex: resolveTwBgHex(tc.lowerUpperBar), textHex: resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell('Estrategia de solución 2:', { bgHex: resolveTwBgHex(tc.lowerUpperBar), textHex: resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell('Estrategia de solución 3:', { bgHex: resolveTwBgHex(tc.lowerUpperBar), textHex: resolveTwTextHex(tc.lowerUpperBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 }),
            ],
            [makeDocxCell(o.medio1 || ' ', { size: 8 }), makeDocxCell(o.medio2 || ' ', { size: 8 }), makeDocxCell(o.medio3 || ' ', { size: 8 })],
            [
              makeDocxCell('Medio fundamental 1.1.', { bgHex: resolveTwBgHex(tc.lowerBottomBar), textHex: resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell('Medio fundamental 2.1.', { bgHex: resolveTwBgHex(tc.lowerBottomBar), textHex: resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell('Medio fundamental 3.1.', { bgHex: resolveTwBgHex(tc.lowerBottomBar), textHex: resolveTwTextHex(tc.lowerBottomBar, 'FFFFFF'), bold: true, align: AlignmentType.CENTER, size: 8 }),
            ],
            [makeDocxCell(o.medioFundamental1_1 || ' ', { size: 8 }), makeDocxCell(o.medioFundamental2_1 || ' ', { size: 8 }), makeDocxCell(o.medioFundamental3_1 || ' ', { size: 8 })],
          ];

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

    rows.forEach((row) => {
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
    if (payload.isDocente) {
      tableRows.push(
        new TableRow({
          tableHeader: true,
          children: [
            makeDocxCell('OBJETIVO', { rowSpan: 3, bgHex: resolveTwBgHex(palette.objetivoTh), textHex: resolveTwTextHex(palette.objetivoTh), bold: true, align: AlignmentType.CENTER }),
            makeDocxCell('INDICADORES', { rowSpan: 3, bgHex: resolveTwBgHex(palette.indicadoresTh), textHex: resolveTwTextHex(palette.indicadoresTh), bold: true, align: AlignmentType.CENTER }),
            makeDocxCell('GRADO', { rowSpan: 3, bgHex: resolveTwBgHex(palette.gradoTh), textHex: resolveTwTextHex(palette.gradoTh), bold: true, align: AlignmentType.CENTER }),
            makeDocxCell('PROYECCIÓN POR INSTITUCIÓN Y SECCIÓN', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER }),
            makeDocxCell(`METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`, { colSpan: hitos.length * 2, bgHex: resolveTwBgHex(palette.proyMetasHeaderTh), textHex: resolveTwTextHex(palette.proyMetasHeaderTh), bold: true, align: AlignmentType.CENTER }),
            makeDocxCell('TENDENCIA', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyTendenciaTh), textHex: resolveTwTextHex(palette.proyTendenciaTh), bold: true, align: AlignmentType.CENTER }),
          ],
        }),
        new TableRow({
          tableHeader: true,
          children: hitos.map((h) =>
            makeDocxCell(h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre, {
              colSpan: 2,
              bgHex: resolveTwBgHex(palette.proyHitoSubTh),
              textHex: resolveTwTextHex(palette.proyHitoSubTh),
              bold: true,
              align: AlignmentType.CENTER,
              size: 7.5,
            })
          ),
        }),
        new TableRow({
          tableHeader: true,
          children: hitos.flatMap(() => [
            makeDocxCell('N°', { bgHex: resolveTwBgHex(palette.proySubRowTh), textHex: resolveTwTextHex(palette.proySubRowTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell('%', { bgHex: resolveTwBgHex(palette.proySubRowTh), textHex: resolveTwTextHex(palette.proySubRowTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
          ]),
        })
      );

      rows.forEach((row) => {
        tableRows.push(
          new TableRow({
            children: [
              makeDocxCell(row.objetivo || ' ', { rowSpan: 4, bgHex: resolveTwBgHex(palette.objetivoTd), size: 8 }),
              makeDocxCell(formatIndicadorText(row), { rowSpan: 4, bgHex: resolveTwBgHex(palette.indicadoresTd), size: 8 }),
              makeDocxCell(formatGradoText(row), { rowSpan: 4, bgHex: resolveTwBgHex(palette.gradoTd), bold: true, align: AlignmentType.CENTER, size: 8 }),
              makeDocxCell(String(payload.year), { bgHex: resolveTwBgHex(palette.proyYear1Bg), bold: true, size: 8 }),
              ...hitos.flatMap((h) => {
                const stat = row.hitos[h.index];
                return [
                  makeDocxCell(stat ? String(stat.satisfactorioCount ?? 0) : '—', { bold: true, align: AlignmentType.CENTER, size: 8 }),
                  makeDocxCell(stat ? `${stat.satisfactorioPct ?? 0}%` : '—', { bold: true, align: AlignmentType.CENTER, size: 8 }),
                ];
              }),
              makeDocxCell(formatTendencia(row.tendenciaDelta), { rowSpan: 4, bgHex: resolveTwBgHex(palette.proyTendenciaTd), bold: true, align: AlignmentType.CENTER, size: 8 }),
            ],
          }),
          new TableRow({
            children: [
              makeDocxCell(String(payload.year + 1), { bgHex: resolveTwBgHex(palette.proyYear2Bg), textHex: resolveTwTextHex(palette.proyYear2Text), bold: true, size: 8 }),
              ...hitos.flatMap((h) => {
                const m = row.metasProximoAnio[h.index] || {};
                return [
                  makeDocxCell(m.cantidad || ' ', { bold: true, align: AlignmentType.CENTER, size: 8 }),
                  makeDocxCell(m.porcentaje ? `${m.porcentaje}%` : ' ', { bold: true, align: AlignmentType.CENTER, size: 8 }),
                ];
              }),
            ],
          }),
          new TableRow({
            children: [
              makeDocxCell(
                `ACTIVIDADES A IMPLEMENTAR PARA INCREMENTAR EL NIVEL SATISFACTORIO EL AÑO ${payload.year + 1}:`,
                { colSpan: 1 + hitos.length * 2, bgHex: resolveTwBgHex(palette.proyActividadesBg), bold: true, size: 7.5 }
              ),
            ],
          }),
          new TableRow({
            children: [
              makeDocxCell(row.actividadesProximoAnio || ' ', { colSpan: 1 + hitos.length * 2, size: 8 }),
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
            makeDocxCell('SECCIÓN', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell(payload.isEspecialista ? `PROYECCIÓN POR SECCIÓN / ${(payload.territorioLabel || 'UGEL').toUpperCase()}` : 'PROYECCIÓN POR SECCIÓN / INSTITUCIÓN', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell(`METAS DE NIVEL SATISFACTORIO ${payload.year}-${payload.year + 1}`, { colSpan: hitos.length * 2, bgHex: resolveTwBgHex(palette.proyMetasHeaderTh), textHex: resolveTwTextHex(palette.proyMetasHeaderTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell('ACCIÓN ESTRATÉGICA', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell('ACTIVIDADES OPERATIVAS', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell('CRONOGRAMA / RESPONSABLE', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyHeaderTh), textHex: resolveTwTextHex(palette.proyHeaderTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
            makeDocxCell('TENDENCIA', { rowSpan: 3, bgHex: resolveTwBgHex(palette.proyTendenciaTh), textHex: resolveTwTextHex(palette.proyTendenciaTh), bold: true, align: AlignmentType.CENTER, size: 7.5 }),
          ],
        }),
        new TableRow({
          tableHeader: true,
          children: hitos.map((h) =>
            makeDocxCell(h.mesLabel ? `${h.nombre}\n${h.mesLabel}` : h.nombre, {
              colSpan: 2,
              bgHex: resolveTwBgHex(palette.proyHitoSubTh),
              textHex: resolveTwTextHex(palette.proyHitoSubTh),
              bold: true,
              align: AlignmentType.CENTER,
              size: 7,
            })
          ),
        }),
        new TableRow({
          tableHeader: true,
          children: hitos.flatMap(() => [
            makeDocxCell('N°', { bgHex: resolveTwBgHex(palette.proySubRowTh), textHex: resolveTwTextHex(palette.proySubRowTh), bold: true, align: AlignmentType.CENTER, size: 7 }),
            makeDocxCell('%', { bgHex: resolveTwBgHex(palette.proySubRowTh), textHex: resolveTwTextHex(palette.proySubRowTh), bold: true, align: AlignmentType.CENTER, size: 7 }),
          ]),
        })
      );

      rows.forEach((row) => {
        const dirSubrows = buildDirectorSectionSubrows(
          row,
          hitos,
          payload.year,
          Boolean(payload.isEspecialista),
          payload.territorioLabel || 'UGEL'
        );
        const spanCount = Math.max(1, dirSubrows.length);
        dirSubrows.forEach((sub, sIdx) => {
          const cells: DocxTableCell[] = [];
          if (sIdx === 0) {
            cells.push(
              makeDocxCell(row.objetivo || ' ', { rowSpan: spanCount, bgHex: resolveTwBgHex(palette.objetivoTd), size: 7.5 }),
              makeDocxCell(formatIndicadorText(row), { rowSpan: spanCount, bgHex: resolveTwBgHex(palette.indicadoresTd), size: 7.5 }),
              makeDocxCell(formatGradoText(row), { rowSpan: spanCount, bgHex: resolveTwBgHex(palette.gradoTd), bold: true, align: AlignmentType.CENTER, size: 7.5 })
            );
          }
          if (sub.showSeccionCell) {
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
          sub.cells.forEach((cv) => {
            const bg = sub.isInstitucional ? resolveTwBgHex(palette.proyYear2Bg) : 'FFFFFF';
            cells.push(
              makeDocxCell(cv.n || ' ', { bgHex: bg, bold: true, align: AlignmentType.CENTER, size: 7 }),
              makeDocxCell(cv.pct || ' ', { bgHex: bg, bold: true, align: AlignmentType.CENTER, size: 7 })
            );
          });
          if (sIdx === 0) {
            cells.push(
              makeDocxCell(row.accionEstrategica || ' ', { rowSpan: spanCount, size: 7.5 }),
              makeDocxCell(row.actividadesOperativas || ' ', { rowSpan: spanCount, size: 7.5 }),
              makeDocxCell(row.cronogramaResponsable || ' ', { rowSpan: spanCount, size: 7.5 }),
              makeDocxCell(formatTendencia(row.tendenciaDelta), { rowSpan: spanCount, bgHex: resolveTwBgHex(palette.proyTendenciaTd), bold: true, align: AlignmentType.CENTER, size: 7.5 })
            );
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
              width: 16838,
              height: 11906,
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
