import { useCallback, useEffect, useState } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { toast } from 'react-toastify';
import { useGlobalContext } from '@/features/context/GlolbalContext';

export type GestionEstrategicaTabKey =
  | 'general'
  | 'evaluacion-cierre'
  | 'foda'
  | 'arbol-problemas'
  | 'arbol-objetivos'
  | 'matriz-came'
  | 'proyeccion';

export const GESTION_ESTRATEGICA_TAB_ORDER: GestionEstrategicaTabKey[] = [
  'general',
  'evaluacion-cierre',
  'foda',
  'arbol-problemas',
  'arbol-objetivos',
  'proyeccion',
];

export const ESPECIALISTA_GESTION_ESTRATEGICA_TAB_ORDER: GestionEstrategicaTabKey[] = [
  'general',
  'evaluacion-cierre',
  'foda',
  'arbol-problemas',
  'arbol-objetivos',
  'matriz-came',
  'proyeccion',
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
};

export const DEFAULT_GESTION_ESTRATEGICA_HERO_TITLE =
  'Mediación pedagógica e innovación con IA';
export const DEFAULT_GESTION_ESTRATEGICA_PALETTE_ID = 'teal-institucional';

const TABS_CONFIG_COLLECTION = 'configuraciones';
const TABS_CONFIG_DOC_ID = 'gestion_estrategica_tabs';

export const useGestionEstrategicaTabsConfig = () => {
  const { currentUserData } = useGlobalContext();
  const [tabLabels, setTabLabels] = useState<Record<GestionEstrategicaTabKey, string>>(
    DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS
  );
  const [heroTitle, setHeroTitle] = useState<string>(
    DEFAULT_GESTION_ESTRATEGICA_HERO_TITLE
  );
  const [paletteId, setPaletteId] = useState<string>(
    DEFAULT_GESTION_ESTRATEGICA_PALETTE_ID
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
          setHeroTitle(
            typeof data?.heroTitle === 'string' && data.heroTitle.trim()
              ? data.heroTitle
              : DEFAULT_GESTION_ESTRATEGICA_HERO_TITLE
          );
          setPaletteId(
            typeof data?.paletteId === 'string' && data.paletteId.trim()
              ? data.paletteId
              : DEFAULT_GESTION_ESTRATEGICA_PALETTE_ID
          );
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
            });
          } else {
            setTabLabels(DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS);
          }
        } else {
          setTabLabels(DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS);
          setHeroTitle(DEFAULT_GESTION_ESTRATEGICA_HERO_TITLE);
          setPaletteId(DEFAULT_GESTION_ESTRATEGICA_PALETTE_ID);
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

  const saveHeroTitle = useCallback(
    async (newTitle: string): Promise<boolean> => {
      const trimmed = newTitle.trim();
      if (!trimmed) {
        toast.warning('El título no puede estar vacío.');
        return false;
      }

      const prevTitle = heroTitle;
      setHeroTitle(trimmed);
      setIsSaving(true);

      try {
        await setDoc(
          doc(db, TABS_CONFIG_COLLECTION, TABS_CONFIG_DOC_ID),
          {
            heroTitle: trimmed,
            updatedAt: new Date().toISOString(),
            updatedBy: String(currentUserData?.dni || 'usuario'),
          },
          { merge: true }
        );
        toast.success('Título actualizado correctamente.');
        return true;
      } catch (error: any) {
        console.error('Error al guardar el título:', error);
        setHeroTitle(prevTitle);
        toast.error('No se pudo guardar el título en la base de datos.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData?.dni, heroTitle]
  );

  const savePaletteId = useCallback(
    async (newPaletteId: string): Promise<boolean> => {
      const trimmed = newPaletteId.trim();
      if (!trimmed) return false;

      const prevPalette = paletteId;
      setPaletteId(trimmed);
      setIsSaving(true);

      try {
        await setDoc(
          doc(db, TABS_CONFIG_COLLECTION, TABS_CONFIG_DOC_ID),
          {
            paletteId: trimmed,
            updatedAt: new Date().toISOString(),
            updatedBy: String(currentUserData?.dni || 'usuario'),
          },
          { merge: true }
        );
        toast.success('Paleta de colores actualizada para toda la matriz.');
        return true;
      } catch (error: any) {
        console.error('Error al guardar la paleta de colores:', error);
        setPaletteId(prevPalette);
        toast.error('No se pudo guardar la paleta de colores en la base de datos.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData?.dni, paletteId]
  );

  return {
    tabLabels,
    heroTitle,
    paletteId,
    loading,
    isSaving,
    saveTabLabel,
    saveHeroTitle,
    savePaletteId,
  };
};
