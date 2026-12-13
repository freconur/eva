import React, { useState, useRef, useEffect, useMemo } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import {
  MdTableChart,
  MdRefresh,
  MdAssignment,
  MdDateRange,
  MdSchool,
  MdChevronRight,
  MdSettings,
  MdBarChart,
  MdExpandMore,
  MdCheck,
  MdCategory,
  MdAutoAwesome,
  MdLockOutline,
  MdCampaign,
  MdHelpOutline,
  MdSearch,
  MdFilterList,
  MdEdit,
  MdClose,
  MdRestartAlt,
} from 'react-icons/md';
import { RiLoader4Line } from 'react-icons/ri';
import { toast } from 'react-toastify';
import PrivateRouteAdmin from '@/components/layouts/PrivateRoutesAdmin';
import TablaMatrizComparativa from '@/components/reportes/TablaMatrizComparativa';
import PanelVisualizacionesMatriz from '@/components/reportes/PanelVisualizacionesMatriz';
import PanelConfiguracionMatriz from '@/components/reportes/PanelConfiguracionMatriz';
import MatrizResultadosSpotlightTour, {
  MATRIZ_ONBOARDING_STORAGE_KEY,
} from '@/components/reportes/MatrizResultadosSpotlightTour';
import ConfigurarMatrizModal, { getEtapasFromConfig } from '@/components/modals/ConfigurarMatrizModal';
import DiagnosticoIAModal from '@/components/modals/DiagnosticoIAModal';
import { useMatrizResultados, DEFAULT_CAMPANA_ID } from '@/features/hooks/useMatrizResultados';
import {
  useMatrizAccesoConfig,
  canUserAccessMatriz,
  isAdminMatrizRole,
  getMatrizScopeUgelId,
  getUserInstitutionLevels,
  getAllowedMatrizGradoIds,
} from '@/features/hooks/useMatrizAccesoConfig';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { getCategoriasParaGrado, categoriaTransform } from '@/fuctions/categorias';
import { gradosDeColegio, getGradoTexto, regionTexto } from '@/fuctions/regiones';
import styles from './matrizResultados.module.css';

// Años dinámicos: inicia siempre en 2026 y añade años subsiguientes según el año actual
const START_YEAR = 2026;
const currentSystemYear = new Date().getFullYear();
const maxYear = Math.max(START_YEAR, currentSystemYear);
const YEARS = Array.from(
  { length: maxYear - START_YEAR + 1 },
  (_, i) => START_YEAR + i
);

interface CustomSelectOption {
  value: number | string;
  label: string;
  hasConfigBadge?: boolean;
  badgeText?: string;
}

interface CustomSelectProps {
  id?: string;
  label: string;
  icon?: React.ReactNode;
  value: number | string;
  options: CustomSelectOption[];
  onChange: (value: any) => void;
  disabled?: boolean;
  className?: string;
}

const CustomSelect: React.FC<CustomSelectProps> = ({
  id,
  label,
  icon,
  value,
  options,
  onChange,
  disabled = false,
  className = styles.filterGroup,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const selectedOption = options.find((opt) => String(opt.value) === String(value));

  return (
    <div
      ref={containerRef}
      className={`${className} ${styles.customDropdownContainer} ${isOpen ? styles.customDropdownContainerOpen : ''}`}
    >
      <label id={id ? `${id}-label` : undefined} className={styles.filterLabel}>
        {label}
      </label>
      <button
        type="button"
        id={id}
        aria-labelledby={id ? `${id}-label` : undefined}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        disabled={disabled}
        onClick={() => !disabled && setIsOpen((prev) => !prev)}
        className={`${styles.customDropdownTrigger} ${isOpen ? styles.customDropdownTriggerOpen : ''}`}
      >
        <div className={styles.customDropdownLeft}>
          {icon && <span className={styles.customDropdownIcon}>{icon}</span>}
          <span className={styles.customDropdownText}>
            {selectedOption ? selectedOption.label : 'Seleccionar...'}
          </span>
          {selectedOption?.hasConfigBadge && (
            <span className={styles.badgeConfigurado}>
              {selectedOption.badgeText || '✓ Configurado'}
            </span>
          )}
        </div>
        <MdExpandMore
          className={`${styles.customDropdownChevron} ${isOpen ? styles.customDropdownChevronOpen : ''}`}
        />
      </button>

      {isOpen && (
        <div className={styles.customDropdownMenu} role="listbox">
          {options.map((opt) => {
            const isSelected = String(opt.value) === String(value);
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={`${styles.customDropdownOption} ${isSelected ? styles.customDropdownOptionActive : ''}`}
              >
                <div className={styles.customDropdownOptionContent}>
                  <span>{opt.label}</span>
                  {opt.hasConfigBadge && (
                    <span className={styles.badgeConfigurado}>
                      {opt.badgeText || '✓ Configurado'}
                    </span>
                  )}
                </div>
                {isSelected && <MdCheck className={styles.checkIconOption} />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

const MatrizResultadosPage = () => {
  const { categorias: contextCategorias, currentUserData } = useGlobalContext();
  const { accesoRoles, loading: loadingAcceso } = useMatrizAccesoConfig();

  const rawRol = currentUserData?.rol ?? currentUserData?.perfil?.rol;
  const hasUserLoaded = Boolean(currentUserData?.dni && rawRol !== undefined);
  const isAdminMatriz = isAdminMatrizRole(rawRol);
  const restrictedUgelId = getMatrizScopeUgelId(rawRol, currentUserData?.region);
  const isSingleUgelScope = restrictedUgelId !== null;
  const ugelScopeName = isSingleUgelScope ? regionTexto(restrictedUgelId) : undefined;
  const userNiveles = useMemo(() => getUserInstitutionLevels(currentUserData), [currentUserData]);
  const hasAccess = canUserAccessMatriz(rawRol, accesoRoles, userNiveles);
  const allowedGradoIds = useMemo(
    () => (hasUserLoaded ? getAllowedMatrizGradoIds(rawRol, accesoRoles, userNiveles) : null),
    [hasUserLoaded, rawRol, accesoRoles, userNiveles]
  );

  const [isConfigModalOpen, setIsConfigModalOpen] = useState<boolean>(false);
  const [isIaModalOpen, setIsIaModalOpen] = useState<boolean>(false);
  const [mainViewMode, setMainViewMode] = useState<'configuracion' | 'tabla' | 'graficos'>(
    isAdminMatriz ? 'configuracion' : 'tabla'
  );
  const [hasInitializedView, setHasInitializedView] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState<boolean>(false);

  // Control explícito de búsqueda en Tabla Comparativa y Gráficos (no auto-carga al entrar)
  const [hasExecutedSearch, setHasExecutedSearch] = useState<boolean>(false);
  const [draftCampanaId, setDraftCampanaId] = useState<string>(DEFAULT_CAMPANA_ID);
  const [draftGrado, setDraftGrado] = useState<number>(2);
  const [draftCategoria, setDraftCategoria] = useState<number>(2);
  const [draftYear, setDraftYear] = useState<number>(Math.max(START_YEAR, currentSystemYear));
  const hasSyncedInitialDraftRef = useRef<boolean>(false);

  // Solo cargar los datos de la matriz comparativa cuando el usuario haya hecho clic en Buscar/Filtrar
  const shouldLoadMatrix =
    hasUserLoaded &&
    !loadingAcceso &&
    hasAccess &&
    hasInitializedView &&
    mainViewMode !== 'configuracion' &&
    hasExecutedSearch;

  const {
    evaluacionesDisponibles,
    loadingEvaluaciones,
    campanas,
    selectedCampanaId,
    selectedCampana,
    setSelectedCampanaId,
    createCampana,
    renameCampana,
    deleteCampana,
    configGrados,
    loadingConfig,
    selectedGrado,
    setSelectedGrado,
    selectedCategoria,
    setSelectedCategoria,
    yearSelected,
    setYearSelected,
    matrizRows,
    loadingMatriz,
    etapasConfiguradas,
    evaluacionesPorEtapa,
    evaluacionEdi,
    evaluacionEp1,
    evaluacionEp2,
    preguntasUnificadas,
    saveGradoConfig,
    baremoDecisiones,
    saveBaremoDecisiones,
    tituloComponente,
    saveTituloComponente,
    applyFilters,
    reloadMatriz,
  } = useMatrizResultados({ restrictedUgelId, allowedGradoIds, shouldLoadMatrix });

  const [isEditingTitle, setIsEditingTitle] = useState<boolean>(false);
  const [titleInput, setTitleInput] = useState<string>('');
  const [isSavingTitle, setIsSavingTitle] = useState<boolean>(false);

  // Sincronizar filtros borrador al terminar de cargar la configuración o mientras se edita en Configuración
  useEffect(() => {
    if (loadingConfig) return;
    if (
      allowedGradoIds !== null &&
      allowedGradoIds.length > 0 &&
      !allowedGradoIds.includes(selectedGrado)
    ) {
      return;
    }
    if (!hasSyncedInitialDraftRef.current || mainViewMode === 'configuracion') {
      setDraftCampanaId(selectedCampanaId);
      setDraftGrado(selectedGrado);
      setDraftCategoria(selectedCategoria);
      setDraftYear(yearSelected);
      hasSyncedInitialDraftRef.current = true;
    }
  }, [
    loadingConfig,
    mainViewMode,
    selectedCampanaId,
    selectedGrado,
    selectedCategoria,
    yearSelected,
    allowedGradoIds,
  ]);

  // Abrir onboarding automáticamente la primera vez que el usuario ingresa a Matriz de Resultados
  useEffect(() => {
    if (!hasUserLoaded || !hasAccess || typeof window === 'undefined') return;
    try {
      const seen = localStorage.getItem(MATRIZ_ONBOARDING_STORAGE_KEY);
      if (!seen) {
        const timer = setTimeout(() => setIsTourOpen(true), 450);
        return () => clearTimeout(timer);
      }
    } catch {
      // no-op
    }
  }, [hasUserLoaded, hasAccess]);

  // Inicializa la pestaña por defecto tras cargar el rol y evita que roles != 4 accedan a Configuración
  useEffect(() => {
    if (!hasUserLoaded) return;
    if (!hasInitializedView) {
      setMainViewMode(isAdminMatriz ? 'configuracion' : 'tabla');
      setHasInitializedView(true);
      return;
    }
    if (!isAdminMatriz && mainViewMode === 'configuracion') {
      setMainViewMode('tabla');
    }
  }, [hasUserLoaded, hasInitializedView, isAdminMatriz, mainViewMode]);

  const activeViewGrado = mainViewMode === 'configuracion' ? selectedGrado : draftGrado;
  const activeViewCategoria = mainViewMode === 'configuracion' ? selectedCategoria : draftCategoria;

  const draftCampanaObj = useMemo(
    () => campanas.find((c) => c.id === draftCampanaId) || selectedCampana,
    [campanas, draftCampanaId, selectedCampana]
  );
  const draftConfigGrados = useMemo(
    () => draftCampanaObj?.grados || configGrados,
    [draftCampanaObj, configGrados]
  );

  const categoriasDisponibles = useMemo(
    () => getCategoriasParaGrado(draftGrado, contextCategorias, evaluacionesDisponibles),
    [draftGrado, contextCategorias, evaluacionesDisponibles]
  );

  const handleDraftGradoChange = (nextGrado: number) => {
    setDraftGrado(nextGrado);
    const nextCats = getCategoriasParaGrado(nextGrado, contextCategorias, evaluacionesDisponibles);
    if (nextCats.length > 0 && !nextCats.some((c) => Number(c.id) === Number(draftCategoria))) {
      setDraftCategoria(Number(nextCats[0].id));
    }
  };

  const handleBuscarClick = () => {
    applyFilters({
      campanaId: draftCampanaId,
      grado: draftGrado,
      categoria: draftCategoria,
      year: draftYear,
    });
    setHasExecutedSearch(true);
  };

  const hasPendingFilterChanges =
    hasExecutedSearch &&
    (draftCampanaId !== selectedCampanaId ||
      draftGrado !== selectedGrado ||
      draftCategoria !== selectedCategoria ||
      draftYear !== yearSelected);

  const nombreGrado = getGradoTexto(activeViewGrado);
  const nombreCategoria = categoriaTransform(activeViewCategoria, contextCategorias);

  const gradosPermitidos = useMemo(() => {
    if (allowedGradoIds === null) return gradosDeColegio;
    return gradosDeColegio.filter((g) => allowedGradoIds.includes(g.id));
  }, [allowedGradoIds]);

  const gradoOptions: CustomSelectOption[] = gradosPermitidos.map((g) => {
    const tieneConfig = Object.keys(draftConfigGrados).some(
      (k) => k === String(g.id) || k.startsWith(`${g.id}_`)
    );
    return {
      value: g.id,
      label: g.name.toUpperCase(),
      hasConfigBadge: tieneConfig,
    };
  });

  const categoriaOptions: CustomSelectOption[] = categoriasDisponibles.map((cat) => {
    const key = `${draftGrado}_${cat.id}`;
    const tieneConfig = !!draftConfigGrados[key];
    return {
      value: cat.id,
      label: cat.categoria.toUpperCase(),
      hasConfigBadge: tieneConfig,
    };
  });

  const yearOptions: CustomSelectOption[] = YEARS.map((y) => ({
    value: y,
    label: String(y),
    hasConfigBadge: false,
  }));

  const campanaOptions: CustomSelectOption[] = campanas.map((c) => {
    const configCount = Object.keys(c.grados || {}).length;
    return {
      value: c.id,
      label: c.nombre.toUpperCase(),
      hasConfigBadge: configCount > 0,
      badgeText: `${configCount} ${configCount === 1 ? 'área' : 'áreas'}`,
    };
  });

  const draftEtapasPreview = useMemo(() => {
    const cfgKey = `${draftGrado}_${draftCategoria}`;
    const cfg = draftConfigGrados[cfgKey] || draftConfigGrados[String(draftGrado)] || {};
    const etapas = getEtapasFromConfig(cfg);
    return etapas.map((etapa) => {
      const ev = etapa.evaluacionId
        ? evaluacionesDisponibles.find((item) => item.id === etapa.evaluacionId) || null
        : null;
      return { etapa, evaluacion: ev };
    });
  }, [draftConfigGrados, draftGrado, draftCategoria, evaluacionesDisponibles]);

  const appliedNombreGrado = getGradoTexto(selectedGrado);
  const appliedNombreCategoria = categoriaTransform(selectedCategoria, contextCategorias);
  const displayGradoName =
    selectedCampana && !selectedCampana.isDefault
      ? `${appliedNombreGrado} - ${appliedNombreCategoria.toUpperCase()} (${selectedCampana.nombre})`
      : `${appliedNombreGrado} - ${appliedNombreCategoria.toUpperCase()}`;

  const defaultPageTitle = isSingleUgelScope
    ? `Matriz de Resultados UGEL ${ugelScopeName ? ugelScopeName.toUpperCase() : ''} - ${nombreGrado.toUpperCase()} (${nombreCategoria.toUpperCase()})`
    : `Matriz de Resultados por UGEL - ${nombreGrado.toUpperCase()} (${nombreCategoria.toUpperCase()})`;
  const displayPageTitle = tituloComponente || defaultPageTitle;

  const handleStartEditTitle = () => {
    if (!isAdminMatriz) return;
    setTitleInput(tituloComponente || defaultPageTitle);
    setIsEditingTitle(true);
  };

  const handleCancelEditTitle = () => {
    if (isSavingTitle) return;
    setIsEditingTitle(false);
    setTitleInput('');
  };

  const handleSaveTitle = async () => {
    if (!isAdminMatriz || isSavingTitle) return;
    const trimmed = titleInput.trim();
    if (!trimmed) {
      toast.error('Ingresa un título válido o usa Restablecer.');
      return;
    }
    setIsSavingTitle(true);
    try {
      await saveTituloComponente(trimmed);
      setIsEditingTitle(false);
      toast.success('Título de la Matriz actualizado correctamente.');
    } catch (error) {
      console.error('Error al guardar el título del componente:', error);
      toast.error('No se pudo guardar el título. Intenta nuevamente.');
    } finally {
      setIsSavingTitle(false);
    }
  };

  const handleResetTitle = async () => {
    if (!isAdminMatriz || isSavingTitle) return;
    setIsSavingTitle(true);
    try {
      await saveTituloComponente('');
      setIsEditingTitle(false);
      setTitleInput('');
      toast.success('Se restableció el título predeterminado.');
    } catch (error) {
      console.error('Error al restablecer el título del componente:', error);
      toast.error('No se pudo restablecer el título.');
    } finally {
      setIsSavingTitle(false);
    }
  };

  if (!hasUserLoaded || loadingAcceso) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-slate-600">
          <RiLoader4Line className="text-3xl animate-spin text-blue-600" />
          <p className="text-sm font-medium">Verificando permisos de acceso...</p>
        </div>
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-8 text-center">
          <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <MdLockOutline className="text-3xl" />
          </div>
          <h1 className="text-xl font-bold text-slate-800 mb-2">Acceso Restringido</h1>
          <p className="text-sm text-slate-500 mb-6">
            No cuentas con permisos habilitados para visualizar la Matriz de Resultados. Solicita acceso al administrador del sistema.
          </p>
          <Link
            prefetch={false}
            href="/mi-cuenta"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 transition-colors"
          >
            Volver a Mi Cuenta
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <Head>
        <title>
          {tituloComponente
            ? `${tituloComponente} - EVA`
            : 'Matriz de Resultados Comparativa (EDI, EP1, EP2) - EVA'}
        </title>
      </Head>

      <div className={styles.container}>
        {/* Encabezado / Breadcrumb */}
        <header className={styles.header}>
          <nav className={styles.breadcrumb}>
            <Link
              prefetch={false}
              href={Number(rawRol) === 1 ? '/especialistas/evaluaciones' : '/admin/evaluaciones'}
              className={styles.breadcrumbItem}
            >
              Estudiantes
            </Link>
            <MdChevronRight className={styles.breadcrumbSeparator} />
            <span className={styles.breadcrumbActive}>Matriz de Resultados</span>
          </nav>

          <div className={styles.headerMain}>
            <div className={styles.titleArea}>
              <div className={styles.titleIconBadge}>
                <MdTableChart />
              </div>
              <div className={`${styles.titleTextGroup} flex-1 min-w-0`}>
                {isEditingTitle && isAdminMatriz ? (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full">
                    <input
                      type="text"
                      aria-label="Título del componente"
                      value={titleInput}
                      onChange={(e) => setTitleInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleSaveTitle();
                        } else if (e.key === 'Escape') {
                          e.preventDefault();
                          handleCancelEditTitle();
                        }
                      }}
                      autoFocus
                      maxLength={160}
                      disabled={isSavingTitle}
                      placeholder="Escribe el título del componente..."
                      className="min-h-[40px] w-full sm:min-w-[340px] lg:min-w-[440px] rounded-xl border border-blue-300 bg-white px-3 text-base font-bold text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-60"
                    />
                    <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
                      <button
                        type="button"
                        onClick={handleSaveTitle}
                        disabled={isSavingTitle || !titleInput.trim()}
                        className="inline-flex items-center justify-center gap-1 min-h-[40px] px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                      >
                        {isSavingTitle ? (
                          <RiLoader4Line className="text-base animate-spin" />
                        ) : (
                          <MdCheck className="text-base" />
                        )}
                        <span>{isSavingTitle ? 'Guardando...' : 'Guardar'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleCancelEditTitle}
                        disabled={isSavingTitle}
                        aria-label="Cancelar edición de título"
                        title="Cancelar"
                        className="inline-flex items-center justify-center min-h-[40px] px-2.5 rounded-xl border border-slate-300 bg-white text-slate-600 hover:bg-slate-50 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400 disabled:opacity-50 transition-colors cursor-pointer"
                      >
                        <MdClose className="text-base" />
                      </button>
                      {tituloComponente && (
                        <button
                          type="button"
                          onClick={handleResetTitle}
                          disabled={isSavingTitle}
                          title="Restablecer título automático predeterminado"
                          className="inline-flex items-center justify-center gap-1 min-h-[40px] px-2.5 rounded-xl border border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100 text-xs font-semibold focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 disabled:opacity-50 transition-colors cursor-pointer"
                        >
                          <MdRestartAlt className="text-base" />
                          <span>Restablecer</span>
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 flex-wrap" data-tour="tour-matriz-title">
                    <h1 className={styles.pageTitle}>{displayPageTitle}</h1>
                    {isAdminMatriz && (
                      <button
                        type="button"
                        onClick={handleStartEditTitle}
                        aria-label="Editar título de la matriz"
                        title="Editar título (solo DREP)"
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-blue-600 hover:border-blue-200 hover:bg-blue-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors cursor-pointer shrink-0"
                      >
                        <MdEdit className="text-base" />
                      </button>
                    )}
                  </div>
                )}
                <p className={styles.pageSubtitle}>
                  Monitoreo y progreso longitudinal de resultados por ítems pedagógicos a través de EDI ➔ EP1 ➔ EP2
                </p>
              </div>
            </div>

            <div className={styles.headerActions}>
              <button
                type="button"
                data-tour="tour-matriz-guia-btn"
                onClick={() => setIsTourOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-indigo-200 bg-indigo-50 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition-colors cursor-pointer"
                title="Ver guía interactiva de esta pantalla"
              >
                <MdHelpOutline style={{ fontSize: '1.1rem' }} />
                <span>Guía</span>
              </button>
            </div>
          </div>
        </header>

        {/* Selector de Modo de Visualización: Configuración (solo rol 4) vs Tabla Comparativa vs Gráficos */}
        <div className={styles.mainViewSwitcher} data-tour="tour-matriz-tabs">
          {isAdminMatriz && (
            <button
              type="button"
              className={`${styles.viewSwitcherBtn} ${
                mainViewMode === 'configuracion' ? styles.viewSwitcherBtnActive : ''
              }`}
              onClick={() => setMainViewMode('configuracion')}
            >
              <MdSettings />
              <span>Configuración</span>
            </button>
          )}
          <button
            type="button"
            className={`${styles.viewSwitcherBtn} ${
              mainViewMode === 'tabla' ? styles.viewSwitcherBtnActive : ''
            }`}
            onClick={() => setMainViewMode('tabla')}
          >
            <MdTableChart />
            <span>Tabla Comparativa</span>
          </button>
          <button
            type="button"
            className={`${styles.viewSwitcherBtn} ${
              mainViewMode === 'graficos' ? styles.viewSwitcherBtnActive : ''
            }`}
            onClick={() => setMainViewMode('graficos')}
          >
            <MdBarChart />
            <span>Gráficos y Visualizaciones</span>
            <span className={styles.pillBadge}>7 vistas</span>
          </button>
        </div>

        {/* Barra de Filtros y Selección (en Configuración ya está unificada dentro de PanelConfiguracionMatriz) */}
        {mainViewMode !== 'configuracion' && (
          <section className={styles.toolbarCard} data-tour="tour-matriz-toolbar">
          <div className={styles.filtersRow}>
            {/* Selector de Campaña (borrador) */}
            <CustomSelect
              id="select-campana"
              label="Campaña:"
              icon={<MdCampaign />}
              value={draftCampanaId}
              options={campanaOptions}
              onChange={(val) => setDraftCampanaId(String(val))}
              disabled={loadingConfig}
              className={styles.filterGroup}
            />

            {/* Selector de Grado (borrador) */}
            <CustomSelect
              id="select-grado"
              label="Grado Escolar:"
              icon={<MdSchool />}
              value={draftGrado}
              options={gradoOptions}
              onChange={(val) => handleDraftGradoChange(Number(val))}
              disabled={loadingConfig}
              className={styles.filterGroup}
            />

            {/* Selector de Categoría / Área (borrador) */}
            <CustomSelect
              id="select-categoria"
              label="Área / Categoría:"
              icon={<MdCategory />}
              value={draftCategoria}
              options={categoriaOptions}
              onChange={(val) => setDraftCategoria(Number(val))}
              disabled={loadingConfig}
              className={styles.filterGroup}
            />

            {/* Selector de Año (borrador) */}
            <CustomSelect
              id="select-year"
              label="Año Escolar:"
              icon={<MdDateRange />}
              value={draftYear}
              options={yearOptions}
              onChange={(val) => setDraftYear(Number(val))}
              disabled={loadingConfig}
              className={styles.filterGroupFixed}
            />

            {/* Botones de Buscar / Filtrar y Actualizar */}
            <div className={styles.actionsGroup}>
              <button
                type="button"
                data-tour="tour-matriz-buscar-btn"
                onClick={handleBuscarClick}
                disabled={loadingConfig || loadingMatriz}
                className="inline-flex items-center justify-center gap-2 min-h-[42px] px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-bold shadow-sm hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                title="Consultar y cargar matriz con los filtros seleccionados"
              >
                {loadingMatriz ? (
                  <RiLoader4Line className="text-lg animate-spin" />
                ) : (
                  <MdSearch className="text-lg" />
                )}
                <span>{loadingMatriz ? 'Buscando...' : 'Buscar'}</span>
              </button>

              {hasExecutedSearch && (
                <button
                  type="button"
                  onClick={reloadMatriz}
                  disabled={loadingMatriz || loadingConfig}
                  className={styles.refreshBtn}
                  title="Recalcular matriz comparativa desde el servidor"
                >
                  <MdRefresh className={loadingMatriz ? 'animate-spin' : ''} style={{ fontSize: '1.2rem' }} />
                  <span>Actualizar</span>
                </button>
              )}
            </div>
          </div>

          {/* Badges de Información de las Evaluaciones Asignadas (Vista previa o cargadas) */}
          <div className={styles.evalInfoBar}>
            {draftCampanaObj && (
              <div
                className={styles.evalBadge}
                style={{
                  backgroundColor: draftCampanaObj.isDefault ? '#eff6ff' : '#f5f3ff',
                  color: draftCampanaObj.isDefault ? '#1d4ed8' : '#6d28d9',
                  border: `1px solid ${draftCampanaObj.isDefault ? '#bfdbfe' : '#ddd6fe'}`,
                }}
              >
                <MdCampaign />
                <span>Campaña: {draftCampanaObj.nombre}</span>
              </div>
            )}
            {(hasExecutedSearch && !hasPendingFilterChanges && etapasConfiguradas.length > 0
              ? etapasConfiguradas.map((etapa) => ({
                  etapa,
                  evaluacion: evaluacionesPorEtapa.find((e) => e.etapa.id === etapa.id)?.evaluacion || null,
                }))
              : draftEtapasPreview
            ).map(({ etapa, evaluacion: evalItem }) => {
              const badgeClass =
                etapa.id === 'edi'
                  ? styles.badgeEdi
                  : etapa.id === 'ep1'
                  ? styles.badgeEp1
                  : etapa.id === 'ep2'
                  ? styles.badgeEp2
                  : etapa.id === 'ep3'
                  ? styles.badgeEp3
                  : etapa.id === 'ep4'
                  ? styles.badgeEp4
                  : styles.badgeGeneric;

              return (
                <div key={etapa.id} className={`${styles.evalBadge} ${badgeClass}`}>
                  <strong>{etapa.codigo}:</strong>
                  <span>
                    {evalItem ? evalItem.nombre : 'Sin asignar'}
                  </span>
                </div>
              );
            })}

            {hasPendingFilterChanges && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-700 text-xs font-semibold">
                <MdFilterList />
                Filtros modificados — haz clic en Buscar
              </span>
            )}

            {hasExecutedSearch && !hasPendingFilterChanges && preguntasUnificadas.length > 0 && (
              <div className={styles.evalBadge} style={{ marginLeft: 'auto' }}>
                <MdAssignment />
                <span>{preguntasUnificadas.length} Ítems Evaluados</span>
              </div>
            )}
          </div>
        </section>
        )}

        {/* Vista 1: Configuración de Etapas de Evaluación (exclusiva para Administrador rol 4) */}
        {isAdminMatriz && mainViewMode === 'configuracion' && (
          <PanelConfiguracionMatriz
            evaluaciones={evaluacionesDisponibles}
            configGrados={configGrados}
            onSaveConfig={saveGradoConfig}
            selectedGrado={selectedGrado}
            setSelectedGrado={setSelectedGrado}
            selectedCategoria={selectedCategoria}
            setSelectedCategoria={setSelectedCategoria}
            onNavigateToTabla={() => setMainViewMode('tabla')}
            loadingConfig={loadingConfig}
            campanas={campanas}
            selectedCampanaId={selectedCampanaId}
            onSelectCampana={setSelectedCampanaId}
            onCreateCampana={createCampana}
            onRenameCampana={renameCampana}
            onDeleteCampana={deleteCampana}
          />
        )}

        {/* Estado inicial antes de presionar Buscar en Tabla Comparativa o Gráficos */}
        {mainViewMode !== 'configuracion' && !hasExecutedSearch && (
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-8 sm:p-12 text-center">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-blue-50 border border-blue-100 text-blue-600 flex items-center justify-center">
              <MdSearch className="text-3xl" />
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900 mb-2">
              Selecciona los filtros para consultar la Matriz
            </h2>
            <p className="text-sm text-slate-500 max-w-lg mx-auto mb-5 leading-relaxed">
              Elige la <strong>Campaña</strong>, <strong>Grado Escolar</strong>, <strong>Área</strong> y <strong>Año</strong> en la barra superior y luego presiona <strong>Buscar</strong> para cargar los resultados comparativos.
            </p>
            <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700 mb-6">
              <span>{draftCampanaObj?.nombre || 'Campaña Principal'}</span>
              <span className="text-slate-300">•</span>
              <span>{getGradoTexto(draftGrado).toUpperCase()}</span>
              <span className="text-slate-300">•</span>
              <span>{categoriaTransform(draftCategoria, contextCategorias).toUpperCase()}</span>
              <span className="text-slate-300">•</span>
              <span>{draftYear}</span>
            </div>
            <div>
              <button
                type="button"
                data-tour="tour-matriz-buscar-btn"
                onClick={handleBuscarClick}
                disabled={loadingConfig}
                className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 rounded-xl bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white text-sm font-bold shadow-sm hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:opacity-50 transition-all cursor-pointer"
              >
                <MdSearch className="text-lg" />
                <span>Buscar Resultados</span>
              </button>
            </div>
          </div>
        )}

        {/* Vista 2: Tabla Comparativa Multi-Evaluación */}
        {mainViewMode === 'tabla' && hasExecutedSearch && (
          <TablaMatrizComparativa
            data={matrizRows}
            loading={loadingMatriz || loadingConfig}
            evaluacionEdi={evaluacionEdi}
            evaluacionEp1={evaluacionEp1}
            evaluacionEp2={evaluacionEp2}
            etapas={etapasConfiguradas}
            evaluacionesPorEtapa={evaluacionesPorEtapa}
            preguntas={preguntasUnificadas}
            onReload={reloadMatriz}
            gradoName={displayGradoName}
            yearSelected={yearSelected}
            isSingleUgelView={isSingleUgelScope}
          />
        )}

        {/* Vista 3: Visualizaciones y Toma de Decisiones (7 pestañas) */}
        {mainViewMode === 'graficos' && hasExecutedSearch && (
          <PanelVisualizacionesMatriz
            data={matrizRows}
            loading={loadingMatriz || loadingConfig}
            evaluacionEdi={evaluacionEdi}
            evaluacionEp1={evaluacionEp1}
            evaluacionEp2={evaluacionEp2}
            etapas={etapasConfiguradas}
            evaluacionesPorEtapa={evaluacionesPorEtapa}
            preguntas={preguntasUnificadas}
            gradoName={displayGradoName}
            onReload={reloadMatriz}
            baremo={baremoDecisiones}
            onSaveBaremo={isAdminMatriz ? saveBaremoDecisiones : undefined}
            canConfigure={isAdminMatriz}
            restrictedUgelId={restrictedUgelId}
          />
        )}
      </div>

      {/* Modal de Configuración Persistente por Grado y Categoría (solo rol 4) */}
      {isAdminMatriz && (
        <ConfigurarMatrizModal
          isOpen={isConfigModalOpen}
          onClose={() => setIsConfigModalOpen(false)}
          evaluaciones={evaluacionesDisponibles}
          configGrados={configGrados}
          onSaveConfig={saveGradoConfig}
          initialGradoId={selectedGrado}
          initialCategoriaId={selectedCategoria}
          campanaNombre={selectedCampana?.nombre}
        />
      )}

      {/* Modal de Diagnóstico Pedagógico e Informe Oficial con IA */}
      <DiagnosticoIAModal
        isOpen={isIaModalOpen}
        onClose={() => setIsIaModalOpen(false)}
        gradoName={displayGradoName}
        yearSelected={yearSelected}
        evaluacionEdi={evaluacionEdi}
        evaluacionEp1={evaluacionEp1}
        evaluacionEp2={evaluacionEp2}
        matrizRows={matrizRows}
        preguntas={preguntasUnificadas}
      />
      {/* Tour Guiado / Onboarding Interactivo */}
      <MatrizResultadosSpotlightTour
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
        isAdminMatriz={isAdminMatriz}
        mainViewMode={mainViewMode}
        setMainViewMode={setMainViewMode}
      />
    </>
  );
};

MatrizResultadosPage.Auth = PrivateRouteAdmin;

export default MatrizResultadosPage;
