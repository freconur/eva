import { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, doc, getDocs, onSnapshot, orderBy, query, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { toast } from 'react-toastify';
import { buildCampanasFromDoc, MatrizCampana } from '@/features/hooks/useMatrizResultados';
import { DEFAULT_CAMPANA_ID } from '@/features/utils/matrizCampanasUtils';
import { ROLES } from '@/features/utils/permissions';
import {
  useGlobalContext,
  useGlobalContextDispatch,
} from '@/features/context/GlolbalContext';
import { AppAction } from '@/features/actions/appAction';
import { Category } from '@/features/types/types';
import {
  CATEGORIAS_CACHE_KEY,
  DEFAULT_CATALOG_TTL_MS,
  readCatalogCache,
  writeCatalogCache,
} from '@/features/utils/evaluacionesCache';
import {
  NivelEducativoId,
  MatrizNivelesConfig,
  DEFAULT_MATRIZ_NIVELES,
} from '@/features/hooks/useMatrizAccesoConfig';

const CONFIG_COLLECTION = 'configuracion';
const CONFIG_DOC_ID = 'gestionEstrategica';

export type GestionEstrategicaRolKey = 'especialista' | 'director' | 'docente';

export interface IndicadoresRol {
  director: string;
  docente: string;
  especialista?: string;
}

export interface IndicadoresCampana {
  director: string;
  docente: string;
  especialista?: string;
  porCategoria?: Record<string, IndicadoresRol>;
  porGradoCategoria?: Record<string, IndicadoresRol>;
}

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
  if (process.env.NODE_ENV === 'development') return true;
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
  const { categorias } = useGlobalContext();
  const dispatch = useGlobalContextDispatch();
  const [campanas, setCampanas] = useState<MatrizCampana[]>([]);
  const [campanasVisiblesDirector, setCampanasVisiblesDirector] = useState<string[]>([
    DEFAULT_CAMPANA_ID,
  ]);
  const [campanasVisiblesEspecialista, setCampanasVisiblesEspecialista] = useState<string[]>([
    DEFAULT_CAMPANA_ID,
  ]);
  const [campanasVisiblesDocente, setCampanasVisiblesDocente] = useState<string[]>([
    DEFAULT_CAMPANA_ID,
  ]);
  const [accesoConfig, setAccesoConfig] = useState<GestionEstrategicaAccesoConfig>(
    DEFAULT_GESTION_ESTRATEGICA_ACCESO
  );
  const [indicadoresPorCampana, setIndicadoresPorCampana] = useState<
    Record<string, IndicadoresCampana>
  >({});
  const [mesesVirtualesPorCampana, setMesesVirtualesPorCampana] = useState<
    Record<string, number[]>
  >({});
  const [accionUnificadaDirectorPorCampana, setAccionUnificadaDirectorPorCampana] = useState<
    Record<string, boolean>
  >({});
  const [loadingMatrizDoc, setLoadingMatrizDoc] = useState(true);
  const [loadingConfigDoc, setLoadingConfigDoc] = useState(true);
  const [isSaving, setIsSaving] = useState(false);

  // Asegurar que las categorías reales de Firestore estén cargadas en GlobalContext
  // para no depender del arreglo estático de respaldo en Gestión Estratégica.
  useEffect(() => {
    if (typeof dispatch !== 'function') return;
    if (Array.isArray(categorias) && categorias.length > 0) return;

    const cached = readCatalogCache<Category[]>(
      CATEGORIAS_CACHE_KEY,
      DEFAULT_CATALOG_TTL_MS
    );
    if (Array.isArray(cached) && cached.length > 0) {
      dispatch({ type: AppAction.CATEGORIAS, payload: cached });
      return;
    }

    let cancelled = false;
    getDocs(query(collection(db, 'categorias'), orderBy('id')))
      .then((snap) => {
        if (cancelled || snap.empty) return;
        const categoriasList: Category[] = [];
        snap.forEach((d) => {
          categoriasList.push({ ...(d.data() as Category), docId: d.id });
        });
        if (categoriasList.length > 0) {
          dispatch({ type: AppAction.CATEGORIAS, payload: categoriasList });
          writeCatalogCache(CATEGORIAS_CACHE_KEY, categoriasList);
        }
      })
      .catch((error) => {
        console.warn('No se pudo cargar catálogo dinámico de categorías:', error);
      });

    return () => {
      cancelled = true;
    };
  }, [categorias, dispatch]);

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
          const dirVisibles = Array.isArray(data.campanasVisiblesDirector)
            ? data.campanasVisiblesDirector.map(String)
            : [DEFAULT_CAMPANA_ID];
          setCampanasVisiblesDirector(dirVisibles);
          setCampanasVisiblesEspecialista(
            Array.isArray(data.campanasVisiblesEspecialista)
              ? data.campanasVisiblesEspecialista.map(String)
              : dirVisibles
          );
          setCampanasVisiblesDocente(
            Array.isArray(data.campanasVisiblesDocente)
              ? data.campanasVisiblesDocente.map(String)
              : dirVisibles
          );
          setAccesoConfig(normalizeAccesoConfig(data.acceso));
          const rawIndicadores = data.indicadoresPorCampana;
          if (rawIndicadores && typeof rawIndicadores === 'object') {
            const normalized: Record<string, IndicadoresCampana> = {};
            Object.entries(rawIndicadores).forEach(([campId, val]: [string, any]) => {
              if (val && typeof val === 'object') {
                const porCategoria: Record<string, IndicadoresRol> = {};
                if (val.porCategoria && typeof val.porCategoria === 'object') {
                  Object.entries(val.porCategoria).forEach(([catId, catVal]: [string, any]) => {
                    if (catVal && typeof catVal === 'object') {
                      porCategoria[catId] = {
                        director: typeof catVal.director === 'string' ? catVal.director : '',
                        docente: typeof catVal.docente === 'string' ? catVal.docente : '',
                        especialista:
                          typeof catVal.especialista === 'string' ? catVal.especialista : '',
                      };
                    }
                  });
                }
                const porGradoCategoria: Record<string, IndicadoresRol> = {};
                if (val.porGradoCategoria && typeof val.porGradoCategoria === 'object') {
                  Object.entries(val.porGradoCategoria).forEach(([gcKey, gcVal]: [string, any]) => {
                    if (gcVal && typeof gcVal === 'object') {
                      porGradoCategoria[gcKey] = {
                        director: typeof gcVal.director === 'string' ? gcVal.director : '',
                        docente: typeof gcVal.docente === 'string' ? gcVal.docente : '',
                        especialista:
                          typeof gcVal.especialista === 'string' ? gcVal.especialista : '',
                      };
                    }
                  });
                }
                normalized[campId] = {
                  director: typeof val.director === 'string' ? val.director : '',
                  docente: typeof val.docente === 'string' ? val.docente : '',
                  especialista: typeof val.especialista === 'string' ? val.especialista : '',
                  porCategoria,
                  porGradoCategoria,
                };
              }
            });
            setIndicadoresPorCampana(normalized);
          } else {
            setIndicadoresPorCampana({});
          }

          const rawMesesVirtuales = data.mesesVirtualesPorCampana;
          if (rawMesesVirtuales && typeof rawMesesVirtuales === 'object') {
            const normalizedMeses: Record<string, number[]> = {};
            Object.entries(rawMesesVirtuales).forEach(([campId, list]: [string, any]) => {
              if (Array.isArray(list)) {
                const clean = Array.from(
                  new Set(
                    list
                      .map((m) => Number(m))
                      .filter((m) => Number.isInteger(m) && m >= 0 && m <= 11)
                  )
                ).sort((a, b) => a - b);
                if (clean.length > 0) {
                  normalizedMeses[campId] = clean;
                }
              }
            });
            setMesesVirtualesPorCampana(normalizedMeses);
          } else {
            setMesesVirtualesPorCampana({});
          }

          const normalizeBoolMap = (raw: unknown): Record<string, boolean> => {
            const out: Record<string, boolean> = {};
            if (raw && typeof raw === 'object') {
              Object.entries(raw as Record<string, unknown>).forEach(([campId, val]) => {
                if (val === true) out[campId] = true;
              });
            }
            return out;
          };

          setAccionUnificadaDirectorPorCampana(
            normalizeBoolMap(data.accionUnificadaDirectorPorCampana)
          );
        } else {
          setCampanasVisiblesDirector([DEFAULT_CAMPANA_ID]);
          setCampanasVisiblesEspecialista([DEFAULT_CAMPANA_ID]);
          setCampanasVisiblesDocente([DEFAULT_CAMPANA_ID]);
          setAccesoConfig(DEFAULT_GESTION_ESTRATEGICA_ACCESO);
          setIndicadoresPorCampana({});
          setMesesVirtualesPorCampana({});
          setAccionUnificadaDirectorPorCampana({});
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

  const campanasHabilitadasParaEspecialista = useMemo(() => {
    const allowedSet = new Set(campanasVisiblesEspecialista);
    return campanas.filter((c) => allowedSet.has(c.id));
  }, [campanas, campanasVisiblesEspecialista]);

  const campanasHabilitadasParaDocente = useMemo(() => {
    const allowedSet = new Set(campanasVisiblesDocente);
    return campanas.filter((c) => allowedSet.has(c.id));
  }, [campanas, campanasVisiblesDocente]);

  const campanaVisibilityByRole = useMemo(
    () => ({
      director: {
        field: 'campanasVisiblesDirector',
        label: 'Director',
        list: campanasVisiblesDirector,
        setter: setCampanasVisiblesDirector,
      },
      especialista: {
        field: 'campanasVisiblesEspecialista',
        label: 'Especialista',
        list: campanasVisiblesEspecialista,
        setter: setCampanasVisiblesEspecialista,
      },
      docente: {
        field: 'campanasVisiblesDocente',
        label: 'Docente',
        list: campanasVisiblesDocente,
        setter: setCampanasVisiblesDocente,
      },
    }),
    [campanasVisiblesDirector, campanasVisiblesEspecialista, campanasVisiblesDocente]
  );

  const toggleCampanaRol = useCallback(
    async (
      rolKey: GestionEstrategicaRolKey,
      campanaId: string,
      enabled: boolean
    ): Promise<boolean> => {
      const cfg = campanaVisibilityByRole[rolKey];
      const prev = cfg.list;
      const nextSet = new Set(prev);
      if (enabled) {
        nextSet.add(campanaId);
      } else {
        nextSet.delete(campanaId);
      }
      const nextList = Array.from(nextSet);

      cfg.setter(nextList);
      setIsSaving(true);
      try {
        await setDoc(
          doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID),
          {
            [cfg.field]: nextList,
            ultimaActualizacion: new Date(),
          },
          { merge: true }
        );
        toast.success(
          enabled
            ? `Campaña habilitada para Gestión Estratégica del ${cfg.label}`
            : `Campaña ocultada para Gestión Estratégica del ${cfg.label}`
        );
        return true;
      } catch (error) {
        console.error(`Error al guardar campañas visibles para ${rolKey}:`, error);
        cfg.setter(prev);
        toast.error('No se pudo actualizar la configuración de campañas');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [campanaVisibilityByRole]
  );

  const setCampanasVisiblesRolBulk = useCallback(
    async (
      rolKey: GestionEstrategicaRolKey,
      nextIds: string[],
      successMsg?: string
    ): Promise<boolean> => {
      const cfg = campanaVisibilityByRole[rolKey];
      const prev = cfg.list;
      const nextList = Array.from(new Set(nextIds));

      cfg.setter(nextList);
      setIsSaving(true);
      try {
        await setDoc(
          doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID),
          {
            [cfg.field]: nextList,
            ultimaActualizacion: new Date(),
          },
          { merge: true }
        );
        toast.success(
          successMsg || `Visibilidad de campañas para ${cfg.label} actualizada exitosamente`
        );
        return true;
      } catch (error) {
        console.error(`Error al actualizar campañas visibles en lote (${rolKey}):`, error);
        cfg.setter(prev);
        toast.error('No se pudo actualizar la visibilidad de las campañas');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [campanaVisibilityByRole]
  );

  const toggleCampanaDirector = useCallback(
    async (campanaId: string, enabled: boolean): Promise<boolean> =>
      toggleCampanaRol('director', campanaId, enabled),
    [toggleCampanaRol]
  );

  const setCampanasVisiblesDirectorBulk = useCallback(
    async (nextIds: string[], successMsg?: string): Promise<boolean> =>
      setCampanasVisiblesRolBulk('director', nextIds, successMsg),
    [setCampanasVisiblesRolBulk]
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

  const saveIndicadoresCampana = useCallback(
    async (campanaId: string, indicadores: IndicadoresCampana): Promise<boolean> => {
      const prev = indicadoresPorCampana;
      const cleanPorCategoria: Record<string, IndicadoresRol> = {};
      if (indicadores.porCategoria && typeof indicadores.porCategoria === 'object') {
        Object.entries(indicadores.porCategoria).forEach(([catId, catVal]) => {
          cleanPorCategoria[catId] = {
            director: (catVal?.director || '').trim(),
            docente: (catVal?.docente || '').trim(),
            especialista: (catVal?.especialista || '').trim(),
          };
        });
      }
      const cleanPorGradoCategoria: Record<string, IndicadoresRol> = {};
      if (indicadores.porGradoCategoria && typeof indicadores.porGradoCategoria === 'object') {
        Object.entries(indicadores.porGradoCategoria).forEach(([gcKey, gcVal]) => {
          cleanPorGradoCategoria[gcKey] = {
            director: (gcVal?.director || '').trim(),
            docente: (gcVal?.docente || '').trim(),
            especialista: (gcVal?.especialista || '').trim(),
          };
        });
      }
      const cleanIndicadores: IndicadoresCampana = {
        director: (indicadores.director || '').trim(),
        docente: (indicadores.docente || '').trim(),
        especialista: (indicadores.especialista || '').trim(),
        porCategoria: cleanPorCategoria,
        porGradoCategoria: cleanPorGradoCategoria,
      };
      const next = {
        ...prev,
        [campanaId]: cleanIndicadores,
      };
      setIndicadoresPorCampana(next);
      setIsSaving(true);
      try {
        await setDoc(
          doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID),
          {
            indicadoresPorCampana: next,
            ultimaActualizacion: new Date(),
          },
          { merge: true }
        );
        toast.success('Indicadores de campaña guardados exitosamente');
        return true;
      } catch (error) {
        console.error('Error al guardar indicadores por campaña:', error);
        setIndicadoresPorCampana(prev);
        toast.error('No se pudieron guardar los indicadores de la campaña');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [indicadoresPorCampana]
  );

  const saveMesesVirtualesCampana = useCallback(
    async (campanaId: string, meses: number[]): Promise<boolean> => {
      const prev = mesesVirtualesPorCampana;
      const cleanMeses = Array.from(
        new Set(
          (meses || [])
            .map((m) => Number(m))
            .filter((m) => Number.isInteger(m) && m >= 0 && m <= 11)
        )
      ).sort((a, b) => a - b);

      const next: Record<string, number[]> = { ...prev };
      if (cleanMeses.length > 0) {
        next[campanaId] = cleanMeses;
      } else {
        delete next[campanaId];
      }

      setMesesVirtualesPorCampana(next);
      setIsSaving(true);
      try {
        await setDoc(
          doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID),
          {
            mesesVirtualesPorCampana: next,
            ultimaActualizacion: new Date(),
          },
          { merge: true }
        );
        toast.success('Columnas adicionales de proyección actualizadas');
        return true;
      } catch (error) {
        console.error('Error al guardar meses virtuales por campaña:', error);
        setMesesVirtualesPorCampana(prev);
        toast.error('No se pudieron actualizar las columnas adicionales de proyección');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [mesesVirtualesPorCampana]
  );

  const persistCampanaBooleanFlag = useCallback(
    async (opts: {
      field: string;
      prev: Record<string, boolean>;
      setter: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
      campanaId: string;
      enabled: boolean;
      successOn: string;
      successOff: string;
      errorMsg: string;
    }): Promise<boolean> => {
      const next: Record<string, boolean> = { ...opts.prev };
      if (opts.enabled) {
        next[opts.campanaId] = true;
      } else {
        delete next[opts.campanaId];
      }

      opts.setter(next);
      setIsSaving(true);
      try {
        await setDoc(
          doc(db, CONFIG_COLLECTION, CONFIG_DOC_ID),
          {
            [opts.field]: next,
            ultimaActualizacion: new Date(),
          },
          { merge: true }
        );
        toast.success(opts.enabled ? opts.successOn : opts.successOff);
        return true;
      } catch (error) {
        console.error(`Error al guardar ${opts.field}:`, error);
        opts.setter(opts.prev);
        toast.error(opts.errorMsg);
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  const saveAccionUnificadaDirectorCampana = useCallback(
    (campanaId: string, enabled: boolean) =>
      persistCampanaBooleanFlag({
        field: 'accionUnificadaDirectorPorCampana',
        prev: accionUnificadaDirectorPorCampana,
        setter: setAccionUnificadaDirectorPorCampana,
        campanaId,
        enabled,
        successOn:
          'Acción, Actividades y Cronograma unificados por nivel y área habilitados para Directores',
        successOff:
          'Acción, Actividades y Cronograma restaurados por grado (modo base) para Directores',
        errorMsg:
          'No se pudo actualizar el modo de Acción, Actividades y Cronograma para Directores',
      }),
    [accionUnificadaDirectorPorCampana, persistCampanaBooleanFlag]
  );

  return {
    campanas,
    campanasVisiblesDirector,
    campanasVisiblesEspecialista,
    campanasVisiblesDocente,
    campanasHabilitadasParaDirector,
    campanasHabilitadasParaEspecialista,
    campanasHabilitadasParaDocente,
    accesoConfig,
    indicadoresPorCampana,
    mesesVirtualesPorCampana,
    accionUnificadaDirectorPorCampana,
    loading: loadingMatrizDoc || loadingConfigDoc,
    isSaving,
    toggleCampanaDirector,
    setCampanasVisiblesDirectorBulk,
    toggleCampanaRol,
    setCampanasVisiblesRolBulk,
    toggleGlobalEnabled,
    toggleRolAcceso,
    toggleRolNivelAcceso,
    saveIndicadoresCampana,
    saveMesesVirtualesCampana,
    saveAccionUnificadaDirectorCampana,
  };
};
