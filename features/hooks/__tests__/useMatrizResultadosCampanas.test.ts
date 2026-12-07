import {
  DEFAULT_CAMPANA_ID,
  DEFAULT_CAMPANA_NAME,
  buildCampanasFromDoc,
  generateCampanaId,
} from '../useMatrizResultados';

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

describe('useMatrizResultados campañas helpers', () => {
  describe('buildCampanasFromDoc', () => {
    it('conserva intactas las configuraciones existentes en data.grados dentro de la campaña principal', () => {
      const legacyDoc = {
        grados: {
          '2_2': {
            gradoId: 2,
            categoriaId: 2,
            ediId: 'eval-edi-1',
            ep1Id: 'eval-ep1-1',
          },
          '4_1': {
            gradoId: 4,
            categoriaId: 1,
            ediId: 'eval-edi-2',
          },
        },
      };

      const { campanasMap, campanasList } = buildCampanasFromDoc(legacyDoc);

      expect(campanasList).toHaveLength(1);
      expect(campanasList[0]).toEqual({
        id: DEFAULT_CAMPANA_ID,
        nombre: DEFAULT_CAMPANA_NAME,
        grados: legacyDoc.grados,
        isDefault: true,
      });
      expect(campanasMap[DEFAULT_CAMPANA_ID].grados['2_2']?.ediId).toBe('eval-edi-1');
    });

    it('mantiene aisladas las configuraciones de campañas adicionales aunque compartan grado y categoría', () => {
      const docWithCampanas = {
        defaultCampanaNombre: 'Evaluación Regional 2026',
        grados: {
          '2_2': {
            gradoId: 2,
            categoriaId: 2,
            ediId: 'eval-principal-edi',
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
              },
            },
          },
          default: {
            id: 'default',
            nombre: 'Intento de colisión',
            grados: {},
          },
        },
      };

      const { campanasMap, campanasList } = buildCampanasFromDoc(docWithCampanas);

      expect(campanasList).toHaveLength(2);
      expect(campanasList[0].id).toBe(DEFAULT_CAMPANA_ID);
      expect(campanasList[0].nombre).toBe('Evaluación Regional 2026');
      expect(campanasMap[DEFAULT_CAMPANA_ID].grados['2_2']?.ediId).toBe('eval-principal-edi');

      expect(campanasList[1].id).toBe('refuerzo_2026');
      expect(campanasList[1].isDefault).toBe(false);
      expect(campanasMap['refuerzo_2026'].grados['2_2']?.ediId).toBe('eval-refuerzo-edi');
      expect(campanasMap['refuerzo_2026'].grados['2_2']?.ep1Id).toBe('eval-refuerzo-ep1');
    });

    it('retorna solo la campaña principal vacía cuando no hay documento en Firestore', () => {
      const { campanasMap, campanasList } = buildCampanasFromDoc(null);

      expect(campanasList).toHaveLength(1);
      expect(campanasMap[DEFAULT_CAMPANA_ID]).toEqual({
        id: DEFAULT_CAMPANA_ID,
        nombre: DEFAULT_CAMPANA_NAME,
        grados: {},
        isDefault: true,
      });
    });
  });

  describe('generateCampanaId', () => {
    it('genera identificadores válidos para Firestore sin colisionar con existentes', () => {
      const id1 = generateCampanaId('Refuerzo Escolar / Primaria!', ['default']);
      const id2 = generateCampanaId('Refuerzo Escolar / Primaria!', ['default', id1]);

      expect(id1).toMatch(/^refuerzo_escolar_primaria_[a-z0-9]+$/);
      expect(id1).not.toBe(DEFAULT_CAMPANA_ID);
      expect(id2).not.toBe(id1);
      expect(id1).not.toMatch(/[./$\[\]]/);
    });
  });
});
