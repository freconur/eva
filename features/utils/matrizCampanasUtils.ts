export const DEFAULT_CAMPANA_ID = 'default';
export const DEFAULT_CAMPANA_NAME = 'Campaña Principal';

export interface ResolvedMatrizCampana {
  grados: Record<string, any>;
  campanaId: string;
  campanaNombre: string;
  isDefaultCampana: boolean;
}

/**
 * Verifica si un `evaluacionId` está asignado dentro de un mapa `grados` de matriz.
 * Soporta tanto los campos retrocompatibles (`ediId`, `ep1Id`, `ep2Id`, `ep3Id`...)
 * como el arreglo dinámico `etapas`.
 */
export const isEvaluacionInGradosMap = (
  evaluacionId?: string,
  gradosMap?: Record<string, any> | null
): boolean => {
  const targetId = (evaluacionId || '').trim();
  if (!targetId || !gradosMap || typeof gradosMap !== 'object') return false;

  return Object.values(gradosMap).some((asgn: any) => {
    if (!asgn || typeof asgn !== 'object') return false;

    if (
      (asgn.ediId || '').trim() === targetId ||
      (asgn.ep1Id || '').trim() === targetId ||
      (asgn.ep2Id || '').trim() === targetId
    ) {
      return true;
    }

    const hasDynamicKeyMatch = Object.keys(asgn).some(
      (key) => /^ep\d+Id$/i.test(key) && String(asgn[key] || '').trim() === targetId
    );
    if (hasDynamicKeyMatch) return true;

    if (Array.isArray(asgn.etapas)) {
      return asgn.etapas.some(
        (et: any) => et && String(et.evaluacionId || '').trim() === targetId
      );
    }

    return false;
  });
};

/**
 * Dado el documento completo `configuraciones/matriz_resultados` y un `evaluacionId`,
 * detecta en qué campaña (principal `data.grados` o personalizada `data.campanas`) está
 * configurada dicha evaluación y retorna exclusivamente el mapa `grados` de esa campaña.
 */
export const resolveMatrizGradosForEvaluacion = (
  matrizDocData?: Record<string, any> | null,
  evaluacionId?: string
): ResolvedMatrizCampana => {
  const defaultGrados: Record<string, any> =
    matrizDocData?.grados && typeof matrizDocData.grados === 'object'
      ? matrizDocData.grados
      : {};
  const defaultNombre =
    typeof matrizDocData?.defaultCampanaNombre === 'string' &&
    matrizDocData.defaultCampanaNombre.trim()
      ? matrizDocData.defaultCampanaNombre.trim()
      : DEFAULT_CAMPANA_NAME;

  const targetId = (evaluacionId || '').trim();
  if (!targetId || isEvaluacionInGradosMap(targetId, defaultGrados)) {
    return {
      grados: defaultGrados,
      campanaId: DEFAULT_CAMPANA_ID,
      campanaNombre: defaultNombre,
      isDefaultCampana: true,
    };
  }

  if (matrizDocData?.campanas && typeof matrizDocData.campanas === 'object') {
    const campanasOrdenadas = Object.entries(matrizDocData.campanas)
      .filter(([id, val]) => id && id !== DEFAULT_CAMPANA_ID && val && typeof val === 'object')
      .sort(([, a]: [string, any], [, b]: [string, any]) => {
        if (a?.createdAt && b?.createdAt) {
          return String(a.createdAt).localeCompare(String(b.createdAt));
        }
        return String(a?.nombre || '').localeCompare(String(b?.nombre || ''), 'es');
      });

    for (const [campId, rawCamp] of campanasOrdenadas) {
      const campData = rawCamp as Record<string, any>;
      const campGrados =
        campData.grados && typeof campData.grados === 'object' ? campData.grados : {};

      if (isEvaluacionInGradosMap(targetId, campGrados)) {
        const campNombre =
          typeof campData.nombre === 'string' && campData.nombre.trim()
            ? campData.nombre.trim()
            : campId;
        return {
          grados: campGrados,
          campanaId: campId,
          campanaNombre: campNombre,
          isDefaultCampana: false,
        };
      }
    }
  }

  return {
    grados: defaultGrados,
    campanaId: DEFAULT_CAMPANA_ID,
    campanaNombre: defaultNombre,
    isDefaultCampana: true,
  };
};

/**
 * Combina las asignaciones de la campaña principal y de todas las campañas personalizadas
 * bajo llaves únicas únicamente para detectar presencia global (ej. badges en listados).
 */
export const mergeAllCampanasGradosForPresence = (
  matrizDocData?: Record<string, any> | null
): Record<string, any> => {
  const combined: Record<string, any> = {};

  if (matrizDocData?.grados && typeof matrizDocData.grados === 'object') {
    Object.entries(matrizDocData.grados).forEach(([key, val]) => {
      combined[key] = val;
    });
  }

  if (matrizDocData?.campanas && typeof matrizDocData.campanas === 'object') {
    Object.entries(matrizDocData.campanas).forEach(([campId, rawCamp]: [string, any]) => {
      if (!campId || campId === DEFAULT_CAMPANA_ID || !rawCamp?.grados) return;
      if (typeof rawCamp.grados === 'object') {
        Object.entries(rawCamp.grados).forEach(([key, val]) => {
          combined[`__camp_${campId}_${key}`] = val;
        });
      }
    });
  }

  return combined;
};
