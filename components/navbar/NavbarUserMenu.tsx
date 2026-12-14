import React, { useState, useRef, useEffect, useId, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import useUsuario from '@/features/hooks/useUsuario';
import { resolveTerritorialIdentity } from '@/features/utils/territorialIdentity';
import ModalConfirmarLogout from '@/modals/ModalConfirmarLogout';
import { InicioPalette } from '@/components/inicio/inicioPalettes';
import { useCachedUserPhoto } from '@/features/utils/userPhotoCache';
import { FiChevronDown, FiLogOut, FiChevronRight } from 'react-icons/fi';
import { MdAccountCircle, MdSchool, MdOutlineLocationOn, MdLayers } from 'react-icons/md';
import styles from './NavbarUserMenu.module.css';

const CARD_NOISE_BG = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

interface NavbarUserMenuProps {
  palette?: InicioPalette;
  onVisibilityChange?: (visible: boolean) => void;
}

const CLOSE_ANIMATION_MS = 210;

const NavbarUserMenu: React.FC<NavbarUserMenuProps> = ({ onVisibilityChange }) => {
  const { currentUserData } = useGlobalContext();
  const { logout } = useUsuario();
  const router = useRouter();
  const menuId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [isRendered, setIsRendered] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | null>(null);

  const openMenu = useCallback(() => {
    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    setIsClosing(false);
    setIsRendered(true);
    setIsOpen(true);
  }, []);

  const closeMenu = useCallback((restoreFocus = false) => {
    setIsOpen(false);
    setIsClosing(true);
    if (restoreFocus) {
      triggerRef.current?.focus();
    }

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (closeTimerRef.current !== null) {
      window.clearTimeout(closeTimerRef.current);
    }

    if (prefersReducedMotion) {
      setIsRendered(false);
      setIsClosing(false);
      return;
    }

    closeTimerRef.current = window.setTimeout(() => {
      closeTimerRef.current = null;
      setIsRendered(false);
      setIsClosing(false);
    }, CLOSE_ANIMATION_MS);
  }, []);

  useEffect(() => {
    onVisibilityChange?.(isRendered);
  }, [isRendered, onVisibilityChange]);

  useEffect(() => {
    return () => {
      onVisibilityChange?.(false);
      if (closeTimerRef.current !== null) {
        window.clearTimeout(closeTimerRef.current);
      }
    };
  }, [onVisibilityChange]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        closeMenu(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closeMenu(true);
      }
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, closeMenu]);

  const userPhoto =
    (currentUserData as any)?.foto ||
    (currentUserData as any)?.photoURL ||
    (currentUserData as any)?.avatar;
  const resolvedUserPhoto = useCachedUserPhoto(userPhoto);

  if (!currentUserData?.dni && !currentUserData?.nombres) {
    return null;
  }

  const toTitleCase = (str?: string) => {
    if (!str) return '';
    return str
      .toLowerCase()
      .split(' ')
      .filter(Boolean)
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const getInitials = (nombres?: string, apellidos?: string) => {
    const n = (nombres || '').trim().split(' ')[0] || '';
    const a = (apellidos || '').trim().split(' ')[0] || '';
    const initial1 = n.charAt(0).toUpperCase();
    const initial2 = a.charAt(0).toUpperCase();
    return initial1 + initial2 || 'U';
  };

  const getDisplayName = (nombres?: string, apellidos?: string) => {
    if (!nombres && !apellidos) return 'Mi Perfil';
    const firstName = toTitleCase((nombres || '').trim().split(' ')[0] || '');
    const firstLastName = toTitleCase((apellidos || '').trim().split(' ')[0] || '');
    return `${firstName} ${firstLastName}`.trim();
  };

  const handleLogoutClick = () => {
    closeMenu(false);
    setShowLogoutModal(true);
  };

  const handleConfirmLogout = () => {
    setShowLogoutModal(false);
    logout();
    router.push('/login');
  };

  const getNivelText = (niveles?: number[]) => {
    if (!niveles || niveles.length === 0) return null;
    return niveles
      .map((nivel: number) => {
        if (nivel === 0) return 'Inicial';
        if (nivel === 1) return 'Primaria';
        if (nivel === 2) return 'Secundaria';
        return nivel;
      })
      .join(' y ');
  };

  const initials = getInitials(currentUserData.nombres, currentUserData.apellidos);
  const displayName = getDisplayName(currentUserData.nombres, currentUserData.apellidos);
  const fullName = `${toTitleCase(currentUserData.nombres || '')} ${toTitleCase(
    currentUserData.apellidos || ''
  )}`.trim();
  const territorialIdentity = resolveTerritorialIdentity(currentUserData);
  const roleName = territorialIdentity.roleLabel;
  const contextLocationLabel = territorialIdentity.contextFieldLabel;
  const contextLocationValue = territorialIdentity.contextFieldValue;
  const nivelText = getNivelText(currentUserData?.nivelDeInstitucion);

  const renderAvatarContent = () =>
    resolvedUserPhoto ? (
      <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={resolvedUserPhoto}
          alt="Avatar"
          loading="eager"
          decoding="sync"
          className="w-full h-full object-cover contrast-[1.04] saturate-[0.9]"
        />
        {/* Mismo filtro tonal y viñeta sutil que en /mi-cuenta, sincronizado con la paleta del Navbar */}
        <div
          data-testid="navbar-avatar-photo-tint"
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-full mix-blend-soft-light opacity-60 ${styles.avatarTonalOverlay}`}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/25 ${styles.avatarVignette}`}
        />
      </>
    ) : (
      initials
    );

  return (
    <>
      <div className="relative inline-block" ref={menuRef}>
        <button
          ref={triggerRef}
          type="button"
          className={`inline-flex items-center gap-2 sm:gap-2.5 min-h-[42px] pl-1.5 pr-2 sm:pr-2.5 py-1 rounded-2xl border backdrop-blur-xs cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/75 focus-visible:ring-offset-2 ${styles.triggerPill} ${
            isOpen ? 'opacity-0 pointer-events-none' : 'opacity-100'
          }`}
          style={{
            color: '#ffffff',
          }}
          onClick={() => (isOpen ? closeMenu(true) : openMenu())}
          aria-expanded={isOpen}
          aria-controls={menuId}
          aria-label="Menú de usuario"
        >
          <div
            data-testid="navbar-trigger-avatar"
            className="relative w-8 h-8 rounded-full text-white font-extrabold text-xs flex items-center justify-center tracking-wider shrink-0 border border-white/25 shadow-2xs overflow-hidden"
            style={{ backgroundColor: 'var(--color-navbar-deep, #10246e)' }}
          >
            {renderAvatarContent()}
          </div>

          <div className="hidden sm:flex flex-col items-start text-left leading-tight">
            <span
              className="text-xs font-extrabold text-white capitalize max-w-[155px] truncate"
              title={fullName}
            >
              {displayName}
            </span>
            <span className="text-xs font-semibold text-white/90 capitalize max-w-[155px] truncate">
              {roleName}
            </span>
          </div>

          <span
            aria-hidden="true"
            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 transition-colors duration-150 ${styles.triggerChevron}`}
          >
            <FiChevronDown className="w-3.5 h-3.5" />
          </span>
        </button>

        {isRendered && (
          <div
            id={menuId}
            data-testid="navbar-user-dropdown"
            data-state={isClosing ? 'closing' : 'open'}
            className={`absolute right-0 top-0 w-[316px] max-w-[calc(100vw-1.5rem)] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-3xl bg-white text-slate-800 shadow-[0_24px_56px_-18px_rgba(15,23,42,0.32)] border border-slate-200/90 z-[100] ${styles.morphPanel} ${
              isClosing ? styles.morphCollapse : styles.morphExpand
            }`}
          >
            {/* Cabecera Bento oscura sincronizada que reemplaza visualmente a la píldora */}
            <div
              data-testid="navbar-user-dropdown-header"
              className="relative overflow-hidden p-4 text-white"
              style={{
                backgroundColor: 'var(--color-navbar-deep, #10246e)',
                backgroundImage:
                  'linear-gradient(135deg, var(--color-navbar-deep, #10246e) 0%, var(--color-navbar-deep-end, #0b1a4f) 100%)',
              }}
            >
              {/* Textura sutil */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay"
                style={{
                  backgroundImage: CARD_NOISE_BG,
                  backgroundSize: '140px 140px',
                }}
              />
              {/* Motivo de anillos concéntricos */}
              <svg
                aria-hidden="true"
                viewBox="0 0 180 120"
                preserveAspectRatio="xMaxYMid slice"
                className="pointer-events-none select-none absolute right-0 top-0 bottom-0 h-full w-[52%] opacity-65"
              >
                <circle
                  cx="128"
                  cy="18"
                  r="70"
                  fill="var(--color-navbar-ring, #3b5ccc)"
                  fillOpacity="0.34"
                />
                <circle
                  cx="128"
                  cy="18"
                  r="46"
                  fill="var(--color-navbar-deep, #10246e)"
                  fillOpacity="0.92"
                />
                <circle
                  cx="128"
                  cy="18"
                  r="24"
                  fill="var(--color-navbar-ring, #3b5ccc)"
                  fillOpacity="0.44"
                />
              </svg>

              <div className="relative z-10 flex items-start justify-between gap-2.5">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div
                    data-testid="navbar-dropdown-avatar"
                    className="relative w-11 h-11 rounded-full bg-white/15 border border-white/25 text-white font-extrabold text-sm flex items-center justify-center tracking-wider shrink-0 shadow-xs overflow-hidden"
                  >
                    {renderAvatarContent()}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div
                      className="text-sm font-bold text-white leading-snug break-words"
                      title={fullName}
                    >
                      {fullName || 'Mi Cuenta'}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-white/15 border border-white/20 text-xs font-bold uppercase tracking-wider text-white">
                        {roleName}
                      </span>
                      {currentUserData.dni && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-lg bg-black/25 border border-white/10 text-xs font-mono font-semibold text-white/90">
                          DNI: {currentUserData.dni}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => closeMenu(true)}
                  aria-label="Contraer menú de usuario"
                  title="Contraer"
                  className="w-7 h-7 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  <FiChevronDown className="w-4 h-4 rotate-180" />
                </button>
              </div>
            </div>

            <div className={styles.menuContentStagger}>

            {/* Contexto Territorial / Institucional */}
            {(currentUserData.institucion || nivelText || contextLocationValue) && (
              <div className="p-3 pb-1">
                <div
                  className="rounded-2xl border p-2.5 space-y-2"
                  style={{
                    backgroundColor: 'var(--color-navbar-tint-bg, rgba(22, 50, 151, 0.08))',
                    borderColor: 'var(--color-navbar-tint-border, rgba(22, 50, 151, 0.24))',
                  }}
                >
                  {currentUserData.institucion && (
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center shrink-0">
                        <MdSchool
                          aria-hidden="true"
                          className="w-4 h-4"
                          style={{ color: 'var(--color-navbar-accent, #163297)' }}
                        />
                      </div>
                      <div className="min-w-0 flex-1 leading-tight">
                        <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                          Institución
                        </span>
                        <span
                          className="block text-xs font-bold text-slate-800 truncate"
                          title={currentUserData.institucion}
                        >
                          {currentUserData.institucion}
                        </span>
                      </div>
                    </div>
                  )}

                  {nivelText && (
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center shrink-0">
                        <MdLayers
                          aria-hidden="true"
                          className="w-4 h-4"
                          style={{ color: 'var(--color-navbar-accent, #163297)' }}
                        />
                      </div>
                      <div className="min-w-0 flex-1 leading-tight">
                        <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                          Nivel
                        </span>
                        <span className="block text-xs font-bold text-slate-800 truncate">
                          {nivelText}
                        </span>
                      </div>
                    </div>
                  )}

                  {contextLocationValue && (
                    <div className="flex items-center gap-2.5">
                      <div className="w-7 h-7 rounded-xl bg-white border border-slate-200/80 shadow-2xs flex items-center justify-center shrink-0">
                        <MdOutlineLocationOn
                          aria-hidden="true"
                          className="w-4 h-4"
                          style={{ color: 'var(--color-navbar-accent, #163297)' }}
                        />
                      </div>
                      <div className="min-w-0 flex-1 leading-tight">
                        <span className="block text-xs font-bold uppercase tracking-wider text-slate-500">
                          {contextLocationLabel}
                        </span>
                        <span className="block text-xs font-bold text-slate-800 break-words leading-snug">
                          {contextLocationValue}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Acciones */}
            <div className="p-2.5 space-y-1">
              <Link
                prefetch={false}
                href="/mi-cuenta"
                className="group flex items-center justify-between w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-semibold text-slate-700 hover:text-slate-950 hover:bg-slate-100/85 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-700 focus-visible:ring-offset-1"
                onClick={() => closeMenu(false)}
              >
                <div className="flex items-center gap-2.5">
                  <MdAccountCircle
                    aria-hidden="true"
                    className="w-5 h-5 shrink-0"
                    style={{ color: 'var(--color-navbar-accent, #163297)' }}
                  />
                  <span>Mi cuenta</span>
                </div>
                <FiChevronRight
                  aria-hidden="true"
                  className="w-4 h-4 text-slate-400 group-hover:text-slate-700 group-hover:translate-x-0.5 transition-all"
                />
              </Link>

              <button
                type="button"
                className="flex items-center justify-between w-full min-h-[42px] px-3 py-2 rounded-xl text-sm font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-all cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600 focus-visible:ring-offset-1"
                onClick={handleLogoutClick}
              >
                  <div className="flex items-center gap-2.5">
                    <FiLogOut aria-hidden="true" className="w-4 h-4 shrink-0" />
                    <span>Cerrar sesión</span>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showLogoutModal && (
        <ModalConfirmarLogout
          onClose={() => setShowLogoutModal(false)}
          onConfirm={handleConfirmLogout}
        />
      )}
    </>
  );
};

export default NavbarUserMenu;
