import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { RiLoader4Line, RiFileExcel2Line, RiDownloadLine, RiSparklingLine } from 'react-icons/ri';
import { MdVisibility, MdAnalytics, MdClose, MdViewStream, MdGridView, MdViewModule, MdOutlineDashboardCustomize, MdSettings, MdAdminPanelSettings } from 'react-icons/md';
import { toast } from 'react-toastify';
import { Evaluaciones } from '@/features/types/types';
import { getFirestore, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { app } from '@/firebase/firebase.config';
import { isAdminAuditSession } from '@/features/utils/adminAuditSession';
import ConfirmActionModal, { ConfirmModalVariant } from '@/components/reportes/ConfirmActionModal';

import DirectorLayoutModeSwitch, {
  DirectorLayoutMode,
} from '@/components/reportes/director/DirectorLayoutModeSwitch';
import DirectorBannerModeSwitch from '@/components/reportes/director/DirectorBannerModeSwitch';

interface HeaderControlesReporteProps {
  evaluacion: Evaluaciones;
  styles: any;
  monthSelected?: number;
  setMonthSelected?: (month: number) => void;
  yearSelected?: number;
  years?: number[];
  handleChangeYear?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  chartColumns: number;
  setChartColumns: (cols: number) => void;
  loadingExportEstudiantes: boolean;
  handleExportEstudiantesToExcel: () => void;
  loadingExport: boolean;
  handleExportToExcel: (skipConfirm?: boolean) => void | Promise<void>;
  currentUserData: any;
  loadConsolidado: () => Promise<void>;
  fetchBarGraphicsData: () => Promise<void>;
  fetchReportePreguntas: () => Promise<void>;
  handleGenerarConsolidado: (skipConfirm?: boolean) => Promise<void>;
  loadingConsolidado: boolean;
  hasPieChartData: boolean;
  consolidationStatus: any;
  handleDetenerConsolidado: (skipConfirm?: boolean) => Promise<void>;
  onOpenOrganizer: () => void;
  hideTitle?: boolean;
  bannerMode?: 'compacto' | 'ejecutivo';
  onToggleBannerMode?: (mode: 'compacto' | 'ejecutivo') => void;
  layoutMode?: DirectorLayoutMode;
  onChangeLayoutMode?: (mode: DirectorLayoutMode) => void;
  switcherControls?: React.ReactNode;
}

const HeaderControlesReporte: React.FC<HeaderControlesReporteProps> = ({
  evaluacion,
  styles,
  chartColumns,
  setChartColumns,
  loadingExportEstudiantes,
  handleExportEstudiantesToExcel,
  loadingExport,
  handleExportToExcel,
  currentUserData,
  loadConsolidado,
  fetchBarGraphicsData,
  fetchReportePreguntas,
  handleGenerarConsolidado,
  loadingConsolidado,
  hasPieChartData,
  consolidationStatus,
  handleDetenerConsolidado,
  onOpenOrganizer,
  hideTitle = false,
  bannerMode = 'ejecutivo',
  onToggleBannerMode,
  layoutMode,
  onChangeLayoutMode,
  switcherControls,
}) => {
  const router = useRouter();
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    variant: ConfirmModalVariant;
    action: () => void | Promise<void>;
  } | null>(null);
  const idEvaluacion = evaluacion?.id || (router.query.idEvaluacion as string);
  const [isAuditing, setIsAuditing] = useState(false);

  React.useEffect(() => {
    if (!showActionsMenu) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowActionsMenu(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showActionsMenu]);

  React.useEffect(() => {
    setIsAuditing(isAdminAuditSession());
  }, [currentUserData]);

  const [accionesEspecialistaGlobal, setAccionesEspecialistaGlobal] = useState({
    exportarEstudiantes: true,
    exportarExcel: true,
  });

  React.useEffect(() => {
    const db = getFirestore(app);
    const brandDocRef = doc(db, 'configuracion', 'branding');
    const unsubscribe = onSnapshot(brandDocRef, (docSnap: any) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        if (data.accionesEspecialista) {
          setAccionesEspecialistaGlobal({
            exportarEstudiantes: data.accionesEspecialista.exportarEstudiantes !== false,
            exportarExcel: data.accionesEspecialista.exportarExcel !== false,
          });
        }
      }
    }, (err: any) => {
      console.error("Error al escuchar permisos globales de accionesEspecialista:", err);
    });
    return () => unsubscribe();
  }, []);

  const isAdmin = Boolean(
    currentUserData?.rol === 4 ||
    currentUserData?.perfil?.rol === 4 ||
    isAuditing
  );

  const isEstudiantesPermitted =
    evaluacion?.accionesEspecialista?.exportarEstudiantes !== undefined
      ? evaluacion.accionesEspecialista.exportarEstudiantes === true
      : Boolean(accionesEspecialistaGlobal.exportarEstudiantes);

  const isExcelPermitted =
    evaluacion?.accionesEspecialista?.exportarExcel !== undefined
      ? evaluacion.accionesEspecialista.exportarExcel === true
      : Boolean(accionesEspecialistaGlobal.exportarExcel);

  const showExportEstudiantes = isAdmin || isEstudiantesPermitted;
  const showExportExcel = isAdmin || isExcelPermitted;
  const hasAnyAction = isAdmin || showExportEstudiantes || showExportExcel;

  const handleTogglePermisoEspecialista = async (field: 'exportarEstudiantes' | 'exportarExcel', value: boolean) => {
    try {
      const db = getFirestore(app);

      // 1. Sincronizar en la configuración general (configuracion/branding)
      const brandRef = doc(db, 'configuracion', 'branding');
      await setDoc(
        brandRef,
        {
          accionesEspecialista: {
            ...accionesEspecialistaGlobal,
            [field]: value,
          },
        },
        { merge: true }
      );

      // 2. Sincronizar también en la evaluación actual si existe
      if (idEvaluacion) {
        const evalRef = doc(db, 'evaluaciones', idEvaluacion);
        const currentAcciones = evaluacion?.accionesEspecialista || {
          exportarEstudiantes: true,
          exportarExcel: true,
        };
        const updated = {
          ...currentAcciones,
          [field]: value,
        };
        await setDoc(
          evalRef,
          {
            accionesEspecialista: updated,
          },
          { merge: true }
        );
      }

      toast.success(
        `Permiso "${field === 'exportarEstudiantes' ? 'Exportar Estudiantes' : 'Exportar Excel'}" ${
          value ? 'habilitado' : 'deshabilitado'
        } para especialistas.`
      );
    } catch (err) {
      console.error('Error al actualizar permisos de especialista:', err);
      toast.error('Ocurrió un error al guardar los permisos.');
    }
  };

  return (
    <>
      {!hideTitle && (
        <h1 className={styles.title}>{evaluacion?.nombre?.toUpperCase() || 'REPORTE'}</h1>
      )}

      <div className={styles.toolbar}>
        <div className={styles.controlsGroup}>
          {/* Selector de Layout de Gráficos */}
          <div className={styles.layoutSelector} role="group" aria-label="Columnas de gráficos">
            <button
              type="button"
              onClick={() => setChartColumns(1)}
              className={`${styles.layoutButton} ${chartColumns === 1 ? styles.layoutButtonActive : ''}`}
              title="1 Columna"
              aria-label="Mostrar gráficos en 1 columna"
              aria-pressed={chartColumns === 1}
            >
              <MdViewStream aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setChartColumns(2)}
              className={`${styles.layoutButton} ${chartColumns === 2 ? styles.layoutButtonActive : ''}`}
              title="2 Columnas"
              aria-label="Mostrar gráficos en 2 columnas"
              aria-pressed={chartColumns === 2}
            >
              <MdGridView aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setChartColumns(3)}
              className={`${styles.layoutButton} ${chartColumns === 3 ? styles.layoutButtonActive : ''}`}
              title="3 Columnas"
              aria-label="Mostrar gráficos en 3 columnas"
              aria-pressed={chartColumns === 3}
            >
              <MdViewModule aria-hidden="true" />
            </button>
          </div>

          {/* Botón para abrir Organizador de Gráficos */}
          {evaluacion?.tipoDeEvaluacion === '1' && (
            <button
              type="button"
              onClick={onOpenOrganizer}
              className={`${styles.layoutButton} ml-2 px-2.5 inline-flex items-center gap-1.5 h-[38px] rounded-lg border border-slate-300 bg-transparent hover:bg-slate-50 hover:border-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors cursor-pointer`}
              title="Organizar posición de gráficos"
            >
              <MdOutlineDashboardCustomize className="text-[1.1rem] text-indigo-600" aria-hidden="true" />
              <span className="text-sm font-semibold text-slate-600">Organizar</span>
            </button>
          )}

          {/* Botón Atajo a Configurar Evaluación (Solo Administradores) */}
          {isAdmin && idEvaluacion && (
            <Link
              prefetch={false}
              href={`/admin/evaluaciones/evaluacion/${idEvaluacion}`}
              className={`${styles.layoutButton} ml-2 px-3 inline-flex items-center gap-1.5 h-[38px] rounded-lg border border-slate-300 bg-transparent hover:bg-slate-50 hover:border-slate-400 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 transition-colors no-underline cursor-pointer`}
              title="Configurar y gestionar esta evaluación"
            >
              <MdSettings className="text-[1.1rem] text-indigo-500" aria-hidden="true" />
              <span className="text-sm font-semibold text-slate-600">Configurar</span>
            </Link>
          )}
        </div>

        <div className={styles.exportGroup}>
          {/* Solo en modo compacto (cuando el Hero Banner no está visible) se muestran el selector de evaluación y los switches aquí */}
          {bannerMode === 'compacto' && switcherControls}

          {bannerMode === 'compacto' && onChangeLayoutMode && layoutMode && (
            <DirectorLayoutModeSwitch
              mode={layoutMode}
              onChange={onChangeLayoutMode}
              variant="light"
            />
          )}

          {/* Solo en modo compacto se ofrece el switch para alternar modo de visualización */}
          {bannerMode === 'compacto' && onToggleBannerMode && (
            <DirectorBannerModeSwitch
              mode={bannerMode}
              onChange={onToggleBannerMode}
              variant="light"
            />
          )}

          {hasAnyAction && (
            <div className={styles.customSelectContainer}>
              <button
                type="button"
                onClick={() => setShowActionsMenu(prev => !prev)}
                className={`${styles.customSelectButton} ${showActionsMenu ? styles.customSelectButtonActive : ''}`}
                aria-expanded={showActionsMenu}
                aria-haspopup="menu"
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {loadingExportEstudiantes || loadingExport || loadingConsolidado || consolidationStatus?.status === 'processing' ? (
                    <RiLoader4Line className={styles.loaderIcon} />
                  ) : (
                    <MdOutlineDashboardCustomize style={{ color: '#4f46e5', fontSize: '1.1rem' }} />
                  )}
                  <span>Acciones</span>
                </span>
                <span style={{ fontSize: '0.75rem', opacity: 0.7 }} aria-hidden="true">▼</span>
              </button>

              {showActionsMenu && (
                <>
                  <div className={styles.customSelectOverlay} onClick={() => setShowActionsMenu(false)} />
                  <div className={styles.customSelectDropdown} role="menu" aria-label="Menú de acciones del reporte">
                    {/* Option 1: Exportar Estudiantes */}
                    {showExportEstudiantes && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setShowActionsMenu(false);
                          handleExportEstudiantesToExcel();
                        }}
                        disabled={loadingExportEstudiantes}
                        className={styles.customSelectOption}
                      >
                        <RiFileExcel2Line style={{ color: '#22c55e', fontSize: '1.1rem' }} />
                        <span>{loadingExportEstudiantes ? 'Exportando Estudiantes...' : 'Exportar Estudiantes'}</span>
                      </button>
                    )}

                    {/* Option 2: Exportar Reporte (Excel) */}
                    {showExportExcel && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setShowActionsMenu(false);
                          setPendingConfirm({
                            title: 'Exportar reporte a Excel',
                            description:
                              '¿Deseas generar un archivo Excel con los datos de las evaluaciones?\n\nEsta acción descargará un archivo con todos los datos disponibles.',
                            confirmLabel: 'Exportar Excel',
                            variant: 'primary',
                            action: () => handleExportToExcel(true),
                          });
                        }}
                        disabled={loadingExport}
                        className={styles.customSelectOption}
                      >
                        <RiDownloadLine style={{ color: '#3b82f6', fontSize: '1.1rem' }} />
                        <span>{loadingExport ? 'Exportando Excel...' : 'Exportar Excel'}</span>
                      </button>
                    )}

                    {/* Admin & non-realtime actions */}
                    {isAdmin && !evaluacion?.realtimeEnabled && (
                      <>
                        <div className={styles.divider} />

                        {/* Option 3: Ver Consolidado */}
                        <button
                          type="button"
                          role="menuitem"
                          onClick={async () => {
                            setShowActionsMenu(false);
                            toast.info('⏳ Cargando datos consolidados...');
                            await Promise.all([
                              loadConsolidado(),
                              fetchBarGraphicsData(),
                              fetchReportePreguntas()
                            ]);
                            toast.success('✅ Carga desde Storage completada.');
                          }}
                          className={styles.customSelectOption}
                        >
                          <MdVisibility style={{ color: '#6366f1', fontSize: '1.1rem' }} />
                          <span>Ver Consolidado</span>
                        </button>

                        {/* Option 4: Generar Consolidado */}
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setShowActionsMenu(false);
                            const isProcessing = consolidationStatus?.status === 'processing';
                            setPendingConfirm({
                              title: isProcessing
                                ? 'Forzar reinicio de consolidación'
                                : 'Generar consolidado en segundo plano',
                              description: isProcessing
                                ? `El proceso parece haberse detenido en ${consolidationStatus?.progress || 0}%. ¿Deseas forzar el reinicio de la consolidación?`
                                : 'Esto se ejecutará en el servidor. Podrás cerrar la pestaña y el proceso continuará.',
                              confirmLabel: isProcessing ? 'Forzar reinicio' : 'Generar consolidado',
                              variant: 'warning',
                              action: () => handleGenerarConsolidado(true),
                            });
                          }}
                          disabled={loadingConsolidado || !hasPieChartData || consolidationStatus?.status === 'processing'}
                          className={styles.customSelectOption}
                        >
                          <MdAnalytics style={{ color: '#f59e0b', fontSize: '1.1rem' }} />
                          <span>
                            {consolidationStatus?.status === 'processing'
                              ? `Generando (${consolidationStatus.progress}%)`
                              : loadingConsolidado
                              ? 'Iniciando...'
                              : 'Generar Consolidado'}
                          </span>
                        </button>

                        {/* Option 5 (Conditional): Detener Consolidado */}
                        {consolidationStatus?.status === 'processing' && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setShowActionsMenu(false);
                              setPendingConfirm({
                                title: 'Detener consolidación',
                                description: '¿Deseas detener el proceso de consolidación en curso?',
                                confirmLabel: 'Detener proceso',
                                variant: 'danger',
                                action: () => handleDetenerConsolidado(true),
                              });
                            }}
                            className={styles.customSelectOption}
                            style={{
                              backgroundColor: 'rgba(239, 68, 68, 0.05)',
                              color: '#ef4444',
                              fontWeight: 600
                            }}
                          >
                            <MdClose style={{ color: '#ef4444', fontSize: '1.1rem' }} />
                            <span>Detener Consolidación</span>
                          </button>
                        )}
                      </>
                    )}

                    {/* Admin configuration of Specialist permissions */}
                    {isAdmin && (
                      <>
                        <div className={styles.divider} />
                        <div
                          style={{
                            padding: '8px 12px 4px 12px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            color: '#64748b',
                            textTransform: 'uppercase',
                            letterSpacing: '0.5px',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '4px'
                          }}
                        >
                          <MdAdminPanelSettings style={{ color: '#4f46e5', fontSize: '0.95rem' }} />
                          <span>Permisos Especialistas</span>
                        </div>
                        <label className="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer transition-colors">
                          <input
                            type="checkbox"
                            checked={Boolean(isEstudiantesPermitted)}
                            onChange={(e) => handleTogglePermisoEspecialista('exportarEstudiantes', e.target.checked)}
                            className="w-4 h-4 accent-indigo-600 cursor-pointer"
                          />
                          <span>Permitir Exportar Estudiantes</span>
                        </label>
                        <label className="flex items-center gap-2.5 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer transition-colors">
                          <input
                            type="checkbox"
                            checked={Boolean(isExcelPermitted)}
                            onChange={(e) => handleTogglePermisoEspecialista('exportarExcel', e.target.checked)}
                            className="w-4 h-4 accent-indigo-600 cursor-pointer"
                          />
                          <span>Permitir Exportar Excel</span>
                        </label>
                      </>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Indicador visible de progreso de consolidación en segundo plano */}
      {consolidationStatus?.status === 'processing' && (
        <div className={styles.progressContainer} role="status" aria-live="polite" style={{ marginTop: 0, marginBottom: '1.25rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
            <span className={styles.progressText} style={{ marginBottom: 0 }}>
              Consolidando datos en servidor ({consolidationStatus.progress ?? 0}%)
            </span>
            {isAdmin && (
              <button
                type="button"
                onClick={() =>
                  setPendingConfirm({
                    title: 'Detener consolidación',
                    description: '¿Deseas detener el proceso de consolidación en curso?',
                    confirmLabel: 'Detener proceso',
                    variant: 'danger',
                    action: () => handleDetenerConsolidado(true),
                  })
                }
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 transition-colors cursor-pointer"
              >
                <MdClose aria-hidden="true" />
                <span>Detener</span>
              </button>
            )}
          </div>
          <div className={styles.progressBar}>
            <div
              className={styles.progressFill}
              style={{ width: `${Math.min(100, Math.max(0, Number(consolidationStatus.progress) || 0))}%` }}
            />
          </div>
          {consolidationStatus.message && (
            <div className={styles.progressDetails}>{consolidationStatus.message}</div>
          )}
        </div>
      )}

      <ConfirmActionModal
        isOpen={Boolean(pendingConfirm)}
        title={pendingConfirm?.title || ''}
        description={pendingConfirm?.description || ''}
        confirmLabel={pendingConfirm?.confirmLabel}
        variant={pendingConfirm?.variant}
        onCancel={() => setPendingConfirm(null)}
        onConfirm={async () => {
          const action = pendingConfirm?.action;
          setPendingConfirm(null);
          if (action) {
            await action();
          }
        }}
      />
    </>
  );
};

export default HeaderControlesReporte;
