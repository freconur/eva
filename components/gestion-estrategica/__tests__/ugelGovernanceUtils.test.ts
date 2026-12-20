import { EMPTY_ARBOL_OBJETIVOS } from '@/components/gestion-estrategica/ArbolesMatriz';
import {
  applyFodaFieldChanges,
  applyTeamDraftOverlay,
  buildHitoColumnsWithVirtualMayo,
  buildHitoColumnsWithVirtualMonths,
  buildTeamDraftIncrementalPayload,
  buildTeamFieldKey,
  computeFodaFieldDiffs,
  formatAuditDateTime,
  formatShortAuthorName,
  formatUserFullName,
  getDraftFirestoreDocId,
  getDraftStorageScopeKey,
  getFodaDocScopeId,
  getLatestTeamAuthorForScope,
  GLOBAL_FODA_ROW_KEY,
  INSTITUCIONAL_META_KEY,
  isSubdirectorRol,
  LEGACY_GLOBAL_FODA_ROW_KEY,
  LEGACY_INSTITUCIONAL_META_KEY,
  MAYO_VIRTUAL_HITO_INDEX,
  normalizeFirestoreFieldKey,
  parseTeamFieldKey,
  resolveDirectorEquipoDni,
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

  it('sanitiza claves reservadas __...__ heredadas (__INSTITUCIONAL__ y __GLOBAL_CAMPANA__) al aplicar propuestas para Firestore', () => {
    expect(normalizeFirestoreFieldKey(LEGACY_INSTITUCIONAL_META_KEY)).toBe(INSTITUCIONAL_META_KEY);
    expect(normalizeFirestoreFieldKey(LEGACY_GLOBAL_FODA_ROW_KEY)).toBe(GLOBAL_FODA_ROW_KEY);
    expect(normalizeFirestoreFieldKey('__OTRA_CLAVE__')).toBe('OTRA_CLAVE');

    const result = applyFodaFieldChanges(
      {},
      [
        {
          rowKey: '1_1__PROMEDIO_GRADO',
          rowLabel: 'Comunicación · 1°',
          path: ['metasDirectorPorSeccion', LEGACY_INSTITUCIONAL_META_KEY, '105', 'cantidad'],
          fieldLabel: 'Metas Consolidado del Grado',
          beforeText: '',
          afterText: '25',
        },
        {
          rowKey: LEGACY_GLOBAL_FODA_ROW_KEY,
          rowLabel: 'Campaña completa',
          path: ['objetivo'],
          fieldLabel: 'Objetivo',
          beforeText: '',
          afterText: 'Elevar logro satisfactorio',
        },
      ]
    );

    expect(result['1_1__PROMEDIO_GRADO']?.metasDirectorPorSeccion?.[INSTITUCIONAL_META_KEY]?.[105]?.cantidad).toBe('25');
    expect(result[GLOBAL_FODA_ROW_KEY]?.objetivo).toBe('Elevar logro satisfactorio');

    // Ninguna clave en el objeto resultante debe empezar y terminar con "__"
    const findReservedKeys = (obj: unknown): string[] => {
      if (!obj || typeof obj !== 'object') return [];
      const found: string[] = [];
      for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
        if (/^__.*__$/.test(k)) found.push(k);
        found.push(...findReservedKeys(v));
      }
      return found;
    };
    expect(findReservedKeys(result)).toEqual([]);
  });

  it('codifica y decodifica claves planas seguras sin puntos para borradores de equipo', () => {
    const key = buildTeamFieldKey('__GLOBAL_CAMPANA__', ['matrizCame', 'corregir', 'estrategias']);
    expect(key).not.toContain('.');
    expect(key).not.toContain('/');
    expect(parseTeamFieldKey(key)).toEqual({
      rowKey: '__GLOBAL_CAMPANA__',
      path: ['matrizCame', 'corregir', 'estrategias'],
    });
  });

  it('superpone el borrador colaborativo sobre la matriz oficial y respeta clearedFields', () => {
    const official = {
      __GLOBAL_CAMPANA__: {
        objetivo: 'Objetivo oficial DREP',
        matrizCame: { corregir: { estrategias: 'Estrategia oficial' } },
      },
      __AREA_FODA__1: {
        fortalezas: 'Fortaleza oficial a borrar',
      },
    };
    const draft = {
      __AREA_FODA__1: {
        debilidades: 'Debilidad de equipo',
      },
    };
    const clearedFields = {
      [buildTeamFieldKey('__AREA_FODA__1', ['fortalezas'])]: true,
    };

    const merged = applyTeamDraftOverlay(official as any, draft as any, clearedFields);
    expect(merged.GLOBAL_CAMPANA).toEqual({
      objetivo: 'Objetivo oficial DREP',
      matrizCame: { corregir: { estrategias: 'Estrategia oficial' } },
    });
    expect(merged.__AREA_FODA__1).toEqual({
      debilidades: 'Debilidad de equipo',
    });
  });

  it('genera payload incremental solo con los campos modificados y marca clearedFields/deleteField correctamente', () => {
    const official = {
      __GLOBAL_CAMPANA__: {
        objetivo: 'Objetivo oficial',
      },
      __AREA_FODA__1: {
        fortalezas: 'Fortaleza oficial',
      },
    };
    const edited = {
      __GLOBAL_CAMPANA__: {
        objetivo: '', // vaciado: oculta el oficial
      },
      __AREA_FODA__1: {
        fortalezas: 'Fortaleza oficial', // igual al oficial: no genera override
        debilidades: 'Debilidad nueva', // nuevo valor
      },
    };
    const prev = {
      __GLOBAL_CAMPANA__: {
        objetivo: 'Objetivo oficial',
      },
      __AREA_FODA__1: {
        fortalezas: 'Fortaleza modificada antes',
      },
    };

    const changes = computeFodaFieldDiffs(prev as any, edited as any);
    const authorMeta = {
      autorDni: '12345678',
      autorNombre: 'Ana María López Quispe',
      fechaIso: '2026-12-20T14:00:00.000Z',
    };
    const { rowsPatch, fieldAuthorsPatch, clearedFieldsPatch } =
      buildTeamDraftIncrementalPayload({
        changes,
        officialRows: official as any,
        authorMeta,
      });

    expect((rowsPatch.__AREA_FODA__1 as any).debilidades).toBe('Debilidad nueva');
    expect(clearedFieldsPatch[buildTeamFieldKey('GLOBAL_CAMPANA', ['objetivo'])]).toBe(true);
    expect(fieldAuthorsPatch[buildTeamFieldKey('__AREA_FODA__1', ['debilidades'])]).toEqual(
      authorMeta
    );
    expect(fieldAuthorsPatch[buildTeamFieldKey('GLOBAL_CAMPANA', ['objetivo'])]).toEqual(
      authorMeta
    );
    expect(formatShortAuthorName(authorMeta.autorNombre)).toBe('Ana María');
    expect(
      getLatestTeamAuthorForScope(
        fieldAuthorsPatch as any,
        ['__AREA_FODA__1']
      )?.autorDni
    ).toBe('12345678');
  });

  it('resuelve el DNI compartido del equipo directivo (Director y Sub-director vinculado)', () => {
    const director = { dni: '11112222', rolDirectivo: 1 };
    const subLinked = {
      dni: '33334444',
      rolDirectivo: 2,
      dniDirectorTitular: '11112222',
    };
    const subUnlinked = { dni: '55556666', rolDirectivo: 2 };

    expect(isSubdirectorRol(director)).toBe(false);
    expect(isSubdirectorRol(subLinked)).toBe(true);
    expect(resolveDirectorEquipoDni(director)).toBe('11112222');
    expect(resolveDirectorEquipoDni(subLinked)).toBe('11112222');
    expect(resolveDirectorEquipoDni(subUnlinked)).toBe('55556666');

    expect(
      getFodaDocScopeId({
        role: 'director',
        dni: subLinked.dni,
        directorEquipoDni: resolveDirectorEquipoDni(subLinked),
        campanaId: 'camp_1',
        year: 2026,
      })
    ).toBe('11112222_camp_1_2026');

    expect(
      getDraftStorageScopeKey({
        role: 'director',
        dni: director.dni,
        directorEquipoDni: resolveDirectorEquipoDni(director),
        campanaId: 'camp_1',
        year: 2026,
      })
    ).not.toBe(
      getDraftStorageScopeKey({
        role: 'director',
        dni: subLinked.dni,
        directorEquipoDni: resolveDirectorEquipoDni(subLinked),
        campanaId: 'camp_1',
        year: 2026,
      })
    );

    expect(
      getDraftFirestoreDocId({ role: 'docente', fodaDocId: '87654321_camp_1_2027' })
    ).toBe('docente_87654321_camp_1_2027');
    expect(
      getDraftFirestoreDocId({ role: 'director', fodaDocId: '11112222_camp_1_2026' })
    ).toBe('11112222_camp_1_2026');
    expect(
      getDraftFirestoreDocId({ role: 'especialista', fodaDocId: 'ugel_1_camp_1_2026' })
    ).toBe('ugel_1_camp_1_2026');
  });
});
