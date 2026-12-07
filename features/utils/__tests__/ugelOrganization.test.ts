import {
  computeAvailableUgels,
  groupEvaluacionesByUgel,
  matchesUgelFilter,
} from '../ugelOrganization'

describe('ugelOrganization', () => {
  const sampleEvaluaciones = [
    { id: 'eva-gen-1', nombre: 'General 1', ugels: [] },
    { id: 'eva-gen-2', nombre: 'General 2' },
    { id: 'eva-puno', nombre: 'Solo Puno', ugels: [1] },
    { id: 'eva-san-roman', nombre: 'Solo San Román', ugels: [2] },
    { id: 'eva-multi', nombre: 'Puno y San Román', ugels: [2, 1] },
  ]

  it('filtra correctamente según all, general, especificas o una UGEL específica', () => {
    expect(sampleEvaluaciones.filter((e) => matchesUgelFilter(e, 'all'))).toHaveLength(5)
    expect(sampleEvaluaciones.filter((e) => matchesUgelFilter(e, 'general')).map((e) => e.id)).toEqual([
      'eva-gen-1',
      'eva-gen-2',
    ])
    expect(sampleEvaluaciones.filter((e) => matchesUgelFilter(e, 'especificas')).map((e) => e.id)).toEqual([
      'eva-puno',
      'eva-san-roman',
      'eva-multi',
    ])
    expect(sampleEvaluaciones.filter((e) => matchesUgelFilter(e, '2')).map((e) => e.id)).toEqual([
      'eva-san-roman',
      'eva-multi',
    ])
    expect(sampleEvaluaciones.filter((e) => matchesUgelFilter(e, '1')).map((e) => e.id)).toEqual([
      'eva-puno',
      'eva-multi',
    ])
  })

  it('calcula contadores de alcances y UGELs disponibles', () => {
    const summary = computeAvailableUgels(sampleEvaluaciones)
    expect(summary.generalCount).toBe(2)
    expect(summary.specificCount).toBe(3)
    expect(summary.ugels).toEqual([
      { id: '1', name: 'PUNO', count: 2 },
      { id: '2', name: 'SAN ROMÁN', count: 2 },
    ])
  })

  it('agrupa evaluaciones colocando generales primero y luego grupos específicos ordenados', () => {
    const groups = groupEvaluacionesByUgel(sampleEvaluaciones)
    expect(groups.map((g) => ({ key: g.key, title: g.title, count: g.evaluaciones.length }))).toEqual([
      { key: 'general', title: 'TODAS LAS UGELS (GENERALES)', count: 2 },
      { key: '1', title: 'PUNO', count: 1 },
      { key: '2', title: 'SAN ROMÁN', count: 1 },
      { key: '1,2', title: 'PUNO, SAN ROMÁN', count: 1 },
    ])
  })
})
