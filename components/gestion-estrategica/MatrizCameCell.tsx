import React, { useCallback } from 'react';
import {
  ArbolObjetivosData,
  ArbolProblemasData,
  OBJETIVOS_TREE_SPEC,
  PROBLEMAS_TREE_SPEC,
  resolveTreeLowerSubCounts,
  resolveTreeUpperCount,
} from '@/components/gestion-estrategica/ArbolesMatriz';

export type CameAxisKey = 'corregir' | 'afrontar' | 'mantener' | 'explotar';

export interface CameAxisEntry {
  estrategias?: string;
  accion?: string;
}

export type MatrizCameData = Partial<Record<CameAxisKey, CameAxisEntry>>;

export const EMPTY_MATRIZ_CAME: MatrizCameData = {};

export interface CameFodaSummaryInput {
  fortalezas?: string;
  debilidades?: string;
  amenazas?: string;
  oportunidades?: string;
  arbolProblemas?: ArbolProblemasData;
  arbolObjetivos?: ArbolObjetivosData;
}

export interface CameAxisInsumoItem {
  label: string;
  text: string;
}

export interface CameAxisMeta {
  key: CameAxisKey;
  ejeLabel: string;
  guiaLabel: string;
  rowBgClass: string;
  badgeTextClass: string;
}

export const CAME_AXES: CameAxisMeta[] = [
  {
    key: 'corregir',
    ejeLabel: 'CORREGIR',
    guiaLabel: 'Debilidades + causas del árbol',
    rowBgClass: 'bg-emerald-50/75',
    badgeTextClass: 'text-emerald-950',
  },
  {
    key: 'afrontar',
    ejeLabel: 'AFRONTAR',
    guiaLabel: 'Amenazas + riesgos del entorno',
    rowBgClass: 'bg-amber-50/85',
    badgeTextClass: 'text-amber-950',
  },
  {
    key: 'mantener',
    ejeLabel: 'MANTENER',
    guiaLabel: 'Fortalezas institucionales',
    rowBgClass: 'bg-orange-50/80',
    badgeTextClass: 'text-orange-950',
  },
  {
    key: 'explotar',
    ejeLabel: 'EXPLOTAR',
    guiaLabel: 'Oportunidades + medios',
    rowBgClass: 'bg-sky-50/85',
    badgeTextClass: 'text-sky-950',
  },
];

function pushIfFilled(
  list: CameAxisInsumoItem[],
  label: string,
  val?: string
): void {
  const clean = typeof val === 'string' ? val.trim() : '';
  if (clean) {
    list.push({ label, text: clean });
  }
}

/**
 * Extrae los insumos parciales o completos ya llenados en FODA y Árboles
 * sin exigir que todas las secciones estén completas.
 */
export function buildCameAxisInsumos(
  axis: CameAxisKey,
  source?: CameFodaSummaryInput
): CameAxisInsumoItem[] {
  if (!source) return [];
  const items: CameAxisInsumoItem[] = [];
  const ap = source.arbolProblemas as Record<string, any> | undefined;
  const ao = source.arbolObjetivos as Record<string, any> | undefined;

  if (axis === 'corregir') {
    pushIfFilled(items, 'Debilidades (FODA)', source.debilidades);
    const subCounts = resolveTreeLowerSubCounts(ap, PROBLEMAS_TREE_SPEC);
    subCounts.forEach((_, idx) => {
      const i = idx + 1;
      pushIfFilled(items, `Causa directa ${i}`, ap?.[`causaDirecta${i}`]);
    });
    subCounts.forEach((subCount, idx) => {
      const i = idx + 1;
      for (let j = 1; j <= subCount; j++) {
        pushIfFilled(items, `Causa indirecta ${i}.${j}`, ap?.[`causaIndirecta${i}_${j}`]);
      }
    });
  } else if (axis === 'afrontar') {
    pushIfFilled(items, 'Amenazas (FODA)', source.amenazas);
    pushIfFilled(items, 'Problema central', ap?.problema);
    pushIfFilled(items, 'Efecto final', ap?.efectoFinal);
    const upperCount = resolveTreeUpperCount(ap, PROBLEMAS_TREE_SPEC.upperPrefix);
    for (let i = 1; i <= upperCount; i++) {
      pushIfFilled(items, `Efecto directo ${i}`, ap?.[`efectoDirecto${i}`]);
    }
  } else if (axis === 'mantener') {
    pushIfFilled(items, 'Fortalezas (FODA)', source.fortalezas);
    pushIfFilled(items, 'Fin último', ao?.finUltimo);
    const upperCount = resolveTreeUpperCount(ao, OBJETIVOS_TREE_SPEC.upperPrefix);
    for (let i = 1; i <= upperCount; i++) {
      pushIfFilled(items, `Fin directo ${i}`, ao?.[`finDirecto${i}`]);
    }
  } else if (axis === 'explotar') {
    pushIfFilled(items, 'Oportunidades (FODA)', source.oportunidades);
    pushIfFilled(items, 'Objetivo central', ao?.objetivoCentral);
    const subCounts = resolveTreeLowerSubCounts(ao, OBJETIVOS_TREE_SPEC);
    subCounts.forEach((_, idx) => {
      const i = idx + 1;
      pushIfFilled(items, `Estrategia/Medio ${i}`, ao?.[`medio${i}`]);
    });
    subCounts.forEach((subCount, idx) => {
      const i = idx + 1;
      for (let j = 1; j <= subCount; j++) {
        pushIfFilled(items, `Medio fundamental ${i}.${j}`, ao?.[`medioFundamental${i}_${j}`]);
      }
    });
  }

  return items;
}

export interface MatrizCameCellProps {
  value?: MatrizCameData;
  insumosSource?: CameFodaSummaryInput;
  rowKey: string;
  onChangeByRow: (
    rowKey: string,
    axis: CameAxisKey,
    field: keyof CameAxisEntry,
    val: string
  ) => void;
  idPrefix: string;
  focusRingClass?: string;
  inspectedCell?: { cellKey: string; afterText: string } | null;
}

export const MatrizCameCell: React.FC<MatrizCameCellProps> = React.memo(
  ({
    value,
    insumosSource,
    rowKey,
    onChangeByRow,
    idPrefix,
    focusRingClass = 'focus:ring-amber-500',
    inspectedCell,
  }) => {
    const handleFieldChange = useCallback(
      (axis: CameAxisKey, field: keyof CameAxisEntry, val: string) => {
        onChangeByRow(rowKey, axis, field, val);
      },
      [onChangeByRow, rowKey]
    );

    return (
      <div className="min-w-[680px] w-full flex-1 h-full flex flex-col bg-white text-xs divide-y divide-slate-200">
        {CAME_AXES.map((axis) => {
          const entry = value?.[axis.key] || {};
          const insumos = buildCameAxisInsumos(axis.key, insumosSource);
          return (
            <div
              key={axis.key}
              className="flex-1 min-h-[88px] grid grid-cols-[6.5rem_14.5rem_1fr_1fr] divide-x divide-slate-200"
            >
              <div
                className={`${axis.rowBgClass} ${axis.badgeTextClass} p-2.5 font-extrabold text-[11px] tracking-wide flex items-start`}
              >
                {axis.ejeLabel}
              </div>

              <div className={`${axis.rowBgClass} p-2.5 space-y-1.5 text-slate-800`}>
                <div className="font-semibold text-[11px] leading-snug">
                  {axis.guiaLabel}
                </div>
                {insumos.length > 0 ? (
                  <ul className="space-y-1 pt-1 border-t border-slate-300/60">
                    {insumos.map((item, idx) => (
                      <li
                        key={`${axis.key}-insumo-${idx}`}
                        className="text-[10px] leading-snug text-slate-700 bg-white/80 rounded px-1.5 py-1 border border-slate-200/80"
                      >
                        <span className="font-bold text-slate-900">
                          {item.label}:{' '}
                        </span>
                        <span className="whitespace-pre-line">{item.text}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-[10px] italic text-slate-500 pt-0.5">
                    Los textos que agregues en FODA y Árboles aparecerán aquí.
                  </p>
                )}
              </div>

              <div className="relative flex">
                <textarea
                  rows={3}
                  data-foda-cell={`${rowKey}::matrizCame.${axis.key}.estrategias`}
                  value={entry.estrategias ?? ''}
                  onChange={(e) =>
                    handleFieldChange(axis.key, 'estrategias', e.target.value)
                  }
                  placeholder={`Estrategias institucionales (${axis.ejeLabel})...`}
                  aria-label={`${idPrefix} CAME ${axis.ejeLabel} Estrategias institucionales`}
                  className={`w-full h-full min-h-[88px] block p-2 border-0 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset ${focusRingClass} resize-y ${
                    inspectedCell?.cellKey === `${rowKey}::matrizCame.${axis.key}.estrategias`
                      ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                      : 'bg-white'
                  }`}
                />
                {inspectedCell?.cellKey === `${rowKey}::matrizCame.${axis.key}.estrategias` &&
                  !(entry.estrategias ?? '').trim() && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 p-2 bg-emerald-50/90 border-2 border-dashed border-emerald-500 text-xs text-emerald-950 overflow-y-auto"
                    >
                      <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold uppercase mr-1.5">
                        Propuesto
                      </span>
                      <span className="whitespace-pre-wrap">{inspectedCell.afterText || '(Vacío)'}</span>
                    </div>
                  )}
              </div>

              <div className="relative flex">
                <textarea
                  rows={3}
                  data-foda-cell={`${rowKey}::matrizCame.${axis.key}.accion`}
                  value={entry.accion ?? ''}
                  onChange={(e) =>
                    handleFieldChange(axis.key, 'accion', e.target.value)
                  }
                  placeholder={`Acción estratégica (${axis.ejeLabel})...`}
                  aria-label={`${idPrefix} CAME ${axis.ejeLabel} Acción estratégica`}
                  className={`w-full h-full min-h-[88px] block p-2 border-0 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset ${focusRingClass} resize-y ${
                    inspectedCell?.cellKey === `${rowKey}::matrizCame.${axis.key}.accion`
                      ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                      : 'bg-white'
                  }`}
                />
                {inspectedCell?.cellKey === `${rowKey}::matrizCame.${axis.key}.accion` &&
                  !(entry.accion ?? '').trim() && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 p-2 bg-emerald-50/90 border-2 border-dashed border-emerald-500 text-xs text-emerald-950 overflow-y-auto"
                    >
                      <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold uppercase mr-1.5">
                        Propuesto
                      </span>
                      <span className="whitespace-pre-wrap">{inspectedCell.afterText || '(Vacío)'}</span>
                    </div>
                  )}
              </div>
            </div>
          );
        })}
      </div>
    );
  }
);

MatrizCameCell.displayName = 'MatrizCameCell';
