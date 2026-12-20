import { useCallback, useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { toast } from 'react-toastify';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import {
  CUSTOM_EVALUACIONES_PALETTE_ID,
  DEFAULT_CUSTOM_EVALUACIONES_COLOR,
  isValidPaletteHexColor,
  normalizePaletteHexColor,
} from '@/components/evaluaciones/evaluacionesColorThemes';
import { normalizeGestionEstrategicaPaletteSelection } from '@/components/gestion-estrategica/gestionEstrategicaPalettes';

export type GestionEstrategicaTabKey =
  | 'general'
  | 'evaluacion-cierre'
  | 'foda'
  | 'arbol-problemas'
  | 'arbol-objetivos'
  | 'matriz-came'
  | 'proyeccion'
  | 'busqueda';

export const GESTION_ESTRATEGICA_TAB_ORDER: GestionEstrategicaTabKey[] = [
  'general',
  'evaluacion-cierre',
  'foda',
  'arbol-problemas',
  'arbol-objetivos',
  'proyeccion',
];

export const DIRECTOR_GESTION_ESTRATEGICA_TAB_ORDER: GestionEstrategicaTabKey[] = [
  'general',
  'evaluacion-cierre',
  'foda',
  'arbol-problemas',
  'arbol-objetivos',
  'proyeccion',
  'busqueda',
];

export const ESPECIALISTA_GESTION_ESTRATEGICA_TAB_ORDER: GestionEstrategicaTabKey[] = [
  'general',
  'evaluacion-cierre',
  'foda',
  'arbol-problemas',
  'arbol-objetivos',
  'matriz-came',
  'proyeccion',
  'busqueda',
];

export const DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS: Record<
  GestionEstrategicaTabKey,
  string
> = {
  general: 'General',
  'evaluacion-cierre': 'Evaluación de cierre',
  foda: 'Matriz FODA',
  'arbol-problemas': 'Árbol de Problemas',
  'arbol-objetivos': 'Árbol de Objetivos',
  'matriz-came': 'Matriz CAME',
  proyeccion: 'Hitos y Proyección',
  busqueda: 'Búsqueda',
};

export const DEFAULT_GESTION_ESTRATEGICA_HERO_TITLES: Record<
  GestionEstrategicaHeroRole,
  string
> = {
  admin: 'Liderazgo territorial centrado en el aprendizaje',
  especialista: 'Liderazgo territorial centrado en el aprendizaje',
  director: 'Liderazgo directivo centrado en el aprendizaje',
  docente: 'Liderazgo pedagógico centrado en el aprendizaje',
};

export const DEFAULT_GESTION_ESTRATEGICA_HERO_TITLE =
  DEFAULT_GESTION_ESTRATEGICA_HERO_TITLES.director;
export const DEFAULT_GESTION_ESTRATEGICA_PALETTE_ID = 'teal';

export type GestionEstrategicaHeroRole =
  | 'admin'
  | 'especialista'
  | 'director'
  | 'docente';

export const GESTION_ESTRATEGICA_HERO_ROLES: GestionEstrategicaHeroRole[] = [
  'admin',
  'especialista',
  'director',
  'docente',
];

const LEGACY_DIRECTOR_HERO_TITLE_NORMALIZED =
  'liderazgo directivo centrado en el aprendizaje';

const buildDefaultHeroTitles = (
  fallbackTitle?: string
): Record<GestionEstrategicaHeroRole, string> => ({
  admin: fallbackTitle || DEFAULT_GESTION_ESTRATEGICA_HERO_TITLES.admin,
  especialista:
    fallbackTitle || DEFAULT_GESTION_ESTRATEGICA_HERO_TITLES.especialista,
  director: fallbackTitle || DEFAULT_GESTION_ESTRATEGICA_HERO_TITLES.director,
  docente: fallbackTitle || DEFAULT_GESTION_ESTRATEGICA_HERO_TITLES.docente,
});

const buildDefaultRoleMap = (
  fallbackValue: string
): Record<GestionEstrategicaHeroRole, string> => ({
  admin: fallbackValue,
  especialista: fallbackValue,
  director: fallbackValue,
  docente: fallbackValue,
});

const TABS_CONFIG_COLLECTION = 'configuraciones';
const TABS_CONFIG_DOC_ID = 'gestion_estrategica_tabs';

export const useGestionEstrategicaTabsConfig = (
  role: GestionEstrategicaHeroRole = 'director'
) => {
  const { currentUserData } = useGlobalContext();
  const [tabLabels, setTabLabels] = useState<Record<GestionEstrategicaTabKey, string>>(
    DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS
  );
  const [heroTitles, setHeroTitles] = useState<Record<GestionEstrategicaHeroRole, string>>(() =>
    buildDefaultHeroTitles()
  );
  const [paletteIds, setPaletteIds] = useState<Record<GestionEstrategicaHeroRole, string>>(() =>
    buildDefaultRoleMap(DEFAULT_GESTION_ESTRATEGICA_PALETTE_ID)
  );
  const [customColors, setCustomColors] = useState<Record<GestionEstrategicaHeroRole, string>>(() =>
    buildDefaultRoleMap(DEFAULT_CUSTOM_EVALUACIONES_COLOR)
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    const configRef = doc(db, TABS_CONFIG_COLLECTION, TABS_CONFIG_DOC_ID);
    const unsub = onSnapshot(
      configRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data();
          const rawLegacyHeroTitle =
            typeof data?.heroTitle === 'string' && data.heroTitle.trim()
              ? data.heroTitle.trim()
              : '';
          const remoteHeroTitles =
            data?.heroTitles && typeof data.heroTitles === 'object'
              ? (data.heroTitles as Record<string, unknown>)
              : null;

          const resolveRoleTitle = (targetRole: GestionEstrategicaHeroRole): string => {
            const rawCandidate = remoteHeroTitles?.[targetRole];
            const candidate =
              typeof rawCandidate === 'string' && rawCandidate.trim()
                ? rawCandidate.trim()
                : '';

            if (targetRole !== 'director') {
              if (
                candidate &&
                candidate.toLowerCase() !== LEGACY_DIRECTOR_HERO_TITLE_NORMALIZED
              ) {
                return candidate;
              }
              if (
                !candidate &&
                rawLegacyHeroTitle &&
                rawLegacyHeroTitle.toLowerCase() !== LEGACY_DIRECTOR_HERO_TITLE_NORMALIZED
              ) {
                return rawLegacyHeroTitle;
              }
              return DEFAULT_GESTION_ESTRATEGICA_HERO_TITLES[targetRole];
            }

            return (
              candidate ||
              rawLegacyHeroTitle ||
              DEFAULT_GESTION_ESTRATEGICA_HERO_TITLES.director
            );
          };

          setHeroTitles({
            admin: resolveRoleTitle('admin'),
            especialista: resolveRoleTitle('especialista'),
            director: resolveRoleTitle('director'),
            docente: resolveRoleTitle('docente'),
          });
          const legacyPaletteRaw =
            typeof data?.paletteId === 'string' && data.paletteId.trim()
              ? data.paletteId
              : DEFAULT_GESTION_ESTRATEGICA_PALETTE_ID;
          const remotePaletteIds =
            data?.paletteIds && typeof data.paletteIds === 'object'
              ? (data.paletteIds as Record<string, unknown>)
              : null;
          const remoteCustomColors =
            data?.customColors && typeof data.customColors === 'object'
              ? (data.customColors as Record<string, unknown>)
              : null;

          const nextPaletteIds = {} as Record<GestionEstrategicaHeroRole, string>;
          const nextCustomColors = {} as Record<GestionEstrategicaHeroRole, string>;

          GESTION_ESTRATEGICA_HERO_ROLES.forEach((targetRole) => {
            const rawRolePalette = remotePaletteIds?.[targetRole];
            const rawPalette =
              typeof rawRolePalette === 'string' && rawRolePalette.trim()
                ? rawRolePalette
                : legacyPaletteRaw;
            const rawRoleColor = remoteCustomColors?.[targetRole];
            const normalized = normalizeGestionEstrategicaPaletteSelection(
              rawPalette,
              typeof rawRoleColor === 'string' ? rawRoleColor : undefined
            );
            nextPaletteIds[targetRole] = normalized.paletteId;
            nextCustomColors[targetRole] =
              typeof rawRoleColor === 'string' && isValidPaletteHexColor(rawRoleColor)
                ? normalizePaletteHexColor(rawRoleColor)
                : normalized.customColor || DEFAULT_CUSTOM_EVALUACIONES_COLOR;
          });

          setPaletteIds(nextPaletteIds);
          setCustomColors(nextCustomColors);
          const remoteTabs = data?.tabs;
          if (remoteTabs && typeof remoteTabs === 'object') {
            setTabLabels({
              general:
                typeof remoteTabs.general === 'string' && remoteTabs.general.trim()
                  ? remoteTabs.general
                  : DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS.general,
              'evaluacion-cierre':
                typeof remoteTabs['evaluacion-cierre'] === 'string' &&
                remoteTabs['evaluacion-cierre'].trim()
                  ? remoteTabs['evaluacion-cierre']
                  : DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS['evaluacion-cierre'],
              foda:
                typeof remoteTabs.foda === 'string' && remoteTabs.foda.trim()
                  ? remoteTabs.foda
                  : DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS.foda,
              'arbol-problemas':
                typeof remoteTabs['arbol-problemas'] === 'string' &&
                remoteTabs['arbol-problemas'].trim()
                  ? remoteTabs['arbol-problemas']
                  : DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS['arbol-problemas'],
              'arbol-objetivos':
                typeof remoteTabs['arbol-objetivos'] === 'string' &&
                remoteTabs['arbol-objetivos'].trim()
                  ? remoteTabs['arbol-objetivos']
                  : DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS['arbol-objetivos'],
              'matriz-came':
                typeof remoteTabs['matriz-came'] === 'string' &&
                remoteTabs['matriz-came'].trim()
                  ? remoteTabs['matriz-came']
                  : DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS['matriz-came'],
              proyeccion:
                typeof remoteTabs.proyeccion === 'string' && remoteTabs.proyeccion.trim()
                  ? remoteTabs.proyeccion
                  : DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS.proyeccion,
              busqueda:
                typeof remoteTabs.busqueda === 'string' && remoteTabs.busqueda.trim()
                  ? remoteTabs.busqueda
                  : DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS.busqueda,
            });
          } else {
            setTabLabels(DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS);
          }
        } else {
          setTabLabels(DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS);
          setHeroTitles(buildDefaultHeroTitles());
          setPaletteIds(buildDefaultRoleMap(DEFAULT_GESTION_ESTRATEGICA_PALETTE_ID));
          setCustomColors(buildDefaultRoleMap(DEFAULT_CUSTOM_EVALUACIONES_COLOR));
        }
        setLoading(false);
      },
      (error) => {
        console.error('Error al escuchar nombres de pestañas de gestión estratégica:', error);
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const heroTitle =
    heroTitles[role] ||
    DEFAULT_GESTION_ESTRATEGICA_HERO_TITLES[role] ||
    DEFAULT_GESTION_ESTRATEGICA_HERO_TITLE;
  const paletteId = paletteIds[role] || DEFAULT_GESTION_ESTRATEGICA_PALETTE_ID;
  const customColor = customColors[role] || DEFAULT_CUSTOM_EVALUACIONES_COLOR;

  const saveTabLabel = useCallback(
    async (tabKey: GestionEstrategicaTabKey, newLabel: string): Promise<boolean> => {
      const trimmed = newLabel.trim();
      if (!trimmed) {
        toast.warning('El nombre de la pestaña no puede estar vacío.');
        return false;
      }

      const prevLabels = tabLabels;
      setTabLabels((prev) => ({
        ...prev,
        [tabKey]: trimmed,
      }));
      setIsSaving(true);

      try {
        await setDoc(
          doc(db, TABS_CONFIG_COLLECTION, TABS_CONFIG_DOC_ID),
          {
            tabs: {
              [tabKey]: trimmed,
            },
            updatedAt: new Date().toISOString(),
            updatedBy: String(currentUserData?.dni || 'usuario'),
          },
          { merge: true }
        );
        toast.success(`Nombre de pestaña "${trimmed}" actualizado.`);
        return true;
      } catch (error: any) {
        console.error('Error al guardar nombre de pestaña:', error);
        setTabLabels(prevLabels);
        toast.error('No se pudo guardar el nombre de la pestaña en la base de datos.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData?.dni, tabLabels]
  );

  const saveHeroTitles = useCallback(
    async (
      nextTitles: Partial<Record<GestionEstrategicaHeroRole, string>>
    ): Promise<boolean> => {
      const updates: Partial<Record<GestionEstrategicaHeroRole, string>> = {};
      for (const targetRole of GESTION_ESTRATEGICA_HERO_ROLES) {
        if (nextTitles[targetRole] === undefined) continue;
        const trimmed = nextTitles[targetRole]!.trim();
        if (!trimmed) {
          toast.warning('El título no puede estar vacío.');
          return false;
        }
        if (trimmed.length > 200) {
          toast.warning('Cada título puede tener como máximo 200 caracteres.');
          return false;
        }
        updates[targetRole] = trimmed;
      }

      if (Object.keys(updates).length === 0) return false;

      const prevTitles = heroTitles;
      setHeroTitles((prev) => ({
        ...prev,
        ...updates,
      }));
      setIsSaving(true);

      try {
        await setDoc(
          doc(db, TABS_CONFIG_COLLECTION, TABS_CONFIG_DOC_ID),
          {
            heroTitles: updates,
            updatedAt: new Date().toISOString(),
            updatedBy: String(currentUserData?.dni || 'usuario'),
          },
          { merge: true }
        );
        toast.success(
          Object.keys(updates).length > 1
            ? 'Títulos por rol actualizados correctamente.'
            : 'Título actualizado correctamente.'
        );
        return true;
      } catch (error: any) {
        console.error('Error al guardar los títulos del hero:', error);
        setHeroTitles(prevTitles);
        toast.error('No se pudieron guardar los títulos en la base de datos.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData?.dni, heroTitles]
  );

  const saveHeroTitle = useCallback(
    async (
      newTitle: string,
      targetRole: GestionEstrategicaHeroRole = role
    ): Promise<boolean> => saveHeroTitles({ [targetRole]: newTitle }),
    [role, saveHeroTitles]
  );

  const savePaletteForRole = useCallback(
    async (
      targetRole: GestionEstrategicaHeroRole,
      newPaletteId: string
    ): Promise<boolean> => {
      const trimmed = newPaletteId.trim();
      if (!trimmed) return false;
      const normalized = normalizeGestionEstrategicaPaletteSelection(trimmed);

      const prevPalettes = paletteIds;
      setPaletteIds((prev) => ({
        ...prev,
        [targetRole]: normalized.paletteId,
      }));
      setIsSaving(true);

      try {
        await setDoc(
          doc(db, TABS_CONFIG_COLLECTION, TABS_CONFIG_DOC_ID),
          {
            paletteIds: {
              [targetRole]: normalized.paletteId,
            },
            updatedAt: new Date().toISOString(),
            updatedBy: String(currentUserData?.dni || 'usuario'),
          },
          { merge: true }
        );
        toast.success('Paleta de colores actualizada correctamente.');
        return true;
      } catch (error: any) {
        console.error('Error al guardar la paleta de colores:', error);
        setPaletteIds(prevPalettes);
        toast.error('No se pudo guardar la paleta de colores en la base de datos.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData?.dni, paletteIds]
  );

  const saveCustomColorForRole = useCallback(
    async (
      targetRole: GestionEstrategicaHeroRole,
      rawHex: string
    ): Promise<boolean> => {
      if (!isValidPaletteHexColor(rawHex)) {
        toast.warning('Ingresa un código de color hexadecimal válido (ej. #0D9488).');
        return false;
      }
      const cleanHex = normalizePaletteHexColor(rawHex);
      const prevPalettes = paletteIds;
      const prevCustomColors = customColors;

      setPaletteIds((prev) => ({
        ...prev,
        [targetRole]: CUSTOM_EVALUACIONES_PALETTE_ID,
      }));
      setCustomColors((prev) => ({
        ...prev,
        [targetRole]: cleanHex,
      }));
      setIsSaving(true);

      try {
        await setDoc(
          doc(db, TABS_CONFIG_COLLECTION, TABS_CONFIG_DOC_ID),
          {
            paletteIds: {
              [targetRole]: CUSTOM_EVALUACIONES_PALETTE_ID,
            },
            customColors: {
              [targetRole]: cleanHex,
            },
            updatedAt: new Date().toISOString(),
            updatedBy: String(currentUserData?.dni || 'usuario'),
          },
          { merge: true }
        );
        toast.success('Color personalizado aplicado y guardado correctamente.');
        return true;
      } catch (error: any) {
        console.error('Error al guardar el color personalizado:', error);
        setPaletteIds(prevPalettes);
        setCustomColors(prevCustomColors);
        toast.error('No se pudo guardar el color personalizado en la base de datos.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData?.dni, customColors, paletteIds]
  );

  const savePaletteId = useCallback(
    async (newPaletteId: string): Promise<boolean> =>
      savePaletteForRole(role, newPaletteId),
    [role, savePaletteForRole]
  );

  return {
    tabLabels,
    heroTitle,
    heroTitles,
    paletteId,
    paletteIds,
    customColor,
    customColors,
    loading,
    isSaving,
    saveTabLabel,
    saveHeroTitle,
    saveHeroTitles,
    savePaletteId,
    savePaletteForRole,
    saveCustomColorForRole,
  };
};
