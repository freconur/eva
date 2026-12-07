import {
  DEFAULT_CAMPANA_ID,
  DEFAULT_CAMPANA_NAME,
  isEvaluacionInGradosMap,
  mergeAllCampanasGradosForPresence,
  resolveMatrizGradosForEvaluacion,
} from '../matrizCampanasUtils';

describe('matrizCampanasUtils', () => {
  const sampleDoc = {
    defaultCampanaNombre: 'Evaluación Regional 2026',
    grados: {
      '2_2': {
        gradoId: 2,
        categoriaId: 2,
        ediId: 'eval-principal-edi',
        ep1Id: 'eval-principal-ep1',
        etapas: [
          { id: 'edi', codigo: 'EDI', nombre: 'Inicio', evaluacionId: 'eval-principal-edi' },
          { id: 'ep1', codigo: 'EP1', nombre: 'Proceso 1', evaluacionId: 'eval-principal-ep1' },
        ],
      },
    },
    campanas: {
      refuerzo_2026: {
        id: 'refuerzo_2026',
        nombre: 'Refuerzo Escolar 2026',
        createdAt: '2026-04-01T10:00:00.000Z',
        grados: {
          '2_2': {
            gradoId: 2,
            categoriaId: 2,
            ediId: 'eval-refuerzo-edi',
            ep1Id: 'eval-refuerzo-ep1',
            etapas: [
              { id: 'edi', codigo: 'EDI', nombre: 'Inicio', evaluacionId: 'eval-refuerzo-edi' },
              { id: 'ep1', codigo: 'EP1', nombre: 'Proceso 1', evaluacionId: 'eval-refuerzo-ep1' },
              { id: 'ep3', codigo: 'EP3', nombre: 'Proceso 3', evaluacionId: 'eval-refuerzo-ep3' },
            ],
          },
        },
      },
      piloto_2026: {
        id: 'piloto_2026',
        nombre: 'Piloto 2026',
        createdAt: '2026-05-01T10:00:00.000Z',
        grados: {
          '4_1': {
            gradoId: 4,
            categoriaId: 1,
            ep4Id: 'eval-piloto-ep4',
          },
        },
      },
    },
  };

  describe('resolveMatrizGradosForEvaluacion', () => {
    it('resuelve la campaña principal cuando la evaluación pertenece a data.grados', () => {
      const res = resolveMatrizGradosForEvaluacion(sampleDoc, 'eval-principal-ep1');

      expect(res.campanaId).toBe(DEFAULT_CAMPANA_ID);
      expect(res.campanaNombre).toBe('Evaluación Regional 2026');
      expect(res.isDefaultCampana).toBe(true);
      expect(res.grados['2_2']?.ediId).toBe('eval-principal-edi');
      expect(res.grados['2_2']?.etapas).toHaveLength(2);
    });

    it('resuelve exclusivamente la campaña personalizada cuando la evaluación está en data.campanas (incluso con el mismo grado y área)', () => {
      const res = resolveMatrizGradosForEvaluacion(sampleDoc, 'eval-refuerzo-ep3');

      expect(res.campanaId).toBe('refuerzo_2026');
      expect(res.campanaNombre).toBe('Refuerzo Escolar 2026');
      expect(res.isDefaultCampana).toBe(false);
      expect(res.grados['2_2']?.ediId).toBe('eval-refuerzo-edi');
      expect(res.grados['2_2']?.ep1Id).toBe('eval-refuerzo-ep1');
      expect(res.grados['4_1']).toBeUndefined();
    });

    it('detecta claves dinámicas legacy como ep4Id en campañas personalizadas', () => {
      const res = resolveMatrizGradosForEvaluacion(sampleDoc, 'eval-piloto-ep4');

      expect(res.campanaId).toBe('piloto_2026');
      expect(res.isDefaultCampana).toBe(false);
      expect(res.grados['4_1']?.ep4Id).toBe('eval-piloto-ep4');
    });

    it('retorna la campaña principal por defecto si la evaluación no está configurada en ninguna campaña', () => {
      const res = resolveMatrizGradosForEvaluacion(sampleDoc, 'eval-desconocida');

      expect(res.campanaId).toBe(DEFAULT_CAMPANA_ID);
      expect(res.isDefaultCampana).toBe(true);
      expect(res.grados).toEqual(sampleDoc.grados);
    });

    it('maneja documentos vacíos o nulos de forma segura', () => {
      const res = resolveMatrizGradosForEvaluacion(null, 'eval-1');

      expect(res.campanaId).toBe(DEFAULT_CAMPANA_ID);
      expect(res.campanaNombre).toBe(DEFAULT_CAMPANA_NAME);
      expect(res.grados).toEqual({});
    });
  });

  describe('mergeAllCampanasGradosForPresence & isEvaluacionInGradosMap', () => {
    it('permite detectar evaluaciones configuradas en cualquier campaña para listados', () => {
      const merged = mergeAllCampanasGradosForPresence(sampleDoc);

      expect(isEvaluacionInGradosMap('eval-principal-edi', merged)).toBe(true);
      expect(isEvaluacionInGradosMap('eval-refuerzo-ep3', merged)).toBe(true);
      expect(isEvaluacionInGradosMap('eval-piloto-ep4', merged)).toBe(true);
      expect(isEvaluacionInGradosMap('eval-inexistente', merged)).toBe(false);
    });
  });
});
