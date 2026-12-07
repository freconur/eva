import { useState, useEffect, useCallback, Dispatch, SetStateAction } from 'react';
import { getFirestore, doc, onSnapshot, setDoc } from 'firebase/firestore';
import { toast } from 'react-toastify';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { gradosDeColegio } from '@/fuctions/regiones';

export type DirectorTabKey =
  | 'grilla'
  | 'brechas'
  | 'tendencia'
  | 'comparativa'
  | 'preguntas'
  | 'evolucion';

export const DEFAULT_DIRECTOR_TAB_LABELS: Record<DirectorTabKey, string> = {
  grilla: 'Estudiantes y Grilla',
  brechas: 'Brechas de Aprendizaje',
  tendencia: 'Tendencias y Cobertura',
  comparativa: 'Comparativa Histórica',
  preguntas: 'Análisis por Ítem',
  evolucion: 'Evolución de Estudiantes',
};

export const DEFAULT_DIRECTOR_TAB_ORDER: DirectorTabKey[] = [
  'grilla',
  'brechas',
  'tendencia',
  'comparativa',
  'preguntas',
  'evolucion',
];

export const DEFAULT_DIRECTOR_TAB_VISIBILITY: Record<DirectorTabKey, boolean> = {
  grilla: true,
  brechas: true,
  tendencia: true,
  comparativa: true,
  preguntas: true,
  evolucion: true,
};

export type EvolucionExportRole = 'docente' | 'director' | 'especialista';

export type EvolucionExportPermissions = Record<EvolucionExportRole, boolean>;

export const DEFAULT_EVOLUCION_VISIBILITY_BY_ROLE: EvolucionExportPermissions = {
  docente: true,
  director: true,
  especialista: true,
};

export const DEFAULT_EVOLUCION_EXPORT_BY_ROLE: EvolucionExportPermissions = {
  docente: true,
  director: true,
  especialista: true,
};

export const DEFAULT_EVOLUCION_QR_BY_ROLE: EvolucionExportPermissions = {
  docente: true,
  director: true,
  especialista: true,
};

export const DEFAULT_EVOLUCION_PHOTOS_BY_ROLE: EvolucionExportPermissions = {
  docente: true,
  director: true,
  especialista: true,
};

export const DEFAULT_EVOLUCION_CATEGORIAS_RING_BY_ROLE: EvolucionExportPermissions = {
  docente: true,
  director: true,
  especialista: true,
};

export type EvolucionNivelId = 0 | 1 | 2;
export type EvolucionNivelesConfig = Record<EvolucionNivelId, boolean>;
export type EvolucionNivelesByRole = Record<EvolucionExportRole, EvolucionNivelesConfig>;

export const NIVELES_INSTITUCION_EVOLUCION: Array<{ id: EvolucionNivelId; label: string }> = [
  { id: 0, label: 'Inicial' },
  { id: 1, label: 'Primaria' },
  { id: 2, label: 'Secundaria' },
];

export const DEFAULT_EVOLUCION_ESPECIALISTA_NIVELES: EvolucionNivelesConfig = {
  0: true,
  1: true,
  2: true,
};

export const DEFAULT_EVOLUCION_NIVELES_BY_ROLE: EvolucionNivelesByRole = {
  docente: { ...DEFAULT_EVOLUCION_ESPECIALISTA_NIVELES },
  director: { ...DEFAULT_EVOLUCION_ESPECIALISTA_NIVELES },
  especialista: { ...DEFAULT_EVOLUCION_ESPECIALISTA_NIVELES },
};

const normalizeEvolucionNivelesConfig = (raw: any): EvolucionNivelesConfig => ({
  0: raw?.[0] !== undefined ? Boolean(raw[0]) : raw?.['0'] !== undefined ? Boolean(raw['0']) : true,
  1: raw?.[1] !== undefined ? Boolean(raw[1]) : raw?.['1'] !== undefined ? Boolean(raw['1']) : true,
  2: raw?.[2] !== undefined ? Boolean(raw[2]) : raw?.['2'] !== undefined ? Boolean(raw['2']) : true,
});

export const resolveEvaluacionNivel = (evaluacion: any): EvolucionNivelId | null => {
  if (!evaluacion) return null;
  const rawNivel = Array.isArray(evaluacion.nivel) ? evaluacion.nivel[0] : evaluacion.nivel;
  if (rawNivel !== undefined && rawNivel !== null && String(rawNivel).trim() !== '') {
    const parsed = Number(rawNivel);
    if (parsed === 0 || parsed === 1 || parsed === 2) return parsed;
  }
  if (evaluacion.grado !== undefined && evaluacion.grado !== null) {
    const found = gradosDeColegio.find((g) => g.id === Number(evaluacion.grado));
    if (found && (found.nivel === 0 || found.nivel === 1 || found.nivel === 2)) {
      return found.nivel as EvolucionNivelId;
    }
  }
  return null;
};

const isRoleEnabledForEvaluacionNivel = (
  rolePermissions: Partial<EvolucionExportPermissions> | undefined,
  role: EvolucionExportRole,
  nivelesByRole: Partial<Record<EvolucionExportRole, Partial<EvolucionNivelesConfig>>> | undefined,
  evaluacion?: any
): boolean => {
  if (rolePermissions?.[role] === false) return false;
  const roleNivelesRaw = nivelesByRole?.[role];
  if (!evaluacion && !roleNivelesRaw) return true;
  const nivelesConfig = normalizeEvolucionNivelesConfig(roleNivelesRaw);
  const nivelEvaluacion = resolveEvaluacionNivel(evaluacion);
  if (nivelEvaluacion !== null) {
    return nivelesConfig[nivelEvaluacion] !== false;
  }
  return NIVELES_INSTITUCION_EVOLUCION.some((n) => nivelesConfig[n.id]);
};

export const isEvolucionVisibleForRole = (
  evolucionVisibilityByRole: Partial<EvolucionExportPermissions> | undefined,
  role: EvolucionExportRole,
  evolucionNivelesByRole?: Partial<Record<EvolucionExportRole, Partial<EvolucionNivelesConfig>>>,
  evaluacion?: any
): boolean =>
  isRoleEnabledForEvaluacionNivel(evolucionVisibilityByRole, role, evolucionNivelesByRole, evaluacion);

export const isEvolucionExportAllowedForRole = (
  evolucionExportByRole: Partial<EvolucionExportPermissions> | undefined,
  role: EvolucionExportRole,
  evolucionExportNivelesByRole?: Partial<Record<EvolucionExportRole, Partial<EvolucionNivelesConfig>>>,
  evaluacion?: any
): boolean =>
  isRoleEnabledForEvaluacionNivel(
    evolucionExportByRole,
    role,
    evolucionExportNivelesByRole,
    evaluacion
  );

export const isEvolucionCategoriasRingEnabledForRole = (
  evolucionCategoriasRingByRole: Partial<EvolucionExportPermissions> | undefined,
  role: EvolucionExportRole,
  evolucionCategoriasRingNivelesByRole?: Partial<
    Record<EvolucionExportRole, Partial<EvolucionNivelesConfig>>
  >,
  evaluacion?: any
): boolean =>
  isRoleEnabledForEvaluacionNivel(
    evolucionCategoriasRingByRole,
    role,
    evolucionCategoriasRingNivelesByRole,
    evaluacion
  );

export const isEvolucionVisibleForEspecialista = (
  evolucionVisibilityByRole: Partial<EvolucionExportPermissions> | undefined,
  evolucionEspecialistaNiveles: Partial<EvolucionNivelesConfig> | undefined,
  evaluacion: any
): boolean =>
  isEvolucionVisibleForRole(
    evolucionVisibilityByRole,
    'especialista',
    { especialista: evolucionEspecialistaNiveles },
    evaluacion
  );

export interface DirectorTabsConfig {
  tabs?: Partial<Record<DirectorTabKey, string>>;
  tabOrder?: DirectorTabKey[];
  categorias?: Record<string, string>;
  tabVisibility?: Partial<Record<DirectorTabKey, boolean>>;
  evolucionVisibilityByRole?: Partial<EvolucionExportPermissions>;
  evolucionNivelesByRole?: Partial<Record<EvolucionExportRole, Partial<EvolucionNivelesConfig>>>;
  evolucionEspecialistaNiveles?: Partial<EvolucionNivelesConfig>;
  evolucionExportByRole?: Partial<EvolucionExportPermissions>;
  evolucionExportNivelesByRole?: Partial<Record<EvolucionExportRole, Partial<EvolucionNivelesConfig>>>;
  evolucionQrByRole?: Partial<EvolucionExportPermissions>;
  evolucionPhotosByRole?: Partial<EvolucionExportPermissions>;
  evolucionCategoriasRingByRole?: Partial<EvolucionExportPermissions>;
  evolucionCategoriasRingNivelesByRole?: Partial<
    Record<EvolucionExportRole, Partial<EvolucionNivelesConfig>>
  >;
  updatedAt?: string;
  updatedBy?: string;
}

/**
 * Hook para gestionar de forma centralizada y persistente los nombres y orden de las pestañas
 * del reporte del director en Firestore (colección 'configuraciones', documento 'reporte_director_tabs').
 * 
 * Permite que un usuario administrador o en modo auditoría modifique los títulos globales
 * y el orden de las pestañas mediante Drag and Drop en tiempo real.
 */
export const useDirectorTabsConfig = () => {
  const { currentUserData } = useGlobalContext();
  const [tabLabels, setTabLabels] = useState<Record<DirectorTabKey, string>>(DEFAULT_DIRECTOR_TAB_LABELS);
  const [tabOrder, setTabOrder] = useState<DirectorTabKey[]>(DEFAULT_DIRECTOR_TAB_ORDER);
  const [tabVisibility, setTabVisibility] = useState<Record<DirectorTabKey, boolean>>(DEFAULT_DIRECTOR_TAB_VISIBILITY);
  const [evolucionVisibilityByRole, setEvolucionVisibilityByRole] = useState<EvolucionExportPermissions>(
    DEFAULT_EVOLUCION_VISIBILITY_BY_ROLE
  );
  const [evolucionNivelesByRole, setEvolucionNivelesByRole] = useState<EvolucionNivelesByRole>(
    DEFAULT_EVOLUCION_NIVELES_BY_ROLE
  );
  const [evolucionExportByRole, setEvolucionExportByRole] = useState<EvolucionExportPermissions>(
    DEFAULT_EVOLUCION_EXPORT_BY_ROLE
  );
  const [evolucionExportNivelesByRole, setEvolucionExportNivelesByRole] = useState<EvolucionNivelesByRole>(
    DEFAULT_EVOLUCION_NIVELES_BY_ROLE
  );
  const [evolucionQrByRole, setEvolucionQrByRole] = useState<EvolucionExportPermissions>(
    DEFAULT_EVOLUCION_QR_BY_ROLE
  );
  const [evolucionPhotosByRole, setEvolucionPhotosByRole] = useState<EvolucionExportPermissions>(
    DEFAULT_EVOLUCION_PHOTOS_BY_ROLE
  );
  const [evolucionCategoriasRingByRole, setEvolucionCategoriasRingByRole] =
    useState<EvolucionExportPermissions>(DEFAULT_EVOLUCION_CATEGORIAS_RING_BY_ROLE);
  const [evolucionCategoriasRingNivelesByRole, setEvolucionCategoriasRingNivelesByRole] =
    useState<EvolucionNivelesByRole>(DEFAULT_EVOLUCION_NIVELES_BY_ROLE);
  const [categoriaLabels, setCategoriaLabels] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Detección de permisos de administración / auditoría
  const [isAuditing, setIsAuditing] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const audited = sessionStorage.getItem('audited_user');
      const realAdmin = sessionStorage.getItem('real_admin_user');
      const isUserAdmin = currentUserData?.rol === 4 || currentUserData?.perfil?.rol === 4;
      const nextVal = Boolean(audited || realAdmin || isUserAdmin);
      setIsAuditing((prev) => (prev !== nextVal ? nextVal : prev));
    }
  }, [currentUserData?.rol, currentUserData?.perfil?.rol]);

  // Suscripción en tiempo real a la configuración en Firestore
  useEffect(() => {
    let isMounted = true;
    const db = getFirestore();
    const configDocRef = doc(db, 'configuraciones', 'reporte_director_tabs');

    const unsubscribe = onSnapshot(
      configDocRef,
      (docSnap) => {
        if (!isMounted) return;
        if (docSnap.exists()) {
          const data = docSnap.data() as DirectorTabsConfig;
          if (data?.tabs) {
            setTabLabels({
              ...DEFAULT_DIRECTOR_TAB_LABELS,
              ...data.tabs,
            });
          }
          if (data?.tabOrder && Array.isArray(data.tabOrder)) {
            const raw = data.tabOrder.filter((k) =>
              DEFAULT_DIRECTOR_TAB_ORDER.includes(k)
            );
            const missing = DEFAULT_DIRECTOR_TAB_ORDER.filter(
              (k) => !raw.includes(k)
            );
            setTabOrder([...raw, ...missing]);
          }
          if (data?.tabVisibility) {
            setTabVisibility({
              ...DEFAULT_DIRECTOR_TAB_VISIBILITY,
              ...data.tabVisibility,
            });
          }
          if (data?.evolucionVisibilityByRole) {
            setEvolucionVisibilityByRole({
              ...DEFAULT_EVOLUCION_VISIBILITY_BY_ROLE,
              ...data.evolucionVisibilityByRole,
            });
          }
          if (data?.evolucionNivelesByRole || data?.evolucionEspecialistaNiveles) {
            setEvolucionNivelesByRole({
              docente: normalizeEvolucionNivelesConfig(data?.evolucionNivelesByRole?.docente),
              director: normalizeEvolucionNivelesConfig(data?.evolucionNivelesByRole?.director),
              especialista: normalizeEvolucionNivelesConfig(
                data?.evolucionNivelesByRole?.especialista ?? data?.evolucionEspecialistaNiveles
              ),
            });
          }
          if (data?.evolucionExportByRole) {
            setEvolucionExportByRole({
              ...DEFAULT_EVOLUCION_EXPORT_BY_ROLE,
              ...data.evolucionExportByRole,
            });
          }
          if (data?.evolucionExportNivelesByRole) {
            setEvolucionExportNivelesByRole({
              docente: normalizeEvolucionNivelesConfig(data.evolucionExportNivelesByRole.docente),
              director: normalizeEvolucionNivelesConfig(data.evolucionExportNivelesByRole.director),
              especialista: normalizeEvolucionNivelesConfig(
                data.evolucionExportNivelesByRole.especialista
              ),
            });
          }
          if (data?.evolucionQrByRole) {
            setEvolucionQrByRole({
              ...DEFAULT_EVOLUCION_QR_BY_ROLE,
              ...data.evolucionQrByRole,
            });
          }
          if (data?.evolucionPhotosByRole) {
            setEvolucionPhotosByRole({
              ...DEFAULT_EVOLUCION_PHOTOS_BY_ROLE,
              ...data.evolucionPhotosByRole,
            });
          }
          if (data?.evolucionCategoriasRingByRole) {
            setEvolucionCategoriasRingByRole({
              ...DEFAULT_EVOLUCION_CATEGORIAS_RING_BY_ROLE,
              ...data.evolucionCategoriasRingByRole,
            });
          }
          if (data?.evolucionCategoriasRingNivelesByRole) {
            setEvolucionCategoriasRingNivelesByRole({
              docente: normalizeEvolucionNivelesConfig(
                data.evolucionCategoriasRingNivelesByRole.docente
              ),
              director: normalizeEvolucionNivelesConfig(
                data.evolucionCategoriasRingNivelesByRole.director
              ),
              especialista: normalizeEvolucionNivelesConfig(
                data.evolucionCategoriasRingNivelesByRole.especialista
              ),
            });
          }
          if (data?.categorias) {
            setCategoriaLabels(data.categorias);
          }
        }
        setLoading(false);
      },
      (error) => {
        console.error('Error al escuchar configuraciones/reporte_director_tabs:', error);
        if (isMounted) setLoading(false);
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  /**
   * Guarda el nuevo orden de las pestañas (grilla, brechas, tendencia, preguntas)
   */
  const saveTabOrder = useCallback(
    async (newOrder: DirectorTabKey[]): Promise<boolean> => {
      if (!newOrder || newOrder.length === 0) return false;

      // Actualización optimista inmediata
      setTabOrder(newOrder);

      try {
        const db = getFirestore();
        const configDocRef = doc(db, 'configuraciones', 'reporte_director_tabs');

        await setDoc(
          configDocRef,
          {
            tabOrder: newOrder,
            updatedAt: new Date().toISOString(),
            updatedBy: currentUserData?.dni || 'admin',
          },
          { merge: true }
        );

        toast.success('Orden de pestañas guardado en la base de datos.');
        return true;
      } catch (error: any) {
        console.error('Error al guardar orden de pestañas:', error);
        toast.error(`Error al guardar orden en base de datos: ${error.message || 'Error desconocido'}`);
        return false;
      }
    },
    [currentUserData]
  );

  /**
   * Guarda el nuevo nombre de una pestaña principal (grilla, brechas, tendencia, preguntas)
   */
  const saveTabLabel = useCallback(
    async (tabKey: DirectorTabKey, newLabel: string): Promise<boolean> => {
      const trimmed = newLabel.trim();
      if (!trimmed) {
        toast.warning('El nombre de la pestaña no puede estar vacío.');
        return false;
      }

      setIsSaving(true);
      try {
        const db = getFirestore();
        const configDocRef = doc(db, 'configuraciones', 'reporte_director_tabs');

        await setDoc(
          configDocRef,
          {
            tabs: {
              [tabKey]: trimmed,
            },
            updatedAt: new Date().toISOString(),
            updatedBy: currentUserData?.dni || 'admin',
          },
          { merge: true }
        );

        setTabLabels((prev) => ({
          ...prev,
          [tabKey]: trimmed,
        }));

        toast.success(`Nombre de pestaña "${trimmed}" actualizado con éxito.`);
        return true;
      } catch (error: any) {
        console.error('Error al guardar nombre de pestaña:', error);
        toast.error(`Error al guardar en base de datos: ${error.message || 'Error desconocido'}`);
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData]
  );

  /**
   * Guarda el nuevo nombre de una pestaña de área curricular (LEE, RESUELVE PROBLEMAS, etc.)
   */
  const saveCategoriaLabel = useCallback(
    async (catId: number | string, newLabel: string): Promise<boolean> => {
      const trimmed = newLabel.trim();
      if (!trimmed) {
        toast.warning('El nombre del área curricular no puede estar vacío.');
        return false;
      }

      setIsSaving(true);
      try {
        const db = getFirestore();
        const configDocRef = doc(db, 'configuraciones', 'reporte_director_tabs');

        const catKey = String(catId);
        await setDoc(
          configDocRef,
          {
            categorias: {
              [catKey]: trimmed,
            },
            updatedAt: new Date().toISOString(),
            updatedBy: currentUserData?.dni || 'admin',
          },
          { merge: true }
        );

        setCategoriaLabels((prev) => ({
          ...prev,
          [catKey]: trimmed,
        }));

        toast.success(`Nombre de área "${trimmed}" actualizado con éxito.`);
        return true;
      } catch (error: any) {
        console.error('Error al guardar nombre de área curricular:', error);
        toast.error(`Error al guardar en base de datos: ${error.message || 'Error desconocido'}`);
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData]
  );

  /**
   * Guarda la visibilidad (habilitada / deshabilitada) de una pestaña
   */
  const saveTabVisibility = useCallback(
    async (tabKey: DirectorTabKey, isVisible: boolean): Promise<boolean> => {
      setIsSaving(true);
      // Actualización optimista inmediata
      setTabVisibility((prev) => ({
        ...prev,
        [tabKey]: isVisible,
      }));

      try {
        const db = getFirestore();
        const configDocRef = doc(db, 'configuraciones', 'reporte_director_tabs');

        await setDoc(
          configDocRef,
          {
            tabVisibility: {
              [tabKey]: isVisible,
            },
            updatedAt: new Date().toISOString(),
            updatedBy: currentUserData?.dni || 'admin',
          },
          { merge: true }
        );

        toast.success(
          `Pestaña "${tabLabels[tabKey] || tabKey}" ${isVisible ? 'activada' : 'desactivada'} correctamente.`
        );
        return true;
      } catch (error: any) {
        console.error('Error al guardar visibilidad de pestaña:', error);
        toast.error(`Error al guardar en base de datos: ${error.message || 'Error desconocido'}`);
        // Revertir optimismo en caso de error
        setTabVisibility((prev) => ({
          ...prev,
          [tabKey]: !isVisible,
        }));
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData, tabLabels]
  );

  /**
   * Helper compartido para persistir un permiso por rol de Evolución de Estudiantes en Firestore
   */
  const saveEvolucionRoleSetting = useCallback(
    async (
      field:
        | 'evolucionVisibilityByRole'
        | 'evolucionExportByRole'
        | 'evolucionQrByRole'
        | 'evolucionPhotosByRole'
        | 'evolucionCategoriasRingByRole',
      role: EvolucionExportRole,
      enabled: boolean,
      setter: Dispatch<SetStateAction<EvolucionExportPermissions>>,
      subjectLabel: string
    ): Promise<boolean> => {
      setIsSaving(true);
      setter((prev) => ({
        ...prev,
        [role]: enabled,
      }));

      try {
        const db = getFirestore();
        const configDocRef = doc(db, 'configuraciones', 'reporte_director_tabs');

        await setDoc(
          configDocRef,
          {
            [field]: {
              [role]: enabled,
            },
            updatedAt: new Date().toISOString(),
            updatedBy: currentUserData?.dni || 'admin',
          },
          { merge: true }
        );

        const roleLabels: Record<EvolucionExportRole, string> = {
          docente: 'Docentes',
          director: 'Directores',
          especialista: 'Especialistas',
        };
        toast.success(
          `${subjectLabel} para ${roleLabels[role]} ${enabled ? 'habilitado' : 'deshabilitado'} correctamente.`
        );
        return true;
      } catch (error: any) {
        console.error(`Error al guardar ${field} en Evolución:`, error);
        toast.error(`Error al guardar en base de datos: ${error.message || 'Error desconocido'}`);
        setter((prev) => ({
          ...prev,
          [role]: !enabled,
        }));
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData]
  );

  const saveEvolucionVisibilityByRole = useCallback(
    (role: EvolucionExportRole, enabled: boolean) =>
      saveEvolucionRoleSetting(
        'evolucionVisibilityByRole',
        role,
        enabled,
        setEvolucionVisibilityByRole,
        'Visibilidad de pestaña Evolución'
      ),
    [saveEvolucionRoleSetting]
  );

  const saveEvolucionExportByRole = useCallback(
    (role: EvolucionExportRole, enabled: boolean) =>
      saveEvolucionRoleSetting(
        'evolucionExportByRole',
        role,
        enabled,
        setEvolucionExportByRole,
        'Descarga PDF e impresión'
      ),
    [saveEvolucionRoleSetting]
  );

  const saveEvolucionQrByRole = useCallback(
    (role: EvolucionExportRole, enabled: boolean) =>
      saveEvolucionRoleSetting(
        'evolucionQrByRole',
        role,
        enabled,
        setEvolucionQrByRole,
        'Código QR en PDF'
      ),
    [saveEvolucionRoleSetting]
  );

  const saveEvolucionPhotosByRole = useCallback(
    (role: EvolucionExportRole, enabled: boolean) =>
      saveEvolucionRoleSetting(
        'evolucionPhotosByRole',
        role,
        enabled,
        setEvolucionPhotosByRole,
        'Fotos de docente y estudiante en PDF'
      ),
    [saveEvolucionRoleSetting]
  );

  const saveEvolucionCategoriasRingByRole = useCallback(
    (role: EvolucionExportRole, enabled: boolean) =>
      saveEvolucionRoleSetting(
        'evolucionCategoriasRingByRole',
        role,
        enabled,
        setEvolucionCategoriasRingByRole,
        'Anillo exterior de categorías en radar'
      ),
    [saveEvolucionRoleSetting]
  );

  const saveEvolucionNivelSetting = useCallback(
    async (
      field:
        | 'evolucionNivelesByRole'
        | 'evolucionExportNivelesByRole'
        | 'evolucionCategoriasRingNivelesByRole',
      role: EvolucionExportRole,
      nivelId: EvolucionNivelId,
      enabled: boolean,
      setter: Dispatch<SetStateAction<EvolucionNivelesByRole>>,
      subjectLabel: string
    ): Promise<boolean> => {
      setIsSaving(true);
      setter((prev) => ({
        ...prev,
        [role]: {
          ...prev[role],
          [nivelId]: enabled,
        },
      }));

      try {
        const db = getFirestore();
        const configDocRef = doc(db, 'configuraciones', 'reporte_director_tabs');

        const payload: Record<string, any> = {
          [field]: {
            [role]: {
              [nivelId]: enabled,
            },
          },
          updatedAt: new Date().toISOString(),
          updatedBy: currentUserData?.dni || 'admin',
        };
        if (field === 'evolucionNivelesByRole' && role === 'especialista') {
          payload.evolucionEspecialistaNiveles = {
            [nivelId]: enabled,
          };
        }

        await setDoc(configDocRef, payload, { merge: true });

        const roleLabels: Record<EvolucionExportRole, string> = {
          docente: 'Docentes',
          director: 'Directores',
          especialista: 'Especialistas',
        };
        const nivelLabel =
          NIVELES_INSTITUCION_EVOLUCION.find((n) => n.id === nivelId)?.label || `Nivel ${nivelId}`;
        toast.success(
          `${subjectLabel} para ${roleLabels[role]} en ${nivelLabel} ${enabled ? 'habilitada' : 'deshabilitada'}.`
        );
        return true;
      } catch (error: any) {
        console.error(`Error al guardar ${field} por rol:`, error);
        toast.error(`Error al guardar en base de datos: ${error.message || 'Error desconocido'}`);
        setter((prev) => ({
          ...prev,
          [role]: {
            ...prev[role],
            [nivelId]: !enabled,
          },
        }));
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [currentUserData]
  );

  const saveEvolucionNivelByRole = useCallback(
    (role: EvolucionExportRole, nivelId: EvolucionNivelId, enabled: boolean) =>
      saveEvolucionNivelSetting(
        'evolucionNivelesByRole',
        role,
        nivelId,
        enabled,
        setEvolucionNivelesByRole,
        'Evolución de Estudiantes'
      ),
    [saveEvolucionNivelSetting]
  );

  const saveEvolucionExportNivelByRole = useCallback(
    (role: EvolucionExportRole, nivelId: EvolucionNivelId, enabled: boolean) =>
      saveEvolucionNivelSetting(
        'evolucionExportNivelesByRole',
        role,
        nivelId,
        enabled,
        setEvolucionExportNivelesByRole,
        'Descarga PDF e impresión'
      ),
    [saveEvolucionNivelSetting]
  );

  const saveEvolucionCategoriasRingNivelByRole = useCallback(
    (role: EvolucionExportRole, nivelId: EvolucionNivelId, enabled: boolean) =>
      saveEvolucionNivelSetting(
        'evolucionCategoriasRingNivelesByRole',
        role,
        nivelId,
        enabled,
        setEvolucionCategoriasRingNivelesByRole,
        'Anillo exterior de categorías en radar'
      ),
    [saveEvolucionNivelSetting]
  );

  const saveEvolucionEspecialistaNivel = useCallback(
    (nivelId: EvolucionNivelId, enabled: boolean) =>
      saveEvolucionNivelByRole('especialista', nivelId, enabled),
    [saveEvolucionNivelByRole]
  );

  return {
    tabLabels,
    tabOrder,
    tabVisibility,
    evolucionVisibilityByRole,
    evolucionNivelesByRole,
    evolucionEspecialistaNiveles: evolucionNivelesByRole.especialista,
    evolucionExportByRole,
    evolucionExportNivelesByRole,
    evolucionQrByRole,
    evolucionPhotosByRole,
    evolucionCategoriasRingByRole,
    evolucionCategoriasRingNivelesByRole,
    categoriaLabels,
    loading,
    isSaving,
    isAuditing,
    saveTabLabel,
    saveTabOrder,
    saveCategoriaLabel,
    saveTabVisibility,
    saveEvolucionVisibilityByRole,
    saveEvolucionNivelByRole,
    saveEvolucionExportNivelByRole,
    saveEvolucionEspecialistaNivel,
    saveEvolucionExportByRole,
    saveEvolucionQrByRole,
    saveEvolucionPhotosByRole,
    saveEvolucionCategoriasRingByRole,
    saveEvolucionCategoriasRingNivelByRole,
  };
};

export default useDirectorTabsConfig;
