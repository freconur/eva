import React, { useMemo, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { useSidebarLabels } from '@/features/context/SidebarLabelsContext';
import { useInicioConfig } from '@/features/hooks/useInicioConfig';
import { useRolUsers } from '@/features/hooks/useRolUsers';
import { usePermissions } from '@/features/hooks/usePermissions';
import {
  useGestionEstrategicaConfig,
  canUserAccessGestionEstrategica,
} from '@/features/hooks/useGestionEstrategicaConfig';
import {
  useMatrizAccesoConfig,
  canUserAccessMatriz,
  getUserInstitutionLevels,
} from '@/features/hooks/useMatrizAccesoConfig';
import { buildInicioMenuCards } from '@/components/inicio/inicioMenuCards';
import { buildCustomInicioPalette } from '@/components/inicio/inicioPalettes';
import BannerPaletteControl, {
  PaletteRoleOption,
} from '@/components/common/BannerPaletteControl';
import { resolveTerritorialIdentity } from '@/features/utils/territorialIdentity';
import animStyles from './InicioBienvenida.module.css';
import { HiOutlineMenu } from 'react-icons/hi';
import {
  RiArrowRightLine,
  RiBuilding4Line,
  RiCompass3Line,
  RiExternalLinkLine,
  RiShieldStarLine,
  RiShieldUserLine,
  RiUserSettingsLine,
  RiUserStarLine,
} from 'react-icons/ri';
import { MdEdit } from 'react-icons/md';
import {
  DEFAULT_WELCOME_MESSAGES_BY_ROLE,
  InicioRoleKey,
  resolveEffectiveWelcomeText,
  resolveInicioRoleKey,
} from '@/components/inicio/inicioWelcomeMessages';
import { SidebarConfigurableRole } from '@/features/sidebar/sidebarOrderConfig';
import { WelcomeMessagesEditorModal } from '@/components/inicio/WelcomeMessagesEditorModal';
import { renderFormattedWelcomeMessage } from '@/components/inicio/renderWelcomeMessage';

export type { InicioRoleKey };

const CARD_NOISE_BG = `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")`;

/**
 * Mensajes independientes por rol (respaldo por defecto para compatibilidad y lectura directa).
 */
export const WELCOME_MESSAGES_BY_ROLE: Record<InicioRoleKey, string> =
  DEFAULT_WELCOME_MESSAGES_BY_ROLE;

const resolveSidebarRoleKey = (rolNum?: number): SidebarConfigurableRole => {
  if (rolNum === 1) return 'especialista';
  if (rolNum === 2) return 'director';
  if (rolNum === 3) return 'docente';
  return 'admin';
};

const formatFullName = (user: any): string => {
  const parts = [user?.nombres, user?.apellidos].filter(
    (v) => typeof v === 'string' && v.trim() !== ''
  );
  if (parts.length > 0) return parts.join(' ').trim();
  if (typeof user?.nombre === 'string' && user.nombre.trim()) return user.nombre.trim();
  return '';
};

export const InicioBienvenida: React.FC = () => {
  const { currentUserData, showSidebar } = useGlobalContext();
  const { showSidebarValue } = useRolUsers();
  const { getLabel, customItems, sidebarOrder, sidebarPlacements } = useSidebarLabels();
  const {
    roleKey,
    paletteId,
    paletteIds,
    palette,
    customColor,
    customColors,
    welcomeMessages,
    isSaving,
    savePaletteForRole,
    saveCustomColorForRole,
    saveWelcomeMessages,
  } = useInicioConfig();
  const { accesoConfig: accesoGe } = useGestionEstrategicaConfig();
  const { accesoRoles } = useMatrizAccesoConfig();
  const { hasPermission } = usePermissions();

  const [livePreviewColor, setLivePreviewColor] = useState<{
    roleKey: string;
    hexColor: string;
  } | null>(null);
  const [welcomeEditorOpen, setWelcomeEditorOpen] = useState(false);

  const rolRaw =
    currentUserData?.perfil?.rol !== undefined
      ? currentUserData.perfil.rol
      : currentUserData?.rol;
  const rolNum =
    rolRaw !== undefined && rolRaw !== null && !Number.isNaN(Number(rolRaw))
      ? Number(rolRaw)
      : undefined;

  const isDrep = rolNum === 4;
  const isAdminOrDrep = rolNum === 4 || rolNum === 5;
  const sidebarRoleKey = resolveSidebarRoleKey(rolNum);

  const effectivePaletteId =
    livePreviewColor && livePreviewColor.roleKey === roleKey ? 'custom' : paletteId;
  const effectiveCustomColor =
    livePreviewColor && livePreviewColor.roleKey === roleKey
      ? livePreviewColor.hexColor
      : customColor;

  const activePalette = useMemo(
    () =>
      livePreviewColor && livePreviewColor.roleKey === roleKey
        ? buildCustomInicioPalette(livePreviewColor.hexColor)
        : palette,
    [livePreviewColor, palette, roleKey]
  );

  const inicioPaletteRoleOptions: readonly PaletteRoleOption[] = useMemo(
    () => [
      { key: 'admin', label: 'DREP' },
      { key: 'especialista', label: 'Espec.' },
      { key: 'director', label: 'Director' },
      { key: 'docente', label: 'Docente' },
      { key: 'regional', label: 'Regional' },
    ],
    []
  );

  const welcomeMessageText = resolveEffectiveWelcomeText(roleKey, welcomeMessages);
  const userNiveles = getUserInstitutionLevels(currentUserData);
  const canSeeGestionEstrategica =
    isAdminOrDrep || canUserAccessGestionEstrategica(rolNum, accesoGe, userNiveles);
  const canSeeMatriz =
    isAdminOrDrep || canUserAccessMatriz(rolNum, accesoRoles, userNiveles);

  const ugelPrefix = getLabel('sidebar_subtituloPrefix', 'ugel').trim() || 'ugel';
  const territorialIdentity = useMemo(
    () => resolveTerritorialIdentity(currentUserData, ugelPrefix),
    [currentUserData, ugelPrefix]
  );

  const roleLabel = territorialIdentity.roleLabel;
  const ugelTopLine = territorialIdentity.topLine;
  const ugelBottomLine = territorialIdentity.bottomLine;
  const ugelDisplayLabel = territorialIdentity.displayLabel;
  const isLongTerritorialSignature = ugelBottomLine.length > 14;

  const roleIcon = useMemo(() => {
    if (rolNum === 1) return <RiCompass3Line className="w-4 h-4 shrink-0" />;
    if (rolNum === 2) return <RiShieldUserLine className="w-4 h-4 shrink-0" />;
    if (rolNum === 3) return <RiUserStarLine className="w-4 h-4 shrink-0" />;
    return <RiShieldStarLine className="w-4 h-4 shrink-0" />;
  }, [rolNum]);

  const fullName = useMemo(() => formatFullName(currentUserData), [currentUserData]);

  const institucionName =
    typeof currentUserData?.institucion === 'string' && currentUserData.institucion.trim()
      ? currentUserData.institucion.trim()
      : '';

  const formattedDate = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('es-PE', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }).format(new Date());
    } catch {
      return '';
    }
  }, []);

  const menuCards = useMemo(
    () =>
      buildInicioMenuCards({
        role: sidebarRoleKey,
        rolNum,
        currentUserData,
        canSeeGestionEstrategica,
        canSeeMatriz,
        hasPermission,
        getLabel,
        customItems,
        sidebarOrder,
        sidebarPlacements,
      }),
    [
      sidebarRoleKey,
      rolNum,
      currentUserData,
      canSeeGestionEstrategica,
      canSeeMatriz,
      hasPermission,
      getLabel,
      customItems,
      sidebarOrder,
      sidebarPlacements,
    ]
  );

  const visibleMenuCards = menuCards.slice(0, 3);

  const renderMenuCard = (card: (typeof menuCards)[number], idx: number) => {
    const staggerDelay =
      idx % 3 === 0
        ? animStyles.delay380
        : idx % 3 === 1
        ? animStyles.delay460
        : animStyles.delay540;
    const showBentoRings = idx === 2;
    const cardClassName = `group relative overflow-hidden rounded-3xl border border-white/15 shadow-[0_18px_40px_-20px_rgba(15,23,42,0.55)] p-5 sm:p-6 min-h-[188px] h-full hover:-translate-y-1.5 hover:border-white/40 hover:shadow-[0_26px_52px_-20px_rgba(15,23,42,0.72)] flex flex-col justify-between gap-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-white ${animStyles.pillarCard}`;
    const hasSubActions = Boolean(card.subActions && card.subActions.length > 0);

    const cardInner = (
      <>
        {/* Textura de ruido sutil sobre superficie oscura */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.06] mix-blend-overlay"
          style={{
            backgroundImage: CARD_NOISE_BG,
            backgroundSize: '140px 140px',
          }}
        />

        {/* Motivo geométrico de anillos concéntricos en la tercera tarjeta */}
        {showBentoRings && (
          <svg
            data-testid="inicio-bento-rings"
            aria-hidden="true"
            viewBox="0 0 260 220"
            preserveAspectRatio="xMidYMid slice"
            className="pointer-events-none select-none absolute right-0 top-0 bottom-0 h-full w-[62%] opacity-65 transition-all duration-500 ease-out group-hover:opacity-85 group-hover:translate-x-1"
          >
            <circle cx="145" cy="16" r="96" fill={activePalette.cardRingHex} fillOpacity="0.32" />
            <circle cx="145" cy="16" r="66" fill={activePalette.cardSurfaceHex} fillOpacity="0.92" />
            <circle cx="145" cy="16" r="40" fill={activePalette.cardRingHex} fillOpacity="0.42" />
            <circle cx="145" cy="16" r="16" fill={activePalette.cardSurfaceHex} fillOpacity="0.92" />

            <circle cx="145" cy="204" r="96" fill={activePalette.cardRingHex} fillOpacity="0.32" />
            <circle cx="145" cy="204" r="66" fill={activePalette.cardSurfaceHex} fillOpacity="0.92" />
            <circle cx="145" cy="204" r="40" fill={activePalette.cardRingHex} fillOpacity="0.42" />
            <circle cx="145" cy="204" r="16" fill={activePalette.cardSurfaceHex} fillOpacity="0.92" />
          </svg>
        )}

        <div className="relative z-10 flex flex-col justify-between gap-4 h-full">
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/12 text-white border border-white/15 flex items-center justify-center shrink-0 transition-all duration-300 ease-out group-hover:bg-white/22 group-hover:border-white/35">
                {card.icon}
              </div>
              <span
                aria-hidden="true"
                className="h-[2.5px] w-6 group-hover:w-10 rounded-full bg-white/35 group-hover:bg-white/85 transition-all duration-300 ease-out"
              />
            </div>

            <h2 className="text-[17px] leading-snug font-bold tracking-tight text-white">
              {card.label}
            </h2>
            <p className="text-xs sm:text-[13px] text-white/75 leading-relaxed">
              {card.description}
            </p>
          </div>

          {hasSubActions ? (
            <div className="relative z-10 flex flex-wrap items-center gap-2 pt-0.5">
              {card.subActions!.map((action) =>
                action.isExternal ? (
                  <a
                    key={action.id}
                    data-testid={`inicio-menu-subaction-${action.id}`}
                    href={action.href}
                    target={action.openInNewTab ? '_blank' : '_self'}
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 min-h-[32px] px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap border border-white/20 bg-white/12 text-white hover:bg-white hover:text-slate-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-white"
                  >
                    <span>{action.label}</span>
                    <RiExternalLinkLine className="w-3.5 h-3.5 shrink-0" />
                  </a>
                ) : (
                  <Link
                    key={action.id}
                    data-testid={`inicio-menu-subaction-${action.id}`}
                    href={action.href}
                    className="inline-flex items-center gap-1.5 min-h-[32px] px-3 py-1 rounded-xl text-xs font-bold whitespace-nowrap border border-white/20 bg-white/12 text-white hover:bg-white hover:text-slate-950 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-white"
                  >
                    <span>{action.label}</span>
                    <RiArrowRightLine className="w-3.5 h-3.5 shrink-0" />
                  </Link>
                )
              )}
            </div>
          ) : (
            <div className="relative z-10 inline-flex items-center gap-1.5 text-xs font-bold text-white/95 pt-0.5">
              <span>Ingresar</span>
              {card.isExternal ? (
                <RiExternalLinkLine className="w-3.5 h-3.5 transition-transform duration-300 ease-out group-hover:translate-x-1" />
              ) : (
                <RiArrowRightLine className="w-3.5 h-3.5 transition-transform duration-300 ease-out group-hover:translate-x-1.5" />
              )}
            </div>
          )}
        </div>
      </>
    );

    const cardStyle = { backgroundColor: activePalette.cardSurfaceHex };
    const cardNode = hasSubActions ? (
      <div
        data-testid={`inicio-menu-card-${card.id}`}
        className={cardClassName}
        style={cardStyle}
      >
        {cardInner}
      </div>
    ) : card.isExternal ? (
      <a
        data-testid={`inicio-menu-card-${card.id}`}
        href={card.href}
        target={card.openInNewTab ? '_blank' : '_self'}
        rel="noopener noreferrer"
        className={cardClassName}
        style={cardStyle}
      >
        {cardInner}
      </a>
    ) : (
      <Link
        data-testid={`inicio-menu-card-${card.id}`}
        href={card.href}
        className={cardClassName}
        style={cardStyle}
      >
        {cardInner}
      </Link>
    );

    return (
      <div key={card.id} className={`${animStyles.fadeUp} ${staggerDelay} h-full`}>
        {cardNode}
      </div>
    );
  };

  return (
    <>
      <Head>
        <title>Inicio | Competence-Lab</title>
        <link rel="preload" as="image" href="/picture-welcome.webp" type="image/webp" />
      </Head>

      <div
        data-testid="inicio-backdrop"
        className="relative min-h-screen overflow-x-clip transition-colors duration-300"
        style={{ backgroundColor: activePalette.pageBgHex, ...activePalette.cssVars }}
      >
        {/* Imagen superior optimizada (WebP) a ancho completo con degradado suave hacia el fondo */}
        <div
          data-testid="inicio-top-banner-bg"
          aria-hidden="true"
          className={`pointer-events-none select-none absolute top-0 inset-x-0 w-full h-[360px] sm:h-[440px] lg:h-[480px] overflow-hidden ${animStyles.bannerReveal}`}
          style={{
            maskImage:
              'linear-gradient(to bottom, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.72) 55%, transparent 100%)',
            WebkitMaskImage:
              'linear-gradient(to bottom, rgba(0, 0, 0, 0.96) 0%, rgba(0, 0, 0, 0.72) 55%, transparent 100%)',
          }}
        >
          <img
            src="/picture-welcome.webp"
            alt=""
            width={1600}
            height={852}
            loading="eager"
            decoding="async"
            className="w-full h-full object-cover object-[center_22%] opacity-45"
          />
          <div
            className="absolute inset-0"
            style={{
              background: `linear-gradient(180deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.30) 48%, ${activePalette.pageBgHex} 100%)`,
            }}
          />
        </div>

        {/* Decoración esquina inferior derecha fija al hacer scroll */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 z-0"
        >
          <div
            data-testid="inicio-chevrons-sticky-frame"
            className="sticky top-0 h-screen w-full overflow-hidden"
          >
            <svg
              data-testid="inicio-bottom-right-chevrons"
              aria-hidden="true"
              viewBox="0 0 110 320"
              className={`pointer-events-none select-none absolute bottom-4 right-0 w-[86px] h-[250px] sm:w-[110px] sm:h-[320px] opacity-85 ${animStyles.fadeUp} ${animStyles.delay240}`}
            >
              {[0, 74, 148, 222].map((offsetY) => (
                <path
                  key={offsetY}
                  d={`M 112 ${24 + offsetY} L 94 ${6 + offsetY} L 24 ${76 + offsetY} L 40 ${92 + offsetY} L 94 ${38 + offsetY} L 112 ${56 + offsetY}`}
                  fill="none"
                  stroke={activePalette.gridStrokeHex}
                  strokeWidth="2.2"
                  strokeLinejoin="miter"
                />
              ))}
            </svg>
          </div>
        </div>

        {/* Contenido principal */}
        <div className="relative z-10 max-w-6xl mx-auto px-5 sm:px-8 lg:px-12 py-6 sm:py-9 min-h-screen">
          <div className="space-y-6 sm:space-y-8">
            {/* Barra superior: Badges + Paleta a la izquierda, y firma territorial UGEL estilo Futura a la derecha */}
            <div className="relative z-50 flex flex-col md:flex-row md:items-start justify-between gap-6">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => showSidebarValue(showSidebar)}
                  aria-label="Abrir menú lateral"
                  title="Abrir menú"
                  className={`lg:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl border backdrop-blur-md cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-600 focus-visible:ring-offset-2 ${animStyles.fadeDown} ${activePalette.badgeClass}`}
                  style={
                    activePalette.isCustom
                      ? { borderColor: activePalette.accentBorderHex }
                      : undefined
                  }
                >
                  <HiOutlineMenu className="w-4 h-4" />
                </button>

                {/* Etiqueta de Rol con identidad visual acorde a la paleta */}
                <div className={`inline-flex flex-wrap items-center gap-2 ${animStyles.fadeDown}`}>
                  <span
                    data-testid="inicio-role-badge"
                    className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-extrabold uppercase tracking-[0.12em] text-white shadow-xs"
                    style={{ backgroundColor: activePalette.ugelStrokeHex }}
                  >
                    {roleIcon}
                    <span>{roleLabel}</span>
                  </span>

                  {institucionName && (
                    <span
                      data-testid="inicio-institucion-badge"
                      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold border backdrop-blur-md bg-white/70 text-slate-800 shadow-2xs ${activePalette.accentBorder}`}
                      style={
                        activePalette.isCustom
                          ? { borderColor: activePalette.accentBorderHex }
                          : undefined
                      }
                    >
                      <RiBuilding4Line
                        className={`w-4 h-4 shrink-0 ${activePalette.accentText}`}
                        style={
                          activePalette.isCustom ? { color: activePalette.accentHex } : undefined
                        }
                      />
                      <span className="truncate max-w-[260px] tracking-wide">
                        {institucionName}
                      </span>
                    </span>
                  )}
                </div>

                {isAdminOrDrep && (
                  <div className={animStyles.fadeDown}>
                    <BannerPaletteControl
                      triggerVariant="light-pill"
                      paletteId={effectivePaletteId}
                      roleOptions={inicioPaletteRoleOptions}
                      defaultRoleKey={roleKey}
                      rolePalettes={paletteIds}
                      onRolePaletteChange={async (targetRoleKey, nextPalette) => {
                        await savePaletteForRole(
                          targetRoleKey as InicioRoleKey,
                          nextPalette
                        );
                      }}
                      enableCustomColor={true}
                      customColor={effectiveCustomColor}
                      roleCustomColors={customColors}
                      onRoleCustomColorChange={async (targetRoleKey, hexColor) => {
                        await saveCustomColorForRole(
                          targetRoleKey as InicioRoleKey,
                          hexColor
                        );
                      }}
                      onLivePreviewColorChange={setLivePreviewColor}
                      isSavingPalette={isSaving}
                    />
                  </div>
                )}

                {isDrep && (
                  <button
                    type="button"
                    data-testid="inicio-edit-welcome-btn"
                    disabled={isSaving}
                    onClick={() => {
                      setLivePreviewColor(null);
                      setWelcomeEditorOpen(true);
                    }}
                    className={`min-h-[34px] px-3.5 py-1.5 rounded-xl border font-semibold text-xs transition-all inline-flex items-center gap-1.5 backdrop-blur-md cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-60 ${animStyles.fadeDown} ${activePalette.paletteBtnClass}`}
                    style={
                      activePalette.isCustom
                        ? { borderColor: activePalette.accentBorderHex }
                        : undefined
                    }
                    title="Editar textos de bienvenida por rol"
                  >
                    <MdEdit
                      className={`text-sm shrink-0 ${activePalette.accentText}`}
                      style={activePalette.isCustom ? { color: activePalette.accentHex } : undefined}
                    />
                    <span>Editar texto</span>
                  </button>
                )}
              </div>

              {/* Firma territorial UGEL estilo Futura/geométrico: línea 1 sólida + línea 2 translúcida tipo glass blur */}
              <div
                data-testid="inicio-ugel-badge"
                aria-label={ugelDisplayLabel}
                className="flex flex-col items-start md:items-end select-none max-w-full md:shrink-0"
                style={{ fontFamily: "'Futura', 'Poppins', 'Montserrat', sans-serif" }}
              >
                <span
                  className={`${
                    isLongTerritorialSignature
                      ? 'text-[1.05rem] xsm:text-xl sm:text-2xl lg:text-[2.1rem] leading-[1.05]'
                      : 'text-3xl xsm:text-4xl sm:text-5xl lg:text-[3.75rem] leading-[0.88]'
                  } font-black italic uppercase tracking-tight max-w-full break-words ${animStyles.ugelLine}`}
                  style={{ color: activePalette.ugelStrokeHex }}
                >
                  {ugelTopLine}
                </span>
                <span
                  className={`${
                    isLongTerritorialSignature
                      ? 'text-[1.05rem] xsm:text-xl sm:text-2xl lg:text-[2.1rem] leading-[1.1]'
                      : 'text-3xl xsm:text-4xl sm:text-5xl lg:text-[3.75rem] leading-[0.98]'
                  } font-black italic uppercase tracking-tight max-w-full break-words ${animStyles.ugelLine} ${animStyles.delay140}`}
                  style={{
                    color: 'rgba(255, 255, 255, 0.22)',
                    WebkitTextStroke: `${isLongTerritorialSignature ? '1.5px' : '2px'} ${activePalette.ugelStrokeHex}`,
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

            {/* Hero Editorial con Texto Grande */}
            <section aria-label="Bienvenida institucional" className="relative z-10 space-y-6 pt-1 sm:pt-2">
              <div className="max-w-4xl space-y-2.5">
                <p
                  className={`text-xs sm:text-sm font-bold uppercase tracking-[0.18em] text-slate-600 ${animStyles.fadeUp} ${animStyles.delay80}`}
                >
                  {formattedDate ? `BIENVENIDO · ${formattedDate}` : 'BIENVENIDO AL ECOSISTEMA'}
                </p>

                <h1
                  data-testid="inicio-hero-title"
                  className={`text-3xl sm:text-5xl lg:text-[3.2rem] font-black tracking-tight uppercase leading-[1.06] transition-colors duration-300 ${animStyles.fadeUp} ${animStyles.delay160}`}
                  style={{ color: activePalette.cardSurfaceHex }}
                >
                  {fullName ? `Hola, ${fullName}` : 'Líder de transformación territorial'}
                </h1>
              </div>

              {/* Mensaje de Bienvenida independiente por rol */}
              <p
                data-testid="inicio-welcome-message"
                className={`max-w-4xl text-xl sm:text-2xl lg:text-[1.65rem] leading-[1.45] font-medium text-slate-800 whitespace-pre-line ${animStyles.fadeUp} ${animStyles.delay240}`}
              >
                {renderFormattedWelcomeMessage(
                  welcomeMessageText,
                  activePalette.accentText,
                  activePalette.isCustom ? activePalette.accentHex : undefined
                )}
              </p>

              <div className={`flex flex-wrap items-center gap-3 ${animStyles.fadeUp} ${animStyles.delay320}`}>
                <Link
                  href="/mi-cuenta"
                  className={`min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl font-semibold text-sm shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${activePalette.primaryBtn}`}
                  style={
                    activePalette.isCustom
                      ? {
                          backgroundColor: activePalette.btnBgHex,
                          color: activePalette.btnTextHex,
                        }
                      : undefined
                  }
                >
                  <RiUserSettingsLine className="w-4 h-4 shrink-0" />
                  <span>Ir a Mis datos</span>
                  <RiArrowRightLine className="w-4 h-4 shrink-0" />
                </Link>
              </div>
            </section>

            {/* Fila única de máximo 3 cards Bento */}
            <section
              aria-label="Accesos según tu perfil"
              className="relative z-10 grid grid-cols-1 md:grid-cols-3 gap-5 pt-2"
            >
              {visibleMenuCards.map((card, idx) => renderMenuCard(card, idx))}
            </section>

          </div>
        </div>
      </div>

      {isDrep && (
        <WelcomeMessagesEditorModal
          isOpen={welcomeEditorOpen}
          initialRoleKey={roleKey}
          savedMessages={welcomeMessages}
          palette={activePalette}
          isSaving={isSaving}
          onClose={() => setWelcomeEditorOpen(false)}
          onSave={saveWelcomeMessages}
        />
      )}
    </>
  );
};
