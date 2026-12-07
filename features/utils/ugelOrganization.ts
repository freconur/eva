import { getUgelsTexto, regionTexto } from '@/fuctions/regiones'

export type UgelFilterValue = 'all' | 'general' | 'especificas' | string

export interface AvailableUgelItem {
  id: string
  name: string
  count: number
}

export interface AvailableUgelsSummary {
  generalCount: number
  specificCount: number
  ugels: AvailableUgelItem[]
}

export interface UgelEvaluacionGroup<T = any> {
  key: string
  title: string
  isGeneral: boolean
  ugels: number[]
  evaluaciones: T[]
}

/**
 * Normaliza los códigos numéricos de UGEL asociados a una evaluación.
 */
export function getNormalizedEvaUgels(eva: any): number[] {
  if (!Array.isArray(eva?.ugels) || eva.ugels.length === 0) {
    return []
  }
  const unique = new Set<number>()
  eva.ugels.forEach((u: any) => {
    const num = Number(u)
    if (!isNaN(num) && num > 0) {
      unique.add(num)
    }
  })
  return Array.from(unique).sort((a, b) => a - b)
}

/**
 * Evalúa si una evaluación cumple con el filtro de alcance/UGEL seleccionado.
 */
export function matchesUgelFilter(eva: any, selectedUgel: UgelFilterValue): boolean {
  if (!selectedUgel || selectedUgel === 'all') {
    return true
  }

  const evaUgels = getNormalizedEvaUgels(eva)

  if (selectedUgel === 'general') {
    return evaUgels.length === 0
  }

  if (selectedUgel === 'especificas') {
    return evaUgels.length > 0
  }

  const targetUgel = Number(selectedUgel)
  if (isNaN(targetUgel)) {
    return true
  }

  return evaUgels.includes(targetUgel)
}

/**
 * Calcula los contadores de alcance general vs específico y por cada UGEL con evaluaciones registradas.
 */
export function computeAvailableUgels(evaluaciones: any[]): AvailableUgelsSummary {
  let generalCount = 0
  let specificCount = 0
  const ugelMap = new Map<number, number>()

  evaluaciones.forEach((eva) => {
    const evaUgels = getNormalizedEvaUgels(eva)
    if (evaUgels.length === 0) {
      generalCount += 1
      return
    }

    specificCount += 1
    evaUgels.forEach((ugelId) => {
      ugelMap.set(ugelId, (ugelMap.get(ugelId) || 0) + 1)
    })
  })

  const ugels: AvailableUgelItem[] = Array.from(ugelMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([id, count]) => ({
      id: String(id),
      name: (regionTexto(id) || `UGEL ${id}`).toUpperCase(),
      count,
    }))

  return {
    generalCount,
    specificCount,
    ugels,
  }
}

/**
 * Agrupa evaluaciones por su alcance de UGEL: primero las generales ("Todas las UGELs")
 * y luego cada combinación/UGEL específica en orden alfabético.
 */
export function groupEvaluacionesByUgel<T = any>(
  evaluaciones: T[]
): UgelEvaluacionGroup<T>[] {
  const generalItems: T[] = []
  const specificGroupsMap = new Map<string, { ugels: number[]; items: T[] }>()

  evaluaciones.forEach((eva) => {
    const evaUgels = getNormalizedEvaUgels(eva)
    if (evaUgels.length === 0) {
      generalItems.push(eva)
      return
    }

    const key = evaUgels.join(',')
    const existing = specificGroupsMap.get(key)
    if (existing) {
      existing.items.push(eva)
    } else {
      specificGroupsMap.set(key, {
        ugels: evaUgels,
        items: [eva],
      })
    }
  })

  const groups: UgelEvaluacionGroup<T>[] = []

  if (generalItems.length > 0) {
    groups.push({
      key: 'general',
      title: 'TODAS LAS UGELS (GENERALES)',
      isGeneral: true,
      ugels: [],
      evaluaciones: generalItems,
    })
  }

  const specificEntries = Array.from(specificGroupsMap.entries()).map(([key, value]) => ({
    key,
    ugels: value.ugels,
    title: getUgelsTexto(value.ugels).toUpperCase(),
    evaluaciones: value.items,
  }))

  specificEntries.sort((a, b) => {
    if (a.ugels.length !== b.ugels.length) {
      return a.ugels.length - b.ugels.length
    }
    return a.title.localeCompare(b.title)
  })

  specificEntries.forEach((entry) => {
    groups.push({
      key: entry.key,
      title: entry.title,
      isGeneral: false,
      ugels: entry.ugels,
      evaluaciones: entry.evaluaciones,
    })
  })

  return groups
}
