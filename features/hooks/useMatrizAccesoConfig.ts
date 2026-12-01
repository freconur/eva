import { useState, useEffect, useCallback } from 'react';
import { doc, onSnapshot, setDoc } from 'firebase/firestore';
import { toast } from 'react-toastify';
import { db } from '@/firebase/firebase.config';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { ROLES } from '@/features/utils/permissions';
import { gradosDeColegio } from '@/fuctions/regiones';

export type MatrizAccesoRolKey = 'especialistaUgel' | 'especialistaRegional';
export type NivelEducativoId = 0 | 1 | 2;
export type MatrizNivelesConfig = Record<NivelEducativoId, boolean>;

export interface MatrizAccesoRolesConfig {
  especialistaUgel: boolean;
  especialistaRegional: boolean;
  nivelesEspecialistaUgel: MatrizNivelesConfig;
  nivelesEspecialistaRegional: MatrizNivelesConfig;
}

export const NIVELES_EDUCATIVOS_MATRIZ: Array<{ id: NivelEducativoId; label: string }> = [
  { id: 0, label: 'Inicial' },
  { id: 1, label: 'Primaria' },
  { id: 2, label: 'Secundaria' },
];

export const DEFAULT_MATRIZ_NIVELES: MatrizNivelesConfig = {
  0: true,
  1: true,
  2: true,
};

export const DEFAULT_MATRIZ_ACCESO_ROLES: MatrizAccesoRolesConfig = {
  especialistaUgel: false,
  especialistaRegional: true,
  nivelesEspecialistaUgel: { ...DEFAULT_MATRIZ_NIVELES },
  nivelesEspecialistaRegional: { ...DEFAULT_MATRIZ_NIVELES },
};

const CONFIG_DOC_COLLECTION = 'configuraciones';
const CONFIG_DOC_ID = 'matriz_resultados';

const normalizeNivelesConfig = (raw: any): MatrizNivelesConfig => ({
  0: raw?.[0] !== undefined ? Boolean(raw[0]) : raw?.['0'] !== undefined ? Boolean(raw['0']) : true,
  1: raw?.[1] !== undefined ? Boolean(raw[1]) : raw?.['1'] !== undefined ? Boolean(raw['1']) : true,
  2: raw?.[2] !== undefined ? Boolean(raw[2]) : raw?.['2'] !== undefined ? Boolean(raw['2']) : true,
});

/**
 * Determina si un rol corresponde al Administrador principal (rol 4),
 * único perfil habilitado para configurar etapas y baremo en Matriz de Resultados.
 */
export const isAdminMatrizRole = (rol: number | string | undefined | null): boolean => {
  return Number(rol) === ROLES.ADMIN;
};

/**
 * Extrae los niveles educativos asignados al usuario (`nivelDeInstitucion` para rol 1
 * o `nivelesInstitucion` para rol 5). Retorna `null` si no tiene niveles explícitos.
 */
export const getUserInstitutionLevels = (userData: any): NivelEducativoId[] | null => {
  if (!userData) return null;
  const rol = Number(userData?.rol ?? userData?.perfil?.rol);
  const raw =
    rol === ROLES.ESPECIALISTA_REGIONAL
      ? userData?.nivelesInstitucion ?? userData?.nivelDeInstitucion
      : userData?.nivelDeInstitucion ?? userData?.nivelesInstitucion;

  if (raw === undefined || raw === null) return null;
  const arr = Array.isArray(raw) ? raw : [raw];
  const valid = arr
    .map((n) => Number(n))
    .filter((n): n is NivelEducativoId => n === 0 || n === 1 || n === 2);

  return valid.length > 0 ? Array.from(new Set(valid)) : null;
};

/**
 * Calcula los niveles educativos permitidos en Matriz de Resultados para un rol y sus niveles asignados.
 * - Rol 4 (Admin): retorna `null` (acceso irrestricto a todos los niveles y grados).
 * - Roles 1 y 5: retorna la intersección entre los niveles habilitados en configuración y la jurisdicción del usuario.
 */
export const getAllowedMatrizNiveles = (
  rol: number | string | undefined | null,
  accesoRoles: MatrizAccesoRolesConfig,
  userNiveles?: NivelEducativoId[] | null
): NivelEducativoId[] | null => {
  const numericRol = Number(rol);
  if (numericRol === ROLES.ADMIN) return null;

  let roleEnabled = false;
  let nivelesConfig: MatrizNivelesConfig | undefined;

  if (numericRol === ROLES.ESPECIALISTA) {
    roleEnabled = Boolean(accesoRoles.especialistaUgel);
    nivelesConfig = accesoRoles.nivelesEspecialistaUgel;
  } else if (numericRol === ROLES.ESPECIALISTA_REGIONAL) {
    roleEnabled = Boolean(accesoRoles.especialistaRegional);
    nivelesConfig = accesoRoles.nivelesEspecialistaRegional;
  } else {
    return [];
  }

  if (!roleEnabled) return [];

  const configMap = nivelesConfig || DEFAULT_MATRIZ_NIVELES;
  const enabledInConfig = NIVELES_EDUCATIVOS_MATRIZ.map((n) => n.id).filter(
    (id) => Boolean(configMap[id])
  );

  if (userNiveles && userNiveles.length > 0) {
    return enabledInConfig.filter((id) => userNiveles.includes(id));
  }

  return enabledInConfig;
};

/**
 * Calcula los IDs de grado permitidos según los niveles habilitados para el usuario.
 * Retorna `null` cuando no hay restricción (Admin rol 4).
 */
export const getAllowedMatrizGradoIds = (
  rol: number | string | undefined | null,
  accesoRoles: MatrizAccesoRolesConfig,
  userNiveles?: NivelEducativoId[] | null
): number[] | null => {
  const allowedNiveles = getAllowedMatrizNiveles(rol, accesoRoles, userNiveles);
  if (allowedNiveles === null) return null;

  return gradosDeColegio
    .filter((g) => allowedNiveles.includes(g.nivel as NivelEducativoId))
    .map((g) => g.id);
};

/**
 * Determina si un rol tiene permiso general para ingresar a Matriz de Resultados
 * (requiere el switch de rol activo y al menos un nivel habilitado).
 */
export const canRoleAccessMatriz = (
  rol: number | string | undefined | null,
  accesoRoles: MatrizAccesoRolesConfig
): boolean => {
  const allowed = getAllowedMatrizNiveles(rol, accesoRoles, null);
  return allowed === null || allowed.length > 0;
};

/**
 * Determina si un usuario específico puede ingresar a Matriz de Resultados
 * considerando tanto su rol, los niveles habilitados globalmente y su jurisdicción de nivel.
 */
export const canUserAccessMatriz = (
  rol: number | string | undefined | null,
  accesoRoles: MatrizAccesoRolesConfig,
  userNiveles?: NivelEducativoId[] | null
): boolean => {
  const allowed = getAllowedMatrizNiveles(rol, accesoRoles, userNiveles);
  return allowed === null || allowed.length > 0;
};

/**
 * Devuelve el ID de UGEL al que debe restringirse la consulta de datos de la matriz.
 * Para Especialista UGEL (rol 1) devuelve su `region` numérica; para roles 4 y 5 devuelve null (todas las UGELs).
 */
export const getMatrizScopeUgelId = (
  rol: number | string | undefined | null,
  region: number | string | undefined | null
): number | null => {
  if (Number(rol) !== ROLES.ESPECIALISTA) return null;
  if (region === undefined || region === null || String(region).trim() === '') return -1;
  const parsed = Number(region);
  return Number.isNaN(parsed) ? -1 : parsed;
};

/**
 * Hook para leer y administrar en tiempo real los permisos globales por rol y nivel educativo
 * para acceder a la Matriz de Resultados desde `configuraciones/matriz_resultados`.
 */
export const useMatrizAccesoConfig = () => {
  const { currentUserData } = useGlobalContext();
  const [accesoRoles, setAccesoRoles] = useState<MatrizAccesoRolesConfig>(DEFAULT_MATRIZ_ACCESO_ROLES);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    const configDocRef = doc(db, CONFIG_DOC_COLLECTION, CONFIG_DOC_ID);

    const unsubscribe = onSnapshot(
      configDocRef,
      (docSnap) => {
        if (!isMounted) return;
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data?.accesoRoles && typeof data.accesoRoles === 'object') {
            setAccesoRoles({
              especialistaUgel:
                data.accesoRoles.especialistaUgel !== undefined
                  ? Boolean(data.accesoRoles.especialistaUgel)
                  : DEFAULT_MATRIZ_ACCESO_ROLES.especialistaUgel,
              especialistaRegional:
                data.accesoRoles.especialistaRegional !== undefined
                  ? Boolean(data.accesoRoles.especialistaRegional)
                  : DEFAULT_MATRIZ_ACCESO_ROLES.especialistaRegional,
              nivelesEspecialistaUgel: normalizeNivelesConfig(
                data.accesoRoles.nivelesEspecialistaUgel
              ),
              nivelesEspecialistaRegional: normalizeNivelesConfig(
                data.accesoRoles.nivelesEspecialistaRegional
              ),
            });
          } else {
            setAccesoRoles(DEFAULT_MATRIZ_ACCESO_ROLES);
          }
        } else {
          setAccesoRoles(DEFAULT_MATRIZ_ACCESO_ROLES);
        }
        setLoading(false);
      },
      (error) => {
        console.error('Error al escuchar permisos de Matriz de Resultados:', error);
        if (isMounted) setLoading(false);
      }
    );

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  const saveAccesoRol = useCallback(
    async (rolKey: MatrizAccesoRolKey, enabled: boolean): Promise<boolean> => {
      setIsSaving(true);
      const previous = accesoRoles;
      const nextState: MatrizAccesoRolesConfig = {
        ...accesoRoles,
        [rolKey]: enabled,
      };
      setAccesoRoles(nextState);

      try {
        const configDocRef = doc(db, CONFIG_DOC_COLLECTION, CONFIG_DOC_ID);
        await setDoc(
          configDocRef,
          {
            accesoRoles: {
              [rolKey]: enabled,
            },
            accesoUpdatedAt: new Date().toISOString(),
            accesoUpdatedBy: currentUserData?.dni || 'admin',
          },
          { merge: true }
        );

        const roleLabel =
          rolKey === 'especialistaUgel' ? 'Especialista UGEL' : 'Especialista Regional';
        toast.success(
          `Acceso a Matriz de Resultados para ${roleLabel} ${enabled ? 'habilitado' : 'deshabilitado'}.`
        );
        return true;
      } catch (error: any) {
        console.error('Error al guardar permisos de Matriz de Resultados:', error);
        toast.error(`Error al guardar permisos: ${error?.message || 'Error desconocido'}`);
        setAccesoRoles(previous);
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [accesoRoles, currentUserData?.dni]
  );

  const saveAccesoNivelRol = useCallback(
    async (
      rolKey: MatrizAccesoRolKey,
      nivelId: NivelEducativoId,
      enabled: boolean
    ): Promise<boolean> => {
      setIsSaving(true);
      const previous = accesoRoles;
      const nivelesField =
        rolKey === 'especialistaUgel'
          ? 'nivelesEspecialistaUgel'
          : 'nivelesEspecialistaRegional';

      const nextNiveles: MatrizNivelesConfig = {
        ...accesoRoles[nivelesField],
        [nivelId]: enabled,
      };

      setAccesoRoles({
        ...accesoRoles,
        [nivelesField]: nextNiveles,
      });

      try {
        const configDocRef = doc(db, CONFIG_DOC_COLLECTION, CONFIG_DOC_ID);
        await setDoc(
          configDocRef,
          {
            accesoRoles: {
              [nivelesField]: {
                [String(nivelId)]: enabled,
              },
            },
            accesoUpdatedAt: new Date().toISOString(),
            accesoUpdatedBy: currentUserData?.dni || 'admin',
          },
          { merge: true }
        );

        const roleLabel =
          rolKey === 'especialistaUgel' ? 'Especialista UGEL' : 'Especialista Regional';
        const nivelLabel =
          NIVELES_EDUCATIVOS_MATRIZ.find((n) => n.id === nivelId)?.label || `Nivel ${nivelId}`;
        toast.success(
          `Nivel ${nivelLabel} para ${roleLabel} ${enabled ? 'habilitado' : 'deshabilitado'}.`
        );
        return true;
      } catch (error: any) {
        console.error('Error al guardar nivel de Matriz de Resultados:', error);
        toast.error(`Error al guardar nivel: ${error?.message || 'Error desconocido'}`);
        setAccesoRoles(previous);
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [accesoRoles, currentUserData?.dni]
  );

  return {
    accesoRoles,
    loading,
    isSaving,
    saveAccesoRol,
    saveAccesoNivelRol,
  };
};

export default useMatrizAccesoConfig;
