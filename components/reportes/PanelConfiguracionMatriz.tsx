import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  MdSettings,
  MdSave,
  MdCheckCircle,
  MdSchool,
  MdCategory,
  MdAddCircleOutline,
  MdDeleteOutline,
  MdErrorOutline,
  MdTableChart,
  MdArrowForward,
  MdCampaign,
  MdEdit,
  MdAdd,
  MdWarningAmber,
  MdKeyboardArrowDown,
  MdTimeline,
} from 'react-icons/md';
import { RiLoader4Line } from 'react-icons/ri';
import { Evaluaciones } from '@/features/types/types';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { getCategoriasParaGrado, categoriaTransform } from '@/fuctions/categorias';
import { gradosDeColegio, getGradoTexto } from '@/fuctions/regiones';
import {
  EtapaMatrizConfig,
  GradoConfigAssignment,
  getEtapasFromConfig,
} from '@/components/modals/ConfigurarMatrizModal';
import {
  MatrizCampana,
  DEFAULT_CAMPANA_ID,
} from '@/features/hooks/useMatrizResultados';
import styles from './PanelConfiguracionMatriz.module.css';

interface EvaluacionDropdownProps {
  value: string;
  onChange: (newEvalId: string) => void;
  disabled?: boolean;
  ariaLabel: string;
  currentEtapaId: string;
  etapas: EtapaMatrizConfig[];
  evalsDeGradoYCat: Evaluaciones[];
  otrasEvals: Evaluaciones[];
  selectedGrado: number;
  nombreGrado: string;
  nombreCategoria: string;
  contextCategorias: any[];
}

const EvaluacionDropdown: React.FC<EvaluacionDropdownProps> = ({
  value,
  onChange,
  disabled,
  ariaLabel,
  currentEtapaId,
  etapas,
  evalsDeGradoYCat,
  otrasEvals,
  selectedGrado,
  nombreGrado,
  nombreCategoria,
  contextCategorias,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [openUpward, setOpenUpward] = useState(false);
  const [menuMaxHeight, setMenuMaxHeight] = useState(460);
  const containerRef = useRef<HTMLDivElement>(null);

  const updatePlacement = useCallback(() => {
    if (!containerRef.current || typeof window === 'undefined') return;
    const rect = containerRef.current.getBoundingClientRect();
    const spaceBelow = window.innerHeight - rect.bottom;
    const spaceAbove = rect.top;
    const shouldOpenUpward = spaceBelow < 360 && spaceAbove > spaceBelow;
    const available = shouldOpenUpward ? spaceAbove : spaceBelow;
    setOpenUpward(shouldOpenUpward);
    setMenuMaxHeight(Math.max(180, Math.min(460, Math.floor(available - 16))));
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    updatePlacement();
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('resize', updatePlacement);
    window.addEventListener('scroll', updatePlacement, true);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('resize', updatePlacement);
      window.removeEventListener('scroll', updatePlacement, true);
    };
  }, [isOpen, updatePlacement]);

  const allEvals = useMemo(
    () => [...evalsDeGradoYCat, ...otrasEvals],
    [evalsDeGradoYCat, otrasEvals]
  );
  const selectedEval = useMemo(
    () => allEvals.find((ev) => ev.id === value),
    [allEvals, value]
  );

  const getEtapaAsignada = (evalId?: string) =>
    evalId
      ? etapas.find(
          (et) => et.id !== currentEtapaId && Boolean(et.evaluacionId) && et.evaluacionId === evalId
        )
      : undefined;

  const renderStatusBadge = (isActive?: boolean) =>
    isActive ? (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
        ACTIVO
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-500 border border-slate-200 shrink-0">
        <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
        CERRADO
      </span>
    );

  const renderOptionButton = (ev: Evaluaciones, showExtraMeta: boolean) => {
    const asignada = getEtapaAsignada(ev.id);
    const isOptionDisabled = Boolean(asignada);
    const isSelected = ev.id === value;
    const isSameGrade = Number(ev.grado) === Number(selectedGrado);
    const upperName = (ev.nombre || '').toUpperCase();

    return (
      <button
        key={ev.id}
        type="button"
        role="option"
        aria-selected={isSelected}
        disabled={isOptionDisabled}
        onClick={() => {
          if (isOptionDisabled || !ev.id) return;
          onChange(ev.id);
          setIsOpen(false);
        }}
        className={`w-full px-3 py-2 text-left text-xs uppercase flex items-center justify-between gap-2 transition-colors ${
          isOptionDisabled
            ? 'opacity-50 cursor-not-allowed bg-slate-50 text-slate-400'
            : isSelected
            ? 'bg-indigo-50 text-indigo-900 font-semibold cursor-pointer'
            : isSameGrade
            ? 'text-blue-700 hover:bg-blue-50/70 font-semibold cursor-pointer'
            : 'text-slate-600 hover:bg-slate-50 cursor-pointer'
        }`}
      >
        <span className={`truncate ${isSameGrade && !isOptionDisabled ? 'font-semibold text-blue-700' : 'font-medium'}`}>
          {upperName}
          {showExtraMeta && (
            <span className={`ml-1.5 text-[11px] font-normal ${isSameGrade && !isOptionDisabled ? 'text-blue-500' : 'text-slate-400'}`}>
              ({getGradoTexto(ev.grado)} - {categoriaTransform(ev.categoria, contextCategorias)})
            </span>
          )}
          {isOptionDisabled && (
            <span className="ml-1.5 text-[11px] text-amber-600 font-semibold">
              (⚠️ Ya asignada en {asignada?.codigo})
            </span>
          )}
        </span>
        {renderStatusBadge(Boolean(ev.active))}
      </button>
    );
  };

  return (
    <div ref={containerRef} className="relative flex-1 min-w-0">
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        disabled={disabled}
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-medium uppercase text-slate-800 flex items-center justify-between gap-2 text-left cursor-pointer hover:border-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
      >
        {selectedEval ? (
          <span className="flex items-center gap-2 min-w-0 flex-1">
            <span
              className={`truncate font-semibold ${
                Number(selectedEval.grado) === Number(selectedGrado)
                  ? 'text-blue-700'
                  : 'text-slate-800'
              }`}
            >
              {(selectedEval.nombre || '').toUpperCase()}
            </span>
            {renderStatusBadge(Boolean(selectedEval.active))}
          </span>
        ) : (
          <span className="truncate text-slate-400">-- SIN EVALUACIÓN ASIGNADA --</span>
        )}
        <MdKeyboardArrowDown
          className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          role="listbox"
          aria-label={ariaLabel}
          data-placement={openUpward ? 'top' : 'bottom'}
          style={{ maxHeight: `${menuMaxHeight}px` }}
          className={`absolute left-0 right-0 z-50 overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl py-1 ${
            openUpward ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
          }`}
        >
          <button
            type="button"
            role="option"
            aria-selected={!value}
            onClick={() => {
              onChange('');
              setIsOpen(false);
            }}
            className={`w-full px-3 py-2 text-left text-xs uppercase transition-colors cursor-pointer ${
              !value
                ? 'bg-indigo-50 text-indigo-900 font-semibold'
                : 'text-slate-500 hover:bg-slate-50'
            }`}
          >
            -- SIN EVALUACIÓN ASIGNADA --
          </button>

          {evalsDeGradoYCat.length > 0 && (
            <div className="mt-1 border-t border-slate-100 pt-1">
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Evaluaciones de {nombreGrado} - {nombreCategoria.toUpperCase()}
              </div>
              {evalsDeGradoYCat.map((ev) => renderOptionButton(ev, false))}
            </div>
          )}

          {otrasEvals.length > 0 && (
            <div className="mt-1 border-t border-slate-100 pt-1">
              <div className="px-3 py-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Otras evaluaciones registradas
              </div>
              {otrasEvals.map((ev) => renderOptionButton(ev, true))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

interface PanelConfiguracionMatrizProps {
  evaluaciones: Evaluaciones[];
  configGrados: Record<string, GradoConfigAssignment>;
  onSaveConfig: (gradoId: number, categoriaId: number, config: GradoConfigAssignment) => Promise<void>;
  selectedGrado: number;
  setSelectedGrado: (gradoId: number) => void;
  selectedCategoria: number;
  setSelectedCategoria: (categoriaId: number) => void;
  onNavigateToTabla?: () => void;
  loadingConfig?: boolean;
  campanas?: MatrizCampana[];
  selectedCampanaId?: string;
  onSelectCampana?: (campanaId: string) => void;
  onCreateCampana?: (nombre: string) => Promise<MatrizCampana>;
  onRenameCampana?: (campanaId: string, nuevoNombre: string) => Promise<void>;
  onDeleteCampana?: (campanaId: string) => Promise<void>;
}

export const PanelConfiguracionMatriz: React.FC<PanelConfiguracionMatrizProps> = ({
  evaluaciones = [],
  configGrados = {},
  onSaveConfig,
  selectedGrado,
  setSelectedGrado,
  selectedCategoria,
  setSelectedCategoria,
  onNavigateToTabla,
  loadingConfig = false,
  campanas = [],
  selectedCampanaId = DEFAULT_CAMPANA_ID,
  onSelectCampana,
  onCreateCampana,
  onRenameCampana,
  onDeleteCampana,
}) => {
  const { categorias: contextCategorias } = useGlobalContext();
  const [etapas, setEtapas] = useState<EtapaMatrizConfig[]>([]);
  const [baselineSignature, setBaselineSignature] = useState<string>('');
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Estados de gestión de campañas independientes
  const [campanaMode, setCampanaMode] = useState<'idle' | 'create' | 'rename' | 'confirm-delete'>('idle');
  const [campanaInput, setCampanaInput] = useState<string>('');
  const [isMutatingCampana, setIsMutatingCampana] = useState<boolean>(false);
  const [campanaFeedback, setCampanaFeedback] = useState<{ type: 'error' | 'success'; text: string } | null>(null);

  const activeCampana = useMemo(
    () => campanas.find((c) => c.id === selectedCampanaId) || campanas[0],
    [campanas, selectedCampanaId]
  );
  const isDefaultCampana = !activeCampana || activeCampana.id === DEFAULT_CAMPANA_ID || Boolean(activeCampana.isDefault);

  const categoriasDisponibles = getCategoriasParaGrado(
    selectedGrado,
    contextCategorias,
    evaluaciones
  );

  useEffect(() => {
    if (categoriasDisponibles.length > 0) {
      const existe = categoriasDisponibles.some((c) => Number(c.id) === Number(selectedCategoria));
      if (!existe) {
        setSelectedCategoria(Number(categoriasDisponibles[0].id));
      }
    }
  }, [selectedGrado, categoriasDisponibles, selectedCategoria, setSelectedCategoria]);

  const currentScopeKey = `${selectedGrado}_${selectedCategoria}`;
  const hasSavedConfigForScope = Boolean(
    configGrados[currentScopeKey] || configGrados[String(selectedGrado)]
  );

  useEffect(() => {
    const currentCfg = configGrados[currentScopeKey] || configGrados[String(selectedGrado)] || {};
    const loadedEtapas = getEtapasFromConfig(currentCfg);
    setEtapas(loadedEtapas);
    setBaselineSignature(
      JSON.stringify(loadedEtapas.map((et) => ({ id: et.id, evalId: et.evaluacionId || '' })))
    );
    setSaveSuccess(false);

    const idsAsignados = loadedEtapas
      .map((et) => (et.evaluacionId || '').trim())
      .filter(Boolean);
    const idDuplicado = idsAsignados.find(
      (id, index) => idsAsignados.indexOf(id) !== index
    );
    if (idDuplicado) {
      setErrorMessage(
        'Atención: esta configuración tiene evaluaciones repetidas entre etapas. Asigna pruebas distintas para cada etapa antes de guardar.'
      );
    } else {
      setErrorMessage(null);
    }
  }, [currentScopeKey, selectedGrado, configGrados, selectedCampanaId]);

  const currentSignature = useMemo(
    () => JSON.stringify(etapas.map((et) => ({ id: et.id, evalId: et.evaluacionId || '' }))),
    [etapas]
  );
  const hasUnsavedChanges = baselineSignature !== '' && currentSignature !== baselineSignature;

  const assignedStagesCount = useMemo(
    () => etapas.filter((et) => Boolean((et.evaluacionId || '').trim())).length,
    [etapas]
  );

  const handleOpenCreateCampana = () => {
    setCampanaFeedback(null);
    setCampanaInput('');
    setCampanaMode('create');
  };

  const handleOpenRenameCampana = () => {
    if (!activeCampana) return;
    setCampanaFeedback(null);
    setCampanaInput(activeCampana.nombre);
    setCampanaMode('rename');
  };

  const handleCancelCampanaAction = () => {
    setCampanaMode('idle');
    setCampanaInput('');
    setCampanaFeedback(null);
  };

  const handleConfirmCreateCampana = async () => {
    if (!onCreateCampana || isMutatingCampana) return;
    setCampanaFeedback(null);
    setIsMutatingCampana(true);
    try {
      const created = await onCreateCampana(campanaInput);
      setCampanaMode('idle');
      setCampanaInput('');
      setCampanaFeedback({
        type: 'success',
        text: `Campaña "${created.nombre}" creada. Ya puedes asignarle evaluaciones independientes.`,
      });
    } catch (err: any) {
      setCampanaFeedback({
        type: 'error',
        text: err?.message || 'No se pudo crear la campaña.',
      });
    } finally {
      setIsMutatingCampana(false);
    }
  };

  const handleConfirmRenameCampana = async () => {
    if (!onRenameCampana || !activeCampana || isMutatingCampana) return;
    setCampanaFeedback(null);
    setIsMutatingCampana(true);
    try {
      await onRenameCampana(activeCampana.id, campanaInput);
      setCampanaMode('idle');
      setCampanaInput('');
      setCampanaFeedback({
        type: 'success',
        text: 'Nombre de campaña actualizado.',
      });
    } catch (err: any) {
      setCampanaFeedback({
        type: 'error',
        text: err?.message || 'No se pudo renombrar la campaña.',
      });
    } finally {
      setIsMutatingCampana(false);
    }
  };

  const handleConfirmDeleteCampana = async () => {
    if (!onDeleteCampana || !activeCampana || isDefaultCampana || isMutatingCampana) return;
    setCampanaFeedback(null);
    setIsMutatingCampana(true);
    const deletedName = activeCampana.nombre;
    try {
      await onDeleteCampana(activeCampana.id);
      setCampanaMode('idle');
      setCampanaFeedback({
        type: 'success',
        text: `Campaña "${deletedName}" eliminada. Las evaluaciones originales no fueron afectadas.`,
      });
    } catch (err: any) {
      setCampanaFeedback({
        type: 'error',
        text: err?.message || 'No se pudo eliminar la campaña.',
      });
    } finally {
      setIsMutatingCampana(false);
    }
  };

  const evalsDeGradoYCat = evaluaciones.filter(
    (ev) => Number(ev.grado) === selectedGrado && Number(ev.categoria) === selectedCategoria
  );
  const otrasEvals = evaluaciones.filter(
    (ev) => !(Number(ev.grado) === selectedGrado && Number(ev.categoria) === selectedCategoria)
  );

  const nombreGrado = getGradoTexto(selectedGrado);
  const nombreCategoria = categoriaTransform(selectedCategoria, contextCategorias);

  const getBadgeClass = (id: string) => {
    const cleanId = id.toLowerCase();
    if (cleanId === 'edi') return styles.badgeEdi;
    if (cleanId === 'ep1') return styles.badgeEp1;
    if (cleanId === 'ep2') return styles.badgeEp2;
    if (cleanId === 'ep3') return styles.badgeEp3;
    if (cleanId === 'ep4') return styles.badgeEp4;
    return styles.badgeGeneric;
  };

  const handleUpdateEvaluacion = (etapaId: string, evaluacionId: string) => {
    setErrorMessage(null);
    setSaveSuccess(false);

    if (evaluacionId) {
      const etapaEnUso = etapas.find(
        (et) => et.id !== etapaId && et.evaluacionId === evaluacionId
      );
      if (etapaEnUso) {
        const evalObj = evaluaciones.find((e) => e.id === evaluacionId);
        const evalNombre = evalObj?.nombre || 'La evaluación seleccionada';
        setErrorMessage(
          `No se puede repetir la evaluación: "${evalNombre}" ya está asignada en la etapa ${etapaEnUso.codigo}. Por favor, selecciona una prueba diferente.`
        );
        return;
      }
    }

    setEtapas((prev) =>
      prev.map((et) => (et.id === etapaId ? { ...et, evaluacionId } : et))
    );
  };

  const nextStageNum = useMemo(() => {
    let nextNum = 1;
    etapas.forEach((et) => {
      const match = et.codigo.match(/EP\s*(\d+)/i) || et.id.match(/ep(\d+)/i);
      if (match) {
        const num = parseInt(match[1], 10);
        if (num >= nextNum) {
          nextNum = num + 1;
        }
      }
    });
    return nextNum <= 2 ? 3 : nextNum;
  }, [etapas]);

  const handleAddEtapa = () => {
    setErrorMessage(null);
    const newId = `ep${nextStageNum}`;
    const newEtapa: EtapaMatrizConfig = {
      id: newId,
      codigo: `EP${nextStageNum}`,
      nombre: `Evaluación Progresiva ${nextStageNum}`,
      subtitulo: `Hito ${nextStageNum} de avance pedagógico`,
      evaluacionId: '',
    };

    setEtapas((prev) => [...prev, newEtapa]);
    setSaveSuccess(false);
  };

  const handleRemoveEtapa = (etapaId: string) => {
    if (etapas.length <= 1) return;
    setErrorMessage(null);
    setEtapas((prev) => prev.filter((et) => et.id !== etapaId));
    setSaveSuccess(false);
  };

  const handleSave = useCallback(async () => {
    if (isSaving) return;
    setErrorMessage(null);

    const idsAsignados = etapas
      .map((et) => (et.evaluacionId || '').trim())
      .filter(Boolean);

    const idDuplicado = idsAsignados.find(
      (id, index) => idsAsignados.indexOf(id) !== index
    );

    if (idDuplicado) {
      const evalObj = evaluaciones.find((e) => e.id === idDuplicado);
      const evalNombre = evalObj?.nombre || 'Una evaluación';
      const etapasConDuplicado = etapas
        .filter((et) => (et.evaluacionId || '').trim() === idDuplicado)
        .map((et) => et.codigo)
        .join(' y ');

      setErrorMessage(
        `No se puede guardar: "${evalNombre}" está repetida entre las etapas ${etapasConDuplicado}. Cada etapa debe contar con una evaluación única.`
      );
      return;
    }

    setIsSaving(true);
    setSaveSuccess(false);
    try {
      const cleanConfig: GradoConfigAssignment = {
        gradoId: selectedGrado,
        categoriaId: selectedCategoria,
        etapas: etapas.map((et) => ({
          id: et.id.trim(),
          codigo: et.codigo.trim(),
          nombre: et.nombre.trim(),
          subtitulo: (et.subtitulo || '').trim(),
          evaluacionId: (et.evaluacionId || '').trim(),
        })),
        updatedAt: new Date().toISOString(),
      };

      etapas.forEach((et) => {
        const val = (et.evaluacionId || '').trim();
        if (et.id === 'edi') {
          if (val) cleanConfig.ediId = val;
        } else if (et.id === 'ep1') {
          if (val) cleanConfig.ep1Id = val;
        } else if (et.id === 'ep2') {
          if (val) cleanConfig.ep2Id = val;
        } else {
          if (val) cleanConfig[`${et.id}Id`] = val;
        }
      });

      await onSaveConfig(selectedGrado, selectedCategoria, cleanConfig);
      setBaselineSignature(
        JSON.stringify(etapas.map((et) => ({ id: et.id, evalId: et.evaluacionId || '' })))
      );
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
      }, 3500);
    } catch (error) {
      console.error('Error al guardar configuración de matriz:', error);
      setErrorMessage('Ocurrió un error inesperado al intentar guardar la configuración.');
    } finally {
      setIsSaving(false);
    }
  }, [isSaving, onSaveConfig, selectedGrado, selectedCategoria, etapas, evaluaciones]);

  return (
    <div className="mt-4 bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-6 space-y-6">
      {/* Cabecera General */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-indigo-50 to-violet-100 border border-indigo-200/80 text-indigo-600 flex items-center justify-center text-xl shrink-0">
            <MdSettings />
          </div>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
              Configuración de Etapas y Campañas
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              Organiza cada campaña en 3 pasos: elige o crea la campaña, selecciona grado y área, y vincula sus etapas longitudinales.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700 uppercase tracking-wide">
            <span className="w-2 h-2 rounded-full bg-emerald-500" />
            <span>
              {activeCampana ? `${activeCampana.nombre} · ` : ''}
              {nombreGrado} · {nombreCategoria}
            </span>
          </div>
          {onNavigateToTabla && (
            <button
              type="button"
              onClick={onNavigateToTabla}
              title="Ir a la pestaña Tabla Comparativa"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-xs sm:text-sm font-semibold hover:bg-slate-50 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors cursor-pointer"
            >
              <MdTableChart className="text-base text-blue-600" />
              <span>Ir a Tabla</span>
            </button>
          )}
        </div>
      </div>

      {/* PASO 1: Feature de Campañas Independientes */}
      {campanas.length > 0 && onSelectCampana && (
        <section
          aria-labelledby="config-step-1-title"
          className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/50 via-white to-white p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div className="flex items-start gap-3">
              <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-600 text-white text-xs font-extrabold shrink-0 shadow-xs">
                1
              </span>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3
                    id="config-step-1-title"
                    className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-1.5"
                  >
                    <MdCampaign className="text-indigo-600 text-lg" />
                    <span>Campañas Independientes</span>
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-indigo-100 text-indigo-700">
                    {campanas.length} {campanas.length === 1 ? 'campaña' : 'campañas'}
                  </span>
                </div>
                <p className="text-xs text-slate-600 mt-0.5">
                  Cada campaña guarda su propia matriz de grados y áreas sin mezclarse con la campaña principal ni modificar exámenes.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="panel-select-campana"
              className="block text-xs font-bold uppercase tracking-wider text-indigo-900"
            >
              Campaña de Evaluación Independiente:
            </label>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
              <select
                id="panel-select-campana"
                data-tour="tour-matriz-campana-select"
                value={selectedCampanaId}
                onChange={(e) => {
                  setCampanaMode('idle');
                  setCampanaFeedback(null);
                  onSelectCampana(e.target.value);
                }}
                disabled={loadingConfig || isSaving || isMutatingCampana}
                className="min-h-[42px] flex-1 rounded-xl border border-indigo-200 bg-white px-3.5 text-sm font-semibold uppercase text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              >
                {campanas.map((c) => {
                  const count = Object.keys(c.grados || {}).length;
                  const label = `${c.nombre}${c.isDefault ? ' (Principal)' : ''} — ${count} ${
                    count === 1 ? 'área configurada' : 'áreas configuradas'
                  }`.toUpperCase();
                  return (
                    <option key={c.id} value={c.id}>
                      {label}
                    </option>
                  );
                })}
              </select>

              <div className="flex items-center gap-2 shrink-0" data-tour="tour-matriz-campana-actions">
                {onCreateCampana && (
                  <button
                    type="button"
                    onClick={handleOpenCreateCampana}
                    disabled={loadingConfig || isSaving || isMutatingCampana}
                    className="inline-flex items-center justify-center gap-1.5 min-h-[42px] px-3.5 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shadow-xs"
                  >
                    <MdAdd className="text-lg" />
                    <span>Nueva Campaña</span>
                  </button>
                )}
                {onRenameCampana && activeCampana && (
                  <button
                    type="button"
                    onClick={handleOpenRenameCampana}
                    disabled={loadingConfig || isSaving || isMutatingCampana}
                    title="Renombrar campaña seleccionada"
                    aria-label="Renombrar campaña seleccionada"
                    className="inline-flex items-center justify-center min-h-[42px] px-3 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <MdEdit className="text-base" />
                  </button>
                )}
                {onDeleteCampana && activeCampana && !isDefaultCampana && (
                  <button
                    type="button"
                    onClick={() => {
                      setCampanaFeedback(null);
                      setCampanaMode('confirm-delete');
                    }}
                    disabled={loadingConfig || isSaving || isMutatingCampana}
                    title="Eliminar campaña seleccionada"
                    aria-label="Eliminar campaña seleccionada"
                    className="inline-flex items-center justify-center min-h-[42px] px-3 rounded-xl border border-rose-200 bg-white text-rose-600 text-sm font-medium hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <MdDeleteOutline className="text-lg" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {(campanaMode === 'create' || campanaMode === 'rename') && (
            <div className="flex flex-col sm:flex-row sm:items-center gap-2 pt-3 border-t border-indigo-100">
              <input
                type="text"
                value={campanaInput}
                onChange={(e) => setCampanaInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    if (campanaMode === 'create') handleConfirmCreateCampana();
                    else handleConfirmRenameCampana();
                  } else if (e.key === 'Escape') {
                    e.preventDefault();
                    handleCancelCampanaAction();
                  }
                }}
                placeholder={
                  campanaMode === 'create'
                    ? 'Nombre de la nueva campaña (ej. Refuerzo Escolar 2026, Piloto...)'
                    : 'Nuevo nombre para la campaña'
                }
                autoFocus
                disabled={isMutatingCampana}
                className="min-h-[40px] flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={
                    campanaMode === 'create'
                      ? handleConfirmCreateCampana
                      : handleConfirmRenameCampana
                  }
                  disabled={isMutatingCampana || !campanaInput.trim()}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 rounded-xl bg-indigo-600 text-white text-sm font-semibold hover:bg-indigo-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  {isMutatingCampana ? (
                    <>
                      <RiLoader4Line className="animate-spin text-base" />
                      <span>Guardando...</span>
                    </>
                  ) : (
                    <span>{campanaMode === 'create' ? 'Crear Campaña' : 'Guardar Nombre'}</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCancelCampanaAction}
                  disabled={isMutatingCampana}
                  className="inline-flex items-center justify-center min-h-[40px] px-3.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {campanaMode === 'confirm-delete' && activeCampana && !isDefaultCampana && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-3.5">
              <div className="flex items-start gap-2 text-xs text-rose-800">
                <MdWarningAmber className="text-lg text-rose-600 shrink-0 mt-0.5" />
                <span>
                  ¿Eliminar la campaña <strong>{activeCampana.nombre}</strong>? Solo se borrará su asignación en la matriz; las evaluaciones y resultados de estudiantes no se eliminarán.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleConfirmDeleteCampana}
                  disabled={isMutatingCampana}
                  className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-rose-600 text-white text-sm font-semibold hover:bg-rose-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {isMutatingCampana ? (
                    <>
                      <RiLoader4Line className="animate-spin text-base" />
                      <span>Eliminando...</span>
                    </>
                  ) : (
                    <span>Sí, eliminar</span>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleCancelCampanaAction}
                  disabled={isMutatingCampana}
                  className="inline-flex items-center justify-center min-h-[40px] px-3.5 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:opacity-50 transition-colors cursor-pointer"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {campanaFeedback && (
            <div
              className={
                campanaFeedback.type === 'error'
                  ? 'flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700'
                  : 'flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700'
              }
            >
              {campanaFeedback.type === 'error' ? <MdErrorOutline className="text-base shrink-0" /> : <MdCheckCircle className="text-base shrink-0" />}
              <span>{campanaFeedback.text}</span>
            </div>
          )}
        </section>
      )}

      {/* PASO 2: Feature de Alcance Curricular (Grado y Área) */}
      <section
        aria-labelledby="config-step-2-title"
        className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-sky-50/40 via-white to-white p-4 sm:p-5 space-y-4"
        data-tour="tour-matriz-grado-categoria"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-sky-600 text-white text-xs font-extrabold shrink-0 shadow-xs">
              2
            </span>
            <div>
              <h3
                id="config-step-2-title"
                className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-1.5"
              >
                <MdSchool className="text-sky-600 text-lg" />
                <span>Grado Escolar y Área Curricular</span>
              </h3>
              <p className="text-xs text-slate-600 mt-0.5">
                Selecciona el grado y área que deseas configurar dentro de la campaña activa.
              </p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border self-start sm:self-auto ${
              hasSavedConfigForScope
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            {hasSavedConfigForScope ? (
              <>
                <MdCheckCircle className="text-sm" />
                <span>Área ya configurada</span>
              </>
            ) : (
              <>
                <MdWarningAmber className="text-sm" />
                <span>Pendiente de guardar</span>
              </>
            )}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label
              htmlFor="panel-select-grado"
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              <MdSchool className="text-sky-600 text-base" />
              <span>Grado Escolar:</span>
            </label>
            <select
              id="panel-select-grado"
              value={selectedGrado}
              onChange={(e) => setSelectedGrado(Number(e.target.value))}
              disabled={loadingConfig || isSaving}
              className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold uppercase text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-60"
            >
              {gradosDeColegio.map((g) => {
                const tieneAlgunaConfig = Object.keys(configGrados).some(
                  (k) => k === String(g.id) || k.startsWith(`${g.id}_`)
                );
                return (
                  <option key={g.id} value={g.id}>
                    {g.name.toUpperCase()} {tieneAlgunaConfig ? '✓ (CONFIGURADO)' : ''}
                  </option>
                );
              })}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="panel-select-categoria"
              className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700"
            >
              <MdCategory className="text-sky-600 text-base" />
              <span>Área / Categoría:</span>
            </label>
            <select
              id="panel-select-categoria"
              value={selectedCategoria}
              onChange={(e) => setSelectedCategoria(Number(e.target.value))}
              disabled={loadingConfig || isSaving}
              className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 bg-white text-sm font-semibold uppercase text-slate-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 disabled:opacity-60"
            >
              {categoriasDisponibles.map((cat) => {
                const key = `${selectedGrado}_${cat.id}`;
                const configurado = !!configGrados[key];
                return (
                  <option key={cat.id} value={cat.id}>
                    {cat.categoria.toUpperCase()} {configurado ? '✓ (CONFIGURADO)' : ''}
                  </option>
                );
              })}
            </select>
          </div>
        </div>
      </section>

      {/* PASO 3: Feature de Mapeo de Etapas Longitudinales */}
      <section
        aria-labelledby="config-step-3-title"
        className="rounded-2xl border border-slate-200 bg-slate-50/50 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-emerald-600 text-white text-xs font-extrabold shrink-0 shadow-xs">
              3
            </span>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h3
                  id="config-step-3-title"
                  className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-1.5"
                >
                  <MdTimeline className="text-emerald-600 text-lg" />
                  <span>Etapas Longitudinales ({nombreGrado} - {nombreCategoria.toUpperCase()})</span>
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {assignedStagesCount} de {etapas.length} asignadas
                </span>
              </div>
              <p className="text-xs text-slate-600 mt-0.5">
                Vincula una evaluación distinta por cada etapa de medición (EDI, EP1, EP2...). Las pruebas de este grado se resaltan en azul.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleAddEtapa}
            disabled={isSaving}
            title={`Agregar nueva etapa progresiva (EP${nextStageNum})`}
            className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-xs sm:text-sm font-bold hover:bg-indigo-600 hover:text-white hover:border-indigo-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 disabled:opacity-50 transition-all cursor-pointer shrink-0"
          >
            <MdAddCircleOutline className="text-lg" />
            <span>Agregar Etapa (EP{nextStageNum})</span>
          </button>
        </div>

        <div className="space-y-2.5" data-tour="tour-matriz-etapas-grid">
          {etapas.map((etapa) => {
            const isAssigned = Boolean((etapa.evaluacionId || '').trim());
            return (
              <div
                key={etapa.id}
                className={`rounded-xl border p-3 sm:px-4 transition-all flex flex-col md:flex-row md:items-center md:justify-between gap-3 bg-white ${
                  isAssigned
                    ? 'border-emerald-200/80 shadow-2xs'
                    : 'border-slate-200 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center gap-3 md:w-[270px] shrink-0 min-w-0">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      isAssigned ? 'bg-emerald-500' : 'bg-slate-300'
                    }`}
                    title={isAssigned ? 'Evaluación asignada' : 'Sin evaluación asignada'}
                  />
                  <span className={`${styles.slotBadge} ${getBadgeClass(etapa.id)}`}>
                    {etapa.codigo}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-800 truncate">{etapa.nombre}</div>
                    {etapa.subtitulo && (
                      <div className="text-xs text-slate-500 truncate">{etapa.subtitulo}</div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <EvaluacionDropdown
                    value={etapa.evaluacionId || ''}
                    onChange={(newVal) => handleUpdateEvaluacion(etapa.id, newVal)}
                    disabled={isSaving}
                    ariaLabel={`Seleccionar evaluación para ${etapa.nombre}`}
                    currentEtapaId={etapa.id}
                    etapas={etapas}
                    evalsDeGradoYCat={evalsDeGradoYCat}
                    otrasEvals={otrasEvals}
                    selectedGrado={selectedGrado}
                    nombreGrado={nombreGrado}
                    nombreCategoria={nombreCategoria}
                    contextCategorias={contextCategorias}
                  />
                  {etapas.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveEtapa(etapa.id)}
                      disabled={isSaving}
                      title={`Eliminar etapa ${etapa.codigo}`}
                      aria-label={`Eliminar etapa ${etapa.codigo}`}
                      className="inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                    >
                      <MdDeleteOutline className="text-xl" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Alertas de Error y Éxito */}
      {errorMessage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs sm:text-sm font-medium text-rose-700">
          <MdErrorOutline className="text-lg shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {saveSuccess && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-700">
          <MdCheckCircle className="text-lg shrink-0" />
          <span>
            ¡Asignación guardada con éxito para{' '}
            {activeCampana ? `${activeCampana.nombre} (` : ''}
            {nombreGrado} - {nombreCategoria.toUpperCase()}
            {activeCampana ? ')' : ''}!
          </span>
        </div>
      )}

      {/* Pie de acciones principales */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-slate-100">
        <div className="flex items-center gap-2 text-xs text-slate-500">
          {hasUnsavedChanges ? (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 font-semibold">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
              Tienes cambios sin guardar
            </span>
          ) : (
            <span>Los cambios guardados se sincronizan con la Tabla Comparativa y Gráficos.</span>
          )}
        </div>

        <div className="flex items-center gap-3 flex-wrap justify-end">
          {onNavigateToTabla && (
            <button
              type="button"
              onClick={onNavigateToTabla}
              disabled={isSaving}
              className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl border border-slate-300 bg-white text-slate-700 text-sm font-semibold hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 transition-colors cursor-pointer"
            >
              <MdTableChart className="text-blue-600 text-base" />
              <span>Ver Tabla Comparativa</span>
              <MdArrowForward />
            </button>
          )}

          <button
            type="button"
            data-tour="tour-matriz-save-btn"
            onClick={handleSave}
            disabled={isSaving}
            className="inline-flex items-center justify-center gap-2 min-h-[42px] px-5 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-bold shadow-sm hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
          >
            {isSaving ? (
              <>
                <RiLoader4Line className="animate-spin text-lg" />
                <span>Guardando...</span>
              </>
            ) : (
              <>
                <MdSave className="text-lg" />
                <span>Guardar Asignación</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default PanelConfiguracionMatriz;
