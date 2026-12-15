import React, { useEffect, useId, useMemo, useRef, useState } from 'react';
import {
  FiUser,
  FiMail,
  FiPhone,
  FiCopy,
  FiCheck,
  FiShield,
  FiExternalLink,
  FiLock,
  FiCheckCircle,
  FiAlertCircle,
  FiCamera,
  FiTrash2,
  FiEdit3,
} from 'react-icons/fi';
import {
  RiCompass3Line,
  RiLoader4Line,
  RiMapPin2Line,
  RiShieldCheckLine,
  RiShieldStarLine,
  RiShieldUserLine,
  RiUserStarLine,
} from 'react-icons/ri';
import { HiOutlineAcademicCap, HiOutlineIdentification } from 'react-icons/hi2';
import { InicioPalette } from '@/components/inicio/inicioPalettes';
import { useCachedUserPhoto } from '@/features/utils/userPhotoCache';
import { resolveTerritorialIdentity } from '@/features/utils/territorialIdentity';
import {
  getAreaTexto,
  getCaracteristicasDirectivoTexto,
} from '@/fuctions/regiones';
import { DEFAULT_PROFILE_SUBTITLE } from './miCuentaProfileSubtitles';
import animStyles from './MiCuenta.module.css';

const CARD_NOISE_BG = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

interface MiCuentaViewProps {
  currentUserData: any;
  palette: InicioPalette;
  copiedKey: string | null;
  isUploadingPhoto: boolean;
  canEdit: boolean;
  profileSubtitle?: string;
  isDrep?: boolean;
  isSavingSubtitle?: boolean;
  fileInputRef: React.RefObject<HTMLInputElement>;
  onCopy: (text: string, key: string) => void;
  onOpenEditModal: () => void;
  onOpenSubtitleEditor?: () => void;
  onPhotoSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemovePhoto: () => void;
}

const getInitials = (nombres?: string, apellidos?: string) => {
  const n = (nombres || '').trim().charAt(0);
  const a = (apellidos || '').trim().charAt(0);
  return (n + a).toUpperCase() || 'U';
};

export const MiCuentaView: React.FC<MiCuentaViewProps> = ({
  currentUserData,
  palette,
  copiedKey,
  isUploadingPhoto,
  canEdit,
  profileSubtitle = DEFAULT_PROFILE_SUBTITLE,
  isDrep = false,
  isSavingSubtitle = false,
  fileInputRef,
  onCopy,
  onOpenEditModal,
  onOpenSubtitleEditor,
  onPhotoSelect,
  onRemovePhoto,
}) => {
  const backdropRef = useRef<HTMLDivElement | null>(null);
  const parallaxImgRef = useRef<HTMLImageElement | null>(null);
  const chevronSvgRef = useRef<SVGSVGElement | null>(null);
  const [isPhotoMenuOpen, setIsPhotoMenuOpen] = useState(false);
  const photoMenuContainerRef = useRef<HTMLDivElement | null>(null);
  const photoEditBtnRef = useRef<HTMLButtonElement | null>(null);
  const photoMenuId = useId();

  useEffect(() => {
    if (!isPhotoMenuOpen) return;

    const handleClickOutside = (event: MouseEvent) => {
      if (
        photoMenuContainerRef.current &&
        !photoMenuContainerRef.current.contains(event.target as Node)
      ) {
        setIsPhotoMenuOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsPhotoMenuOpen(false);
        photoEditBtnRef.current?.focus();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isPhotoMenuOpen]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const supportsScrollDriven =
      typeof CSS !== 'undefined' &&
      typeof CSS.supports === 'function' &&
      CSS.supports('(animation-timeline: scroll()) and (animation-range: 0% 100%)');
    const prefersReducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (supportsScrollDriven || prefersReducedMotion) return;

    const findScrollContainer = (el: HTMLElement | null): HTMLElement | Window => {
      let node = el?.parentElement || null;
      while (node && node !== document.body && node !== document.documentElement) {
        const { overflowY } = window.getComputedStyle(node);
        if (overflowY === 'auto' || overflowY === 'scroll') {
          return node;
        }
        node = node.parentElement;
      }
      return window;
    };

    const scroller = findScrollContainer(backdropRef.current);
    let rafId = 0;
    let isScheduled = false;

    const updateOnScroll = () => {
      rafId = 0;
      isScheduled = false;
      const scrollTop =
        scroller === window
          ? window.scrollY || document.documentElement.scrollTop || 0
          : (scroller as HTMLElement).scrollTop;
      const maxScroll =
        scroller === window
          ? Math.max(0, document.documentElement.scrollHeight - window.innerHeight)
          : Math.max(
              0,
              (scroller as HTMLElement).scrollHeight - (scroller as HTMLElement).clientHeight
            );

      const imgEl = parallaxImgRef.current;
      const svgEl = chevronSvgRef.current;
      const paths = svgEl ? Array.from(svgEl.querySelectorAll('path')) : [];

      if (maxScroll <= 0) {
        if (imgEl) imgEl.style.transform = '';
        if (svgEl) {
          svgEl.style.transform = '';
          svgEl.style.opacity = '';
        }
        paths.forEach((p) => {
          p.style.strokeDashoffset = '0';
        });
        return;
      }

      const progress = Math.min(1, Math.max(0, scrollTop / maxScroll));
      if (imgEl) {
        const imgTranslateY = -(progress * 24);
        const imgScale = 1.16 - progress * 0.1;
        imgEl.style.transform = `translate3d(0, ${imgTranslateY}%, 0) scale(${imgScale.toFixed(3)})`;
      }

      const chevronProgress = Math.min(1, progress / 0.85);
      if (svgEl) {
        const chevronTranslateY = (1 - chevronProgress) * 62;
        const chevronScale = 0.86 + chevronProgress * 0.16;
        svgEl.style.transform = `translate3d(0, ${chevronTranslateY}%, 0) scale(${chevronScale.toFixed(3)})`;
        svgEl.style.opacity = `${0.42 + chevronProgress * 0.5}`;
      }
      paths.forEach((p) => {
        p.style.strokeDashoffset = `${(1 - chevronProgress) * 0.55}`;
      });
    };

    const scheduleUpdate = () => {
      if (isScheduled) return;
      isScheduled = true;
      rafId = window.requestAnimationFrame(updateOnScroll);
    };

    updateOnScroll();
    scroller.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      scroller.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, []);

  const territorialIdentity = useMemo(
    () => resolveTerritorialIdentity(currentUserData),
    [currentUserData]
  );

  const rolId = territorialIdentity.rolNum;
  const rolNombre = territorialIdentity.roleLabel;
  const jurisdiccionTexto = territorialIdentity.jurisdictionLabel;
  const ugelTopLine = territorialIdentity.topLine;
  const ugelBottomLine = territorialIdentity.bottomLine;
  const isLongTerritorialSignature = ugelBottomLine.length > 14;

  const roleIcon = useMemo(() => {
    if (rolId === 1) return <RiCompass3Line aria-hidden="true" className="w-4 h-4 shrink-0" />;
    if (rolId === 2) return <RiShieldUserLine aria-hidden="true" className="w-4 h-4 shrink-0" />;
    if (rolId === 3) return <RiUserStarLine aria-hidden="true" className="w-4 h-4 shrink-0" />;
    return <RiShieldStarLine aria-hidden="true" className="w-4 h-4 shrink-0" />;
  }, [rolId]);

  const tienePreguntaSeguridad = Boolean(
    currentUserData?.seguridad?.configurado || currentUserData?.seguridad?.preguntaId
  );

  const fullName = `${currentUserData?.nombres || ''} ${currentUserData?.apellidos || ''}`.trim();
  const resolvedUserPhoto = useCachedUserPhoto(currentUserData?.foto);

  return (
    <div
      ref={backdropRef}
      data-testid="mi-cuenta-backdrop"
      className="relative min-h-[calc(100vh-60px)] overflow-x-clip transition-colors duration-300"
      style={{ backgroundColor: palette.pageBgHex }}
    >
      {/* Fondo atmosférico fijo con parallax en imagen superior y flecha creciente al hacer scroll */}
      <div aria-hidden="true" className="pointer-events-none select-none absolute inset-0 z-0">
        <div className={`sticky top-0 h-screen w-full ${animStyles.clipViewport}`}>
          {/* Imagen superior optimizada (WebP) con parallax en scroll */}
          <div
            data-testid="mi-cuenta-top-banner-bg"
            className={`absolute top-0 inset-x-0 w-full h-[380px] sm:h-[460px] lg:h-[520px] ${animStyles.clipViewport} ${animStyles.bannerReveal}`}
            style={{
              maskImage:
                'linear-gradient(to bottom, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.72) 55%, transparent 100%)',
              WebkitMaskImage:
                'linear-gradient(to bottom, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.72) 55%, transparent 100%)',
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              ref={parallaxImgRef}
              src="/picture-welcome.webp"
              alt=""
              width={1600}
              height={852}
              loading="eager"
              decoding="async"
              className={`w-full h-full object-cover object-[center_22%] opacity-45 ${animStyles.parallaxImg}`}
            />
            <div
              className="absolute inset-0"
              style={{
                background: `linear-gradient(180deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.30) 48%, ${palette.pageBgHex} 100%)`,
              }}
            />
          </div>

          {/* Forma de flecha (chevrones) que sube, crece suavemente y se completa al bajar */}
          <svg
            ref={chevronSvgRef}
            data-testid="mi-cuenta-bottom-right-chevrons"
            aria-hidden="true"
            viewBox="0 0 110 320"
            className={`pointer-events-none select-none absolute bottom-4 right-0 w-[96px] h-[275px] sm:w-[128px] sm:h-[365px] lg:w-[144px] lg:h-[410px] opacity-85 ${animStyles.scrollChevronGroup}`}
          >
            {[0, 74, 148, 222].map((offsetY) => (
              <path
                key={offsetY}
                pathLength={1}
                d={`M 112 ${24 + offsetY} L 94 ${6 + offsetY} L 24 ${76 + offsetY} L 40 ${92 + offsetY} L 94 ${38 + offsetY} L 112 ${56 + offsetY}`}
                fill="none"
                stroke={palette.gridStrokeHex}
                strokeWidth="2.2"
                strokeLinejoin="miter"
                className={animStyles.scrollChevronPath}
              />
            ))}
          </svg>
        </div>
      </div>

      {/* Contenido principal */}
      <div className="relative z-10 max-w-6xl mx-auto px-4 sm:px-8 lg:px-12 py-6 sm:py-9">
        <div className="space-y-6 sm:space-y-8">
          {/* Barra superior: Badges institucionales + Firma territorial estilo Futura */}
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-5">
            <div className={`flex flex-wrap items-center gap-2.5 ${animStyles.fadeDown}`}>
              <span
                data-testid="mi-cuenta-role-badge"
                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-[0.12em] text-white shadow-xs"
                style={{ backgroundColor: palette.ugelStrokeHex }}
              >
                {roleIcon}
                <span>{rolNombre}</span>
              </span>

              <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-bold border backdrop-blur-md bg-white/80 text-emerald-700 border-emerald-200/80 shadow-2xs">
                <span
                  aria-hidden="true"
                  className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"
                />
                <span>Cuenta Activa</span>
              </span>
            </div>

            {/* Firma territorial UGEL / DREP estilo Futura */}
            <div
              data-testid="mi-cuenta-ugel-badge"
              aria-label={jurisdiccionTexto}
              className="flex flex-col items-start md:items-end select-none max-w-full md:shrink-0"
              style={{ fontFamily: "'Futura', 'Poppins', 'Montserrat', sans-serif" }}
            >
              <span
                className={`${
                  isLongTerritorialSignature
                    ? 'text-base xsm:text-lg sm:text-2xl lg:text-[1.85rem] leading-[1.05]'
                    : 'text-3xl sm:text-4xl lg:text-[3.1rem] leading-[0.88]'
                } font-black italic uppercase tracking-tight max-w-full break-words ${animStyles.ugelLine}`}
                style={{ color: palette.ugelStrokeHex }}
              >
                {ugelTopLine}
              </span>
              <span
                className={`${
                  isLongTerritorialSignature
                    ? 'text-base xsm:text-lg sm:text-2xl lg:text-[1.85rem] leading-[1.1]'
                    : 'text-3xl sm:text-4xl lg:text-[3.1rem] leading-[0.98]'
                } font-black italic uppercase tracking-tight max-w-full break-words ${animStyles.ugelLine} ${animStyles.delay140}`}
                style={{
                  color: 'rgba(255, 255, 255, 0.22)',
                  WebkitTextStroke: `${isLongTerritorialSignature ? '1.4px' : '2px'} ${palette.ugelStrokeHex}`,
                  paintOrder: 'fill stroke',
                  textRendering: 'geometricPrecision',
                  filter: 'drop-shadow(0 2px 10px rgba(15, 23, 42, 0.08))',
                }}
              >
                {' '}
                {ugelBottomLine}
              </span>
            </div>
          </div>

          {/* HERO EDITORIAL DEL PERFIL */}
          <section
            aria-label="Cabecera del perfil de usuario"
            className="space-y-6"
          >
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              {/* Avatar tipo carnet + Identidad editorial */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-6">
                <div ref={photoMenuContainerRef} className="relative w-fit shrink-0 z-30">
                  {resolvedUserPhoto ? (
                    <div className="relative overflow-hidden w-24 h-24 sm:w-28 sm:h-28 rounded-full ring-4 ring-white/90 shadow-[0_20px_42px_-16px_rgba(15,23,42,0.35)] bg-white">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={resolvedUserPhoto}
                        alt={`Foto de ${currentUserData?.nombres || 'Usuario'}`}
                        loading="eager"
                        decoding="sync"
                        fetchPriority="high"
                        className="w-full h-full object-cover contrast-[1.04] saturate-[0.9]"
                      />
                      {/* Filtro tonal y viñeta sutil acorde a la paleta de /inicio */}
                      <div
                        data-testid="mi-cuenta-photo-tint"
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full mix-blend-soft-light opacity-60"
                        style={{
                          background: `linear-gradient(145deg, ${palette.ugelStrokeHex} 0%, transparent 55%, ${palette.cardSurfaceHex} 100%)`,
                        }}
                      />
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-white/25"
                        style={{
                          background: `radial-gradient(circle at 75% 20%, transparent 45%, ${palette.cardSurfaceHex}29 100%)`,
                        }}
                      />
                    </div>
                  ) : (
                    <div
                      className="relative overflow-hidden w-24 h-24 sm:w-28 sm:h-28 rounded-full text-white font-black text-2xl sm:text-3xl flex items-center justify-center ring-4 ring-white/90 shadow-[0_20px_42px_-16px_rgba(15,23,42,0.35)] select-none tracking-wider"
                      style={{ backgroundColor: palette.cardSurfaceHex }}
                      aria-label="Avatar de iniciales"
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 100 100"
                        className="pointer-events-none absolute inset-0 w-full h-full opacity-55"
                      >
                        <circle cx="82" cy="18" r="36" fill={palette.cardRingHex} fillOpacity="0.45" />
                        <circle cx="82" cy="18" r="20" fill={palette.cardSurfaceHex} fillOpacity="0.9" />
                      </svg>
                      <span className="relative z-10">
                        {getInitials(currentUserData?.nombres, currentUserData?.apellidos)}
                      </span>
                    </div>
                  )}

                  {/* Único botón de editar foto en el avatar */}
                  <button
                    ref={photoEditBtnRef}
                    type="button"
                    onClick={() => setIsPhotoMenuOpen((prev) => !prev)}
                    disabled={isUploadingPhoto}
                    aria-label="Editar foto de perfil"
                    aria-expanded={isPhotoMenuOpen}
                    aria-controls={photoMenuId}
                    title="Editar foto"
                    style={{ backgroundColor: palette.ugelStrokeHex }}
                    className="absolute bottom-0 right-0 inline-flex items-center justify-center w-7 h-7 rounded-full text-white shadow-md ring-2 ring-white transition-transform cursor-pointer hover:scale-105 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 disabled:opacity-50"
                  >
                    {isUploadingPhoto ? (
                      <RiLoader4Line aria-hidden="true" className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <FiEdit3 aria-hidden="true" className="w-3.5 h-3.5" />
                    )}
                  </button>

                  {/* Menú flotante al hacer clic en Editar: Cámara (agregar nueva foto) y Borrar */}
                  {isPhotoMenuOpen && (
                    <div
                      id={photoMenuId}
                      className={`absolute left-0 top-[calc(100%+10px)] w-52 rounded-2xl bg-white border shadow-2xl p-1.5 space-y-1 z-40 ${palette.accentBorder}`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setIsPhotoMenuOpen(false);
                          fileInputRef.current?.click();
                        }}
                        disabled={isUploadingPhoto}
                        aria-label="Agregar nueva foto"
                        className="flex items-center gap-2.5 w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold text-slate-800 hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-700"
                      >
                        <FiCamera aria-hidden="true" className={`w-4 h-4 shrink-0 ${palette.accentText}`} />
                        <span>Agregar nueva foto</span>
                      </button>

                      {currentUserData?.foto && (
                        <button
                          type="button"
                          onClick={() => {
                            setIsPhotoMenuOpen(false);
                            onRemovePhoto();
                          }}
                          disabled={isUploadingPhoto}
                          aria-label="Eliminar foto de perfil"
                          className="flex items-center gap-2.5 w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 hover:text-rose-700 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-600"
                        >
                          <FiTrash2 aria-hidden="true" className="w-4 h-4 shrink-0" />
                          <span>Borrar foto</span>
                        </button>
                      )}
                    </div>
                  )}

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={onPhotoSelect}
                    className="hidden"
                  />
                </div>

                {/* Tipografía editorial del perfil */}
                <div className="space-y-2 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p
                      data-testid="mi-cuenta-profile-subtitle"
                      className="text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-slate-600"
                    >
                      {profileSubtitle || DEFAULT_PROFILE_SUBTITLE}
                    </p>
                    {isDrep && onOpenSubtitleEditor && (
                      <button
                        type="button"
                        data-testid="mi-cuenta-edit-subtitle-btn"
                        onClick={onOpenSubtitleEditor}
                        disabled={isSavingSubtitle}
                        aria-label="Editar texto de perfil institucional por rol"
                        title="Editar texto por rol"
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-lg border transition-all cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-700 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${palette.paletteBtnClass}`}
                        style={
                          palette.isCustom
                            ? { borderColor: palette.accentBorderHex }
                            : undefined
                        }
                      >
                        <FiEdit3
                          aria-hidden="true"
                          className={`w-3.5 h-3.5 ${palette.accentText}`}
                          style={palette.isCustom ? { color: palette.accentHex } : undefined}
                        />
                      </button>
                    )}
                  </div>
                  <h1
                    data-testid="mi-cuenta-hero-title"
                    className="text-2xl sm:text-4xl lg:text-[2.65rem] font-black tracking-tight uppercase leading-[1.06] transition-colors duration-300 break-words"
                    style={{ color: palette.cardSurfaceHex }}
                  >
                    {fullName || 'Usuario del Sistema'}
                  </h1>
                </div>
              </div>

              {/* Acción principal del Hero */}
              {canEdit && (
                <div className={`flex flex-wrap items-center gap-3 shrink-0 ${animStyles.fadeUp} ${animStyles.delay160}`}>
                  <button
                    type="button"
                    onClick={onOpenEditModal}
                    className={`min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${palette.primaryBtn}`}
                    style={
                      palette.isCustom
                        ? { backgroundColor: palette.btnBgHex, color: palette.btnTextHex }
                        : undefined
                    }
                  >
                    <FiEdit3 aria-hidden="true" className="w-4 h-4 shrink-0" />
                    <span>Editar mis datos</span>
                  </button>
                </div>
              )}
            </div>

            {/* FILA BENTO RESUMEN DEL HERO (4 tarjetas oscuras con patrón de /inicio) */}
            <div className="grid grid-cols-1 xsm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
              {/* Bento 1: DNI */}
              <div
                className={`group relative overflow-hidden rounded-3xl border border-white/15 shadow-[0_18px_40px_-20px_rgba(15,23,42,0.55)] p-5 flex flex-col justify-between gap-3 text-white ${animStyles.pillarCard} ${animStyles.fadeUp} ${animStyles.delay240}`}
                style={{ backgroundColor: palette.cardSurfaceHex }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay"
                  style={{ backgroundImage: CARD_NOISE_BG, backgroundSize: '140px 140px' }}
                />
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-white/12 text-white border border-white/15 flex items-center justify-center shrink-0">
                    <HiOutlineIdentification aria-hidden="true" className="w-4 h-4" />
                  </div>
                  <span
                    aria-hidden="true"
                    className="h-[2.5px] w-6 group-hover:w-10 rounded-full bg-white/35 group-hover:bg-white/85 transition-all duration-300"
                  />
                </div>
                <div className="relative z-10 space-y-1">
                  <span className="block text-xs font-bold uppercase tracking-wider text-white/70">
                    Documento (DNI)
                  </span>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-lg font-extrabold tracking-wide text-white">
                      {currentUserData?.dni || '—'}
                    </span>
                    {currentUserData?.dni && (
                      <button
                        type="button"
                        onClick={() => onCopy(currentUserData.dni || '', 'dni-top')}
                        aria-label="Copiar DNI al portapapeles"
                        title="Copiar DNI"
                        className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] rounded-xl bg-white/12 hover:bg-white/25 border border-white/15 text-white transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white"
                      >
                        {copiedKey === 'dni-top' ? (
                          <FiCheck aria-hidden="true" className="w-4 h-4 text-emerald-300" />
                        ) : (
                          <FiCopy aria-hidden="true" className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Bento 2: Jurisdicción */}
              <div
                className={`group relative overflow-hidden rounded-3xl border border-white/15 shadow-[0_18px_40px_-20px_rgba(15,23,42,0.55)] p-5 flex flex-col justify-between gap-3 text-white ${animStyles.pillarCard} ${animStyles.fadeUp} ${animStyles.delay320}`}
                style={{ backgroundColor: palette.cardSurfaceHex }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay"
                  style={{ backgroundImage: CARD_NOISE_BG, backgroundSize: '140px 140px' }}
                />
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-white/12 text-white border border-white/15 flex items-center justify-center shrink-0">
                    <RiMapPin2Line aria-hidden="true" className="w-4 h-4" />
                  </div>
                  <span
                    aria-hidden="true"
                    className="h-[2.5px] w-6 group-hover:w-10 rounded-full bg-white/35 group-hover:bg-white/85 transition-all duration-300"
                  />
                </div>
                <div className="relative z-10 space-y-1">
                  <span className="block text-xs font-bold uppercase tracking-wider text-white/70">
                    Jurisdicción
                  </span>
                  <p
                    className={`${
                      jurisdiccionTexto.length > 22 ? 'text-sm leading-snug' : 'text-base truncate'
                    } font-extrabold text-white`}
                    title={jurisdiccionTexto}
                  >
                    {jurisdiccionTexto}
                  </p>
                </div>
              </div>

              {/* Bento 3: Tipo de Acceso */}
              <div
                className={`group relative overflow-hidden rounded-3xl border border-white/15 shadow-[0_18px_40px_-20px_rgba(15,23,42,0.55)] p-5 flex flex-col justify-between gap-3 text-white ${animStyles.pillarCard} ${animStyles.fadeUp} ${animStyles.delay380}`}
                style={{ backgroundColor: palette.cardSurfaceHex }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay"
                  style={{ backgroundImage: CARD_NOISE_BG, backgroundSize: '140px 140px' }}
                />
                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-white/12 text-white border border-white/15 flex items-center justify-center shrink-0">
                    {roleIcon}
                  </div>
                  <span
                    aria-hidden="true"
                    className="h-[2.5px] w-6 group-hover:w-10 rounded-full bg-white/35 group-hover:bg-white/85 transition-all duration-300"
                  />
                </div>
                <div className="relative z-10 space-y-1">
                  <span className="block text-xs font-bold uppercase tracking-wider text-white/70">
                    Tipo de Acceso
                  </span>
                  <p className="text-base font-extrabold text-white truncate" title={rolNombre}>
                    {rolNombre}
                  </p>
                </div>
              </div>

              {/* Bento 4: Seguridad (con anillos concéntricos Bento de /inicio) */}
              <div
                className={`group relative overflow-hidden rounded-3xl border border-white/15 shadow-[0_18px_40px_-20px_rgba(15,23,42,0.55)] p-5 flex flex-col justify-between gap-3 text-white ${animStyles.pillarCard} ${animStyles.fadeUp} ${animStyles.delay460}`}
                style={{ backgroundColor: palette.cardSurfaceHex }}
              >
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay"
                  style={{ backgroundImage: CARD_NOISE_BG, backgroundSize: '140px 140px' }}
                />
                <svg
                  data-testid="mi-cuenta-bento-rings"
                  aria-hidden="true"
                  viewBox="0 0 220 180"
                  preserveAspectRatio="xMidYMid slice"
                  className="pointer-events-none select-none absolute right-0 top-0 bottom-0 h-full w-[62%] opacity-65 transition-all duration-500 ease-out group-hover:opacity-85 group-hover:translate-x-1"
                >
                  <circle cx="140" cy="22" r="82" fill={palette.cardRingHex} fillOpacity="0.32" />
                  <circle cx="140" cy="22" r="56" fill={palette.cardSurfaceHex} fillOpacity="0.92" />
                  <circle cx="140" cy="22" r="32" fill={palette.cardRingHex} fillOpacity="0.42" />
                  <circle cx="140" cy="158" r="82" fill={palette.cardRingHex} fillOpacity="0.32" />
                  <circle cx="140" cy="158" r="56" fill={palette.cardSurfaceHex} fillOpacity="0.92" />
                </svg>

                <div className="relative z-10 flex items-center justify-between gap-2">
                  <div className="w-9 h-9 rounded-xl bg-white/12 text-white border border-white/15 flex items-center justify-center shrink-0">
                    <RiShieldCheckLine aria-hidden="true" className="w-4 h-4" />
                  </div>
                  <span
                    aria-hidden="true"
                    className="h-[2.5px] w-6 group-hover:w-10 rounded-full bg-white/35 group-hover:bg-white/85 transition-all duration-300"
                  />
                </div>
                <div className="relative z-10 space-y-1">
                  <span className="block text-xs font-bold uppercase tracking-wider text-white/70">
                    Seguridad
                  </span>
                  <div className="flex items-center gap-2">
                    {tienePreguntaSeguridad ? (
                      <>
                        <FiCheckCircle aria-hidden="true" className="w-4 h-4 text-emerald-300 shrink-0" />
                        <span className="text-base font-extrabold text-emerald-200">Protegida</span>
                      </>
                    ) : (
                      <>
                        <FiAlertCircle aria-hidden="true" className="w-4 h-4 text-amber-300 shrink-0" />
                        <span className="text-base font-extrabold text-amber-200">Básica</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* TARJETAS DETALLADAS EN GRID */}
          <section
            aria-label="Detalles de la cuenta"
            className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1"
          >
            {/* TARJETA 1: DATOS PERSONALES */}
            <article
              className={`rounded-3xl border bg-white/85 backdrop-blur-md shadow-[0_18px_40px_-24px_rgba(15,23,42,0.18)] p-5 sm:p-6 space-y-4 ${palette.accentBorder} ${animStyles.fadeUp} ${animStyles.delay320}`}
              style={palette.isCustom ? { borderColor: palette.accentBorderHex } : undefined}
            >
              <header className="flex items-center gap-3 pb-3 border-b border-slate-200/70">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${palette.accentBorder} ${palette.accentBgSoft} ${palette.accentText}`}
                  style={
                    palette.isCustom
                      ? {
                          borderColor: palette.accentBorderHex,
                          backgroundColor: palette.accentSoftHex,
                          color: palette.accentHex,
                        }
                      : undefined
                  }
                >
                  <FiUser aria-hidden="true" className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-950">
                    Datos Personales
                  </h2>
                  <p className="text-xs text-slate-500">
                    Identidad y credenciales registradas del usuario
                  </p>
                </div>
              </header>

              <dl className="divide-y divide-slate-200/60 text-sm">
                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Nombres</dt>
                  <dd className="text-slate-950 font-semibold text-right capitalize">
                    {currentUserData?.nombres || '—'}
                  </dd>
                </div>

                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Apellidos</dt>
                  <dd className="text-slate-950 font-semibold text-right capitalize">
                    {currentUserData?.apellidos || '—'}
                  </dd>
                </div>

                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Documento de Identidad</dt>
                  <dd className="flex items-center gap-2">
                    <span className="font-mono font-bold text-slate-900 bg-slate-100/80 px-2.5 py-1 rounded-lg border border-slate-200/80 text-xs">
                      {currentUserData?.dni || '—'}
                    </span>
                    {currentUserData?.dni && (
                      <button
                        type="button"
                        onClick={() => onCopy(currentUserData.dni || '', 'dni-row')}
                        aria-label="Copiar número de documento"
                        className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] p-1.5 text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-700"
                        title="Copiar DNI"
                      >
                        {copiedKey === 'dni-row' ? (
                          <span className="flex items-center gap-1 text-xs text-emerald-700 font-semibold">
                            <FiCheck aria-hidden="true" className="w-3.5 h-3.5" /> Copiado
                          </span>
                        ) : (
                          <FiCopy aria-hidden="true" className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </dd>
                </div>

                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Nombre de Usuario</dt>
                  <dd className="font-mono text-slate-700 bg-slate-100/80 px-2.5 py-1 rounded-lg text-xs border border-slate-200/80">
                    {currentUserData?.dni || '—'}
                  </dd>
                </div>

                {currentUserData?.sexo?.name && (
                  <div className="py-3 flex justify-between items-center gap-4">
                    <dt className="text-slate-600 font-medium">Género</dt>
                    <dd className="text-slate-900 font-semibold capitalize">
                      {currentUserData.sexo.name}
                    </dd>
                  </div>
                )}
              </dl>
            </article>

            {/* TARJETA 2: INFORMACIÓN INSTITUCIONAL */}
            <article
              className={`rounded-3xl border bg-white/85 backdrop-blur-md shadow-[0_18px_40px_-24px_rgba(15,23,42,0.18)] p-5 sm:p-6 space-y-4 ${palette.accentBorder} ${animStyles.fadeUp} ${animStyles.delay380}`}
              style={palette.isCustom ? { borderColor: palette.accentBorderHex } : undefined}
            >
              <header className="flex items-center gap-3 pb-3 border-b border-slate-200/70">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${palette.accentBorder} ${palette.accentBgSoft} ${palette.accentText}`}
                  style={
                    palette.isCustom
                      ? {
                          borderColor: palette.accentBorderHex,
                          backgroundColor: palette.accentSoftHex,
                          color: palette.accentHex,
                        }
                      : undefined
                  }
                >
                  <HiOutlineAcademicCap aria-hidden="true" className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-950">
                    Información Institucional
                  </h2>
                  <p className="text-xs text-slate-500">
                    Jurisdicción educativa, sede y función asignada
                  </p>
                </div>
              </header>

              <dl className="divide-y divide-slate-200/60 text-sm">
                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Cargo / Función</dt>
                  <dd className="text-slate-950 font-semibold text-right">{rolNombre}</dd>
                </div>

                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">
                    {territorialIdentity.isRegionalOrDrep ? 'Jurisdicción' : 'Jurisdicción / UGEL'}
                  </dt>
                  <dd className="text-slate-950 font-semibold text-right">{jurisdiccionTexto}</dd>
                </div>

                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Institución Educativa</dt>
                  <dd
                    className="text-slate-950 font-semibold text-right max-w-[240px] truncate"
                    title={currentUserData?.institucion || 'Sede Regional / UGEL'}
                  >
                    {currentUserData?.institucion || 'Sede Regional / UGEL'}
                  </dd>
                </div>

                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Código Modular</dt>
                  <dd className="font-mono text-slate-700 bg-slate-100/80 px-2.5 py-1 rounded-lg text-xs border border-slate-200/80">
                    {currentUserData?.modular || 'No aplica'}
                  </dd>
                </div>

                {currentUserData?.area !== undefined && (
                  <div className="py-3 flex justify-between items-center gap-4">
                    <dt className="text-slate-600 font-medium">Área</dt>
                    <dd className="text-slate-900 font-semibold capitalize">
                      {getAreaTexto(currentUserData.area) || '—'}
                    </dd>
                  </div>
                )}

                {currentUserData?.caracteristicaCurricular && (
                  <div className="py-3 flex justify-between items-center gap-4">
                    <dt className="text-slate-600 font-medium">Característica</dt>
                    <dd className="text-slate-900 font-semibold capitalize">
                      {getCaracteristicasDirectivoTexto(currentUserData.caracteristicaCurricular) ||
                        currentUserData.caracteristicaCurricular}
                    </dd>
                  </div>
                )}
              </dl>
            </article>

            {/* TARJETA 3: CANALES DE CONTACTO */}
            <article
              className={`rounded-3xl border bg-white/85 backdrop-blur-md shadow-[0_18px_40px_-24px_rgba(15,23,42,0.18)] p-5 sm:p-6 space-y-4 ${palette.accentBorder} ${animStyles.fadeUp} ${animStyles.delay460}`}
              style={palette.isCustom ? { borderColor: palette.accentBorderHex } : undefined}
            >
              <header className="flex items-center justify-between gap-3 pb-3 border-b border-slate-200/70">
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${palette.accentBorder} ${palette.accentBgSoft} ${palette.accentText}`}
                    style={
                      palette.isCustom
                        ? {
                            borderColor: palette.accentBorderHex,
                            backgroundColor: palette.accentSoftHex,
                            color: palette.accentHex,
                          }
                        : undefined
                    }
                  >
                    <FiMail aria-hidden="true" className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-950">
                      Canales de Contacto
                    </h2>
                    <p className="text-xs text-slate-500">
                      Medios registrados para comunicaciones institucionales
                    </p>
                  </div>
                </div>

                {canEdit && (
                  <button
                    type="button"
                    onClick={onOpenEditModal}
                    className={`inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-700 ${palette.paletteBtnClass}`}
                    style={palette.isCustom ? { borderColor: palette.accentBorderHex } : undefined}
                    title="Editar correo y teléfono"
                  >
                    <FiEdit3
                      aria-hidden="true"
                      className={`w-3.5 h-3.5 ${palette.accentText}`}
                      style={palette.isCustom ? { color: palette.accentHex } : undefined}
                    />
                    <span className="hidden sm:inline">Editar</span>
                  </button>
                )}
              </header>

              <dl className="divide-y divide-slate-200/60 text-sm">
                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Correo Electrónico</dt>
                  <dd className="flex items-center gap-1.5 min-w-0">
                    {currentUserData?.email ? (
                      <>
                        <span
                          className="text-slate-900 font-semibold text-right truncate max-w-[170px] sm:max-w-[220px]"
                          title={currentUserData.email}
                        >
                          {currentUserData.email}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onCopy(currentUserData.email || '', 'email-row')}
                            aria-label="Copiar correo electrónico"
                            className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] p-1.5 text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-700"
                            title="Copiar email"
                          >
                            {copiedKey === 'email-row' ? (
                              <span className="flex items-center gap-1 text-xs text-emerald-700 font-semibold">
                                <FiCheck aria-hidden="true" className="w-3.5 h-3.5" /> Copiado
                              </span>
                            ) : (
                              <FiCopy aria-hidden="true" className="w-4 h-4" />
                            )}
                          </button>
                          <a
                            href={`mailto:${currentUserData.email}`}
                            className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] p-1.5 text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-700"
                            title="Enviar correo"
                            aria-label="Abrir cliente de correo"
                          >
                            <FiExternalLink aria-hidden="true" className="w-4 h-4" />
                          </a>
                        </div>
                      </>
                    ) : canEdit ? (
                      <button
                        type="button"
                        onClick={onOpenEditModal}
                        className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-semibold hover:underline cursor-pointer ${palette.accentText}`}
                        style={palette.isCustom ? { color: palette.accentHex } : undefined}
                      >
                        <FiEdit3 aria-hidden="true" className="w-3.5 h-3.5" />
                        <span>+ Agregar correo</span>
                      </button>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </dd>
                </div>

                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Teléfono / Celular</dt>
                  <dd className="flex items-center gap-1.5">
                    {currentUserData?.celular ? (
                      <>
                        <span className="font-mono text-slate-900 font-semibold">
                          {currentUserData.celular}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => onCopy(currentUserData.celular || '', 'phone-row')}
                            aria-label="Copiar número de teléfono"
                            className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] p-1.5 text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-700"
                            title="Copiar teléfono"
                          >
                            {copiedKey === 'phone-row' ? (
                              <span className="flex items-center gap-1 text-xs text-emerald-700 font-semibold">
                                <FiCheck aria-hidden="true" className="w-3.5 h-3.5" /> Copiado
                              </span>
                            ) : (
                              <FiCopy aria-hidden="true" className="w-4 h-4" />
                            )}
                          </button>
                          <a
                            href={`tel:${currentUserData.celular}`}
                            className="inline-flex items-center justify-center min-w-[34px] min-h-[34px] p-1.5 text-slate-500 hover:text-slate-900 rounded-xl hover:bg-slate-100 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-700"
                            title="Llamar"
                            aria-label="Llamar al número telefónico"
                          >
                            <FiPhone aria-hidden="true" className="w-4 h-4" />
                          </a>
                        </div>
                      </>
                    ) : canEdit ? (
                      <button
                        type="button"
                        onClick={onOpenEditModal}
                        className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 py-1 rounded-xl text-xs font-semibold hover:underline cursor-pointer ${palette.accentText}`}
                        style={palette.isCustom ? { color: palette.accentHex } : undefined}
                      >
                        <FiEdit3 aria-hidden="true" className="w-3.5 h-3.5" />
                        <span>+ Agregar teléfono</span>
                      </button>
                    ) : (
                      <span className="text-slate-400">—</span>
                    )}
                  </dd>
                </div>

                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Notificaciones</dt>
                  <dd className="inline-flex items-center gap-1.5 text-emerald-700 text-xs font-semibold bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200/80">
                    <FiCheck aria-hidden="true" className="w-3.5 h-3.5" /> Habilitadas
                  </dd>
                </div>
              </dl>
            </article>

            {/* TARJETA 4: SEGURIDAD Y ACCESO */}
            <article
              className={`rounded-3xl border bg-white/85 backdrop-blur-md shadow-[0_18px_40px_-24px_rgba(15,23,42,0.18)] p-5 sm:p-6 space-y-4 ${palette.accentBorder} ${animStyles.fadeUp} ${animStyles.delay540}`}
              style={palette.isCustom ? { borderColor: palette.accentBorderHex } : undefined}
            >
              <header className="flex items-center gap-3 pb-3 border-b border-slate-200/70">
                <div
                  className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${palette.accentBorder} ${palette.accentBgSoft} ${palette.accentText}`}
                  style={
                    palette.isCustom
                      ? {
                          borderColor: palette.accentBorderHex,
                          backgroundColor: palette.accentSoftHex,
                          color: palette.accentHex,
                        }
                      : undefined
                  }
                >
                  <FiShield aria-hidden="true" className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base sm:text-lg font-bold tracking-tight text-slate-950">
                    Seguridad y Acceso
                  </h2>
                  <p className="text-xs text-slate-500">
                    Estado de autenticación y mecanismos de recuperación
                  </p>
                </div>
              </header>

              <dl className="divide-y divide-slate-200/60 text-sm">
                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Autenticación</dt>
                  <dd className="inline-flex items-center gap-1.5 text-slate-800 text-xs font-semibold bg-slate-100/80 px-2.5 py-1 rounded-xl border border-slate-200/80">
                    <FiLock aria-hidden="true" className="w-3.5 h-3.5 text-slate-500" /> Firebase Auth
                  </dd>
                </div>

                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Pregunta Secreta</dt>
                  <dd>
                    {tienePreguntaSeguridad ? (
                      <span className="inline-flex items-center gap-1.5 text-emerald-700 text-xs font-semibold bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200/80">
                        <FiCheckCircle aria-hidden="true" className="w-3.5 h-3.5" /> Configurada
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-amber-700 text-xs font-semibold bg-amber-50 px-2.5 py-1 rounded-xl border border-amber-200/80">
                        <FiAlertCircle aria-hidden="true" className="w-3.5 h-3.5" /> Pendiente
                      </span>
                    )}
                  </dd>
                </div>

                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">PIN de Seguridad</dt>
                  <dd className="text-xs font-medium text-slate-600">
                    {currentUserData?.seguridad?.pin ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <FiCheck aria-hidden="true" className="w-3.5 h-3.5" /> Asignado
                      </span>
                    ) : (
                      <span className="text-slate-400">No configurado</span>
                    )}
                  </dd>
                </div>

                <div className="py-3 flex justify-between items-center gap-4">
                  <dt className="text-slate-600 font-medium">Estado de Contraseña</dt>
                  <dd>
                    {currentUserData?.debeCambiarContrasena ? (
                      <span className="inline-flex items-center gap-1 text-rose-700 text-xs font-semibold bg-rose-50 px-2.5 py-1 rounded-xl border border-rose-200/80">
                        Cambio requerido
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-semibold bg-emerald-50 px-2.5 py-1 rounded-xl border border-emerald-200/80">
                        Vigente
                      </span>
                    )}
                  </dd>
                </div>
              </dl>
            </article>
          </section>
        </div>
      </div>
    </div>
  );
};
