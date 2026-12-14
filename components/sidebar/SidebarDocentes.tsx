import React, { useEffect, useState, useRef } from 'react'
import Link from 'next/link';
import { useRouter } from 'next/router';
import SidebarRegional from './SidebarRegional';
import { useRolUsers } from '@/features/hooks/useRolUsers';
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
import { getUserInstitutionLevels } from '@/features/hooks/useMatrizAccesoConfig';
import {
  useGestionEstrategicaConfig,
  canUserAccessGestionEstrategica,
} from '@/features/hooks/useGestionEstrategicaConfig';
import styles from './sidebar.module.css';
import { MdAccountCircle, MdHome } from 'react-icons/md';
import { RiCompass3Line } from 'react-icons/ri';
import { FaUserGraduate, FaUsers } from 'react-icons/fa';
import { IoIosArrowForward, IoIosArrowBack, IoIosArrowDown } from 'react-icons/io';

interface Props {
  showSidebar: boolean
}

const SidebarDocentes = ({ showSidebar }: Props) => {
  const router = useRouter();
  const { showSidebarValue, toggleSidebarCollapsed } = useRolUsers()
  const { isSidebarCollapsed, currentUserData } = useGlobalContext()
  const { getLabel, customItems, sidebarOrder, sidebarPlacements } = useSidebarLabels()
  const { accesoConfig: accesoGe } = useGestionEstrategicaConfig()
  const userRol = currentUserData?.rol ?? currentUserData?.perfil?.rol ?? 3;
  const userNiveles = getUserInstitutionLevels(currentUserData);
  const canSeeGestionEstrategica = canUserAccessGestionEstrategica(userRol, accesoGe, userNiveles);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  useSidebarFlyoutPosition(sidebarRef, isSidebarCollapsed);

  const toggleDropdown = (dropdownName: string) => {
    setOpenDropdown(openDropdown === dropdownName ? null : dropdownName);
  };

  interface DocenteItemDescriptor {
    defaultLabel: string;
    href: string;
    visible: boolean;
    isActive: boolean;
    dropdownId?: string;
    renderIcon: (className: string) => React.ReactNode;
  }

  const systemItems: Record<string, DocenteItemDescriptor> = {
    docente_inicio: {
      defaultLabel: 'Inicio',
      href: '/inicio',
      visible: true,
      isActive: router.pathname === '/inicio',
      renderIcon: (cls) => <MdHome className={cls} />,
    },
    docente_miCuenta: {
      defaultLabel: 'Mi cuenta',
      href: '/mi-cuenta',
      visible: true,
      isActive: router.pathname === '/mi-cuenta',
      renderIcon: (cls) => <MdAccountCircle className={cls} />,
    },
    docente_gestionEstrategica: {
      defaultLabel: 'Gestión Estratégica',
      href: '/docentes/gestion-estrategica',
      visible: canSeeGestionEstrategica,
      isActive: router.pathname.includes('/docentes/gestion-estrategica'),
      renderIcon: (cls) => <RiCompass3Line className={cls} />,
    },
    docente_seguimiento: {
      defaultLabel: 'Seguimiento de aprendizajes',
      href: '/docentes/evaluaciones',
      visible: true,
      isActive: router.pathname.includes('/docentes/evaluaciones'),
      dropdownId: 'seguimiento',
      renderIcon: (cls) => <FaUserGraduate className={cls} />,
    },
    docente_estudiantes: {
      defaultLabel: 'Mis Estudiantes',
      href: '/docentes/estudiantes',
      visible: true,
      isActive: router.pathname.includes('/docentes/estudiantes'),
      dropdownId: 'estudiantes',
      renderIcon: (cls) => <FaUsers className={cls} />,
    },
  };

  const scopeOpts = { customItems, sidebarOrder, sidebarPlacements };

  const renderSubmenuEntry = (entry: ResolvedScopeItem): React.ReactNode => {
    if (entry.kind === 'custom') {
      return (
        <CustomSidebarRenderer
          key={entry.id}
          role="docente"
          customItems={customItems}
          isSubmenu={true}
          onlyItemId={entry.id}
          sidebarOrder={sidebarOrder}
          sidebarPlacements={sidebarPlacements}
        />
      );
    }

    const desc = systemItems[entry.id];
    if (!desc || !desc.visible) return null;
    const label = getLabel(entry.id as SidebarLabelKey, desc.defaultLabel);

    return (
      <li key={entry.id}>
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
  };

  const renderRootEntry = (entry: ResolvedScopeItem): React.ReactNode => {
    if (entry.kind === 'custom') {
      return (
        <CustomSidebarRenderer
          key={entry.id}
          role="docente"
          customItems={customItems}
          isSubmenu={false}
          asMenuItem={false}
          onlyItemId={entry.id}
          sidebarOrder={sidebarOrder}
          sidebarPlacements={sidebarPlacements}
          renderSubmenuItems={(parentId) =>
            getResolvedItemsForScope('docente', `sub:${parentId}`, scopeOpts).map(
              renderSubmenuEntry
            )
          }
        />
      );
    }

    const desc = systemItems[entry.id];
    if (!desc || !desc.visible) return null;
    const label = getLabel(entry.id as SidebarLabelKey, desc.defaultLabel);
    const subItems = getResolvedItemsForScope('docente', `sub:${entry.id}`, scopeOpts);

    if (subItems.length > 0) {
      const dropdownKey = desc.dropdownId || entry.id;
      const isOpen = openDropdown === dropdownKey;
      return (
        <div
          key={entry.id}
          className={`${styles.menuItem} ${isOpen ? styles.itemOpen : ''}`}
        >
          <div
            className={styles.menuHeader}
            onClick={() => toggleDropdown(dropdownKey)}
            title={label}
          >
            {desc.renderIcon(styles.icon)}
            <span className={styles.link}>{label}</span>
            <IoIosArrowDown
              className={`${styles.arrowIcon} ${isOpen ? styles.arrowRotate : ''}`}
            />
          </div>
          <ul className={`${styles.submenu} ${isOpen ? styles.show : ''}`}>
            <li>
              <Link
                prefetch={false}
                href={desc.href}
                className={`${styles.submenuLink} ${desc.isActive ? styles.activeLink : ''}`}
                title={label}
              >
                <span className="truncate">{label}</span>
              </Link>
            </li>
            {subItems.map(renderSubmenuEntry)}
          </ul>
        </div>
      );
    }

    return (
      <Link
        key={entry.id}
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

  const principalItems = getResolvedItemsForScope('docente', 'docente_principal', scopeOpts);
  const gestionItems = getResolvedItemsForScope('docente', 'docente_gestion', scopeOpts);

  const isDevUser =
    currentUserData?.dni === '47163626' ||
    currentUserData?.id === '47163626' ||
    (currentUserData as any)?.documento === '47163626' ||
    (typeof currentUserData?.email === 'string' && currentUserData.email.includes('47163626'));

  // Close sidebar on route change (Mobile only logic)
  useEffect(() => {
    const handleRouteChange = () => {
      if (showSidebar) {
        showSidebarValue(showSidebar);
      }
    };

    router.events.on('routeChangeStart', handleRouteChange);
    return () => {
      router.events.off('routeChangeStart', handleRouteChange);
    };
  }, [showSidebar, router.events, showSidebarValue]);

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
            <div className={styles.sectionHeader}>{getLabel('docente_seccionPrincipal', 'Principal')}</div>

            <div className={styles.menuContainer}>
              {principalItems.map(renderRootEntry)}
            </div>

            <div className={styles.sectionHeader}>{getLabel('docente_seccionGestion', 'Gestión')}</div>

            <div className={styles.menuContainer}>
              {gestionItems.map(renderRootEntry)}
            </div>
          </div>
        </div>

        {/* Toggle Collapse Button for Desktop (Firebase Style - Bottom Circular) */}
        <div className={styles.sidebarFooter}>
          <button
            type="button"
            className={styles.collapseToggleBtn}
            onClick={() => toggleSidebarCollapsed(isSidebarCollapsed)}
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

export default SidebarDocentes