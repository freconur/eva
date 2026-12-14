import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link';
import { useRolUsers } from '@/features/hooks/useRolUsers';
import SidebarRegional from './SidebarRegional';
import styles from './sidebar.module.css'
import { FaUserGraduate, FaUserTie } from 'react-icons/fa';
import { MdAccountCircle, MdAssignment, MdHome } from 'react-icons/md';
import { RiCompass3Line } from 'react-icons/ri';
import { IoIosArrowDown, IoIosArrowForward, IoIosArrowBack } from "react-icons/io";
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { useSidebarLabels } from '@/features/context/SidebarLabelsContext';
import { SidebarLabelKey } from '@/features/sidebar/sidebarLabelsConfig';
import CustomSidebarRenderer from './CustomSidebarRenderer';
import SidebarShapeBackdrop from './SidebarShapeBackdrop';
import {
  ResolvedScopeItem,
  getResolvedItemsForScope,
} from '@/features/sidebar/sidebarOrderConfig';
import { useSidebarFlyoutPosition } from '@/features/hooks/useSidebarFlyoutPosition';
import PermissionGate from '@/components/permissions/PermissionGate';
import { PERMISSIONS } from '@/features/utils/permissions';
import { useRouter } from 'next/router';
import { getUserInstitutionLevels } from '@/features/hooks/useMatrizAccesoConfig';
import {
  useGestionEstrategicaConfig,
  canUserAccessGestionEstrategica,
} from '@/features/hooks/useGestionEstrategicaConfig';

interface Props {
  showSidebar: boolean
}

const SidebarDirectores = ({ showSidebar }: Props) => {
  const router = useRouter();
  const { showSidebarValue, toggleSidebarCollapsed } = useRolUsers()
  const { currentUserData, isSidebarCollapsed } = useGlobalContext()
  const { getLabel, customItems, sidebarOrder, sidebarPlacements } = useSidebarLabels()
  const { accesoConfig: accesoGe } = useGestionEstrategicaConfig()
  const userRol = currentUserData?.rol ?? currentUserData?.perfil?.rol ?? 2;
  const userNiveles = getUserInstitutionLevels(currentUserData);
  const canSeeGestionEstrategica = canUserAccessGestionEstrategica(userRol, accesoGe, userNiveles);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  useSidebarFlyoutPosition(sidebarRef, isSidebarCollapsed);

  const isDevUser =
    currentUserData?.dni === '47163626' ||
    currentUserData?.id === '47163626' ||
    (currentUserData as any)?.documento === '47163626' ||
    (typeof currentUserData?.email === 'string' && currentUserData.email.includes('47163626'));

  // Auto-open accordion strictly on page load or navigation when expanded
  useEffect(() => {
    if (isSidebarCollapsed) {
      setOpenDropdown(null);
      return;
    }

    const p = router.pathname;

    if (p.includes('/directores/evaluaciones') || p.includes('/directores/estudiantes')) {
      setOpenDropdown('estudiantes');
    } else if (p.includes('/directores/evaluaciones-docentes') || p.includes('/directores/agregar-profesores') || p.includes('/directores/cobertura-curricular')) {
      setOpenDropdown('docentes');
    }
  }, [router.pathname, isSidebarCollapsed]);

  useEffect(() => {
    const handleRouteChange = () => {
      if (showSidebar) {
        showSidebarValue(showSidebar);
      }
      if (isSidebarCollapsed) {
        setOpenDropdown(null);
      }
    };

    router.events.on('routeChangeStart', handleRouteChange);
    return () => {
      router.events.off('routeChangeStart', handleRouteChange);
    };
  }, [showSidebar, router.events, showSidebarValue, isSidebarCollapsed]);

  // Click outside listener when collapsed to close open flyouts
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (isSidebarCollapsed && openDropdown) {
        if (sidebarRef.current && !sidebarRef.current.contains(event.target as Node)) {
          setOpenDropdown(null);
        }
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isSidebarCollapsed, openDropdown]);

  const toggleDropdown = (dropdownName: string) => {
    setOpenDropdown(openDropdown === dropdownName ? null : dropdownName);
  };

  interface DirectorItemDescriptor {
    defaultLabel: string;
    href?: string;
    visible: boolean;
    isActive: boolean;
    dropdownId?: string;
    permission?: (typeof PERMISSIONS)[keyof typeof PERMISSIONS];
    renderIcon: (className: string) => React.ReactNode;
  }

  const systemItems: Record<string, DirectorItemDescriptor> = {
    director_inicio: {
      defaultLabel: 'Inicio',
      href: '/inicio',
      visible: true,
      isActive: router.pathname === '/inicio',
      renderIcon: (cls) => <MdHome className={cls} />,
    },
    director_miCuenta: {
      defaultLabel: 'Mi cuenta',
      href: '/mi-cuenta',
      visible: true,
      isActive: router.pathname === '/mi-cuenta',
      renderIcon: (cls) => <MdAccountCircle className={cls} />,
    },
    director_gestionEstrategica: {
      defaultLabel: 'Gestión Estratégica',
      href: '/directores/gestion-estrategica',
      visible: canSeeGestionEstrategica,
      isActive: router.pathname.includes('/directores/gestion-estrategica'),
      renderIcon: (cls) => <RiCompass3Line className={cls} />,
    },
    director_estudiantes: {
      defaultLabel: 'Estudiantes',
      visible: true,
      isActive: false,
      dropdownId: 'estudiantes',
      renderIcon: (cls) => <FaUserGraduate className={cls} />,
    },
    director_estudiantes_nomina: {
      defaultLabel: 'Padrón de estudiantes',
      href: '/directores/estudiantes',
      visible: true,
      isActive: router.pathname.includes('/directores/estudiantes'),
      renderIcon: (cls) => <FaUserGraduate className={cls} />,
    },
    director_estudiantes_seguimiento: {
      defaultLabel: 'Seguimiento de aprendizaje',
      href: '/directores/evaluaciones',
      visible: true,
      isActive:
        router.pathname.includes('/directores/evaluaciones') &&
        !router.pathname.includes('docentes'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    director_docentes: {
      defaultLabel: 'Docentes',
      visible: true,
      isActive: false,
      dropdownId: 'docentes',
      renderIcon: (cls) => <FaUserTie className={cls} />,
    },
    director_docentes_mediacion: {
      defaultLabel: 'Mediación didáctica',
      href: '/directores/evaluaciones-docentes',
      visible: true,
      isActive: router.pathname.includes('/directores/evaluaciones-docentes'),
      permission: PERMISSIONS.VIEW_MEDIACION_DIDACTICA,
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    director_docentes_crearUsuario: {
      defaultLabel: 'Crear usuario',
      href: '/directores/agregar-profesores',
      visible: true,
      isActive: router.pathname.includes('/directores/agregar-profesores'),
      renderIcon: (cls) => <FaUserTie className={cls} />,
    },
    director_docentes_cobertura: {
      defaultLabel: 'Cobertura curricular',
      href: '/directores/cobertura-curricular',
      visible: true,
      isActive: router.pathname.includes('/directores/cobertura-curricular'),
      permission: PERMISSIONS.VIEW_COBERTURA_CURRICULAR,
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    director_docentes_reporte: {
      defaultLabel: 'Reporte',
      href: '/directores/reporte',
      visible: true,
      isActive: router.pathname.includes('/directores/reporte'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
  };

  const scopeOpts = { customItems, sidebarOrder, sidebarPlacements };

  const wrapPermission = (
    id: string,
    permission: DirectorItemDescriptor['permission'],
    node: React.ReactNode
  ) =>
    permission ? (
      <PermissionGate key={id} permission={permission}>
        {node}
      </PermissionGate>
    ) : (
      node
    );

  const renderSubmenuEntry = (entry: ResolvedScopeItem): React.ReactNode => {
    if (entry.kind === 'custom') {
      return (
        <CustomSidebarRenderer
          key={entry.id}
          role="director"
          customItems={customItems}
          isSubmenu={true}
          onlyItemId={entry.id}
          sidebarOrder={sidebarOrder}
          sidebarPlacements={sidebarPlacements}
        />
      );
    }

    const desc = systemItems[entry.id];
    if (!desc || !desc.visible || !desc.href) return null;
    const label = getLabel(entry.id as SidebarLabelKey, desc.defaultLabel);

    const linkLi = (
      <li key={desc.permission ? undefined : entry.id}>
        <Link
          prefetch={false}
          href={desc.href}
          className={`${styles.submenuLink} ${desc.isActive ? styles.activeLink : ''}`}
          title={label}
        >
          {label}
        </Link>
      </li>
    );

    return wrapPermission(entry.id, desc.permission, linkLi);
  };

  const renderRootEntry = (
    entry: ResolvedScopeItem,
    inMenuList: boolean
  ): React.ReactNode => {
    if (entry.kind === 'custom') {
      return (
        <CustomSidebarRenderer
          key={entry.id}
          role="director"
          customItems={customItems}
          isSubmenu={false}
          asMenuItem={inMenuList}
          onlyItemId={entry.id}
          sidebarOrder={sidebarOrder}
          sidebarPlacements={sidebarPlacements}
          renderSubmenuItems={(parentId) =>
            getResolvedItemsForScope('director', `sub:${parentId}`, scopeOpts).map(
              renderSubmenuEntry
            )
          }
        />
      );
    }

    const desc = systemItems[entry.id];
    if (!desc || !desc.visible) return null;
    const label = getLabel(entry.id as SidebarLabelKey, desc.defaultLabel);
    const subItems = getResolvedItemsForScope('director', `sub:${entry.id}`, scopeOpts);
    const isGroup = Boolean(desc.dropdownId || subItems.length > 0);

    if (isGroup) {
      const dropdownKey = desc.dropdownId || entry.id;
      const isOpen = openDropdown === dropdownKey;
      const groupLi = (
        <li
          key={entry.id}
          className={`${styles.menuItem} ${isOpen ? styles.itemOpen : ''}`}
        >
          <div
            className={styles.menuHeader}
            onClick={(e) => {
              e.stopPropagation();
              toggleDropdown(dropdownKey);
            }}
            title={label}
          >
            {desc.renderIcon(styles.icon)}
            <span className={styles.link}>{label}</span>
            <IoIosArrowDown
              className={`${styles.arrowIcon} ${isOpen ? styles.arrowRotate : ''}`}
            />
          </div>
          <ul className={`${styles.submenu} ${isOpen ? styles.show : ''}`}>
            <li className={styles.flyoutHeader}>{label}</li>
            {subItems.map(renderSubmenuEntry)}
          </ul>
        </li>
      );

      if (inMenuList) return groupLi;
      return (
        <div key={entry.id} className={styles.menuContainer}>
          <ul className={styles.menuList}>{groupLi}</ul>
        </div>
      );
    }

    if (!desc.href) return null;

    if (inMenuList) {
      return wrapPermission(
        entry.id,
        desc.permission,
        <li key={desc.permission ? undefined : entry.id} className={styles.menuItem}>
          <Link
            prefetch={false}
            href={desc.href}
            className={`${styles.menuHeader} ${desc.isActive ? styles.activeLink : ''}`}
            title={label}
          >
            {desc.renderIcon(styles.icon)}
            <span className={styles.link}>{label}</span>
          </Link>
        </li>
      );
    }

    return wrapPermission(
      entry.id,
      desc.permission,
      <Link
        key={desc.permission ? undefined : entry.id}
        prefetch={false}
        href={desc.href}
        className={`${styles.dashboardMenuItem} ${desc.isActive ? styles.activeLink : ''}`}
        title={label}
      >
        {desc.renderIcon(styles.dashboardIcon)}
        <span className={styles.dashboardLink}>{label}</span>
        <span className={styles.tooltip}>{label}</span>
      </Link>
    );
  };

  const principalItems = getResolvedItemsForScope('director', 'director_principal', scopeOpts);
  const gestionItems = getResolvedItemsForScope('director', 'director_gestion', scopeOpts);

  return (
    <>
      <div
        className={`${styles.backdrop} ${showSidebar ? styles.show : styles.hide}`}
        onClick={() => showSidebarValue(showSidebar)}
      />

      <div
        ref={sidebarRef}
        className={`${styles.sidebar} ${showSidebar ? styles.show : styles.hide} ${isSidebarCollapsed ? styles.collapsed : ''}`}
      >

        <div onClick={() => showSidebarValue(showSidebar)} className={styles.closeButton}>x</div>

        <SidebarShapeBackdrop />

        <div className={styles.sidebarContent}>
          <SidebarRegional />

          <div>
            <div className={styles.sectionHeader}>{getLabel('director_seccionPrincipal', 'Principal')}</div>

            {principalItems.map((entry) => renderRootEntry(entry, false))}

            <div className={styles.sectionHeader}>{getLabel('director_seccionGestion', 'Gestión')}</div>

            <div className={styles.menuContainer}>
              <ul className={styles.menuList}>
                {gestionItems.map((entry) => renderRootEntry(entry, true))}
              </ul>
            </div>
          </div>
        </div>

        {/* Toggle Collapse Button for Desktop (Firebase Style - Bottom Circular) */}
        <div className={styles.sidebarFooter}>
          <button
            type="button"
            className={styles.collapseToggleBtn}
            onClick={() => {
              if (!isSidebarCollapsed) {
                setOpenDropdown(null);
              }
              toggleSidebarCollapsed(isSidebarCollapsed);
            }}
            title={isSidebarCollapsed ? "Expandir" : "Contraer"}
            aria-label={isSidebarCollapsed ? "Expandir" : "Contraer"}
          >
            {isSidebarCollapsed ? <IoIosArrowForward /> : <IoIosArrowBack />}
          </button>
        </div>
      </div>
    </>
  )
}

export default SidebarDirectores