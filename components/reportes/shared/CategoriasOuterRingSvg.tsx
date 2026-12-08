import React, { useState, useMemo, useRef, useCallback, useEffect, useSyncExternalStore } from 'react';
import { MdClose, MdDragIndicator, MdInfoOutline } from 'react-icons/md';
import {
  DEFAULT_NIVELES_ACTUACIONES,
  determinarNivelActuacion,
  NivelActuacionItem,
} from '@/features/hooks/useNivelesActuacionesConfig';
import type { CategoriaHabilidadRango } from '@/features/types/types';
import type { EstudianteEvolutivo } from '@/components/reportes/estudiante/useDocenteEvolucionEstudiantes';

export const CATEGORIA_AUTONOMIA_COLOR = '#8cb346';
export const CATEGORIA_NO_AUTONOMIA_COLOR = '#9f1414';
export const DIANA_CATEGORIA_POPUP_POS_STORAGE_KEY = 'eva_diana_categoria_popup_pos';

export interface SavedCategoriaPopupPosition {
  leftPct?: number;
  topPct?: number;
  offsetX?: number;
  offsetY?: number;
}

export const loadSavedCategoriaPopupPosition = (): SavedCategoriaPopupPosition | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage?.getItem(DIANA_CATEGORIA_POPUP_POS_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const res: SavedCategoriaPopupPosition = {};
    if (typeof parsed.leftPct === 'number' && Number.isFinite(parsed.leftPct)) {
      res.leftPct = parsed.leftPct;
    }
    if (typeof parsed.topPct === 'number' && Number.isFinite(parsed.topPct)) {
      res.topPct = parsed.topPct;
    }
    if (typeof parsed.offsetX === 'number' && Number.isFinite(parsed.offsetX)) {
      res.offsetX = parsed.offsetX;
    }
    if (typeof parsed.offsetY === 'number' && Number.isFinite(parsed.offsetY)) {
      res.offsetY = parsed.offsetY;
    }
    return Object.keys(res).length > 0 ? res : null;
  } catch {
    return null;
  }
};

export const saveSavedCategoriaPopupPosition = (
  pos: SavedCategoriaPopupPosition | null
): void => {
  if (typeof window === 'undefined') return;
  try {
    if (!pos) {
      window.localStorage?.removeItem(DIANA_CATEGORIA_POPUP_POS_STORAGE_KEY);
    } else {
      window.localStorage?.setItem(DIANA_CATEGORIA_POPUP_POS_STORAGE_KEY, JSON.stringify(pos));
    }
  } catch {
    // noop
  }
};

export type CategoriaRingMode = 'autonomia' | 'acumulado';

export interface CategoriaNivelesCounts {
  por_desarrollo: number;
  iniciandose: number;
  consolidacion: number;
  autonomia: number;
}

export interface OuterCategoriaEstudiantesAutonomiaStats {
  totalEstudiantes: number;
  lograronAutonomia: number;
  noLograronAutonomia: number;
  porcentajeLograron: number;
  porcentajeNoLograron: number;
}

export interface OuterCategoriaAutonomiaStats {
  totalPreguntas: number;
  enAutonomia: number;
  porcentajeAutonomia: number;
  porcentajeRestante: number;
  nivelesCounts?: CategoriaNivelesCounts;
  estudiantesAutonomia?: OuterCategoriaEstudiantesAutonomiaStats;
}

export interface OuterCategoriaSector {
  cat: CategoriaHabilidadRango;
  startDeg: number;
  endDeg: number;
  midDeg: number;
}

/**
 * Calcula cuántas preguntas de un bloque/categoría lograron el nivel Autonomía
 * sobre el total de preguntas pertenecientes a ese bloque para un estudiante.
 */
export function computeCategoriaAutonomiaStats(
  cat: CategoriaHabilidadRango,
  actsGeometry: { act: { order: number } }[],
  etapasEvaluadas: { key: string }[],
  totalEtapasConfiguradas: number,
  student: EstudianteEvolutivo,
  nivelesActuacionGlobal: NivelActuacionItem[]
): OuterCategoriaAutonomiaStats {
  const matching = actsGeometry.filter(
    (g) => g.act.order >= cat.desde && g.act.order <= cat.hasta
  );
  const totalPreguntas = matching.length;

  if (totalPreguntas === 0 || etapasEvaluadas.length === 0) {
    return {
      totalPreguntas,
      enAutonomia: 0,
      porcentajeAutonomia: 0,
      porcentajeRestante: totalPreguntas > 0 ? 100 : 0,
      nivelesCounts: {
        por_desarrollo: 0,
        iniciandose: 0,
        consolidacion: 0,
        autonomia: 0,
      },
    };
  }

  let enAutonomia = 0;
  let enConsolidacion = 0;
  let enIniciandose = 0;
  let enPorDesarrollo = 0;

  for (const { act } of matching) {
    const superadas = etapasEvaluadas.filter(
      (et) => student.etapas[et.key]?.actuacionesResultados?.[act.order] === 2
    ).length;
    const nivel = determinarNivelActuacion(
      superadas,
      Math.max(1, totalEtapasConfiguradas),
      nivelesActuacionGlobal
    );
    const key = nivel?.key;
    if (key === 'autonomia' || nivel?.nombre?.toLowerCase().includes('autonom')) {
      enAutonomia++;
    } else if (key === 'consolidacion' || nivel?.nombre?.toLowerCase().includes('consolid')) {
      enConsolidacion++;
    } else if (key === 'iniciandose' || nivel?.nombre?.toLowerCase().includes('inici')) {
      enIniciandose++;
    } else {
      enPorDesarrollo++;
    }
  }

  const porcentajeAutonomia = Math.round((enAutonomia / totalPreguntas) * 100);
  const porcentajeRestante = 100 - porcentajeAutonomia;

  return {
    totalPreguntas,
    enAutonomia,
    porcentajeAutonomia,
    porcentajeRestante,
    nivelesCounts: {
      por_desarrollo: enPorDesarrollo,
      iniciandose: enIniciandose,
      consolidacion: enConsolidacion,
      autonomia: enAutonomia,
    },
  };
}

/**
 * Devuelve color de texto con contraste suficiente sobre un color hexadecimal.
 */
export function getContrastTextColor(hexColor: string): string {
  const cleaned = (hexColor || '').replace('#', '').trim();
  if (cleaned.length !== 6 && cleaned.length !== 3) return '#0f172a';
  const fullHex =
    cleaned.length === 3
      ? cleaned
          .split('')
          .map((ch) => ch + ch)
          .join('')
      : cleaned;
  const r = parseInt(fullHex.slice(0, 2), 16);
  const g = parseInt(fullHex.slice(2, 4), 16);
  const b = parseInt(fullHex.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#0f172a';
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  return luminance > 150 ? '#0f172a' : '#ffffff';
}

/**
 * Divide un nombre de categoría en líneas compactas para que encaje dentro de su sector anular.
 */
export function wrapCategoryLabelLines(
  text: string,
  maxCharsPerLine: number,
  maxLines: number = 3
): string[] {
  const words = (text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const limit = Math.max(5, maxCharsPerLine);
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word.length > limit ? `${word.slice(0, limit - 1)}…` : word;
    } else if ((current + ' ' + word).length <= limit) {
      current = `${current} ${word}`;
    } else {
      lines.push(current);
      current = word.length > limit ? `${word.slice(0, limit - 1)}…` : word;
    }
  }
  if (current) lines.push(current);

  if (lines.length <= maxLines) return lines;
  const truncated = lines.slice(0, maxLines);
  const last = truncated[maxLines - 1];
  truncated[maxLines - 1] = last.length >= limit ? `${last.slice(0, limit - 1)}…` : `${last}…`;
  return truncated;
}

/**
 * Genera la ruta SVG (path data) para un sector anular delimitado por radio interior,
 * radio exterior, ángulo inicial y ángulo final en grados.
 */
export function describeAnnularSector(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startDeg: number,
  endDeg: number
): string {
  const rad = Math.PI / 180;
  const actualEndDeg = endDeg - startDeg >= 360 ? startDeg + 359.999 : endDeg;
  const a1 = startDeg * rad;
  const a2 = actualEndDeg * rad;

  const x1 = cx + outerR * Math.cos(a1);
  const y1 = cy + outerR * Math.sin(a1);
  const x2 = cx + outerR * Math.cos(a2);
  const y2 = cy + outerR * Math.sin(a2);

  const x3 = cx + innerR * Math.cos(a2);
  const y3 = cy + innerR * Math.sin(a2);
  const x4 = cx + innerR * Math.cos(a1);
  const y4 = cy + innerR * Math.sin(a1);

  const largeArc = actualEndDeg - startDeg > 180 ? 1 : 0;

  return `M ${x1} ${y1} A ${outerR} ${outerR} 0 ${largeArc} 1 ${x2} ${y2} L ${x3} ${y3} A ${innerR} ${innerR} 0 ${largeArc} 0 ${x4} ${y4} Z`;
}

/**
 * Genera una ruta circular (no cerrada) para renderizar texto curvo `<textPath>` dentro de un arco.
 */
/**
 * Ajusta una etiqueta de porcentaje para que SIEMPRE quede dentro de su sector anular:
 * se orienta tangencialmente al anillo (legible arriba/abajo), se reduce el tamaño si no cabe
 * en el arco o en la franja radial disponible, y se oculta si ni con el tamaño mínimo cabe.
 */
export function fitRingPctLabel(
  text: string,
  startDeg: number,
  endDeg: number,
  preferredR: number,
  bandInner: number,
  bandOuter: number,
  maxFontSize: number,
  minFontSize = 8
): { x: number; y: number; fontSize: number; rotate: number; visible: boolean } {
  const midDeg = (startDeg + endDeg) / 2;
  const r = Math.min(bandOuter, Math.max(bandInner, preferredR));
  const spanDeg = Math.max(0, endDeg - startDeg - 3);
  const arcLen = r * ((spanDeg * Math.PI) / 180);
  const outlinePad = 2.6;
  const charW = 0.64;
  const maxByArc = (arcLen - outlinePad) / Math.max(1, text.length * charW);
  const radialRoom = 2 * Math.min(r - bandInner, bandOuter - r) - outlinePad;
  const maxByRadial = radialRoom / 0.82;
  const fontSize = Math.min(maxFontSize, maxByArc, maxByRadial);
  const norm = ((((midDeg + 180) % 360) + 360) % 360) - 180;
  const isBottom = norm > 0 && norm < 180;
  const rad = (midDeg * Math.PI) / 180;
  return {
    x: r * Math.cos(rad),
    y: r * Math.sin(rad),
    fontSize: Math.max(minFontSize, Number(fontSize.toFixed(2))),
    rotate: isBottom ? midDeg - 90 : midDeg + 90,
    visible: fontSize >= minFontSize,
  };
}

export function describeArcLine(
  cx: number,
  cy: number,
  r: number,
  startDeg: number,
  endDeg: number,
  reverseForBottom: boolean = false
): string {
  const rad = Math.PI / 180;
  const clampedEnd = endDeg - startDeg >= 360 ? startDeg + 359.5 : endDeg;
  const deg1 = reverseForBottom ? clampedEnd : startDeg;
  const deg2 = reverseForBottom ? startDeg : clampedEnd;
  const a1 = deg1 * rad;
  const a2 = deg2 * rad;
  const x1 = cx + r * Math.cos(a1);
  const y1 = cy + r * Math.sin(a1);
  const x2 = cx + r * Math.cos(a2);
  const y2 = cy + r * Math.sin(a2);
  const largeArc = clampedEnd - startDeg > 180 ? 1 : 0;
  const sweepFlag = reverseForBottom ? 0 : 1;
  return `M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} ${sweepFlag} ${x2} ${y2}`;
}

/**
 * Calcula los sectores angulares del anillo exterior de categorías alineados con los ejes/cuñas.
 */
export function computeOuterCategoriaSectors(
  categorias: CategoriaHabilidadRango[],
  actsGeometry: { act: { order: number }; startDeg: number; endDeg: number }[]
): OuterCategoriaSector[] {
  if (!Array.isArray(categorias) || categorias.length === 0 || actsGeometry.length === 0) {
    return [];
  }

  const sectores: OuterCategoriaSector[] = [];
  for (const cat of categorias) {
    const matching = actsGeometry.filter(
      (g) => g.act.order >= cat.desde && g.act.order <= cat.hasta
    );
    if (matching.length === 0) continue;
    const startDeg = Math.min(...matching.map((g) => g.startDeg));
    const endDeg = Math.max(...matching.map((g) => g.endDeg));
    const midDeg = (startDeg + endDeg) / 2;
    sectores.push({ cat, startDeg, endDeg, midDeg });
  }
  return sectores;
}

export interface CategoriaPopupSnapshot {
  subKey: string;
  cat: CategoriaHabilidadRango;
  stats: OuterCategoriaAutonomiaStats;
  x: number;
  y: number;
}

export interface CategoriaInteractionState {
  hovered: CategoriaPopupSnapshot | null;
  pinned: CategoriaPopupSnapshot | null;
}

export interface CategoriaInteractionStore {
  getState: () => CategoriaInteractionState;
  setHovered: (next: CategoriaPopupSnapshot | null) => void;
  togglePinned: (next: CategoriaPopupSnapshot) => void;
  clearPinned: () => void;
  subscribe: (listener: () => void) => () => void;
}

export function createCategoriaInteractionStore(): CategoriaInteractionStore {
  let state: CategoriaInteractionState = { hovered: null, pinned: null };
  const listeners = new Set<() => void>();

  const emit = () => {
    listeners.forEach((listener) => listener());
  };

  return {
    getState: () => state,
    setHovered: (next) => {
      const prev = state.hovered;
      if (prev === null && next === null) return;
      if (
        prev &&
        next &&
        prev.subKey === next.subKey &&
        prev.cat.id === next.cat.id
      ) {
        return;
      }
      state = { ...state, hovered: next };
      emit();
    },
    togglePinned: (next) => {
      const isSame =
        state.pinned !== null &&
        state.pinned.subKey === next.subKey &&
        state.pinned.cat.id === next.cat.id;
      state = {
        hovered: null,
        pinned: isSame ? null : next,
      };
      emit();
    },
    clearPinned: () => {
      if (state.pinned === null) return;
      state = { ...state, pinned: null };
      emit();
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

export interface CategoriasOuterRingSvgProps {
  cx: number;
  cy: number;
  rCatInner: number;
  rCatOuter: number;
  actsGeometry: { act: { order: number }; startDeg: number; endDeg: number }[];
  subKey: string;
  categoriasHabilidades: CategoriaHabilidadRango[];
  etapasEvaluadas: { key: string }[];
  totalEtapasCount: number;
  student?: EstudianteEvolutivo;
  statsByCategoryId?: Record<string, OuterCategoriaAutonomiaStats>;
  nivelesActuacionGlobal: NivelActuacionItem[];
  noAutonomiaColor?: string;
  ringMode?: CategoriaRingMode;
  store: CategoriaInteractionStore;
}

export const CategoriasOuterRingSvg = React.memo<CategoriasOuterRingSvgProps>(
  ({
    cx,
    cy,
    rCatInner,
    rCatOuter,
    actsGeometry,
    subKey,
    categoriasHabilidades,
    etapasEvaluadas,
    totalEtapasCount,
    student,
    statsByCategoryId,
    nivelesActuacionGlobal,
    noAutonomiaColor = CATEGORIA_NO_AUTONOMIA_COLOR,
    ringMode = 'acumulado',
    store,
  }) => {
    const interaction = useSyncExternalStore(
      store.subscribe,
      store.getState,
      store.getState
    );

    const geomKey = actsGeometry
      .map((g) => `${g.act.order}:${g.startDeg.toFixed(2)}:${g.endDeg.toFixed(2)}`)
      .join('|');
    const etapasKey = etapasEvaluadas.map((e) => e.key).join('|');
    const statsKey = statsByCategoryId
      ? Object.entries(statsByCategoryId)
          .map(
            ([id, s]) =>
              `${id}:${s.enAutonomia}/${s.totalPreguntas}:${s.estudiantesAutonomia?.lograronAutonomia ?? ''}/${s.estudiantesAutonomia?.totalEstudiantes ?? ''}`
          )
          .join('|')
      : '';

    const preparedSectores = useMemo(() => {
      if (!categoriasHabilidades || categoriasHabilidades.length === 0) return [];
      const sectores = computeOuterCategoriaSectors(categoriasHabilidades, actsGeometry);
      if (sectores.length === 0) return [];

      const ringThick = rCatOuter - rCatInner;
      const rText = rCatInner + ringThick * 0.5;
      const resolvedNoAutonomiaColor = noAutonomiaColor || CATEGORIA_NO_AUTONOMIA_COLOR;
      const effectiveNiveles =
        nivelesActuacionGlobal && nivelesActuacionGlobal.length > 0
          ? nivelesActuacionGlobal
          : DEFAULT_NIVELES_ACTUACIONES || [];
      const resolveNivelMeta = (key: keyof CategoriaNivelesCounts, fallbackNombre: string, fallbackColor: string) => {
        const found = Array.isArray(effectiveNiveles)
          ? effectiveNiveles.find((n) => n.key === key)
          : undefined;
        return {
          key,
          nombre: found?.nombre || fallbackNombre,
          color: found?.color || fallbackColor,
        };
      };
      const orderedAcumuladoLevels = [
        resolveNivelMeta('autonomia', 'Autonomía', '#8cb346'),
        resolveNivelMeta('consolidacion', 'Consolidación', '#f97316'),
        resolveNivelMeta('iniciandose', 'Iniciándose', '#9f4242'),
        resolveNivelMeta('por_desarrollo', 'Por desarrollar', '#9ca3af'),
      ];

      return sectores.map((sec) => {
        const autonomiaRingColor = sec.cat.color || CATEGORIA_AUTONOMIA_COLOR;
        const stats: OuterCategoriaAutonomiaStats = statsByCategoryId?.[sec.cat.id]
          ? statsByCategoryId[sec.cat.id]
          : student
          ? computeCategoriaAutonomiaStats(
              sec.cat,
              actsGeometry,
              etapasEvaluadas,
              totalEtapasCount,
              student,
              nivelesActuacionGlobal
            )
          : {
              totalPreguntas: 0,
              enAutonomia: 0,
              porcentajeAutonomia: 0,
              porcentajeRestante: 0,
            };

        const ratio =
          stats.totalPreguntas > 0
            ? Math.min(1, Math.max(0, stats.enAutonomia / stats.totalPreguntas))
            : 0;
        const isAcumulado = ringMode === 'acumulado';
        const catPadDeg = isAcumulado && sectores.length > 1 ? 0.75 : 0;
        const effStartDeg = sec.startDeg + catPadDeg;
        const effEndDeg = sec.endDeg - catPadDeg;
        const totalSpan = Math.max(1, effEndDeg - effStartDeg);
        const splitDeg = effStartDeg + totalSpan * ratio;

        const fullArcPath = describeAnnularSector(
          0,
          0,
          rCatInner,
          rCatOuter,
          effStartDeg,
          effEndDeg
        );
        const outerAccentPath = isAcumulado
          ? describeAnnularSector(
              0,
              0,
              Math.max(rCatInner, rCatOuter - 4),
              rCatOuter,
              effStartDeg,
              effEndDeg
            )
          : null;
        const hitArcPath = describeAnnularSector(
          0,
          0,
          rCatInner,
          rCatOuter + 10,
          sec.startDeg,
          sec.endDeg
        );
        const autonomiaArcPath =
          ratio > 0 && ratio < 1
            ? describeAnnularSector(0, 0, rCatInner, rCatOuter, effStartDeg, splitDeg)
            : null;
        const faltanteArcPath =
          ratio > 0 && ratio < 1
            ? describeAnnularSector(0, 0, rCatInner, rCatOuter, splitDeg, effEndDeg)
            : null;

        const blendHalfDeg =
          ratio > 0 && ratio < 1
            ? Math.min(12, totalSpan * ratio * 0.45, totalSpan * (1 - ratio) * 0.45)
            : 0;
        const blendStartDeg = splitDeg - blendHalfDeg;
        const blendEndDeg = splitDeg + blendHalfDeg;
        const blendBridgePath =
          blendHalfDeg > 0.4
            ? describeAnnularSector(
                0,
                0,
                rCatInner,
                rCatOuter,
                Math.max(sec.startDeg, blendStartDeg - 0.4),
                Math.min(sec.endDeg, blendEndDeg + 0.4)
              )
            : null;
        const radBlendA = (blendStartDeg * Math.PI) / 180;
        const radBlendB = (blendEndDeg * Math.PI) / 180;
        const gradId = `diana-cat-grad-${subKey}-${sec.cat.id}`.replace(
          /[^a-zA-Z0-9_-]/g,
          '_'
        );

        const spanDeg = Math.max(1, totalSpan);
        const radMid = (sec.midDeg * Math.PI) / 180;
        const tooltipX = cx + rText * Math.cos(radMid);
        const tooltipY = cy + rText * Math.sin(radMid);

        const isSplit = ratio > 0 && ratio < 1;
        const titleStartDeg = effStartDeg;
        const titleEndDeg = effEndDeg;
        const titleSpanDeg = Math.max(1, titleEndDeg - titleStartDeg);
        const titleMidDeg = (titleStartDeg + titleEndDeg) / 2;
        const normTitleMid = ((((titleMidDeg + 180) % 360) + 360) % 360) - 180;
        const reverseTitleForBottom = normTitleMid > 10 && normTitleMid < 170;

        const rTitle = isAcumulado
          ? rCatInner + ringThick * 0.72
          : reverseTitleForBottom
          ? rCatInner + ringThick * 0.36
          : rCatInner + ringThick * 0.64;
        const rPctInTitleArc = reverseTitleForBottom
          ? rCatInner + ringThick * 0.8
          : rCatInner + ringThick * 0.22;

        const usableTitleSpan = Math.max(4, titleSpanDeg - 6);
        const rawNombre = (sec.cat.nombre || '').trim();
        const baseTitleFontSize =
          titleSpanDeg < 24 ? 10 : titleSpanDeg < 45 ? 11.5 : titleSpanDeg < 75 ? 13 : 14;

        // Banda radial disponible para el título (el porcentaje ocupa la franja opuesta)
        const titleBandInner = reverseTitleForBottom
          ? rCatInner + 3
          : rCatInner + ringThick * 0.42;
        const titleBandOuter = reverseTitleForBottom
          ? rCatInner + ringThick * 0.6
          : rCatOuter - 3;
        const titleBandHeight = Math.max(8, titleBandOuter - titleBandInner);

        // Ajuste multilínea: el nombre continúa debajo en lugar de cortarse con "…"
        const wrapTitle = (fontSize: number, radius: number): string[] => {
          const arcLen = radius * ((usableTitleSpan * Math.PI) / 180);
          const limit = Math.max(4, Math.floor((arcLen * 0.9) / (fontSize * 0.56)));
          const words = rawNombre.split(/\s+/).filter(Boolean);
          const out: string[] = [];
          let current = '';
          words.forEach((word) => {
            const candidate = current ? `${current} ${word}` : word;
            if (candidate.length <= limit || !current) {
              current = candidate;
            } else {
              out.push(current);
              current = word;
            }
          });
          if (current) out.push(current);
          return out;
        };

        let titleFontSize = baseTitleFontSize;
        let titleLines = wrapTitle(titleFontSize, rTitle);
        const fitsBand = (lines: string[], fs: number) =>
          (lines.length - 1) * fs * 1.1 + fs * 0.75 <= titleBandHeight;
        while (titleFontSize > 8 && !fitsBand(titleLines, titleFontSize)) {
          titleFontSize = Math.max(8, titleFontSize - 0.5);
          titleLines = wrapTitle(titleFontSize, rTitle);
        }
        const displayTitle = rawNombre;
        const titleLineSpacing = titleFontSize * 1.1;
        const titleBlockHeight =
          (titleLines.length - 1) * titleLineSpacing + titleFontSize * 0.75;
        const titleBandMid = (titleBandInner + titleBandOuter) / 2;

        const titleTextPathId = `diana-cat-title-path-${subKey}-${sec.cat.id}`.replace(
          /[^a-zA-Z0-9_-]/g,
          '_'
        );
        const titleArcStart = titleStartDeg + Math.min(3, usableTitleSpan * 0.1);
        const titleArcEnd = titleEndDeg - Math.min(3, usableTitleSpan * 0.1);
        // Cada línea se ubica en su propio radio, ordenadas de arriba hacia abajo según la lectura
        const titleLinePaths = titleLines.map((text, lineIdx) => {
          const r = reverseTitleForBottom
            ? titleBandMid - titleBlockHeight / 2 + titleFontSize * 0.75 + lineIdx * titleLineSpacing
            : titleBandMid + titleBlockHeight / 2 - titleFontSize * 0.75 - lineIdx * titleLineSpacing;
          return {
            text,
            id: `${titleTextPathId}-l${lineIdx}`,
            d: describeArcLine(0, 0, r, titleArcStart, titleArcEnd, reverseTitleForBottom),
          };
        });
        const titleArcPath = describeArcLine(
          0,
          0,
          rTitle,
          titleArcStart,
          titleArcEnd,
          reverseTitleForBottom
        );

        const isWaitingStages = etapasEvaluadas.length === 0 && !statsByCategoryId;
        const autoTextColor = getContrastTextColor(autonomiaRingColor);
        const faltanteTextColor = getContrastTextColor(resolvedNoAutonomiaColor);
        const titleFill = isWaitingStages ? '#475569' : '#ffffff';

        const pctTitleBandInner = reverseTitleForBottom
          ? rCatInner + ringThick * 0.6 + 1
          : rCatInner + 2;
        const pctTitleBandOuter = reverseTitleForBottom
          ? rCatOuter - 2
          : rCatInner + ringThick * 0.42 - 1;
        const autoText = `${stats.porcentajeAutonomia}%`;
        const autoFit = fitRingPctLabel(
          autoText,
          isSplit ? sec.startDeg : effStartDeg,
          isSplit ? splitDeg : effEndDeg,
          rPctInTitleArc,
          pctTitleBandInner,
          pctTitleBandOuter,
          13.5
        );
        const autoPctX = autoFit.x;
        const autoPctY = autoFit.y;
        const autoPctFontSize = autoFit.fontSize;

        const faltanteText =
          ratio <= 0 ? `0% (${stats.porcentajeRestante}%)` : `${stats.porcentajeRestante}%`;
        const faltanteFit = fitRingPctLabel(
          faltanteText,
          isSplit ? splitDeg : effStartDeg,
          isSplit ? sec.endDeg : effEndDeg,
          rPctInTitleArc,
          pctTitleBandInner,
          pctTitleBandOuter,
          13.5
        );
        const faltantePctX = faltanteFit.x;
        const faltantePctY = faltanteFit.y;
        const faltantePctFontSize = faltanteFit.fontSize;

        const attrSummary =
          Array.isArray(sec.cat.atributos) && sec.cat.atributos.length > 0
            ? ` — ${sec.cat.atributos
                .filter((a) => a.valor?.trim())
                .map((a) => (a.clave?.trim() ? `${a.clave}: ${a.valor}` : a.valor))
                .join(' | ')}`
            : '';

        // Sub-segmentos acumulados de los 4 niveles de actuación (para modo 'acumulado')
        const counts = stats.nivelesCounts || {
          autonomia: stats.enAutonomia,
          consolidacion: 0,
          iniciandose: 0,
          por_desarrollo: Math.max(0, stats.totalPreguntas - stats.enAutonomia),
        };
        const totalAcum =
          counts.autonomia +
          counts.consolidacion +
          counts.iniciandose +
          counts.por_desarrollo;
        const acumuladoSegments: Array<{
          key: keyof CategoriaNivelesCounts;
          nombre: string;
          color: string;
          count: number;
          pct: number;
          startDeg: number;
          endDeg: number;
          span: number;
          path: string;
          pctX: number;
          pctY: number;
          pctFontSize: number;
          pctRotate: number;
          textColor: string;
          showPct: boolean;
        }> = [];
        const acumuladoBridges: Array<{
          gradId: string;
          path: string;
          fromColor: string;
          toColor: string;
          x1: number;
          y1: number;
          x2: number;
          y2: number;
        }> = [];

        if (isAcumulado && totalAcum > 0) {
          let cursorDeg = effStartDeg;
          const rAcumPct = reverseTitleForBottom
            ? rCatInner + ringThick * 0.8
            : rCatInner + ringThick * 0.22;
          orderedAcumuladoLevels.forEach((lvl) => {
            const count = counts[lvl.key] || 0;
            if (count <= 0) return;
            const segSpan = totalSpan * (count / totalAcum);
            const segEndDeg = Math.min(effEndDeg, cursorDeg + segSpan);
            const pct = Math.round((count / totalAcum) * 100);
            const segFit = fitRingPctLabel(
              `${pct}%`,
              cursorDeg,
              segEndDeg,
              rAcumPct,
              pctTitleBandInner,
              pctTitleBandOuter,
              12
            );
            acumuladoSegments.push({
              key: lvl.key,
              nombre: lvl.nombre,
              color: lvl.color,
              count,
              pct,
              startDeg: cursorDeg,
              endDeg: segEndDeg,
              span: segSpan,
              path: describeAnnularSector(0, 0, rCatInner, rCatOuter, cursorDeg, segEndDeg),
              pctX: segFit.x,
              pctY: segFit.y,
              pctFontSize: segFit.fontSize,
              pctRotate: segFit.rotate,
              textColor: getContrastTextColor(lvl.color),
              showPct: segFit.visible,
            });
            cursorDeg = segEndDeg;
          });

          // Puentes con degradado suave y amplio (fade profesional) entre niveles adyacentes
          for (let k = 0; k < acumuladoSegments.length - 1; k++) {
            const prevSeg = acumuladoSegments[k];
            const nextSeg = acumuladoSegments[k + 1];
            const halfDeg = Math.min(14, prevSeg.span * 0.48, nextSeg.span * 0.48);
            if (halfDeg > 0.4) {
              const boundaryDeg = prevSeg.endDeg;
              const bStart = boundaryDeg - halfDeg;
              const bEnd = boundaryDeg + halfDeg;
              const radA = (bStart * Math.PI) / 180;
              const radB = (bEnd * Math.PI) / 180;
              const bGradId = `diana-acum-grad-${subKey}-${sec.cat.id}-${prevSeg.key}-${nextSeg.key}`.replace(
                /[^a-zA-Z0-9_-]/g,
                '_'
              );
              acumuladoBridges.push({
                gradId: bGradId,
                path: describeAnnularSector(
                  0,
                  0,
                  rCatInner,
                  rCatOuter,
                  Math.max(effStartDeg, bStart - 0.5),
                  Math.min(effEndDeg, bEnd + 0.5)
                ),
                fromColor: prevSeg.color,
                toColor: nextSeg.color,
                x1: rText * Math.cos(radA),
                y1: rText * Math.sin(radA),
                x2: rText * Math.cos(radB),
                y2: rText * Math.sin(radB),
              });
            }
          }
        }

        return {
          sec,
          stats,
          ratio,
          isWaitingStages,
          isAcumulado,
          acumuladoSegments,
          acumuladoBridges,
          outerAccentPath,
          autonomiaRingColor,
          fullArcPath,
          hitArcPath,
          autonomiaArcPath,
          faltanteArcPath,
          blendBridgePath,
          gradId,
          gradX1: rText * Math.cos(radBlendA),
          gradY1: rText * Math.sin(radBlendA),
          gradX2: rText * Math.cos(radBlendB),
          gradY2: rText * Math.sin(radBlendB),
          tooltipX,
          tooltipY,
          displayTitle,
          titleTextPathId,
          titleArcPath,
          titleLinePaths,
          titleFontSize,
          titleFill,
          autoTextColor,
          faltanteTextColor,
          autoPctX,
          autoPctY,
          autoPctFontSize,
          faltantePctX,
          faltantePctY,
          faltantePctFontSize,
          autoPctRotate: autoFit.rotate,
          autoPctVisible: autoFit.visible,
          faltantePctRotate: faltanteFit.rotate,
          faltantePctVisible: faltanteFit.visible,
          attrSummary,
        };
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
      cx,
      cy,
      rCatInner,
      rCatOuter,
      geomKey,
      etapasKey,
      statsKey,
      categoriasHabilidades,
      totalEtapasCount,
      student,
      nivelesActuacionGlobal,
      noAutonomiaColor,
      ringMode,
      subKey,
    ]);

    if (preparedSectores.length === 0) return null;

    const hoveredCatId =
      interaction.hovered?.subKey === subKey ? interaction.hovered.cat.id : null;
    const pinnedCatId =
      interaction.pinned?.subKey === subKey ? interaction.pinned.cat.id : null;
    const activeCatId = hoveredCatId || pinnedCatId;
    const activePrepared = activeCatId
      ? preparedSectores.find((item) => item.sec.cat.id === activeCatId) || null
      : null;

    return (
      <g data-testid="diana-categorias-outer-ring">
        <style>{`
          @keyframes dianaCatPopBorder {
            0% {
              opacity: 0;
              transform: scale(1);
            }
            100% {
              opacity: 1;
              transform: scale(1.032);
            }
          }
        `}</style>
        <g transform={`translate(${cx}, ${cy})`}>
          <defs>
            {preparedSectores.map((item) => (
              <React.Fragment key={`defs-${item.sec.cat.id}`}>
                <path id={item.titleTextPathId} d={item.titleArcPath} />
                {item.titleLinePaths.map((line) => (
                  <path key={line.id} id={line.id} d={line.d} />
                ))}
                {item.blendBridgePath && (
                  <linearGradient
                    id={item.gradId}
                    gradientUnits="userSpaceOnUse"
                    x1={item.gradX1}
                    y1={item.gradY1}
                    x2={item.gradX2}
                    y2={item.gradY2}
                  >
                    <stop offset="0%" stopColor={item.autonomiaRingColor} />
                    <stop offset="100%" stopColor={noAutonomiaColor || CATEGORIA_NO_AUTONOMIA_COLOR} />
                  </linearGradient>
                )}
                {item.acumuladoBridges.map((bridge) => (
                  <linearGradient
                    key={bridge.gradId}
                    id={bridge.gradId}
                    gradientUnits="userSpaceOnUse"
                    x1={bridge.x1}
                    y1={bridge.y1}
                    x2={bridge.x2}
                    y2={bridge.y2}
                  >
                    <stop offset="0%" stopColor={bridge.fromColor} />
                    <stop offset="100%" stopColor={bridge.toColor} />
                  </linearGradient>
                ))}
              </React.Fragment>
            ))}
          </defs>

          <circle
            cx={0}
            cy={0}
            r={rCatInner}
            fill="none"
            stroke="#e2e8f0"
            strokeWidth={1}
            pointerEvents="none"
          />

          {preparedSectores.map((item) => {
            const { sec, stats, ratio } = item;
            const isActiveCat =
              hoveredCatId === sec.cat.id || pinnedCatId === sec.cat.id;

            return (
              <g
                key={`outer-cat-${subKey}-${sec.cat.id}`}
                data-testid={`diana-categoria-sector-${sec.cat.id}`}
                data-active={isActiveCat ? 'true' : 'false'}
                className="cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  store.togglePinned({
                    subKey,
                    cat: sec.cat,
                    stats,
                    x: item.tooltipX,
                    y: item.tooltipY,
                  });
                }}
                onMouseEnter={() =>
                  store.setHovered({
                    subKey,
                    cat: sec.cat,
                    stats,
                    x: item.tooltipX,
                    y: item.tooltipY,
                  })
                }
                onMouseLeave={() => store.setHovered(null)}
              >
                <path d={item.hitArcPath} fill="transparent" stroke="none" />

                <title>
                  {sec.cat.nombre} · {stats.porcentajeAutonomia}% Autonomía (Preguntas{' '}
                  {sec.cat.desde}–{sec.cat.hasta} · {stats.enAutonomia} de{' '}
                  {stats.totalPreguntas})
                  {item.attrSummary}
                </title>

                <g
                  pointerEvents="none"
                  style={{
                    transformOrigin: '0px 0px',
                    transform: isActiveCat ? 'scale(1.032)' : 'scale(1)',
                    transition:
                      'transform 220ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease',
                    opacity: isActiveCat ? 1 : 0.94,
                  }}
                >
                  {item.isWaitingStages ? (
                    <path
                      data-testid={`diana-categoria-waiting-arc-${sec.cat.id}`}
                      d={item.fullArcPath}
                      fill="#e2e8f0"
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  ) : item.isAcumulado && item.acumuladoSegments.length > 0 ? (
                    <>
                      {item.acumuladoSegments.map((seg) => (
                        <path
                          key={`acum-seg-${sec.cat.id}-${seg.key}`}
                          data-testid={`diana-categoria-acumulado-arc-${sec.cat.id}-${seg.key}`}
                          d={seg.path}
                          fill={seg.color}
                        />
                      ))}
                      {item.acumuladoBridges.map((bridge) => (
                        <path
                          key={`acum-bridge-${bridge.gradId}`}
                          data-testid={`diana-categoria-acumulado-fade-${sec.cat.id}`}
                          d={bridge.path}
                          fill={`url(#${bridge.gradId})`}
                        />
                      ))}
                      {/* Banda exterior sutil con el color propio de la categoría para distinguir bloques sin bordes bruscos */}
                      {item.outerAccentPath && (
                        <path
                          d={item.outerAccentPath}
                          fill={item.autonomiaRingColor}
                          fillOpacity={0.9}
                        />
                      )}
                      <path
                        data-testid={`diana-categoria-frame-${sec.cat.id}`}
                        d={item.fullArcPath}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth={2}
                        strokeLinejoin="round"
                      />
                    </>
                  ) : ratio >= 1 ? (
                    <path
                      data-testid={`diana-categoria-autonomia-arc-${sec.cat.id}`}
                      d={item.fullArcPath}
                      fill={item.autonomiaRingColor}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  ) : ratio <= 0 ? (
                    <path
                      data-testid={`diana-categoria-faltante-arc-${sec.cat.id}`}
                      d={item.fullArcPath}
                      fill={noAutonomiaColor || CATEGORIA_NO_AUTONOMIA_COLOR}
                      stroke="#ffffff"
                      strokeWidth={2}
                    />
                  ) : (
                    <>
                      {item.autonomiaArcPath && (
                        <path
                          data-testid={`diana-categoria-autonomia-arc-${sec.cat.id}`}
                          d={item.autonomiaArcPath}
                          fill={item.autonomiaRingColor}
                        />
                      )}
                      {item.faltanteArcPath && (
                        <path
                          data-testid={`diana-categoria-faltante-arc-${sec.cat.id}`}
                          d={item.faltanteArcPath}
                          fill={noAutonomiaColor || CATEGORIA_NO_AUTONOMIA_COLOR}
                        />
                      )}
                      {item.blendBridgePath && (
                        <path
                          data-testid={`diana-categoria-gradient-arc-${sec.cat.id}`}
                          d={item.blendBridgePath}
                          fill={`url(#${item.gradId})`}
                        />
                      )}
                      <path
                        d={item.fullArcPath}
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth={2}
                      />
                    </>
                  )}

                  {item.displayTitle && (
                    <text
                      fill={!item.isWaitingStages ? '#ffffff' : item.titleFill}
                      fontSize={item.titleFontSize}
                      fontWeight="700"
                      style={
                        !item.isWaitingStages
                          ? {
                              paintOrder: 'stroke',
                              stroke: 'rgba(15, 23, 42, 0.85)',
                              strokeWidth: 2.6,
                              strokeLinejoin: 'round',
                            }
                          : undefined
                      }
                    >
                      {item.titleLinePaths.map((line) => (
                        <textPath
                          key={`tp-${line.id}`}
                          href={`#${line.id}`}
                          startOffset="50%"
                          textAnchor="middle"
                        >
                          {line.text}
                        </textPath>
                      ))}
                    </text>
                  )}

                  {!item.isWaitingStages && item.isAcumulado && item.acumuladoSegments.length > 0 ? (
                    item.acumuladoSegments.map(
                      (seg) =>
                        seg.showPct && (
                          <text
                            key={`acum-pct-${sec.cat.id}-${seg.key}`}
                            data-testid={`diana-categoria-acumulado-pct-${sec.cat.id}-${seg.key}`}
                            x={seg.pctX}
                            y={seg.pctY}
                            transform={`rotate(${seg.pctRotate} ${seg.pctX} ${seg.pctY})`}
                            textAnchor="middle"
                            dominantBaseline="central"
                            fill="#ffffff"
                            fontSize={seg.pctFontSize}
                            fontWeight="800"
                            style={{
                              paintOrder: 'stroke',
                              stroke: 'rgba(15, 23, 42, 0.88)',
                              strokeWidth: 2.2,
                              strokeLinejoin: 'round',
                            }}
                          >
                            {seg.pct}%
                          </text>
                        )
                    )
                  ) : (
                    <>
                      {!item.isWaitingStages && ratio > 0 && item.autoPctVisible && (
                        <text
                          data-testid={`diana-categoria-pct-${sec.cat.id}`}
                          x={item.autoPctX}
                          y={item.autoPctY}
                          transform={`rotate(${item.autoPctRotate} ${item.autoPctX} ${item.autoPctY})`}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="#ffffff"
                          fontSize={item.autoPctFontSize}
                          fontWeight="800"
                          style={{
                            paintOrder: 'stroke',
                            stroke: 'rgba(15, 23, 42, 0.88)',
                            strokeWidth: 2.2,
                            strokeLinejoin: 'round',
                          }}
                        >
                          {stats.porcentajeAutonomia}%
                        </text>
                      )}

                      {!item.isWaitingStages && ratio < 1 && item.faltantePctVisible && (
                        <text
                          data-testid={`diana-categoria-faltante-pct-${sec.cat.id}`}
                          x={item.faltantePctX}
                          y={item.faltantePctY}
                          transform={`rotate(${item.faltantePctRotate} ${item.faltantePctX} ${item.faltantePctY})`}
                          textAnchor="middle"
                          dominantBaseline="central"
                          fill="#ffffff"
                          fontSize={item.faltantePctFontSize}
                          fontWeight="800"
                          style={{
                            paintOrder: 'stroke',
                            stroke: 'rgba(15, 23, 42, 0.88)',
                            strokeWidth: 2.2,
                            strokeLinejoin: 'round',
                          }}
                        >
                          {ratio <= 0
                            ? `0% (${stats.porcentajeRestante}%)`
                            : `${stats.porcentajeRestante}%`}
                        </text>
                      )}
                    </>
                  )}
                </g>
              </g>
            );
          })}

          {activePrepared && (
            <g
              key={`active-border-${activePrepared.sec.cat.id}`}
              pointerEvents="none"
              style={{
                transformOrigin: '0px 0px',
                animation:
                  'dianaCatPopBorder 220ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
              }}
            >
              <path
                d={activePrepared.fullArcPath}
                fill="none"
                stroke="rgba(15, 23, 42, 0.22)"
                strokeWidth={8}
              />
              <path
                d={activePrepared.fullArcPath}
                fill="none"
                stroke="#0f172a"
                strokeWidth={3.2}
              />
              <path
                d={activePrepared.fullArcPath}
                fill="none"
                stroke="#ffffff"
                strokeWidth={1.3}
                strokeOpacity={0.9}
              />
            </g>
          )}
        </g>
      </g>
    );
  }
);
CategoriasOuterRingSvg.displayName = 'CategoriasOuterRingSvg';

export const CategoriaFormulaInfoButton = React.memo<{
  autonomiaColor?: string;
  scopeMode?: 'estudiante' | 'aula';
}>(({ autonomiaColor = CATEGORIA_AUTONOMIA_COLOR, scopeMode = 'estudiante' }) => {
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const isOpen = isPinnedOpen || isHovered;

  useEffect(() => {
    if (!isPinnedOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPinnedOpen(false);
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsPinnedOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isPinnedOpen]);

  const isAula = scopeMode === 'aula';

  return (
    <div
      ref={wrapperRef}
      className="relative inline-flex items-center"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <button
        type="button"
        data-testid="diana-categoria-formula-info-btn"
        aria-label="Explicar cómo se calculan los porcentajes de categoría"
        aria-expanded={isOpen}
        title="¿Cómo se calculan los porcentajes del anillo de categorías?"
        onClick={(e) => {
          e.stopPropagation();
          setIsPinnedOpen((prev) => !prev);
        }}
        className={`inline-flex items-center justify-center w-8 h-8 rounded-full border transition-all duration-200 cursor-pointer ${
          isOpen
            ? 'bg-white text-indigo-800 border-white shadow-md scale-105'
            : 'bg-white/15 hover:bg-white/25 text-white border-white/30 hover:border-white/50'
        }`}
      >
        <MdInfoOutline className="w-4.5 h-4.5" />
      </button>

      {isOpen && (
        <div
          role="dialog"
          aria-label="Cálculo de porcentajes de categoría"
          data-testid="diana-categoria-formula-popover"
          onClick={(e) => e.stopPropagation()}
          className="absolute right-0 top-full mt-2 w-72 sm:w-80 z-50 rounded-2xl bg-slate-900 text-white border border-slate-700/90 shadow-2xl p-3.5 text-left text-xs space-y-2.5"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-50">
              <MdInfoOutline className="w-4 h-4 text-sky-400 shrink-0" />
              <span>¿Cómo se calcula el porcentaje?</span>
            </div>
            {isPinnedOpen && (
              <button
                type="button"
                onClick={() => setIsPinnedOpen(false)}
                aria-label="Cerrar explicación de porcentajes"
                className="p-0.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <MdClose className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <p className="text-[11px] leading-relaxed text-slate-200">
            {isAula ? (
              <>
                Cada segmento del anillo exterior agrupa las preguntas del bloque y suma todos los
                estudiantes del aula que lograron el nivel <strong className="text-white">Autonomía</strong>{' '}
                en esas preguntas:
              </>
            ) : (
              <>
                Cada segmento del anillo exterior representa un bloque de preguntas y se divide
                proporcionalmente según cuántas de ellas alcanzaron el nivel{' '}
                <strong className="text-white">Autonomía</strong>:
              </>
            )}
          </p>

          <div className="rounded-xl bg-slate-800/90 border border-slate-700/80 px-2.5 py-2 font-mono text-[10.5px] text-sky-200 leading-snug">
            {isAula
              ? '% Autonomía = (Total Autonomía en el bloque ÷ Total alumno-pregunta) × 100'
              : '% Autonomía = (Preguntas en Autonomía ÷ Total del bloque) × 100'}
          </div>

          <div className="space-y-1.5 text-[11px]">
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-xs shrink-0 border border-white/40"
                style={{ backgroundColor: autonomiaColor }}
              />
              <span className="text-slate-200">
                <strong className="text-white">Verde:</strong>{' '}
                {isAula
                  ? 'promedio real de Autonomía del aula en el bloque.'
                  : '% de preguntas con nivel Autonomía logrado.'}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span
                className="w-3 h-3 rounded-xs shrink-0 border border-white/40"
                style={{ backgroundColor: CATEGORIA_NO_AUTONOMIA_COLOR }}
              />
              <span className="text-slate-200">
                <strong className="text-white">Rojo:</strong>{' '}
                {isAula
                  ? '% restante del aula que aún no alcanza Autonomía.'
                  : '% restante que aún no logra Autonomía.'}
              </span>
            </div>
          </div>

          <div className="pt-2 border-t border-slate-700/80 text-[10.5px] leading-relaxed text-slate-300">
            {isAula ? (
              <>
                <strong className="text-amber-300">Ejemplo:</strong> En <strong>2 preguntas</strong>{' '}
                con <strong>35 estudiantes</strong> (70 registros), si logran Autonomía{' '}
                <strong>56/70</strong>, el anillo muestra <strong>80% verde</strong> y{' '}
                <strong>20% rojo</strong>.
              </>
            ) : (
              <>
                <strong className="text-amber-300">Ejemplo:</strong> Si una categoría agrupa{' '}
                <strong>2 preguntas</strong>, cada una vale <strong>50%</strong>. Si en 1 logra
                Autonomía y en 1 no, el anillo mostrará <strong>50% verde</strong> y{' '}
                <strong>50% rojo</strong>.
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
});
CategoriaFormulaInfoButton.displayName = 'CategoriaFormulaInfoButton';

export const CategoriaRingModeSwitch = React.memo<{
  value: CategoriaRingMode;
  onChange: (mode: CategoriaRingMode) => void;
  variant?: 'header' | 'light';
}>(({ value, onChange, variant = 'header' }) => {
  const isHeader = variant === 'header';
  return (
    <div
      role="group"
      aria-label="Modo de visualización del anillo de categorías"
      data-testid="diana-categoria-ring-mode-switch"
      className={`inline-flex items-center p-0.5 rounded-full border text-[11px] font-bold shrink-0 max-w-full ${
        isHeader
          ? 'bg-slate-900/35 border-white/25 text-white'
          : 'bg-slate-100 border-slate-200 text-slate-600'
      }`}
    >
      <button
        type="button"
        data-testid="diana-ring-mode-autonomia-btn"
        aria-pressed={value === 'autonomia'}
        onClick={(e) => {
          e.stopPropagation();
          onChange('autonomia');
        }}
        className={`px-2 sm:px-2.5 py-1 rounded-full transition-all cursor-pointer whitespace-nowrap ${
          value === 'autonomia'
            ? isHeader
              ? 'bg-white text-indigo-800 shadow-xs'
              : 'bg-slate-900 text-white shadow-xs'
            : isHeader
              ? 'text-white/80 hover:text-white'
              : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        Autónomo
      </button>
      <button
        type="button"
        data-testid="diana-ring-mode-acumulado-btn"
        aria-pressed={value === 'acumulado'}
        onClick={(e) => {
          e.stopPropagation();
          onChange('acumulado');
        }}
        className={`px-2 sm:px-2.5 py-1 rounded-full transition-all cursor-pointer whitespace-nowrap ${
          value === 'acumulado'
            ? isHeader
              ? 'bg-white text-indigo-800 shadow-xs'
              : 'bg-indigo-600 text-white shadow-xs'
            : isHeader
              ? 'text-white/80 hover:text-white'
              : 'text-slate-600 hover:text-slate-900'
        }`}
      >
        Acumulado
      </button>
    </div>
  );
});
CategoriaRingModeSwitch.displayName = 'CategoriaRingModeSwitch';

export interface CategoriaPopupOverlayProps {
  targetSubKey: string;
  vbMinX: number;
  vbWidth: number;
  vbMinY?: number;
  vbHeight?: number;
  store: CategoriaInteractionStore;
  scopeMode?: 'estudiante' | 'aula';
  ringMode?: CategoriaRingMode;
  nivelesActuacionGlobal?: NivelActuacionItem[];
}

export const CategoriaPopupOverlay = React.memo<CategoriaPopupOverlayProps>(
  ({
    targetSubKey,
    vbMinX,
    vbWidth,
    vbMinY = vbMinX,
    vbHeight = vbWidth,
    store,
    scopeMode = 'estudiante',
    ringMode = 'acumulado',
    nivelesActuacionGlobal,
  }) => {
    const interaction = useSyncExternalStore(
      store.subscribe,
      store.getState,
      store.getState
    );
    const popupRef = useRef<HTMLDivElement | null>(null);
    const [savedPos, setSavedPos] = useState<SavedCategoriaPopupPosition | null>(() =>
      loadSavedCategoriaPopupPosition()
    );
    const [dragOffset, setDragOffset] = useState<{ x: number; y: number }>({
      x: 0,
      y: 0,
    });
    const [isDragging, setIsDragging] = useState<boolean>(false);
    const [showFormulaHelp, setShowFormulaHelp] = useState<boolean>(false);

    const pinnedMatch =
      interaction.pinned && interaction.pinned.subKey === targetSubKey
        ? interaction.pinned
        : null;
    const hoverMatch =
      interaction.hovered && interaction.hovered.subKey === targetSubKey
        ? interaction.hovered
        : null;

    const pinnedCatId = pinnedMatch?.cat.id ?? null;

    useEffect(() => {
      if (pinnedCatId) {
        setSavedPos(loadSavedCategoriaPopupPosition());
      }
      setDragOffset({ x: 0, y: 0 });
      setShowFormulaHelp(false);
    }, [pinnedCatId, targetSubKey]);

    useEffect(() => {
      if (!pinnedMatch) return;
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') {
          store.clearPinned();
        }
      };
      window.addEventListener('keydown', onKeyDown);
      return () => window.removeEventListener('keydown', onKeyDown);
    }, [pinnedMatch, store]);

    const activeData = pinnedMatch || hoverMatch;
    const isPinned = Boolean(pinnedMatch);

    const defaultLeftPct = activeData
      ? Math.min(Math.max(((activeData.x - vbMinX) / vbWidth) * 100, 18), 82)
      : 50;
    const defaultTopPct = activeData
      ? Math.min(Math.max(((activeData.y - vbMinY) / vbHeight) * 100, 14), 88)
      : 50;

    const effectiveLeftPct =
      isPinned && typeof savedPos?.leftPct === 'number' ? savedPos.leftPct : defaultLeftPct;
    const effectiveTopPct =
      isPinned && typeof savedPos?.topPct === 'number' ? savedPos.topPct : defaultTopPct;

    const handleStartDrag = useCallback(
      (e: React.MouseEvent<HTMLDivElement>) => {
        if ((e.target as HTMLElement).closest('button')) return;
        e.preventDefault();
        e.stopPropagation();

        const originMouseX = e.clientX;
        const originMouseY = e.clientY;
        const startOffsetX = savedPos?.offsetX ?? 0;
        const startOffsetY = savedPos?.offsetY ?? 0;
        let currentOffsetX = startOffsetX;
        let currentOffsetY = startOffsetY;
        let moved = false;

        setDragOffset({ x: startOffsetX, y: startOffsetY });
        setIsDragging(true);

        const handleMouseMove = (moveEvent: MouseEvent) => {
          moved = true;
          currentOffsetX = startOffsetX + (moveEvent.clientX - originMouseX);
          currentOffsetY = startOffsetY + (moveEvent.clientY - originMouseY);
          setDragOffset({
            x: currentOffsetX,
            y: currentOffsetY,
          });
        };

        const handleMouseUp = () => {
          setIsDragging(false);
          window.removeEventListener('mousemove', handleMouseMove);
          window.removeEventListener('mouseup', handleMouseUp);

          if (!moved) return;

          const parentEl = popupRef.current?.parentElement;
          if (parentEl && parentEl.clientWidth > 0 && parentEl.clientHeight > 0) {
            const nextLeftPct = Math.min(
              Math.max(effectiveLeftPct + (currentOffsetX / parentEl.clientWidth) * 100, 12),
              88
            );
            const nextTopPct = Math.min(
              Math.max(effectiveTopPct + (currentOffsetY / parentEl.clientHeight) * 100, 18),
              96
            );
            const nextPos: SavedCategoriaPopupPosition = {
              leftPct: Math.round(nextLeftPct * 100) / 100,
              topPct: Math.round(nextTopPct * 100) / 100,
            };
            saveSavedCategoriaPopupPosition(nextPos);
            setSavedPos(nextPos);
            setDragOffset({ x: 0, y: 0 });
          } else {
            const nextPos: SavedCategoriaPopupPosition = {
              offsetX: currentOffsetX,
              offsetY: currentOffsetY,
            };
            saveSavedCategoriaPopupPosition(nextPos);
            setSavedPos(nextPos);
          }
        };

        window.addEventListener('mousemove', handleMouseMove);
        window.addEventListener('mouseup', handleMouseUp);
      },
      [effectiveLeftPct, effectiveTopPct, savedPos?.offsetX, savedPos?.offsetY]
    );

    if (!activeData) return null;

    const renderOffsetX = isDragging ? dragOffset.x : (savedPos?.offsetX ?? dragOffset.x);
    const renderOffsetY = isDragging ? dragOffset.y : (savedPos?.offsetY ?? dragOffset.y);
    const isAula = scopeMode === 'aula';

    return (
      <div
        ref={popupRef}
        data-testid={isPinned ? 'diana-categoria-pinned-popup' : 'diana-categoria-tooltip'}
        className={`absolute select-none ${
          isPinned ? 'z-40 pointer-events-auto' : 'z-30 pointer-events-none'
        }`}
        style={{
          left: `${effectiveLeftPct}%`,
          top: `${effectiveTopPct}%`,
          transform: isPinned
            ? `translate3d(calc(-50% + ${renderOffsetX}px), calc(-115% + ${renderOffsetY}px), 0)`
            : 'translate(-50%, -115%)',
          willChange: isPinned ? 'transform' : undefined,
        }}
      >
        <style>{`
          @keyframes dianaCatCardIn {
            0% {
              opacity: 0;
              transform: translateY(4px) scale(0.97);
            }
            100% {
              opacity: 1;
              transform: translateY(0) scale(1);
            }
          }
        `}</style>
        <div
          style={{
            animation: 'dianaCatCardIn 160ms cubic-bezier(0.22, 1, 0.36, 1)',
          }}
          className={`bg-slate-900/95 text-white rounded-xl shadow-2xl border text-xs min-w-[220px] max-w-[300px] ${
            isPinned ? 'border-blue-400/70 ring-2 ring-blue-500/25' : 'border-slate-700/80'
          }`}
        >
          {isPinned && (
            <div
              data-testid="diana-categoria-drag-handle"
              onMouseDown={handleStartDrag}
              onDoubleClick={(e) => {
                e.stopPropagation();
                saveSavedCategoriaPopupPosition(null);
                setSavedPos(null);
                setDragOffset({ x: 0, y: 0 });
              }}
              className={`flex items-center justify-between gap-2 px-3 py-1.5 rounded-t-xl bg-slate-800/90 border-b border-slate-700/80 text-[10px] text-slate-300 ${
                isDragging ? 'cursor-grabbing' : 'cursor-grab'
              }`}
              title="Arrastra para mover este detalle (doble clic para restablecer posición)"
            >
              <span className="inline-flex items-center gap-1 font-semibold tracking-wide uppercase">
                <MdDragIndicator className="text-sm text-slate-400" />
                <span>Arrastra para mover</span>
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  store.clearPinned();
                }}
                aria-label="Cerrar detalle de categoría"
                title="Cerrar (Escape)"
                className="p-0.5 rounded text-slate-400 hover:text-white hover:bg-slate-700 cursor-pointer"
              >
                <MdClose className="text-sm" />
              </button>
            </div>
          )}

          <div className="px-3 py-2 space-y-1.5">
            <div className="flex items-center gap-2 whitespace-nowrap font-semibold">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0 border border-white/50"
                style={{ backgroundColor: activeData.cat.color }}
              />
              <span className="font-bold text-white truncate">{activeData.cat.nombre}</span>
              <span className="opacity-40">•</span>
              <span className="text-slate-300 shrink-0">
                Preguntas {activeData.cat.desde}–{activeData.cat.hasta}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-[11px] bg-slate-800/80 rounded-lg px-2 py-1 border border-slate-700/70">
              <span className="text-emerald-300 font-bold">
                {activeData.stats.porcentajeAutonomia}% Autonomía (
                {activeData.stats.enAutonomia}/{activeData.stats.totalPreguntas})
              </span>
              <div className="flex items-center gap-1.5 shrink-0">
                {activeData.stats.porcentajeRestante > 0 && (
                  <span className="text-rose-400 font-semibold">
                    {activeData.stats.porcentajeRestante}% faltante
                  </span>
                )}
                {isPinned && (
                  <button
                    type="button"
                    data-testid="diana-categoria-popup-formula-btn"
                    aria-label="Ver cálculo del porcentaje de esta categoría"
                    title="¿Cómo se calcula este porcentaje?"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowFormulaHelp((prev) => !prev);
                    }}
                    className={`p-0.5 rounded-full transition-colors cursor-pointer ${
                      showFormulaHelp
                        ? 'text-sky-300 bg-slate-700'
                        : 'text-slate-400 hover:text-sky-300 hover:bg-slate-700/70'
                    }`}
                  >
                    <MdInfoOutline className="text-sm" />
                  </button>
                )}
              </div>
            </div>

            {isAula &&
              activeData.stats.estudiantesAutonomia &&
              activeData.stats.estudiantesAutonomia.totalEstudiantes > 0 && (
                <div
                  data-testid="diana-categoria-tooltip-estudiantes-autonomia"
                  className="flex flex-col gap-1 text-[10.5px] bg-slate-800/80 rounded-lg px-2 py-1.5 border border-slate-700/70"
                  title="Estudiantes que lograron Autonomía en al menos el 85% de las preguntas del bloque"
                >
                  <div className="text-slate-300 font-semibold">
                    Estudiantes ({activeData.stats.estudiantesAutonomia.totalEstudiantes}):
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-emerald-300 font-bold">
                      {activeData.stats.estudiantesAutonomia.lograronAutonomia}{' '}
                      {activeData.stats.estudiantesAutonomia.lograronAutonomia === 1
                        ? 'logró'
                        : 'lograron'}{' '}
                      ({activeData.stats.estudiantesAutonomia.porcentajeLograron}%)
                    </span>
                    <span className="text-rose-400 font-bold">
                      {activeData.stats.estudiantesAutonomia.noLograronAutonomia}{' '}
                      {activeData.stats.estudiantesAutonomia.noLograronAutonomia === 1
                        ? 'no logró'
                        : 'no lograron'}{' '}
                      ({activeData.stats.estudiantesAutonomia.porcentajeNoLograron}%)
                    </span>
                  </div>
                </div>
              )}

            {ringMode === 'acumulado' && activeData.stats.nivelesCounts && (
              <div
                data-testid="diana-categoria-acumulado-breakdown"
                className="grid grid-cols-2 gap-1 pt-0.5"
              >
                {(
                  [
                    { key: 'autonomia', fallbackNombre: 'Autonomía', fallbackColor: '#8cb346' },
                    { key: 'consolidacion', fallbackNombre: 'Consolidación', fallbackColor: '#f97316' },
                    { key: 'iniciandose', fallbackNombre: 'Iniciándose', fallbackColor: '#9f4242' },
                    { key: 'por_desarrollo', fallbackNombre: 'Por desarrollar', fallbackColor: '#9ca3af' },
                  ] as const
                ).map((item) => {
                  const counts = activeData.stats.nivelesCounts!;
                  const totalN =
                    counts.autonomia +
                    counts.consolidacion +
                    counts.iniciandose +
                    counts.por_desarrollo;
                  const val = counts[item.key] || 0;
                  const pct = totalN > 0 ? Math.round((val / totalN) * 100) : 0;
                  const lvlMeta = (
                    (nivelesActuacionGlobal && nivelesActuacionGlobal.length > 0
                      ? nivelesActuacionGlobal
                      : DEFAULT_NIVELES_ACTUACIONES) || []
                  ).find((n) => n.key === item.key);
                  const dotColor = lvlMeta?.color || item.fallbackColor;
                  const label = lvlMeta?.nombre || item.fallbackNombre;
                  return (
                    <div
                      key={item.key}
                      className="flex items-center justify-between gap-1.5 rounded-md bg-slate-800/70 px-1.5 py-1 border border-slate-700/60 text-[10px]"
                    >
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span className="truncate text-slate-200">{label}</span>
                      </span>
                      <span className="font-bold text-white shrink-0">
                        {val} ({pct}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            )}

            {isPinned && showFormulaHelp && (
              <div
                data-testid="diana-categoria-popup-formula-note"
                className="rounded-lg bg-slate-800/95 border border-sky-500/35 px-2.5 py-1.5 text-[10.5px] leading-snug text-slate-200 space-y-0.5"
              >
                <div className="font-semibold text-sky-300">Cálculo del bloque:</div>
                <div>
                  ({activeData.stats.enAutonomia} en Autonomía ÷ {activeData.stats.totalPreguntas}{' '}
                  {isAula
                    ? activeData.stats.totalPreguntas === 1
                      ? 'registro alumno-pregunta'
                      : 'registros alumno-pregunta'
                    : activeData.stats.totalPreguntas === 1
                    ? 'pregunta'
                    : 'preguntas'}
                  ) × 100 ={' '}
                  <strong className="text-emerald-300">
                    {activeData.stats.porcentajeAutonomia}%
                  </strong>
                  {activeData.stats.porcentajeRestante > 0
                    ? ` · faltante: ${activeData.stats.porcentajeRestante}%`
                    : ''}
                </div>
              </div>
            )}

            {Array.isArray(activeData.cat.atributos) &&
              activeData.cat.atributos.some((a) => a.valor?.trim()) && (
                <div className="pt-1 border-t border-slate-700/80 space-y-0.5 text-[11px] leading-snug">
                  {activeData.cat.atributos
                    .filter((a) => a.valor?.trim())
                    .map((attr, idx) => (
                      <div key={attr.id || idx} className="text-slate-200 break-words">
                        {attr.clave?.trim() ? (
                          <>
                            <span className="font-bold text-slate-100">
                              {attr.clave.trim()}:{' '}
                            </span>
                            <span>{attr.valor.trim()}</span>
                          </>
                        ) : (
                          <span>{attr.valor.trim()}</span>
                        )}
                      </div>
                    ))}
                </div>
              )}

            {!isPinned && (
              <div className="text-[10px] text-slate-400 pt-0.5 italic">
                Clic para fijar y mover mientras exploras preguntas
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
);
CategoriaPopupOverlay.displayName = 'CategoriaPopupOverlay';

export interface CategoriasResumenPanelProps {
  categoriasHabilidades?: CategoriaHabilidadRango[];
  statsByCategoryId?: Record<string, OuterCategoriaAutonomiaStats>;
  nivelesActuacionGlobal?: NivelActuacionItem[];
  scopeMode?: 'estudiante' | 'aula';
  store?: CategoriaInteractionStore;
  targetSubKey?: string;
}

export const CategoriasResumenPanel = React.memo<CategoriasResumenPanelProps>(
  ({
    categoriasHabilidades,
    statsByCategoryId,
    nivelesActuacionGlobal,
    scopeMode = 'aula',
    store,
    targetSubKey,
  }) => {
    const emptySnapshot = useMemo(() => ({ hovered: null, pinned: null }), []);
    const interaction = useSyncExternalStore(
      store ? store.subscribe : () => () => {},
      store ? store.getState : () => emptySnapshot,
      store ? store.getState : () => emptySnapshot
    );

    if (!categoriasHabilidades || categoriasHabilidades.length === 0 || !store) {
      return null;
    }

    const hoveredMatch =
      interaction.hovered &&
      (!targetSubKey || interaction.hovered.subKey === targetSubKey)
        ? interaction.hovered
        : null;
    const pinnedMatch =
      interaction.pinned &&
      (!targetSubKey || interaction.pinned.subKey === targetSubKey)
        ? interaction.pinned
        : null;
    const activeData = hoveredMatch || pinnedMatch;

    if (!activeData) return null;

    const cat = activeData.cat;
    const effectiveNiveles =
      (nivelesActuacionGlobal && nivelesActuacionGlobal.length > 0
        ? nivelesActuacionGlobal
        : DEFAULT_NIVELES_ACTUACIONES) || [];

    const orderedLevels = [
      { key: 'autonomia', fallbackNombre: 'Autonomía', fallbackColor: '#8cb346' },
      { key: 'consolidacion', fallbackNombre: 'Consolidación', fallbackColor: '#f97316' },
      { key: 'iniciandose', fallbackNombre: 'Iniciándose', fallbackColor: '#9f4242' },
      { key: 'por_desarrollo', fallbackNombre: 'Por desarrollar', fallbackColor: '#9ca3af' },
    ] as const;

    const stats: OuterCategoriaAutonomiaStats =
      statsByCategoryId?.[cat.id] ||
      activeData.stats || {
        totalPreguntas: 0,
        enAutonomia: 0,
        porcentajeAutonomia: 0,
        porcentajeRestante: 0,
      };
    const counts = stats.nivelesCounts || {
      autonomia: stats.enAutonomia,
      consolidacion: 0,
      iniciandose: 0,
      por_desarrollo: Math.max(0, stats.totalPreguntas - stats.enAutonomia),
    };
    const totalN =
      counts.autonomia +
      counts.consolidacion +
      counts.iniciandose +
      counts.por_desarrollo;
    const attrs = Array.isArray(cat.atributos)
      ? cat.atributos.filter((a) => a.valor?.trim())
      : [];

    return (
      <div
        data-testid="detalle-categorias-resumen-panel"
        className="rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-3 space-y-2 shadow-2xs"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0 border border-slate-300"
              style={{ backgroundColor: cat.color }}
            />
            <span className="text-xs font-extrabold text-slate-900 truncate">
              {cat.nombre}
            </span>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[10.5px] font-bold text-slate-600 bg-white px-2 py-0.5 rounded-full border border-slate-200">
              Preg. {cat.desde}–{cat.hasta}
            </span>
            {pinnedMatch && !hoveredMatch && (
              <button
                type="button"
                onClick={() => store.clearPinned()}
                className="p-0.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-white cursor-pointer"
                title="Quitar filtro de categoría"
                aria-label="Quitar filtro de categoría"
              >
                <MdClose className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 text-[11px] bg-white rounded-lg px-2.5 py-1 border border-slate-200/80">
          <span className="font-bold text-emerald-700">
            {stats.porcentajeAutonomia}% Autonomía ({stats.enAutonomia}/{stats.totalPreguntas})
          </span>
          {stats.porcentajeRestante > 0 && (
            <span className="font-semibold text-rose-600">
              {stats.porcentajeRestante}% faltante
            </span>
          )}
        </div>

        {scopeMode === 'aula' &&
          stats.estudiantesAutonomia &&
          stats.estudiantesAutonomia.totalEstudiantes > 0 && (
            <div
              data-testid="diana-categoria-estudiantes-autonomia"
              className="flex flex-wrap items-center justify-between gap-1.5 text-[10.5px] bg-white rounded-lg px-2.5 py-1.5 border border-slate-200/80"
              title="Estudiantes que lograron Autonomía en al menos el 85% de las preguntas del bloque"
            >
              <span className="font-semibold text-slate-600">
                Estudiantes ({stats.estudiantesAutonomia.totalEstudiantes}):
              </span>
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="inline-flex items-center gap-1 font-bold text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-md px-1.5 py-0.5">
                  <span>
                    {stats.estudiantesAutonomia.lograronAutonomia}{' '}
                    {stats.estudiantesAutonomia.lograronAutonomia === 1 ? 'logró' : 'lograron'} Autonomía
                  </span>
                  <span className="text-emerald-600/80 font-semibold">
                    ({stats.estudiantesAutonomia.porcentajeLograron}%)
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-rose-700 bg-rose-50 border border-rose-200/80 rounded-md px-1.5 py-0.5">
                  <span>
                    {stats.estudiantesAutonomia.noLograronAutonomia}{' '}
                    {stats.estudiantesAutonomia.noLograronAutonomia === 1 ? 'no logró' : 'no lograron'}
                  </span>
                  <span className="text-rose-600/80 font-semibold">
                    ({stats.estudiantesAutonomia.porcentajeNoLograron}%)
                  </span>
                </span>
              </div>
            </div>
          )}

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          {orderedLevels.map((lvl) => {
            const val = counts[lvl.key] || 0;
            const pct = totalN > 0 ? Math.round((val / totalN) * 100) : 0;
            const lvlMeta = effectiveNiveles.find((n) => n.key === lvl.key);
            const dotColor = lvlMeta?.color || lvl.fallbackColor;
            const label = lvlMeta?.nombre || lvl.fallbackNombre;
            return (
              <div
                key={`${cat.id}-${lvl.key}`}
                className="flex items-center justify-between gap-1 rounded-lg bg-white px-2 py-1 border border-slate-200/70 text-[10px]"
              >
                <span className="inline-flex items-center gap-1 min-w-0">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: dotColor }}
                  />
                  <span className="truncate text-slate-600">{label}</span>
                </span>
                <span className="font-bold text-slate-900 shrink-0">
                  {val} ({pct}%)
                </span>
              </div>
            );
          })}
        </div>

        {attrs.length > 0 && (
          <div className="pt-1 border-t border-indigo-200/60 flex flex-wrap gap-x-3 gap-y-0.5 text-[10.5px] text-slate-600">
            {attrs.map((attr, idx) => (
              <div key={attr.id || idx} className="break-words">
                {attr.clave?.trim() ? (
                  <>
                    <span className="font-bold text-slate-700">{attr.clave.trim()}: </span>
                    <span>{attr.valor.trim()}</span>
                  </>
                ) : (
                  <span>{attr.valor.trim()}</span>
                )}
              </div>
            ))}
          </div>
        )}

        {scopeMode === 'estudiante' && totalN === 0 && (
          <div className="text-[10px] text-slate-400 italic">
            Sin etapas evaluadas en este bloque
          </div>
        )}
      </div>
    );
  }
);
CategoriasResumenPanel.displayName = 'CategoriasResumenPanel';

export interface NivelResumenFooterItem {
  key: string;
  nombre: string;
  color: string;
  cantidad: number;
  total: number;
  porcentaje: number;
}

const ORDERED_NIVEL_FALLBACKS = [
  { key: 'autonomia', fallbackNombre: 'Autonomía', fallbackColor: '#8cb346' },
  { key: 'consolidacion', fallbackNombre: 'Consolidación', fallbackColor: '#f97316' },
  { key: 'iniciandose', fallbackNombre: 'Iniciándose', fallbackColor: '#9f4242' },
  { key: 'por_desarrollo', fallbackNombre: 'Por desarrollo', fallbackColor: '#9ca3af' },
] as const;

/**
 * Clasifica cada habilidad del catálogo en uno de los 4 niveles de actuación
 * a partir de su tasa de logro (0-100) y retorna el resumen cuantitativo.
 */
export function computeNivelesResumenFromTasas(
  catalogoActuaciones: { order: number }[],
  tasaPorActuacion: Record<number, number> | undefined,
  totalEtapas: number,
  nivelesActuacionGlobal?: NivelActuacionItem[]
): NivelResumenFooterItem[] {
  const effectiveNiveles =
    (nivelesActuacionGlobal && nivelesActuacionGlobal.length > 0
      ? nivelesActuacionGlobal
      : DEFAULT_NIVELES_ACTUACIONES) || [];
  const total = catalogoActuaciones.length;
  const maxStages = Math.max(1, totalEtapas);

  const counts: Record<string, number> = {
    autonomia: 0,
    consolidacion: 0,
    iniciandose: 0,
    por_desarrollo: 0,
  };

  catalogoActuaciones.forEach((act) => {
    const tasa = tasaPorActuacion?.[act.order] ?? 0;
    const superadasEquiv = Math.round((Math.max(0, Math.min(100, tasa)) / 100) * maxStages);
    const nivel = determinarNivelActuacion(superadasEquiv, maxStages, effectiveNiveles);
    const key = nivel?.key && counts[nivel.key] !== undefined ? nivel.key : 'por_desarrollo';
    counts[key] += 1;
  });

  return ORDERED_NIVEL_FALLBACKS.map((fb) => {
    const meta = effectiveNiveles.find((n) => n.key === fb.key);
    const cantidad = counts[fb.key] || 0;
    return {
      key: fb.key,
      nombre: meta?.nombre || fb.fallbackNombre,
      color: meta?.color || fb.fallbackColor,
      cantidad,
      total,
      porcentaje: total > 0 ? Math.round((cantidad / total) * 100) : 0,
    };
  });
}

/**
 * Calcula el resumen de habilidades por nivel de actuación de forma dinámica
 * usando la distribución real de estudiantes calculada sobre las etapas activadas.
 * Si no se dispone de distribución por estudiante, usa `fallbackTasas` con `totalEtapasActivas`.
 */
export function computeNivelesResumenFromDistribucion(
  catalogoActuaciones: { order: number }[],
  distribucionPorActuacionMap:
    | Record<
        number,
        {
          total: number;
          autonomia: number;
          consolidacion: number;
          iniciandose: number;
          por_desarrollo: number;
        }
      >
    | undefined,
  fallbackTasas: Record<number, number> | undefined,
  totalEtapasActivas: number,
  nivelesActuacionGlobal?: NivelActuacionItem[]
): NivelResumenFooterItem[] {
  const hasDistribucion =
    distribucionPorActuacionMap &&
    catalogoActuaciones.some((act) => (distribucionPorActuacionMap[act.order]?.total ?? 0) > 0);

  if (!hasDistribucion) {
    return computeNivelesResumenFromTasas(
      catalogoActuaciones,
      fallbackTasas,
      totalEtapasActivas,
      nivelesActuacionGlobal
    );
  }

  const effectiveNiveles =
    (nivelesActuacionGlobal && nivelesActuacionGlobal.length > 0
      ? nivelesActuacionGlobal
      : DEFAULT_NIVELES_ACTUACIONES) || [];
  const total = catalogoActuaciones.length;
  const maxStages = Math.max(1, totalEtapasActivas);

  const counts: Record<string, number> = {
    autonomia: 0,
    consolidacion: 0,
    iniciandose: 0,
    por_desarrollo: 0,
  };

  const levelKeys = ['autonomia', 'consolidacion', 'iniciandose', 'por_desarrollo'] as const;

  catalogoActuaciones.forEach((act) => {
    const dist = distribucionPorActuacionMap?.[act.order];
    if (dist && dist.total > 0) {
      let bestKey: (typeof levelKeys)[number] = 'por_desarrollo';
      let bestVal = -1;
      for (const k of levelKeys) {
        if ((dist[k] || 0) > bestVal) {
          bestVal = dist[k] || 0;
          bestKey = k;
        }
      }
      counts[bestKey] += 1;
    } else {
      const tasa = fallbackTasas?.[act.order] ?? 0;
      const superadasEquiv = Math.round((Math.max(0, Math.min(100, tasa)) / 100) * maxStages);
      const nivel = determinarNivelActuacion(superadasEquiv, maxStages, effectiveNiveles);
      const key = nivel?.key && counts[nivel.key] !== undefined ? nivel.key : 'por_desarrollo';
      counts[key] += 1;
    }
  });

  return ORDERED_NIVEL_FALLBACKS.map((fb) => {
    const meta = effectiveNiveles.find((n) => n.key === fb.key);
    const cantidad = counts[fb.key] || 0;
    return {
      key: fb.key,
      nombre: meta?.nombre || fb.fallbackNombre,
      color: meta?.color || fb.fallbackColor,
      cantidad,
      total,
      porcentaje: total > 0 ? Math.round((cantidad / total) * 100) : 0,
    };
  });
}

const NivelesResumenInfoButton: React.FC = React.memo(() => {
  const [isPinnedOpen, setIsPinnedOpen] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const isOpen = isPinnedOpen || isHovered;

  useEffect(() => {
    if (!isPinnedOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsPinnedOpen(false);
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setIsPinnedOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handlePointerDown);
    };
  }, [isPinnedOpen]);

  return (
    <div
      ref={wrapperRef}
      className="relative inline-flex items-center shrink-0 pl-1"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <button
        type="button"
        data-testid="niveles-resumen-info-btn"
        aria-label="Cómo se calculan los niveles de habilidades"
        aria-expanded={isOpen}
        title="¿Cómo se calculan estos valores de habilidades?"
        onClick={(e) => {
          e.stopPropagation();
          setIsPinnedOpen((prev) => !prev);
        }}
        className={`inline-flex items-center justify-center w-7 h-7 rounded-full border transition-all cursor-pointer ${
          isOpen
            ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
            : 'bg-slate-100 hover:bg-indigo-50 text-slate-600 hover:text-indigo-700 border-slate-200'
        }`}
      >
        <MdInfoOutline className="w-4 h-4" />
      </button>

      {isOpen && (
        <div
          role="tooltip"
          data-testid="niveles-resumen-info-popover"
          onClick={(e) => e.stopPropagation()}
          className="absolute bottom-full right-0 mb-2.5 w-80 sm:w-96 rounded-2xl bg-slate-900/95 backdrop-blur-md text-white p-4 shadow-2xl border border-slate-700/80 z-50 text-left"
        >
          <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-700/80">
            <span className="text-xs font-extrabold text-white tracking-wide">
              ¿Cómo se calculan los niveles de habilidades?
            </span>
            {isPinnedOpen && (
              <button
                type="button"
                onClick={() => setIsPinnedOpen(false)}
                className="p-0.5 rounded-full text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                aria-label="Cerrar explicación"
              >
                <MdClose className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <ul className="space-y-1.5 text-[11px] text-slate-200 leading-relaxed">
            <li>
              <strong className="text-white">1. Global o etapas seleccionadas:</strong>{' '}
              En <span className="text-indigo-300 font-semibold">Global</span> consolida todas las etapas configuradas; si marcas etapas puntuales (ej. <code className="text-indigo-300">EDI</code>, <code className="text-indigo-300">EP1</code>…), recalcula dinámicamente solo sobre esas etapas activas.
            </li>
            <li>
              <strong className="text-white">2. Salones y estudiantes evaluados:</strong>{' '}
              En salón toma los estudiantes del aula; en comparativa toma toda la I.E. (si <span className="text-slate-100 font-semibold">Promedio I.E.</span> está activo) o únicamente los de las secciones activadas.
            </li>
            <li>
              <strong className="text-white">3. Clasificación por estudiante:</strong>{' '}
              Para cada estudiante y habilidad se cuenta en cuántas de las etapas activas logró el criterio y se clasifica en <span className="text-emerald-300 font-semibold">Autonomía</span>,{' '}
              <span className="text-amber-300 font-semibold">Consolidación</span>,{' '}
              <span className="text-rose-300 font-semibold">Iniciándose</span> o{' '}
              <span className="text-slate-300 font-semibold">Por desarrollo</span>.
            </li>
            <li>
              <strong className="text-white">4. Nivel predominante por habilidad:</strong>{' '}
              Cada habilidad se asigna al nivel que concentra mayor cantidad de estudiantes y muestra su proporción sobre el total (<code className="text-indigo-300">X / N</code> y <code className="text-indigo-300">%</code>).
            </li>
          </ul>
        </div>
      )}
    </div>
  );
});
NivelesResumenInfoButton.displayName = 'NivelesResumenInfoButton';

export const NivelesResumenFooterBar: React.FC<{
  items: NivelResumenFooterItem[];
}> = React.memo(({ items }) => {
  if (!items || items.length === 0) return null;

  return (
    <div
      data-testid="niveles-resumen-footer-bar"
      className="w-full bg-white rounded-2xl border border-slate-200/80 p-3 sm:px-5 sm:py-3 shadow-2xs flex flex-wrap items-center justify-around gap-3 divide-y sm:divide-y-0 sm:divide-x divide-slate-100"
    >
      {items.map((st) => (
        <div
          key={st.key}
          data-testid={`stats-nivel-${st.key}`}
          className="flex items-center gap-3 sm:px-4 py-1.5 sm:py-0 flex-1 min-w-[155px] justify-between sm:justify-start rounded-xl transition-all"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span
              className="w-2.5 h-2.5 rounded-full shrink-0"
              style={{ backgroundColor: st.color }}
            />
            <div className="min-w-0">
              <span
                className="text-xs font-bold block truncate"
                style={{ color: st.color }}
              >
                {st.nombre}
              </span>
              <span className="text-[11px] text-slate-500 font-medium">
                <strong className="text-slate-800 font-bold">{st.cantidad}</strong> / {st.total}
              </span>
            </div>
          </div>

          <span
            className="text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0 ml-auto"
            style={{
              backgroundColor: `${st.color}15`,
              color: st.color,
              borderColor: `${st.color}40`,
            }}
          >
            {st.porcentaje}%
          </span>
        </div>
      ))}
      <NivelesResumenInfoButton />
    </div>
  );
});
NivelesResumenFooterBar.displayName = 'NivelesResumenFooterBar';

/**
 * Desplaza suavemente el contenedor de la tabla cuando el usuario hace hover
 * sobre una habilidad desde el gráfico SVG, sin mover el scroll de la página.
 */
export function useHoverTableAutoScroll(
  containerRef: React.RefObject<HTMLDivElement | null>,
  hoverStore?: {
    subscribe: (listener: () => void) => () => void;
    getState: () => { order: number | null; source: 'svg' | 'table' | null };
  }
) {
  useEffect(() => {
    if (!hoverStore) return;
    let lastOrder: number | null = null;
    return hoverStore.subscribe(() => {
      const state = hoverStore.getState();
      if (state.source !== 'svg' || state.order === null || state.order === lastOrder) {
        if (state.order === null) lastOrder = null;
        return;
      }
      lastOrder = state.order;
      const container = containerRef.current;
      if (!container) return;
      const row = container.querySelector<HTMLElement>(`[data-act-order="${state.order}"]`);
      if (!row) return;
      const containerRect = container.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      if (containerRect.height <= 0) return;
      const targetTop =
        container.scrollTop +
        (rowRect.top - containerRect.top) -
        container.clientHeight / 2 +
        row.clientHeight / 2;
      if (typeof container.scrollTo === 'function') {
        container.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
      } else {
        container.scrollTop = Math.max(0, targetTop);
      }
    });
  }, [containerRef, hoverStore]);
}
