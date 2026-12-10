import React, { useState, useEffect, useRef } from 'react'
import Link from 'next/link';
import { useRolUsers } from '@/features/hooks/useRolUsers';
import SidebarRegional from './SidebarRegional';
import styles from './sidebar.module.css'
import { FaUserGraduate, FaUserTie } from 'react-icons/fa';
import { MdAccountCircle } from 'react-icons/md';
import { RiCompass3Line } from 'react-icons/ri';
import { IoIosArrowDown, IoIosArrowForward, IoIosArrowBack } from "react-icons/io";
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { useSidebarLabels } from '@/features/context/SidebarLabelsContext';
import CustomSidebarRenderer from './CustomSidebarRenderer';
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
  const { getLabel, customItems } = useSidebarLabels()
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

        <div className={styles.sidebarContent}>
          <SidebarRegional />

          <div>
            <div className={styles.sectionHeader}>{getLabel('sidebar_seccionPrincipal', 'Principal')}</div>

            <Link
              prefetch={false}
              href="/mi-cuenta"
              className={`${styles.dashboardMenuItem} ${router.pathname === '/mi-cuenta' ? styles.activeLink : ''}`}
              title={getLabel('director_miCuenta', 'Mi cuenta')}
            >
              <MdAccountCircle className={styles.dashboardIcon} />
              <span className={styles.dashboardLink}>
                {getLabel('director_miCuenta', 'Mi cuenta')}
              </span>
              <span className={styles.tooltip}>{getLabel('director_miCuenta', 'Mi cuenta')}</span>
            </Link>

            {canSeeGestionEstrategica && (
              <Link
                prefetch={false}
                href="/directores/gestion-estrategica"
                className={`${styles.dashboardMenuItem} ${router.pathname.includes('/directores/gestion-estrategica') ? styles.activeLink : ''}`}
                title={getLabel('director_gestionEstrategica', 'Gestión Estratégica')}
              >
                <RiCompass3Line className={styles.dashboardIcon} />
                <span className={styles.dashboardLink}>
                  {getLabel('director_gestionEstrategica', 'Gestión Estratégica')}
                </span>
                <span className={styles.tooltip}>{getLabel('director_gestionEstrategica', 'Gestión Estratégica')}</span>
              </Link>
            )}

            <div className={styles.sectionHeader}>{getLabel('sidebar_seccionGestion', 'Gestión')}</div>

            <div className={styles.menuContainer}>
              <ul className={styles.menuList}>
                {/* Estudiantes */}
                <li className={`${styles.menuItem} ${openDropdown === 'estudiantes' ? styles.itemOpen : ''}`}>
                  <div
                    className={styles.menuHeader}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleDropdown('estudiantes');
                    }}
                    title={getLabel('director_estudiantes', 'Estudiantes')}
                  >
                    <FaUserGraduate className={styles.icon} />
                    <span className={styles.link}>{getLabel('director_estudiantes', 'Estudiantes')}</span>
                    <IoIosArrowDown className={`${styles.arrowIcon} ${openDropdown === 'estudiantes' ? styles.arrowRotate : ''}`} />
                  </div>
                  <ul className={`${styles.submenu} ${openDropdown === 'estudiantes' ? styles.show : ''}`}>
                    <li className={styles.flyoutHeader}>{getLabel('director_estudiantes', 'Estudiantes')}</li>
                    <li>
                      <Link
                        prefetch={false}
                        href="/directores/estudiantes"
                        className={`${styles.submenuLink} ${router.pathname.includes('/directores/estudiantes') ? styles.activeLink : ''}`}
                        title={getLabel('director_estudiantes_nomina', 'Padrón de estudiantes')}
                      >
                        {getLabel('director_estudiantes_nomina', 'Padrón de estudiantes')}
                      </Link>
                    </li>
                    <li>
                      <Link
                        prefetch={false}
                        href="/directores/evaluaciones"
                        className={`${styles.submenuLink} ${router.pathname.includes('/directores/evaluaciones') && !router.pathname.includes('docentes') ? styles.activeLink : ''}`}
                        title={getLabel('director_estudiantes_seguimiento', 'Seguimiento de aprendizaje')}
                      >
                        {getLabel('director_estudiantes_seguimiento', 'Seguimiento de aprendizaje')}
                      </Link>
                    </li>
                    <CustomSidebarRenderer role="director" parentId="director_estudiantes" customItems={customItems} isSubmenu={true} />
                  </ul>
                </li>

                {/* Docentes */}
                <li className={`${styles.menuItem} ${openDropdown === 'docentes' ? styles.itemOpen : ''}`}>
                  <div
                    className={styles.menuHeader}
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleDropdown('docentes');
                    }}
                    title={getLabel('director_docentes', 'Docentes')}
                  >
                    <FaUserTie className={styles.icon} />
                    <span className={styles.link}>{getLabel('director_docentes', 'Docentes')}</span>
                    <IoIosArrowDown className={`${styles.arrowIcon} ${openDropdown === 'docentes' ? styles.arrowRotate : ''}`} />
                  </div>
                  <ul className={`${styles.submenu} ${openDropdown === 'docentes' ? styles.show : ''}`}>
                    <li className={styles.flyoutHeader}>{getLabel('director_docentes', 'Docentes')}</li>
                    <PermissionGate permission={PERMISSIONS.VIEW_MEDIACION_DIDACTICA}>
                      <li>
                        <Link
                          prefetch={false}
                          href="/directores/evaluaciones-docentes"
                          className={`${styles.submenuLink} ${router.pathname.includes('/directores/evaluaciones-docentes') ? styles.activeLink : ''}`}
                          title={getLabel('director_docentes_mediacion', 'Mediación didáctica')}
                        >
                          {getLabel('director_docentes_mediacion', 'Mediación didáctica')}
                        </Link>
                      </li>
                    </PermissionGate>

                    <li>
                      <Link
                        prefetch={false}
                        href="/directores/agregar-profesores"
                        className={`${styles.submenuLink} ${router.pathname.includes('/directores/agregar-profesores') ? styles.activeLink : ''}`}
                        title={getLabel('director_docentes_crearUsuario', 'Crear usuario')}
                      >
                        {getLabel('director_docentes_crearUsuario', 'Crear usuario')}
                      </Link>
                    </li>

                    <PermissionGate permission={PERMISSIONS.VIEW_COBERTURA_CURRICULAR}>
                      <li>
                        <Link
                          prefetch={false}
                          href="/directores/cobertura-curricular"
                          className={`${styles.submenuLink} ${router.pathname.includes('/directores/cobertura-curricular') ? styles.activeLink : ''}`}
                          title={getLabel('director_docentes_cobertura', 'Cobertura curricular')}
                        >
                          {getLabel('director_docentes_cobertura', 'Cobertura curricular')}
                        </Link>
                      </li>
                    </PermissionGate>

                    <li>
                      <Link
                        prefetch={false}
                        href="/directores/reporte"
                        className={`${styles.submenuLink} ${router.pathname.includes('/directores/reporte') ? styles.activeLink : ''}`}
                        title={getLabel('director_docentes_reporte', 'Reporte')}
                      >
                        {getLabel('director_docentes_reporte', 'Reporte')}
                      </Link>
                    </li>
                    <CustomSidebarRenderer role="director" parentId="director_docentes" customItems={customItems} isSubmenu={true} />
                  </ul>
                </li>

                {/* Menús Personalizados de Nivel Superior */}
                <CustomSidebarRenderer role="director" customItems={customItems} isSubmenu={false} asMenuItem={true} />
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