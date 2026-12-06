import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  MdClose,
  MdAdd,
  MdDeleteOutline,
  MdCheck,
  MdEdit,
  MdAssignmentTurnedIn,
  MdSearch,
  MdWarningAmber,
  MdArrowBack,
  MdInfoOutline,
  MdTrackChanges,
} from 'react-icons/md';
import { RiLoader4Line } from 'react-icons/ri';
import {
  useCategoriasHabilidadesConfig,
  PALETA_CATEGORIAS_HABILIDADES,
  validarEsquemaCategoriasHabilidades,
  EvaluacionConConteoPreguntas,
} from '@/features/hooks/useCategoriasHabilidadesConfig';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import type {
  CategoriaHabilidadRango,
  EsquemaCategoriasHabilidades,
} from '@/features/types/types';

export interface ConfigurarCategoriasHabilidadesModalProps {
  showModal: boolean;
  handleClose: () => void;
}

type ModalViewMode = 'list_edit' | 'assign';

const createEmptyCategoria = (
  index: number,
  desde: number,
  hasta: number
): CategoriaHabilidadRango => ({
  id: `cat_${Date.now()}_${index}`,
  nombre: '',
  desde,
  hasta,
  color: PALETA_CATEGORIAS_HABILIDADES[index % PALETA_CATEGORIAS_HABILIDADES.length],
});

const createBlankEsquema = (): EsquemaCategoriasHabilidades => ({
  id: `esq_${Date.now()}`,
  nombre: '',
  totalPreguntas: 25,
  categorias: [
    createEmptyCategoria(0, 1, 5),
    createEmptyCategoria(1, 6, 15),
    createEmptyCategoria(2, 16, 25),
  ],
});

export const ConfigurarCategoriasHabilidadesModal: React.FC<
  ConfigurarCategoriasHabilidadesModalProps
> = ({ showModal, handleClose }) => {
  const [container, setContainer] = useState<Element | null>(null);
  const { currentUserData } = useGlobalContext();
  const {
    esquemas,
    loading,
    isSaving,
    guardarEsquema,
    eliminarEsquema,
    cargarEvaluacionesConConteo,
    asignarEsquemaAEvaluaciones,
  } = useCategoriasHabilidadesConfig();

  const [viewMode, setViewMode] = useState<ModalViewMode>('list_edit');
  const [selectedEsquemaId, setSelectedEsquemaId] = useState<string | null>(null);
  const [draftEsquema, setDraftEsquema] = useState<EsquemaCategoriasHabilidades>(() =>
    createBlankEsquema()
  );
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);
  const [errorValidacion, setErrorValidacion] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Estado de evaluaciones para asignación manual
  const [evaluacionesConConteo, setEvaluacionesConConteo] = useState<
    EvaluacionConConteoPreguntas[]
  >([]);
  const [loadingEvals, setLoadingEvals] = useState<boolean>(false);
  const [evalsLoadedOnce, setEvalsLoadedOnce] = useState<boolean>(false);
  const [selectedEvalIds, setSelectedEvalIds] = useState<string[]>([]);
  const [evalSearch, setEvalSearch] = useState<string>('');
  const [showAllQuestionCounts, setShowAllQuestionCounts] = useState<boolean>(false);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setContainer(document.getElementById('portal-modal') || document.body);
  }, []);

  // Cargar conteo de preguntas de evaluaciones cuando se abre el modal
  useEffect(() => {
    if (!showModal) return;
    let active = true;
    const fetchEvals = async () => {
      setLoadingEvals(true);
      try {
        const list = await cargarEvaluacionesConConteo();
        if (active) {
          setEvaluacionesConConteo(list);
          setEvalsLoadedOnce(true);
        }
      } catch (err) {
        console.warn('Error cargando conteo de evaluaciones:', err);
      } finally {
        if (active) setLoadingEvals(false);
      }
    };
    fetchEvals();
    return () => {
      active = false;
    };
  }, [showModal, cargarEvaluacionesConConteo]);

  // Seleccionar primer esquema existente si no hay borrador activo
  useEffect(() => {
    if (!showModal || loading) return;
    if (!isCreatingNew && esquemas.length > 0 && !selectedEsquemaId) {
      const first = esquemas[0];
      setSelectedEsquemaId(first.id);
      setDraftEsquema(JSON.parse(JSON.stringify(first)));
      setErrorValidacion(null);
    } else if (!isCreatingNew && esquemas.length === 0 && !selectedEsquemaId) {
      setIsCreatingNew(true);
      setDraftEsquema(createBlankEsquema());
      setErrorValidacion(null);
    }
  }, [showModal, loading, esquemas, selectedEsquemaId, isCreatingNew]);

  // Atajo Escape
  useEffect(() => {
    if (!showModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        if (confirmDeleteId) {
          setConfirmDeleteId(null);
        } else {
          handleClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showModal, isSaving, confirmDeleteId, handleClose]);

  const conteoAsignacionesPorEsquema = useMemo(() => {
    const map: Record<string, EvaluacionConConteoPreguntas[]> = {};
    evaluacionesConConteo.forEach((ev) => {
      if (ev.categoriaHabilidadesId) {
        if (!map[ev.categoriaHabilidadesId]) map[ev.categoriaHabilidadesId] = [];
        map[ev.categoriaHabilidadesId].push(ev);
      }
    });
    return map;
  }, [evaluacionesConConteo]);

  const activeAssignEsquema = useMemo(
    () => esquemas.find((e) => e.id === selectedEsquemaId) || null,
    [esquemas, selectedEsquemaId]
  );

  // Filtrado de evaluaciones en la vista de asignación manual
  const filteredEvaluacionesForAssign = useMemo(() => {
    if (!activeAssignEsquema) return [];
    const q = evalSearch.trim().toLowerCase();
    return evaluacionesConConteo.filter((ev) => {
      if (!showAllQuestionCounts && ev.totalPreguntas !== activeAssignEsquema.totalPreguntas) {
        return false;
      }
      if (!q) return true;
      const hay = `${ev.nombre || ''} ${ev.añoDelExamen || ''} ${ev.grado || ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [evaluacionesConConteo, activeAssignEsquema, evalSearch, showAllQuestionCounts]);

  const compatiblesCount = useMemo(() => {
    if (!activeAssignEsquema) return 0;
    return evaluacionesConConteo.filter(
      (ev) => ev.totalPreguntas === activeAssignEsquema.totalPreguntas
    ).length;
  }, [evaluacionesConConteo, activeAssignEsquema]);

  if (!showModal || !container) return null;

  const handleSelectEsquema = (esq: EsquemaCategoriasHabilidades) => {
    setIsCreatingNew(false);
    setSelectedEsquemaId(esq.id);
    setDraftEsquema(JSON.parse(JSON.stringify(esq)));
    setErrorValidacion(null);
    setConfirmDeleteId(null);
    setViewMode('list_edit');
  };

  const handleStartNew = () => {
    setIsCreatingNew(true);
    setSelectedEsquemaId(null);
    setDraftEsquema(createBlankEsquema());
    setErrorValidacion(null);
    setConfirmDeleteId(null);
    setViewMode('list_edit');
    setTimeout(() => nameInputRef.current?.focus(), 60);
  };

  const handleOpenAssign = (esq: EsquemaCategoriasHabilidades) => {
    setIsCreatingNew(false);
    setSelectedEsquemaId(esq.id);
    setDraftEsquema(JSON.parse(JSON.stringify(esq)));
    setErrorValidacion(null);
    setConfirmDeleteId(null);
    setEvalSearch('');
    setShowAllQuestionCounts(false);
    const actualmenteAsignadas = evaluacionesConConteo
      .filter((ev) => ev.categoriaHabilidadesId === esq.id)
      .map((ev) => ev.id);
    setSelectedEvalIds(actualmenteAsignadas);
    setViewMode('assign');
  };

  const handleUpdateCategoria = (
    idx: number,
    patch: Partial<CategoriaHabilidadRango>
  ) => {
    setErrorValidacion(null);
    setDraftEsquema((prev) => {
      const nextCats = [...prev.categorias];
      nextCats[idx] = { ...nextCats[idx], ...patch };
      return { ...prev, categorias: nextCats };
    });
  };

  const handleAddCategoria = () => {
    setErrorValidacion(null);
    setDraftEsquema((prev) => {
      const total = Math.max(1, Number(prev.totalPreguntas) || 1);
      const last = prev.categorias[prev.categorias.length - 1];
      const nextDesde = last ? Math.min(total, Math.max(1, last.hasta + 1)) : 1;
      const nextHasta = total;
      const nueva = createEmptyCategoria(prev.categorias.length, nextDesde, nextHasta);
      return {
        ...prev,
        categorias: [...prev.categorias, nueva],
      };
    });
  };

  const handleDeleteCategoria = (idx: number) => {
    if (draftEsquema.categorias.length <= 1) return;
    setErrorValidacion(null);
    setDraftEsquema((prev) => ({
      ...prev,
      categorias: prev.categorias.filter((_, i) => i !== idx),
    }));
  };

  const handleSaveEsquema = async (e: React.FormEvent) => {
    e.preventDefault();
    const valid = validarEsquemaCategoriasHabilidades(draftEsquema);
    if (!valid.valido) {
      setErrorValidacion(valid.error || 'Verifica los campos del esquema.');
      return;
    }

    const updatedBy = currentUserData?.dni || currentUserData?.nombresApellidos;
    const res = await guardarEsquema(draftEsquema, updatedBy);
    if (!res.ok) {
      setErrorValidacion(res.error || 'No se pudo guardar el esquema.');
      return;
    }

    setErrorValidacion(null);
    setIsCreatingNew(false);
    if (res.esquema) {
      setSelectedEsquemaId(res.esquema.id);
      setDraftEsquema(JSON.parse(JSON.stringify(res.esquema)));
    }
  };

  const handleConfirmDelete = async (esqId: string) => {
    const asignadasIds = (conteoAsignacionesPorEsquema[esqId] || []).map((ev) => ev.id);
    const ok = await eliminarEsquema(
      esqId,
      asignadasIds,
      currentUserData?.dni || currentUserData?.nombresApellidos
    );
    if (ok) {
      setEvaluacionesConConteo((prev) =>
        prev.map((ev) =>
          ev.categoriaHabilidadesId === esqId ? { ...ev, categoriaHabilidadesId: null } : ev
        )
      );
      setConfirmDeleteId(null);
      if (selectedEsquemaId === esqId) {
        setSelectedEsquemaId(null);
        setIsCreatingNew(false);
      }
    }
  };

  const handleToggleEvalSelection = (evalId: string) => {
    setSelectedEvalIds((prev) =>
      prev.includes(evalId) ? prev.filter((id) => id !== evalId) : [...prev, evalId]
    );
  };

  const handleSaveAssignment = async () => {
    if (!activeAssignEsquema) return;
    const res = await asignarEsquemaAEvaluaciones(
      activeAssignEsquema.id,
      selectedEvalIds,
      evaluacionesConConteo
    );
    if (res.ok) {
      const selectedSet = new Set(selectedEvalIds);
      setEvaluacionesConConteo((prev) =>
        prev.map((ev) => {
          if (selectedSet.has(ev.id)) {
            return { ...ev, categoriaHabilidadesId: activeAssignEsquema.id };
          }
          if (ev.categoriaHabilidadesId === activeAssignEsquema.id) {
            return { ...ev, categoriaHabilidadesId: null };
          }
          return ev;
        })
      );
      setViewMode('list_edit');
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-categorias-habilidades-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-5xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Cabecera */}
        <div className="px-5 py-4 sm:px-6 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm">
              <MdTrackChanges className="text-xl" />
            </div>
            <div className="min-w-0">
              <h2
                id="modal-categorias-habilidades-title"
                className="text-lg sm:text-xl font-bold text-slate-800 truncate"
              >
                Categorías de Habilidades (Diana Polar)
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 truncate">
                Crea esquemas de categorías por cantidad de preguntas y asígnalos manualmente a las evaluaciones compatibles.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => !isSaving && handleClose()}
            disabled={isSaving}
            aria-label="Cerrar modal"
            title="Cerrar"
            className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-200/70 transition-colors cursor-pointer disabled:opacity-50 min-h-[40px] min-w-[40px] flex items-center justify-center"
          >
            <MdClose className="text-xl" />
          </button>
        </div>

        {/* Cuerpo */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Columna izquierda: Lista de esquemas independientes */}
          <aside className="lg:col-span-4 p-4 sm:p-5 bg-slate-50/40 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Esquemas configurados ({esquemas.length})
              </h3>
              <button
                type="button"
                onClick={handleStartNew}
                disabled={isSaving}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 transition-colors cursor-pointer disabled:opacity-50 shadow-xs"
              >
                <MdAdd className="text-base" />
                <span>Nuevo</span>
              </button>
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-10 text-slate-400 text-sm gap-2">
                <RiLoader4Line className="animate-spin text-lg text-blue-600" />
                <span>Cargando esquemas...</span>
              </div>
            ) : esquemas.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center">
                <p className="text-sm font-semibold text-slate-700">Sin esquemas aún</p>
                <p className="text-xs text-slate-500 mt-1">
                  Crea tu primer esquema (ej. 25 preguntas para evaluación progresiva) en el panel derecho.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[52vh] overflow-y-auto pr-1">
                {esquemas.map((esq) => {
                  const isActive = !isCreatingNew && selectedEsquemaId === esq.id;
                  const asignadas = conteoAsignacionesPorEsquema[esq.id]?.length || 0;

                  return (
                    <div
                      key={esq.id}
                      className={`rounded-xl border p-3.5 transition-all bg-white ${
                        isActive
                          ? 'border-blue-500 ring-2 ring-blue-500/15 shadow-sm'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleSelectEsquema(esq)}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <div className="font-semibold text-sm text-slate-800 truncate">
                            {esq.nombre}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                              {esq.totalPreguntas} preg.
                            </span>
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600">
                              {esq.categorias.length} cat.
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium ${
                                asignadas > 0
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-slate-100 text-slate-500'
                              }`}
                            >
                              {asignadas} asig.
                            </span>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSelectEsquema(esq)}
                            aria-label={`Editar ${esq.nombre}`}
                            title="Editar esquema"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          >
                            <MdEdit className="text-base" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(esq.id)}
                            aria-label={`Eliminar ${esq.nombre}`}
                            title="Eliminar esquema"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <MdDeleteOutline className="text-base" />
                          </button>
                        </div>
                      </div>

                      {/* Barra mini de categorías */}
                      <div className="mt-2.5 flex h-2 rounded-full overflow-hidden bg-slate-100">
                        {esq.categorias.map((c) => {
                          const span = Math.max(1, c.hasta - c.desde + 1);
                          const widthPct = (span / Math.max(1, esq.totalPreguntas)) * 100;
                          return (
                            <div
                              key={c.id}
                              style={{ width: `${widthPct}%`, backgroundColor: c.color }}
                              title={`${c.nombre}: P${c.desde}–P${c.hasta}`}
                            />
                          );
                        })}
                      </div>

                      {/* Botón rápido de asignación manual */}
                      <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenAssign(esq)}
                          className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200/80 transition-colors cursor-pointer"
                        >
                          <MdAssignmentTurnedIn className="text-sm" />
                          <span>Asignar a evaluaciones ({asignadas})</span>
                        </button>
                      </div>

                      {confirmDeleteId === esq.id && (
                        <div className="mt-2.5 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-2">
                          <p className="font-medium">
                            ¿Eliminar este esquema?
                            {asignadas > 0 &&
                              ` Se desvinculará de ${asignadas} evaluación(es).`}
                          </p>
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1 rounded-md bg-white border border-slate-300 text-slate-700 font-medium cursor-pointer"
                            >
                              Cancelar
                            </button>
                            <button
                              type="button"
                              disabled={isSaving}
                              onClick={() => handleConfirmDelete(esq.id)}
                              className="px-2.5 py-1 rounded-md bg-rose-600 text-white font-semibold hover:bg-rose-700 cursor-pointer disabled:opacity-50"
                            >
                              Eliminar
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </aside>

          {/* Columna derecha: Editor de esquema O Asignación manual */}
          <section className="lg:col-span-8 p-4 sm:p-6">
            {viewMode === 'assign' && activeAssignEsquema ? (
              <div className="flex flex-col gap-4 h-full">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200">
                  <div>
                    <button
                      type="button"
                      onClick={() => setViewMode('list_edit')}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-blue-600 mb-1 cursor-pointer"
                    >
                      <MdArrowBack />
                      <span>Volver a edición del esquema</span>
                    </button>
                    <h3 className="text-base sm:text-lg font-bold text-slate-800">
                      Asignar manualmente: {activeAssignEsquema.nombre}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Mostrando evaluaciones con exactamente{' '}
                      <strong className="text-slate-700">
                        {activeAssignEsquema.totalPreguntas} preguntas
                      </strong>{' '}
                      ({compatiblesCount} compatible{compatiblesCount === 1 ? '' : 's'}).
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {selectedEvalIds.length} seleccionada{selectedEvalIds.length === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>

                {/* Buscador y acciones rápidas */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="relative flex-1">
                    <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-lg" />
                    <input
                      type="text"
                      value={evalSearch}
                      onChange={(e) => setEvalSearch(e.target.value)}
                      placeholder="Buscar evaluación por nombre, año o grado..."
                      className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const compatIds = filteredEvaluacionesForAssign
                          .filter((ev) => ev.totalPreguntas === activeAssignEsquema.totalPreguntas)
                          .map((ev) => ev.id);
                        setSelectedEvalIds((prev) => Array.from(new Set([...prev, ...compatIds])));
                      }}
                      className="px-3 py-2 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 cursor-pointer whitespace-nowrap"
                    >
                      Marcar visibles
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedEvalIds([])}
                      className="px-3 py-2 rounded-lg text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 border border-slate-200 cursor-pointer whitespace-nowrap"
                    >
                      Limpiar
                    </button>
                  </div>
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={showAllQuestionCounts}
                    onChange={(e) => setShowAllQuestionCounts(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>
                    Mostrar también evaluaciones con distinta cantidad de preguntas (solo referencia, no compatibles)
                  </span>
                </label>

                {/* Listado de evaluaciones */}
                {loadingEvals && !evalsLoadedOnce ? (
                  <div className="flex items-center justify-center py-12 text-slate-500 text-sm gap-2">
                    <RiLoader4Line className="animate-spin text-xl text-blue-600" />
                    <span>Consultando cantidad de preguntas por evaluación...</span>
                  </div>
                ) : filteredEvaluacionesForAssign.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-8 text-center">
                    <p className="text-sm font-semibold text-slate-700">
                      No hay evaluaciones compatibles de {activeAssignEsquema.totalPreguntas} preguntas
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Verifica el total de preguntas configurado en este esquema o ajusta el término de búsqueda.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[38vh] overflow-y-auto pr-1">
                    {filteredEvaluacionesForAssign.map((ev) => {
                      const esCompatible =
                        ev.totalPreguntas === activeAssignEsquema.totalPreguntas;
                      const isChecked = selectedEvalIds.includes(ev.id);
                      const otroEsquema =
                        ev.categoriaHabilidadesId &&
                        ev.categoriaHabilidadesId !== activeAssignEsquema.id
                          ? esquemas.find((e) => e.id === ev.categoriaHabilidadesId)
                          : null;

                      return (
                        <label
                          key={ev.id}
                          className={`flex items-center justify-between gap-3 p-3 rounded-xl border transition-all ${
                            !esCompatible
                              ? 'bg-slate-50 border-slate-200 opacity-60 cursor-not-allowed'
                              : isChecked
                                ? 'bg-blue-50/60 border-blue-400 cursor-pointer'
                                : 'bg-white border-slate-200 hover:border-slate-300 cursor-pointer'
                          }`}
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <input
                              type="checkbox"
                              disabled={!esCompatible || isSaving}
                              checked={isChecked}
                              onChange={() => esCompatible && handleToggleEvalSelection(ev.id)}
                              className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500 shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="text-sm font-semibold text-slate-800 truncate">
                                {ev.nombre || 'Evaluación sin nombre'}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 mt-0.5">
                                {ev.añoDelExamen && <span>Año {ev.añoDelExamen}</span>}
                                {ev.grado !== undefined && <span>• Grado {ev.grado}°</span>}
                                <span>• {ev.totalPreguntas} preguntas</span>
                                {otroEsquema && (
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 font-medium">
                                    <MdWarningAmber className="text-xs" />
                                    Actual: {otroEsquema.nombre}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <span
                            className={`px-2 py-0.5 rounded-md text-xs font-semibold shrink-0 ${
                              esCompatible
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {esCompatible ? 'Compatible' : `${ev.totalPreguntas} preg.`}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}

                <div className="mt-auto pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={() => setViewMode('list_edit')}
                    className="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 cursor-pointer disabled:opacity-50 min-h-[42px]"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={isSaving || loadingEvals}
                    onClick={handleSaveAssignment}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm cursor-pointer disabled:opacity-50 min-h-[42px]"
                  >
                    {isSaving ? (
                      <>
                        <RiLoader4Line className="animate-spin text-base" />
                        <span>Guardando asignación...</span>
                      </>
                    ) : (
                      <>
                        <MdCheck className="text-base" />
                        <span>Guardar asignación</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSaveEsquema} className="flex flex-col gap-5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                  <div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-800">
                      {isCreatingNew
                        ? 'Nuevo esquema de categorías'
                        : `Editando: ${draftEsquema.nombre || 'Esquema'}`}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500">
                      Define rangos contiguos desde la pregunta 1 hasta el total de preguntas (ej. 1–3, 4–11, 12–25).
                    </p>
                  </div>
                  {!isCreatingNew && selectedEsquemaId && (
                    <button
                      type="button"
                      onClick={() => {
                        const found = esquemas.find((e) => e.id === selectedEsquemaId);
                        if (found) handleOpenAssign(found);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 cursor-pointer"
                    >
                      <MdAssignmentTurnedIn className="text-base" />
                      <span>Asignar manualmente</span>
                    </button>
                  )}
                </div>

                {/* Datos básicos del esquema */}
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                  <div className="sm:col-span-8">
                    <label
                      htmlFor="esquema-nombre"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                    >
                      Nombre del esquema
                    </label>
                    <input
                      ref={nameInputRef}
                      id="esquema-nombre"
                      type="text"
                      value={draftEsquema.nombre}
                      onChange={(e) => {
                        setErrorValidacion(null);
                        setDraftEsquema((prev) => ({ ...prev, nombre: e.target.value }));
                      }}
                      placeholder="Ej. Evaluación Progresiva LEE (25 preguntas)"
                      className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                    />
                  </div>
                  <div className="sm:col-span-4">
                    <label
                      htmlFor="esquema-total-preguntas"
                      className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                    >
                      Total de preguntas
                    </label>
                    <input
                      id="esquema-total-preguntas"
                      type="number"
                      min={1}
                      max={300}
                      value={draftEsquema.totalPreguntas}
                      onChange={(e) => {
                        setErrorValidacion(null);
                        const val = parseInt(e.target.value, 10);
                        setDraftEsquema((prev) => ({
                          ...prev,
                          totalPreguntas: Number.isNaN(val) ? 0 : val,
                        }));
                      }}
                      className="w-full px-3.5 py-2.5 text-sm font-semibold rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Vista previa proporcional de rangos */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                  <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                    <span className="font-semibold flex items-center gap-1.5">
                      <MdInfoOutline className="text-blue-600 text-sm" />
                      Vista previa del anillo de categorías
                    </span>
                    <span className="font-mono text-slate-500">
                      P1 → P{draftEsquema.totalPreguntas || 0}
                    </span>
                  </div>
                  <div className="flex h-6 rounded-lg overflow-hidden border border-slate-200 bg-white">
                    {draftEsquema.categorias.map((c) => {
                      const total = Math.max(1, draftEsquema.totalPreguntas || 1);
                      const span = Math.max(0, c.hasta - c.desde + 1);
                      const pct = Math.max(4, (span / total) * 100);
                      return (
                        <div
                          key={`preview-${c.id}`}
                          style={{ width: `${pct}%`, backgroundColor: c.color }}
                          className="flex items-center justify-center px-1.5 text-xs font-bold text-slate-900/90 border-r border-white/70 last:border-r-0 truncate"
                          title={`${c.nombre || 'Sin nombre'} (P${c.desde}–P${c.hasta})`}
                        >
                          <span className="truncate">
                            {c.nombre ? `${c.nombre} (${c.desde}-${c.hasta})` : `P${c.desde}-${c.hasta}`}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Lista editable de categorías */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                      Categorías y rangos de preguntas
                    </span>
                    <button
                      type="button"
                      onClick={handleAddCategoria}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 cursor-pointer"
                    >
                      <MdAdd className="text-base" />
                      <span>Agregar categoría</span>
                    </button>
                  </div>

                  <div className="space-y-2.5 max-h-[30vh] overflow-y-auto pr-1">
                    {draftEsquema.categorias.map((cat, idx) => (
                      <div
                        key={cat.id}
                        className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center p-3 rounded-xl border border-slate-200 bg-white"
                      >
                        <div className="sm:col-span-1 flex items-center gap-2">
                          <input
                            type="color"
                            value={cat.color}
                            onChange={(e) =>
                              handleUpdateCategoria(idx, { color: e.target.value })
                            }
                            aria-label={`Color de categoría ${idx + 1}`}
                            title="Color del sector en el anillo"
                            className="w-8 h-8 rounded-lg border border-slate-300 cursor-pointer p-0.5 bg-white"
                          />
                        </div>

                        <div className="sm:col-span-6">
                          <label className="sr-only">Nombre de categoría</label>
                          <input
                            type="text"
                            value={cat.nombre}
                            onChange={(e) =>
                              handleUpdateCategoria(idx, { nombre: e.target.value })
                            }
                            placeholder={`Nombre categoría #${idx + 1} (ej. Comprensión literal)`}
                            className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                          />
                        </div>

                        <div className="sm:col-span-2 flex items-center gap-1.5">
                          <span className="text-xs font-medium text-slate-500">De</span>
                          <input
                            type="number"
                            min={1}
                            max={draftEsquema.totalPreguntas || 300}
                            value={cat.desde}
                            onChange={(e) => {
                              const v = parseInt(e.target.value, 10);
                              handleUpdateCategoria(idx, { desde: Number.isNaN(v) ? 0 : v });
                            }}
                            aria-label={`Pregunta inicial categoría ${idx + 1}`}
                            className="w-full px-2.5 py-2 text-sm font-semibold rounded-lg border border-slate-300 text-center focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                          />
                        </div>

                        <div className="sm:col-span-2 flex items-center gap-1.5">
                          <span className="text-xs font-medium text-slate-500">a</span>
                          <input
                            type="number"
                            min={1}
                            max={draftEsquema.totalPreguntas || 300}
                            value={cat.hasta}
                            onChange={(e) => {
                              const v = parseInt(e.target.value, 10);
                              handleUpdateCategoria(idx, { hasta: Number.isNaN(v) ? 0 : v });
                            }}
                            aria-label={`Pregunta final categoría ${idx + 1}`}
                            className="w-full px-2.5 py-2 text-sm font-semibold rounded-lg border border-slate-300 text-center focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                          />
                        </div>

                        <div className="sm:col-span-1 flex justify-end">
                          <button
                            type="button"
                            disabled={draftEsquema.categorias.length <= 1}
                            onClick={() => handleDeleteCategoria(idx)}
                            aria-label={`Eliminar categoría ${idx + 1}`}
                            title="Quitar categoría"
                            className="p-2 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                          >
                            <MdDeleteOutline className="text-lg" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {errorValidacion && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs sm:text-sm font-medium flex items-start gap-2"
                  >
                    <MdWarningAmber className="text-lg shrink-0 mt-0.5" />
                    <span>{errorValidacion}</span>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                  <button
                    type="button"
                    disabled={isSaving}
                    onClick={handleClose}
                    className="px-4 py-2.5 rounded-lg text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 cursor-pointer disabled:opacity-50 min-h-[42px]"
                  >
                    Cerrar
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold text-white bg-blue-600 hover:bg-blue-700 shadow-sm cursor-pointer disabled:opacity-50 min-h-[42px]"
                  >
                    {isSaving ? (
                      <>
                        <RiLoader4Line className="animate-spin text-base" />
                        <span>Guardando...</span>
                      </>
                    ) : (
                      <>
                        <MdCheck className="text-base" />
                        <span>{isCreatingNew ? 'Crear esquema' : 'Guardar cambios'}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            )}
          </section>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, container);
};

export default ConfigurarCategoriasHabilidadesModal;
