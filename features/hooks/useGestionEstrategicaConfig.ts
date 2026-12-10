import { useCallback, useEffect, useMemo, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { toast } from 'react-toastify';
import { buildCampanasFromDoc, MatrizCampana } from '@/features/hooks/useMatrizResultados';
import { DEFAULT_CAMPANA_ID } from '@/features/utils/matrizCampanasUtils';
import { ROLES } from '@/features/utils/permissions';
import {
  NivelEducativoId,
  MatrizNivelesConfig,
  DEFAULT_MATRIZ_NIVELES,
} from '@/features/hooks/useMatrizAccesoConfig';

const CONFIG_COLLECTION = 'configuracion';
const CONFIG_DOC_ID = 'gestionEstrategica';

export type GestionEstrategicaRolKey = 'especialista' | 'director' | 'docente';

export interface GestionEstrategicaAccesoConfig {
  enabled: boolean;
  roles: Record<GestionEstrategicaRolKey, boolean>;
  nivelesPorRol: Record<GestionEstrategicaRolKey, MatrizNivelesConfig>;
}

export const DEFAULT_GESTION_ESTRATEGICA_ACCESO: GestionEstrategicaAccesoConfig = {
  enabled: true,
  roles: {
    especialista: true,
    director: true,
    docente: true,
  },
  nivelesPorRol: {
    especialista: { ...DEFAULT_MATRIZ_NIVELES },
    director: { ...DEFAULT_MATRIZ_NIVELES },
    docente: { ...DEFAULT_MATRIZ_NIVELES },
  },
};

const normalizeNiveles = (raw: any): MatrizNivelesConfig => ({
  0: raw?.[0] !== undefined ? Boolean(raw[0]) : raw?.['0'] !== undefined ? Boolean(raw['0']) : true,
  1: raw?.[1] !== undefined ? Boolean(raw[1]) : raw?.['1'] !== undefined ? Boolean(raw['1']) : true,
  2: raw?.[2] !== undefined ? Boolean(raw[2]) : raw?.['2'] !== undefined ? Boolean(raw['2']) : true,
});

const normalizeAccesoConfig = (raw: any): GestionEstrategicaAccesoConfig => {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_GESTION_ESTRATEGICA_ACCESO;
  }
  return {
    enabled: raw.enabled !== undefined ? Boolean(raw.enabled) : true,
    roles: {
      especialista: raw.roles?.especialista !== undefined ? Boolean(raw.roles.especialista) : true,
      director: raw.roles?.director !== undefined ? Boolean(raw.roles.director) : true,
      docente: raw.roles?.docente !== undefined ? Boolean(raw.roles.docente) : true,
    },
    nivelesPorRol: {
      especialista: normalizeNiveles(raw.nivelesPorRol?.especialista),
      director: normalizeNiveles(raw.nivelesPorRol?.director),
      docente: normalizeNiveles(raw.nivelesPorRol?.docente),
    },
  };
};

export const canUserAccessGestionEstrategica = (
  rol: number | string | undefined | null,
  acceso: GestionEstrategicaAccesoConfig,
  userNiveles?: NivelEducativoId[] | null
): boolean => {
  const numericRol = Number(rol);
  if (numericRol === ROLES.ADMIN) return true;
  if (!acceso.enabled) return false;

  let rolKey: GestionEstrategicaRolKey | null = null;
  if (numericRol === ROLES.ESPECIALISTA || numericRol === ROLES.ESPECIALISTA_REGIONAL) {
    rolKey = 'especialista';
  } else if (numericRol === ROLES.DIRECTOR) {
    rolKey = 'director';
  } else if (numericRol === ROLES.DOCENTE) {
    rolKey = 'docente';
  }

  if (!rolKey || !acceso.roles[rolKey]) return false;

  const nivelesMap = acceso.nivelesPorRol[rolKey];
  if (userNiveles && userNiveles.length > 0) {
    return userNiveles.some((lvl) => Boolean(nivelesMap[lvl]));
  }

  return Boolean(nivelesMap[0] || nivelesMap[1] || nivelesMap[2]);
};

export const useGestionEstrategicaConfig = () => {
  const [campanas, setCampanas] = useState<MatrizCampana[]>([]);
  const [campanasVisiblesDirector, setCampanasVisiblesDirector] = useState<string[]>([
    DEFAULT_CAMPANA_ID,
  ]);
  const [accesoConfig, setAccesoConfig] = useState<GestionEstrategicaAccesoConfig>(
    DEFAULT_GESTION_ESTRATEGICA_ACCESO
  );
  const [loadingMatrizDoc, setLoadingMatrizDoc] = useState(true);
  const [loadingConfigDoc, setLoadingConfigDoc] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    const matrizRef = doc(db, 'configuraciones', 'matriz_resultados');
    const unsubMatriz = onSnapshot(
      matrizRef,
      (snap) => {
        const data = snap.exists() ? snap.data() : null;
        const { campanasList } = buildCampanasFromDoc(data);
        setCampanas(campanasList);
        setLoadingMatrizDoc(false);
      },
      (error) => {
        console.error('Error al cargar campañas de matriz_resultados:', error);
        setLoadingMatrizDoc(false);
      }
    );

    const configRef = doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID);
    const unsubConfig = onSnapshot(
      configRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          if (Array.isArray(data.campanasVisiblesDirector)) {
            setCampanasVisiblesDirector(data.campanasVisiblesDirector.map(String));
          } else {
            setCampanasVisiblesDirector([DEFAULT_CAMPANA_ID]);
          }
          setAccesoConfig(normalizeAccesoConfig(data.acceso));
        } else {
          setCampanasVisiblesDirector([DEFAULT_CAMPANA_ID]);
          setAccesoConfig(DEFAULT_GESTION_ESTRATEGICA_ACCESO);
        }
        setLoadingConfigDoc(false);
      },
      (error) => {
        console.error('Error al cargar configuración de gestión estratégica:', error);
        setLoadingConfigDoc(false);
      }
    );

    return () => {
      unsubMatriz();
      unsubConfig();
    };
  }, []);

  const campanasHabilitadasParaDirector = useMemo(() => {
    const allowedSet = new Set(campanasVisiblesDirector);
    return campanas.filter((c) => allowedSet.has(c.id));
  }, [campanas, campanasVisiblesDirector]);

  const toggleCampanaDirector = useCallback(
    async (campanaId: string, enabled: boolean): Promise<boolean> => {
      const prev = campanasVisiblesDirector;
      const nextSet = new Set(prev);
      if (enabled) {
        nextSet.add(campanaId);
      } else {
        nextSet.delete(campanaId);
      }
      const nextList = Array.from(nextSet);

      setCampanasVisiblesDirector(nextList);
      setIsSaving(true);
      try {
        await setDoc(
          doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID),
          {
            campanasVisiblesDirector: nextList,
            ultimaActualizacion: new Date(),
          },
          { merge: true }
        );
        toast.success(
          enabled
            ? 'Campaña habilitada para Gestión Estratégica del Director'
            : 'Campaña ocultada para Gestión Estratégica del Director'
        );
        return true;
      } catch (error) {
        console.error('Error al guardar campañas visibles para director:', error);
        setCampanasVisiblesDirector(prev);
        toast.error('No se pudo actualizar la configuración de campañas');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [campanasVisiblesDirector]
  );

  const persistAcceso = useCallback(
    async (
      nextAcceso: GestionEstrategicaAccesoConfig,
      prevAcceso: GestionEstrategicaAccesoConfig,
      successMsg: string
    ): Promise<boolean> => {
      setAccesoConfig(nextAcceso);
      setIsSaving(true);
      try {
        await setDoc(
          doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID),
          {
            acceso: nextAcceso,
            ultimaActualizacion: new Date(),
          },
          { merge: true }
        );
        toast.success(successMsg);
        return true;
      } catch (error) {
        console.error('Error al guardar acceso de gestión estratégica:', error);
        setAccesoConfig(prevAcceso);
        toast.error('No se pudo guardar la configuración de acceso');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  const toggleGlobalEnabled = useCallback(
    async (enabled: boolean) => {
      const next: GestionEstrategicaAccesoConfig = {
        ...accesoConfig,
        enabled,
      };
      return persistAcceso(
        next,
        accesoConfig,
        enabled
          ? 'Gestión Estratégica habilitada en el portal'
          : 'Gestión Estratégica deshabilitada en el portal'
      );
    },
    [accesoConfig, persistAcceso]
  );

  const toggleRolAcceso = useCallback(
    async (rolKey: GestionEstrategicaRolKey, enabled: boolean) => {
      const next: GestionEstrategicaAccesoConfig = {
        ...accesoConfig,
        roles: {
          ...accesoConfig.roles,
          [rolKey]: enabled,
        },
      };
      return persistAcceso(
        next,
        accesoConfig,
        `Acceso ${enabled ? 'habilitado' : 'deshabilitado'} para ${rolKey}`
      );
    },
    [accesoConfig, persistAcceso]
  );

  const toggleRolNivelAcceso = useCallback(
    async (
      rolKey: GestionEstrategicaRolKey,
      nivelId: NivelEducativoId,
      enabled: boolean
    ) => {
      const next: GestionEstrategicaAccesoConfig = {
        ...accesoConfig,
        nivelesPorRol: {
          ...accesoConfig.nivelesPorRol,
          [rolKey]: {
            ...accesoConfig.nivelesPorRol[rolKey],
            [nivelId]: enabled,
          },
        },
      };
      return persistAcceso(
        next,
        accesoConfig,
        `Nivel actualizado para ${rolKey}`
      );
    },
    [accesoConfig, persistAcceso]
  );

  return {
    campanas,
    campanasVisiblesDirector,
    campanasHabilitadasParaDirector,
    accesoConfig,
    loading: loadingMatrizDoc || loadingConfigDoc,
    isSaving,
    toggleCampanaDirector,
    toggleGlobalEnabled,
    toggleRolAcceso,
    toggleRolNivelAcceso,
  };
};
