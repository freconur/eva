import { useEffect, useState } from 'react';

const resolvedSrcCache = new Map<string, string>();
const inFlightCache = new Map<string, Promise<string>>();

export const getCachedUserPhotoSrc = (rawUrl?: string | null): string | undefined => {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }
  return resolvedSrcCache.get(trimmed) || trimmed;
};

export const preloadAndCacheUserPhoto = async (rawUrl?: string | null): Promise<string | undefined> => {
  if (!rawUrl || typeof rawUrl !== 'string') return undefined;
  const trimmed = rawUrl.trim();
  if (!trimmed) return undefined;
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }

  const cached = resolvedSrcCache.get(trimmed);
  if (cached) return cached;

  const existingPromise = inFlightCache.get(trimmed);
  if (existingPromise) return existingPromise;

  const task = (async (): Promise<string> => {
    try {
      if (typeof window === 'undefined' || typeof fetch !== 'function') {
        return trimmed;
      }

      // Convierte la URL remota en ObjectURL en memoria para evitar revalidaciones HTTP
      // (ej. Firebase Storage con max-age=0) al abrir dropdowns o cambiar de ruta.
      const response = await fetch(trimmed, { mode: 'cors', cache: 'force-cache' });
      if (response.ok) {
        const blob = await response.blob();
        if (typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
          const objectUrl = URL.createObjectURL(blob);
          resolvedSrcCache.set(trimmed, objectUrl);

          if (typeof Image !== 'undefined') {
            const img = new Image();
            img.src = objectUrl;
            if (typeof img.decode === 'function') {
              await img.decode().catch(() => {});
            }
          }
          return objectUrl;
        }
      }
    } catch {
      // Fallback: si CORS impide fetch, pre-calentar vía Image() estándar del navegador
      try {
        if (typeof Image !== 'undefined') {
          const img = new Image();
          img.src = trimmed;
          if (typeof img.decode === 'function') {
            await img.decode().catch(() => {});
          }
        }
      } catch {
        // Ignorar en entornos sin soporte de decodificación
      }
    } finally {
      inFlightCache.delete(trimmed);
    }

    return trimmed;
  })();

  inFlightCache.set(trimmed, task);
  return task;
};

export const evictCachedUserPhoto = (rawUrl?: string | null): void => {
  if (!rawUrl || typeof rawUrl !== 'string') return;
  const trimmed = rawUrl.trim();
  const cached = resolvedSrcCache.get(trimmed);
  if (cached && cached.startsWith('blob:') && typeof URL !== 'undefined' && typeof URL.revokeObjectURL === 'function') {
    URL.revokeObjectURL(cached);
  }
  resolvedSrcCache.delete(trimmed);
  inFlightCache.delete(trimmed);
};

export const useCachedUserPhoto = (rawUrl?: string | null): string | undefined => {
  const [src, setSrc] = useState<string | undefined>(() => getCachedUserPhotoSrc(rawUrl));

  useEffect(() => {
    let active = true;
    const immediate = getCachedUserPhotoSrc(rawUrl);
    setSrc((prev) => (prev === immediate ? prev : immediate));

    const trimmed = rawUrl?.trim();
    if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
      return;
    }

    preloadAndCacheUserPhoto(trimmed).then((resolved) => {
      if (active && resolved) {
        setSrc((prev) => (prev === resolved ? prev : resolved));
      }
    });

    return () => {
      active = false;
    };
  }, [rawUrl]);

  return src;
};
