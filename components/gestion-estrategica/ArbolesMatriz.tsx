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

interface TreeTierConfig<T extends Record<string, any>> {
  topLabel: string;
  topKey: keyof T;
  topPlaceholder: string;
  upperCols: Array<{ label: string; key: keyof T }>;
  centerLabel: string;
  centerKey: keyof T;
  centerPlaceholder: string;
  lowerUpperCols: Array<{ label: string; key: keyof T }>;
  lowerBottomCols: Array<{ label: string; key: keyof T }>;
}

const ARBOL_PROBLEMAS_CONFIG: TreeTierConfig<ArbolProblemasData> = {
  topLabel: 'EFECTO FINAL (CONSECUENCIAS EN LA TRAYECTORIA EDUCATIVA)',
  topKey: 'efectoFinal',
  topPlaceholder: 'Describe el efecto final...',
  upperCols: [
    { label: 'Efecto directo 1:', key: 'efectoDirecto1' },
    { label: 'Efecto directo 2:', key: 'efectoDirecto2' },
    { label: 'Efecto directo 3:', key: 'efectoDirecto3' },
  ],
  centerLabel: 'PROBLEMA',
  centerKey: 'problema',
  centerPlaceholder: 'Describe el problema central...',
  lowerUpperCols: [
    { label: 'Causa directa 1:', key: 'causaDirecta1' },
    { label: 'Causa directa 2:', key: 'causaDirecta2' },
    { label: 'Causa directa 3:', key: 'causaDirecta3' },
  ],
  lowerBottomCols: [
    { label: 'Causa indirecta 1.1.', key: 'causaIndirecta1_1' },
    { label: 'Causa indirecta 2.1.', key: 'causaIndirecta2_1' },
    { label: 'Causa indirecta 3.1.', key: 'causaIndirecta3_1' },
  ],
};

const ARBOL_OBJETIVOS_CONFIG: TreeTierConfig<ArbolObjetivosData> = {
  topLabel: 'FIN ÚLTIMO',
  topKey: 'finUltimo',
  topPlaceholder: 'Describe el fin último...',
  upperCols: [
    { label: 'Fin directo 1:', key: 'finDirecto1' },
    { label: 'Fin directo 2:', key: 'finDirecto2' },
    { label: 'Fin directo 3:', key: 'finDirecto3' },
  ],
  centerLabel: 'OBJETIVO CENTRAL',
  centerKey: 'objetivoCentral',
  centerPlaceholder: 'Describe el objetivo central...',
  lowerUpperCols: [
    { label: 'Medio (Estrategia de solución) 1:', key: 'medio1' },
    { label: 'Estrategia de solución 2:', key: 'medio2' },
    { label: 'Estrategia de solución 3:', key: 'medio3' },
  ],
  lowerBottomCols: [
    { label: 'Medio fundamental 1.1.', key: 'medioFundamental1_1' },
    { label: 'Medio fundamental 2.1.', key: 'medioFundamental2_1' },
    { label: 'Medio fundamental 3.1.', key: 'medioFundamental3_1' },
  ],
};

function TreeGrid<T extends Record<string, any>>({
  config,
  value,
  onChange,
  idPrefix,
  rowKey,
  treeFieldPrefix,
  inspectedCell,
  colors = DEFAULT_TREE_COLORS,
}: {
  config: TreeTierConfig<T>;
  value: T;
  onChange: (field: keyof T, val: string) => void;
  idPrefix: string;
  rowKey?: string;
  treeFieldPrefix?: string;
  inspectedCell?: { cellKey: string; afterText: string } | null;
  colors?: GestionEstrategicaTreeColors;
}) {
  const cellAttr = (key: keyof T) =>
    rowKey && treeFieldPrefix ? `${rowKey}::${treeFieldPrefix}.${String(key)}` : undefined;

  const isCellInspected = (key: keyof T) => {
    const attr = cellAttr(key);
    return Boolean(attr && inspectedCell?.cellKey === attr);
  };

  const renderPreviewOverlay = (key: keyof T) => {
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
          onChange={(e) => onChange(config.topKey, e.target.value)}
          placeholder={config.topPlaceholder}
          className={`w-full block p-2 border-0 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset ${colors.focusRing} resize-y ${
            isCellInspected(config.topKey) ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40' : 'bg-white'
          }`}
        />
        {renderPreviewOverlay(config.topKey)}
      </div>

      {/* Nivel 2: Efectos Directos / Fines Directos */}
      <div className="grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-200">
        {config.upperCols.map((col) => (
          <div key={String(col.key)} className="flex flex-col">
            <div className={`${colors.upperBar} font-bold text-center py-1 px-2 border-b border-slate-200 text-[11px] whitespace-nowrap`}>
              {col.label}
            </div>
            <div className="relative flex-1 flex">
              <textarea
                rows={2}
                aria-label={`${idPrefix} ${col.label}`}
                data-foda-cell={cellAttr(col.key)}
                value={value[col.key] || ''}
                onChange={(e) => onChange(col.key, e.target.value)}
                className={`w-full flex-1 block p-2 border-0 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-inset ${colors.focusRing} resize-y ${
                  isCellInspected(col.key) ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40' : 'bg-white'
                }`}
              />
              {renderPreviewOverlay(col.key)}
            </div>
          </div>
        ))}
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
          onChange={(e) => onChange(config.centerKey, e.target.value)}
          placeholder={config.centerPlaceholder}
          className={`w-full block p-2 border-0 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-inset ${colors.focusRing} focus:bg-white resize-y ${
            isCellInspected(config.centerKey) ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/60' : 'bg-transparent'
          }`}
        />
        {renderPreviewOverlay(config.centerKey)}
      </div>

      {/* Nivel 4: Causas Directas / Medios (Estrategia de solución) */}
      <div className="grid grid-cols-3 divide-x divide-slate-200 border-b border-slate-200">
        {config.lowerUpperCols.map((col) => (
          <div key={String(col.key)} className="flex flex-col">
            <div className={`${colors.lowerUpperBar} font-bold text-center py-1 px-2 border-b border-slate-200 text-[11px] whitespace-nowrap`}>
              {col.label}
            </div>
            <div className="relative flex-1 flex">
              <textarea
                rows={2}
                aria-label={`${idPrefix} ${col.label}`}
                data-foda-cell={cellAttr(col.key)}
                value={value[col.key] || ''}
                onChange={(e) => onChange(col.key, e.target.value)}
                className={`w-full flex-1 block p-2 border-0 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-inset ${colors.focusRing} resize-y ${
                  isCellInspected(col.key) ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40' : 'bg-white'
                }`}
              />
              {renderPreviewOverlay(col.key)}
            </div>
          </div>
        ))}
      </div>

      {/* Nivel 5: Causas Indirectas / Medios Fundamentales */}
      <div className="grid grid-cols-3 divide-x divide-slate-200">
        {config.lowerBottomCols.map((col) => (
          <div key={String(col.key)} className="flex flex-col">
            <div className={`${colors.lowerBottomBar} font-bold text-center py-1 px-2 border-b border-slate-200 text-[11px] whitespace-nowrap`}>
              {col.label}
            </div>
            <div className="relative flex-1 flex">
              <textarea
                rows={2}
                aria-label={`${idPrefix} ${col.label}`}
                data-foda-cell={cellAttr(col.key)}
                value={value[col.key] || ''}
                onChange={(e) => onChange(col.key, e.target.value)}
                className={`w-full flex-1 block p-2 border-0 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-inset ${colors.focusRing} resize-y ${
                  isCellInspected(col.key) ? 'ring-4 ring-inset ring-emerald-500 bg-emerald-50/40' : 'bg-white'
                }`}
              />
              {renderPreviewOverlay(col.key)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export const ArbolProblemasCell: React.FC<{
  value?: ArbolProblemasData;
  onChange?: (field: keyof ArbolProblemasData, val: string) => void;
  rowKey?: string;
  onChangeByRow?: (rowKey: string, field: keyof ArbolProblemasData, val: string) => void;
  idPrefix: string;
  inspectedCell?: { cellKey: string; afterText: string } | null;
  colors?: GestionEstrategicaTreeColors;
}> = React.memo(({ value, onChange, rowKey, onChangeByRow, idPrefix, inspectedCell, colors }) => {
  const handleChange = React.useCallback(
    (field: keyof ArbolProblemasData, val: string) => {
      if (onChangeByRow && rowKey) onChangeByRow(rowKey, field, val);
      else onChange?.(field, val);
    },
    [onChange, onChangeByRow, rowKey]
  );
  return (
    <TreeGrid
      config={ARBOL_PROBLEMAS_CONFIG}
      value={value || EMPTY_ARBOL_PROBLEMAS}
      onChange={handleChange}
      idPrefix={idPrefix}
      rowKey={rowKey}
      treeFieldPrefix="arbolProblemas"
      inspectedCell={inspectedCell}
      colors={colors}
    />
  );
});

ArbolProblemasCell.displayName = 'ArbolProblemasCell';

export const ArbolObjetivosCell: React.FC<{
  value?: ArbolObjetivosData;
  onChange?: (field: keyof ArbolObjetivosData, val: string) => void;
  rowKey?: string;
  onChangeByRow?: (rowKey: string, field: keyof ArbolObjetivosData, val: string) => void;
  idPrefix: string;
  inspectedCell?: { cellKey: string; afterText: string } | null;
  colors?: GestionEstrategicaTreeColors;
}> = React.memo(({ value, onChange, rowKey, onChangeByRow, idPrefix, inspectedCell, colors }) => {
  const handleChange = React.useCallback(
    (field: keyof ArbolObjetivosData, val: string) => {
      if (onChangeByRow && rowKey) onChangeByRow(rowKey, field, val);
      else onChange?.(field, val);
    },
    [onChange, onChangeByRow, rowKey]
  );
  return (
    <TreeGrid
      config={ARBOL_OBJETIVOS_CONFIG}
      value={value || EMPTY_ARBOL_OBJETIVOS}
      onChange={handleChange}
      idPrefix={idPrefix}
      rowKey={rowKey}
      treeFieldPrefix="arbolObjetivos"
      inspectedCell={inspectedCell}
      colors={colors}
    />
  );
});

ArbolObjetivosCell.displayName = 'ArbolObjetivosCell';
