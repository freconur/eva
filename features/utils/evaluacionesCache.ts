import { Evaluaciones } from '../types/types'

export const EVALUACIONES_CACHE_KEY = 'evaluaciones_list_cache'
export const EVALUACIONES_SENTINEL_KEY = 'evaluaciones_list_sentinel'
export const GRADOS_CACHE_KEY = 'eva_grados_cache_v1'
export const CATEGORIAS_CACHE_KEY = 'eva_categorias_cache_v1'
export const MATRIZ_CONFIG_CACHE_KEY = 'eva_matriz_config_cache_v1'

export const DEFAULT_CATALOG_TTL_MS = 12 * 60 * 60 * 1000 // 12 horas
export const MATRIZ_CONFIG_TTL_MS = 5 * 60 * 1000 // 5 minutos

const MAX_TRACKED_MUTATIONS = 30
const sessionClientId = `tab_${Math.random().toString(36).slice(2, 10)}`
let localMutationSeq = 0
const pendingLocalMutations: string[] = []

/**
 * Genera y registra un identificador único de mutación local para que el listener
 * del centinela reconozca los cambios originados en esta misma pestaña sin re-leer toda la colección.
 */
export function registerLocalSentinelMutation(): string {
  localMutationSeq += 1
  const id = `${sessionClientId}_${Date.now()}_${localMutationSeq}`
  pendingLocalMutations.push(id)
  if (pendingLocalMutations.length > MAX_TRACKED_MUTATIONS) {
    pendingLocalMutations.shift()
  }
  return id
}

export function isLocalSentinelMutation(mutationId?: string | null): boolean {
  if (!mutationId) return false
  return pendingLocalMutations.includes(mutationId)
}

/**
 * Convierte el timestamp del documento centinela en un token estable con precisión de milisegundos/nanosegundos.
 */
export function formatSentinelVersion(lastUpdate: any): string {
  if (!lastUpdate) return ''
  if (typeof lastUpdate?.toMillis === 'function') {
    return String(lastUpdate.toMillis())
  }
  if (lastUpdate?.seconds !== undefined) {
    return `${lastUpdate.seconds}_${lastUpdate.nanoseconds || 0}`
  }
  return String(lastUpdate)
}

export function readEvaluacionesCache(): {
  evaluaciones: Evaluaciones[] | null
  sentinel: string | null
} {
  if (typeof window === 'undefined') {
    return { evaluaciones: null, sentinel: null }
  }
  try {
    const rawList = window.localStorage.getItem(EVALUACIONES_CACHE_KEY)
    const sentinel = window.localStorage.getItem(EVALUACIONES_SENTINEL_KEY)
    if (!rawList) {
      return { evaluaciones: null, sentinel }
    }
    const parsed = JSON.parse(rawList)
    return {
      evaluaciones: Array.isArray(parsed) ? (parsed as Evaluaciones[]) : null,
      sentinel,
    }
  } catch (error) {
    console.warn('No se pudo leer caché local de evaluaciones:', error)
    return { evaluaciones: null, sentinel: null }
  }
}

export function writeEvaluacionesCache(
  evaluaciones: Evaluaciones[],
  sentinel?: string
): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(EVALUACIONES_CACHE_KEY, JSON.stringify(evaluaciones))
    if (sentinel !== undefined) {
      window.localStorage.setItem(EVALUACIONES_SENTINEL_KEY, sentinel)
    }
  } catch (error) {
    console.warn('No se pudo escribir caché local de evaluaciones:', error)
  }
}

export function writeEvaluacionesSentinelVersion(sentinel: string): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(EVALUACIONES_SENTINEL_KEY, sentinel)
  } catch (error) {
    console.warn('No se pudo actualizar versión de centinela en caché:', error)
  }
}

export function mergeEvaluacionIntoList(
  list: Evaluaciones[],
  updated: Partial<Evaluaciones> & { id: string }
): Evaluaciones[] {
  const index = list.findIndex((item) => item.id === updated.id)
  if (index === -1) {
    return [updated as Evaluaciones, ...list]
  }
  const next = [...list]
  next[index] = { ...next[index], ...updated }
  return next
}

export function removeEvaluacionFromList(
  list: Evaluaciones[],
  id: string
): Evaluaciones[] {
  return list.filter((item) => item.id !== id)
}

interface CatalogCachePayload<T> {
  timestamp: number
  data: T
}

export function readCatalogCache<T>(key: string, maxAgeMs: number): T | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return null
    const parsed = JSON.parse(raw) as CatalogCachePayload<T>
    if (!parsed || typeof parsed.timestamp !== 'number') return null
    if (Date.now() - parsed.timestamp > maxAgeMs) return null
    return parsed.data
  } catch {
    return null
  }
}

export function writeCatalogCache<T>(key: string, data: T): void {
  if (typeof window === 'undefined') return
  try {
    const payload: CatalogCachePayload<T> = {
      timestamp: Date.now(),
      data,
    }
    window.localStorage.setItem(key, JSON.stringify(payload))
  } catch (error) {
    console.warn(`No se pudo guardar caché ${key}:`, error)
  }
}

export const SHARED_EVALUACIONES_FILTERS_KEY = 'eva_evaluaciones_shared_filters_v1'

export interface SharedEvaluacionesFilters {
  year: string
  nivel: string
  grado: string
  categoria: string
  month: string
  search: string
}

export function readSharedEvaluacionesFilters(): SharedEvaluacionesFilters | null {
  if (typeof window === 'undefined') return null
  try {
    const raw = window.localStorage.getItem(SHARED_EVALUACIONES_FILTERS_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return {
      year: typeof parsed.year === 'string' ? parsed.year : 'all',
      nivel: typeof parsed.nivel === 'string' ? parsed.nivel : 'all',
      grado: typeof parsed.grado === 'string' ? parsed.grado : 'all',
      categoria: typeof parsed.categoria === 'string' ? parsed.categoria : 'all',
      month: typeof parsed.month === 'string' && parsed.month !== '' ? parsed.month : 'all',
      search: typeof parsed.search === 'string' ? parsed.search : '',
    }
  } catch {
    return null
  }
}

export function writeSharedEvaluacionesFilters(filters: SharedEvaluacionesFilters): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(
      SHARED_EVALUACIONES_FILTERS_KEY,
      JSON.stringify({
        year: filters.year || 'all',
        nivel: filters.nivel || 'all',
        grado: filters.grado || 'all',
        categoria: filters.categoria || 'all',
        month: filters.month && filters.month !== '' ? filters.month : 'all',
        search: filters.search || '',
      })
    )
  } catch (error) {
    console.warn('No se pudieron guardar los filtros compartidos de evaluaciones:', error)
  }
}
