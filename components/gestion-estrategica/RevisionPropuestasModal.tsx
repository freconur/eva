import React, { useEffect, useMemo, useState } from 'react';
import {
  MdCenterFocusStrong,
  MdCheck,
  MdClose,
  MdCompareArrows,
  MdExpandLess,
  MdExpandMore,
  MdOpenInNew,
  MdPerson,
  MdWarningAmber,
} from 'react-icons/md';
import {
  RiCalendarLine,
  RiCheckDoubleLine,
  RiCloseCircleLine,
  RiCompass3Line,
  RiFileList3Line,
  RiLoader4Line,
  RiSearchLine,
  RiTimeLine,
} from 'react-icons/ri';
import {
  classifyChangeSection,
  FodaEntryLike,
  FodaPropuesta,
  formatAuditDateTime,
  GestionEstrategicaSectionKey,
  getCellConflictKey,
  getPropuestaSections,
  getValueAtPath,
  SECTION_META_MAP,
} from '@/components/gestion-estrategica/ugelGovernanceUtils';

interface RevisionPropuestasModalProps {
  isOpen: boolean;
  onClose: () => void;
  propuestas: FodaPropuesta[];
  loading: boolean;
  currentFodaDocId: string | null;
  currentOfficialRows: Record<string, Partial<FodaEntryLike>>;
  onLoadOfficialRowsForDoc: (
    fodaDocId: string
  ) => Promise<Record<string, Partial<FodaEntryLike>>>;
  onApprove: (
    propuesta: FodaPropuesta,
    selectedChangeIndices?: number[]
  ) => Promise<boolean>;
  onReject: (propuesta: FodaPropuesta, motivo?: string) => Promise<boolean>;
  onNavigateToPropuesta?: (propuesta: FodaPropuesta) => void;
  onNavigateToChange?: (propuesta: FodaPropuesta, changeIndex: number) => void;
}

type GroupByMode = 'ugel' | 'seccion' | 'especialista';

const SECTION_ORDER: GestionEstrategicaSectionKey[] = [
  'objetivo',
  'foda',
  'arbol-problemas',
  'arbol-objetivos',
  'matriz-came',
  'proyeccion',
];

const ESTADO_BADGE: Record<
  FodaPropuesta['estado'],
  { label: string; className: string }
> = {
  pendiente: {
    label: 'Pendiente de revisión',
    className: 'bg-amber-50 text-amber-800 border-amber-200',
  },
  aprobada: {
    label: 'Aprobada y publicada',
    className: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  rechazada: {
    label: 'Descartada / Rechazada',
    className: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export const RevisionPropuestasModal: React.FC<RevisionPropuestasModalProps> = ({
  isOpen,
  onClose,
  propuestas,
  loading,
  currentFodaDocId,
  currentOfficialRows,
  onLoadOfficialRowsForDoc,
  onApprove,
  onReject,
  onNavigateToPropuesta,
  onNavigateToChange,
}) => {
  const [tab, setTab] = useState<'pendientes' | 'revisadas'>('pendientes');
  const [selectedUgelFilter, setSelectedUgelFilter] = useState<string>('all');
  const [selectedSectionFilter, setSelectedSectionFilter] = useState<
    GestionEstrategicaSectionKey | 'all'
  >('all');
  const [groupBy, setGroupBy] = useState<GroupByMode>('ugel');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [selectedIndicesByProp, setSelectedIndicesByProp] = useState<
    Record<string, number[]>
  >({});
  const [rejectingId, setRejectingId] = useState<string | null>(null);
  const [motivoRechazo, setMotivoRechazo] = useState<string>('');
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [officialCacheByDoc, setOfficialCacheByDoc] = useState<
    Record<string, Record<string, Partial<FodaEntryLike>>>
  >({});

  useEffect(() => {
    if (!isOpen) {
      setRejectingId(null);
      setMotivoRechazo('');
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !processingId) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, processingId]);

  const ugelFilterOptions = useMemo(() => {
    const map = new Map<string, string>();
    propuestas.forEach((p) => {
      if (p.ugelId) {
        map.set(p.ugelId, p.ugelNombre || `UGEL ${p.ugelId}`);
      }
    });
    return Array.from(map.entries())
      .map(([id, nombre]) => ({ id, nombre }))
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  }, [propuestas]);

  // Mapa global de conflictos en la misma celda entre propuestas pendientes
  const cellConflictsMap = useMemo(() => {
    const map = new Map<
      string,
      Array<{
        propId: string;
        autorNombre: string;
        autorDni: string;
        afterText: string;
        createdAtIso: string;
      }>
    >();
    propuestas
      .filter((p) => p.estado === 'pendiente')
      .forEach((prop) => {
        prop.changes.forEach((chg) => {
          const key = getCellConflictKey(prop.fodaDocId, chg);
          const list = map.get(key) || [];
          list.push({
            propId: prop.id,
            autorNombre: prop.autorNombre,
            autorDni: prop.autorDni,
            afterText: chg.afterText,
            createdAtIso: prop.createdAtIso,
          });
          map.set(key, list);
        });
      });
    return map;
  }, [propuestas]);

  const baseListByTabAndUgel = useMemo(() => {
    return propuestas
      .filter((p) =>
        tab === 'pendientes' ? p.estado === 'pendiente' : p.estado !== 'pendiente'
      )
      .filter(
        (p) => selectedUgelFilter === 'all' || p.ugelId === selectedUgelFilter
      )
      .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
  }, [propuestas, tab, selectedUgelFilter]);

  // Conteo por sección para los chips de filtro
  const sectionCounts = useMemo(() => {
    const counts: Record<GestionEstrategicaSectionKey, number> = {
      objetivo: 0,
      foda: 0,
      'arbol-problemas': 0,
      'arbol-objetivos': 0,
      'matriz-came': 0,
      proyeccion: 0,
    };
    baseListByTabAndUgel.forEach((prop) => {
      const secs = getPropuestaSections(prop.changes);
      secs.forEach((s) => {
        counts[s] += 1;
      });
    });
    return counts;
  }, [baseListByTabAndUgel]);

  const filteredList = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return baseListByTabAndUgel.filter((prop) => {
      if (selectedSectionFilter !== 'all') {
        const secs = getPropuestaSections(prop.changes);
        if (!secs.includes(selectedSectionFilter)) return false;
      }
      if (!q) return true;
      const matchMeta =
        prop.autorNombre.toLowerCase().includes(q) ||
        String(prop.autorDni).toLowerCase().includes(q) ||
        (prop.ugelNombre || '').toLowerCase().includes(q) ||
        (prop.campanaNombre || '').toLowerCase().includes(q);
      if (matchMeta) return true;
      return prop.changes.some(
        (c) =>
          (c.rowLabel || '').toLowerCase().includes(q) ||
          (c.fieldLabel || '').toLowerCase().includes(q) ||
          (c.afterText || '').toLowerCase().includes(q)
      );
    });
  }, [baseListByTabAndUgel, selectedSectionFilter, searchTerm]);

  const groupedProposals = useMemo(() => {
    const groupsMap = new Map<
      string,
      { key: string; title: string; subtitle?: string; items: FodaPropuesta[] }
    >();

    filteredList.forEach((prop) => {
      let gKey = '';
      let gTitle = '';
      let gSubtitle = '';
      if (groupBy === 'ugel') {
        gKey = `ugel_${prop.ugelId}`;
        gTitle = prop.ugelNombre || `UGEL ${prop.ugelId}`;
      } else if (groupBy === 'especialista') {
        gKey = `esp_${prop.autorDni}`;
        gTitle = prop.autorNombre;
        gSubtitle = `DNI: ${prop.autorDni} · ${prop.ugelNombre}`;
      } else {
        const primarySection =
          selectedSectionFilter !== 'all'
            ? selectedSectionFilter
            : getPropuestaSections(prop.changes)[0] || 'foda';
        gKey = `sec_${primarySection}`;
        gTitle = SECTION_META_MAP[primarySection].label;
      }

      const existing = groupsMap.get(gKey) || {
        key: gKey,
        title: gTitle,
        subtitle: gSubtitle,
        items: [],
      };
      existing.items.push(prop);
      groupsMap.set(gKey, existing);
    });

    return Array.from(groupsMap.values());
  }, [filteredList, groupBy, selectedSectionFilter]);

  const pendientesCount = useMemo(
    () => propuestas.filter((p) => p.estado === 'pendiente').length,
    [propuestas]
  );

  const effectiveExpandedId = useMemo(() => {
    if (expandedId === '__none__') return null;
    if (expandedId && filteredList.some((x) => x.id === expandedId)) {
      return expandedId;
    }
    return tab === 'pendientes' ? filteredList[0]?.id ?? null : null;
  }, [expandedId, filteredList, tab]);

  // Cargar datos oficiales actuales del documento de la propuesta expandida si es distinto al activo
  useEffect(() => {
    if (!isOpen || !effectiveExpandedId) return;
    const target = propuestas.find((p) => p.id === effectiveExpandedId);
    if (!target) return;
    if (target.fodaDocId === currentFodaDocId) return;
    if (officialCacheByDoc[target.fodaDocId]) return;

    let cancelled = false;
    onLoadOfficialRowsForDoc(target.fodaDocId)
      .then((rows) => {
        if (!cancelled) {
          setOfficialCacheByDoc((prev) => ({ ...prev, [target.fodaDocId]: rows }));
        }
      })
      .catch(() => {
        // fallback al beforeText almacenado en la propuesta
      });
    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    effectiveExpandedId,
    propuestas,
    currentFodaDocId,
    officialCacheByDoc,
    onLoadOfficialRowsForDoc,
  ]);

  if (!isOpen) return null;

  const getSelectedIndicesForProp = (prop: FodaPropuesta): number[] => {
    const stored = selectedIndicesByProp[prop.id];
    if (stored) return stored;
    return prop.changes.map((_, i) => i);
  };

  const toggleChangeSelection = (prop: FodaPropuesta, idx: number) => {
    const current = getSelectedIndicesForProp(prop);
    const next = current.includes(idx)
      ? current.filter((i) => i !== idx)
      : [...current, idx].sort((a, b) => a - b);
    setSelectedIndicesByProp((prev) => ({ ...prev, [prop.id]: next }));
  };

  const handleConfirmApprove = async (prop: FodaPropuesta) => {
    if (processingId) return;
    const selected = getSelectedIndicesForProp(prop);
    if (selected.length === 0) return;
    const isPartial = selected.length < prop.changes.length;
    setProcessingId(prop.id);
    try {
      const ok = await onApprove(prop, isPartial ? selected : undefined);
      if (ok) {
        setRejectingId(null);
        setMotivoRechazo('');
      }
    } finally {
      setProcessingId(null);
    }
  };

  const handleConfirmReject = async (prop: FodaPropuesta) => {
    if (processingId) return;
    setProcessingId(prop.id);
    try {
      const ok = await onReject(prop, motivoRechazo.trim() || undefined);
      if (ok) {
        setRejectingId(null);
        setMotivoRechazo('');
      }
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="revision-drep-modal-title"
      className="fixed inset-0 z-[55000] flex items-center justify-center p-4 bg-slate-900/55 backdrop-blur-sm"
    >
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden">
        {/* Cabecera */}
        <div className="px-6 py-4 bg-gradient-to-r from-teal-700 to-emerald-700 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <MdCompareArrows className="text-xl" />
            </div>
            <div className="min-w-0">
              <h2
                id="revision-drep-modal-title"
                className="text-lg sm:text-xl font-extrabold tracking-tight"
              >
                Revisión de Cambios de Especialistas (DREP)
              </h2>
              <p className="text-xs sm:text-sm text-teal-50/90">
                Organizado por UGEL, sección de matriz y especialista, con detección de conflictos en misma celda y selección parcial.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={!!processingId}
            aria-label="Cerrar modal de revisión"
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors disabled:opacity-50"
          >
            <MdClose className="text-xl" />
          </button>
        </div>

        {/* Controles principales, búsqueda y agrupación */}
        <div className="px-5 sm:px-6 py-3 bg-slate-50 border-b border-slate-200 space-y-2.5 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center gap-1.5 p-1 rounded-xl bg-white border border-slate-200">
              <button
                type="button"
                onClick={() => setTab('pendientes')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                  tab === 'pendientes'
                    ? 'bg-amber-500 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <RiTimeLine className="text-sm" />
                <span>Pendientes</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                    tab === 'pendientes'
                      ? 'bg-white/25 text-white'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {pendientesCount}
                </span>
              </button>
              <button
                type="button"
                onClick={() => setTab('revisadas')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-colors inline-flex items-center gap-1.5 ${
                  tab === 'revisadas'
                    ? 'bg-teal-600 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <RiCheckDoubleLine className="text-sm" />
                <span>Revisadas</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2 flex-1 justify-end min-w-[240px]">
              <div className="relative flex-1 max-w-xs min-w-[180px]">
                <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar especialista, DNI, área o grado..."
                  aria-label="Buscar solicitudes de cambio"
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                />
              </div>

              {ugelFilterOptions.length > 0 && (
                <select
                  id="revision-ugel-filter"
                  aria-label="Filtrar por UGEL"
                  value={selectedUgelFilter}
                  onChange={(e) => setSelectedUgelFilter(e.target.value)}
                  className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
                >
                  <option value="all">Todas las UGELs ({ugelFilterOptions.length})</option>
                  {ugelFilterOptions.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.nombre}
                    </option>
                  ))}
                </select>
              )}

              <select
                aria-label="Agrupar solicitudes por"
                value={groupBy}
                onChange={(e) => setGroupBy(e.target.value as GroupByMode)}
                className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
              >
                <option value="ugel">Agrupar: Por UGEL</option>
                <option value="seccion">Agrupar: Por Sección</option>
                <option value="especialista">Agrupar: Por Especialista</option>
              </select>
            </div>
          </div>

          {/* Chips de filtro rápido por Sección / Matriz */}
          <div
            role="group"
            aria-label="Filtrar por bloque de la matriz"
            className="flex flex-wrap items-center gap-1.5"
          >
            <button
              type="button"
              onClick={() => setSelectedSectionFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors ${
                selectedSectionFilter === 'all'
                  ? 'bg-slate-800 text-white border-slate-800'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              Todas ({baseListByTabAndUgel.length})
            </button>
            {SECTION_ORDER.map((secKey) => {
              const meta = SECTION_META_MAP[secKey];
              const count = sectionCounts[secKey];
              const isSelected = selectedSectionFilter === secKey;
              return (
                <button
                  key={secKey}
                  type="button"
                  onClick={() =>
                    setSelectedSectionFilter(isSelected ? 'all' : secKey)
                  }
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-colors inline-flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-teal-700 text-white border-teal-700 shadow-2xs'
                      : count > 0
                        ? `${meta.badgeClass} hover:opacity-85`
                        : 'bg-white text-slate-400 border-slate-200'
                  }`}
                >
                  <span>{meta.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[11px] font-extrabold ${
                      isSelected ? 'bg-white/20 text-white' : 'bg-white/80 text-slate-700'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Contenido agrupado */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {loading ? (
            <div className="py-12 text-center text-slate-500 text-sm flex flex-col items-center gap-2">
              <RiLoader4Line className="text-2xl animate-spin text-teal-600" />
              <span>Cargando solicitudes de revisión...</span>
            </div>
          ) : groupedProposals.length === 0 ? (
            <div className="py-12 text-center max-w-md mx-auto">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                <RiFileList3Line className="text-2xl" />
              </div>
              <h3 className="text-base font-bold text-slate-800">
                {tab === 'pendientes'
                  ? 'No hay cambios pendientes con estos filtros'
                  : 'Aún no hay revisiones registradas'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1">
                {tab === 'pendientes'
                  ? 'Cuando un especialista envíe propuestas de objetivos o matrices, aparecerán aquí para su revisión.'
                  : 'Las propuestas aceptadas o descartadas aparecerán en este historial.'}
              </p>
            </div>
          ) : (
            groupedProposals.map((group) => {
              const isGroupCollapsed = Boolean(collapsedGroups[group.key]);
              return (
                <section key={group.key} className="space-y-3">
                  {/* Encabezado de grupo */}
                  <button
                    type="button"
                    onClick={() =>
                      setCollapsedGroups((prev) => ({
                        ...prev,
                        [group.key]: !prev[group.key],
                      }))
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200/70 border border-slate-200 flex items-center justify-between gap-3 text-left transition-colors"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      <span className="text-xs sm:text-sm font-extrabold text-slate-800">
                        {group.title}
                      </span>
                      {group.subtitle && (
                        <span className="text-xs text-slate-500">{group.subtitle}</span>
                      )}
                      <span className="px-2 py-0.5 rounded-full bg-white border border-slate-300 text-[11px] font-bold text-slate-700">
                        {group.items.length}{' '}
                        {group.items.length === 1 ? 'solicitud' : 'solicitudes'}
                      </span>
                    </div>
                    {isGroupCollapsed ? (
                      <MdExpandMore className="text-lg text-slate-600 shrink-0" />
                    ) : (
                      <MdExpandLess className="text-lg text-slate-600 shrink-0" />
                    )}
                  </button>

                  {!isGroupCollapsed && (
                    <div className="space-y-3">
                      {group.items.map((prop) => {
                        const isExpanded = effectiveExpandedId === prop.id;
                        const isRejecting = rejectingId === prop.id;
                        const isBusy = processingId === prop.id;
                        const badge = ESTADO_BADGE[prop.estado];
                        const liveRows =
                          prop.fodaDocId === currentFodaDocId
                            ? currentOfficialRows
                            : officialCacheByDoc[prop.fodaDocId];

                        const touchedSections = getPropuestaSections(prop.changes);
                        const uniqueRowLabels = Array.from(
                          new Set(prop.changes.map((c) => c.rowLabel).filter(Boolean))
                        );
                        const hasCellConflict =
                          prop.estado === 'pendiente' &&
                          prop.changes.some(
                            (chg) =>
                              (cellConflictsMap.get(getCellConflictKey(prop.fodaDocId, chg))
                                ?.length || 0) > 1
                          );

                        const selectedIndices = getSelectedIndicesForProp(prop);
                        const selectedCount = selectedIndices.length;
                        const isPartial = selectedCount < prop.changes.length;

                        return (
                          <article
                            key={prop.id}
                            className={`rounded-2xl border bg-white shadow-xs overflow-hidden ${
                              hasCellConflict ? 'border-amber-300' : 'border-slate-200'
                            }`}
                          >
                            {/* Encabezado enriquecido de la solicitud */}
                            <div className="p-4 bg-slate-50/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                              <div className="space-y-2 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-teal-50 text-teal-800 border border-teal-200">
                                    <RiCompass3Line />
                                    {prop.ugelNombre || `UGEL ${prop.ugelId}`}
                                  </span>
                                  <span
                                    className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${badge.className}`}
                                  >
                                    {badge.label}
                                  </span>
                                  {hasCellConflict && (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-900 border border-amber-300">
                                      <MdWarningAmber className="text-sm" />
                                      Conflicto en celda
                                    </span>
                                  )}
                                  <span className="text-xs font-semibold text-slate-600">
                                    {prop.campanaNombre} ({prop.year})
                                  </span>
                                </div>

                                {/* Chips de secciones y áreas/grados afectados (visibles sin expandir) */}
                                <div className="flex flex-wrap items-center gap-1.5">
                                  {touchedSections.map((secKey) => {
                                    const meta = SECTION_META_MAP[secKey];
                                    return (
                                      <span
                                        key={`${prop.id}-sec-${secKey}`}
                                        className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${meta.badgeClass}`}
                                      >
                                        {meta.label}
                                      </span>
                                    );
                                  })}
                                  {uniqueRowLabels.slice(0, 3).map((rl) => (
                                    <span
                                      key={`${prop.id}-row-${rl}`}
                                      className="px-2 py-0.5 rounded-md text-[11px] font-semibold bg-white text-slate-700 border border-slate-200"
                                    >
                                      {rl}
                                    </span>
                                  ))}
                                  {uniqueRowLabels.length > 3 && (
                                    <span className="text-[11px] font-semibold text-slate-500">
                                      +{uniqueRowLabels.length - 3} filas más
                                    </span>
                                  )}
                                </div>

                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                                  <span className="inline-flex items-center gap-1 font-bold text-slate-800">
                                    <MdPerson className="text-slate-500" />
                                    {prop.autorNombre}
                                  </span>
                                  <span>
                                    <strong>DNI:</strong> {prop.autorDni}
                                  </span>
                                  <span className="inline-flex items-center gap-1">
                                    <RiCalendarLine className="text-slate-400" />
                                    <strong>Enviado:</strong>{' '}
                                    {formatAuditDateTime(prop.createdAtIso)}
                                  </span>
                                  <span className="text-teal-700 font-semibold">
                                    {prop.summary}
                                  </span>
                                </div>

                                {prop.estado !== 'pendiente' && (
                                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                                    <span>
                                      <strong>Revisado por:</strong>{' '}
                                      {prop.revisadoPorNombre || 'DREP'} (
                                      {prop.revisadoPorDni || '—'}) el{' '}
                                      {formatAuditDateTime(prop.revisadoAtIso)}
                                    </span>
                                    {prop.motivoRechazo && (
                                      <span className="text-rose-700 font-medium">
                                        <strong>Motivo:</strong> {prop.motivoRechazo}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </div>

                              <div className="flex flex-wrap items-center gap-2 shrink-0">
                                {onNavigateToPropuesta && (
                                  <button
                                    type="button"
                                    onClick={() => onNavigateToPropuesta(prop)}
                                    className="min-h-[36px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors"
                                    title="Abrir esta UGEL en la matriz"
                                  >
                                    <MdOpenInNew className="text-sm" />
                                    <span>Ir a UGEL</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedId(isExpanded ? '__none__' : prop.id)
                                  }
                                  className="min-h-[36px] px-3 py-1.5 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-800 text-xs font-bold transition-colors"
                                >
                                  {isExpanded
                                    ? 'Ocultar detalle'
                                    : `Ver cambios (${prop.changes.length})`}
                                </button>
                              </div>
                            </div>

                            {/* Detalle de cambios comparados */}
                            {isExpanded && (
                              <div className="p-4 border-t border-slate-200 space-y-3">
                                {prop.estado === 'pendiente' && prop.changes.length > 1 && (
                                  <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs">
                                    <span className="font-semibold text-slate-700">
                                      Cambios seleccionados para publicar:{' '}
                                      <strong>
                                        {selectedCount} de {prop.changes.length}
                                      </strong>
                                    </span>
                                    <div className="flex items-center gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSelectedIndicesByProp((prev) => ({
                                            ...prev,
                                            [prop.id]: prop.changes.map((_, i) => i),
                                          }))
                                        }
                                        className="font-bold text-teal-700 hover:underline"
                                      >
                                        Seleccionar todos
                                      </button>
                                      <span className="text-slate-300">|</span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setSelectedIndicesByProp((prev) => ({
                                            ...prev,
                                            [prop.id]: [],
                                          }))
                                        }
                                        className="font-semibold text-slate-500 hover:underline"
                                      >
                                        Limpiar selección
                                      </button>
                                    </div>
                                  </div>
                                )}

                                <div className="space-y-2.5">
                                  {prop.changes.map((chg, idx) => {
                                    const currentOfficialVal = liveRows
                                      ? getValueAtPath(liveRows, chg.rowKey, chg.path)
                                      : chg.beforeText;
                                    const secKey = classifyChangeSection(chg.path || []);
                                    const secMeta = SECTION_META_MAP[secKey];
                                    const conflictKey = getCellConflictKey(
                                      prop.fodaDocId,
                                      chg
                                    );
                                    const competingProposals = (
                                      cellConflictsMap.get(conflictKey) || []
                                    ).filter((item) => item.propId !== prop.id);
                                    const isChecked = selectedIndices.includes(idx);

                                    return (
                                      <div
                                        key={`${prop.id}-chg-${idx}`}
                                        className={`rounded-xl border overflow-hidden transition-opacity ${
                                          prop.estado === 'pendiente' && !isChecked
                                            ? 'border-slate-200 opacity-55'
                                            : competingProposals.length > 0
                                              ? 'border-amber-300'
                                              : 'border-slate-200'
                                        }`}
                                      >
                                        <div className="px-3 py-2 bg-slate-100/80 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                                          <div className="flex items-center gap-2 min-w-0">
                                            {prop.estado === 'pendiente' && (
                                              <input
                                                type="checkbox"
                                                checked={isChecked}
                                                onChange={() =>
                                                  toggleChangeSelection(prop, idx)
                                                }
                                                aria-label={`Incluir cambio ${chg.fieldLabel} en ${chg.rowLabel}`}
                                                className="w-4 h-4 rounded border-slate-300 text-teal-600 focus:ring-teal-500 cursor-pointer shrink-0"
                                              />
                                            )}
                                            <span className="font-bold text-slate-800">
                                              {chg.rowLabel}
                                            </span>
                                            <span
                                              className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${secMeta.badgeClass}`}
                                            >
                                              {secMeta.label}
                                            </span>
                                          </div>
                                          <div className="flex items-center gap-2">
                                            <span className="px-2 py-0.5 rounded-md bg-white border border-slate-200 font-semibold text-slate-700">
                                              {chg.fieldLabel}
                                            </span>
                                            {onNavigateToChange && (
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  onNavigateToChange(prop, idx)
                                                }
                                                title="Ir directamente a esta celda en la matriz"
                                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-600 hover:bg-teal-700 text-white font-bold text-[11px] transition-colors shadow-xs"
                                              >
                                                <MdCenterFocusStrong className="text-sm" />
                                                <span>Ver en matriz</span>
                                              </button>
                                            )}
                                          </div>
                                        </div>

                                        {prop.estado === 'pendiente' &&
                                          competingProposals.length > 0 && (
                                            <div className="px-3 py-2 bg-amber-50 border-b border-amber-200 text-xs text-amber-950 space-y-1">
                                              <div className="font-bold flex items-center gap-1.5 text-amber-900">
                                                <MdWarningAmber className="text-base shrink-0" />
                                                <span>
                                                  Conflicto: otro especialista también envió cambio para esta misma celda:
                                                </span>
                                              </div>
                                              {competingProposals.map((comp, cIdx) => (
                                                <p
                                                  key={`${prop.id}-comp-${cIdx}`}
                                                  className="pl-5 text-[11px] text-amber-900"
                                                >
                                                  <strong>
                                                    {comp.autorNombre} (DNI {comp.autorDni}):
                                                  </strong>{' '}
                                                  {comp.afterText ? (
                                                    <span className="italic">
                                                      &quot;{comp.afterText.slice(0, 140)}
                                                      {comp.afterText.length > 140 ? '…' : ''}
                                                      &quot;
                                                    </span>
                                                  ) : (
                                                    '(Vaciar contenido)'
                                                  )}
                                                </p>
                                              ))}
                                            </div>
                                          )}

                                        <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-200 text-xs">
                                          <div className="p-3 bg-slate-50/40">
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                                              Valor actual (Oficial)
                                            </div>
                                            <p className="whitespace-pre-wrap text-slate-700 leading-relaxed">
                                              {currentOfficialVal ? (
                                                currentOfficialVal
                                              ) : (
                                                <span className="italic text-slate-400">
                                                  Sin contenido
                                                </span>
                                              )}
                                            </p>
                                          </div>
                                          <div className="p-3 bg-emerald-50/35">
                                            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 mb-1">
                                              Cambio propuesto
                                            </div>
                                            <p className="whitespace-pre-wrap text-slate-900 font-medium leading-relaxed">
                                              {chg.afterText ? (
                                                chg.afterText
                                              ) : (
                                                <span className="italic text-rose-600">
                                                  (Vaciar / eliminar contenido)
                                                </span>
                                              )}
                                            </p>
                                          </div>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>

                                {prop.estado === 'pendiente' && (
                                  <div className="pt-2 border-t border-slate-100 space-y-3">
                                    {isRejecting ? (
                                      <div className="p-3.5 rounded-2xl bg-rose-50/60 border border-rose-200 space-y-2.5">
                                        <label
                                          htmlFor={`motivo-rechazo-${prop.id}`}
                                          className="block text-xs font-bold text-rose-900"
                                        >
                                          Motivo de rechazo / descarte (opcional)
                                        </label>
                                        <textarea
                                          id={`motivo-rechazo-${prop.id}`}
                                          rows={2}
                                          value={motivoRechazo}
                                          onChange={(e) =>
                                            setMotivoRechazo(e.target.value)
                                          }
                                          placeholder="Opcional: indica al especialista por qué se descarta el cambio..."
                                          className="w-full px-3 py-2 rounded-xl border border-rose-200 bg-white text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-rose-500"
                                        />
                                        <div className="flex flex-wrap items-center justify-end gap-2">
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => {
                                              setRejectingId(null);
                                              setMotivoRechazo('');
                                            }}
                                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold"
                                          >
                                            Cancelar
                                          </button>
                                          <button
                                            type="button"
                                            disabled={isBusy}
                                            onClick={() => handleConfirmReject(prop)}
                                            className="min-h-[38px] px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-50"
                                          >
                                            {isBusy ? (
                                              <RiLoader4Line className="animate-spin text-sm" />
                                            ) : (
                                              <RiCloseCircleLine className="text-sm" />
                                            )}
                                            <span>Confirmar descarte</span>
                                          </button>
                                        </div>
                                      </div>
                                    ) : (
                                      <div className="flex flex-wrap items-center justify-end gap-2.5">
                                        <button
                                          type="button"
                                          disabled={!!processingId}
                                          onClick={() => {
                                            setRejectingId(prop.id);
                                            setMotivoRechazo('');
                                          }}
                                          className="min-h-[40px] px-4 py-2 rounded-xl border border-rose-300 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold inline-flex items-center gap-1.5 transition-colors disabled:opacity-50"
                                        >
                                          <RiCloseCircleLine className="text-base" />
                                          <span>Rechazar y descartar</span>
                                        </button>
                                        <button
                                          type="button"
                                          disabled={
                                            !!processingId || selectedCount === 0
                                          }
                                          onClick={() => handleConfirmApprove(prop)}
                                          className="min-h-[40px] px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors disabled:opacity-50"
                                        >
                                          {isBusy ? (
                                            <RiLoader4Line className="animate-spin text-base" />
                                          ) : (
                                            <MdCheck className="text-base" />
                                          )}
                                          <span>
                                            {isBusy
                                              ? 'Publicando...'
                                              : isPartial
                                                ? `Aceptar seleccionados (${selectedCount} de ${prop.changes.length})`
                                                : 'Aceptar y publicar'}
                                          </span>
                                        </button>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}
                          </article>
                        );
                      })}
                    </div>
                  )}
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
