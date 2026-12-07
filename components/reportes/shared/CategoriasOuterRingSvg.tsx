import React, { useState, useMemo, useRef, useCallback, useEffect, useSyncExternalStore } from 'react';
import { MdClose, MdDragIndicator, MdInfoOutline } from 'react-icons/md';
import {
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

export interface OuterCategoriaAutonomiaStats {
  totalPreguntas: number;
  enAutonomia: number;
  porcentajeAutonomia: number;
  porcentajeRestante: number;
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
    };
  }

  let enAutonomia = 0;
  for (const { act } of matching) {
    const superadas = etapasEvaluadas.filter(
      (et) => student.etapas[et.key]?.actuacionesResultados?.[act.order] === 2
    ).length;
    const nivel = determinarNivelActuacion(
      superadas,
      Math.max(1, totalEtapasConfiguradas),
      nivelesActuacionGlobal
    );
    if (
      nivel?.key === 'autonomia' ||
      nivel?.nombre?.toLowerCase().includes('autonom')
    ) {
      enAutonomia++;
    }
  }

  const porcentajeAutonomia = Math.round((enAutonomia / totalPreguntas) * 100);
  const porcentajeRestante = 100 - porcentajeAutonomia;

  return {
    totalPreguntas,
    enAutonomia,
    porcentajeAutonomia,
    porcentajeRestante,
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
          .map(([id, s]) => `${id}:${s.enAutonomia}/${s.totalPreguntas}`)
          .join('|')
      : '';

    const preparedSectores = useMemo(() => {
      if (!categoriasHabilidades || categoriasHabilidades.length === 0) return [];
      const sectores = computeOuterCategoriaSectors(categoriasHabilidades, actsGeometry);
      if (sectores.length === 0) return [];

      const ringThick = rCatOuter - rCatInner;
      const rText = rCatInner + ringThick * 0.5;
      const autonomiaNivel = nivelesActuacionGlobal.find(
        (n) => n.key === 'autonomia' || n.nombre?.toLowerCase().includes('autonom')
      );
      const autonomiaRingColor = autonomiaNivel?.color || CATEGORIA_AUTONOMIA_COLOR;

      return sectores.map((sec) => {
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
        const totalSpan = sec.endDeg - sec.startDeg;
        const splitDeg = sec.startDeg + totalSpan * ratio;

        const fullArcPath = describeAnnularSector(
          0,
          0,
          rCatInner,
          rCatOuter,
          sec.startDeg,
          sec.endDeg
        );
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
            ? describeAnnularSector(0, 0, rCatInner, rCatOuter, sec.startDeg, splitDeg)
            : null;
        const faltanteArcPath =
          ratio > 0 && ratio < 1
            ? describeAnnularSector(0, 0, rCatInner, rCatOuter, splitDeg, sec.endDeg)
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
        const titleOnAutonomia = ratio >= 1 || (isSplit && ratio >= 0.5);
        const titleStartDeg =
          !isSplit ? sec.startDeg : titleOnAutonomia ? sec.startDeg : splitDeg;
        const titleEndDeg =
          !isSplit ? sec.endDeg : titleOnAutonomia ? splitDeg : sec.endDeg;
        const titleSpanDeg = Math.max(1, titleEndDeg - titleStartDeg);
        const titleMidDeg = (titleStartDeg + titleEndDeg) / 2;
        const normTitleMid = ((((titleMidDeg + 180) % 360) + 360) % 360) - 180;
        const reverseTitleForBottom = normTitleMid > 10 && normTitleMid < 170;

        const rTitle = reverseTitleForBottom
          ? rCatInner + ringThick * 0.36
          : rCatInner + ringThick * 0.64;
        const rPctInTitleArc = reverseTitleForBottom
          ? rCatInner + ringThick * 0.72
          : rCatInner + ringThick * 0.28;

        const titleFontSize =
          titleSpanDeg < 24 ? 8.5 : titleSpanDeg < 45 ? 10 : titleSpanDeg < 75 ? 11.5 : 12.5;
        const usableTitleSpan = Math.max(4, titleSpanDeg - 6);
        const titleArcLength = rTitle * ((usableTitleSpan * Math.PI) / 180);
        const maxTitleChars = Math.max(
          6,
          Math.floor((titleArcLength * 0.88) / (titleFontSize * 0.55))
        );
        const rawNombre = (sec.cat.nombre || '').trim();
        const displayTitle =
          rawNombre.length > maxTitleChars
            ? `${rawNombre.slice(0, Math.max(4, maxTitleChars - 1)).trimEnd()}…`
            : rawNombre;

        const titleTextPathId = `diana-cat-title-path-${subKey}-${sec.cat.id}`.replace(
          /[^a-zA-Z0-9_-]/g,
          '_'
        );
        const titleArcPath = describeArcLine(
          0,
          0,
          rTitle,
          titleStartDeg + Math.min(3, usableTitleSpan * 0.1),
          titleEndDeg - Math.min(3, usableTitleSpan * 0.1),
          reverseTitleForBottom
        );

        const isWaitingStages = etapasEvaluadas.length === 0 && !statsByCategoryId;
        const autoTextColor = getContrastTextColor(autonomiaRingColor);
        const faltanteTextColor = '#ffffff';
        const titleFill = isWaitingStages
          ? '#475569'
          : ratio <= 0
          ? faltanteTextColor
          : titleOnAutonomia
          ? autoTextColor
          : faltanteTextColor;

        const autoMidDeg = isSplit ? (sec.startDeg + splitDeg) / 2 : sec.midDeg;
        const autoSpanDeg = isSplit ? Math.max(1, splitDeg - sec.startDeg) : spanDeg;
        const rAutoPct = !isSplit || titleOnAutonomia ? rPctInTitleArc : rText;
        const autoPctX = rAutoPct * Math.cos((autoMidDeg * Math.PI) / 180);
        const autoPctY = rAutoPct * Math.sin((autoMidDeg * Math.PI) / 180);
        const autoPctFontSize = Math.max(8.5, Math.min(13, autoSpanDeg * 0.55));

        const faltanteMidDeg = isSplit ? (splitDeg + sec.endDeg) / 2 : sec.midDeg;
        const faltanteSpanDeg = isSplit ? Math.max(1, sec.endDeg - splitDeg) : spanDeg;
        const rFaltantePct = !isSplit || !titleOnAutonomia ? rPctInTitleArc : rText;
        const faltantePctX = rFaltantePct * Math.cos((faltanteMidDeg * Math.PI) / 180);
        const faltantePctY = rFaltantePct * Math.sin((faltanteMidDeg * Math.PI) / 180);
        const faltantePctFontSize = Math.max(8.5, Math.min(13, faltanteSpanDeg * 0.55));

        const attrSummary =
          Array.isArray(sec.cat.atributos) && sec.cat.atributos.length > 0
            ? ` — ${sec.cat.atributos
                .filter((a) => a.valor?.trim())
                .map((a) => (a.clave?.trim() ? `${a.clave}: ${a.valor}` : a.valor))
                .join(' | ')}`
            : '';

        return {
          sec,
          stats,
          ratio,
          isWaitingStages,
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
                    <stop offset="100%" stopColor={CATEGORIA_NO_AUTONOMIA_COLOR} />
                  </linearGradient>
                )}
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
                      fill={CATEGORIA_NO_AUTONOMIA_COLOR}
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
                          fill={CATEGORIA_NO_AUTONOMIA_COLOR}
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
                      fill={item.titleFill}
                      fontSize={item.titleFontSize}
                      fontWeight="700"
                    >
                      <textPath
                        href={`#${item.titleTextPathId}`}
                        startOffset="50%"
                        textAnchor="middle"
                      >
                        {item.displayTitle}
                      </textPath>
                    </text>
                  )}

                  {!item.isWaitingStages && ratio > 0 && (
                    <text
                      data-testid={`diana-categoria-pct-${sec.cat.id}`}
                      x={item.autoPctX}
                      y={item.autoPctY}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={item.autoTextColor}
                      fontSize={item.autoPctFontSize}
                      fontWeight="800"
                    >
                      {stats.porcentajeAutonomia}%
                    </text>
                  )}

                  {!item.isWaitingStages && ratio < 1 && (
                    <text
                      data-testid={`diana-categoria-faltante-pct-${sec.cat.id}`}
                      x={item.faltantePctX}
                      y={item.faltantePctY}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fill={item.faltanteTextColor}
                      fontSize={item.faltantePctFontSize}
                      fontWeight="800"
                    >
                      {ratio <= 0
                        ? `0% (${stats.porcentajeRestante}%)`
                        : `${stats.porcentajeRestante}%`}
                    </text>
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

export interface CategoriaPopupOverlayProps {
  targetSubKey: string;
  vbMinX: number;
  vbWidth: number;
  vbMinY?: number;
  vbHeight?: number;
  store: CategoriaInteractionStore;
  scopeMode?: 'estudiante' | 'aula';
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
