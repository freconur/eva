/**
 * Configuración centralizada de orden de menús y submenús del Sidebar por rol y sección.
 * Mantiene el orden por defecto como respaldo para elementos nuevos o no ordenados aún.
 */

import { SidebarLabelKey } from './sidebarLabelsConfig';
import { CustomSidebarItem } from './customSidebarConfig';

export type SidebarOrderScopeKey =
  | 'admin_principal'
  | 'admin_perfiles'
  | 'director_principal'
  | 'director_gestion'
  | 'docente_principal'
  | 'docente_gestion'
  | 'especialista_principal'
  | 'especialista_gestion'
  | `sub:${string}`;

export type SidebarOrderMap = Record<string, string[]>;
export type SidebarPlacementsMap = Record<string, string>;

export const DEFAULT_SIDEBAR_ORDER: Record<string, string[]> = {
  // === ADMINISTRADOR ===
  admin_principal: [
    'admin_inicio',
    'admin_miCuenta',
    'admin_gestionEstrategica',
    'admin_gestionUsuarios',
    'admin_configuracion',
    'admin_pizarra',
    'admin_costos',
  ],
  admin_perfiles: [
    'admin_especialistaRegional',
    'admin_especialistas',
    'admin_directores',
    'admin_docentes',
    'admin_estudiantes',
  ],
  'sub:admin_costos': ['admin_matrizCostos', 'admin_estimacionCostos'],
  'sub:admin_especialistaRegional': ['admin_especialistaRegional_crearUsuario'],
  'sub:admin_especialistas': [
    'admin_especialistas_crearUsuario',
    'admin_especialistas_seguimiento',
    'admin_especialistas_cobertura',
    'admin_especialistas_autorreporte',
  ],
  'sub:admin_directores': [
    'admin_directores_crearUsuario',
    'admin_directores_seguimiento',
    'admin_directores_cobertura',
    'admin_directores_autorreporte',
  ],
  'sub:admin_docentes': [
    'admin_docentes_usuarios',
    'admin_docentes_seguimiento',
    'admin_docentes_cobertura',
    'admin_docentes_autorreporte',
  ],
  'sub:admin_estudiantes': ['admin_estudiantes_seguimiento', 'admin_estudiantes_matriz'],

  // === DIRECTORES ===
  director_principal: ['director_inicio', 'director_miCuenta', 'director_gestionEstrategica'],
  director_gestion: ['director_estudiantes', 'director_docentes'],
  'sub:director_estudiantes': [
    'director_estudiantes_nomina',
    'director_estudiantes_seguimiento',
  ],
  'sub:director_docentes': [
    'director_docentes_mediacion',
    'director_docentes_crearUsuario',
    'director_docentes_cobertura',
    'director_docentes_reporte',
  ],

  // === DOCENTES ===
  docente_principal: ['docente_inicio', 'docente_miCuenta'],
  docente_gestion: [
    'docente_gestionEstrategica',
    'docente_seguimiento',
    'docente_estudiantes',
  ],

  // === ESPECIALISTAS ===
  especialista_principal: ['especialista_inicio', 'especialista_miCuenta', 'especialista_gestionEstrategica'],
  especialista_gestion: [
    'especialista_directivos',
    'especialista_docentes',
    'especialista_estudiantes',
  ],
  'sub:especialista_directivos': [
    'especialista_directivos_seguimiento',
    'especialista_directivos_cobertura',
    'especialista_directivos_crear',
  ],
  'sub:especialista_docentes': [
    'especialista_docentes_usuarios',
    'especialista_autorreporte',
  ],
  'sub:especialista_estudiantes': [
    'especialista_estudiantes_seguimiento',
    'especialista_estudiantes_matriz',
  ],
};

/**
 * Ordena una lista de elementos según un arreglo de IDs guardado (`savedIds`),
 * preservando al final cualquier elemento nuevo que no figure aún en `savedIds`.
 */
export function sortItemsByOrder<T extends { id: string }>(
  items: T[],
  savedIds?: string[],
  fallbackIds?: string[]
): T[] {
  if (items.length <= 1) return items;

  const effectiveOrder =
    Array.isArray(savedIds) && savedIds.length > 0
      ? savedIds
      : Array.isArray(fallbackIds)
      ? fallbackIds
      : [];

  if (effectiveOrder.length === 0) return items;

  const orderIndex = new Map<string, number>();
  effectiveOrder.forEach((id, idx) => {
    if (!orderIndex.has(id)) {
      orderIndex.set(id, idx);
    }
  });

  return items
    .map((item, originalIdx) => ({ item, originalIdx }))
    .sort((a, b) => {
      const idxA = orderIndex.get(a.item.id);
      const idxB = orderIndex.get(b.item.id);
      if (idxA !== undefined && idxB !== undefined) return idxA - idxB;
      if (idxA !== undefined) return -1;
      if (idxB !== undefined) return 1;
      return a.originalIdx - b.originalIdx;
    })
    .map((entry) => entry.item);
}

/**
 * Normaliza un mapa de orden arbitrario proveniente de Firestore o localStorage.
 */
export function normalizeSidebarOrder(raw: unknown): SidebarOrderMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: SidebarOrderMap = {};
  for (const [scopeKey, val] of Object.entries(raw as Record<string, unknown>)) {
    if (Array.isArray(val)) {
      const cleanIds = val
        .map((id) => String(id || '').trim())
        .filter(Boolean);
      if (cleanIds.length > 0) {
        result[scopeKey] = Array.from(new Set(cleanIds));
      }
    }
  }
  return result;
}

export type SidebarConfigurableRole = 'admin' | 'director' | 'docente' | 'especialista';

export interface SidebarTreeNode {
  key: SidebarLabelKey;
  childrenKeys?: SidebarLabelKey[];
}

export interface SidebarSectionDef {
  scopeKey: string;
  sectionLabelKey: SidebarLabelKey;
  sectionDefaultLabel: string;
  includeCustomRoot?: boolean;
  items: SidebarTreeNode[];
}

export const SIDEBAR_SECTIONS_BY_ROLE: Record<SidebarConfigurableRole, SidebarSectionDef[]> = {
  admin: [
    {
      scopeKey: 'admin_principal',
      sectionLabelKey: 'admin_seccionPrincipal',
      sectionDefaultLabel: 'Principal',
      items: [
        { key: 'admin_inicio' },
        { key: 'admin_miCuenta' },
        { key: 'admin_gestionEstrategica' },
        { key: 'admin_gestionUsuarios' },
        { key: 'admin_configuracion' },
        { key: 'admin_pizarra' },
        {
          key: 'admin_costos',
          childrenKeys: ['admin_matrizCostos', 'admin_estimacionCostos'],
        },
      ],
    },
    {
      scopeKey: 'admin_perfiles',
      sectionLabelKey: 'admin_perfiles',
      sectionDefaultLabel: 'Perfiles',
      includeCustomRoot: true,
      items: [
        {
          key: 'admin_especialistaRegional',
          childrenKeys: ['admin_especialistaRegional_crearUsuario'],
        },
        {
          key: 'admin_especialistas',
          childrenKeys: [
            'admin_especialistas_crearUsuario',
            'admin_especialistas_seguimiento',
            'admin_especialistas_cobertura',
            'admin_especialistas_autorreporte',
          ],
        },
        {
          key: 'admin_directores',
          childrenKeys: [
            'admin_directores_crearUsuario',
            'admin_directores_seguimiento',
            'admin_directores_cobertura',
            'admin_directores_autorreporte',
          ],
        },
        {
          key: 'admin_docentes',
          childrenKeys: [
            'admin_docentes_usuarios',
            'admin_docentes_seguimiento',
            'admin_docentes_cobertura',
            'admin_docentes_autorreporte',
          ],
        },
        {
          key: 'admin_estudiantes',
          childrenKeys: ['admin_estudiantes_seguimiento', 'admin_estudiantes_matriz'],
        },
      ],
    },
  ],
  director: [
    {
      scopeKey: 'director_principal',
      sectionLabelKey: 'director_seccionPrincipal',
      sectionDefaultLabel: 'Principal',
      items: [
        { key: 'director_inicio' },
        { key: 'director_miCuenta' },
        { key: 'director_gestionEstrategica' },
      ],
    },
    {
      scopeKey: 'director_gestion',
      sectionLabelKey: 'director_seccionGestion',
      sectionDefaultLabel: 'Gestión',
      includeCustomRoot: true,
      items: [
        {
          key: 'director_estudiantes',
          childrenKeys: ['director_estudiantes_nomina', 'director_estudiantes_seguimiento'],
        },
        {
          key: 'director_docentes',
          childrenKeys: [
            'director_docentes_mediacion',
            'director_docentes_crearUsuario',
            'director_docentes_cobertura',
            'director_docentes_reporte',
          ],
        },
      ],
    },
  ],
  docente: [
    {
      scopeKey: 'docente_principal',
      sectionLabelKey: 'docente_seccionPrincipal',
      sectionDefaultLabel: 'Principal',
      items: [{ key: 'docente_inicio' }, { key: 'docente_miCuenta' }],
    },
    {
      scopeKey: 'docente_gestion',
      sectionLabelKey: 'docente_seccionGestion',
      sectionDefaultLabel: 'Gestión',
      includeCustomRoot: true,
      items: [
        { key: 'docente_gestionEstrategica' },
        { key: 'docente_seguimiento', childrenKeys: [] },
        { key: 'docente_estudiantes', childrenKeys: [] },
      ],
    },
  ],
  especialista: [
    {
      scopeKey: 'especialista_principal',
      sectionLabelKey: 'especialista_seccionPrincipal',
      sectionDefaultLabel: 'Principal',
      items: [
        { key: 'especialista_inicio' },
        { key: 'especialista_miCuenta' },
        { key: 'especialista_gestionEstrategica' },
      ],
    },
    {
      scopeKey: 'especialista_gestion',
      sectionLabelKey: 'especialista_seccionGestion',
      sectionDefaultLabel: 'Gestión',
      includeCustomRoot: true,
      items: [
        {
          key: 'especialista_directivos',
          childrenKeys: [
            'especialista_directivos_seguimiento',
            'especialista_directivos_cobertura',
            'especialista_directivos_crear',
          ],
        },
        {
          key: 'especialista_docentes',
          childrenKeys: ['especialista_docentes_usuarios', 'especialista_autorreporte'],
        },
        {
          key: 'especialista_estudiantes',
          childrenKeys: ['especialista_estudiantes_seguimiento', 'especialista_estudiantes_matriz'],
        },
      ],
    },
  ],
};

export function getScopeKeysForRole(role: SidebarConfigurableRole): string[] {
  const sections = SIDEBAR_SECTIONS_BY_ROLE[role] || [];
  const keys: string[] = [];
  sections.forEach((sec) => {
    keys.push(sec.scopeKey);
    sec.items.forEach((item) => {
      if (item.childrenKeys) {
        keys.push(`sub:${item.key}`);
      }
    });
  });
  return keys;
}

export function normalizeSidebarPlacements(raw: unknown): SidebarPlacementsMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: SidebarPlacementsMap = {};
  for (const [itemId, scope] of Object.entries(raw as Record<string, unknown>)) {
    const cleanId = String(itemId || '').trim();
    const cleanScope = String(scope || '').trim();
    if (cleanId && cleanScope) {
      result[cleanId] = cleanScope;
    }
  }
  return result;
}

/**
 * Devuelve todos los scopeKeys válidos (secciones raíz + submenús) para un rol,
 * incluyendo contenedores de menús personalizados de nivel raíz.
 */
export function getAllValidScopesForRole(
  role: SidebarConfigurableRole,
  customItems: CustomSidebarItem[] = []
): string[] {
  const baseScopes = getScopeKeysForRole(role);
  const customParentScopes = customItems
    .filter((c) => !c.parentId && (c.role === role || c.role === 'all'))
    .map((c) => `sub:${c.id}`);
  return Array.from(new Set([...baseScopes, ...customParentScopes]));
}

/**
 * Determina el scope por defecto de un ítem del sistema o personalizado dentro de un rol.
 */
export function getDefaultPlacementScope(
  role: SidebarConfigurableRole,
  itemId: string,
  customItems: CustomSidebarItem[] = []
): string | null {
  const sections = SIDEBAR_SECTIONS_BY_ROLE[role] || [];
  for (const sec of sections) {
    for (const node of sec.items) {
      if (String(node.key) === itemId) {
        return sec.scopeKey;
      }
      if (node.childrenKeys?.some((ck) => String(ck) === itemId)) {
        return `sub:${node.key}`;
      }
    }
  }

  const customItem = customItems.find((c) => c.id === itemId);
  if (customItem) {
    if (customItem.parentId) {
      return `sub:${customItem.parentId}`;
    }
    const customSection = sections.find((s) => s.includeCustomRoot) || sections[sections.length - 1];
    return customSection ? customSection.scopeKey : null;
  }

  return null;
}

/**
 * Devuelve el scope efectivo donde debe mostrarse un ítem, validando que pertenezca al rol.
 */
export function getEffectivePlacementScope(
  role: SidebarConfigurableRole,
  itemId: string,
  placements: SidebarPlacementsMap = {},
  customItems: CustomSidebarItem[] = []
): string | null {
  const defaultScope = getDefaultPlacementScope(role, itemId, customItems);
  const override = placements[itemId];
  if (!override) return defaultScope;

  const validScopes = getAllValidScopesForRole(role, customItems);
  if (validScopes.includes(override) && override !== `sub:${itemId}`) {
    return override;
  }
  return defaultScope;
}

export interface ResolvedScopeItem {
  id: string;
  kind: 'system' | 'custom';
  key?: SidebarLabelKey;
  customItem?: CustomSidebarItem;
  isDefaultGroup?: boolean;
}

/**
 * Resuelve y ordena todos los elementos (nativos + personalizados) que pertenecen
 * actualmente a un `scopeKey` (sección raíz o `sub:<parentId>`).
 */
export function getResolvedItemsForScope(
  role: SidebarConfigurableRole,
  scopeKey: string,
  options: {
    customItems?: CustomSidebarItem[];
    sidebarOrder?: SidebarOrderMap;
    sidebarPlacements?: SidebarPlacementsMap;
  } = {}
): ResolvedScopeItem[] {
  const { customItems = [], sidebarOrder = {}, sidebarPlacements = {} } = options;
  const sections = SIDEBAR_SECTIONS_BY_ROLE[role] || [];
  const candidates: ResolvedScopeItem[] = [];
  const seenIds = new Set<string>();

  for (const sec of sections) {
    for (const node of sec.items) {
      const nodeId = String(node.key);
      if (!seenIds.has(nodeId)) {
        const effScope = getEffectivePlacementScope(role, nodeId, sidebarPlacements, customItems);
        if (effScope === scopeKey) {
          seenIds.add(nodeId);
          candidates.push({
            id: nodeId,
            kind: 'system',
            key: node.key,
            isDefaultGroup: Boolean(node.childrenKeys),
          });
        }
      }

      if (node.childrenKeys) {
        for (const ck of node.childrenKeys) {
          const ckId = String(ck);
          if (!seenIds.has(ckId)) {
            const effScope = getEffectivePlacementScope(role, ckId, sidebarPlacements, customItems);
            if (effScope === scopeKey) {
              seenIds.add(ckId);
              candidates.push({
                id: ckId,
                kind: 'system',
                key: ck,
              });
            }
          }
        }
      }
    }
  }

  for (const cItem of customItems) {
    if (!(cItem.role === role || cItem.role === 'all')) continue;
    if (seenIds.has(cItem.id)) continue;
    const effScope = getEffectivePlacementScope(role, cItem.id, sidebarPlacements, customItems);
    if (effScope === scopeKey) {
      seenIds.add(cItem.id);
      candidates.push({
        id: cItem.id,
        kind: 'custom',
        customItem: cItem,
      });
    }
  }

  const sorted = sortItemsByOrder(
    candidates,
    sidebarOrder[scopeKey],
    DEFAULT_SIDEBAR_ORDER[scopeKey]
  );

  // Garantiza que el acceso "Inicio" siempre quede inmediatamente arriba de "Mi cuenta"
  // incluso cuando Firestore o localStorage tengan un sidebarOrder previo sin este ítem.
  const inicioId = `${role}_inicio`;
  const miCuentaId = `${role}_miCuenta`;
  const inicioIdx = sorted.findIndex((i) => i.id === inicioId);
  if (inicioIdx !== -1) {
    const miCuentaIdx = sorted.findIndex((i) => i.id === miCuentaId);
    if (miCuentaIdx !== -1) {
      if (inicioIdx !== miCuentaIdx - 1) {
        const [inicioItem] = sorted.splice(inicioIdx, 1);
        const nextMiCuentaIdx = sorted.findIndex((i) => i.id === miCuentaId);
        sorted.splice(nextMiCuentaIdx, 0, inicioItem);
      }
    } else if (inicioIdx !== 0) {
      const [inicioItem] = sorted.splice(inicioIdx, 1);
      sorted.unshift(inicioItem);
    }
  }

  return sorted;
}

/**
 * Verifica si un ítem contiene submenús actualmente (no debe anidarse dentro de otro submenú).
 */
export function itemHasActiveChildren(
  role: SidebarConfigurableRole,
  itemId: string,
  options: {
    customItems?: CustomSidebarItem[];
    sidebarOrder?: SidebarOrderMap;
    sidebarPlacements?: SidebarPlacementsMap;
  } = {}
): boolean {
  const children = getResolvedItemsForScope(role, `sub:${itemId}`, options);
  return children.length > 0;
}

/**
 * Valida si un ítem puede moverse a `targetScopeKey` dentro del rol.
 */
export function canMoveItemToScope(
  role: SidebarConfigurableRole,
  itemId: string,
  targetScopeKey: string,
  options: {
    customItems?: CustomSidebarItem[];
    sidebarOrder?: SidebarOrderMap;
    sidebarPlacements?: SidebarPlacementsMap;
  } = {}
): boolean {
  const validScopes = getAllValidScopesForRole(role, options.customItems);
  if (!validScopes.includes(targetScopeKey)) return false;
  if (targetScopeKey === `sub:${itemId}`) return false;

  // Si el ítem es un contenedor con submenús activos, solo puede moverse entre secciones raíz
  if (targetScopeKey.startsWith('sub:') && itemHasActiveChildren(role, itemId, options)) {
    return false;
  }
  return true;
}

/**
 * Mueve un ítem (sistema o personalizado) de su scope actual a `targetScopeKey`
 * en `targetIndex` (o al final si se omite), retornando los nuevos mapas de orden y ubicación.
 */
export function moveItemToScope(params: {
  role: SidebarConfigurableRole;
  itemId: string;
  targetScopeKey: string;
  targetIndex?: number;
  customItems?: CustomSidebarItem[];
  sidebarOrder?: SidebarOrderMap;
  sidebarPlacements?: SidebarPlacementsMap;
}): {
  nextOrder: SidebarOrderMap;
  nextPlacements: SidebarPlacementsMap;
  moved: boolean;
} {
  const {
    role,
    itemId,
    targetScopeKey,
    targetIndex,
    customItems = [],
    sidebarOrder = {},
    sidebarPlacements = {},
  } = params;

  const opts = { customItems, sidebarOrder, sidebarPlacements };
  if (!canMoveItemToScope(role, itemId, targetScopeKey, opts)) {
    return { nextOrder: sidebarOrder, nextPlacements: sidebarPlacements, moved: false };
  }

  const currentScope = getEffectivePlacementScope(role, itemId, sidebarPlacements, customItems);
  if (!currentScope) {
    return { nextOrder: sidebarOrder, nextPlacements: sidebarPlacements, moved: false };
  }

  const nextOrder: SidebarOrderMap = { ...sidebarOrder };
  const nextPlacements: SidebarPlacementsMap = { ...sidebarPlacements };

  // Obtener listas actuales ordenadas para no perder el orden relativo de los hermanos
  const sourceIds = getResolvedItemsForScope(role, currentScope, opts).map((i) => i.id);

  if (currentScope === targetScopeKey) {
    const oldIdx = sourceIds.indexOf(itemId);
    if (oldIdx === -1) return { nextOrder, nextPlacements, moved: false };
    const nextIds = [...sourceIds];
    nextIds.splice(oldIdx, 1);
    const boundedIdx =
      targetIndex !== undefined
        ? Math.max(0, Math.min(targetIndex, nextIds.length))
        : nextIds.length;
    nextIds.splice(boundedIdx, 0, itemId);
    nextOrder[currentScope] = nextIds;
    return { nextOrder, nextPlacements, moved: true };
  }

  const targetIds = getResolvedItemsForScope(role, targetScopeKey, opts)
    .map((i) => i.id)
    .filter((id) => id !== itemId);

  nextOrder[currentScope] = sourceIds.filter((id) => id !== itemId);

  const boundedIdx =
    targetIndex !== undefined
      ? Math.max(0, Math.min(targetIndex, targetIds.length))
      : targetIds.length;
  targetIds.splice(boundedIdx, 0, itemId);
  nextOrder[targetScopeKey] = targetIds;

  const defaultScope = getDefaultPlacementScope(role, itemId, customItems);
  if (defaultScope === targetScopeKey) {
    delete nextPlacements[itemId];
  } else {
    nextPlacements[itemId] = targetScopeKey;
  }

  return { nextOrder, nextPlacements, moved: true };
}
