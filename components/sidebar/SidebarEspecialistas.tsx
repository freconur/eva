import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link';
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
import {
  useMatrizAccesoConfig,
  canUserAccessMatriz,
  getUserInstitutionLevels,
} from '@/features/hooks/useMatrizAccesoConfig';
import {
  useGestionEstrategicaConfig,
  canUserAccessGestionEstrategica,
} from '@/features/hooks/useGestionEstrategicaConfig';
import styles from './sidebar.module.css'
import { MdAccountBalance, MdAccountCircle, MdAssignment, MdHome } from 'react-icons/md';
import { RiCompass3Line } from 'react-icons/ri';
import { FaUserGraduate, FaUserTie } from 'react-icons/fa';
import { IoIosArrowDown, IoIosArrowForward, IoIosArrowBack } from "react-icons/io";
import { useRouter } from 'next/router';

interface Props {
  showSidebar: boolean
}

const SidebarEspecialistas = ({ showSidebar }: Props) => {
  const router = useRouter();
  const { showSidebarValue, toggleSidebarCollapsed } = useRolUsers()
  const { currentUserData, isSidebarCollapsed } = useGlobalContext()
  const { getLabel, customItems, sidebarOrder, sidebarPlacements } = useSidebarLabels()
  const { accesoRoles } = useMatrizAccesoConfig()
  const { accesoConfig: accesoGe } = useGestionEstrategicaConfig()
  const userRol = currentUserData?.rol ?? currentUserData?.perfil?.rol ?? 1;
  const userNiveles = getUserInstitutionLevels(currentUserData);
  const canSeeMatriz = canUserAccessMatriz(userRol, accesoRoles, userNiveles);
  const canSeeGestionEstrategica = canUserAccessGestionEstrategica(userRol, accesoGe, userNiveles);
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const sidebarRef = useRef<HTMLDivElement>(null);
  useSidebarFlyoutPosition(sidebarRef, isSidebarCollapsed);

  const isDevUser =
    currentUserData?.dni === '47163626' ||
    currentUserData?.id === '47163626' ||
    (currentUserData as any)?.documento === '47163626' ||
    (typeof currentUserData?.email === 'string' && currentUserData.email.includes('47163626'));

  // Close sidebar on route change (Mobile only logic)
  // Auto-open accordion strictly on page load or navigation when expanded
  useEffect(() => {
    if (isSidebarCollapsed) {
      setOpenDropdown(null);
      return;
    }

    const p = router.pathname;

    if (p.includes('/especialistas/evaluaciones-director') || p.includes('/especialistas/cobertura-curricular') || p.includes('/especialistas/agregar-directores')) {
      setOpenDropdown('directivos');
    } else if (p.includes('/especialistas/evaluaciones-docentes') || p.includes('/especialistas/cobertura-curricular-master')) {
      setOpenDropdown('docentes');
    } else if (p.includes('/admin/docentes/usuarios') || p.includes('/especialistas/autoreporte')) {
      setOpenDropdown('docentes-usuarios');
    } else if (p.includes('/especialistas/evaluaciones') || p.includes('/admin/matriz-resultados')) {
      setOpenDropdown('estudiantes');
    }
  }, [router.pathname, isSidebarCollapsed]);

  useEffect(() => {
    const handleRouteChange = () => {
      // If sidebar is visible (showSidebar is true), we set it to false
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

  interface EspecialistaItemDescriptor {
    defaultLabel: string;
    href?: string;
    visible: boolean;
    isActive: boolean;
    dropdownId?: string;
    renderIcon: (className: string) => React.ReactNode;
  }

  const systemItems: Record<string, EspecialistaItemDescriptor> = {
    especialista_inicio: {
      defaultLabel: 'Inicio',
      href: '/inicio',
      visible: true,
      isActive: router.pathname === '/inicio',
      renderIcon: (cls) => <MdHome className={cls} />,
    },
    especialista_miCuenta: {
      defaultLabel: 'Mi cuenta',
      href: '/mi-cuenta',
      visible: true,
      isActive: router.pathname === '/mi-cuenta',
      renderIcon: (cls) => <MdAccountCircle className={cls} />,
    },
    especialista_gestionEstrategica: {
      defaultLabel: 'Gestión Estratégica',
      href: '/especialistas/gestion-estrategica',
      visible: canSeeGestionEstrategica,
      isActive: router.pathname.includes('/especialistas/gestion-estrategica'),
      renderIcon: (cls) => <RiCompass3Line className={cls} />,
    },
    especialista_directivos: {
      defaultLabel: 'Directivos',
      visible: true,
      isActive: false,
      dropdownId: 'directivos',
      renderIcon: (cls) => <MdAccountBalance className={cls} />,
    },
    especialista_directivos_seguimiento: {
      defaultLabel: 'Seguimiento y retroalimentación',
      href: '/especialistas/evaluaciones-director',
      visible: !currentUserData.nivelDeInstitucion?.includes(2),
      isActive: router.pathname.includes('/especialistas/evaluaciones-director'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    especialista_directivos_cobertura: {
      defaultLabel: 'Cobertura curricular',
      href: '/especialistas/cobertura-curricular',
      visible: !currentUserData.nivelDeInstitucion?.includes(2),
      isActive: router.pathname.includes('/especialistas/cobertura-curricular'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    especialista_directivos_crear: {
      defaultLabel: 'Crear directivo',
      href: '/especialistas/agregar-directores',
      visible: true,
      isActive: router.pathname.includes('/especialistas/agregar-directores'),
      renderIcon: (cls) => <MdAccountBalance className={cls} />,
    },
    especialista_docentes: {
      defaultLabel: 'Docentes',
      visible: true,
      isActive: false,
      dropdownId: 'docentes-usuarios',
      renderIcon: (cls) => <FaUserTie className={cls} />,
    },
    especialista_docentes_usuarios: {
      defaultLabel: 'Usuarios',
      href: '/admin/docentes/usuarios',
      visible: true,
      isActive: router.pathname.includes('/admin/docentes/usuarios'),
      renderIcon: (cls) => <FaUserTie className={cls} />,
    },
    especialista_autorreporte: {
      defaultLabel: 'Autorreporte',
      href: '/especialistas/autoreporte',
      visible: true,
      isActive: router.pathname.includes('/especialistas/autoreporte'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    especialista_estudiantes: {
      defaultLabel: 'Estudiantes',
      visible: true,
      isActive: false,
      dropdownId: 'estudiantes',
      renderIcon: (cls) => <FaUserGraduate className={cls} />,
    },
    especialista_estudiantes_seguimiento: {
      defaultLabel: 'Seguimiento de aprendizaje',
      href: '/especialistas/evaluaciones',
      visible: true,
      isActive: router.pathname.includes('/especialistas/evaluaciones'),
      renderIcon: (cls) => <FaUserGraduate className={cls} />,
    },
    especialista_estudiantes_matriz: {
      defaultLabel: 'Matriz de Resultados',
      href: '/admin/matriz-resultados',
      visible: canSeeMatriz,
      isActive: router.pathname.includes('/admin/matriz-resultados'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
  };

  const scopeOpts = { customItems, sidebarOrder, sidebarPlacements };

  const renderSubmenuEntry = (entry: ResolvedScopeItem): React.ReactNode => {
    if (entry.kind === 'custom') {
      return (
        <CustomSidebarRenderer
          key={entry.id}
          role="especialista"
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

  const renderRootEntry = (
    entry: ResolvedScopeItem,
    inMenuList: boolean
  ): React.ReactNode => {
    if (entry.kind === 'custom') {
      return (
        <CustomSidebarRenderer
          key={entry.id}
          role="especialista"
          customItems={customItems}
          isSubmenu={false}
          asMenuItem={inMenuList}
          onlyItemId={entry.id}
          sidebarOrder={sidebarOrder}
          sidebarPlacements={sidebarPlacements}
          renderSubmenuItems={(parentId) =>
            getResolvedItemsForScope('especialista', `sub:${parentId}`, scopeOpts).map(
              renderSubmenuEntry
            )
          }
        />
      );
    }

    const desc = systemItems[entry.id];
    if (!desc || !desc.visible) return null;
    const label = getLabel(entry.id as SidebarLabelKey, desc.defaultLabel);
    const subItems = getResolvedItemsForScope('especialista', `sub:${entry.id}`, scopeOpts);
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
      return (
        <li key={entry.id} className={styles.menuItem}>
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

  const principalItems = getResolvedItemsForScope(
    'especialista',
    'especialista_principal',
    scopeOpts
  );
  const gestionItems = getResolvedItemsForScope(
    'especialista',
    'especialista_gestion',
    scopeOpts
  );

  return (
    <>
      {/* Mobile Backdrop */}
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
            <div className={styles.sectionHeader}>{getLabel('especialista_seccionPrincipal', 'Principal')}</div>

            {principalItems.map((entry) => renderRootEntry(entry, false))}

            <div className={styles.sectionHeader}>{getLabel('especialista_seccionGestion', 'Gestión')}</div>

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

export default SidebarEspecialistas