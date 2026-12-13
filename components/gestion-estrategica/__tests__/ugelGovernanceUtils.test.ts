import { EMPTY_ARBOL_OBJETIVOS } from '@/components/gestion-estrategica/ArbolesMatriz';
import {
  applyFodaFieldChanges,
  computeFodaFieldDiffs,
  formatAuditDateTime,
  formatUserFullName,
  getDraftStorageScopeKey,
  getFodaDocScopeId,
  resolveUgelName,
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
});
