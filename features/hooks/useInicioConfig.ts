import { useCallback, useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { toast } from 'react-toastify';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import {
  CUSTOM_INICIO_PALETTE_ID,
  DEFAULT_CUSTOM_INICIO_COLOR,
  DEFAULT_INICIO_PALETTE_ID,
  getInicioPalette,
  isValidInicioHexColor,
  normalizeInicioHexColor,
  normalizeInicioPaletteSelection,
} from '@/components/inicio/inicioPalettes';
import {
  INICIO_WELCOME_ROLES,
  InicioRoleKey,
  normalizeWelcomeMessages,
  resolveInicioRoleKey,
  WelcomeMessagesByRole,
} from '@/components/inicio/inicioWelcomeMessages';

const INICIO_CONFIG_COLLECTION = 'configuraciones';
const INICIO_CONFIG_DOC_ID = 'inicio_bienvenida';
const INICIO_PALETTES_BY_ROLE_STORAGE_KEY = 'eva_inicio_palette_ids_by_role';
const INICIO_CUSTOM_COLORS_BY_ROLE_STORAGE_KEY = 'eva_inicio_custom_colors_by_role';
const INICIO_WELCOME_STORAGE_KEY = 'eva_inicio_welcome_messages';

const INICIO_ROLE_KEYS: InicioRoleKey[] = INICIO_WELCOME_ROLES.map((r) => r.key);

const buildDefaultRoleMap = (fallback: string): Record<InicioRoleKey, string> => ({
  admin: fallback,
  especialista: fallback,
  director: fallback,
  docente: fallback,
  regional: fallback,
});

const readCachedRoleMap = (
  storageKey: string,
  fallback: string,
  validator?: (v: string) => boolean
): Record<InicioRoleKey, string> => {
  const defaults = buildDefaultRoleMap(fallback);
  if (typeof window === 'undefined') return defaults;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return defaults;
    const result = { ...defaults };
    INICIO_ROLE_KEYS.forEach((role) => {
      const val = parsed[role];
      if (typeof val === 'string' && val.trim() && (!validator || validator(val))) {
        result[role] = val.trim();
      }
    });
    return result;
  } catch {
    return defaults;
  }
};

const serializeWelcomeMessages = (
  messages: WelcomeMessagesByRole
): Record<InicioRoleKey, string> => ({
  admin: messages.admin ?? '',
  especialista: messages.especialista ?? '',
  director: messages.director ?? '',
  docente: messages.docente ?? '',
  regional: messages.regional ?? '',
});

export const useInicioConfig = () => {
  const { currentUserData } = useGlobalContext();

  const rolRaw =
    currentUserData?.perfil?.rol !== undefined
      ? currentUserData.perfil.rol
      : currentUserData?.rol;
  const rolNum =
    rolRaw !== undefined && rolRaw !== null && !Number.isNaN(Number(rolRaw))
      ? Number(rolRaw)
      : undefined;
  const roleKey = resolveInicioRoleKey(rolNum);

  // Inicializar con valores deterministas iguales en SSR y cliente para evitar Hydration Mismatch
  const [paletteIds, setPaletteIds] = useState<Record<InicioRoleKey, string>>(() =>
    buildDefaultRoleMap(DEFAULT_INICIO_PALETTE_ID)
  );
  const [customColors, setCustomColors] = useState<Record<InicioRoleKey, string>>(() =>
    buildDefaultRoleMap(DEFAULT_CUSTOM_INICIO_COLOR)
  );
  const [welcomeMessages, setWelcomeMessages] = useState<WelcomeMessagesByRole>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Hidratar caché local solo en el cliente tras el primer render (post-hidratación)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    setPaletteIds(
      readCachedRoleMap(INICIO_PALETTES_BY_ROLE_STORAGE_KEY, DEFAULT_INICIO_PALETTE_ID)
    );
    setCustomColors(
      readCachedRoleMap(
        INICIO_CUSTOM_COLORS_BY_ROLE_STORAGE_KEY,
        DEFAULT_CUSTOM_INICIO_COLOR,
        isValidInicioHexColor
      )
    );
    try {
      const cached = window.localStorage.getItem(INICIO_WELCOME_STORAGE_KEY);
      if (cached) {
        setWelcomeMessages(normalizeWelcomeMessages(JSON.parse(cached)));
      }
    } catch {
      // Ignorar error de caché local
    }
  }, []);

  useEffect(() => {
    if (typeof onSnapshot !== 'function') {
      setLoading(false);
      return;
    }
    const configRef = doc(db, INICIO_CONFIG_COLLECTION, INICIO_CONFIG_DOC_ID);
    const unsub = onSnapshot(
      configRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const legacyPaletteRaw =
            typeof data?.paletteId === 'string' && data.paletteId.trim()
              ? data.paletteId.trim()
              : DEFAULT_INICIO_PALETTE_ID;
          const legacyCustomColor = isValidInicioHexColor(data?.customColor)
            ? normalizeInicioHexColor(data.customColor)
            : DEFAULT_CUSTOM_INICIO_COLOR;

          const remotePaletteIds =
            data?.paletteIds && typeof data.paletteIds === 'object'
              ? (data.paletteIds as Record<string, unknown>)
              : null;
          const remoteCustomColors =
            data?.customColors && typeof data.customColors === 'object'
              ? (data.customColors as Record<string, unknown>)
              : null;

          const nextPaletteIds = {} as Record<InicioRoleKey, string>;
          const nextCustomColors = {} as Record<InicioRoleKey, string>;

          INICIO_ROLE_KEYS.forEach((targetRole) => {
            const rawRolePalette = remotePaletteIds?.[targetRole];
            const rawPalette =
              typeof rawRolePalette === 'string' && rawRolePalette.trim()
                ? rawRolePalette.trim()
                : legacyPaletteRaw;
            const rawRoleColor = remoteCustomColors?.[targetRole];
            const normalized = normalizeInicioPaletteSelection(
              rawPalette,
              typeof rawRoleColor === 'string' ? rawRoleColor : legacyCustomColor
            );
            nextPaletteIds[targetRole] = normalized.paletteId;
            nextCustomColors[targetRole] =
              typeof rawRoleColor === 'string' && isValidInicioHexColor(rawRoleColor)
                ? normalizeInicioHexColor(rawRoleColor)
                : normalized.customColor || legacyCustomColor;
          });

          setPaletteIds(nextPaletteIds);
          setCustomColors(nextCustomColors);

          const normalizedWelcome = normalizeWelcomeMessages(data?.welcomeMessages);
          setWelcomeMessages(normalizedWelcome);

          try {
            window.localStorage.setItem(
              INICIO_PALETTES_BY_ROLE_STORAGE_KEY,
              JSON.stringify(nextPaletteIds)
            );
            window.localStorage.setItem(
              INICIO_CUSTOM_COLORS_BY_ROLE_STORAGE_KEY,
              JSON.stringify(nextCustomColors)
            );
            window.localStorage.setItem(
              INICIO_WELCOME_STORAGE_KEY,
              JSON.stringify(normalizedWelcome)
            );
          } catch {
            // Ignorar si localStorage no está disponible
          }
        }
        setLoading(false);
      },
      (error) => {
        console.error('Error al escuchar configuración de inicio:', error);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const paletteId = paletteIds[roleKey] || DEFAULT_INICIO_PALETTE_ID;
  const customColor = customColors[roleKey] || DEFAULT_CUSTOM_INICIO_COLOR;

  const savePaletteForRole = useCallback(
    async (targetRole: InicioRoleKey, nextPaletteId: string): Promise<boolean> => {
      const trimmed = nextPaletteId.trim();
      if (!trimmed) return false;
      const normalized = normalizeInicioPaletteSelection(trimmed);

      const prevPalettes = paletteIds;
      const nextPalettes = {
        ...paletteIds,
        [targetRole]: normalized.paletteId,
      };
      setPaletteIds(nextPalettes);
      try {
        window.localStorage.setItem(
          INICIO_PALETTES_BY_ROLE_STORAGE_KEY,
          JSON.stringify(nextPalettes)
        );
      } catch {
        // Ignorar error de almacenamiento
      }
      setIsSaving(true);

      try {
        await setDoc(
          doc(db, INICIO_CONFIG_COLLECTION, INICIO_CONFIG_DOC_ID),
          {
            paletteIds: {
              [targetRole]: normalized.paletteId,
            },
            updatedAt: new Date().toISOString(),
            updatedBy: String(currentUserData?.dni || 'usuario'),
          },
          { merge: true }
        );
        toast.success('Paleta de colores de inicio actualizada.');
        return true;
      } catch (error) {
        console.error('Error al guardar paleta de colores de inicio:', error);
        setPaletteIds(prevPalettes);
        toast.error('No se pudo guardar la paleta de colores.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData?.dni, paletteIds]
  );

  const saveCustomColorForRole = useCallback(
    async (targetRole: InicioRoleKey, nextColor: string): Promise<boolean> => {
      if (!isValidInicioHexColor(nextColor)) return false;
      const normalized = normalizeInicioHexColor(nextColor);
      const prevPalettes = paletteIds;
      const prevCustomColors = customColors;

      const nextPalettes = {
        ...paletteIds,
        [targetRole]: CUSTOM_INICIO_PALETTE_ID,
      };
      const nextColors = {
        ...customColors,
        [targetRole]: normalized,
      };

      setPaletteIds(nextPalettes);
      setCustomColors(nextColors);
      try {
        window.localStorage.setItem(
          INICIO_PALETTES_BY_ROLE_STORAGE_KEY,
          JSON.stringify(nextPalettes)
        );
        window.localStorage.setItem(
          INICIO_CUSTOM_COLORS_BY_ROLE_STORAGE_KEY,
          JSON.stringify(nextColors)
        );
      } catch {
        // Ignorar error de almacenamiento
      }
      setIsSaving(true);

      try {
        await setDoc(
          doc(db, INICIO_CONFIG_COLLECTION, INICIO_CONFIG_DOC_ID),
          {
            paletteIds: {
              [targetRole]: CUSTOM_INICIO_PALETTE_ID,
            },
            customColors: {
              [targetRole]: normalized,
            },
            updatedAt: new Date().toISOString(),
            updatedBy: String(currentUserData?.dni || 'usuario'),
          },
          { merge: true }
        );
        toast.success('Color personalizado de inicio actualizado.');
        return true;
      } catch (error) {
        console.error('Error al guardar color personalizado de inicio:', error);
        setPaletteIds(prevPalettes);
        setCustomColors(prevCustomColors);
        toast.error('No se pudo guardar el color personalizado.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData?.dni, customColors, paletteIds]
  );

  const savePaletteId = useCallback(
    async (nextPaletteId: string): Promise<boolean> =>
      savePaletteForRole(roleKey, nextPaletteId),
    [roleKey, savePaletteForRole]
  );

  const saveCustomColor = useCallback(
    async (nextColor: string): Promise<boolean> =>
      saveCustomColorForRole(roleKey, nextColor),
    [roleKey, saveCustomColorForRole]
  );

  const saveWelcomeMessages = useCallback(
    async (nextMessages: WelcomeMessagesByRole): Promise<boolean> => {
      const normalized = normalizeWelcomeMessages(nextMessages);
      const serialized = serializeWelcomeMessages(normalized);
      const prevMessages = welcomeMessages;

      setWelcomeMessages(normalized);
      try {
        window.localStorage.setItem(INICIO_WELCOME_STORAGE_KEY, JSON.stringify(normalized));
      } catch {
        // Ignorar error de almacenamiento
      }
      setIsSaving(true);

      try {
        await setDoc(
          doc(db, INICIO_CONFIG_COLLECTION, INICIO_CONFIG_DOC_ID),
          {
            welcomeMessages: serialized,
            updatedAt: new Date().toISOString(),
            updatedBy: String(currentUserData?.dni || 'usuario'),
          },
          { merge: true }
        );
        toast.success('Textos de bienvenida actualizados.');
        return true;
      } catch (error) {
        console.error('Error al guardar textos de bienvenida:', error);
        setWelcomeMessages(prevMessages);
        try {
          window.localStorage.setItem(INICIO_WELCOME_STORAGE_KEY, JSON.stringify(prevMessages));
        } catch {
          // Ignorar error de almacenamiento
        }
        toast.error('No se pudo guardar el texto de bienvenida.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData?.dni, welcomeMessages]
  );

  const palette = useMemo(
    () => getInicioPalette(paletteId, customColor),
    [paletteId, customColor]
  );

  return {
    roleKey,
    paletteId,
    paletteIds,
    customColor,
    customColors,
    palette,
    welcomeMessages,
    loading,
    isSaving,
    savePaletteId,
    saveCustomColor,
    savePaletteForRole,
    saveCustomColorForRole,
    saveWelcomeMessages,
  };
};
