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
  INICIO_PALETTES,
  isValidInicioHexColor,
  normalizeInicioHexColor,
} from '@/components/inicio/inicioPalettes';
import {
  InicioRoleKey,
  normalizeWelcomeMessages,
  WelcomeMessagesByRole,
} from '@/components/inicio/inicioWelcomeMessages';

const INICIO_CONFIG_COLLECTION = 'configuraciones';
const INICIO_CONFIG_DOC_ID = 'inicio_bienvenida';
const INICIO_PALETTE_STORAGE_KEY = 'eva_inicio_palette_id';
const INICIO_CUSTOM_COLOR_STORAGE_KEY = 'eva_inicio_custom_color';
const INICIO_WELCOME_STORAGE_KEY = 'eva_inicio_welcome_messages';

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
  const [paletteId, setPaletteId] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_INICIO_PALETTE_ID;
    try {
      return window.localStorage.getItem(INICIO_PALETTE_STORAGE_KEY) || DEFAULT_INICIO_PALETTE_ID;
    } catch {
      return DEFAULT_INICIO_PALETTE_ID;
    }
  });
  const [customColor, setCustomColor] = useState<string>(() => {
    if (typeof window === 'undefined') return DEFAULT_CUSTOM_INICIO_COLOR;
    try {
      const cached = window.localStorage.getItem(INICIO_CUSTOM_COLOR_STORAGE_KEY);
      return isValidInicioHexColor(cached || undefined)
        ? normalizeInicioHexColor(cached || undefined)
        : DEFAULT_CUSTOM_INICIO_COLOR;
    } catch {
      return DEFAULT_CUSTOM_INICIO_COLOR;
    }
  });
  const [welcomeMessages, setWelcomeMessages] = useState<WelcomeMessagesByRole>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const cached = window.localStorage.getItem(INICIO_WELCOME_STORAGE_KEY);
      return cached ? normalizeWelcomeMessages(JSON.parse(cached)) : {};
    } catch {
      return {};
    }
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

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
          const remotePaletteId =
            typeof data?.paletteId === 'string' && data.paletteId.trim()
              ? data.paletteId.trim()
              : DEFAULT_INICIO_PALETTE_ID;
          const isValid =
            remotePaletteId === CUSTOM_INICIO_PALETTE_ID ||
            INICIO_PALETTES.some((p) => p.id === remotePaletteId);
          const resolvedId = isValid ? remotePaletteId : DEFAULT_INICIO_PALETTE_ID;
          setPaletteId(resolvedId);

          if (isValidInicioHexColor(data?.customColor)) {
            const resolvedCustom = normalizeInicioHexColor(data.customColor);
            setCustomColor(resolvedCustom);
            try {
              window.localStorage.setItem(INICIO_CUSTOM_COLOR_STORAGE_KEY, resolvedCustom);
            } catch {
              // Ignorar si localStorage no está disponible
            }
          }

          const normalizedWelcome = normalizeWelcomeMessages(data?.welcomeMessages);
          setWelcomeMessages(normalizedWelcome);

          try {
            window.localStorage.setItem(INICIO_PALETTE_STORAGE_KEY, resolvedId);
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

  const savePaletteId = useCallback(
    async (nextPaletteId: string): Promise<boolean> => {
      const trimmed = nextPaletteId.trim();
      const isValid =
        trimmed === CUSTOM_INICIO_PALETTE_ID ||
        INICIO_PALETTES.some((p) => p.id === trimmed);
      if (!trimmed || !isValid) return false;

      const prevPalette = paletteId;
      setPaletteId(trimmed);
      try {
        window.localStorage.setItem(INICIO_PALETTE_STORAGE_KEY, trimmed);
      } catch {
        // Ignorar error de almacenamiento
      }
      setIsSaving(true);

      try {
        await setDoc(
          doc(db, INICIO_CONFIG_COLLECTION, INICIO_CONFIG_DOC_ID),
          {
            paletteId: trimmed,
            updatedAt: new Date().toISOString(),
            updatedBy: String(currentUserData?.dni || 'usuario'),
          },
          { merge: true }
        );
        toast.success('Paleta de colores de inicio actualizada.');
        return true;
      } catch (error) {
        console.error('Error al guardar paleta de colores de inicio:', error);
        setPaletteId(prevPalette);
        toast.error('No se pudo guardar la paleta de colores.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData?.dni, paletteId]
  );

  const saveCustomColor = useCallback(
    async (nextColor: string): Promise<boolean> => {
      if (!isValidInicioHexColor(nextColor)) return false;
      const normalized = normalizeInicioHexColor(nextColor);
      const prevPalette = paletteId;
      const prevCustom = customColor;

      setPaletteId(CUSTOM_INICIO_PALETTE_ID);
      setCustomColor(normalized);
      try {
        window.localStorage.setItem(INICIO_PALETTE_STORAGE_KEY, CUSTOM_INICIO_PALETTE_ID);
        window.localStorage.setItem(INICIO_CUSTOM_COLOR_STORAGE_KEY, normalized);
      } catch {
        // Ignorar error de almacenamiento
      }
      setIsSaving(true);

      try {
        await setDoc(
          doc(db, INICIO_CONFIG_COLLECTION, INICIO_CONFIG_DOC_ID),
          {
            paletteId: CUSTOM_INICIO_PALETTE_ID,
            customColor: normalized,
            updatedAt: new Date().toISOString(),
            updatedBy: String(currentUserData?.dni || 'usuario'),
          },
          { merge: true }
        );
        toast.success('Color personalizado de inicio actualizado.');
        return true;
      } catch (error) {
        console.error('Error al guardar color personalizado de inicio:', error);
        setPaletteId(prevPalette);
        setCustomColor(prevCustom);
        toast.error('No se pudo guardar el color personalizado.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData?.dni, customColor, paletteId]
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
    paletteId,
    customColor,
    palette,
    welcomeMessages,
    loading,
    isSaving,
    savePaletteId,
    saveCustomColor,
    saveWelcomeMessages,
  };
};
