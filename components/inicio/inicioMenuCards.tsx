import React from 'react';
import {
  SidebarConfigurableRole,
  SidebarOrderMap,
  SidebarPlacementsMap,
  SIDEBAR_SECTIONS_BY_ROLE,
  getResolvedItemsForScope,
} from '@/features/sidebar/sidebarOrderConfig';
import { SidebarLabelKey } from '@/features/sidebar/sidebarLabelsConfig';
import {
  CustomSidebarItem,
  renderCustomSidebarIcon,
} from '@/features/sidebar/customSidebarConfig';
import { PERMISSIONS } from '@/features/utils/permissions';
import { isDeveloperCostosUser } from '@/features/utils/devCostosAccess';
import {
  RiCompass3Line,
  RiFileList3Line,
  RiBarChartBoxLine,
} from 'react-icons/ri';
import {
  MdAccountBalance,
  MdAssignment,
  MdAttachMoney,
  MdPeople,
  MdSettings,
} from 'react-icons/md';
import { FaGlobeAmericas, FaUserGraduate, FaUserTie, FaUsers } from 'react-icons/fa';

export interface InicioMenuSubAction {
  id: string;
  label: string;
  href: string;
  isExternal?: boolean;
  openInNewTab?: boolean;
}

export interface InicioMenuCard {
  id: string;
  label: string;
  description: string;
  href: string;
  isExternal?: boolean;
  openInNewTab?: boolean;
  icon: React.ReactNode;
  subActions?: InicioMenuSubAction[];
}

interface SystemMenuMeta {
  defaultLabel: string;
  description: string;
  href?: string;
  icon: React.ReactNode;
}

const SYSTEM_MENU_META: Record<string, SystemMenuMeta> = {
  // === DOCENTE (menús principales) ===
  docente_gestionEstrategica: {
    defaultLabel: 'Gestión Estratégica',
    description: 'Tablero estratégico, metas FODA y proyección.',
    href: '/docentes/gestion-estrategica',
    icon: <RiCompass3Line className="w-5 h-5" />,
  },
  docente_seguimiento: {
    defaultLabel: 'Seguimiento de aprendizajes',
    description: 'Pruebas y avances de aprendizaje de tus aulas.',
    href: '/docentes/evaluaciones',
    icon: <FaUserGraduate className="w-5 h-5" />,
  },
  docente_estudiantes: {
    defaultLabel: 'Mis Estudiantes',
    description: 'Padrón y gestión de estudiantes asignados.',
    href: '/docentes/estudiantes',
    icon: <FaUsers className="w-5 h-5" />,
  },
  docente_autorreporte: {
    defaultLabel: 'Autorreporte',
    description: 'Autorreporte de conocimientos pedagógicos.',
    href: '/admin/conocimientos-pedagogicos?rol=3',
    icon: <RiFileList3Line className="w-5 h-5" />,
  },

  // === DIRECTOR (menús principales) ===
  director_gestionEstrategica: {
    defaultLabel: 'Gestión Estratégica',
    description: 'Tablero estratégico institucional y metas FODA.',
    href: '/directores/gestion-estrategica',
    icon: <RiCompass3Line className="w-5 h-5" />,
  },
  director_estudiantes: {
    defaultLabel: 'Estudiantes',
    description: 'Padrón de estudiantes y seguimiento de aprendizaje de tu I.E.',
    icon: <FaUserGraduate className="w-5 h-5" />,
  },
  director_docentes: {
    defaultLabel: 'Docentes',
    description: 'Mediación didáctica, usuarios, cobertura curricular y reportes.',
    icon: <FaUserTie className="w-5 h-5" />,
  },
  director_estudiantes_nomina: {
    defaultLabel: 'Padrón de estudiantes',
    description: 'Padrón general de estudiantes de tu I.E.',
    href: '/directores/estudiantes',
    icon: <FaUserGraduate className="w-5 h-5" />,
  },
  director_estudiantes_seguimiento: {
    defaultLabel: 'Seguimiento de aprendizaje',
    description: 'Evaluaciones escolares y logros de aprendizaje.',
    href: '/directores/evaluaciones',
    icon: <MdAssignment className="w-5 h-5" />,
  },
  director_docentes_mediacion: {
    defaultLabel: 'Mediación didáctica',
    description: 'Evaluación y acompañamiento de desempeño docente.',
    href: '/directores/evaluaciones-docentes',
    icon: <MdAssignment className="w-5 h-5" />,
  },
  director_docentes_crearUsuario: {
    defaultLabel: 'Crear usuario',
    description: 'Registro y alta de nuevos profesores en la I.E.',
    href: '/directores/agregar-profesores',
    icon: <FaUserTie className="w-5 h-5" />,
  },
  director_docentes_cobertura: {
    defaultLabel: 'Cobertura curricular',
    description: 'Seguimiento de avance y cobertura curricular escolar.',
    href: '/directores/cobertura-curricular',
    icon: <RiBarChartBoxLine className="w-5 h-5" />,
  },
  director_docentes_reporte: {
    defaultLabel: 'Reporte',
    description: 'Reportes consolidados de gestión educativa.',
    href: '/directores/reporte',
    icon: <RiFileList3Line className="w-5 h-5" />,
  },

  // === ESPECIALISTA (menús principales) ===
  especialista_gestionEstrategica: {
    defaultLabel: 'Gestión Estratégica',
    description: 'Tablero estratégico UGEL y revisión FODA.',
    href: '/especialistas/gestion-estrategica',
    icon: <RiCompass3Line className="w-5 h-5" />,
  },
  especialista_directivos: {
    defaultLabel: 'Directivos',
    description: 'Seguimiento, cobertura curricular y registro de directivos.',
    icon: <MdAccountBalance className="w-5 h-5" />,
  },
  especialista_docentes: {
    defaultLabel: 'Docentes',
    description: 'Usuarios docentes de la UGEL y fichas de autorreporte.',
    icon: <FaUserTie className="w-5 h-5" />,
  },
  especialista_estudiantes: {
    defaultLabel: 'Estudiantes',
    description: 'Seguimiento de aprendizaje y matriz de resultados UGEL.',
    icon: <FaUserGraduate className="w-5 h-5" />,
  },
  especialista_directivos_seguimiento: {
    defaultLabel: 'Seguimiento y retroalimentación',
    description: 'Supervisión y retroalimentación a directivos de la UGEL.',
    href: '/especialistas/evaluaciones-director',
    icon: <MdAssignment className="w-5 h-5" />,
  },
  especialista_directivos_cobertura: {
    defaultLabel: 'Cobertura curricular',
    description: 'Avance de cobertura curricular a nivel institucional.',
    href: '/especialistas/cobertura-curricular',
    icon: <RiBarChartBoxLine className="w-5 h-5" />,
  },
  especialista_directivos_crear: {
    defaultLabel: 'Crear directivo',
    description: 'Registro y actualización de directivos en tu ámbito.',
    href: '/especialistas/agregar-directores',
    icon: <MdAccountBalance className="w-5 h-5" />,
  },
  especialista_docentes_usuarios: {
    defaultLabel: 'Usuarios',
    description: 'Listado y administración de docentes de la UGEL.',
    href: '/admin/docentes/usuarios',
    icon: <FaUserTie className="w-5 h-5" />,
  },
  especialista_autorreporte: {
    defaultLabel: 'Autorreporte',
    description: 'Fichas e instrumentos de autorreporte del especialista.',
    href: '/especialistas/autoreporte',
    icon: <RiFileList3Line className="w-5 h-5" />,
  },
  especialista_estudiantes_seguimiento: {
    defaultLabel: 'Seguimiento de aprendizaje',
    description: 'Evaluaciones generales de estudiantes en la UGEL.',
    href: '/especialistas/evaluaciones',
    icon: <FaUserGraduate className="w-5 h-5" />,
  },
  especialista_estudiantes_matriz: {
    defaultLabel: 'Matriz de Resultados',
    description: 'Matriz consolidada de resultados de tu UGEL.',
    href: '/admin/matriz-resultados',
    icon: <RiBarChartBoxLine className="w-5 h-5" />,
  },

  // === ADMIN / DREP (menús principales) ===
  admin_gestionEstrategica: {
    defaultLabel: 'Gestión Estratégica',
    description: 'Tablero estratégico regional, campañas e indicadores.',
    href: '/admin/gestion-estrategica',
    icon: <RiCompass3Line className="w-5 h-5" />,
  },
  admin_gestionUsuarios: {
    defaultLabel: 'Gestión de Usuarios',
    description: 'Administración de cuentas y solicitudes del sistema.',
    href: '/admin/gestion-usuarios',
    icon: <MdPeople className="w-5 h-5" />,
  },
  admin_configuracion: {
    defaultLabel: 'Configuración',
    description: 'Parámetros globales, personalización y accesos.',
    href: '/admin/configuracion',
    icon: <MdSettings className="w-5 h-5" />,
  },
  admin_pizarra: {
    defaultLabel: 'Pizarra',
    description: 'Tablero y gestión de evaluaciones pedagógicas.',
    href: '/admin/pruebas',
    icon: <MdAssignment className="w-5 h-5" />,
  },
  admin_costos: {
    defaultLabel: 'Costos',
    description: 'Matriz de costos y simulador de estimación cloud.',
    icon: <MdAttachMoney className="w-5 h-5" />,
  },
  admin_matrizCostos: {
    defaultLabel: 'Matriz de Costos',
    description: 'Módulo financiero y matriz de costos.',
    href: '/admin/matriz-costos',
    icon: <MdAttachMoney className="w-5 h-5" />,
  },
  admin_estimacionCostos: {
    defaultLabel: 'Estimación de Costos',
    description: 'Simulador de costos cloud por volumen.',
    href: '/admin/estimacion-costos',
    icon: <MdAttachMoney className="w-5 h-5" />,
  },
  admin_especialistaRegional: {
    defaultLabel: 'Especialista Regional',
    description: 'Registro y gestión de especialistas regionales.',
    icon: <FaGlobeAmericas className="w-5 h-5" />,
  },
  admin_especialistaRegional_crearUsuario: {
    defaultLabel: 'Crear usuario',
    description: 'Registro de especialista regional.',
    href: '/admin/especialista-regional/usuarios-especialistas-regional',
    icon: <FaGlobeAmericas className="w-5 h-5" />,
  },
  admin_especialistas: {
    defaultLabel: 'Especialistas',
    description: 'Creación, seguimiento, cobertura y autorreporte de especialistas.',
    icon: <FaUsers className="w-5 h-5" />,
  },
  admin_especialistas_crearUsuario: {
    defaultLabel: 'Crear usuario',
    description: 'Registro de especialistas.',
    href: '/admin/especialistas/agregar-especialista',
    icon: <FaUsers className="w-5 h-5" />,
  },
  admin_especialistas_seguimiento: {
    defaultLabel: 'Seguimiento y retroalimentacion',
    description: 'Evaluaciones y retroalimentación de especialistas.',
    href: '/admin/especialistas/evaluaciones-especialistas',
    icon: <MdAssignment className="w-5 h-5" />,
  },
  admin_especialistas_cobertura: {
    defaultLabel: 'Cobertura curricular',
    description: 'Cobertura curricular de especialistas.',
    href: '/admin/especialistas/cobertura-curricular',
    icon: <RiBarChartBoxLine className="w-5 h-5" />,
  },
  admin_especialistas_autorreporte: {
    defaultLabel: 'Autorreporte',
    description: 'Autorreporte de especialistas.',
    href: '/admin/conocimientos-pedagogicos?rol=1',
    icon: <RiFileList3Line className="w-5 h-5" />,
  },
  admin_directores: {
    defaultLabel: 'Directores',
    description: 'Gestión, seguimiento y cobertura curricular de directores.',
    icon: <MdAccountBalance className="w-5 h-5" />,
  },
  admin_directores_crearUsuario: {
    defaultLabel: 'Crear usuario',
    description: 'Registro de directores.',
    href: '/especialistas/agregar-directores',
    icon: <MdAccountBalance className="w-5 h-5" />,
  },
  admin_directores_seguimiento: {
    defaultLabel: 'Seguimiento y retroalimentacion',
    description: 'Evaluación de directores.',
    href: '/admin/evaluaciones-directores',
    icon: <MdAssignment className="w-5 h-5" />,
  },
  admin_directores_cobertura: {
    defaultLabel: 'Cobertura curricular',
    description: 'Cobertura curricular de directores.',
    href: '/especialistas/cobertura-curricular',
    icon: <RiBarChartBoxLine className="w-5 h-5" />,
  },
  admin_directores_autorreporte: {
    defaultLabel: 'Autorreporte',
    description: 'Autorreporte de directores.',
    href: '/admin/conocimientos-pedagogicos?rol=2',
    icon: <RiFileList3Line className="w-5 h-5" />,
  },
  admin_docentes: {
    defaultLabel: 'Docentes',
    description: 'Usuarios, seguimiento, cobertura y autorreporte docente.',
    icon: <FaUserTie className="w-5 h-5" />,
  },
  admin_docentes_usuarios: {
    defaultLabel: 'Usuarios',
    description: 'Listado de docentes.',
    href: '/admin/docentes/usuarios',
    icon: <FaUserTie className="w-5 h-5" />,
  },
  admin_docentes_seguimiento: {
    defaultLabel: 'Seguimiento y retroalimentacion',
    description: 'Evaluación docente.',
    href: '/admin/evaluaciones-docentes',
    icon: <MdAssignment className="w-5 h-5" />,
  },
  admin_docentes_cobertura: {
    defaultLabel: 'Cobertura curricular',
    description: 'Cobertura curricular docente.',
    href: '/directores/cobertura-curricular',
    icon: <RiBarChartBoxLine className="w-5 h-5" />,
  },
  admin_docentes_autorreporte: {
    defaultLabel: 'Autorreporte',
    description: 'Autorreporte de docentes.',
    href: '/admin/conocimientos-pedagogicos?rol=3',
    icon: <RiFileList3Line className="w-5 h-5" />,
  },
  admin_estudiantes: {
    defaultLabel: 'Estudiantes',
    description: 'Seguimiento de aprendizaje y matriz regional de resultados.',
    icon: <FaUserGraduate className="w-5 h-5" />,
  },
  admin_estudiantes_seguimiento: {
    defaultLabel: 'Seguimiento de Aprendizaje',
    description: 'Evaluaciones y seguimiento global de estudiantes.',
    href: '/admin/evaluaciones',
    icon: <FaUserGraduate className="w-5 h-5" />,
  },
  admin_estudiantes_matriz: {
    defaultLabel: 'Matriz de Resultados',
    description: 'Consolidado regional de resultados por UGEL.',
    href: '/admin/matriz-resultados',
    icon: <RiBarChartBoxLine className="w-5 h-5" />,
  },
};

export interface BuildInicioMenuCardsParams {
  role: SidebarConfigurableRole;
  rolNum?: number;
  currentUserData: any;
  canSeeGestionEstrategica: boolean;
  canSeeMatriz: boolean;
  hasPermission: (perm: (typeof PERMISSIONS)[keyof typeof PERMISSIONS]) => boolean;
  getLabel: (key: SidebarLabelKey, fallback?: string) => string;
  customItems?: CustomSidebarItem[];
  sidebarOrder?: SidebarOrderMap;
  sidebarPlacements?: SidebarPlacementsMap;
}

const isValidRoute = (route?: string): route is string =>
  Boolean(route && route.trim() !== '' && route !== '#');

export function buildInicioMenuCards(params: BuildInicioMenuCardsParams): InicioMenuCard[] {
  const {
    role,
    rolNum,
    currentUserData,
    canSeeGestionEstrategica,
    canSeeMatriz,
    hasPermission,
    getLabel,
    customItems = [],
    sidebarOrder = {},
    sidebarPlacements = {},
  } = params;

  const isAdminRol4 = rolNum === 4;
  const isRol5 = rolNum === 5;
  const isDevUser = isDeveloperCostosUser(currentUserData);
  const nivelDeInstitucion: number[] = Array.isArray(currentUserData?.nivelDeInstitucion)
    ? currentUserData.nivelDeInstitucion
    : [];

  const isSystemItemVisible = (itemId: string): boolean => {
    switch (itemId) {
      case 'docente_gestionEstrategica':
      case 'director_gestionEstrategica':
      case 'especialista_gestionEstrategica':
        return canSeeGestionEstrategica;
      case 'director_docentes_mediacion':
        return hasPermission(PERMISSIONS.VIEW_MEDIACION_DIDACTICA);
      case 'director_docentes_cobertura':
        return hasPermission(PERMISSIONS.VIEW_COBERTURA_CURRICULAR);
      case 'especialista_directivos_seguimiento':
      case 'especialista_directivos_cobertura':
        return !nivelDeInstitucion.includes(2);
      case 'especialista_estudiantes_matriz':
      case 'admin_estudiantes_matriz':
        return canSeeMatriz;
      case 'admin_configuracion':
      case 'admin_pizarra':
        return isAdminRol4;
      case 'admin_costos':
      case 'admin_matrizCostos':
      case 'admin_estimacionCostos':
        return isAdminRol4 && isDevUser;
      case 'admin_especialistaRegional':
      case 'admin_especialistaRegional_crearUsuario':
      case 'admin_especialistas_seguimiento':
      case 'admin_especialistas_cobertura':
      case 'admin_especialistas_autorreporte':
      case 'admin_directores':
      case 'admin_directores_crearUsuario':
      case 'admin_directores_seguimiento':
      case 'admin_directores_cobertura':
      case 'admin_directores_autorreporte':
      case 'admin_docentes':
      case 'admin_docentes_usuarios':
      case 'admin_docentes_seguimiento':
      case 'admin_docentes_cobertura':
      case 'admin_docentes_autorreporte':
        return !isRol5;
      default:
        return true;
    }
  };

  const scopeOpts = { customItems, sidebarOrder, sidebarPlacements };
  const sections = SIDEBAR_SECTIONS_BY_ROLE[role] || [];
  const cards: InicioMenuCard[] = [];
  const seenCardIds = new Set<string>();

  const resolveFirstChildRoute = (
    parentId: string
  ): { href: string; isExternal?: boolean; openInNewTab?: boolean } | null => {
    const subEntries = getResolvedItemsForScope(role, `sub:${parentId}`, scopeOpts);
    for (const sub of subEntries) {
      if (sub.kind === 'custom' && sub.customItem) {
        const c = sub.customItem;
        if (c.targetType !== 'none' && isValidRoute(c.route)) {
          return {
            href: c.route,
            isExternal: c.targetType === 'external',
            openInNewTab: c.openInNewTab !== false,
          };
        }
      } else if (sub.kind === 'system') {
        if (!isSystemItemVisible(sub.id)) continue;
        const subMeta = SYSTEM_MENU_META[sub.id];
        if (subMeta?.href && isValidRoute(subMeta.href)) {
          return { href: subMeta.href };
        }
      }
    }
    return null;
  };

  const pushCustomRootCard = (cItem: CustomSidebarItem) => {
    if (seenCardIds.has(cItem.id)) return;
    const hasDirectRoute = cItem.targetType !== 'none' && isValidRoute(cItem.route);
    const childTarget = !hasDirectRoute ? resolveFirstChildRoute(cItem.id) : null;
    const targetHref = hasDirectRoute ? cItem.route : childTarget?.href;
    if (!targetHref) return;

    seenCardIds.add(cItem.id);
    const isExternal = hasDirectRoute
      ? cItem.targetType === 'external'
      : Boolean(childTarget?.isExternal);
    const openInNewTab = hasDirectRoute
      ? cItem.openInNewTab !== false
      : childTarget?.openInNewTab;

    cards.push({
      id: cItem.id,
      label: cItem.label,
      description: isExternal
        ? 'Enlace externo configurado en tu menú principal.'
        : 'Acceso rápido desde tu menú principal.',
      href: targetHref,
      isExternal,
      openInNewTab,
      icon: renderCustomSidebarIcon(cItem.iconName, 'w-5 h-5'),
    });
  };

  const pushSystemCard = (itemId: string) => {
    if (seenCardIds.has(itemId) || !isSystemItemVisible(itemId)) return;
    const meta = SYSTEM_MENU_META[itemId];
    if (!meta) return;

    const target = meta.href ? { href: meta.href } : resolveFirstChildRoute(itemId);
    if (!target) return;

    seenCardIds.add(itemId);
    cards.push({
      id: itemId,
      label: getLabel(itemId as SidebarLabelKey, meta.defaultLabel),
      description: meta.description,
      href: target.href,
      isExternal: target.isExternal,
      openInNewTab: target.openInNewTab,
      icon: meta.icon,
    });
  };

  if (role === 'director') {
    // Directores muestran accesos directos homogéneos a Docente:
    // Gestión Estratégica, Seguimiento de aprendizaje y Padrón de estudiantes.
    [
      'director_gestionEstrategica',
      'director_estudiantes_seguimiento',
      'director_estudiantes_nomina',
    ].forEach(pushSystemCard);

    for (const sec of sections) {
      const rootEntries = getResolvedItemsForScope(role, sec.scopeKey, scopeOpts);
      for (const entry of rootEntries) {
        if (entry.kind === 'custom' && entry.customItem) {
          pushCustomRootCard(entry.customItem);
        }
      }
    }
  } else if (role === 'especialista') {
    // Especialistas muestran exactamente 3 tarjetas:
    // 1. Gestión Estratégica, 2. Resultados de aprendizaje,
    // 3. Tarjeta unificada de Desarrollo de liderazgo y desarrollo docente.
    pushSystemCard('especialista_gestionEstrategica');

    const resultadosTarget = resolveFirstChildRoute('especialista_estudiantes');
    if (resultadosTarget && isSystemItemVisible('especialista_estudiantes')) {
      seenCardIds.add('especialista_estudiantes');
      cards.push({
        id: 'especialista_estudiantes',
        label: 'Resultados de aprendizaje',
        description: 'Evaluaciones y matriz de resultados UGEL.',
        href: resultadosTarget.href,
        isExternal: resultadosTarget.isExternal,
        openInNewTab: resultadosTarget.openInNewTab,
        icon: <FaUserGraduate className="w-5 h-5" />,
      });
    }

    const liderazgoTarget = resolveFirstChildRoute('especialista_directivos');
    const docenteTarget = resolveFirstChildRoute('especialista_docentes');
    const unifiedSubActions: InicioMenuSubAction[] = [];

    if (liderazgoTarget && isSystemItemVisible('especialista_directivos')) {
      unifiedSubActions.push({
        id: 'especialista_directivos',
        label: 'Liderazgo',
        href: liderazgoTarget.href,
        isExternal: liderazgoTarget.isExternal,
        openInNewTab: liderazgoTarget.openInNewTab,
      });
    }
    if (docenteTarget && isSystemItemVisible('especialista_docentes')) {
      unifiedSubActions.push({
        id: 'especialista_docentes',
        label: 'Desarrollo docente',
        href: docenteTarget.href,
        isExternal: docenteTarget.isExternal,
        openInNewTab: docenteTarget.openInNewTab,
      });
    }

    if (unifiedSubActions.length > 0) {
      seenCardIds.add('especialista_liderazgo_docente');
      cards.push({
        id: 'especialista_liderazgo_docente',
        label: 'Desarrollo de liderazgo y docente',
        description: 'Acompañamiento a directivos y práctica docente.',
        href: unifiedSubActions[0].href,
        icon: <FaUserTie className="w-5 h-5" />,
        subActions: unifiedSubActions,
      });
    }
  } else {
    for (const sec of sections) {
      const rootEntries = getResolvedItemsForScope(role, sec.scopeKey, scopeOpts);

      for (const entry of rootEntries) {
        if (entry.id === `${role}_inicio` || entry.id === `${role}_miCuenta`) {
          continue;
        }

        if (entry.kind === 'custom' && entry.customItem) {
          pushCustomRootCard(entry.customItem);
          continue;
        }

        pushSystemCard(entry.id);
      }
    }
  }

  // Asegurar que "Gestión Estratégica" vaya siempre primero cuando el usuario tiene acceso
  const geId = `${role}_gestionEstrategica`;
  const geIdx = cards.findIndex((c) => c.id === geId);
  if (geIdx > 0) {
    const [geCard] = cards.splice(geIdx, 1);
    cards.unshift(geCard);
  }

  return cards;
}
