import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import {
  MdClose,
  MdAdd,
  MdDeleteOutline,
  MdCheck,
  MdEdit,
  MdWarningAmber,
  MdInfoOutline,
  MdTrackChanges,
  MdPlaylistAdd,
  MdLabelOutline,
  MdSearch,
  MdContentCopy,
  MdPalette,
} from 'react-icons/md';
import { RiLoader4Line } from 'react-icons/ri';
import {
  useCategoriasHabilidadesConfig,
  DEFAULT_COLOR_NO_AUTONOMIA,
  PALETA_CATEGORIAS_HABILIDADES,
  validarEsquemaCategoriasHabilidades,
  buildEsquemaGradoAreaId,
  obtenerValoresCatalogoParaAreaClave,
  obtenerClavesCatalogoParaArea,
  resolverTituloCategoria,
} from '@/features/hooks/useCategoriasHabilidadesConfig';
import ValorCatalogoCombobox from './ValorCatalogoCombobox';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { useAgregarEvaluaciones } from '@/features/hooks/useAgregarEvaluaciones';
import {
  categoriaTransform,
  especialidad,
  getCategoriasParaGrado,
} from '@/fuctions/categorias';
import type {
  CategoriaHabilidadAtributo,
  CategoriaHabilidadRango,
  EsquemaCategoriasHabilidades,
} from '@/features/types/types';

export interface ConfigurarCategoriasHabilidadesModalProps {
  showModal: boolean;
  handleClose: () => void;
}

const formatGradoDisplay = (gradoNum?: number, originalName?: string): string => {
  if (gradoNum === undefined || gradoNum === null) return originalName || 'Sin grado';
  if (gradoNum === 12) return 'Inicial 3, 4 y 5 años';
  if (gradoNum >= 1 && gradoNum <= 6) return `${gradoNum}° Primaria`;
  if (gradoNum >= 7 && gradoNum <= 11) return `${gradoNum - 6}° Secundaria`;
  return originalName || `Grado ${gradoNum}`;
};

const createAtributo = (clave = '', valor = '', idx = 0): CategoriaHabilidadAtributo => ({
  id: `attr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${idx}`,
  clave,
  valor,
});

const createComunicacionAtributos = (): CategoriaHabilidadAtributo[] => [
  createAtributo('Tipo textual', '', 0),
  createAtributo('Género', '', 1),
  createAtributo('Formato', '', 2),
];

const createSoloValorAtributos = (): CategoriaHabilidadAtributo[] => [
  createAtributo('', '', 0),
];

const createEmptyCategoria = (
  index: number,
  desde: number,
  hasta: number,
  preset: 'comunicacion' | 'solo_valor' = 'comunicacion'
): CategoriaHabilidadRango => ({
  id: `cat_${Date.now()}_${Math.random().toString(36).slice(2, 6)}_${index}`,
  nombre: '',
  desde,
  hasta,
  color: PALETA_CATEGORIAS_HABILIDADES[index % PALETA_CATEGORIAS_HABILIDADES.length],
  atributos:
    preset === 'comunicacion' ? createComunicacionAtributos() : createSoloValorAtributos(),
});

const createBlankEsquema = (
  grado?: number,
  categoriaAreaId?: number,
  areaNombre?: string
): EsquemaCategoriasHabilidades => {
  const gNum = grado ?? 1;
  const aNum = categoriaAreaId ?? 1;
  const areaLabel = areaNombre ? areaNombre.toUpperCase() : '';
  const nombreSugerido = areaLabel
    ? `${formatGradoDisplay(gNum)} - ${areaLabel}`
    : formatGradoDisplay(gNum);

  return {
    id: buildEsquemaGradoAreaId(gNum, aNum),
    nombre: nombreSugerido,
    grado: gNum,
    categoriaAreaId: aNum,
    categorias: [createEmptyCategoria(0, 1, 5, 'comunicacion')],
  };
};

export const ConfigurarCategoriasHabilidadesModal: React.FC<
  ConfigurarCategoriasHabilidadesModalProps
> = ({ showModal, handleClose }) => {
  const [container, setContainer] = useState<Element | null>(null);
  const { currentUserData, grados = [], categorias = [], evaluaciones = [] } = useGlobalContext();
  const { getGrades, getCategories } = useAgregarEvaluaciones();
  const {
    esquemas,
    catalogosPorArea,
    colorNoAutonomia = DEFAULT_COLOR_NO_AUTONOMIA,
    paletaColores = PALETA_CATEGORIAS_HABILIDADES,
    loading,
    isSaving,
    guardarEsquema,
    guardarColorNoAutonomia,
    guardarPaletaColores,
    eliminarEsquema,
    agregarValorCatalogoArea,
    eliminarValorCatalogoArea,
  } = useCategoriasHabilidadesConfig();

  const [draftColorNoAutonomia, setDraftColorNoAutonomia] = useState<string>(colorNoAutonomia);
  useEffect(() => {
    setDraftColorNoAutonomia(colorNoAutonomia);
  }, [colorNoAutonomia]);

  const [draftPaleta, setDraftPaleta] = useState<string[]>(paletaColores);
  const [newPaletteColor, setNewPaletteColor] = useState<string>('#2563eb');
  useEffect(() => {
    if (Array.isArray(paletaColores) && paletaColores.length > 0) {
      setDraftPaleta(paletaColores);
    }
  }, [paletaColores]);

  const [selectedEsquemaId, setSelectedEsquemaId] = useState<string | null>(null);
  const [draftEsquema, setDraftEsquema] = useState<EsquemaCategoriasHabilidades>(() =>
    createBlankEsquema()
  );
  const [isCreatingNew, setIsCreatingNew] = useState<boolean>(false);
  const [errorValidacion, setErrorValidacion] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [listSearch, setListSearch] = useState<string>('');

  useEffect(() => {
    setContainer(document.getElementById('portal-modal') || document.body);
  }, []);

  // Garantizar que grados y áreas estén cargados cuando se abre desde Configuración
  useEffect(() => {
    if (!showModal) return;
    if (!Array.isArray(grados) || grados.length === 0) {
      getGrades();
    }
    if (!Array.isArray(categorias) || categorias.length === 0) {
      getCategories();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showModal]);

  const gradosOrdenados = useMemo(() => {
    const base =
      Array.isArray(grados) && grados.length > 0
        ? grados
        : [
            { grado: 12, nombre: 'Inicial 3, 4 y 5 años', nivel: 0 },
            { grado: 1, nombre: '1° Primaria', nivel: 1 },
            { grado: 2, nombre: '2° Primaria', nivel: 1 },
            { grado: 3, nombre: '3° Primaria', nivel: 1 },
            { grado: 4, nombre: '4° Primaria', nivel: 1 },
            { grado: 5, nombre: '5° Primaria', nivel: 1 },
            { grado: 6, nombre: '6° Primaria', nivel: 1 },
            { grado: 7, nombre: '1° Secundaria', nivel: 2 },
            { grado: 8, nombre: '2° Secundaria', nivel: 2 },
            { grado: 9, nombre: '3° Secundaria', nivel: 2 },
            { grado: 10, nombre: '4° Secundaria', nivel: 2 },
            { grado: 11, nombre: '5° Secundaria', nivel: 2 },
          ];
    return [...base].sort((a, b) => {
      const nA = Number(a.nivel ?? 1);
      const nB = Number(b.nivel ?? 1);
      if (nA !== nB) return nA - nB;
      return Number(a.grado ?? 0) - Number(b.grado ?? 0);
    });
  }, [grados]);

  const categoriasSource = useMemo(
    () => (Array.isArray(categorias) && categorias.length > 0 ? categorias : especialidad),
    [categorias]
  );

  const areasDisponiblesParaGrado = useMemo(() => {
    const targetGrado = draftEsquema.grado ?? gradosOrdenados[0]?.grado ?? 1;
    return getCategoriasParaGrado(targetGrado, categoriasSource, evaluaciones).sort((a, b) =>
      (a.categoria || '').localeCompare(b.categoria || '')
    );
  }, [draftEsquema.grado, gradosOrdenados, categoriasSource, evaluaciones]);

  // Seleccionar primer esquema existente si no hay borrador activo
  useEffect(() => {
    if (!showModal || loading) return;
    if (!isCreatingNew && esquemas.length > 0 && !selectedEsquemaId) {
      const first = esquemas[0];
      setSelectedEsquemaId(first.id);
      setDraftEsquema(JSON.parse(JSON.stringify(first)));
      setErrorValidacion(null);
    } else if (!isCreatingNew && esquemas.length === 0 && !selectedEsquemaId) {
      const defaultGrado = Number(gradosOrdenados[0]?.grado ?? 1);
      const defaultAreas = getCategoriasParaGrado(defaultGrado, categoriasSource, evaluaciones);
      const firstArea = defaultAreas[0];
      setIsCreatingNew(true);
      setDraftEsquema(
        createBlankEsquema(defaultGrado, firstArea?.id ?? 1, firstArea?.categoria)
      );
      setErrorValidacion(null);
    }
  }, [
    showModal,
    loading,
    esquemas,
    selectedEsquemaId,
    isCreatingNew,
    gradosOrdenados,
    categoriasSource,
    evaluaciones,
  ]);

  // Atajo Escape
  useEffect(() => {
    if (!showModal) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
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

  const filteredEsquemas = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    if (!q) return esquemas;
    return esquemas.filter((esq) => {
      const gradoText = formatGradoDisplay(esq.grado).toLowerCase();
      const areaText = categoriaTransform(esq.categoriaAreaId, categoriasSource).toLowerCase();
      const nombreText = (esq.nombre || '').toLowerCase();
      return gradoText.includes(q) || areaText.includes(q) || nombreText.includes(q);
    });
  }, [esquemas, listSearch, categoriasSource]);

  const existingDuplicateMatch = useMemo(() => {
    if (!draftEsquema.grado || !draftEsquema.categoriaAreaId) return null;
    const targetId = buildEsquemaGradoAreaId(draftEsquema.grado, draftEsquema.categoriaAreaId);
    if (!isCreatingNew && selectedEsquemaId === targetId) return null;
    return esquemas.find((e) => e.id === targetId) || null;
  }, [draftEsquema.grado, draftEsquema.categoriaAreaId, isCreatingNew, selectedEsquemaId, esquemas]);

  const maxPreviewPregunta = useMemo(() => {
    const maxHasta = Math.max(
      1,
      ...draftEsquema.categorias.map((c) => Number(c.hasta) || 1)
    );
    return maxHasta;
  }, [draftEsquema.categorias]);

  const clavesSugeridasArea = useMemo(
    () =>
      obtenerClavesCatalogoParaArea(
        catalogosPorArea,
        esquemas,
        draftEsquema.categoriaAreaId
      ),
    [catalogosPorArea, esquemas, draftEsquema.categoriaAreaId]
  );

  if (!showModal || !container) return null;

  const buildSuggestedName = (gradoNum?: number, areaId?: number): string => {
    if (!gradoNum) return '';
    const areaName = categoriaTransform(areaId, categoriasSource);
    const gLabel = formatGradoDisplay(gradoNum);
    return areaName && areaName !== '-' ? `${gLabel} - ${areaName.toUpperCase()}` : gLabel;
  };

  const handleSelectEsquema = (esq: EsquemaCategoriasHabilidades) => {
    setIsCreatingNew(false);
    setSelectedEsquemaId(esq.id);
    setDraftEsquema(JSON.parse(JSON.stringify(esq)));
    setErrorValidacion(null);
    setConfirmDeleteId(null);
  };

  const handleStartNew = () => {
    const defaultGrado = Number(gradosOrdenados[0]?.grado ?? 1);
    const defaultAreas = getCategoriasParaGrado(defaultGrado, categoriasSource, evaluaciones);
    const unusedArea =
      defaultAreas.find(
        (area) => !esquemas.some((e) => e.id === buildEsquemaGradoAreaId(defaultGrado, area.id))
      ) || defaultAreas[0];

    setIsCreatingNew(true);
    setSelectedEsquemaId(null);
    setDraftEsquema(
      createBlankEsquema(defaultGrado, unusedArea?.id ?? 1, unusedArea?.categoria)
    );
    setErrorValidacion(null);
    setConfirmDeleteId(null);
  };

  const handleChangeGrado = (newGradoNum: number) => {
    setErrorValidacion(null);
    const validAreas = getCategoriasParaGrado(newGradoNum, categoriasSource, evaluaciones);
    const stillValid = validAreas.some(
      (a) => Number(a.id) === Number(draftEsquema.categoriaAreaId)
    );
    const nextAreaId = stillValid
      ? Number(draftEsquema.categoriaAreaId)
      : Number(validAreas[0]?.id ?? 1);

    setDraftEsquema((prev) => {
      const oldSuggested = buildSuggestedName(prev.grado, prev.categoriaAreaId);
      const shouldUpdateNombre = !prev.nombre.trim() || prev.nombre.trim() === oldSuggested;
      return {
        ...prev,
        grado: newGradoNum,
        categoriaAreaId: nextAreaId,
        nombre: shouldUpdateNombre ? buildSuggestedName(newGradoNum, nextAreaId) : prev.nombre,
      };
    });
  };

  const handleChangeArea = (newAreaId: number) => {
    setErrorValidacion(null);
    setDraftEsquema((prev) => {
      const oldSuggested = buildSuggestedName(prev.grado, prev.categoriaAreaId);
      const shouldUpdateNombre = !prev.nombre.trim() || prev.nombre.trim() === oldSuggested;
      return {
        ...prev,
        categoriaAreaId: newAreaId,
        nombre: shouldUpdateNombre ? buildSuggestedName(prev.grado, newAreaId) : prev.nombre,
      };
    });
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

  const handleAddCategoria = (preset: 'comunicacion' | 'solo_valor' = 'solo_valor') => {
    setErrorValidacion(null);
    setDraftEsquema((prev) => {
      const last = prev.categorias[prev.categorias.length - 1];
      const nextDesde = last ? Math.max(1, (Number(last.hasta) || 0) + 1) : 1;
      const nextHasta = nextDesde + 4;
      const nueva = createEmptyCategoria(prev.categorias.length, nextDesde, nextHasta, preset);
      if (draftPaleta.length > 0) {
        nueva.color = draftPaleta[prev.categorias.length % draftPaleta.length];
      }
      return {
        ...prev,
        categorias: [...prev.categorias, nueva],
      };
    });
  };

  const handleAddColorToPalette = async () => {
    const normalized = newPaletteColor.trim().toLowerCase();
    if (!/^#[0-9a-f]{6}$/.test(normalized)) return;
    if (draftPaleta.some((c) => c.toLowerCase() === normalized)) return;
    const nextPaleta = [...draftPaleta, normalized];
    setDraftPaleta(nextPaleta);
    await guardarPaletaColores?.(nextPaleta, currentUserData?.email);
  };

  const handleRemoveColorFromPalette = async (colorToRemove: string) => {
    if (draftPaleta.length <= 1) return;
    const nextPaleta = draftPaleta.filter(
      (c) => c.toLowerCase() !== colorToRemove.toLowerCase()
    );
    if (nextPaleta.length === 0) return;
    setDraftPaleta(nextPaleta);
    await guardarPaletaColores?.(nextPaleta, currentUserData?.email);
  };

  const handleAplicarPaletaEnOrden = () => {
    if (draftPaleta.length === 0) return;
    setErrorValidacion(null);
    setDraftEsquema((prev) => ({
      ...prev,
      categorias: prev.categorias.map((c, idx) => ({
        ...c,
        color: draftPaleta[idx % draftPaleta.length],
      })),
    }));
  };

  const handleCopiarColoresDeEsquema = (sourceEsquemaId: string) => {
    if (!sourceEsquemaId) return;
    const source = esquemas.find((e) => e.id === sourceEsquemaId);
    if (!source || !source.categorias || source.categorias.length === 0) return;
    setErrorValidacion(null);
    setDraftEsquema((prev) => ({
      ...prev,
      categorias: prev.categorias.map((c, idx) => ({
        ...c,
        color: source.categorias[idx % source.categorias.length].color,
      })),
    }));
  };

  const handleCloneEsquema = (esq: EsquemaCategoriasHabilidades) => {
    setErrorValidacion(null);
    setConfirmDeleteId(null);
    setSelectedEsquemaId(null);
    setIsCreatingNew(true);
    const stamp = Date.now();
    setDraftEsquema({
      id: `esq_${stamp}`,
      nombre: '',
      grado: undefined,
      categoriaAreaId: esq.categoriaAreaId,
      categorias: (esq.categorias || []).map((c, idx) => ({
        ...c,
        id: `cat_${stamp}_${idx}`,
        atributos: (c.atributos || []).map((a, aIdx) => ({
          ...a,
          id: `attr_${stamp}_${idx}_${aIdx}`,
        })),
      })),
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

  const handleAddAtributo = (catIdx: number, claveDefault = '') => {
    setErrorValidacion(null);
    setDraftEsquema((prev) => {
      const nextCats = [...prev.categorias];
      const currentAttrs = nextCats[catIdx].atributos || [];
      nextCats[catIdx] = {
        ...nextCats[catIdx],
        atributos: [...currentAttrs, createAtributo(claveDefault, '', currentAttrs.length)],
      };
      return { ...prev, categorias: nextCats };
    });
  };

  const handleApplyComunicacionTemplate = (catIdx: number) => {
    setErrorValidacion(null);
    setDraftEsquema((prev) => {
      const nextCats = [...prev.categorias];
      nextCats[catIdx] = {
        ...nextCats[catIdx],
        atributos: createComunicacionAtributos(),
      };
      return { ...prev, categorias: nextCats };
    });
  };

  const handleUpdateAtributo = (
    catIdx: number,
    attrIdx: number,
    patch: Partial<CategoriaHabilidadAtributo>
  ) => {
    setErrorValidacion(null);
    setDraftEsquema((prev) => {
      const nextCats = [...prev.categorias];
      const nextAttrs = [...(nextCats[catIdx].atributos || [])];
      nextAttrs[attrIdx] = { ...nextAttrs[attrIdx], ...patch };
      nextCats[catIdx] = { ...nextCats[catIdx], atributos: nextAttrs };
      return { ...prev, categorias: nextCats };
    });
  };

  const handleDeleteAtributo = (catIdx: number, attrIdx: number) => {
    setErrorValidacion(null);
    setDraftEsquema((prev) => {
      const nextCats = [...prev.categorias];
      const nextAttrs = (nextCats[catIdx].atributos || []).filter((_, i) => i !== attrIdx);
      nextCats[catIdx] = { ...nextCats[catIdx], atributos: nextAttrs };
      return { ...prev, categorias: nextCats };
    });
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
    const ok = await eliminarEsquema(
      esqId,
      [],
      currentUserData?.dni || currentUserData?.nombresApellidos
    );
    if (ok) {
      setConfirmDeleteId(null);
      if (selectedEsquemaId === esqId) {
        setSelectedEsquemaId(null);
        setIsCreatingNew(false);
      }
    }
  };

  const modalContent = (
    <div
      className="fixed inset-0 z-[10050] bg-black/50 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4"
      style={{ zIndex: 10050 }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-categorias-habilidades-title"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-6xl max-h-[92vh] flex flex-col overflow-hidden">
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
                Categorías de Habilidades por Grado y Área
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 truncate">
                Configura rangos y propiedades flexibles (clave/valor o solo valor) editables en el tiempo.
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
          {/* Columna izquierda: Configuraciones existentes */}
          <aside className="lg:col-span-4 p-4 sm:p-5 bg-slate-50/40 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Configuraciones ({esquemas.length})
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

            {/* Selector global de color para habilidades que no lograron autonomía */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 space-y-2 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="input-color-no-autonomia"
                  className="text-[11px] font-bold text-slate-700"
                >
                  Color sin autonomía (anillo)
                </label>
                <span className="text-[10px] font-mono text-slate-400 uppercase">
                  {draftColorNoAutonomia}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <input
                    id="input-color-no-autonomia"
                    type="color"
                    value={draftColorNoAutonomia}
                    onChange={(e) => setDraftColorNoAutonomia(e.target.value)}
                    disabled={isSaving}
                    aria-label="Color para habilidades sin autonomía"
                    className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer p-0.5 bg-white"
                  />
                  {['#9f1414', '#b91c1c', '#64748b', '#9a3412'].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setDraftColorNoAutonomia(preset)}
                      disabled={isSaving}
                      title={`Usar color ${preset}`}
                      aria-label={`Preset color sin autonomía ${preset}`}
                      className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                        draftColorNoAutonomia.toLowerCase() === preset
                          ? 'border-slate-900 scale-110 ring-2 ring-slate-300'
                          : 'border-slate-200 hover:scale-105'
                      }`}
                      style={{ backgroundColor: preset }}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    guardarColorNoAutonomia?.(draftColorNoAutonomia, currentUserData?.email)
                  }
                  disabled={isSaving || draftColorNoAutonomia === colorNoAutonomia}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-[11px] font-semibold hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  Guardar color
                </button>
              </div>
              <p className="text-[10px] text-slate-400 leading-snug">
                Representa el porcentaje restante de habilidades que aún no alcanzan autonomía en el anillo.
              </p>
            </div>

            {/* Paleta reutilizable de colores para categorías */}
            <div
              data-testid="paleta-colores-panel"
              className="rounded-xl border border-slate-200 bg-white p-3 space-y-2.5 shadow-2xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700">
                  <MdPalette className="text-sm text-indigo-600" />
                  <span>Paleta de colores (categorías)</span>
                </span>
                <span className="text-[10px] font-semibold text-slate-400">
                  {draftPaleta.length} {draftPaleta.length === 1 ? 'color' : 'colores'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {draftPaleta.map((palColor, pIdx) => (
                  <div
                    key={`${palColor}-${pIdx}`}
                    className="relative group inline-flex items-center"
                  >
                    <span
                      className="w-6 h-6 rounded-full border border-slate-300 shadow-2xs inline-block"
                      style={{ backgroundColor: palColor }}
                      title={palColor.toUpperCase()}
                    />
                    {draftPaleta.length > 1 && (
                      <button
                        type="button"
                        onClick={() => handleRemoveColorFromPalette(palColor)}
                        disabled={isSaving}
                        aria-label={`Quitar color ${palColor} de la paleta`}
                        title="Quitar color de la paleta"
                        className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-slate-800 text-white text-[9px] leading-none flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity cursor-pointer"
                      >
                        ×
                      </button>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
                <div className="flex items-center gap-1.5 min-w-0">
                  <input
                    type="color"
                    value={newPaletteColor}
                    onChange={(e) => setNewPaletteColor(e.target.value)}
                    disabled={isSaving}
                    aria-label="Nuevo color para la paleta"
                    className="w-7 h-7 rounded-lg border border-slate-200 cursor-pointer p-0.5 bg-white shrink-0"
                  />
                  <span className="text-[10px] font-mono text-slate-500 uppercase">
                    {newPaletteColor}
                  </span>
                </div>
                <button
                  type="button"
                  data-testid="btn-agregar-color-paleta"
                  onClick={handleAddColorToPalette}
                  disabled={
                    isSaving ||
                    draftPaleta.some(
                      (c) => c.toLowerCase() === newPaletteColor.trim().toLowerCase()
                    )
                  }
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 text-white text-[11px] font-semibold hover:bg-indigo-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
                >
                  <MdAdd className="text-xs" />
                  <span>Agregar</span>
                </button>
              </div>
              <p className="text-[10px] text-slate-400 leading-snug">
                Crea tu paleta una sola vez y selecciónala con un clic en cada bloque o grado.
              </p>
            </div>

            {esquemas.length > 3 && (
              <div className="relative">
                <MdSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
                <input
                  type="text"
                  value={listSearch}
                  onChange={(e) => setListSearch(e.target.value)}
                  placeholder="Filtrar por grado o área..."
                  aria-label="Filtrar configuraciones"
                  className="w-full pl-9 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                />
              </div>
            )}

            {loading ? (
              <div className="flex items-center justify-center py-10 text-slate-400 text-sm gap-2">
                <RiLoader4Line className="animate-spin text-lg text-blue-600" />
                <span>Cargando configuraciones...</span>
              </div>
            ) : filteredEsquemas.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-5 text-center">
                <p className="text-sm font-semibold text-slate-700">
                  {esquemas.length === 0 ? 'Sin configuraciones aún' : 'Sin coincidencias'}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Selecciona un Grado y Área en el panel derecho para comenzar.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-[58vh] overflow-y-auto pr-1">
                {filteredEsquemas.map((esq) => {
                  const isActive = !isCreatingNew && selectedEsquemaId === esq.id;
                  const areaRaw = categoriaTransform(esq.categoriaAreaId, categoriasSource);
                  const areaUpper = areaRaw && areaRaw !== '-' ? areaRaw.toUpperCase() : null;
                  const esLegacy = esq.grado === undefined || esq.categoriaAreaId === undefined;
                  const maxHasta = Math.max(1, ...esq.categorias.map((c) => c.hasta || 1));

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
                            {esq.nombre || formatGradoDisplay(esq.grado)}
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                            {!esLegacy ? (
                              <>
                                <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200">
                                  {formatGradoDisplay(esq.grado)}
                                </span>
                                {areaUpper && (
                                  <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                                    {areaUpper}
                                  </span>
                                )}
                              </>
                            ) : (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                Esquema previo
                              </span>
                            )}
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-600">
                              {esq.categorias.length}{' '}
                              {esq.categorias.length === 1 ? 'bloque' : 'bloques'}
                            </span>
                          </div>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCloneEsquema(esq)}
                            aria-label={`Clonar ${esq.nombre}`}
                            title="Clonar configuración y colores para otro grado o área"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-indigo-50 transition-colors cursor-pointer"
                          >
                            <MdContentCopy className="text-base" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleSelectEsquema(esq)}
                            aria-label={`Editar ${esq.nombre}`}
                            title="Editar configuración"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          >
                            <MdEdit className="text-base" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(esq.id)}
                            aria-label={`Eliminar ${esq.nombre}`}
                            title="Eliminar configuración"
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                          >
                            <MdDeleteOutline className="text-base" />
                          </button>
                        </div>
                      </div>

                      {/* Barra mini de bloques */}
                      <div className="mt-2.5 flex h-2 rounded-full overflow-hidden bg-slate-100">
                        {esq.categorias.map((c) => {
                          const span = Math.max(1, c.hasta - c.desde + 1);
                          const widthPct = (span / maxHasta) * 100;
                          return (
                            <div
                              key={c.id}
                              style={{ width: `${widthPct}%`, backgroundColor: c.color }}
                              title={`${c.nombre}: P${c.desde}–P${c.hasta}`}
                            />
                          );
                        })}
                      </div>

                      {confirmDeleteId === esq.id && (
                        <div className="mt-2.5 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-2">
                          <p className="font-medium">¿Eliminar esta configuración?</p>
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

          {/* Columna derecha: Editor de Grado + Área + Bloques flexibles */}
          <section className="lg:col-span-8 p-4 sm:p-6">
            <form onSubmit={handleSaveEsquema} className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200">
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-800">
                    {isCreatingNew
                      ? 'Nueva configuración por Grado y Área'
                      : `Editando: ${draftEsquema.nombre || 'Configuración'}`}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-500">
                    Define libremente los rangos y sus propiedades. Se aplicará automáticamente a las evaluaciones de ese Grado y Área.
                  </p>
                </div>
              </div>

              {/* Selectores Grado, Área y Nombre */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5">
                <div className="sm:col-span-4">
                  <label
                    htmlFor="esquema-grado"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                  >
                    Grado
                  </label>
                  <select
                    id="esquema-grado"
                    value={draftEsquema.grado !== undefined ? String(draftEsquema.grado) : ''}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val) && val > 0) {
                        handleChangeGrado(val);
                      }
                    }}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  >
                    {draftEsquema.grado === undefined && (
                      <option value="">Seleccionar grado</option>
                    )}
                    {gradosOrdenados.map((g) => (
                      <option key={g.grado} value={String(g.grado)}>
                        {formatGradoDisplay(g.grado, g.nombre)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <label
                    htmlFor="esquema-area"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                  >
                    Área / Categoría
                  </label>
                  <select
                    id="esquema-area"
                    value={
                      draftEsquema.categoriaAreaId !== undefined
                        ? String(draftEsquema.categoriaAreaId)
                        : ''
                    }
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      if (!Number.isNaN(val) && val > 0) {
                        handleChangeArea(val);
                      }
                    }}
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  >
                    {draftEsquema.categoriaAreaId === undefined && (
                      <option value="">Seleccionar área</option>
                    )}
                    {areasDisponiblesParaGrado.map((area) => (
                      <option key={area.id} value={String(area.id)}>
                        {(area.categoria || '').toUpperCase()}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <label
                    htmlFor="esquema-nombre"
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5"
                  >
                    Nombre de referencia
                  </label>
                  <input
                    id="esquema-nombre"
                    type="text"
                    value={draftEsquema.nombre}
                    onChange={(e) => {
                      setErrorValidacion(null);
                      setDraftEsquema((prev) => ({ ...prev, nombre: e.target.value }));
                    }}
                    placeholder="Ej. 1° Primaria - LEE"
                    className="w-full px-3 py-2.5 text-sm rounded-lg border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                  />
                </div>
              </div>

              {existingDuplicateMatch && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs text-amber-800">
                  <div className="flex items-center gap-2">
                    <MdWarningAmber className="text-base shrink-0 text-amber-600" />
                    <span>
                      Ya existe una configuración guardada para este Grado y Área (
                      <strong>{existingDuplicateMatch.nombre}</strong>). Al guardar se actualizará esa configuración.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectEsquema(existingDuplicateMatch)}
                    className="px-2.5 py-1 rounded-md bg-white border border-amber-300 font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    Cargar existente
                  </button>
                </div>
              )}

              {/* Vista previa proporcional de rangos */}
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5">
                <div className="flex items-center justify-between text-xs text-slate-600 mb-2">
                  <span className="font-semibold flex items-center gap-1.5">
                    <MdInfoOutline className="text-blue-600 text-sm" />
                    Vista previa del anillo de habilidades
                  </span>
                  <span className="font-mono text-slate-500">
                    Rangos configurados hasta P{maxPreviewPregunta}
                  </span>
                </div>
                <div className="flex h-6 rounded-lg overflow-hidden border border-slate-200 bg-white">
                  {draftEsquema.categorias.map((c) => {
                    const span = Math.max(1, c.hasta - c.desde + 1);
                    const pct = Math.max(6, (span / maxPreviewPregunta) * 100);
                    const previewLabel =
                      resolverTituloCategoria(c) || `P${c.desde}-${c.hasta}`;
                    return (
                      <div
                        key={`preview-${c.id}`}
                        style={{ width: `${pct}%`, backgroundColor: c.color }}
                        className="flex items-center justify-center px-1.5 text-xs font-bold text-slate-900/90 border-r border-white/70 last:border-r-0 truncate"
                        title={`${previewLabel} (P${c.desde}–P${c.hasta})`}
                      >
                        <span className="truncate">
                          {previewLabel} ({c.desde}–{c.hasta})
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Controles para agregar bloques con plantilla */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    Bloques de habilidades y propiedades
                  </span>
                  <div className="flex flex-wrap items-center gap-2">
                    {draftPaleta.length > 0 && (
                      <button
                        type="button"
                        data-testid="btn-aplicar-paleta-orden"
                        onClick={handleAplicarPaletaEnOrden}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 cursor-pointer"
                        title="Aplica los colores de la paleta en orden a todos los bloques"
                      >
                        <MdPalette className="text-sm" />
                        <span>Aplicar paleta</span>
                      </button>
                    )}
                    {esquemas.filter((e) => e.id !== draftEsquema.id && e.categorias.length > 0)
                      .length > 0 && (
                      <select
                        data-testid="select-copiar-colores-esquema"
                        aria-label="Copiar colores de otro esquema"
                        value=""
                        onChange={(e) => {
                          if (e.target.value) handleCopiarColoresDeEsquema(e.target.value);
                        }}
                        className="px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:border-indigo-400 cursor-pointer focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
                        title="Copia los colores configurados de otro grado o área"
                      >
                        <option value="">Copiar colores de...</option>
                        {esquemas
                          .filter((e) => e.id !== draftEsquema.id && e.categorias.length > 0)
                          .map((e) => (
                            <option key={`copy-col-${e.id}`} value={e.id}>
                              {e.nombre}
                            </option>
                          ))}
                      </select>
                    )}
                    <button
                      type="button"
                      onClick={() => handleAddCategoria('comunicacion')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 cursor-pointer"
                      title="Agrega un bloque con Tipo textual, Género y Formato listos para llenar"
                    >
                      <MdPlaylistAdd className="text-base" />
                      <span>+ Bloque Clave/Valor</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddCategoria('solo_valor')}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 cursor-pointer"
                      title="Agrega un bloque con solo valor (ej. Competencia de Matemática)"
                    >
                      <MdAdd className="text-base" />
                      <span>+ Bloque Solo Valor</span>
                    </button>
                  </div>
                </div>

                {/* Lista editable de bloques */}
                <div className="space-y-3 max-h-[38vh] overflow-y-auto pr-1">
                  {draftEsquema.categorias.map((cat, idx) => {
                    const attrs = cat.atributos || [];

                    return (
                      <div
                        key={cat.id}
                        className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-3 shadow-2xs"
                      >
                        {/* Cabecera del bloque: Color, Título resuelto (Tipo textual), Rango De-a, Eliminar */}
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <input
                              type="color"
                              value={cat.color}
                              onChange={(e) =>
                                handleUpdateCategoria(idx, { color: e.target.value })
                              }
                              aria-label={`Color del bloque ${idx + 1}`}
                              title="Color del sector en el anillo"
                              className="w-8 h-8 rounded-lg border border-slate-300 cursor-pointer p-0.5 bg-white shrink-0"
                            />
                            <div
                              className="flex flex-wrap items-center gap-1"
                              aria-label={`Colores de paleta para bloque ${idx + 1}`}
                            >
                              {draftPaleta.map((palColor, pIdx) => {
                                const isActiveColor =
                                  cat.color.toLowerCase() === palColor.toLowerCase();
                                return (
                                  <button
                                    key={`cat-${cat.id}-pal-${pIdx}`}
                                    type="button"
                                    data-testid={`bloque-${idx}-paleta-color-${pIdx}`}
                                    onClick={() =>
                                      handleUpdateCategoria(idx, { color: palColor })
                                    }
                                    title={`Usar color ${palColor}`}
                                    aria-label={`Usar color ${palColor} en bloque ${idx + 1}`}
                                    className={`w-5 h-5 rounded-full border transition-transform cursor-pointer ${
                                      isActiveColor
                                        ? 'border-slate-900 scale-115 ring-2 ring-indigo-400'
                                        : 'border-slate-300 hover:scale-110'
                                    }`}
                                    style={{ backgroundColor: palColor }}
                                  />
                                );
                              })}
                            </div>
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-xs font-bold uppercase tracking-wider text-slate-500 shrink-0">
                                Bloque #{idx + 1}
                              </span>
                              {(() => {
                                const resolvedTitle = resolverTituloCategoria(cat);
                                return resolvedTitle ? (
                                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 truncate">
                                    {resolvedTitle}
                                  </span>
                                ) : (
                                  <span className="text-xs text-slate-400 italic truncate">
                                    Toma valor de Tipo textual
                                  </span>
                                );
                              })()}
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-medium text-slate-500">De</span>
                              <input
                                type="number"
                                min={1}
                                max={300}
                                value={cat.desde}
                                onChange={(e) => {
                                  const v = parseInt(e.target.value, 10);
                                  handleUpdateCategoria(idx, { desde: Number.isNaN(v) ? 0 : v });
                                }}
                                aria-label={`Pregunta inicial bloque ${idx + 1}`}
                                className="w-16 px-2 py-1.5 text-sm font-semibold rounded-lg border border-slate-300 text-center focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                              />
                            </div>

                            <div className="flex items-center gap-1.5">
                              <span className="text-xs font-medium text-slate-500">a</span>
                              <input
                                type="number"
                                min={1}
                                max={300}
                                value={cat.hasta}
                                onChange={(e) => {
                                  const v = parseInt(e.target.value, 10);
                                  handleUpdateCategoria(idx, { hasta: Number.isNaN(v) ? 0 : v });
                                }}
                                aria-label={`Pregunta final bloque ${idx + 1}`}
                                className="w-16 px-2 py-1.5 text-sm font-semibold rounded-lg border border-slate-300 text-center focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
                              />
                            </div>

                            <button
                              type="button"
                              disabled={draftEsquema.categorias.length <= 1}
                              onClick={() => handleDeleteCategoria(idx)}
                              aria-label={`Eliminar bloque ${idx + 1}`}
                              title="Quitar bloque"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                            >
                              <MdDeleteOutline className="text-lg" />
                            </button>
                          </div>
                        </div>

                        {/* Propiedades dinámicas (clave opcional : valor) */}
                        <div className="pl-2 sm:pl-9 space-y-2 border-l-2 border-slate-100">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                              <MdLabelOutline className="text-sm text-slate-400" />
                              Propiedades / Detalle ({attrs.length})
                            </span>
                            <div className="flex items-center gap-1.5">
                              {attrs.length === 0 && (
                                <button
                                  type="button"
                                  onClick={() => handleApplyComunicacionTemplate(idx)}
                                  className="px-2 py-1 rounded-md text-[11px] font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 cursor-pointer"
                                >
                                  Plantilla Lectura
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleAddAtributo(idx, '')}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200/80 cursor-pointer"
                              >
                                <MdAdd className="text-xs" />
                                <span>Agregar propiedad</span>
                              </button>
                            </div>
                          </div>

                          {attrs.length > 0 && (
                            <div className="space-y-1.5">
                              {attrs.map((attr, aIdx) => {
                                const areaId = draftEsquema.categoriaAreaId;
                                const updatedBy =
                                  currentUserData?.dni || currentUserData?.nombresApellidos;
                                const valoresDisponibles = obtenerValoresCatalogoParaAreaClave(
                                  catalogosPorArea,
                                  esquemas,
                                  areaId,
                                  attr.clave
                                );

                                return (
                                  <div
                                    key={attr.id}
                                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center"
                                  >
                                    <div className="sm:col-span-4">
                                      <input
                                        type="text"
                                        list="habilidades-claves-sugeridas"
                                        value={attr.clave || ''}
                                        onChange={(e) =>
                                          handleUpdateAtributo(idx, aIdx, {
                                            clave: e.target.value,
                                          })
                                        }
                                        placeholder="Etiqueta / clave (opcional)"
                                        aria-label={`Clave de propiedad ${aIdx + 1} del bloque ${idx + 1}`}
                                        className="w-full px-2.5 py-1.5 text-xs font-semibold text-slate-700 rounded-lg border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/25 focus:border-blue-500"
                                      />
                                    </div>
                                    <div className="sm:col-span-7">
                                      <ValorCatalogoCombobox
                                        value={attr.valor}
                                        options={valoresDisponibles}
                                        onChange={(nextVal) =>
                                          handleUpdateAtributo(idx, aIdx, {
                                            valor: nextVal,
                                          })
                                        }
                                        onCreateCatalogValue={
                                          areaId
                                            ? async (newVal) => {
                                                await agregarValorCatalogoArea(
                                                  areaId,
                                                  attr.clave,
                                                  newVal,
                                                  updatedBy
                                                );
                                              }
                                            : undefined
                                        }
                                        onDeleteCatalogValue={
                                          areaId
                                            ? async (targetVal) => {
                                                await eliminarValorCatalogoArea(
                                                  areaId,
                                                  attr.clave,
                                                  targetVal,
                                                  updatedBy
                                                );
                                              }
                                            : undefined
                                        }
                                        placeholder="Seleccionar o crear valor..."
                                        ariaLabel={`Valor de propiedad ${aIdx + 1} del bloque ${idx + 1}`}
                                      />
                                    </div>
                                    <div className="sm:col-span-1 flex justify-end">
                                      <button
                                        type="button"
                                        onClick={() => handleDeleteAtributo(idx, aIdx)}
                                        aria-label={`Quitar propiedad ${aIdx + 1}`}
                                        title="Quitar propiedad"
                                        className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                                      >
                                        <MdClose className="text-sm" />
                                      </button>
                                    </div>
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <datalist id="habilidades-claves-sugeridas">
                {clavesSugeridasArea.map((k) => (
                  <option key={k} value={k} />
                ))}
              </datalist>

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
                      <span>{isCreatingNew ? 'Guardar configuración' : 'Guardar cambios'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </section>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, container);
};

export default ConfigurarCategoriasHabilidadesModal;
