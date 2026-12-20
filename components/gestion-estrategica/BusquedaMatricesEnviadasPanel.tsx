import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import {
  AREA_ACTION_ROW_PREFIX,
  AREA_FODA_ROW_PREFIX,
  AREA_NIVEL_ACTION_ROW_PREFIX,
  AREA_OBJETIVO_ROW_PREFIX,
  FODA_COLLECTION,
  FodaEntryLike,
  FodaLastChangeMeta,
  formatAuditDateTime,
  GLOBAL_FODA_ROW_KEY,
  INGRESO_PRIMER_GRADO_ROW_PREFIX,
  INSTITUCIONAL_META_KEY,
  MESES_PROYECCION_CATALOGO,
  stripEmptyFodaRows,
  VIRTUAL_HITO_INDEX_OFFSET,
} from '@/components/gestion-estrategica/ugelGovernanceUtils';
import {
  RiArrowLeftLine,
  RiCalendarLine,
  RiEyeLine,
  RiFileList3Line,
  RiRefreshLine,
  RiSearchLine,
  RiShieldCheckLine,
  RiCloseLine,
} from 'react-icons/ri';
import { MdSchool, MdPerson } from 'react-icons/md';

export interface MatrizEnviadaRecord {
  docId: string;
  rol: string;
  dniDirector?: string;
  dniDocente?: string;
  ugelId?: string;
  ugelNombre?: string;
  institucion: string;
  campanaId: string;
  campanaNombre?: string;
  year: number;
  version: number;
  lastChangeMeta?: FodaLastChangeMeta | null;
  rows: Record<string, Partial<FodaEntryLike>>;
}

export interface BusquedaMatricesEnviadasPanelProps {
  mode: 'especialista' | 'director';
  campanaId: string;
  campanaNombre: string;
  year: number;
  regionId?: string | number | null;
  directorEquipoDni?: string;
  categorias: Array<{ id: number | string; descripcion?: string; nombre?: string }>;
}

const formatHitoDisplay = (rawIdx: string | number): string => {
  const idx = Number(rawIdx);
  if (idx >= VIRTUAL_HITO_INDEX_OFFSET && idx < VIRTUAL_HITO_INDEX_OFFSET + 12) {
    const meta = MESES_PROYECCION_CATALOGO[idx - VIRTUAL_HITO_INDEX_OFFSET];
    if (meta) return meta.largo;
  }
  return `Hito ${idx + 1}`;
};

const formatRoleBadge = (autorRol?: string): string => {
  const clean = String(autorRol || '').toLowerCase();
  if (clean === 'subdirector') return 'Sub-director';
  if (clean === 'director') return 'Director';
  if (clean === 'docente') return 'Docente';
  if (clean === 'especialista') return 'Especialista';
  if (clean === 'admin') return 'DREP';
  return 'Usuario';
};

const ARBOL_PROBLEMAS_ORDER: Array<{ key: string; label: string }> = [
  { key: 'efectoFinal', label: 'Efecto Final' },
  { key: 'problema', label: 'Problema Central' },
];

const ARBOL_OBJETIVOS_ORDER: Array<{ key: string; label: string }> = [
  { key: 'finUltimo', label: 'Fin Último' },
  { key: 'objetivoCentral', label: 'Objetivo Central' },
];

const formatTreeFieldLabel = (kind: 'problemas' | 'objetivos', key: string): string => {
  const fixed =
    kind === 'problemas'
      ? ARBOL_PROBLEMAS_ORDER.find((f) => f.key === key)
      : ARBOL_OBJETIVOS_ORDER.find((f) => f.key === key);
  if (fixed) return fixed.label;

  if (kind === 'problemas') {
    const eff = key.match(/^efectoDirecto(\d+)$/);
    if (eff) return `Efecto Directo ${eff[1]}`;
    const cd = key.match(/^causaDirecta(\d+)$/);
    if (cd) return `Causa Directa ${cd[1]}`;
    const ci = key.match(/^causaIndirecta(\d+)_(\d+)$/);
    if (ci) return `Causa Indirecta ${ci[1]}.${ci[2]}`;
  } else {
    const fin = key.match(/^finDirecto(\d+)$/);
    if (fin) return `Fin Directo ${fin[1]}`;
    const med = key.match(/^medio(\d+)$/);
    if (med) return `Medio ${med[1]}`;
    const mf = key.match(/^medioFundamental(\d+)_(\d+)$/);
    if (mf) return `Medio Fundamental ${mf[1]}.${mf[2]}`;
  }
  return key;
};

export const BusquedaMatricesEnviadasPanel: React.FC<
  BusquedaMatricesEnviadasPanelProps
> = ({
  mode,
  campanaId,
  campanaNombre,
  year,
  regionId,
  directorEquipoDni,
  categorias,
}) => {
  const isEspecialistaMode = mode === 'especialista';
  const [items, setItems] = useState<MatrizEnviadaRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedDocId, setSelectedDocId] = useState<string | null>(null);

  const areaNameByKey = useMemo(() => {
    const map = new Map<string, string>();
    (categorias || []).forEach((c) => {
      const label = (c.descripcion || c.nombre || '').trim();
      if (label) map.set(String(c.id), label);
    });
    return map;
  }, [categorias]);

  const formatRowTitle = useCallback(
    (rowKey: string): string => {
      if (rowKey === GLOBAL_FODA_ROW_KEY) {
        return 'General (Toda la campaña)';
      }
      if (rowKey.startsWith(AREA_FODA_ROW_PREFIX)) {
        const key = rowKey.slice(AREA_FODA_ROW_PREFIX.length);
        return `Área: ${areaNameByKey.get(key) || key}`;
      }
      if (rowKey.startsWith(AREA_ACTION_ROW_PREFIX)) {
        const key = rowKey.slice(AREA_ACTION_ROW_PREFIX.length);
        return `Área: ${areaNameByKey.get(key) || key}`;
      }
      if (rowKey.startsWith(AREA_OBJETIVO_ROW_PREFIX)) {
        const key = rowKey.slice(AREA_OBJETIVO_ROW_PREFIX.length);
        return `Área: ${areaNameByKey.get(key) || key}`;
      }
      if (rowKey.startsWith(INGRESO_PRIMER_GRADO_ROW_PREFIX)) {
        const rest = rowKey.slice(INGRESO_PRIMER_GRADO_ROW_PREFIX.length);
        const [areaKey, nivelKey, targetYear] = rest.split('__');
        const nivelLabel =
          nivelKey === 'nivel_1'
            ? 'Primaria'
            : nivelKey === 'nivel_2'
              ? 'Secundaria'
              : '';
        const areaLabel = areaNameByKey.get(areaKey) || `Área ${areaKey}`;
        return `${areaLabel}${nivelLabel ? ` · ${nivelLabel}` : ''} · 1° (Ingreso ${targetYear || ''})`;
      }
      if (rowKey.startsWith(AREA_NIVEL_ACTION_ROW_PREFIX)) {
        const rest = rowKey.slice(AREA_NIVEL_ACTION_ROW_PREFIX.length);
        const [areaKey, nivelKey] = rest.split('__');
        const nivelLabel =
          nivelKey === 'nivel_0'
            ? 'Inicial'
            : nivelKey === 'nivel_1'
              ? 'Primaria'
              : nivelKey === 'nivel_2'
                ? 'Secundaria'
                : 'General';
        return `${areaNameByKey.get(areaKey) || `Área ${areaKey}`} · ${nivelLabel}`;
      }
      const gradoMatch = rowKey.match(/^(\d+)_([^_]+)__(.+)$/);
      if (gradoMatch) {
        const [, gradoPart, catPart, suffix] = gradoMatch;
        const areaLabel = areaNameByKey.get(catPart) || `Área ${catPart}`;
        const secLabel =
          suffix === 'PROMEDIO_GRADO' ? 'Consolidado' : `Sección ${suffix}`;
        return `${areaLabel} · ${gradoPart}° (${secLabel})`;
      }
      return rowKey;
    },
    [areaNameByKey]
  );

  const loadMatrices = useCallback(async () => {
    if (!campanaId || !year) {
      setItems([]);
      return;
    }

    const scopeValue = isEspecialistaMode
      ? String(regionId ?? '').trim()
      : String(directorEquipoDni ?? '').trim();

    if (!scopeValue) {
      setItems([]);
      setErrorMsg(
        isEspecialistaMode
          ? 'Tu usuario no tiene una UGEL asignada para filtrar instituciones.'
          : 'No se encontró un DNI de Director válido para listar docentes.'
      );
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const colRef = collection(db, FODA_COLLECTION);
      let snap;
      if (isEspecialistaMode) {
        try {
          snap = await getDocs(
            query(
              colRef,
              where('rol', '==', 'director'),
              where('ugelId', '==', scopeValue),
              where('campanaId', '==', campanaId),
              where('year', '==', year)
            )
          );
        } catch (idxErr: any) {
          if (idxErr?.code === 'failed-precondition') {
            snap = await getDocs(
              query(colRef, where('ugelId', '==', scopeValue))
            );
          } else {
            throw idxErr;
          }
        }
      } else {
        try {
          snap = await getDocs(
            query(
              colRef,
              where('rol', '==', 'docente'),
              where('dniDirector', '==', scopeValue),
              where('campanaId', '==', campanaId),
              where('year', '==', year)
            )
          );
        } catch (idxErr: any) {
          if (idxErr?.code === 'failed-precondition') {
            snap = await getDocs(
              query(
                colRef,
                where('rol', '==', 'docente'),
                where('dniDirector', '==', scopeValue)
              )
            );
          } else {
            throw idxErr;
          }
        }
      }

      const expectedRol = isEspecialistaMode ? 'director' : 'docente';
      const loaded: MatrizEnviadaRecord[] = [];
      (snap?.docs || []).forEach((d: any) => {
        const data = typeof d.data === 'function' ? d.data() || {} : {};
        if (String(data.rol || '') !== expectedRol) return;
        if (String(data.campanaId || '') !== campanaId) return;
        if (Number(data.year) !== Number(year)) return;
        if (isEspecialistaMode && String(data.ugelId || '') !== scopeValue) return;
        if (!isEspecialistaMode && String(data.dniDirector || '') !== scopeValue) return;

        const cleanedRows = stripEmptyFodaRows(data.rows || {});
        if (Object.keys(cleanedRows).length === 0) return;

        loaded.push({
          docId: d.id,
          rol: String(data.rol || expectedRol),
          dniDirector: data.dniDirector ? String(data.dniDirector) : undefined,
          dniDocente: data.dniDocente ? String(data.dniDocente) : undefined,
          ugelId: data.ugelId ? String(data.ugelId) : undefined,
          ugelNombre: data.ugelNombre ? String(data.ugelNombre) : undefined,
          institucion: String(data.institucion || '').trim() || 'Sin institución registrada',
          campanaId: String(data.campanaId || campanaId),
          campanaNombre: data.campanaNombre ? String(data.campanaNombre) : campanaNombre,
          year: Number(data.year || year),
          version: Number(data.version || 1),
          lastChangeMeta: (data.lastChangeMeta as FodaLastChangeMeta | undefined) || null,
          rows: cleanedRows,
        });
      });

      loaded.sort((a, b) => {
        if (isEspecialistaMode) {
          return a.institucion.localeCompare(b.institucion, 'es');
        }
        const nameA = a.lastChangeMeta?.autorNombre || a.dniDocente || a.docId;
        const nameB = b.lastChangeMeta?.autorNombre || b.dniDocente || b.docId;
        return nameA.localeCompare(nameB, 'es');
      });

      setItems(loaded);
      setSelectedDocId((prev) =>
        prev && loaded.some((it) => it.docId === prev) ? prev : null
      );
    } catch (err) {
      console.error('Error al cargar matrices definitivas enviadas:', err);
      setErrorMsg('No se pudieron cargar las matrices definitivas en este momento.');
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [
    campanaId,
    campanaNombre,
    year,
    isEspecialistaMode,
    regionId,
    directorEquipoDni,
  ]);

  useEffect(() => {
    setSelectedDocId(null);
    loadMatrices();
  }, [loadMatrices]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const hay = [
        item.institucion,
        item.dniDirector || '',
        item.dniDocente || '',
        item.lastChangeMeta?.autorNombre || '',
        item.lastChangeMeta?.autorDni || '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [items, searchQuery]);

  const selectedItem = useMemo(
    () => items.find((it) => it.docId === selectedDocId) || null,
    [items, selectedDocId]
  );

  // --- Vista Detalle (Solo lectura) ---
  if (selectedItem) {
    const rowEntries = Object.entries(selectedItem.rows || {});
    const objetivos = rowEntries
      .filter(([, e]) => e?.objetivo && e.objetivo.trim() !== '')
      .map(([rk, e]) => ({ rowKey: rk, title: formatRowTitle(rk), text: e.objetivo! }));

    const fodas = rowEntries
      .filter(
        ([, e]) =>
          e?.fortalezas?.trim() ||
          e?.oportunidades?.trim() ||
          e?.debilidades?.trim() ||
          e?.amenazas?.trim()
      )
      .map(([rk, e]) => ({ rowKey: rk, title: formatRowTitle(rk), entry: e }));

    const arbolesProb = rowEntries
      .filter(([, e]) => e?.arbolProblemas && Object.keys(e.arbolProblemas).length > 0)
      .map(([rk, e]) => ({
        rowKey: rk,
        title: formatRowTitle(rk),
        data: e.arbolProblemas as Record<string, any>,
      }));

    const arbolesObj = rowEntries
      .filter(([, e]) => e?.arbolObjetivos && Object.keys(e.arbolObjetivos).length > 0)
      .map(([rk, e]) => ({
        rowKey: rk,
        title: formatRowTitle(rk),
        data: e.arbolObjetivos as Record<string, any>,
      }));

    const cames = rowEntries
      .filter(([, e]) => e?.matrizCame && Object.keys(e.matrizCame).length > 0)
      .map(([rk, e]) => ({
        rowKey: rk,
        title: formatRowTitle(rk),
        data: e.matrizCame!,
      }));

    const acciones = rowEntries
      .filter(
        ([, e]) =>
          e?.accionEstrategica?.trim() ||
          e?.actividadesOperativas?.trim() ||
          e?.cronogramaResponsable?.trim() ||
          e?.actividadesProximoAnio?.trim()
      )
      .map(([rk, e]) => ({ rowKey: rk, title: formatRowTitle(rk), entry: e }));

    const metasRows = rowEntries
      .filter(
        ([, e]) =>
          (e?.metasDirectorPorSeccion &&
            Object.keys(e.metasDirectorPorSeccion).length > 0) ||
          (e?.metasProximoAnio && Object.keys(e.metasProximoAnio).length > 0) ||
          (e?.proyeccionesPorHito && Object.keys(e.proyeccionesPorHito).length > 0)
      )
      .map(([rk, e]) => ({ rowKey: rk, title: formatRowTitle(rk), entry: e }));

    const primaryTitle = isEspecialistaMode
      ? selectedItem.institucion
      : selectedItem.lastChangeMeta?.autorNombre ||
        `Docente DNI ${selectedItem.dniDocente || ''}`;

    return (
      <div className="p-4 sm:p-6 space-y-5 bg-slate-50/50">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedDocId(null)}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 cursor-pointer"
          >
            <RiArrowLeftLine className="text-base" />
            <span>Volver a la lista</span>
          </button>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 border border-slate-300 text-xs font-bold text-slate-700">
            <RiShieldCheckLine className="text-sm text-teal-600" />
            <span>Vista de solo lectura</span>
          </span>
        </div>

        {/* Cabecera del detalle */}
        <div className="rounded-2xl bg-white border border-slate-200 p-5 shadow-xs space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 border border-teal-200 flex items-center justify-center shrink-0">
                {isEspecialistaMode ? (
                  <MdSchool className="text-2xl" />
                ) : (
                  <MdPerson className="text-2xl" />
                )}
              </div>
              <div className="min-w-0">
                <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                  {primaryTitle}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
                  {selectedItem.campanaNombre || campanaNombre} · Año {selectedItem.year}
                  {!isEspecialistaMode && selectedItem.institucion
                    ? ` · ${selectedItem.institucion}`
                    : ''}
                </p>
              </div>
            </div>
            <span className="px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold shrink-0">
              Versión definitiva v{selectedItem.version}
            </span>
          </div>

          <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-slate-600">
            {isEspecialistaMode && selectedItem.dniDirector && (
              <span>
                <strong>DNI Director titular:</strong> {selectedItem.dniDirector}
              </span>
            )}
            {!isEspecialistaMode && selectedItem.dniDocente && (
              <span>
                <strong>DNI Docente:</strong> {selectedItem.dniDocente}
              </span>
            )}
            {selectedItem.lastChangeMeta && (
              <>
                <span>
                  <strong>Enviado por:</strong> {selectedItem.lastChangeMeta.autorNombre} (
                  {formatRoleBadge(selectedItem.lastChangeMeta.autorRol)} · DNI{' '}
                  {selectedItem.lastChangeMeta.autorDni})
                </span>
                <span className="inline-flex items-center gap-1">
                  <RiCalendarLine className="text-slate-400" />
                  <span>{formatAuditDateTime(selectedItem.lastChangeMeta.fechaIso)}</span>
                </span>
              </>
            )}
          </div>
        </div>

        {/* Secciones de la matriz */}
        <div className="space-y-4">
          {objetivos.length > 0 && (
            <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3 bg-indigo-50/70 border-b border-indigo-100">
                <h3 className="text-sm font-extrabold text-indigo-900">Objetivo Estratégico</h3>
              </div>
              <div className="p-5 space-y-3">
                {objetivos.map((item) => (
                  <div key={item.rowKey} className="space-y-1">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      {item.title}
                    </p>
                    <p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed bg-slate-50 border border-slate-200/80 rounded-xl p-3">
                      {item.text}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          )}

          {fodas.length > 0 && (
            <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3 bg-teal-50/70 border-b border-teal-100">
                <h3 className="text-sm font-extrabold text-teal-900">Matriz FODA</h3>
              </div>
              <div className="p-5 space-y-4">
                {fodas.map(({ rowKey, title, entry }) => (
                  <div key={rowKey} className="space-y-2">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      {title}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        { label: 'Debilidades', value: entry.debilidades, cls: 'bg-rose-50/60 border-rose-200 text-rose-900' },
                        { label: 'Amenazas', value: entry.amenazas, cls: 'bg-amber-50/60 border-amber-200 text-amber-900' },
                        { label: 'Fortalezas', value: entry.fortalezas, cls: 'bg-emerald-50/60 border-emerald-200 text-emerald-900' },
                        { label: 'Oportunidades', value: entry.oportunidades, cls: 'bg-sky-50/60 border-sky-200 text-sky-900' },
                      ].map((box) => (
                        <div key={box.label} className={`rounded-xl border p-3.5 ${box.cls}`}>
                          <p className="text-xs font-extrabold uppercase tracking-wider mb-1">
                            {box.label}
                          </p>
                          <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                            {box.value?.trim() || '—'}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {arbolesProb.length > 0 && (
            <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3 bg-rose-50/70 border-b border-rose-100">
                <h3 className="text-sm font-extrabold text-rose-900">Árbol de Problemas</h3>
              </div>
              <div className="p-5 space-y-3">
                {arbolesProb.map(({ rowKey, title, data }) => (
                  <div key={rowKey} className="space-y-2">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      {title}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {Object.entries(data)
                        .filter(([k, v]) => !k.startsWith('_') && typeof v === 'string' && v.trim() !== '')
                        .map(([k, v]) => (
                          <div
                            key={k}
                            className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs sm:text-sm"
                          >
                            <p className="text-xs font-bold text-rose-700 mb-0.5">
                              {formatTreeFieldLabel('problemas', k)}
                            </p>
                            <p className="text-slate-800 whitespace-pre-wrap">{v}</p>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {arbolesObj.length > 0 && (
            <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3 bg-emerald-50/70 border-b border-emerald-100">
                <h3 className="text-sm font-extrabold text-emerald-900">Árbol de Objetivos</h3>
              </div>
              <div className="p-5 space-y-3">
                {arbolesObj.map(({ rowKey, title, data }) => (
                  <div key={rowKey} className="space-y-2">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      {title}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                      {Object.entries(data)
                        .filter(([k, v]) => !k.startsWith('_') && typeof v === 'string' && v.trim() !== '')
                        .map(([k, v]) => (
                          <div
                            key={k}
                            className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs sm:text-sm"
                          >
                            <p className="text-xs font-bold text-emerald-700 mb-0.5">
                              {formatTreeFieldLabel('objetivos', k)}
                            </p>
                            <p className="text-slate-800 whitespace-pre-wrap">{v}</p>
                          </div>
                        ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {cames.length > 0 && (
            <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3 bg-amber-50/70 border-b border-amber-100">
                <h3 className="text-sm font-extrabold text-amber-900">Matriz CAME</h3>
              </div>
              <div className="p-5 space-y-3">
                {cames.map(({ rowKey, title, data }) => (
                  <div key={rowKey} className="space-y-2">
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">
                      {title}
                    </p>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {(['corregir', 'afrontar', 'mantener', 'explotar'] as const).map((axis) => {
                        const ax = data[axis];
                        if (!ax || (!ax.estrategias?.trim() && !ax.accion?.trim())) return null;
                        return (
                          <div key={axis} className="rounded-xl bg-slate-50 border border-slate-200 p-3 space-y-1.5">
                            <p className="text-xs font-extrabold uppercase text-amber-800">{axis}</p>
                            {ax.estrategias?.trim() && (
                              <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap">
                                <strong>Estrategias:</strong> {ax.estrategias}
                              </p>
                            )}
                            {ax.accion?.trim() && (
                              <p className="text-xs sm:text-sm text-slate-800 whitespace-pre-wrap">
                                <strong>Acción:</strong> {ax.accion}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {acciones.length > 0 && (
            <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3 bg-sky-50/70 border-b border-sky-100">
                <h3 className="text-sm font-extrabold text-sky-900">
                  Acción Estratégica, Actividades y Cronograma
                </h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2.5 font-bold">Ámbito / Área</th>
                      <th className="px-4 py-2.5 font-bold">Acción estratégica</th>
                      <th className="px-4 py-2.5 font-bold">Actividades operativas</th>
                      <th className="px-4 py-2.5 font-bold">Cronograma / Responsable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {acciones.map(({ rowKey, title, entry }) => (
                      <tr key={rowKey} className="align-top">
                        <td className="px-4 py-3 font-semibold text-slate-700 whitespace-nowrap">
                          {title}
                        </td>
                        <td className="px-4 py-3 text-slate-800 whitespace-pre-wrap">
                          {entry.accionEstrategica?.trim() || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-800 whitespace-pre-wrap">
                          {(entry.actividadesOperativas || entry.actividadesProximoAnio)?.trim() || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-800 whitespace-pre-wrap">
                          {entry.cronogramaResponsable?.trim() || '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {metasRows.length > 0 && (
            <section className="rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-xs">
              <div className="px-5 py-3 bg-cyan-50/70 border-b border-cyan-100">
                <h3 className="text-sm font-extrabold text-cyan-900">
                  Metas y Proyecciones
                </h3>
              </div>
              <div className="p-5 space-y-4">
                {metasRows.map(({ rowKey, title, entry }) => (
                  <div key={rowKey} className="space-y-2 border-b border-slate-100 pb-3 last:border-b-0 last:pb-0">
                    <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                      {title}
                    </p>
                    {entry.metasDirectorPorSeccion && (
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(entry.metasDirectorPorSeccion).map(([secKey, hitoMap]) => {
                          const secLabel =
                            secKey === INSTITUCIONAL_META_KEY
                              ? 'Consolidado del Grado'
                              : `Sección ${secKey}`;
                          return Object.entries(hitoMap || {}).map(([hIdx, m]) => (
                            <span
                              key={`${secKey}-${hIdx}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800"
                            >
                              <strong>{secLabel}</strong>
                              <span className="text-slate-400">·</span>
                              <span>{formatHitoDisplay(hIdx)}:</span>
                              <strong className="text-teal-700">
                                {m.cantidad || '—'} ({m.porcentaje ? `${m.porcentaje}%` : '—'})
                              </strong>
                            </span>
                          ));
                        })}
                      </div>
                    )}
                    {entry.metasProximoAnio && (
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(entry.metasProximoAnio).map(([hIdx, m]) => (
                          <span
                            key={`mp-${hIdx}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800"
                          >
                            <span>{formatHitoDisplay(hIdx)}:</span>
                            <strong className="text-teal-700">
                              {m.cantidad || '—'} ({m.porcentaje ? `${m.porcentaje}%` : '—'})
                            </strong>
                          </span>
                        ))}
                      </div>
                    )}
                    {entry.proyeccionesPorHito && (
                      <div className="flex flex-wrap gap-2">
                        {Object.entries(entry.proyeccionesPorHito).map(([hIdx, val]) => (
                          <span
                            key={`pr-${hIdx}`}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-200 text-xs text-sky-900"
                          >
                            <span>Proyección {formatHitoDisplay(hIdx)}:</span>
                            <strong>{val}</strong>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    );
  }

  // --- Vista Tabla + Buscador ---
  return (
    <div className="p-4 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="relative flex-1 max-w-xl">
          <RiSearchLine className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-lg pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={
              isEspecialistaMode
                ? 'Buscar por nombre de institución o DNI del director...'
                : 'Buscar por nombre del docente o DNI...'
            }
            aria-label={
              isEspecialistaMode
                ? 'Buscar institución educativa'
                : 'Buscar docente'
            }
            className="w-full min-h-[42px] pl-10 pr-9 py-2 rounded-xl border border-slate-300 bg-white text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <RiCloseLine className="text-base" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <span className="px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-bold text-slate-700">
            {filteredItems.length} de {items.length}{' '}
            {isEspecialistaMode
              ? items.length === 1
                ? 'institución'
                : 'instituciones'
              : items.length === 1
                ? 'docente'
                : 'docentes'}
          </span>
          <button
            type="button"
            disabled={loading}
            onClick={() => loadMatrices()}
            className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 disabled:opacity-50 cursor-pointer"
          >
            <RiRefreshLine className={`text-base ${loading ? 'animate-spin' : ''}`} />
            <span>Actualizar</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {errorMsg}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
          <div className="divide-y divide-slate-100">
            {[1, 2, 3].map((row) => (
              <div key={row} className="p-4 flex items-center gap-4 animate-pulse">
                <div className="h-4 bg-slate-200 rounded w-1/3" />
                <div className="h-4 bg-slate-100 rounded w-1/5" />
                <div className="h-6 bg-slate-100 rounded-full w-16" />
                <div className="h-8 bg-slate-200 rounded-xl w-24 ml-auto" />
              </div>
            ))}
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="py-14 px-6 text-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70">
          <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
            <RiFileList3Line className="text-2xl" />
          </div>
          <h3 className="text-base font-bold text-slate-800">
            {searchQuery
              ? 'No se encontraron coincidencias'
              : isEspecialistaMode
                ? 'Aún no hay matrices definitivas enviadas por directores de tu UGEL'
                : 'Aún no hay matrices definitivas enviadas por tus docentes'}
          </h3>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
            {searchQuery
              ? 'Prueba con otro nombre o DNI.'
              : isEspecialistaMode
                ? `Cuando los directores de tu UGEL envíen la versión definitiva en "${campanaNombre}" (${year}), aparecerán listados aquí.`
                : `Cuando tus docentes envíen la versión definitiva en "${campanaNombre}" (${year}), aparecerán listados aquí.`}
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white overflow-x-auto shadow-xs">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-bold">
                  {isEspecialistaMode ? 'Institución Educativa' : 'Docente'}
                </th>
                <th className="px-4 py-3 font-bold">
                  {isEspecialistaMode ? 'Director / Último envío' : 'DNI'}
                </th>
                <th className="px-4 py-3 font-bold">Versión</th>
                <th className="px-4 py-3 font-bold">Fecha de envío</th>
                <th className="px-4 py-3 font-bold text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredItems.map((item) => {
                const title = isEspecialistaMode
                  ? item.institucion
                  : item.lastChangeMeta?.autorNombre || `DNI ${item.dniDocente || ''}`;

                return (
                  <tr
                    key={item.docId}
                    onClick={() => setSelectedDocId(item.docId)}
                    className="hover:bg-teal-50/40 transition-colors cursor-pointer"
                  >
                    <td className="px-4 py-3.5 font-bold text-slate-900">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                          {isEspecialistaMode ? (
                            <MdSchool className="text-base" />
                          ) : (
                            <MdPerson className="text-base" />
                          )}
                        </span>
                        <span>{title}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {isEspecialistaMode ? (
                        <div>
                          <div className="font-semibold text-slate-800">
                            {item.lastChangeMeta?.autorNombre || `DNI ${item.dniDirector || '—'}`}
                          </div>
                          <div className="text-xs text-slate-500">
                            {formatRoleBadge(item.lastChangeMeta?.autorRol)} · DNI{' '}
                            {item.lastChangeMeta?.autorDni || item.dniDirector || '—'}
                          </div>
                        </div>
                      ) : (
                        <span className="font-mono text-xs sm:text-sm">
                          {item.dniDocente || '—'}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold">
                        v{item.version}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-600 whitespace-nowrap">
                      {item.lastChangeMeta?.fechaIso
                        ? formatAuditDateTime(item.lastChangeMeta.fechaIso)
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedDocId(item.docId);
                        }}
                        className="min-h-[36px] px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                      >
                        <RiEyeLine className="text-sm" />
                        <span>Ver matriz</span>
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default BusquedaMatricesEnviadasPanel;
