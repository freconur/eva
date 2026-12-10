import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link';
import SidebarRegional from './SidebarRegional';
import { useRolUsers } from '@/features/hooks/useRolUsers';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { useSidebarLabels } from '@/features/context/SidebarLabelsContext';
import CustomSidebarRenderer from './CustomSidebarRenderer';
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
import { MdAccountBalance, MdAccountCircle } from 'react-icons/md';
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
  const { getLabel, customItems } = useSidebarLabels()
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

        <div className={styles.sidebarContent}>
          <SidebarRegional />

          <div>
            <div className={styles.sectionHeader}>{getLabel('sidebar_seccionPrincipal', 'Principal')}</div>

            <Link
              prefetch={false}
              href="/mi-cuenta"
              className={`${styles.dashboardMenuItem} ${router.pathname === '/mi-cuenta' ? styles.activeLink : ''}`}
              title={getLabel('especialista_miCuenta', 'Mi cuenta')}
            >
              <MdAccountCircle className={styles.dashboardIcon} />
              <span className={styles.dashboardLink}>
                {getLabel('especialista_miCuenta', 'Mi cuenta')}
              </span>
              <span className={styles.tooltip}>{getLabel('especialista_miCuenta', 'Mi cuenta')}</span>
            </Link>

            {canSeeGestionEstrategica && (
              <Link
                prefetch={false}
                href="/especialistas/gestion-estrategica"
                className={`${styles.dashboardMenuItem} ${router.pathname.includes('/especialistas/gestion-estrategica') ? styles.activeLink : ''}`}
                title={getLabel('especialista_gestionEstrategica', 'Gestión Estratégica')}
              >
                <RiCompass3Line className={styles.dashboardIcon} />
                <span className={styles.dashboardLink}>
                  {getLabel('especialista_gestionEstrategica', 'Gestión Estratégica')}
                </span>
                <span className={styles.tooltip}>{getLabel('especialista_gestionEstrategica', 'Gestión Estratégica')}</span>
              </Link>
            )}

            <div className={styles.sectionHeader}>{getLabel('sidebar_seccionGestion', 'Gestión')}</div>

            <div className={styles.menuContainer}>
              <ul className={styles.menuList}>
                {/* Directivos */}
                <li className={`${styles.menuItem} ${openDropdown === 'directivos' ? styles.itemOpen : ''}`}>
                  <div
                    className={styles.menuHeader}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleDropdown('directivos');
                    }}
                    title={getLabel('especialista_directivos', 'Directivos')}
                  >
                    <MdAccountBalance className={styles.icon} />
                    <span className={styles.link}>{getLabel('especialista_directivos', 'Directivos')}</span>
                    <IoIosArrowDown className={`${styles.arrowIcon} ${openDropdown === 'directivos' ? styles.arrowRotate : ''}`} />
                  </div>
                  <ul className={`${styles.submenu} ${openDropdown === 'directivos' ? styles.show : ''}`}>
                    <li className={styles.flyoutHeader}>{getLabel('especialista_directivos', 'Directivos')}</li>
                    {!currentUserData.nivelDeInstitucion?.includes(2) && (
                      <>
                        <li>
                          <Link
                            prefetch={false}
                            href="/especialistas/evaluaciones-director"
                            className={`${styles.submenuLink} ${router.pathname.includes('/especialistas/evaluaciones-director') ? styles.activeLink : ''}`}
                            title={getLabel('especialista_directivos_seguimiento', 'Seguimiento y retroalimentación')}
                          >
                            {getLabel('especialista_directivos_seguimiento', 'Seguimiento y retroalimentación')}
                          </Link>
                        </li>
                        <li>
                          <Link
                            prefetch={false}
                            href="/especialistas/cobertura-curricular"
                            className={`${styles.submenuLink} ${router.pathname.includes('/especialistas/cobertura-curricular') ? styles.activeLink : ''}`}
                            title={getLabel('especialista_directivos_cobertura', 'Cobertura curricular')}
                          >
                            {getLabel('especialista_directivos_cobertura', 'Cobertura curricular')}
                          </Link>
                        </li>
                      </>
                    )}
                    <li>
                      <Link
                        prefetch={false}
                        href="/especialistas/agregar-directores"
                        className={`${styles.submenuLink} ${router.pathname.includes('/especialistas/agregar-directores') ? styles.activeLink : ''}`}
                        title={getLabel('especialista_directivos_crear', 'Crear directivo')}
                      >
                        {getLabel('especialista_directivos_crear', 'Crear directivo')}
                      </Link>
                    </li>
                    <CustomSidebarRenderer role="especialista" parentId="especialista_directivos" customItems={customItems} isSubmenu={true} />
                  </ul>
                </li>

                {/* Docentes (Usuarios) */}
                <li className={`${styles.menuItem} ${openDropdown === 'docentes-usuarios' ? styles.itemOpen : ''}`}>
                  <div
                    className={styles.menuHeader}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleDropdown('docentes-usuarios');
                    }}
                    title={getLabel('especialista_docentes', 'Docentes')}
                  >
                    <FaUserGraduate className={styles.icon} />
                    <span className={styles.link}>{getLabel('especialista_docentes', 'Docentes')}</span>
                    <IoIosArrowDown className={`${styles.arrowIcon} ${openDropdown === 'docentes-usuarios' ? styles.arrowRotate : ''}`} />
                  </div>
                  <ul className={`${styles.submenu} ${openDropdown === 'docentes-usuarios' ? styles.show : ''}`}>
                    <li className={styles.flyoutHeader}>{getLabel('especialista_docentes', 'Docentes')}</li>
                    <li>
                      <Link
                        prefetch={false}
                        href="/admin/docentes/usuarios"
                        className={`${styles.submenuLink} ${router.pathname.includes('/admin/docentes/usuarios') ? styles.activeLink : ''}`}
                        title={getLabel('especialista_docentes_usuarios', 'Usuarios')}
                      >
                        {getLabel('especialista_docentes_usuarios', 'Usuarios')}
                      </Link>
                    </li>
                    <li>
                      <Link
                        prefetch={false}
                        href="/especialistas/autoreporte"
                        className={`${styles.submenuLink} ${router.pathname.includes('/especialistas/autoreporte') ? styles.activeLink : ''}`}
                        title={getLabel('especialista_autorreporte', 'Autorreporte')}
                      >
                        {getLabel('especialista_autorreporte', 'Autorreporte')}
                      </Link>
                    </li>
                    <CustomSidebarRenderer role="especialista" parentId="especialista_docentes" customItems={customItems} isSubmenu={true} />
                  </ul>
                </li>

                {/* Estudiantes */}
                <li className={`${styles.menuItem} ${openDropdown === 'estudiantes' ? styles.itemOpen : ''}`}>
                  <div
                    className={styles.menuHeader}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleDropdown('estudiantes');
                    }}
                    title={getLabel('especialista_estudiantes', 'Estudiantes')}
                  >
                    <FaUserGraduate className={styles.icon} />
                    <span className={styles.link}>{getLabel('especialista_estudiantes', 'Estudiantes')}</span>
                    <IoIosArrowDown className={`${styles.arrowIcon} ${openDropdown === 'estudiantes' ? styles.arrowRotate : ''}`} />
                  </div>
                  <ul className={`${styles.submenu} ${openDropdown === 'estudiantes' ? styles.show : ''}`}>
                    <li className={styles.flyoutHeader}>{getLabel('especialista_estudiantes', 'Estudiantes')}</li>
                    <li>
                      <Link
                        prefetch={false}
                        href="/especialistas/evaluaciones"
                        className={`${styles.submenuLink} ${router.pathname.includes('/especialistas/evaluaciones') ? styles.activeLink : ''}`}
                        title={getLabel('especialista_estudiantes_seguimiento', 'Seguimiento de aprendizaje')}
                      >
                        {getLabel('especialista_estudiantes_seguimiento', 'Seguimiento de aprendizaje')}
                      </Link>
                    </li>
                    {canSeeMatriz && (
                      <li>
                        <Link
                          prefetch={false}
                          href="/admin/matriz-resultados"
                          className={`${styles.submenuLink} ${router.pathname.includes('/admin/matriz-resultados') ? styles.activeLink : ''}`}
                          title={getLabel('especialista_estudiantes_matriz', 'Matriz de Resultados')}
                        >
                          {getLabel('especialista_estudiantes_matriz', 'Matriz de Resultados')}
                        </Link>
                      </li>
                    )}
                    <CustomSidebarRenderer role="especialista" parentId="especialista_estudiantes" customItems={customItems} isSubmenu={true} />
                  </ul>
                </li>

                {/* Menús Personalizados de Nivel Superior */}
                <CustomSidebarRenderer role="especialista" customItems={customItems} isSubmenu={false} asMenuItem={true} />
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