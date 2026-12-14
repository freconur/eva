import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link';
import SidebarRegional from './SidebarRegional';
import { useRolUsers } from '@/features/hooks/useRolUsers';
import SidebarRegion from './SidebarRegion';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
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

import styles from './sidebar.module.css'
import { MdAccountBalance, MdAccountCircle, MdDashboard, MdHome, MdPeople, MdSettings, MdAssignment, MdAttachMoney } from 'react-icons/md';
import { RiCompass3Line } from 'react-icons/ri';
import { FaUserGraduate, FaUserNinja, FaUserTie, FaGlobeAmericas, FaChalkboardTeacher } from 'react-icons/fa';
import { IoIosArrowDown } from "react-icons/io";
import { useRouter } from 'next/router';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { IoIosArrowBack, IoIosArrowForward } from 'react-icons/io';
import { isDeveloperCostosUser } from '@/features/utils/devCostosAccess';

interface Props {
  showSidebar: boolean
}

const SidebarAdmin = ({ showSidebar }: Props) => {
  const router = useRouter()
  const { showSidebarValue, toggleSidebarCollapsed } = useRolUsers()
  const { currentUserData, isSidebarCollapsed } = useGlobalContext()
  const { getLabel, customItems, sidebarOrder, sidebarPlacements } = useSidebarLabels()
  const { accesoRoles } = useMatrizAccesoConfig()
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [perfilesOpen, setPerfilesOpen] = useState<boolean>(false);
  const [requestCount, setRequestCount] = useState<number>(0);

  const userRol = currentUserData?.rol || currentUserData?.perfil?.rol;
  const isAdmin = Number(userRol) === 4;
  const userNiveles = getUserInstitutionLevels(currentUserData);
  const canSeeMatriz = canUserAccessMatriz(userRol, accesoRoles, userNiveles);
  const isDevUser = isDeveloperCostosUser(currentUserData);

  useEffect(() => {
    if (!isAdmin) return;

    const q = query(
      collection(db, 'solicitudes_reseteo'),
      where('estado', '==', 'pendiente')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      setRequestCount(snapshot.size);
    }, (error) => {
      console.error("Error al obtener cantidad de solicitudes en sidebar:", error);
    });

    return () => unsubscribe();
  }, [isAdmin]);

  // Auto-open accordion strictly on page load or navigation when expanded
  useEffect(() => {
    if (isSidebarCollapsed) {
      setOpenDropdown(null);
      return;
    }

    const p = router.pathname;

    // Costos (solo desarrollador)
    if (p.includes('/admin/matriz-costos') || p.includes('/admin/estimacion-costos')) {
      setOpenDropdown('costos');
    } else if (p.includes('/admin/especialista-regional')) {
      setPerfilesOpen(true);
      setOpenDropdown('especialistas-regional');
    } else if (p.includes('/admin/especialistas')) {
      setPerfilesOpen(true);
      setOpenDropdown('especialistas');
    } else if (p.includes('/especialistas/agregar-directores') || p.includes('/admin/evaluaciones-directores') || p.includes('/especialistas/evaluaciones-director') || p.includes('/especialistas/cobertura-curricular') || (p.includes('/admin/conocimientos-pedagogicos') && p.includes('rol=2'))) {
      setPerfilesOpen(true);
      setOpenDropdown('directores');
    } else if (p.includes('/admin/docentes') || p.includes('/admin/evaluaciones-docentes') || p.includes('/directores/evaluaciones-docentes') || p.includes('/directores/cobertura-curricular') || (p.includes('/admin/conocimientos-pedagogicos') && p.includes('rol=3'))) {
      setPerfilesOpen(true);
      setOpenDropdown('docentes');
    } else if (p.includes('/admin/evaluaciones') || p.includes('/admin/matriz-resultados')) {
      setPerfilesOpen(true);
      setOpenDropdown('estudiantes');
    }
  }, [router.pathname, isSidebarCollapsed]);

  const sidebarRef = useRef<HTMLDivElement>(null);
  useSidebarFlyoutPosition(sidebarRef, isSidebarCollapsed);

  // Close sidebar on mobile route change and close flyouts when collapsed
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

  interface AdminItemDescriptor {
    defaultLabel: string;
    href?: string;
    visible: boolean;
    isActive: boolean;
    dropdownId?: string;
    renderIcon?: (className: string) => React.ReactNode;
    badgeCount?: number;
  }

  const systemItems: Record<string, AdminItemDescriptor> = {
    admin_inicio: {
      defaultLabel: 'Inicio',
      href: '/inicio',
      visible: true,
      isActive: router.pathname === '/inicio',
      renderIcon: (cls) => <MdHome className={cls} />,
    },
    admin_miCuenta: {
      defaultLabel: 'Mi cuenta',
      href: '/mi-cuenta',
      visible: true,
      isActive: router.pathname === '/mi-cuenta',
      renderIcon: (cls) => <MdAccountCircle className={cls} />,
    },
    admin_gestionEstrategica: {
      defaultLabel: 'Gestión Estratégica',
      href: '/admin/gestion-estrategica',
      visible: true,
      isActive: router.pathname.includes('/admin/gestion-estrategica'),
      renderIcon: (cls) => <RiCompass3Line className={cls} />,
    },
    admin_gestionUsuarios: {
      defaultLabel: 'Gestión de Usuarios',
      href: '/admin/gestion-usuarios',
      visible: true,
      isActive: router.pathname.includes('/admin/gestion-usuarios'),
      renderIcon: (cls) => <MdPeople className={cls} />,
      badgeCount: isAdmin ? requestCount : 0,
    },
    admin_configuracion: {
      defaultLabel: 'Configuración',
      href: '/admin/configuracion',
      visible: isAdmin,
      isActive: router.pathname.includes('/admin/configuracion'),
      renderIcon: (cls) => <MdSettings className={cls} />,
    },
    admin_pizarra: {
      defaultLabel: 'Pizarra',
      href: '/admin/pruebas',
      visible: isAdmin,
      isActive: router.pathname.includes('/admin/pruebas'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    admin_costos: {
      defaultLabel: 'Costos',
      visible: isAdmin && isDevUser,
      isActive:
        router.pathname.includes('/admin/matriz-costos') ||
        router.pathname.includes('/admin/estimacion-costos'),
      dropdownId: 'costos',
      renderIcon: (cls) => <MdAttachMoney className={cls} />,
    },
    admin_matrizCostos: {
      defaultLabel: 'Matriz de Costos',
      href: '/admin/matriz-costos',
      visible: isAdmin && isDevUser,
      isActive: router.pathname.includes('/admin/matriz-costos'),
      renderIcon: (cls) => <MdAttachMoney className={cls} />,
    },
    admin_estimacionCostos: {
      defaultLabel: 'Estimación de Costos',
      href: '/admin/estimacion-costos',
      visible: isAdmin && isDevUser,
      isActive: router.pathname.includes('/admin/estimacion-costos'),
      renderIcon: (cls) => <MdAttachMoney className={cls} />,
    },
    admin_especialistaRegional: {
      defaultLabel: 'Especialista Regional',
      visible: currentUserData.rol !== 5,
      isActive: router.pathname.includes('/admin/especialista-regional'),
      dropdownId: 'especialistas-regional',
      renderIcon: (cls) => <FaGlobeAmericas className={cls} />,
    },
    admin_especialistaRegional_crearUsuario: {
      defaultLabel: 'Crear usuario',
      href: '/admin/especialista-regional/usuarios-especialistas-regional',
      visible: currentUserData.rol !== 5,
      isActive: router.pathname.includes(
        '/admin/especialista-regional/usuarios-especialistas-regional'
      ),
      renderIcon: (cls) => <FaGlobeAmericas className={cls} />,
    },
    admin_especialistas: {
      defaultLabel: 'Especialistas',
      visible: true,
      isActive: router.pathname.includes('/admin/especialistas'),
      dropdownId: 'especialistas',
      renderIcon: (cls) => <FaChalkboardTeacher className={cls} />,
    },
    admin_especialistas_crearUsuario: {
      defaultLabel: 'Crear usuario',
      href: '/admin/especialistas/agregar-especialista',
      visible: true,
      isActive: router.pathname.includes('/admin/especialistas/agregar-especialista'),
      renderIcon: (cls) => <FaChalkboardTeacher className={cls} />,
    },
    admin_especialistas_seguimiento: {
      defaultLabel: 'Seguimiento y retroalimentacion',
      href: '/admin/especialistas/evaluaciones-especialistas',
      visible: currentUserData.rol !== 5,
      isActive: router.pathname.includes('/admin/especialistas/evaluaciones-especialistas'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    admin_especialistas_cobertura: {
      defaultLabel: 'Cobertura curricular',
      href: '/admin/especialistas/cobertura-curricular',
      visible: currentUserData.rol !== 5,
      isActive: router.pathname.includes('/admin/especialistas/cobertura-curricular'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    admin_especialistas_autorreporte: {
      defaultLabel: 'Autorreporte',
      href: '/admin/conocimientos-pedagogicos?rol=1',
      visible: currentUserData.rol !== 5,
      isActive:
        router.pathname.includes('/admin/conocimientos-pedagogicos') && router.query.rol === '1',
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    admin_directores: {
      defaultLabel: 'Directores',
      visible: currentUserData.rol !== 5,
      isActive: false,
      dropdownId: 'directores',
      renderIcon: (cls) => <MdAccountBalance className={cls} />,
    },
    admin_directores_crearUsuario: {
      defaultLabel: 'Crear usuario',
      href: '/especialistas/agregar-directores',
      visible: currentUserData.rol !== 5,
      isActive: router.pathname.includes('/especialistas/agregar-directores'),
      renderIcon: (cls) => <MdAccountBalance className={cls} />,
    },
    admin_directores_seguimiento: {
      defaultLabel: 'Seguimiento y retroalimentacion',
      href: '/admin/evaluaciones-directores',
      visible: currentUserData.rol !== 5,
      isActive:
        router.pathname.includes('/admin/evaluaciones-directores') ||
        router.pathname.includes('/especialistas/evaluaciones-director'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    admin_directores_cobertura: {
      defaultLabel: 'Cobertura curricular',
      href: '/especialistas/cobertura-curricular',
      visible: currentUserData.rol !== 5,
      isActive: router.pathname.includes('/especialistas/cobertura-curricular'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    admin_directores_autorreporte: {
      defaultLabel: 'Autorreporte',
      href: '/admin/conocimientos-pedagogicos?rol=2',
      visible: currentUserData.rol !== 5,
      isActive:
        router.pathname.includes('/admin/conocimientos-pedagogicos') && router.query.rol === '2',
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    admin_docentes: {
      defaultLabel: 'Docentes',
      visible: currentUserData.rol !== 5,
      isActive: false,
      dropdownId: 'docentes',
      renderIcon: (cls) => <FaUserTie className={cls} />,
    },
    admin_docentes_usuarios: {
      defaultLabel: 'Usuarios',
      href: '/admin/docentes/usuarios',
      visible: currentUserData.rol !== 5,
      isActive: router.pathname.includes('/admin/docentes/usuarios'),
      renderIcon: (cls) => <FaUserTie className={cls} />,
    },
    admin_docentes_seguimiento: {
      defaultLabel: 'Seguimiento y retroalimentacion',
      href: '/admin/evaluaciones-docentes',
      visible: currentUserData.rol !== 5,
      isActive:
        router.pathname.includes('/admin/evaluaciones-docentes') ||
        router.pathname.includes('/directores/evaluaciones-docentes'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    admin_docentes_cobertura: {
      defaultLabel: 'Cobertura curricular',
      href: '/directores/cobertura-curricular',
      visible: currentUserData.rol !== 5,
      isActive: router.pathname.includes('/directores/cobertura-curricular'),
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    admin_docentes_autorreporte: {
      defaultLabel: 'Autorreporte',
      href: '/admin/conocimientos-pedagogicos?rol=3',
      visible: currentUserData.rol !== 5,
      isActive:
        router.pathname.includes('/admin/conocimientos-pedagogicos') && router.query.rol === '3',
      renderIcon: (cls) => <MdAssignment className={cls} />,
    },
    admin_estudiantes: {
      defaultLabel: 'Estudiantes',
      visible: true,
      isActive: false,
      dropdownId: 'estudiantes',
      renderIcon: (cls) => <FaUserGraduate className={cls} />,
    },
    admin_estudiantes_seguimiento: {
      defaultLabel: 'Seguimiento de Aprendizaje',
      href: '/admin/evaluaciones',
      visible: true,
      isActive: router.pathname.includes('/admin/evaluaciones'),
      renderIcon: (cls) => <FaUserGraduate className={cls} />,
    },
    admin_estudiantes_matriz: {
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
          role="admin"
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
          role="admin"
          customItems={customItems}
          isSubmenu={false}
          asMenuItem={inMenuList}
          onlyItemId={entry.id}
          sidebarOrder={sidebarOrder}
          sidebarPlacements={sidebarPlacements}
          renderSubmenuItems={(parentId) =>
            getResolvedItemsForScope('admin', `sub:${parentId}`, scopeOpts).map(
              renderSubmenuEntry
            )
          }
        />
      );
    }

    const desc = systemItems[entry.id];
    if (!desc || !desc.visible) return null;
    const label = getLabel(entry.id as SidebarLabelKey, desc.defaultLabel);
    const subItems = getResolvedItemsForScope('admin', `sub:${entry.id}`, scopeOpts);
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
            onKeyDown={
              dropdownKey === 'costos'
                ? (e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      e.stopPropagation();
                      toggleDropdown(dropdownKey);
                    }
                  }
                : undefined
            }
            role={dropdownKey === 'costos' ? 'button' : undefined}
            tabIndex={dropdownKey === 'costos' ? 0 : undefined}
            aria-expanded={dropdownKey === 'costos' ? isOpen : undefined}
            title={label}
          >
            {desc.renderIcon?.(styles.icon)}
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
            {desc.renderIcon?.(styles.icon)}
            <span className={styles.link}>{label}</span>
            {desc.badgeCount && desc.badgeCount > 0 && !isSidebarCollapsed ? (
              <span className={styles.badge}>{desc.badgeCount}</span>
            ) : null}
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
        <div className="relative flex items-center">
          {desc.renderIcon?.(styles.dashboardIcon)}
          {desc.badgeCount && desc.badgeCount > 0 && isSidebarCollapsed ? (
            <span className={styles.badgeDot}></span>
          ) : null}
        </div>
        <span className={styles.dashboardLink}>{label}</span>
        {desc.badgeCount && desc.badgeCount > 0 && !isSidebarCollapsed ? (
          <span className={styles.badge}>{desc.badgeCount}</span>
        ) : null}
        <span className={styles.tooltip}>{label}</span>
      </Link>
    );
  };

  const principalItems = getResolvedItemsForScope('admin', 'admin_principal', scopeOpts);
  const perfilesItems = getResolvedItemsForScope('admin', 'admin_perfiles', scopeOpts);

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
            <div className={styles.sectionHeader}>{getLabel('admin_seccionPrincipal', 'Principal')}</div>

            {principalItems.map((entry) => renderRootEntry(entry, false))}

            <div className={styles.sectionHeader}>{getLabel('admin_perfiles', 'Perfiles')}</div>

            <div className={styles.menuContainer}>
              <ul className={styles.menuList}>
                {perfilesItems.map((entry) => renderRootEntry(entry, true))}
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

export default SidebarAdmin