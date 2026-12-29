import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { toast } from 'react-toastify';
import PrivateRoutesAdmin from '@/components/layouts/PrivateRoutesAdmin';
import { 
  RiSettings4Line, 
  RiPaletteLine,
  RiShieldUserLine,
  RiRocketLine,
  RiLineChartLine,
  RiSideBarLine,
  RiCompass3Line,
} from 'react-icons/ri';
import { MdDonutLarge, MdTableChart, MdTrackChanges } from 'react-icons/md';
import ConfigurarNivelesActuacionModal from '@/modals/ConfigurarNivelesActuacion';
import ConfigurarCategoriasHabilidadesModal from '@/modals/ConfigurarCategoriasHabilidades';
import ConfigurarEvolucionEstudiantesModal from '@/modals/ConfigurarEvolucionEstudiantes';
import ConfigurarMatrizAccesoModal, {
  MATRIZ_ACCESO_ROLE_OPTIONS,
} from '@/modals/ConfigurarMatrizAcceso';
import { useDirectorTabsConfig } from '@/components/reportes/director/useDirectorTabsConfig';
import { useMatrizAccesoConfig } from '@/features/hooks/useMatrizAccesoConfig';
import ConfigurarAccesoGestionEstrategicaModal, {
  GESTION_ESTRATEGICA_ROLE_OPTIONS,
} from '@/modals/ConfigurarAccesoGestionEstrategica';
import { useGestionEstrategicaConfig } from '@/features/hooks/useGestionEstrategicaConfig';
import { useEspecialistasRegionales } from '@/features/hooks/useEspecialistasRegionales';

const ConfiguracionPage = () => {
  const [showNivelesModal, setShowNivelesModal] = useState(false);
  const [showCategoriasHabilidadesModal, setShowCategoriasHabilidadesModal] = useState(false);
  const [showEvolucionModal, setShowEvolucionModal] = useState(false);
  const [savingEspecialistaRegionalDni, setSavingEspecialistaRegionalDni] = useState<string | null>(null);
  const [showMatrizAccesoModal, setShowMatrizAccesoModal] = useState(false);
  const [showAccesoGeModal, setShowAccesoGeModal] = useState(false);
  const {
    especialistasRegionales,
    getEspecialistasRegionales,
    togglePermisoEvolucionRegional,
  } = useEspecialistasRegionales();

  useEffect(() => {
    if (!showEvolucionModal) return;
    const unsubscribe = getEspecialistasRegionales();
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showEvolucionModal]);

  const handleToggleEspecialistaRegionalEvolucion = async (dni: string, enabled: boolean) => {
    try {
      setSavingEspecialistaRegionalDni(dni);
      await togglePermisoEvolucionRegional(dni, enabled);
      toast.success(
        enabled
          ? 'Permiso de Evolución de Estudiantes habilitado'
          : 'Permiso de Evolución de Estudiantes revocado'
      );
    } catch (error) {
      console.error('Error al actualizar permiso de Especialista Regional:', error);
      toast.error('No se pudo actualizar el permiso del Especialista Regional');
    } finally {
      setSavingEspecialistaRegionalDni(null);
    }
  };
  const {
    evolucionVisibilityByRole,
    evolucionNivelesByRole,
    evolucionExportByRole,
    evolucionExportNivelesByRole,
    evolucionQrByRole,
    evolucionPhotosByRole,
    evolucionCategoriasRingByRole,
    evolucionCategoriasRingNivelesByRole,
    saveEvolucionVisibilityByRole,
    saveEvolucionNivelByRole,
    saveEvolucionExportByRole,
    saveEvolucionExportNivelByRole,
    saveEvolucionQrByRole,
    saveEvolucionPhotosByRole,
    saveEvolucionCategoriasRingByRole,
    saveEvolucionCategoriasRingNivelByRole,
    isSaving,
  } = useDirectorTabsConfig();
  const {
    accesoRoles: matrizAccesoRoles,
    loading: loadingMatrizAcceso,
    isSaving: isSavingMatrizAcceso,
    saveAccesoRol: saveMatrizAccesoRol,
    saveAccesoNivelRol: saveMatrizAccesoNivelRol,
  } = useMatrizAccesoConfig();

  const activeMatrizRolesCount = MATRIZ_ACCESO_ROLE_OPTIONS.filter(
    (opt) => matrizAccesoRoles[opt.key]
  ).length;
  const {
    accesoConfig: accesoGe,
    loading: loadingAccesoGe,
    isSaving: isSavingAccesoGe,
    toggleGlobalEnabled: toggleGeGlobal,
    toggleRolAcceso: toggleGeRol,
    toggleRolNivelAcceso: toggleGeNivel,
  } = useGestionEstrategicaConfig();
  const activeGeRolesCount = accesoGe.enabled
    ? GESTION_ESTRATEGICA_ROLE_OPTIONS.filter((opt) => accesoGe.roles[opt.key]).length
    : 0;
  const activeEvolucionVisibilityRolesCount = (['docente', 'director', 'especialista'] as const).filter(
    (role) => evolucionVisibilityByRole?.[role] !== false
  ).length;
  const activeEvolucionExportRolesCount = (['docente', 'director', 'especialista'] as const).filter(
    (role) => evolucionExportByRole?.[role] !== false
  ).length;

  return (
    <div className="p-6 max-w-7xl mx-auto min-h-screen">
      {showNivelesModal && (
        <ConfigurarNivelesActuacionModal
          showModal={showNivelesModal}
          handleClose={() => setShowNivelesModal(false)}
        />
      )}
      {showCategoriasHabilidadesModal && (
        <ConfigurarCategoriasHabilidadesModal
          showModal={showCategoriasHabilidadesModal}
          handleClose={() => setShowCategoriasHabilidadesModal(false)}
        />
      )}
      {showEvolucionModal && (
        <ConfigurarEvolucionEstudiantesModal
          showModal={showEvolucionModal}
          handleClose={() => setShowEvolucionModal(false)}
          evolucionVisibilityByRole={evolucionVisibilityByRole}
          evolucionNivelesByRole={evolucionNivelesByRole}
          evolucionExportByRole={evolucionExportByRole}
          evolucionExportNivelesByRole={evolucionExportNivelesByRole}
          evolucionQrByRole={evolucionQrByRole}
          evolucionPhotosByRole={evolucionPhotosByRole}
          evolucionCategoriasRingByRole={evolucionCategoriasRingByRole}
          evolucionCategoriasRingNivelesByRole={evolucionCategoriasRingNivelesByRole}
          isSaving={isSaving}
          onToggleVisibilityRole={saveEvolucionVisibilityByRole}
          onToggleNivelRole={saveEvolucionNivelByRole}
          onToggleExportRole={saveEvolucionExportByRole}
          onToggleExportNivelRole={saveEvolucionExportNivelByRole}
          onToggleQrRole={saveEvolucionQrByRole}
          onTogglePhotosRole={saveEvolucionPhotosByRole}
          onToggleCategoriasRingRole={saveEvolucionCategoriasRingByRole}
          onToggleCategoriasRingNivelRole={saveEvolucionCategoriasRingNivelByRole}
          especialistasRegionales={especialistasRegionales}
          savingEspecialistaRegionalDni={savingEspecialistaRegionalDni}
          onToggleEspecialistaRegionalEvolucion={handleToggleEspecialistaRegionalEvolucion}
        />
      )}
      {showMatrizAccesoModal && (
        <ConfigurarMatrizAccesoModal
          showModal={showMatrizAccesoModal}
          handleClose={() => setShowMatrizAccesoModal(false)}
          accesoRoles={matrizAccesoRoles}
          loading={loadingMatrizAcceso}
          isSaving={isSavingMatrizAcceso}
          onToggleAccesoRol={saveMatrizAccesoRol}
          onToggleAccesoNivelRol={saveMatrizAccesoNivelRol}
        />
      )}
      {showAccesoGeModal && (
        <ConfigurarAccesoGestionEstrategicaModal
          showModal={showAccesoGeModal}
          handleClose={() => setShowAccesoGeModal(false)}
          accesoConfig={accesoGe}
          loading={loadingAccesoGe}
          isSaving={isSavingAccesoGe}
          onToggleGlobal={toggleGeGlobal}
          onToggleRol={toggleGeRol}
          onToggleNivel={toggleGeNivel}
        />
      )}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8 pb-4 border-b border-slate-200">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-800 flex items-center gap-2">
            <RiSettings4Line className="text-blue-600 animate-spin-slow" />
            Configuración del Sistema
          </h1>
          <p className="text-slate-500 mt-1 text-sm">
            Gestiona la apariencia visual del portal, colores, permisos de acciones, niveles pedagógicos y actualizaciones.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-6xl">
        {/* Card: Personalización de Marca */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group w-full flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center mb-4 group-hover:bg-violet-600 group-hover:text-white transition-all duration-300">
              <RiPaletteLine className="text-2xl" />
            </div>
            <h2 className="text-lg font-bold text-slate-800 mb-1">Personalización de Marca</h2>
            <p className="text-slate-500 text-sm mb-4">
              Gestiona los colores del tema general, página de login, barra lateral y tarjetas de cursos.
            </p>
          </div>
          <Link prefetch={false} href="/admin/configuracion/personalizacion" className="text-sm font-semibold text-violet-600 hover:text-violet-700 transition-colors">
            Personalizar Estilos →
          </Link>
        </div>

        {/* Card: Menú y Navegación (Sidebar) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group w-full flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-4 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
              <RiSideBarLine className="text-2xl" />
            </div>
            <h2 className="text-lg font-bold text-slate-800 mb-1">Menú y Navegación (Sidebar)</h2>
            <p className="text-slate-500 text-sm mb-4">
              Personaliza los nombres de las opciones del menú por rol y gestiona menús o enlaces personalizados del sidebar.
            </p>
          </div>
          <Link prefetch={false} href="/admin/configuracion/menu-lateral" className="text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors">
            Gestionar Menú Lateral →
          </Link>
        </div>

        {/* Card: Niveles por Actuación (Evaluaciones Progresivas) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group w-full flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mb-4 group-hover:bg-blue-600 group-hover:text-white transition-all duration-300">
              <MdDonutLarge className="text-2xl" />
            </div>
            <h2 className="text-lg font-bold text-slate-800 mb-1">Niveles por Actuación</h2>
            <p className="text-slate-500 text-sm mb-4">
              Configura globalmente la escala de 4 niveles formativos (Por desarrollo, Iniciándose, Consolidación, Autonomía) para la Diana Polar y reportes progresivos.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowNivelesModal(true)}
            className="text-left text-sm font-semibold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
          >
            Configurar Niveles Globales →
          </button>
        </div>

        {/* Card: Categorías de Habilidades (Anillo Diana Polar) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group w-full flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center mb-4 group-hover:bg-sky-600 group-hover:text-white transition-all duration-300">
              <MdTrackChanges className="text-2xl" />
            </div>
            <h2 className="text-lg font-bold text-slate-800 mb-1">Categorías de Habilidades</h2>
            <p className="text-slate-500 text-sm mb-4">
              Define esquemas reutilizables de categorías por rangos de preguntas para el anillo exterior de la Diana Polar y asígnalos manualmente a las evaluaciones compatibles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCategoriasHabilidadesModal(true)}
            className="text-left text-sm font-semibold text-sky-600 hover:text-sky-700 transition-colors cursor-pointer"
          >
            Configurar y Asignar Categorías →
          </button>
        </div>

        {/* Card: Permisos de Acciones de Reportes */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group w-full flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center mb-4 group-hover:bg-amber-600 group-hover:text-white transition-all duration-300">
              <RiShieldUserLine className="text-2xl" />
            </div>
            <h2 className="text-lg font-bold text-slate-800 mb-1">Permisos de Reportes (Acciones)</h2>
            <p className="text-slate-500 text-sm mb-4">
              Configura globalmente los permisos de exportación (Excel, PDF) y descargas visibles para Directores y Especialistas.
            </p>
          </div>
          <Link prefetch={false} href="/admin/configuracion/permisos-reportes" className="text-sm font-semibold text-amber-600 hover:text-amber-700 transition-colors">
            Configurar Permisos →
          </Link>
        </div>

        {/* Card: Control de Actualizaciones */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group w-full flex flex-col justify-between">
          <div>
            <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mb-4 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300">
              <RiRocketLine className="text-2xl" />
            </div>
            <h2 className="text-lg font-bold text-slate-800 mb-1">Control de Actualizaciones</h2>
            <p className="text-slate-500 text-sm mb-4">
              Gestiona y notifica en tiempo real los nuevos despliegues a los usuarios conectados para que actualicen su navegador sin perder datos.
            </p>
          </div>
          <Link prefetch={false} href="/admin/configuracion/actualizaciones" className="text-sm font-semibold text-emerald-600 hover:text-emerald-700 transition-colors">
            Gestionar Versiones →
          </Link>
        </div>

        {/* Card: Pestaña Evolución de Estudiantes (Diana Polar & Progresión) */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group w-full flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
                <RiLineChartLine className="text-2xl" />
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
                  activeEvolucionVisibilityRolesCount > 0
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    activeEvolucionVisibilityRolesCount > 0
                      ? 'bg-emerald-500 animate-pulse'
                      : 'bg-slate-400'
                  }`}
                />
                {activeEvolucionVisibilityRolesCount > 0
                  ? `${activeEvolucionVisibilityRolesCount} de 3 activos`
                  : 'Oculto para todos'}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-800 mb-1">
              Evolución de Estudiantes
            </h2>
            <p className="text-slate-500 text-sm mb-4">
              Controla la visibilidad global de la pestaña de Evolución de Estudiantes y los permisos por rol para docentes, directores y especialistas.
            </p>
          </div>
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowEvolucionModal(true)}
              className="text-left text-sm font-semibold text-indigo-600 hover:text-indigo-700 transition-colors cursor-pointer"
            >
              Configurar permisos y visibilidad →
            </button>
            <span className="text-xs font-medium text-slate-500 shrink-0">
              PDF: {activeEvolucionExportRolesCount}/3 roles
            </span>
          </div>
        </div>

        {/* Card: Acceso a Matriz de Resultados */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group w-full flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center group-hover:bg-cyan-600 group-hover:text-white transition-all duration-300">
                <MdTableChart className="text-2xl" />
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
                  activeMatrizRolesCount > 0
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    activeMatrizRolesCount > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                {activeMatrizRolesCount} de {MATRIZ_ACCESO_ROLE_OPTIONS.length} activos
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-800 mb-1">
              Acceso a Matriz de Resultados
            </h2>
            <p className="text-slate-500 text-sm mb-4">
              Habilita la opción de Matriz de Resultados en el sidebar y controla el acceso por rol. La pestaña Configuración sigue siendo exclusiva del Administrador (Rol 4).
            </p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowMatrizAccesoModal(true)}
              className="text-left text-sm font-semibold text-cyan-600 hover:text-cyan-700 transition-colors cursor-pointer"
            >
              Configurar acceso por rol →
            </button>
            <span className="text-xs font-medium text-slate-500 shrink-0">
              Solo lectura
            </span>
          </div>
        </div>

        {/* Card: Acceso a Gestión Estratégica */}
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-all group w-full flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center group-hover:bg-teal-600 group-hover:text-white transition-all duration-300">
                <RiCompass3Line className="text-2xl" />
              </div>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-all ${
                  accesoGe.enabled && activeGeRolesCount > 0
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-slate-100 text-slate-500 border-slate-200'
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    accesoGe.enabled && activeGeRolesCount > 0
                      ? 'bg-emerald-500 animate-pulse'
                      : 'bg-slate-400'
                  }`}
                />
                {accesoGe.enabled
                  ? `${activeGeRolesCount} de ${GESTION_ESTRATEGICA_ROLE_OPTIONS.length} roles`
                  : 'Inhabilitado'}
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-800 mb-1">
              Acceso a Gestión Estratégica
            </h2>
            <p className="text-slate-500 text-sm mb-4">
              Habilita o inhabilita el módulo de Gestión Estratégica (Matriz FODA y tableros) por rol y nivel educativo.
            </p>
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowAccesoGeModal(true)}
              className="text-left text-sm font-semibold text-teal-600 hover:text-teal-700 transition-colors cursor-pointer"
            >
              Configurar acceso por rol y nivel →
            </button>
            <span className="text-xs font-medium text-slate-500 shrink-0">
              Admin siempre activo
            </span>
          </div>
        </div>
      </div>

    </div>
  );
};

ConfiguracionPage.Auth = PrivateRoutesAdmin;

export default ConfiguracionPage;
