import React from 'react';
import { GestionEstrategicaTreeColors } from '@/components/gestion-estrategica/gestionEstrategicaPalettes';

const DEFAULT_TREE_COLORS: GestionEstrategicaTreeColors = {
  topBar: 'bg-amber-300/90 text-slate-900',
  upperBar: 'bg-amber-50 text-slate-900',
  centerBar: 'bg-red-600 text-white',
  centerBody: 'bg-orange-50/70',
  lowerUpperBar: 'bg-blue-950 text-white',
  lowerBottomBar: 'bg-blue-700 text-white',
  focusRing: 'focus:ring-amber-400',
};

export interface ArbolProblemasData {
  efectoFinal: string;
  efectoDirecto1: string;
  efectoDirecto2: string;
  efectoDirecto3: string;
  problema: string;
  causaDirecta1: string;
  causaDirecta2: string;
  causaDirecta3: string;
  causaIndirecta1_1: string;
  causaIndirecta2_1: string;
  causaIndirecta3_1: string;
  _upperCount?: number;
  _lowerSubCounts?: number[];
  [key: string]: any;
}

export interface ArbolObjetivosData {
  finUltimo: string;
  finDirecto1: string;
  finDirecto2: string;
  finDirecto3: string;
  objetivoCentral: string;
  medio1: string;
  medio2: string;
  medio3: string;
  medioFundamental1_1: string;
  medioFundamental2_1: string;
  medioFundamental3_1: string;
  _upperCount?: number;
  _lowerSubCounts?: number[];
  [key: string]: any;
}

export const EMPTY_ARBOL_PROBLEMAS: ArbolProblemasData = {
  efectoFinal: '',
  efectoDirecto1: '',
  efectoDirecto2: '',
  efectoDirecto3: '',
  problema: '',
  causaDirecta1: '',
  causaDirecta2: '',
  causaDirecta3: '',
  causaIndirecta1_1: '',
  causaIndirecta2_1: '',
  causaIndirecta3_1: '',
};

export const EMPTY_ARBOL_OBJETIVOS: ArbolObjetivosData = {
  finUltimo: '',
  finDirecto1: '',
  finDirecto2: '',
  finDirecto3: '',
  objetivoCentral: '',
  medio1: '',
  medio2: '',
  medio3: '',
  medioFundamental1_1: '',
  medioFundamental2_1: '',
  medioFundamental3_1: '',
};

export interface TreeSchemaSpec {
  upperPrefix: string;
  parentPrefix: string;
  childPrefix: string;
}

export const PROBLEMAS_TREE_SPEC: TreeSchemaSpec = {
  upperPrefix: 'efectoDirecto',
  parentPrefix: 'causaDirecta',
  childPrefix: 'causaIndirecta',
};

export const OBJETIVOS_TREE_SPEC: TreeSchemaSpec = {
  upperPrefix: 'finDirecto',
  parentPrefix: 'medio',
  childPrefix: 'medioFundamental',
};

export function resolveTreeUpperCount(
  data: Record<string, any> | undefined,
  upperPrefix: string
): number {
  const explicit =
    typeof data?._upperCount === 'number' && Number.isFinite(data._upperCount)
      ? Math.max(1, Math.floor(data._upperCount))
      : undefined;

  const pattern = new RegExp(`^${upperPrefix}(\\d+)$`);
  let maxFilled = 0;
  Object.entries(data || {}).forEach(([k, v]) => {
    if (typeof v !== 'string' || v.trim() === '') return;
    const match = k.match(pattern);
    if (match) {
      const idx = Number(match[1]);
      if (Number.isInteger(idx) && idx > maxFilled) {
        maxFilled = idx;
      }
    }
  });

  const base = explicit !== undefined ? explicit : 3;
  return Math.max(1, base, maxFilled);
}

export function resolveTreeLowerSubCounts(
  data: Record<string, any> | undefined,
  spec: TreeSchemaSpec
): number[] {
  const baseCounts: number[] =
    Array.isArray(data?._lowerSubCounts) && data._lowerSubCounts.length > 0
      ? data._lowerSubCounts.map((c: any) => Math.max(1, Math.floor(Number(c) || 1)))
      : [1, 1, 1];

  const parentPattern = new RegExp(`^${spec.parentPrefix}(\\d+)$`);
  const childPattern = new RegExp(`^${spec.childPrefix}(\\d+)_(\\d+)$`);
  const counts = [...baseCounts];

  const ensureParent = (pIdx: number) => {
    while (counts.length < pIdx) {
      counts.push(1);
    }
  };

  Object.entries(data || {}).forEach(([k, v]) => {
    if (typeof v !== 'string' || v.trim() === '') return;
    const pMatch = k.match(parentPattern);
    if (pMatch) {
      const pIdx = Number(pMatch[1]);
      if (Number.isInteger(pIdx) && pIdx >= 1) {
        ensureParent(pIdx);
      }
      return;
    }
    const cMatch = k.match(childPattern);
    if (cMatch) {
      const pIdx = Number(cMatch[1]);
      const cIdx = Number(cMatch[2]);
      if (Number.isInteger(pIdx) && pIdx >= 1 && Number.isInteger(cIdx) && cIdx >= 1) {
        ensureParent(pIdx);
        if (cIdx > counts[pIdx - 1]) {
          counts[pIdx - 1] = cIdx;
        }
      }
    }
  });

  return counts.length > 0 ? counts : [1];
}

function isDefaultLowerSubCounts(counts: number[]): boolean {
  return counts.length === 3 && counts.every((c) => c === 1);
}

export function addTreeUpperItem<T extends Record<string, any>>(
  data: T,
  spec: TreeSchemaSpec
): T {
  const currCount = resolveTreeUpperCount(data, spec.upperPrefix);
  const nextCount = currCount + 1;
  const next: Record<string, any> = {
    ...data,
    [`${spec.upperPrefix}${nextCount}`]: data[`${spec.upperPrefix}${nextCount}`] || '',
  };
  if (nextCount === 3) {
    delete next._upperCount;
  } else {
    next._upperCount = nextCount;
  }
  return next as T;
}

export function removeTreeUpperItem<T extends Record<string, any>>(
  data: T,
  spec: TreeSchemaSpec,
  indexToRemove: number
): T {
  const currCount = resolveTreeUpperCount(data, spec.upperPrefix);
  if (currCount <= 1 || indexToRemove < 1 || indexToRemove > currCount) {
    return data;
  }
  const next: Record<string, any> = { ...data };
  for (let i = indexToRemove; i < currCount; i++) {
    next[`${spec.upperPrefix}${i}`] = next[`${spec.upperPrefix}${i + 1}`] || '';
  }
  delete next[`${spec.upperPrefix}${currCount}`];
  const nextCount = currCount - 1;
  if (nextCount === 3) {
    delete next._upperCount;
  } else {
    next._upperCount = nextCount;
  }
  return next as T;
}

export function addTreeLowerParentItem<T extends Record<string, any>>(
  data: T,
  spec: TreeSchemaSpec
): T {
  const counts = resolveTreeLowerSubCounts(data, spec);
  const nextIdx = counts.length + 1;
  const nextCounts = [...counts, 1];
  const next: Record<string, any> = {
    ...data,
    [`${spec.parentPrefix}${nextIdx}`]: data[`${spec.parentPrefix}${nextIdx}`] || '',
    [`${spec.childPrefix}${nextIdx}_1`]: data[`${spec.childPrefix}${nextIdx}_1`] || '',
  };
  if (isDefaultLowerSubCounts(nextCounts)) {
    delete next._lowerSubCounts;
  } else {
    next._lowerSubCounts = nextCounts;
  }
  return next as T;
}

export function removeTreeLowerParentItem<T extends Record<string, any>>(
  data: T,
  spec: TreeSchemaSpec,
  parentIdxToRemove: number
): T {
  const counts = resolveTreeLowerSubCounts(data, spec);
  if (counts.length <= 1 || parentIdxToRemove < 1 || parentIdxToRemove > counts.length) {
    return data;
  }

  const next: Record<string, any> = {};
  const parentPattern = new RegExp(`^${spec.parentPrefix}\\d+$`);
  const childPattern = new RegExp(`^${spec.childPrefix}\\d+_\\d+$`);

  Object.entries(data || {}).forEach(([k, v]) => {
    if (!parentPattern.test(k) && !childPattern.test(k)) {
      next[k] = v;
    }
  });

  const nextCounts: number[] = [];
  let newParentIdx = 1;
  for (let oldParentIdx = 1; oldParentIdx <= counts.length; oldParentIdx++) {
    if (oldParentIdx === parentIdxToRemove) continue;
    const subCount = counts[oldParentIdx - 1];
    nextCounts.push(subCount);
    const parentVal = data[`${spec.parentPrefix}${oldParentIdx}`];
    if (typeof parentVal === 'string' && parentVal !== '') {
      next[`${spec.parentPrefix}${newParentIdx}`] = parentVal;
    } else if (newParentIdx <= 3) {
      next[`${spec.parentPrefix}${newParentIdx}`] = '';
    }
    for (let subIdx = 1; subIdx <= subCount; subIdx++) {
      const childVal = data[`${spec.childPrefix}${oldParentIdx}_${subIdx}`];
      if (typeof childVal === 'string' && childVal !== '') {
        next[`${spec.childPrefix}${newParentIdx}_${subIdx}`] = childVal;
      } else if (newParentIdx <= 3 && subIdx === 1) {
        next[`${spec.childPrefix}${newParentIdx}_${subIdx}`] = '';
      }
    }
    newParentIdx++;
  }

  if (isDefaultLowerSubCounts(nextCounts)) {
    delete next._lowerSubCounts;
  } else {
    next._lowerSubCounts = nextCounts;
  }
  return next as T;
}

export function addTreeLowerChildItem<T extends Record<string, any>>(
  data: T,
  spec: TreeSchemaSpec,
  parentIdx: number
): T {
  const counts = resolveTreeLowerSubCounts(data, spec);
  if (parentIdx < 1 || parentIdx > counts.length) return data;
  const nextSubCount = counts[parentIdx - 1] + 1;
  const nextCounts = counts.map((c, idx) => (idx === parentIdx - 1 ? nextSubCount : c));
  const next: Record<string, any> = {
    ...data,
    [`${spec.childPrefix}${parentIdx}_${nextSubCount}`]:
      data[`${spec.childPrefix}${parentIdx}_${nextSubCount}`] || '',
  };
  if (isDefaultLowerSubCounts(nextCounts)) {
    delete next._lowerSubCounts;
  } else {
    next._lowerSubCounts = nextCounts;
  }
  return next as T;
}

export function removeTreeLowerChildItem<T extends Record<string, any>>(
  data: T,
  spec: TreeSchemaSpec,
  parentIdx: number,
  childIdxToRemove: number
): T {
  const counts = resolveTreeLowerSubCounts(data, spec);
  if (parentIdx < 1 || parentIdx > counts.length) return data;
  const currSubCount = counts[parentIdx - 1];
  if (currSubCount <= 1 || childIdxToRemove < 1 || childIdxToRemove > currSubCount) {
    return data;
  }

  const next: Record<string, any> = { ...data };
  for (let j = childIdxToRemove; j < currSubCount; j++) {
    next[`${spec.childPrefix}${parentIdx}_${j}`] =
      next[`${spec.childPrefix}${parentIdx}_${j + 1}`] || '';
  }
  delete next[`${spec.childPrefix}${parentIdx}_${currSubCount}`];

  const nextCounts = counts.map((c, idx) => (idx === parentIdx - 1 ? currSubCount - 1 : c));
  if (isDefaultLowerSubCounts(nextCounts)) {
    delete next._lowerSubCounts;
  } else {
    next._lowerSubCounts = nextCounts;
  }
  return next as T;
}

interface TreeTierDisplayConfig {
  spec: TreeSchemaSpec;
  topLabel: string;
  topKey: string;
  topPlaceholder: string;
  upperPluralLabel: string;
  upperAddLabel: string;
  formatUpperLabel: (idx: number) => string;
  centerLabel: string;
  centerKey: string;
  centerPlaceholder: string;
  lowerPluralLabel: string;
  lowerAddParentLabel: string;
  formatParentLabel: (idx: number) => string;
  lowerAddChildLabel: string;
  formatChildLabel: (parentIdx: number, childIdx: number) => string;
}

const ARBOL_PROBLEMAS_CONFIG: TreeTierDisplayConfig = {
  spec: PROBLEMAS_TREE_SPEC,
  topLabel: 'EFECTO FINAL (CONSECUENCIAS EN LA TRAYECTORIA EDUCATIVA)',
  topKey: 'efectoFinal',
  topPlaceholder: 'Describe el efecto final...',
  upperPluralLabel: 'Efectos directos',
  upperAddLabel: '+ Agregar efecto',
  formatUpperLabel: (idx) => `Efecto directo ${idx}:`,
  centerLabel: 'PROBLEMA',
  centerKey: 'problema',
  centerPlaceholder: 'Describe el problema central...',
  lowerPluralLabel: 'Causas directas e indirectas',
  lowerAddParentLabel: '+ Agregar causa',
  formatParentLabel: (idx) => `Causa directa ${idx}:`,
  lowerAddChildLabel: '+ Subcausa',
  formatChildLabel: (pIdx, cIdx) => `Causa indirecta ${pIdx}.${cIdx}.`,
};

const ARBOL_OBJETIVOS_CONFIG: TreeTierDisplayConfig = {
  spec: OBJETIVOS_TREE_SPEC,
  topLabel: 'FIN ÚLTIMO',
  topKey: 'finUltimo',
  topPlaceholder: 'Describe el fin último...',
  upperPluralLabel: 'Fines directos',
  upperAddLabel: '+ Agregar fin',
  formatUpperLabel: (idx) => `Fin directo ${idx}:`,
  centerLabel: 'OBJETIVO CENTRAL',
  centerKey: 'objetivoCentral',
  centerPlaceholder: 'Describe el objetivo central...',
  lowerPluralLabel: 'Medios y estrategias de solución',
  lowerAddParentLabel: '+ Agregar medio',
  formatParentLabel: (idx) =>
    idx === 1 ? 'Medio (Estrategia de solución) 1:' : `Estrategia de solución ${idx}:`,
  lowerAddChildLabel: '+ Medio fund.',
  formatChildLabel: (pIdx, cIdx) => `Medio fundamental ${pIdx}.${cIdx}.`,
};

function TreeGrid<T extends Record<string, any>>({
  config,
  value,
  onChange,
  onReplace,
  idPrefix,
  rowKey,
  treeFieldPrefix,
  inspectedCell,
  colors = DEFAULT_TREE_COLORS,
}: {
  config: TreeTierDisplayConfig;
  value: T;
  onChange: (field: keyof T, val: string) => void;
  onReplace?: (nextVal: T) => void;
  idPrefix: string;
  rowKey?: string;
  treeFieldPrefix?: string;
  inspectedCell?: { cellKey: string; afterText: string } | null;
  colors?: GestionEstrategicaTreeColors;
}) {
  const { spec } = config;
  const upperCount = resolveTreeUpperCount(value, spec.upperPrefix);
  const lowerSubCounts = resolveTreeLowerSubCounts(value, spec);
  const upperIndices = Array.from({ length: upperCount }, (_, i) => i + 1);

  const cellAttr = (key: string) =>
    rowKey && treeFieldPrefix ? `${rowKey}::${treeFieldPrefix}.${key}` : undefined;

  const isCellInspected = (key: string) => {
    const attr = cellAttr(key);
    return Boolean(attr && inspectedCell?.cellKey === attr);
  };

  const renderPreviewOverlay = (key: string) => {
    if (!isCellInspected(key)) return null;
    const currentText = String(value[key] || '');
    if (currentText.trim() !== '') return null;
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 p-2 bg-emerald-50/90 border-2 border-dashed border-emerald-500 text-xs text-emerald-950 overflow-y-auto"
      >
        <span className="inline-block px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[10px] font-bold uppercase mr-1.5">
          Propuesto
        </span>
        <span className="whitespace-pre-wrap">{inspectedCell?.afterText || '(Vacío)'}</span>
      </div>
    );
  };

  return (
    <div className="min-w-[660px] w-full bg-white text-xs">
      {/* Nivel 1: Efecto Final / Fin Último */}
      <div className={`${colors.topBar} font-extrabold text-center py-1.5 px-2 border-b border-slate-200 text-[11px] tracking-wide`}>
        {config.topLabel}
      </div>
      <div className="relative border-b border-slate-200">
        <textarea
          rows={2}
          aria-label={`${idPrefix} ${config.topLabel}`}
          data-foda-cell={cellAttr(config.topKey)}
          value={value[config.topKey] || ''}
          onChange={(e) => onChange(config.topKey as keyof T, e.target.value)}
          placeholder={config.topPlaceholder}
          className={`w-full block p-2 border-0 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset ${colors.focusRing} resize-y ${
            isCellInspected(config.topKey) ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40' : 'bg-white'
          }`}
        />
        {renderPreviewOverlay(config.topKey)}
      </div>

      {/* Nivel 2: Efectos Directos / Fines Directos (dinámico, mínimo 1) */}
      <div className="flex items-center justify-between px-2.5 py-1 bg-slate-50 border-b border-slate-200 text-[11px]">
        <span className="font-bold text-slate-600">
          {config.upperPluralLabel} ({upperCount})
        </span>
        {onReplace && (
          <button
            type="button"
            onClick={() => onReplace(addTreeUpperItem(value, spec))}
            aria-label={`${idPrefix} ${config.upperAddLabel}`}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {config.upperAddLabel}
          </button>
        )}
      </div>
      <div className="overflow-x-auto border-b border-slate-200">
        <div
          className="grid divide-x divide-slate-200"
          style={{
            gridTemplateColumns: `repeat(${upperCount}, minmax(${upperCount > 3 ? '200px' : '0px'}, 1fr))`,
          }}
        >
          {upperIndices.map((idx) => {
            const key = `${spec.upperPrefix}${idx}`;
            const label = config.formatUpperLabel(idx);
            const canRemove = Boolean(onReplace) && upperCount > 1;
            return (
              <div key={key} className="flex flex-col">
                <div
                  className={`${colors.upperBar} font-bold py-1 px-2 border-b border-slate-200 text-[11px] flex items-center justify-between gap-1`}
                >
                  <span className="truncate">{label}</span>
                  {canRemove && (
                    <button
                      type="button"
                      onClick={() => onReplace?.(removeTreeUpperItem(value, spec, idx))}
                      aria-label={`Eliminar ${label.replace(/:$/, '')}`}
                      title={`Eliminar ${label.replace(/:$/, '')}`}
                      className="w-4 h-4 rounded hover:bg-black/10 inline-flex items-center justify-center text-xs leading-none shrink-0 cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </div>
                <div className="relative flex-1 flex">
                  <textarea
                    rows={2}
                    aria-label={`${idPrefix} ${label}`}
                    data-foda-cell={cellAttr(key)}
                    value={value[key] || ''}
                    onChange={(e) => onChange(key as keyof T, e.target.value)}
                    className={`w-full flex-1 block p-2 border-0 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-inset ${colors.focusRing} resize-y ${
                      isCellInspected(key) ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40' : 'bg-white'
                    }`}
                  />
                  {renderPreviewOverlay(key)}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Nivel 3: Problema / Objetivo Central */}
      <div className={`${colors.centerBar} font-extrabold text-center py-1.5 px-2 border-b border-slate-200 text-[11px] tracking-wide`}>
        {config.centerLabel}
      </div>
      <div className={`relative ${colors.centerBody} border-b border-slate-200`}>
        <textarea
          rows={2}
          aria-label={`${idPrefix} ${config.centerLabel}`}
          data-foda-cell={cellAttr(config.centerKey)}
          value={value[config.centerKey] || ''}
          onChange={(e) => onChange(config.centerKey as keyof T, e.target.value)}
          placeholder={config.centerPlaceholder}
          className={`w-full block p-2 border-0 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset ${colors.focusRing} focus:bg-white resize-y ${
            isCellInspected(config.centerKey) ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/60' : 'bg-transparent'
          }`}
        />
        {renderPreviewOverlay(config.centerKey)}
      </div>

      {/* Nivel 4 y 5: Causas Directas/Indirectas o Medios/Medios Fundamentales (independientes, mínimo 1 por nivel) */}
      <div className="flex items-center justify-between px-2.5 py-1 bg-slate-50 border-b border-slate-200 text-[11px]">
        <span className="font-bold text-slate-600">
          {config.lowerPluralLabel} ({lowerSubCounts.length})
        </span>
        {onReplace && (
          <button
            type="button"
            onClick={() => onReplace(addTreeLowerParentItem(value, spec))}
            aria-label={`${idPrefix} ${config.lowerAddParentLabel}`}
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-slate-300 text-[11px] font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            {config.lowerAddParentLabel}
          </button>
        )}
      </div>
      <div className="overflow-x-auto">
        <div
          className="grid divide-x divide-slate-200"
          style={{
            gridTemplateColumns: `repeat(${lowerSubCounts.length}, minmax(${lowerSubCounts.length > 3 ? '210px' : '0px'}, 1fr))`,
          }}
        >
          {lowerSubCounts.map((subCount, pArrIdx) => {
            const parentIdx = pArrIdx + 1;
            const parentKey = `${spec.parentPrefix}${parentIdx}`;
            const parentLabel = config.formatParentLabel(parentIdx);
            const canRemoveParent = Boolean(onReplace) && lowerSubCounts.length > 1;
            const childIndices = Array.from({ length: subCount }, (_, j) => j + 1);

            return (
              <div key={parentKey} className="flex flex-col">
                {/* Causa Directa / Medio */}
                <div
                  className={`${colors.lowerUpperBar} font-bold py-1 px-2 border-b border-slate-200 text-[11px] flex items-center justify-between gap-1`}
                >
                  <span className="truncate">{parentLabel}</span>
                  {canRemoveParent && (
                    <button
                      type="button"
                      onClick={() =>
                        onReplace?.(removeTreeLowerParentItem(value, spec, parentIdx))
                      }
                      aria-label={`Eliminar ${parentLabel.replace(/:$/, '')}`}
                      title={`Eliminar ${parentLabel.replace(/:$/, '')}`}
                      className="w-4 h-4 rounded hover:bg-white/20 inline-flex items-center justify-center text-xs leading-none shrink-0 cursor-pointer"
                    >
                      ×
                    </button>
                  )}
                </div>
                <div className="relative border-b border-slate-200 flex">
                  <textarea
                    rows={2}
                    aria-label={`${idPrefix} ${parentLabel}`}
                    data-foda-cell={cellAttr(parentKey)}
                    value={value[parentKey] || ''}
                    onChange={(e) => onChange(parentKey as keyof T, e.target.value)}
                    className={`w-full flex-1 block p-2 border-0 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-inset ${colors.focusRing} resize-y ${
                      isCellInspected(parentKey)
                        ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                        : 'bg-white'
                    }`}
                  />
                  {renderPreviewOverlay(parentKey)}
                </div>

                {/* Causas Indirectas / Medios Fundamentales bajo este padre (mínimo 1) */}
                <div className="flex-1 flex flex-col divide-y divide-slate-200">
                  {childIndices.map((childIdx) => {
                    const childKey = `${spec.childPrefix}${parentIdx}_${childIdx}`;
                    const childLabel = config.formatChildLabel(parentIdx, childIdx);
                    const canRemoveChild = Boolean(onReplace) && subCount > 1;
                    return (
                      <div key={childKey} className="flex-1 flex flex-col">
                        <div
                          className={`${colors.lowerBottomBar} font-bold py-1 px-2 border-b border-slate-200 text-[11px] flex items-center justify-between gap-1`}
                        >
                          <span className="truncate">{childLabel}</span>
                          {canRemoveChild && (
                            <button
                              type="button"
                              onClick={() =>
                                onReplace?.(
                                  removeTreeLowerChildItem(value, spec, parentIdx, childIdx)
                                )
                              }
                              aria-label={`Eliminar ${childLabel.replace(/\.$/, '')}`}
                              title={`Eliminar ${childLabel.replace(/\.$/, '')}`}
                              className="w-4 h-4 rounded hover:bg-white/20 inline-flex items-center justify-center text-xs leading-none shrink-0 cursor-pointer"
                            >
                              ×
                            </button>
                          )}
                        </div>
                        <div className="relative flex-1 flex">
                          <textarea
                            rows={2}
                            aria-label={`${idPrefix} ${childLabel}`}
                            data-foda-cell={cellAttr(childKey)}
                            value={value[childKey] || ''}
                            onChange={(e) => onChange(childKey as keyof T, e.target.value)}
                            className={`w-full flex-1 block p-2 border-0 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-inset ${colors.focusRing} resize-y ${
                              isCellInspected(childKey)
                                ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40'
                                : 'bg-white'
                            }`}
                          />
                          {renderPreviewOverlay(childKey)}
                        </div>
                      </div>
                    );
                  })}
                  {onReplace && (
                    <div className="px-2 py-1 bg-slate-50/80 border-t border-slate-200 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          onReplace(addTreeLowerChildItem(value, spec, parentIdx))
                        }
                        aria-label={`${idPrefix} ${config.lowerAddChildLabel} ${parentIdx}`}
                        className="inline-flex items-center px-2 py-0.5 rounded bg-white border border-slate-300 text-[10px] font-bold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                      >
                        {config.lowerAddChildLabel}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export const ArbolProblemasCell: React.FC<{
  value?: ArbolProblemasData;
  onChange?: (field: keyof ArbolProblemasData, val: string) => void;
  rowKey?: string;
  onChangeByRow?: (rowKey: string, field: keyof ArbolProblemasData, val: string) => void;
  onReplaceByRow?: (rowKey: string, nextValue: ArbolProblemasData) => void;
  idPrefix: string;
  inspectedCell?: { cellKey: string; afterText: string } | null;
  colors?: GestionEstrategicaTreeColors;
}> = React.memo(
  ({
    value,
    onChange,
    rowKey,
    onChangeByRow,
    onReplaceByRow,
    idPrefix,
    inspectedCell,
    colors,
  }) => {
    const handleChange = React.useCallback(
      (field: keyof ArbolProblemasData, val: string) => {
        if (onChangeByRow && rowKey) onChangeByRow(rowKey, field, val);
        else onChange?.(field, val);
      },
      [onChange, onChangeByRow, rowKey]
    );
    const handleReplace = React.useMemo(
      () =>
        onReplaceByRow && rowKey
          ? (nextVal: ArbolProblemasData) => onReplaceByRow(rowKey, nextVal)
          : undefined,
      [onReplaceByRow, rowKey]
    );
    return (
      <TreeGrid
        config={ARBOL_PROBLEMAS_CONFIG}
        value={value || EMPTY_ARBOL_PROBLEMAS}
        onChange={handleChange}
        onReplace={handleReplace}
        idPrefix={idPrefix}
        rowKey={rowKey}
        treeFieldPrefix="arbolProblemas"
        inspectedCell={inspectedCell}
        colors={colors}
      />
    );
  }
);

ArbolProblemasCell.displayName = 'ArbolProblemasCell';

export const ArbolObjetivosCell: React.FC<{
  value?: ArbolObjetivosData;
  onChange?: (field: keyof ArbolObjetivosData, val: string) => void;
  rowKey?: string;
  onChangeByRow?: (rowKey: string, field: keyof ArbolObjetivosData, val: string) => void;
  onReplaceByRow?: (rowKey: string, nextValue: ArbolObjetivosData) => void;
  idPrefix: string;
  inspectedCell?: { cellKey: string; afterText: string } | null;
  colors?: GestionEstrategicaTreeColors;
}> = React.memo(
  ({
    value,
    onChange,
    rowKey,
    onChangeByRow,
    onReplaceByRow,
    idPrefix,
    inspectedCell,
    colors,
  }) => {
    const handleChange = React.useCallback(
      (field: keyof ArbolObjetivosData, val: string) => {
        if (onChangeByRow && rowKey) onChangeByRow(rowKey, field, val);
        else onChange?.(field, val);
      },
      [onChange, onChangeByRow, rowKey]
    );
    const handleReplace = React.useMemo(
      () =>
        onReplaceByRow && rowKey
          ? (nextVal: ArbolObjetivosData) => onReplaceByRow(rowKey, nextVal)
          : undefined,
      [onReplaceByRow, rowKey]
    );
    return (
      <TreeGrid
        config={ARBOL_OBJETIVOS_CONFIG}
        value={value || EMPTY_ARBOL_OBJETIVOS}
        onChange={handleChange}
        onReplace={handleReplace}
        idPrefix={idPrefix}
        rowKey={rowKey}
        treeFieldPrefix="arbolObjetivos"
        inspectedCell={inspectedCell}
        colors={colors}
      />
    );
  }
);

ArbolObjetivosCell.displayName = 'ArbolObjetivosCell';
