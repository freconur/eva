import {
  EVALUACIONES_CACHE_KEY,
  EVALUACIONES_SENTINEL_KEY,
  formatSentinelVersion,
  isLocalSentinelMutation,
  mergeEvaluacionIntoList,
  readCatalogCache,
  readEvaluacionesCache,
  registerLocalSentinelMutation,
  removeEvaluacionFromList,
  writeCatalogCache,
  writeEvaluacionesCache,
} from '../evaluacionesCache'

describe('evaluacionesCache', () => {
  beforeEach(() => {
    window.localStorage.clear()
  })

  it('formatea versiones del centinela para Timestamp, objeto plano y valores vacíos', () => {
    expect(formatSentinelVersion(null)).toBe('')
    expect(formatSentinelVersion({ toMillis: () => 1700000123456 })).toBe('1700000123456')
    expect(formatSentinelVersion({ seconds: 1700000, nanoseconds: 500 })).toBe('1700000_500')
    expect(formatSentinelVersion('abc')).toBe('abc')
  })

  it('lee y escribe evaluaciones y centinela en localStorage', () => {
    const sample = [{ id: 'eva-1', nombre: 'Prueba', mesDelExamen: '3', añoDelExamen: '2026' }]
    writeEvaluacionesCache(sample as any, '1700000_1')

    const { evaluaciones, sentinel } = readEvaluacionesCache()
    expect(evaluaciones).toEqual(sample)
    expect(sentinel).toBe('1700000_1')
    expect(window.localStorage.getItem(EVALUACIONES_CACHE_KEY)).toBeTruthy()
    expect(window.localStorage.getItem(EVALUACIONES_SENTINEL_KEY)).toBe('1700000_1')
  })

  it('mergeEvaluacionIntoList combina cambios parciales conservando campos previos', () => {
    const list = [
      { id: 'eva-1', nombre: 'Old', grado: 2, categoria: 1, mesDelExamen: '2' },
      { id: 'eva-2', nombre: 'Otra', grado: 3, categoria: 4, mesDelExamen: '5' },
    ] as any[]

    const merged = mergeEvaluacionIntoList(list, {
      id: 'eva-1',
      nombre: 'Nuevo Nombre',
      categoria: 7,
      mesDelExamen: '10',
    } as any)

    expect(merged[0]).toEqual({
      id: 'eva-1',
      nombre: 'Nuevo Nombre',
      grado: 2,
      categoria: 7,
      mesDelExamen: '10',
    })
    expect(merged[1]).toEqual(list[1])

    const prepended = mergeEvaluacionIntoList(merged, { id: 'eva-3', nombre: 'Nueva' } as any)
    expect(prepended).toHaveLength(3)
    expect(prepended[0].id).toBe('eva-3')
  })

  it('removeEvaluacionFromList elimina la evaluación por id', () => {
    const list = [{ id: 'eva-1' }, { id: 'eva-2' }] as any[]
    expect(removeEvaluacionFromList(list, 'eva-1')).toEqual([{ id: 'eva-2' }])
  })

  it('registra y detecta mutaciones locales del centinela', () => {
    const id = registerLocalSentinelMutation()
    expect(isLocalSentinelMutation(id)).toBe(true)
    expect(isLocalSentinelMutation('external_tab_xyz')).toBe(false)
    expect(isLocalSentinelMutation(undefined)).toBe(false)
  })

  it('respeta el TTL en readCatalogCache y writeCatalogCache', () => {
    writeCatalogCache('test_catalog', [{ id: 1, name: 'Cat' }])
    expect(readCatalogCache('test_catalog', 60_000)).toEqual([{ id: 1, name: 'Cat' }])
    expect(readCatalogCache('test_catalog', -1)).toBeNull()
  })
})
