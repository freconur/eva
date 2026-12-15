import { useCallback, useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { toast } from 'react-toastify';
import { db } from '@/firebase/firebase.config';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import {
  normalizeProfileSubtitles,
  ProfileSubtitlesByRole,
  serializeProfileSubtitles,
} from '@/components/mi-cuenta/miCuentaProfileSubtitles';

export const MI_CUENTA_CONFIG_COLLECTION = 'configuraciones';
export const MI_CUENTA_CONFIG_DOC_ID = 'mi_cuenta';
export const MI_CUENTA_SUBTITLES_STORAGE_KEY = 'eva_mi_cuenta_profile_subtitles';

export const useMiCuentaConfig = () => {
  const { currentUserData } = useGlobalContext();
  const [profileSubtitles, setProfileSubtitles] = useState<ProfileSubtitlesByRole>(() => {
    if (typeof window === 'undefined') return {};
    try {
      const cached = window.localStorage.getItem(MI_CUENTA_SUBTITLES_STORAGE_KEY);
      return cached ? normalizeProfileSubtitles(JSON.parse(cached)) : {};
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

    const configRef = doc(db, MI_CUENTA_CONFIG_COLLECTION, MI_CUENTA_CONFIG_DOC_ID);
    const unsub = onSnapshot(
      configRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const normalized = normalizeProfileSubtitles(data?.profileSubtitles);
          setProfileSubtitles(normalized);
          try {
            window.localStorage.setItem(
              MI_CUENTA_SUBTITLES_STORAGE_KEY,
              JSON.stringify(normalized)
            );
          } catch {
            // Ignorar si localStorage no está disponible
          }
        }
        setLoading(false);
      },
      (error) => {
        console.error('Error al escuchar configuración de mi cuenta:', error);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const saveProfileSubtitles = useCallback(
    async (nextSubtitles: ProfileSubtitlesByRole): Promise<boolean> => {
      const normalized = normalizeProfileSubtitles(nextSubtitles);
      const serialized = serializeProfileSubtitles(normalized);
      const prevSubtitles = profileSubtitles;

      setProfileSubtitles(normalized);
      try {
        window.localStorage.setItem(
          MI_CUENTA_SUBTITLES_STORAGE_KEY,
          JSON.stringify(normalized)
        );
      } catch {
        // Ignorar error de almacenamiento
      }
      setIsSaving(true);

      try {
        await setDoc(
          doc(db, MI_CUENTA_CONFIG_COLLECTION, MI_CUENTA_CONFIG_DOC_ID),
          {
            profileSubtitles: serialized,
            updatedAt: new Date().toISOString(),
            updatedBy: String(currentUserData?.dni || 'usuario'),
          },
          { merge: true }
        );
        toast.success('Texto de perfil institucional actualizado.');
        return true;
      } catch (error) {
        console.error('Error al guardar textos de perfil institucional:', error);
        setProfileSubtitles(prevSubtitles);
        try {
          window.localStorage.setItem(
            MI_CUENTA_SUBTITLES_STORAGE_KEY,
            JSON.stringify(prevSubtitles)
          );
        } catch {
          // Ignorar error de almacenamiento
        }
        toast.error('No se pudo guardar el texto de perfil institucional.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData?.dni, profileSubtitles]
  );

  return {
    profileSubtitles,
    loading,
    isSaving,
    saveProfileSubtitles,
  };
};
