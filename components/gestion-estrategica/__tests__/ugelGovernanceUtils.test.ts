import { EMPTY_ARBOL_OBJETIVOS } from '@/components/gestion-estrategica/ArbolesMatriz';
import {
  applyFodaFieldChanges,
  buildHitoColumnsWithVirtualMayo,
  buildHitoColumnsWithVirtualMonths,
  computeFodaFieldDiffs,
  formatAuditDateTime,
  formatUserFullName,
  getDraftStorageScopeKey,
  getFodaDocScopeId,
  MAYO_VIRTUAL_HITO_INDEX,
  resolveHitoDisplayMeta,
  resolveUgelName,
  stripEmptyFodaRows,
  summarizeChanges,
} from '@/components/gestion-estrategica/ugelGovernanceUtils';

describe('ugelGovernanceUtils', () => {
  it('genera IDs compartidos por UGEL para especialistas y por UGEL seleccionada para admin', () => {
    expect(
      getFodaDocScopeId({
        role: 'especialista',
        dni: '11111111',
        regionId: 2,
        campanaId: 'camp_1',
        year: 2026,
      })
    ).toBe('ugel_2_camp_1_2026');

    expect(
      getFodaDocScopeId({
        role: 'admin',
        dni: '99999999',
        filterUgel: '2',
        campanaId: 'camp_1',
        year: 2026,
      })
    ).toBe('ugel_2_camp_1_2026');

    expect(
      getFodaDocScopeId({
        role: 'admin',
        dni: '99999999',
        filterUgel: 'all',
        campanaId: 'camp_1',
        year: 2026,
      })
    ).toBe('drep_regional_camp_1_2026');

    expect(
      getFodaDocScopeId({
        role: 'director',
        dni: '22222222',
        campanaId: 'camp_1',
        year: 2026,
      })
    ).toBe('22222222_camp_1_2026');
  });

  it('aisla las claves de borrador local por usuario incluso en la misma UGEL', () => {
    const keyEsp1 = getDraftStorageScopeKey({
      role: 'especialista',
      dni: '11111111',
      regionId: 2,
      campanaId: 'camp_1',
      year: 2026,
    });
    const keyEsp2 = getDraftStorageScopeKey({
      role: 'especialista',
      dni: '22222222',
      regionId: 2,
      campanaId: 'camp_1',
      year: 2026,
    });
    expect(keyEsp1).not.toBe(keyEsp2);
    expect(keyEsp1).toContain('ugel_2_11111111');
  });

  it('calcula diferencias campo por campo y fusiona propuestas concurrentes sin sobrescribir otros campos', () => {
    const officialBase = {
      '4_1__PROMEDIO_GRADO': {
        objetivo: 'Objetivo inicial',
        fortalezas: 'Fortaleza inicial',
        oportunidades: '',
        debilidades: '',
        amenazas: '',
      },
    };

    const espAChanged = {
      '4_1__PROMEDIO_GRADO': {
        ...officialBase['4_1__PROMEDIO_GRADO'],
        objetivo: 'Objetivo actualizado por Especialista A',
      },
    };

    const espBChanged = {
      '4_1__PROMEDIO_GRADO': {
        ...officialBase['4_1__PROMEDIO_GRADO'],
        debilidades: 'Debilidad detectada por Especialista B',
        arbolObjetivos: {
          ...EMPTY_ARBOL_OBJETIVOS,
          objetivoCentral: 'Elevar comprensión lectora UGEL',
        },
      },
    };

    const labels = { '4_1__PROMEDIO_GRADO': 'Matemática · 4°' };
    const diffsA = computeFodaFieldDiffs(officialBase, espAChanged, labels);
    const diffsB = computeFodaFieldDiffs(officialBase, espBChanged, labels);

    expect(diffsA).toHaveLength(1);
    expect(diffsA[0]).toMatchObject({
      rowKey: '4_1__PROMEDIO_GRADO',
      rowLabel: 'Matemática · 4°',
      fieldLabel: 'Objetivo de Aprendizaje',
      beforeText: 'Objetivo inicial',
      afterText: 'Objetivo actualizado por Especialista A',
    });

    expect(diffsB).toHaveLength(2);
    expect(summarizeChanges(diffsB)).toBe('2 cambios en 1 fila');

    // Al aprobar A y luego B, ambos cambios coexisten en la misma fila
    const afterA = applyFodaFieldChanges(officialBase, diffsA);
    const afterB = applyFodaFieldChanges(afterA, diffsB);

    expect(afterB['4_1__PROMEDIO_GRADO']).toMatchObject({
      objetivo: 'Objetivo actualizado por Especialista A',
      fortalezas: 'Fortaleza inicial',
      debilidades: 'Debilidad detectada por Especialista B',
      arbolObjetivos: {
        objetivoCentral: 'Elevar comprensión lectora UGEL',
      },
    });
  });

  it('permite vaciar un campo en applyFodaFieldChanges y limpia propiedades vacías', () => {
    const base = {
      '4_1__PROMEDIO_GRADO': {
        objetivo: 'Objetivo a limpiar',
        fortalezas: 'Se conserva',
        oportunidades: '',
        debilidades: '',
        amenazas: '',
      },
    };

    const diffs = computeFodaFieldDiffs(base, {
      '4_1__PROMEDIO_GRADO': {
        objetivo: '',
        fortalezas: 'Se conserva',
        oportunidades: '',
        debilidades: '',
        amenazas: '',
      },
    });

    const applied = applyFodaFieldChanges(base, diffs);
    expect(applied['4_1__PROMEDIO_GRADO']).toEqual({
      fortalezas: 'Se conserva',
    });
  });

  it('resuelve nombres de UGEL, autor y fechas de auditoría', () => {
    expect(resolveUgelName(2)).toBe('San Román');
    expect(resolveUgelName('all')).toBe('Regional');
    expect(
      formatUserFullName({ nombres: 'María', apellidos: 'Quispe Mamani', dni: '12345678' })
    ).toBe('María Quispe Mamani');
    expect(formatUserFullName({ dni: '12345678' })).toBe('DNI 12345678');
    expect(formatAuditDateTime('2026-12-12T15:30:00.000Z')).not.toBe('—');
  });

  it('inserta meses virtuales configurables manteniendo continuidad visual EDI -> EP1 -> EP2 -> EP3 -> EDC sin alterar índices reales', () => {
    const reales = [
      { index: 0, codigo: 'EDI', nombre: 'Inicio', mesLabel: 'Mar' },
      { index: 1, codigo: 'EP1', nombre: 'Progresiva 1', mesLabel: 'Jul' },
      { index: 2, codigo: 'EP2', nombre: 'Progresiva 2', mesLabel: 'Oct' },
      { index: 3, codigo: 'EP3', nombre: 'Cierre', mesLabel: 'Dic' },
    ];

    const withMayo = buildHitoColumnsWithVirtualMayo(reales);
    expect(withMayo.map((h) => h.index)).toEqual([0, MAYO_VIRTUAL_HITO_INDEX, 1, 2, 3]);
    expect(withMayo[1]).toMatchObject({
      index: MAYO_VIRTUAL_HITO_INDEX,
      mesLabel: 'May',
      isVirtual: true,
    });

    // Continuidad visual: EDI -> EP1 (May) -> EP2 (Jul) -> EP3 (Oct) -> EDC (Dic)
    expect(
      withMayo.map((col, idx) => resolveHitoDisplayMeta(col, withMayo, idx).acronym)
    ).toEqual(['EDI', 'EP1', 'EP2', 'EP3', 'EDC']);

    // Agregar también Agosto (mesIndex 7 -> index 108): EDI -> EP1 (May) -> EP2 (Jul) -> EP3 (Ago) -> EP4 (Oct) -> EDC (Dic)
    const withMayoYAgosto = buildHitoColumnsWithVirtualMonths(reales, [4, 7]);
    expect(withMayoYAgosto.map((h) => h.index)).toEqual([0, 105, 1, 108, 2, 3]);
    expect(
      withMayoYAgosto.map((col, idx) => resolveHitoDisplayMeta(col, withMayoYAgosto, idx).acronym)
    ).toEqual(['EDI', 'EP1', 'EP2', 'EP3', 'EP4', 'EDC']);

    // Un hito único + virtual no convierte al virtual en EDC
    const soloUnReal = buildHitoColumnsWithVirtualMayo([
      { index: 0, codigo: 'EDI', nombre: 'Inicio', mesLabel: 'Mar' },
    ]);
    expect(soloUnReal.map((h) => h.index)).toEqual([0, MAYO_VIRTUAL_HITO_INDEX]);
    expect(
      soloUnReal.map((col, idx) => resolveHitoDisplayMeta(col, soloUnReal, idx).acronym)
    ).toEqual(['EDI', 'EP1']);

    // Si una campaña futura ya tiene evaluación en Mayo, no la duplica
    const conMayoReal = buildHitoColumnsWithVirtualMayo([
      { index: 0, codigo: 'EDI', nombre: 'Inicio', mesLabel: 'Mar' },
      { index: 1, codigo: 'EP1', nombre: 'Evaluación Mayo', mesLabel: 'May' },
      { index: 2, codigo: 'EP2', nombre: 'Cierre', mesLabel: 'Dic' },
    ]);
    expect(conMayoReal.map((h) => h.index)).toEqual([0, 1, 2]);
    expect(
      conMayoReal.map((col, idx) => resolveHitoDisplayMeta(col, conMayoReal, idx).acronym)
    ).toEqual(['EDI', 'EP1', 'EDC']);
  });

  it('etiqueta correctamente los diffs de metas de Mayo en propuestas sin cruzar índices con hitos reales', () => {
    const base = {
      '4_1__PROMEDIO_GRADO': {
        metasProximoAnio: {
          0: { cantidad: '10', porcentaje: '50' },
        },
      },
    };
    const edited = {
      '4_1__PROMEDIO_GRADO': {
        metasProximoAnio: {
          0: { cantidad: '10', porcentaje: '50' },
          [MAYO_VIRTUAL_HITO_INDEX]: { cantidad: '18', porcentaje: '75' },
        },
      },
    };

    const diffs = computeFodaFieldDiffs(base, edited);
    expect(diffs).toHaveLength(2);
    expect(diffs.map((d) => d.fieldLabel)).toEqual([
      'Metas Próximo Año Mayo (MAY) (N°)',
      'Metas Próximo Año Mayo (MAY) (%)',
    ]);

    const applied = applyFodaFieldChanges(base, diffs);
    expect(applied['4_1__PROMEDIO_GRADO'].metasProximoAnio).toEqual({
      0: { cantidad: '10', porcentaje: '50' },
      [MAYO_VIRTUAL_HITO_INDEX]: { cantidad: '18', porcentaje: '75' },
    });
  });

  it('etiqueta nodos dinámicos de Árboles (efectoDirecto4, causaIndirecta1_2) y preserva metadatos _upperCount/_lowerSubCounts cuando hay contenido', () => {
    const base = {
      '4_1__PROMEDIO_GRADO': {
        arbolProblemas: {
          problema: 'Bajo nivel de logro',
        },
      },
    };
    const edited = {
      '4_1__PROMEDIO_GRADO': {
        arbolProblemas: {
          problema: 'Bajo nivel de logro',
          efectoDirecto4: 'Cuarto efecto detectado',
          causaIndirecta1_2: 'Segunda subcausa',
          _upperCount: 4,
          _lowerSubCounts: [2, 1],
        },
      },
    };

    const diffs = computeFodaFieldDiffs(base as any, edited as any);
    expect(diffs.map((d) => d.fieldLabel)).toEqual([
      'Árbol de Problemas → Causa Indirecta 1.2',
      'Árbol de Problemas → Efecto Directo 4',
    ]);

    const stripped = stripEmptyFodaRows(edited as any);
    expect(stripped['4_1__PROMEDIO_GRADO'].arbolProblemas).toEqual({
      problema: 'Bajo nivel de logro',
      efectoDirecto4: 'Cuarto efecto detectado',
      causaIndirecta1_2: 'Segunda subcausa',
      _upperCount: 4,
      _lowerSubCounts: [2, 1],
    });
  });
});
