import { useGlobalContext } from '@/features/context/GlolbalContext';
import { useRolUsers } from '@/features/hooks/useRolUsers';
import { useInicioConfig } from '@/features/hooks/useInicioConfig';
import React, { useState, useEffect } from 'react';
import { HiOutlineMenu } from 'react-icons/hi';
import styles from './navbar.module.css';
import Breadcrumbs from './Breadcrumbs';
import ActiveUsersBadge from '../common/ActiveUsersBadge';
import NavbarUserMenu from './NavbarUserMenu';

const Navbar = () => {
  const { showSidebarValue } = useRolUsers();
  const { showSidebar, currentUserData } = useGlobalContext();
  const { palette } = useInicioConfig();
  const [isAdminUser, setIsAdminUser] = useState<boolean>(false);
  const [isUserMenuVisible, setIsUserMenuVisible] = useState<boolean>(false);

  useEffect(() => {
    const userRol = Number(currentUserData?.rol || currentUserData?.perfil?.rol);
    const rolNombre = currentUserData?.perfil?.nombre?.toLowerCase() || '';
    let admin = userRol === 4 || userRol === 5 || rolNombre.includes('admin');

    if (!admin && typeof window !== 'undefined') {
      const realAdminStr = sessionStorage.getItem('real_admin_user');
      if (realAdminStr) {
        try {
          const realAdmin = JSON.parse(realAdminStr);
          const rRol = Number(realAdmin.rol || realAdmin.perfil?.rol);
          const rNombre = realAdmin.perfil?.nombre?.toLowerCase() || '';
          if (rRol === 4 || rRol === 5 || rNombre.includes('admin')) {
            admin = true;
          }
        } catch {
          // ignore
        }
      }
    }

    setIsAdminUser(admin);
  }, [currentUserData]);

  return (
    <header
      data-testid="main-navbar"
      className={`${styles.navbar} ${isUserMenuVisible ? styles.navbarElevated : ''}`}
      style={{
        backgroundColor: 'var(--color-navbar-bg, var(--color-principal, #163297))',
        backgroundImage:
          'linear-gradient(115deg, var(--color-navbar-bg, var(--color-principal, #163297)) 0%, var(--color-navbar-end, #0f2164) 100%)',
        color: 'var(--color-navbar-contrast, var(--color-principal-contrast, #ffffff))',
        zIndex: isUserMenuVisible ? 700 : undefined,
      }}
    >
      {/* Capa atmosférica sutil adaptada al color configurado del Navbar */}
      <div aria-hidden="true" className={styles.navbarAtmosphere}>
        <div
          className="absolute inset-0"
          style={{
            background:
              'linear-gradient(180deg, rgba(255, 255, 255, 0.03) 0%, transparent 75%)',
          }}
        />
        {/* Línea superior editorial de identidad */}
        <div
          className="absolute top-0 inset-x-0 h-[2px] opacity-75"
          style={{
            background:
              'linear-gradient(90deg, var(--color-navbar-accent, #163297), rgba(255, 255, 255, 0.35), transparent)',
          }}
        />
      </div>

      <div className="relative z-10 flex items-center justify-between gap-3 w-full min-h-[60px] px-4 sm:px-6 lg:px-8 py-2">
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
          <button
            onClick={() => showSidebarValue(showSidebar)}
            className={`lg:hidden inline-flex items-center justify-center min-w-[38px] min-h-[38px] rounded-xl border backdrop-blur-xs cursor-pointer transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 focus-visible:ring-offset-2 shrink-0 ${styles.mobileMenuBtn}`}
            aria-label="Abrir menú lateral"
            aria-expanded={showSidebar}
            title="Abrir menú"
            type="button"
          >
            <HiOutlineMenu aria-hidden="true" className="w-5 h-5" />
          </button>

          {/* Breadcrumb Navigation */}
          <Breadcrumbs palette={palette} />

          {/* Active Users Badge (solo Administrador) */}
          {isAdminUser && (
            <div className="hidden sm:flex items-center gap-3 shrink-0">
              <span aria-hidden="true" className={`hidden md:block ${styles.navDivider}`} />
              <ActiveUsersBadge palette={palette} />
            </div>
          )}
        </div>

        {/* Right Section: User Menu */}
        <div className="flex items-center gap-2.5 shrink-0">
          <NavbarUserMenu palette={palette} onVisibilityChange={setIsUserMenuVisible} />
        </div>
      </div>
    </header>
  );
};

export default Navbar;
