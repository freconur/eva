import { useState, useEffect, useCallback } from 'react';
import { getFirestore, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { ref as storageRef, uploadBytes, getDownloadURL } from 'firebase/storage';
import { storage } from '@/firebase/firebase.config';
import { toast } from 'react-toastify';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { compressBannerImage } from '@/features/utils/compressBannerImage';
import {
  DEFAULT_EVALUACIONES_PALETTE_ID,
  EvaluacionesPaletteId,
  getEvaluacionesColorTheme,
  isValidEvaluacionesPaletteId,
} from '@/components/evaluaciones/evaluacionesColorThemes';

export type ReporteBannerVariant = 'compact' | 'expanded';

export type ReporteBannerRouteKey = 'especialistas' | 'directores' | 'docentes';

export const REPORTE_BANNER_ROUTE_KEYS: readonly ReporteBannerRouteKey[] = [
  'especialistas',
  'directores',
  'docentes',
] as const;

export const REPORTE_BANNER_ROLE_LABELS: Record<ReporteBannerRouteKey, string> = {
  especialistas: 'Especialistas',
  directores: 'Director',
  docentes: 'Docentes',
};

export type ReporteRolePalettesMap = Record<ReporteBannerRouteKey, EvaluacionesPaletteId>;

const buildDefaultReportePalettes = (): ReporteRolePalettesMap => ({
  especialistas: DEFAULT_EVALUACIONES_PALETTE_ID,
  directores: DEFAULT_EVALUACIONES_PALETTE_ID,
  docentes: DEFAULT_EVALUACIONES_PALETTE_ID,
});

export interface ReportesBannerConfigOptions {
  /** Identificador del rol o ruta ('especialistas' | 'directores' | 'docentes'). Default: 'directores' */
  routeKey?: 'especialistas' | 'directores' | 'docentes' | string;
  /** Variante por defecto si aún no existe en base de datos. Default: 'compact' */
  defaultVariant?: ReporteBannerVariant;
}

/**
 * Hook para gestionar la variante visual del banner de reportes (Compacta vs. Grande)
 * y su imagen de fondo opcional, con sincronización global en tiempo real por rol en Firestore (`configuraciones/reportes_banner`).
 */
export const useReportesBannerConfig = (options: ReportesBannerConfigOptions = {}) => {
  const { routeKey = 'directores', defaultVariant = 'compact' } = options;
  const { currentUserData } = useGlobalContext();

  const [variant, setVariant] = useState<ReporteBannerVariant>(defaultVariant);
  const [backgroundImage, setBackgroundImage] = useState<string | null>(null);
  const [backgroundImageOpacity, setBackgroundImageOpacity] = useState<number>(0.25);
  const [paletteId, setPaletteId] = useState<EvaluacionesPaletteId>(DEFAULT_EVALUACIONES_PALETTE_ID);
  const [palettesByRoute, setPalettesByRoute] = useState<ReporteRolePalettesMap>(
    buildDefaultReportePalettes
  );
  const [isAuditing, setIsAuditing] = useState<boolean>(false);
  const [isSavingVariant, setIsSavingVariant] = useState<boolean>(false);
  const [isSavingPalette, setIsSavingPalette] = useState<boolean>(false);
  const [isUploadingImage, setIsUploadingImage] = useState<boolean>(false);
  const [loadingConfig, setLoadingConfig] = useState<boolean>(true);

  // 1. Detección de permisos de edición / administración
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const audited = sessionStorage.getItem('audited_user');
      const realAdmin = sessionStorage.getItem('real_admin_user');
      const isUserAdmin =
        currentUserData?.rol === 4 || (currentUserData as any)?.perfil?.rol === 4;
      const isRoleOwner =
        (routeKey.includes('especialista') && currentUserData?.rol === 1) ||
        (routeKey.includes('director') && currentUserData?.rol === 2) ||
        (routeKey.includes('docente') && currentUserData?.rol === 3) ||
        (routeKey === 'especialistas' && currentUserData?.rol === 1) ||
        (routeKey === 'directores' && currentUserData?.rol === 2) ||
        (routeKey === 'docentes' && currentUserData?.rol === 3);

      const nextVal = Boolean(audited || realAdmin || isUserAdmin || isRoleOwner);
      setIsAuditing((prev) => (prev !== nextVal ? nextVal : prev));
    }
  }, [currentUserData?.rol, (currentUserData as any)?.perfil?.rol, routeKey]);

  // 2. Suscripción en tiempo real a la configuración global por rol en Firestore
  useEffect(() => {
    let isMounted = true;
    const db = getFirestore();
    const configDocRef = doc(db, 'configuraciones', 'reportes_banner');

    const unsubscribe = onSnapshot(
      configDocRef,
      (docSnap) => {
        if (!isMounted) return;
        if (docSnap.exists()) {
          const data = docSnap.data();
          const routeConfig = data?.[routeKey];
          const savedVariant = routeConfig?.variant;

          if (savedVariant === 'compact' || savedVariant === 'expanded') {
            setVariant(savedVariant);
          } else {
            setVariant(defaultVariant);
          }

          const savedBg = routeConfig?.backgroundImage || null;
          setBackgroundImage(savedBg);

          const savedOpacity = routeConfig?.backgroundImageOpacity ?? 0.25;
          setBackgroundImageOpacity(savedOpacity);

          const savedPalette = routeConfig?.palette ?? data?.palette;
          setPaletteId(
            isValidEvaluacionesPaletteId(savedPalette)
              ? savedPalette
              : DEFAULT_EVALUACIONES_PALETTE_ID
          );

          const nextRolePalettes = buildDefaultReportePalettes();
          REPORTE_BANNER_ROUTE_KEYS.forEach((key) => {
            const candidate = data?.[key]?.palette ?? data?.palette;
            if (isValidEvaluacionesPaletteId(candidate)) {
              nextRolePalettes[key] = candidate;
            }
          });
          setPalettesByRoute(nextRolePalettes);
        } else {
          setVariant(defaultVariant);
          setBackgroundImage(null);
          setBackgroundImageOpacity(0.25);
          setPaletteId(DEFAULT_EVALUACIONES_PALETTE_ID);
          setPalettesByRoute(buildDefaultReportePalettes());
        }
        setLoadingConfig(false);
      },
      (error) => {
        console.error('Error al escuchar configuración de reportes_banner:', error);
        if (isMounted) setLoadingConfig(false);
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, [routeKey, defaultVariant]);

  // 3. Modificación persistente de la vista oficial en Firestore
  const setBannerVariant = useCallback(
    async (nextVariant: ReporteBannerVariant) => {
      const prevVariant = variant;
      setVariant(nextVariant); // Actualización optimista inmediata en UI
      setIsSavingVariant(true);

      try {
        const db = getFirestore();
        const configDocRef = doc(db, 'configuraciones', 'reportes_banner');

        await setDoc(
          configDocRef,
          {
            [routeKey]: {
              variant: nextVariant,
              updatedAt: new Date().toISOString(),
              updatedBy: currentUserData?.dni || currentUserData?.email || 'admin',
            },
          },
          { merge: true }
        );

        toast.success(
          `Vista del banner establecida como "${
            nextVariant === 'expanded' ? 'Grande' : 'Compacta'
          }" para todos los usuarios de este rol.`
        );
      } catch (error: any) {
        console.error('Error al guardar la vista del banner en Firestore:', error);
        setVariant(prevVariant); // Revertir estado local en caso de fallo
        toast.error(
          `Error al guardar en base de datos: ${error?.message || 'Error desconocido'}`
        );
      } finally {
        setIsSavingVariant(false);
      }
    },
    [variant, routeKey, currentUserData?.dni, currentUserData?.email]
  );

  // 4. Subida y compresión estricta a <= 100 KB de imagen de fondo
  const uploadBannerImage = useCallback(
    async (file: File): Promise<string | null> => {
      setIsUploadingImage(true);
      const toastId = toast.loading('Optimizando y comprimiendo imagen a menos de 100 KB...');

      try {
        // A. Compresión con límite estricto de 100 KB
        const compressedBlob = await compressBannerImage(file, 100 * 1024);
        const sizeInKb = Math.round(compressedBlob.size / 1024);

        toast.update(toastId, {
          render: `Subiendo imagen optimizada (${sizeInKb} KB)...`,
          isLoading: true,
        });

        // B. Intentar guardar en Firebase Storage
        let finalImageUrl: string | null = null;
        try {
          const fileName = `banner_reporte_${routeKey}_${Date.now()}.jpg`;
          const sRef = storageRef(storage, `banners/${fileName}`);
          const snapshot = await uploadBytes(sRef, compressedBlob, {
            contentType: 'image/jpeg',
          });
          finalImageUrl = await getDownloadURL(snapshot.ref);
        } catch (storageError) {
          console.warn(
            'Fallo al subir a Firebase Storage, recurriendo a guardado optimizado en Firestore:',
            storageError
          );
          // Fallback seguro en base64
          finalImageUrl = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = (err) => reject(err);
            reader.readAsDataURL(compressedBlob);
          });
        }

        // C. Persistir en Firestore
        const db = getFirestore();
        const configDocRef = doc(db, 'configuraciones', 'reportes_banner');
        await setDoc(
          configDocRef,
          {
            [routeKey]: {
              backgroundImage: finalImageUrl,
              backgroundImageOpacity: 0.25,
              updatedAt: new Date().toISOString(),
              updatedBy: currentUserData?.dni || currentUserData?.email || 'admin',
            },
          },
          { merge: true }
        );

        setBackgroundImage(finalImageUrl);
        toast.update(toastId, {
          render: `Imagen de fondo optimizada (${sizeInKb} KB) y guardada exitosamente.`,
          type: 'success',
          isLoading: false,
          autoClose: 3500,
        });

        return finalImageUrl;
      } catch (error: any) {
        console.error('Error al subir imagen de fondo:', error);
        toast.update(toastId, {
          render: `Error al procesar o subir la imagen: ${error?.message || 'Error desconocido'}`,
          type: 'error',
          isLoading: false,
          autoClose: 4000,
        });
        return null;
      } finally {
        setIsUploadingImage(false);
      }
    },
    [routeKey, currentUserData?.dni, currentUserData?.email]
  );

  // 5. Eliminar imagen de fondo y restaurar fondo oficial
  const removeBannerImage = useCallback(async () => {
    setIsSavingVariant(true);
    try {
      const db = getFirestore();
      const configDocRef = doc(db, 'configuraciones', 'reportes_banner');

      await setDoc(
        configDocRef,
        {
          [routeKey]: {
            backgroundImage: null,
            updatedAt: new Date().toISOString(),
            updatedBy: currentUserData?.dni || currentUserData?.email || 'admin',
          },
        },
        { merge: true }
      );

      setBackgroundImage(null);
      toast.success('Imagen de fondo eliminada. Se restauró el diseño oficial.');
    } catch (error: any) {
      console.error('Error al remover imagen de fondo:', error);
      toast.error(`Error al eliminar imagen: ${error?.message || 'Error desconocido'}`);
    } finally {
      setIsSavingVariant(false);
    }
  }, [routeKey, currentUserData?.dni, currentUserData?.email]);

  // 6. Modificación persistente de la paleta cromática oficial en Firestore (por rol)
  const setBannerPalette = useCallback(
    async (nextPaletteId: EvaluacionesPaletteId, targetRouteKey?: string) => {
      const effectiveRouteKey = targetRouteKey || routeKey;
      const isCurrentRoute = effectiveRouteKey === routeKey;
      const prevPalette = paletteId;
      const prevRolePalette =
        effectiveRouteKey in palettesByRoute
          ? palettesByRoute[effectiveRouteKey as ReporteBannerRouteKey]
          : DEFAULT_EVALUACIONES_PALETTE_ID;

      if (isCurrentRoute) {
        setPaletteId(nextPaletteId);
      }
      if (
        effectiveRouteKey === 'especialistas' ||
        effectiveRouteKey === 'directores' ||
        effectiveRouteKey === 'docentes'
      ) {
        setPalettesByRoute((prev) => ({
          ...prev,
          [effectiveRouteKey]: nextPaletteId,
        }));
      }
      setIsSavingPalette(true);

      try {
        const db = getFirestore();
        const configDocRef = doc(db, 'configuraciones', 'reportes_banner');

        await setDoc(
          configDocRef,
          {
            [effectiveRouteKey]: {
              palette: nextPaletteId,
              updatedAt: new Date().toISOString(),
              updatedBy: currentUserData?.dni || currentUserData?.email || 'admin',
            },
          },
          { merge: true }
        );

        const theme = getEvaluacionesColorTheme(nextPaletteId);
        const roleLabel =
          effectiveRouteKey in REPORTE_BANNER_ROLE_LABELS
            ? REPORTE_BANNER_ROLE_LABELS[effectiveRouteKey as ReporteBannerRouteKey]
            : effectiveRouteKey;
        toast.success(
          isCurrentRoute
            ? `Paleta cromática "${theme.name}" aplicada para los reportes de este rol.`
            : `Paleta cromática "${theme.name}" guardada para reportes de ${roleLabel}.`
        );
      } catch (error: any) {
        console.error('Error al guardar paleta de colores en Firestore:', error);
        if (isCurrentRoute) {
          setPaletteId(prevPalette);
        }
        if (
          effectiveRouteKey === 'especialistas' ||
          effectiveRouteKey === 'directores' ||
          effectiveRouteKey === 'docentes'
        ) {
          setPalettesByRoute((prev) => ({
            ...prev,
            [effectiveRouteKey]: prevRolePalette,
          }));
        }
        toast.error(
          `Error al guardar la paleta de colores: ${error?.message || 'Error desconocido'}`
        );
      } finally {
        setIsSavingPalette(false);
      }
    },
    [
      paletteId,
      palettesByRoute,
      routeKey,
      currentUserData?.dni,
      currentUserData?.email,
    ]
  );

  return {
    variant,
    setBannerVariant,
    isSavingVariant,
    backgroundImage,
    backgroundImageOpacity,
    uploadBannerImage,
    removeBannerImage,
    isUploadingImage,
    paletteId,
    palettesByRoute,
    setBannerPalette,
    isSavingPalette,
    canEdit: isAuditing,
    loadingConfig,
  };
};

export default useReportesBannerConfig;
