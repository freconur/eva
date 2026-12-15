import React, { useMemo } from 'react';
import {
  MdAutoAwesome,
  MdCompareArrows,
  MdDownload,
  MdEdit,
  MdFilterList,
  MdHelpOutline,
  MdHistory,
  MdPalette,
  MdSave,
  MdSend,
  MdSettings,
  MdTableChart,
  MdToggleOn,
} from 'react-icons/md';
import { RiFileList3Line, RiListCheck2 } from 'react-icons/ri';
import {
  FeatureTourSpotlight,
  FeatureTourStep,
} from '@/components/onboarding/FeatureTourSpotlight';

export const GESTION_ESTRATEGICA_TOUR_STORAGE_PREFIX =
  'eva_onboarding_gestion_estrategica_v1';

export const DREP_CONTINUO_CONFIG_START_STEP_ID = 'cfg-campanas-header';

export type GestionEstrategicaTourRole =
  | 'admin'
  | 'especialista'
  | 'director'
  | 'docente';

export type GestionEstrategicaTourMode = 'matriz' | 'configuracion' | 'continuo';

export const getGestionEstrategicaTourStorageKey = (
  role: GestionEstrategicaTourRole,
  mode: GestionEstrategicaTourMode = 'matriz'
): string => `${GESTION_ESTRATEGICA_TOUR_STORAGE_PREFIX}_${role}_${mode}`;

export interface GestionEstrategicaSpotlightTourProps {
  isOpen: boolean;
  onClose: () => void;
  role: GestionEstrategicaTourRole;
  mode?: GestionEstrategicaTourMode;
  canEditHeroTitle?: boolean;
  hasSaveControls?: boolean;
  hasHistorialBtn?: boolean;
  initialStepId?: string;
  onTabChange?: (tab: 'matriz' | 'configuracion') => void;
}

const buildConfigCoreSteps = (
  onActivateConfigTab?: () => void
): FeatureTourStep[] => {
  const withTab = (step: FeatureTourStep): FeatureTourStep =>
    onActivateConfigTab
      ? { ...step, actionBefore: onActivateConfigTab }
      : step;

  return [
    withTab({
      id: 'cfg-campanas-header',
      target: 'tour-ge-cfg-campanas-header',
      title: 'Resumen de Campañas Activas por Rol',
      badge: 'VISIBILIDAD POR ROL',
      badgeColor: '#0d9488',
      icon: <MdAutoAwesome style={{ color: '#0d9488' }} />,
      actionHint: 'Visualiza cuántas campañas están activas',
      pointerText: 'Revisa activos por rol',
      instruction:
        'Aquí ves al instante cuántas campañas están habilitadas actualmente para Director, Especialista y Docente.',
      whatItDoes:
        'Te da control total antes de liberar nuevas campañas de evaluación hacia las UGEL e II.EE.',
      preferredPosition: 'bottom',
    }),
    withTab({
      id: 'cfg-campanas-lote',
      target: 'tour-ge-cfg-campanas-lote',
      title: 'Filtros por Rol y Acciones Masivas',
      badge: 'FILTROS Y LOTE',
      badgeColor: '#2563eb',
      icon: <MdFilterList style={{ color: '#2563eb' }} />,
      actionHint: 'Filtra y habilita u oculta en lote',
      pointerText: 'Elige rol y filtra aquí',
      instruction:
        'Selecciona primero el rol (Director, Especialista o Docente), filtra entre Todas, Visibles u Ocultas y aplica "Habilitar/Ocultar filtradas".',
      whatItDoes:
        'Ahorra tiempo cuando necesitas publicar o cerrar varias campañas a la vez para un perfil específico.',
      preferredPosition: 'bottom',
    }),
    withTab({
      id: 'cfg-campanas-switches',
      target: 'tour-ge-cfg-campanas-switches',
      title: 'Switches Independientes: Director, Especialista y Docente',
      badge: 'CONTROL INDEPENDIENTE',
      badgeColor: '#059669',
      icon: <MdToggleOn style={{ color: '#059669' }} />,
      actionHint: 'Activa o desactiva por fila en tiempo real',
      pointerText: 'Activa cada rol aquí',
      instruction:
        'Cada fila de campaña cuenta con tres switches independientes (Director, Especialista y Docente) que se guardan de forma inmediata.',
      whatItDoes:
        'Puedes probar una campaña primero con Especialistas antes de habilitarla para Directores y Docentes.',
      preferredPosition: 'top',
    }),
    withTab({
      id: 'cfg-indicadores',
      target: 'tour-ge-cfg-indicadores',
      title: 'Indicadores por Campaña, Grado y Rol',
      badge: 'METAS E INDICADORES',
      badgeColor: '#4f46e5',
      icon: <RiListCheck2 style={{ color: '#4f46e5' }} />,
      actionHint: 'Expande una campaña para redactar o duplicar',
      pointerText: 'Configura indicadores aquí',
      instruction:
        'Despliega cualquier campaña para editar los indicadores de Director, Docente y Especialista, copiar textos entre roles o aplicarlos masivamente.',
      whatItDoes:
        'Esos indicadores aparecen automáticamente como guía y referencia dentro de la Matriz FODA de cada rol.',
      preferredPosition: 'top',
    }),
  ];
};

const buildAdminMatrizCoreSteps = (params: {
  canEditHeroTitle: boolean;
  hasHistorialBtn: boolean;
  hasSaveControls: boolean;
  onActivateMatrizTab?: () => void;
}): FeatureTourStep[] => {
  const {
    canEditHeroTitle,
    hasHistorialBtn,
    hasSaveControls,
    onActivateMatrizTab,
  } = params;
  const withTab = (step: FeatureTourStep): FeatureTourStep =>
    onActivateMatrizTab
      ? { ...step, actionBefore: onActivateMatrizTab }
      : step;

  const list: FeatureTourStep[] = [
    withTab({
      id: 'admin-bienvenida',
      title: 'Matriz Estratégica Regional (DREP)',
      badge: 'GUÍA DREP / ADMIN',
      badgeColor: '#0d9488',
      icon: <MdAutoAwesome style={{ color: '#0d9488' }} />,
      actionHint: 'Consolidado regional, gobernanza UGEL e historial',
      instruction:
        'Desde aquí supervisas las matrices estratégicas por UGEL o a nivel Regional, apruebas propuestas de especialistas y guardas versiones oficiales.',
      whatItDoes:
        'La manito te mostrará en orden las herramientas clave de la matriz y luego pasaremos directamente a Configuración de Campañas.',
    }),
    withTab({
      id: 'admin-switcher',
      target: 'tour-ge-admin-switcher',
      title: 'Matriz Regional vs Configuración de Campañas',
      badge: 'VISTAS DREP',
      badgeColor: '#0284c7',
      icon: <MdSettings style={{ color: '#0284c7' }} />,
      actionHint: 'Cambia entre análisis y configuración',
      pointerText: 'Cambia de vista aquí',
      instruction:
        'Alterna aquí entre el análisis de la Matriz Regional (DREP) y la pestaña de Configuración de Campañas e Indicadores.',
      whatItDoes:
        'Permite configurar visibilidad para Directores, Especialistas y Docentes sin salir del módulo.',
      preferredPosition: 'bottom',
    }),
  ];

  if (canEditHeroTitle) {
    list.push(
      withTab({
        id: 'admin-hero-title',
        target: 'tour-ge-hero-title',
        title: 'Título Editable y Paleta Institucional',
        badge: 'PERSONALIZACIÓN',
        badgeColor: '#4f46e5',
        icon: <MdEdit style={{ color: '#4f46e5' }} />,
        actionHint: 'Haz clic en el lápiz para personalizar por rol',
        pointerText: 'Edita el título aquí',
        instruction:
          'Puedes personalizar el título principal del hero para cada rol (DREP, Especialista, Director y Docente) desde el lápiz y elegir entre 11 paletas cromáticas de 11 tonalidades o un color manual personalizado por rol en el botón "Paleta".',
        whatItDoes:
          'Cada rol verá su título y su paleta aplicada en toda la vista (hero, pestañas, tablas y árboles) y en los reportes exportados.',
        preferredPosition: 'bottom',
      })
    );
  }

  list.push(
    withTab({
      id: 'admin-revisiones',
      target: 'tour-ge-revisiones-btn',
      title: 'Revisiones DREP (Propuestas de Especialistas)',
      badge: 'GOBERNANZA UGEL',
      badgeColor: '#7c3aed',
      icon: <MdCompareArrows style={{ color: '#7c3aed' }} />,
      actionHint: 'Revisa y aprueba cambios de cada UGEL',
      pointerText: 'Revisa propuestas aquí',
      instruction:
        'Cuando un Especialista UGEL envía cambios, verás el contador pendiente aquí para inspeccionar el antes/después y aprobar o descartar.',
      whatItDoes:
        'Nada se publica en la matriz oficial de la UGEL hasta que el DREP aprueba la propuesta.',
      preferredPosition: 'bottom',
    })
  );

  if (hasHistorialBtn) {
    list.push(
      withTab({
        id: 'admin-historial',
        target: 'tour-ge-historial-btn',
        title: 'Historial de Versiones y Restauración',
        badge: 'TRAZABILIDAD',
        badgeColor: '#0284c7',
        icon: <MdHistory style={{ color: '#0284c7' }} />,
        actionHint: 'Consulta versiones anteriores o restaura',
        pointerText: 'Abre el historial aquí',
        instruction:
          'Cada edición aprobada o guardada genera un punto de restauración automático con fecha, autor y detalle.',
        whatItDoes:
          'Garantiza respaldo completo para comparar o revertir cambios en una UGEL si hace falta.',
        preferredPosition: 'bottom',
      })
    );
  }

  list.push(
    withTab({
      id: 'admin-filtros',
      target: 'tour-ge-filtros',
      title: 'Paso 1 y Paso 2: Filtros Regionales',
      badge: 'CARGA OPTIMIZADA',
      badgeColor: '#2563eb',
      icon: <MdFilterList style={{ color: '#2563eb' }} />,
      actionHint: 'Elige Campaña, Año, Área y luego UGEL',
      pointerText: 'Selecciona tus filtros aquí',
      instruction:
        'Selecciona Campaña y Año, luego elige el Área (Paso 1) y finalmente la UGEL o "Regional (Todas las UGELs)" (Paso 2).',
      whatItDoes:
        'Evita consultas innecesarias a Firestore cargando únicamente el cruce regional que necesitas revisar.',
      preferredPosition: 'bottom',
    }),
    withTab({
      id: 'admin-tabs',
      target: 'tour-ge-tabs-nav',
      title: 'Pestañas de Matrices y Nombres Editables',
      badge: 'MATRICES PEDAGÓGICAS',
      badgeColor: '#0d9488',
      icon: <MdTableChart style={{ color: '#0d9488' }} />,
      actionHint: 'Navega por secciones y renómbralas',
      pointerText: 'Explora las matrices aquí',
      instruction:
        'Alterna entre General, Evaluación y Cierre, Matriz FODA, Árboles, Matriz CAME y Hitos y Proyección.',
      whatItDoes:
        'Organiza todo el análisis estratégico y proyecciones longitudinales en un solo tablero unificado.',
      preferredPosition: 'bottom',
    })
  );

  if (hasSaveControls) {
    list.push(
      withTab({
        id: 'admin-save',
        target: 'tour-ge-save-btn',
        title: 'Guardar Versión Oficial DREP',
        badge: 'GUARDAR CAMBIOS',
        badgeColor: '#059669',
        icon: <MdSave style={{ color: '#059669' }} />,
        actionHint: 'Publica la versión oficial vigente',
        pointerText: 'Guarda cambios aquí',
        instruction:
          'Pulsa este botón verde cuando edites la matriz directamente para publicar los cambios oficiales de la UGEL o Regional.',
        whatItDoes:
          'Sincroniza en tiempo real con los especialistas e historial de versiones.',
        preferredPosition: 'top',
      })
    );
  }

  return list;
};

export const GestionEstrategicaSpotlightTour: React.FC<
  GestionEstrategicaSpotlightTourProps
> = ({
  isOpen,
  onClose,
  role,
  mode = 'matriz',
  canEditHeroTitle = false,
  hasSaveControls = false,
  hasHistorialBtn = false,
  initialStepId,
  onTabChange,
}) => {
  const storageKey = getGestionEstrategicaTourStorageKey(role, mode);

  const steps: FeatureTourStep[] = useMemo(() => {
    if (mode === 'continuo' && role === 'admin') {
      const activateMatriz = () => onTabChange?.('matriz');
      const activateConfig = () => onTabChange?.('configuracion');

      return [
        ...buildAdminMatrizCoreSteps({
          canEditHeroTitle,
          hasHistorialBtn,
          hasSaveControls,
          onActivateMatrizTab: activateMatriz,
        }),
        {
          id: 'admin-puente-config',
          target: 'tour-ge-admin-tab-config',
          title: 'Continuar a Configuración de Campañas',
          badge: 'TRANSICIÓN CONTINUA',
          badgeColor: '#0284c7',
          icon: <MdSettings style={{ color: '#0284c7' }} />,
          actionHint: 'Pulsa Siguiente para pasar a Configuración',
          pointerText: 'Pasemos a Configuración',
          instruction:
            'Ahora continuaremos en la pestaña "Configuración de Campañas e Indicadores" para revisar visibilidad por rol y metas.',
          whatItDoes:
            'Al presionar Siguiente cambiaremos automáticamente de pestaña sin interrumpir tu recorrido.',
          preferredPosition: 'bottom',
          actionBefore: activateMatriz,
        },
        ...buildConfigCoreSteps(activateConfig),
        {
          id: 'cfg-final',
          target: 'tour-ge-cfg-guia-btn',
          title: '¡Listo! Ya dominas Gestión y Configuración DREP',
          badge: 'GUÍA COMPLETADA',
          badgeColor: '#10b981',
          icon: <MdHelpOutline style={{ color: '#10b981' }} />,
          actionHint: 'Disponible en ambas pestañas desde Guía',
          pointerText: 'Reabre la guía aquí',
          instruction:
            'Completaste todo el recorrido continuo: Matriz Regional DREP, revisión UGEL, visibilidad por rol e indicadores por campaña.',
          whatItDoes:
            'Pulsa "Guía" en Matriz o en Configuración cuando quieras repetir o repasar cualquier sección.',
          preferredPosition: 'bottom',
          actionBefore: activateConfig,
        },
      ];
    }

    if (mode === 'configuracion') {
      return [
        {
          id: 'cfg-bienvenida',
          title: 'Configuración de Campañas e Indicadores',
          badge: 'CONFIGURACIÓN DREP',
          badgeColor: '#0d9488',
          icon: <MdSettings style={{ color: '#0d9488' }} />,
          actionHint: 'Control centralizado por rol y campaña',
          instruction:
            'Desde esta vista decides qué campañas ven Directores, Especialistas y Docentes, y redactas los indicadores estratégicos que aparecen en sus matrices.',
          whatItDoes:
            'La manito guía te mostrará dónde activar cada switch por rol, filtrar en lote y configurar metas por grado o área.',
        },
        {
          id: 'cfg-switcher',
          target: 'tour-ge-admin-switcher',
          title: 'Alternar entre Matriz DREP y Configuración',
          badge: 'NAVEGACIÓN DREP',
          badgeColor: '#0284c7',
          icon: <MdTableChart style={{ color: '#0284c7' }} />,
          actionHint: 'Cambia de vista en un clic',
          pointerText: 'Cambia de pestaña aquí',
          instruction:
            'Usa estas pestañas superiores para pasar en cualquier momento de la Matriz Estratégica Regional (DREP) a la Configuración de Campañas e Indicadores.',
          whatItDoes:
            'Mantiene separada la operación de revisión/análisis regional de la administración de permisos y metas.',
          preferredPosition: 'bottom',
        },
        ...buildConfigCoreSteps(),
        {
          id: 'cfg-final',
          target: 'tour-ge-cfg-guia-btn',
          title: '¡Configuración Lista para Usar!',
          badge: 'GUÍA COMPLETADA',
          badgeColor: '#10b981',
          icon: <MdHelpOutline style={{ color: '#10b981' }} />,
          actionHint: 'Disponible siempre desde el botón Guía',
          pointerText: 'Reabre esta guía aquí',
          instruction:
            'Ya conoces cómo gestionar la visibilidad independiente por rol y los indicadores de cada campaña.',
          whatItDoes:
            'Pulsa este botón "Guía" cuando quieras repetir el recorrido visual.',
          preferredPosition: 'bottom',
        },
      ];
    }

    if (role === 'admin') {
      return [
        ...buildAdminMatrizCoreSteps({
          canEditHeroTitle,
          hasHistorialBtn,
          hasSaveControls,
        }),
        {
          id: 'admin-final',
          target: 'tour-ge-guia-btn',
          title: '¡Listo! Ya dominas la Gestión DREP',
          badge: 'GUÍA COMPLETADA',
          badgeColor: '#10b981',
          icon: <MdHelpOutline style={{ color: '#10b981' }} />,
          actionHint: 'Reabre este tour cuando lo necesites',
          pointerText: 'Vuelve a abrir la guía',
          instruction:
            'Ya conoces las herramientas de revisión DREP, filtros en dos pasos, matrices pedagógicas y acceso a configuración.',
          whatItDoes:
            'Haz clic en el botón "Guía" en cualquier momento para ver nuevamente el recorrido.',
          preferredPosition: 'bottom',
        },
      ];
    }

    if (role === 'especialista') {
      const espSteps: FeatureTourStep[] = [
        {
          id: 'esp-bienvenida',
          title: 'Gestión Estratégica Territorial (UGEL)',
          badge: 'GUÍA ESPECIALISTA',
          badgeColor: '#0d9488',
          icon: <MdAutoAwesome style={{ color: '#0d9488' }} />,
          actionHint: 'Consolidado territorial UGEL y flujo de revisión',
          instruction:
            'Aquí analizas los resultados consolidados de tu UGEL, elaboras propuestas FODA/CAME y das seguimiento hasta su aprobación por el DREP.',
          whatItDoes:
            'La manito guía te llevará paso a paso por los filtros, envíos a revisión, exportación y matrices.',
        },
        {
          id: 'esp-filtros',
          target: 'tour-ge-filtros',
          title: 'Filtros de Campaña, Área, Característica y Distrito',
          badge: 'SEGMENTACIÓN UGEL',
          badgeColor: '#2563eb',
          icon: <MdFilterList style={{ color: '#2563eb' }} />,
          actionHint: 'Filtra escuelas de tu UGEL con precisión',
          pointerText: 'Filtra tu UGEL aquí',
          instruction:
            'Selecciona la Campaña, el Año, el Área y segmenta resultados por Característica (Unidocente, Multigrado, Polidocente) o Distrito.',
          whatItDoes:
            'Permite focalizar el análisis pedagógico de tu UGEL sin salir de la misma pantalla.',
          preferredPosition: 'bottom',
        },
        {
          id: 'esp-tabs',
          target: 'tour-ge-tabs-nav',
          title: 'Pestañas FODA, Árboles, CAME y Proyección',
          badge: 'MATRICES TERRITORIALES',
          badgeColor: '#0d9488',
          icon: <MdTableChart style={{ color: '#0d9488' }} />,
          actionHint: 'La Matriz CAME se articula con tu FODA',
          pointerText: 'Navega por las matrices',
          instruction:
            'Recorre las pestañas para revisar Evaluación y Cierre, redactar Debilidades/Fortalezas y articular estrategias en la Matriz CAME.',
          whatItDoes:
            'Lo que escribes en FODA alimenta automáticamente las columnas correspondientes en Matriz CAME.',
          preferredPosition: 'bottom',
        },
        {
          id: 'esp-envios',
          target: 'tour-ge-envios-btn',
          title: 'Seguimiento de tus Envíos a Revisión',
          badge: 'ESTADO DREP',
          badgeColor: '#7c3aed',
          icon: <RiFileList3Line style={{ color: '#7c3aed' }} />,
          actionHint: 'Consulta propuestas pendientes o aprobadas',
          pointerText: 'Revisa tus envíos aquí',
          instruction:
            'Abre el historial de propuestas enviadas para tu UGEL: verás si siguen pendientes, fueron aprobadas o si el DREP dejó observaciones.',
          whatItDoes:
            'También puedes retirar un envío pendiente si necesitas corregirlo antes de que lo revisen.',
          preferredPosition: 'bottom',
        },
        {
          id: 'esp-export',
          target: 'tour-ge-export-btn',
          title: 'Exportar Matrices en Excel, PDF o Word',
          badge: 'REPORTES',
          badgeColor: '#0284c7',
          icon: <MdDownload style={{ color: '#0284c7' }} />,
          actionHint: 'Descarga reportes listos para presentar',
          pointerText: 'Descarga reportes aquí',
          instruction:
            'Exporta la información consolidada de tu UGEL en formato Excel, PDF apaisado o documento Word horizontal.',
          whatItDoes:
            'Facilita compartir evidencias territoriales con directivos o reuniones de gestión.',
          preferredPosition: 'bottom',
        },
      ];

      if (hasSaveControls) {
        espSteps.push({
          id: 'esp-save',
          target: 'tour-ge-save-btn',
          title: 'Enviar Cambios a Revisión (DREP)',
          badge: 'ENVIAR PROPUESTA',
          badgeColor: '#059669',
          icon: <MdSend style={{ color: '#059669' }} />,
          actionHint: 'Se guarda borrador local hasta que envíes',
          pointerText: 'Envía tu propuesta aquí',
          instruction:
            'Al editar una celda se resguarda tu borrador local; cuando termines, pulsa este botón para enviar tus propuestas al DREP.',
          whatItDoes:
            'Protege la matriz oficial vigente hasta que el DREP valide e integre los cambios.',
          preferredPosition: 'top',
        });
      }

      espSteps.push({
        id: 'esp-final',
        target: 'tour-ge-guia-btn',
        title: '¡Listo! Ya dominas tu Gestión UGEL',
        badge: 'GUÍA COMPLETADA',
        badgeColor: '#10b981',
        icon: <MdHelpOutline style={{ color: '#10b981' }} />,
        actionHint: 'Disponible siempre desde este botón',
        pointerText: 'Reabre la guía aquí',
        instruction:
          'Ya conoces cómo segmentar tu UGEL, redactar propuestas articuladas y dar seguimiento a las revisiones del DREP.',
        whatItDoes:
          'Puedes volver a activar este tour guiado en cualquier momento pulsando "Guía".',
        preferredPosition: 'bottom',
      });

      return espSteps;
    }

    if (role === 'director') {
      const dirSteps: FeatureTourStep[] = [
        {
          id: 'dir-bienvenida',
          title: 'Gestión Estratégica de tu Institución',
          badge: 'GUÍA DIRECTOR',
          badgeColor: '#0d9488',
          icon: <MdAutoAwesome style={{ color: '#0d9488' }} />,
          actionHint: 'Resultados de tu escuela y metas estratégicas',
          instruction:
            'Este tablero consolida el avance de los grados y secciones de tu institución y te permite registrar tu Matriz FODA, Árboles y Proyecciones.',
          whatItDoes:
            'La manito te mostrará en pasos simples dónde filtrar campañas, cambiar de matriz, exportar y guardar.',
        },
        {
          id: 'dir-filtros',
          target: 'tour-ge-filtros',
          title: 'Campaña Habilitada, Año y Área',
          badge: 'FILTROS DE ESCUELA',
          badgeColor: '#2563eb',
          icon: <MdFilterList style={{ color: '#2563eb' }} />,
          actionHint: 'Elige la campaña activa para Directores',
          pointerText: 'Elige campaña y área',
          instruction:
            'Selecciona la Campaña habilitada para tu rol, el Año escolar y el Área curricular que deseas analizar en tu institución.',
          whatItDoes:
            'Calcula automáticamente los porcentajes por sección y muestra los indicadores definidos para Directores.',
          preferredPosition: 'bottom',
        },
        {
          id: 'dir-tabs',
          target: 'tour-ge-tabs-nav',
          title: 'Vista General y Matrices Estratégicas',
          badge: 'DIAGNÓSTICO Y PLAN',
          badgeColor: '#0d9488',
          icon: <MdTableChart style={{ color: '#0d9488' }} />,
          actionHint: 'Revisa todo junto o sección por sección',
          pointerText: 'Cambia de matriz aquí',
          instruction:
            'Usa General para ver todo el panorama o entra directo a Evaluación y Cierre, Matriz FODA, Árbol de Problemas/Objetivos o Hitos y Proyección.',
          whatItDoes:
            'Mantiene organizado el diagnóstico institucional y los compromisos proyectados por etapa.',
          preferredPosition: 'bottom',
        },
        {
          id: 'dir-export',
          target: 'tour-ge-export-btn',
          title: 'Descargar Matrices en Excel, PDF o Word',
          badge: 'EXPORTACIÓN',
          badgeColor: '#0284c7',
          icon: <MdDownload style={{ color: '#0284c7' }} />,
          actionHint: 'Listo para tus documentos de gestión',
          pointerText: 'Exporta tu matriz aquí',
          instruction:
            'Genera reportes formateados en Excel, PDF apaisado o Word directamente con los resultados y estrategias de tu escuela.',
          whatItDoes:
            'Ahorra tiempo al preparar informes técnico-pedagógicos institucionales.',
          preferredPosition: 'bottom',
        },
      ];

      if (hasSaveControls) {
        dirSteps.push({
          id: 'dir-save',
          target: 'tour-ge-save-btn',
          title: 'Guardar Matriz FODA Institucional',
          badge: 'GUARDADO EN LA NUBE',
          badgeColor: '#059669',
          icon: <MdSave style={{ color: '#059669' }} />,
          actionHint: 'Respalda tus estrategias escolares',
          pointerText: 'Guarda tus cambios aquí',
          instruction:
            'Cuando completes o actualices tus objetivos, causas o proyecciones, haz clic en guardar para persistirlos en la nube.',
          whatItDoes:
            'Mientras editas cuentas con respaldo automático de borrador local para no perder avances.',
          preferredPosition: 'top',
        });
      }

      dirSteps.push({
        id: 'dir-final',
        target: 'tour-ge-guia-btn',
        title: '¡Listo! Ya dominas tu Panel Directivo',
        badge: 'GUÍA COMPLETADA',
        badgeColor: '#10b981',
        icon: <MdHelpOutline style={{ color: '#10b981' }} />,
        actionHint: 'Repite el tour cuando quieras',
        pointerText: 'Abre la guía aquí',
        instruction:
          'Ya sabes cómo consultar tus campañas habilitadas, trabajar cada matriz estratégica y exportar tus reportes.',
        whatItDoes:
          'Pulsa el botón "Guía" en cualquier momento para ver nuevamente este recorrido.',
        preferredPosition: 'bottom',
      });

      return dirSteps;
    }

    // Rol Docente
    const docSteps: FeatureTourStep[] = [
      {
        id: 'doc-bienvenida',
        title: 'Gestión Estratégica de Aula (Docente)',
        badge: 'GUÍA DOCENTE',
        badgeColor: '#4f46e5',
        icon: <MdAutoAwesome style={{ color: '#4f46e5' }} />,
        actionHint: 'Diagnóstico y planificación de tus secciones',
        instruction:
          'Aquí ves los resultados consolidados de tus estudiantes evaluados por área, grado y sección, junto con tu Matriz FODA y metas de aula.',
        whatItDoes:
          'La manito guía te mostrará dónde elegir la campaña asignada, navegar por tus matrices, exportar y guardar.',
      },
      {
        id: 'doc-filtros',
        target: 'tour-ge-filtros',
        title: 'Campaña Asignada, Año y Área',
        badge: 'FILTROS DE AULA',
        badgeColor: '#2563eb',
        icon: <MdFilterList style={{ color: '#2563eb' }} />,
        actionHint: 'Selecciona la campaña habilitada para Docentes',
        pointerText: 'Filtra tus aulas aquí',
        instruction:
          'Elige la Campaña disponible para tu perfil, el Año escolar y el Área curricular que impartes.',
        whatItDoes:
          'Muestra automáticamente el porcentaje de logro de tus estudiantes y las metas pedagógicas definidas para Docentes.',
        preferredPosition: 'bottom',
      },
      {
        id: 'doc-tabs',
        target: 'tour-ge-tabs-nav',
        title: 'Pestañas de Resultados y Estrategias',
        badge: 'PLANIFICACIÓN',
        badgeColor: '#0d9488',
        icon: <MdTableChart style={{ color: '#0d9488' }} />,
        actionHint: 'Alterna entre diagnóstico FODA y proyección',
        pointerText: 'Explora las secciones',
        instruction:
          'Cambia entre General, Evaluación y Cierre, FODA, Árbol de Problemas, Árbol de Objetivos y Proyección por etapas.',
        whatItDoes:
          'Te ayuda a conectar los niveles de logro reales de tus aulas con acciones de mejora concretas.',
        preferredPosition: 'bottom',
      },
      {
        id: 'doc-export',
        target: 'tour-ge-export-btn',
        title: 'Exportar Análisis de Aula',
        badge: 'DESCARGA',
        badgeColor: '#0284c7',
        icon: <MdDownload style={{ color: '#0284c7' }} />,
        actionHint: 'Descarga en Excel, PDF o Word',
        pointerText: 'Descarga tu matriz aquí',
        instruction:
          'Descarga en un clic tu matriz estratégica con los datos de tus secciones para compartir en reuniones pedagógicas o colegiados.',
        whatItDoes:
          'Genera el documento limpio sin capturas manuales.',
        preferredPosition: 'bottom',
      },
    ];

    if (hasSaveControls) {
      docSteps.push({
        id: 'doc-save',
        target: 'tour-ge-save-btn',
        title: 'Guardar Matriz FODA de Aula',
        badge: 'GUARDAR AVANCE',
        badgeColor: '#059669',
        icon: <MdSave style={{ color: '#059669' }} />,
        actionHint: 'Guarda tus estrategias de aula',
        pointerText: 'Guarda tus datos aquí',
        instruction:
          'Haz clic en este botón para guardar tus reflexiones FODA, causas, objetivos y proyecciones de cada sección.',
        whatItDoes:
          'Conserva un borrador local automático mientras escribes para que nunca pierdas información.',
        preferredPosition: 'top',
      });
    }

    docSteps.push({
      id: 'doc-final',
      target: 'tour-ge-guia-btn',
      title: '¡Listo! Ya dominas tu Espacio Docente',
      badge: 'GUÍA COMPLETADA',
      badgeColor: '#10b981',
      icon: <MdHelpOutline style={{ color: '#10b981' }} />,
      actionHint: 'Reabre la guía en cualquier momento',
      pointerText: 'Abre la guía aquí',
      instruction:
        'Ya conoces cómo consultar tus campañas habilitadas, analizar logros de aula y guardar tus matrices estratégicas.',
      whatItDoes:
        'Pulsa "Guía" cuando quieras repetir este recorrido interactivo.',
      preferredPosition: 'bottom',
    });

    return docSteps;
  }, [role, mode, canEditHeroTitle, hasSaveControls, hasHistorialBtn, onTabChange]);

  return (
    <FeatureTourSpotlight
      isOpen={isOpen}
      onClose={onClose}
      steps={steps}
      storageKey={storageKey}
      ariaLabelledBy={`gestion-estrategica-tour-${role}-${mode}`}
      showCursor={true}
      initialStepId={initialStepId}
    />
  );
};

export default GestionEstrategicaSpotlightTour;
