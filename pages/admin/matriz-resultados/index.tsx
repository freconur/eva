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
} from 'react-icons/md';
import { RiLoader4Line } from 'react-icons/ri';
import PrivateRouteAdmin from '@/components/layouts/PrivateRoutesAdmin';
import TablaMatrizComparativa from '@/components/reportes/TablaMatrizComparativa';
import PanelVisualizacionesMatriz from '@/components/reportes/PanelVisualizacionesMatriz';
import PanelConfiguracionMatriz from '@/components/reportes/PanelConfiguracionMatriz';
import MatrizResultadosSpotlightTour, {
  MATRIZ_ONBOARDING_STORAGE_KEY,
} from '@/components/reportes/MatrizResultadosSpotlightTour';
import ConfigurarMatrizModal from '@/components/modals/ConfigurarMatrizModal';
import DiagnosticoIAModal from '@/components/modals/DiagnosticoIAModal';
import { useMatrizResultados } from '@/features/hooks/useMatrizResultados';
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
    reloadMatriz,
  } = useMatrizResultados({ restrictedUgelId, allowedGradoIds });

  const [isConfigModalOpen, setIsConfigModalOpen] = useState<boolean>(false);
  const [isIaModalOpen, setIsIaModalOpen] = useState<boolean>(false);
  const [mainViewMode, setMainViewMode] = useState<'configuracion' | 'tabla' | 'graficos'>(
    isAdminMatriz ? 'configuracion' : 'tabla'
  );
  const [hasInitializedView, setHasInitializedView] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState<boolean>(false);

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

  const categoriasDisponibles = getCategoriasParaGrado(
    selectedGrado,
    contextCategorias,
    evaluacionesDisponibles
  );

  const nombreGrado = getGradoTexto(selectedGrado);
  const nombreCategoria = categoriaTransform(selectedCategoria, contextCategorias);

  const gradosPermitidos = useMemo(() => {
    if (allowedGradoIds === null) return gradosDeColegio;
    return gradosDeColegio.filter((g) => allowedGradoIds.includes(g.id));
  }, [allowedGradoIds]);

  const gradoOptions: CustomSelectOption[] = gradosPermitidos.map((g) => {
    const tieneConfig = Object.keys(configGrados).some(
      (k) => k === String(g.id) || k.startsWith(`${g.id}_`)
    );
    return {
      value: g.id,
      label: g.name.toUpperCase(),
      hasConfigBadge: tieneConfig,
    };
  });

  const categoriaOptions: CustomSelectOption[] = categoriasDisponibles.map((cat) => {
    const key = `${selectedGrado}_${cat.id}`;
    const tieneConfig = !!configGrados[key];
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

  const displayGradoName =
    selectedCampana && !selectedCampana.isDefault
      ? `${nombreGrado} - ${nombreCategoria.toUpperCase()} (${selectedCampana.nombre})`
      : `${nombreGrado} - ${nombreCategoria.toUpperCase()}`;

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
        <title>Matriz de Resultados Comparativa (EDI, EP1, EP2) - EVA</title>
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
              <div className={styles.titleTextGroup}>
                <h1 className={styles.pageTitle}>
                  {isSingleUgelScope
                    ? `Matriz de Resultados UGEL ${ugelScopeName ? ugelScopeName.toUpperCase() : ''} - ${nombreGrado.toUpperCase()} (${nombreCategoria.toUpperCase()})`
                    : `Matriz de Resultados por UGEL - ${nombreGrado.toUpperCase()} (${nombreCategoria.toUpperCase()})`}
                </h1>
                <p className={styles.pageSubtitle}>
                  Monitoreo y progreso longitudinal de resultados por ítems pedagógicos a través de EDI ➔ EP1 ➔ EP2
                </p>
              </div>
            </div>

            <div className={styles.headerActions}>
              <button
                type="button"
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
            {/* Selector de Campaña */}
            <CustomSelect
              id="select-campana"
              label="Campaña:"
              icon={<MdCampaign />}
              value={selectedCampanaId}
              options={campanaOptions}
              onChange={(val) => setSelectedCampanaId(String(val))}
              disabled={loadingConfig}
              className={styles.filterGroup}
            />

            {/* Selector de Grado */}
            <CustomSelect
              id="select-grado"
              label="Grado Escolar:"
              icon={<MdSchool />}
              value={selectedGrado}
              options={gradoOptions}
              onChange={(val) => setSelectedGrado(Number(val))}
              disabled={loadingConfig}
              className={styles.filterGroup}
            />

            {/* Selector de Categoría / Área */}
            <CustomSelect
              id="select-categoria"
              label="Área / Categoría:"
              icon={<MdCategory />}
              value={selectedCategoria}
              options={categoriaOptions}
              onChange={(val) => setSelectedCategoria(Number(val))}
              disabled={loadingConfig}
              className={styles.filterGroup}
            />

            {/* Selector de Año */}
            <CustomSelect
              id="select-year"
              label="Año Escolar:"
              icon={<MdDateRange />}
              value={yearSelected}
              options={yearOptions}
              onChange={(val) => setYearSelected(Number(val))}
              disabled={loadingConfig}
              className={styles.filterGroupFixed}
            />

            {/* Botón Actualizar */}
            <div className={styles.actionsGroup}>
              <button
                type="button"
                onClick={reloadMatriz}
                disabled={loadingMatriz}
                className={styles.refreshBtn}
                title="Recalcular matriz comparativa"
              >
                <MdRefresh style={{ fontSize: '1.2rem' }} />
                <span>Actualizar</span>
              </button>
            </div>
          </div>

          {/* Badges de Información de las Evaluaciones Asignadas (Dinámico) */}
          <div className={styles.evalInfoBar}>
            {selectedCampana && (
              <div
                className={styles.evalBadge}
                style={{
                  backgroundColor: selectedCampana.isDefault ? '#eff6ff' : '#f5f3ff',
                  color: selectedCampana.isDefault ? '#1d4ed8' : '#6d28d9',
                  border: `1px solid ${selectedCampana.isDefault ? '#bfdbfe' : '#ddd6fe'}`,
                }}
              >
                <MdCampaign />
                <span>Campaña: {selectedCampana.nombre}</span>
              </div>
            )}
            {etapasConfiguradas.length > 0 ? (
              etapasConfiguradas.map((etapa) => {
                const evalItem = evaluacionesPorEtapa.find((e) => e.etapa.id === etapa.id)?.evaluacion;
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
                      {evalItem ? evalItem.nombre : 'Sin asignar (Configure en la pestaña Configuración)'}
                    </span>
                  </div>
                );
              })
            ) : (
              <>
                <div className={`${styles.evalBadge} ${styles.badgeEdi}`}>
                  <strong>EDI:</strong>
                  <span>{evaluacionEdi ? evaluacionEdi.nombre : 'Sin asignar'}</span>
                </div>
                <div className={`${styles.evalBadge} ${styles.badgeEp1}`}>
                  <strong>EP1:</strong>
                  <span>{evaluacionEp1 ? evaluacionEp1.nombre : 'Sin asignar'}</span>
                </div>
                <div className={`${styles.evalBadge} ${styles.badgeEp2}`}>
                  <strong>EP2:</strong>
                  <span>{evaluacionEp2 ? evaluacionEp2.nombre : 'Sin asignar'}</span>
                </div>
              </>
            )}

            {preguntasUnificadas.length > 0 && (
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

        {/* Vista 2: Tabla Comparativa Multi-Evaluación */}
        {mainViewMode === 'tabla' && (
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
        {mainViewMode === 'graficos' && (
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
