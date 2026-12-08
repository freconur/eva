import { useState, useEffect, useCallback } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { toast } from 'react-toastify';

import {
  DEFAULT_NIVELES_ACTUACIONES,
  validarNivelesActuacion,
  type NivelActuacionItem,
  type NivelesActuacionesConfigDoc,
} from '@/features/utils/nivelesActuacion';

export {
  DEFAULT_NIVELES_ACTUACIONES,
  validarNivelesActuacion,
  determinarNivelActuacion,
} from '@/features/utils/nivelesActuacion';
export type {
  NivelActuacionItem,
  NivelesActuacionesConfigDoc,
} from '@/features/utils/nivelesActuacion';

/**
 * Hook para gestionar la configuración global de niveles de actuación en Firestore.
 * Documento: `configuraciones/niveles_actuaciones`
 */
export const useNivelesActuacionesConfig = () => {
  const [niveles, setNiveles] = useState<NivelActuacionItem[]>(DEFAULT_NIVELES_ACTUACIONES);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Escuchar en tiempo real Firestore
  useEffect(() => {
    let unsubscribe = () => {};
    try {
      if (!db || (Object.keys(db).length === 0 && !(db as any).app)) {
        setLoading(false);
        return;
      }
      const configDocRef = doc(db, 'configuraciones', 'niveles_actuaciones');
      unsubscribe = onSnapshot(
        configDocRef,
        (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data() as NivelesActuacionesConfigDoc;
            if (data && Array.isArray(data.niveles) && data.niveles.length > 0) {
              setNiveles(data.niveles);
            } else {
              setNiveles(DEFAULT_NIVELES_ACTUACIONES);
            }
          } else {
            setNiveles(DEFAULT_NIVELES_ACTUACIONES);
          }
          setLoading(false);
        },
        (err) => {
          console.warn('No se pudo sincronizar configuraciones/niveles_actuaciones en tiempo real:', err);
          setNiveles(DEFAULT_NIVELES_ACTUACIONES);
          setLoading(false);
        }
      );
    } catch (err) {
      console.warn('Error al suscribir a configuraciones/niveles_actuaciones:', err);
      setLoading(false);
    }

    return () => {
      unsubscribe();
    };
  }, []);

  // Guardar configuración global en Firestore
  const guardarNiveles = useCallback(
    async (
      nuevosNiveles: NivelActuacionItem[],
      usuarioEmail?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const validacion = validarNivelesActuacion(nuevosNiveles);
      if (!validacion.valido) {
        toast.error(validacion.error || 'Configuración de niveles inválida');
        return { ok: false, error: validacion.error };
      }

      setIsSaving(true);
      try {
        const configDocRef = doc(db, 'configuraciones', 'niveles_actuaciones');
        const payload: NivelesActuacionesConfigDoc = {
          niveles: nuevosNiveles,
          updatedAt: new Date().toISOString(),
          updatedBy: usuarioEmail || 'admin',
          descripcion: 'Configuración global de niveles de logro por actuación para evaluaciones progresivas',
        };

        await setDoc(configDocRef, payload, { merge: true });
        setNiveles(nuevosNiveles);
        toast.success('Configuración global de niveles guardada exitosamente');
        setIsSaving(false);
        return { ok: true };
      } catch (err: any) {
        console.error('Error al guardar configuraciones/niveles_actuaciones en Firestore:', err);
        const msg = err?.message || 'Error al persistir la configuración en la base de datos';
        toast.error(msg);
        setIsSaving(false);
        return { ok: false, error: msg };
      }
    },
    []
  );

  // Restaurar valores recomendados
  const restaurarValoresSugeridos = useCallback(() => {
    return DEFAULT_NIVELES_ACTUACIONES;
  }, []);

  return {
    niveles,
    loading,
    isSaving,
    guardarNiveles,
    restaurarValoresSugeridos,
  };
};

export default useNivelesActuacionesConfig;
