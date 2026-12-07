import {
  buildEsquemaGradoAreaId,
  getCatalogKeyForClave,
  mergeCategoriasIntoCatalogosPorArea,
  normalizarAtributosCategoria,
  obtenerClavesCatalogoParaArea,
  obtenerValoresCatalogoParaAreaClave,
  resolverTituloCategoria,
  SOLO_VALOR_CATALOG_KEY,
  validarEsquemaCategoriasHabilidades,
  resolverCategoriasParaEvaluacion,
} from '../useCategoriasHabilidadesConfig';
import type { EsquemaCategoriasHabilidades } from '@/features/types/types';

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

describe('useCategoriasHabilidadesConfig helpers', () => {
  const esquemaLee1Primaria: EsquemaCategoriasHabilidades = {
    id: buildEsquemaGradoAreaId(1, 1),
    nombre: '1° Primaria - LEE',
    grado: 1,
    categoriaAreaId: 1,
    categorias: [
      {
        id: 'c1',
        nombre: 'Texto 1',
        desde: 1,
        hasta: 5,
        color: '#3b82f6',
        atributos: [
          { id: 'a1', clave: 'Tipo textual', valor: 'Narrativo' },
          { id: 'a2', clave: 'Género', valor: 'Anécdota' },
          { id: 'a3', clave: 'Formato', valor: 'Continuo' },
        ],
      },
      {
        id: 'c2',
        nombre: 'Texto 2',
        desde: 6,
        hasta: 12,
        color: '#a78bfa',
        atributos: [{ id: 'a4', clave: 'Tipo textual', valor: 'Informativo' }],
      },
    ],
  };

  const esquemaMate1Primaria: EsquemaCategoriasHabilidades = {
    id: buildEsquemaGradoAreaId(1, 2),
    nombre: '1° Primaria - MATEMÁTICA',
    grado: 1,
    categoriaAreaId: 2,
    categorias: [
      {
        id: 'm1',
        nombre: '',
        desde: 1,
        hasta: 7,
        color: '#3b82f6',
        atributos: [{ id: 'ma1', clave: '', valor: 'Resuelve problemas de cantidad' }],
      },
      {
        id: 'm2',
        nombre: '',
        desde: 8,
        hasta: 14,
        color: '#10b981',
        atributos: [
          { id: 'ma2', clave: '', valor: 'Resuelve problemas de regularidad, equivalencia y cambio.' },
        ],
      },
    ],
  };

  describe('validarEsquemaCategoriasHabilidades', () => {
    it('acepta esquemas por Grado y Área con atributos clave/valor y rangos flexibles', () => {
      const res = validarEsquemaCategoriasHabilidades(esquemaLee1Primaria);
      expect(res.valido).toBe(true);
      expect(res.error).toBeUndefined();
    });

    it('acepta bloques solo-valor sin clave ni título corto separado (caso Matemática)', () => {
      const res = validarEsquemaCategoriasHabilidades(esquemaMate1Primaria);
      expect(res.valido).toBe(true);
    });

    it('acepta rangos no contiguos o editados libremente sin exigir totalPreguntas fijo', () => {
      const res = validarEsquemaCategoriasHabilidades({
        nombre: 'Flexible',
        grado: 2,
        categoriaAreaId: 1,
        categorias: [
          { id: 'c1', nombre: 'Bloque A', desde: 2, hasta: 5, color: '#3b82f6' },
          { id: 'c2', nombre: 'Bloque B', desde: 8, hasta: 15, color: '#10b981' },
        ],
      });
      expect(res.valido).toBe(true);
    });

    it('rechaza si un atributo tiene clave pero el valor está vacío', () => {
      const res = validarEsquemaCategoriasHabilidades({
        nombre: 'Prueba',
        grado: 1,
        categoriaAreaId: 1,
        categorias: [
          {
            id: 'c1',
            nombre: 'Bloque 1',
            desde: 1,
            hasta: 5,
            color: '#3b82f6',
            atributos: [{ id: 'a1', clave: 'Tipo textual', valor: '   ' }],
          },
        ],
      });
      expect(res.valido).toBe(false);
      expect(res.error).toMatch(/Tipo textual/i);
    });

    it('rechaza si los rangos se superponen', () => {
      const res = validarEsquemaCategoriasHabilidades({
        nombre: 'Prueba',
        grado: 1,
        categoriaAreaId: 1,
        categorias: [
          { id: 'c1', nombre: 'Cat 1', desde: 1, hasta: 5, color: '#3b82f6' },
          { id: 'c2', nombre: 'Cat 2', desde: 5, hasta: 10, color: '#10b981' },
        ],
      });
      expect(res.valido).toBe(false);
      expect(res.error).toMatch(/superponen/i);
    });

    it('rechaza si el bloque no tiene título ni propiedades con valor', () => {
      const res = validarEsquemaCategoriasHabilidades({
        nombre: 'Prueba',
        grado: 1,
        categoriaAreaId: 1,
        categorias: [{ id: 'c1', nombre: '  ', desde: 1, hasta: 5, color: '#3b82f6' }],
      });
      expect(res.valido).toBe(false);
      expect(res.error).toMatch(/al menos una propiedad con valor/i);
    });
  });

  describe('normalizarAtributosCategoria', () => {
    it('limpia espacios y conserva tanto clave:valor como solo valor', () => {
      const cleaned = normalizarAtributosCategoria([
        { id: '1', clave: ' Tipo textual ', valor: ' Narrativo ' },
        { id: '2', clave: '', valor: ' Resuelve problemas de cantidad ' },
        { id: '3', clave: ' ', valor: ' ' },
      ]);
      expect(cleaned).toEqual([
        { id: '1', clave: 'Tipo textual', valor: 'Narrativo' },
        { id: '2', clave: '', valor: 'Resuelve problemas de cantidad' },
      ]);
    });
  });

  describe('resolverCategoriasParaEvaluacion', () => {
    it('resuelve automáticamente por Grado y Área sin depender de totalPreguntas ni categoriaHabilidadesId', () => {
      const res = resolverCategoriasParaEvaluacion(
        [esquemaLee1Primaria, esquemaMate1Primaria],
        { grado: 1, categoria: 2, categoriaHabilidadesId: null },
        28
      );
      expect(res).not.toBeNull();
      expect(res?.id).toBe(esquemaMate1Primaria.id);
      expect(res?.categorias[0].atributos?.[0].valor).toBe('Resuelve problemas de cantidad');
    });

    it('ordena las categorías por rango ascendente', () => {
      const desordenado: EsquemaCategoriasHabilidades = {
        ...esquemaLee1Primaria,
        categorias: [...esquemaLee1Primaria.categorias].reverse(),
      };
      const res = resolverCategoriasParaEvaluacion([desordenado], {
        grado: 1,
        categoria: 1,
      });
      expect(res?.categorias.map((c) => c.nombre)).toEqual(['Texto 1', 'Texto 2']);
    });

    it('mantiene fallback retroactivo a categoriaHabilidadesId para esquemas legados', () => {
      const legado: EsquemaCategoriasHabilidades = {
        id: 'esq-legado-25',
        nombre: 'Legado 25',
        totalPreguntas: 25,
        categorias: [{ id: 'c1', nombre: 'Literal', desde: 1, hasta: 25, color: '#3b82f6' }],
      };

      expect(
        resolverCategoriasParaEvaluacion([legado], { categoriaHabilidadesId: 'esq-legado-25' }, 18)
      ).toBeNull();

      const match = resolverCategoriasParaEvaluacion(
        [legado],
        { categoriaHabilidadesId: 'esq-legado-25' },
        25
      );
      expect(match?.id).toBe('esq-legado-25');
    });
  });

  describe('catálogos compartidos por Área', () => {
    it('resuelve la clave de catálogo normalizada para clave con texto o solo valor', () => {
      expect(getCatalogKeyForClave(' Tipo textual ')).toBe('Tipo textual');
      expect(getCatalogKeyForClave('')).toBe(SOLO_VALOR_CATALOG_KEY);
      expect(getCatalogKeyForClave(undefined)).toBe(SOLO_VALOR_CATALOG_KEY);
      expect(getCatalogKeyForClave('__campo__')).toBe('campo');
      expect(SOLO_VALOR_CATALOG_KEY.startsWith('__') && SOLO_VALOR_CATALOG_KEY.endsWith('__')).toBe(false);
    });

    it('fusiona valores de categorías dentro del catálogo del área sin duplicados', () => {
      const next = mergeCategoriasIntoCatalogosPorArea(
        { '1': { 'Tipo textual': ['Descriptivo', 'Narrativo'] } },
        [esquemaLee1Primaria],
        1,
        [
          {
            id: 'b1',
            nombre: 'Bloque',
            desde: 1,
            hasta: 4,
            color: '#3b82f6',
            atributos: [
              { id: 'x1', clave: 'Tipo textual', valor: 'narrativo' },
              { id: 'x2', clave: 'Tipo textual', valor: 'Instructivo' },
            ],
          },
        ]
      );

      expect(next['1']['Tipo textual']).toEqual(['Descriptivo', 'Instructivo', 'Narrativo']);
    });

    it('obtiene valores desde el catálogo compartido del área o desde otros grados si aún no existe catálogo', () => {
      const desdeEsquemas = obtenerValoresCatalogoParaAreaClave({}, [esquemaLee1Primaria], 1, 'Tipo textual');
      expect(desdeEsquemas).toEqual(['Informativo', 'Narrativo']);

      const desdeCatalogo = obtenerValoresCatalogoParaAreaClave(
        { '1': { 'Tipo textual': ['Expositivo', 'Narrativo'] } },
        [esquemaLee1Primaria],
        1,
        'Tipo textual'
      );
      expect(desdeCatalogo).toEqual(['Expositivo', 'Narrativo']);

      const clavesLee = obtenerClavesCatalogoParaArea({}, [esquemaLee1Primaria], 1);
      expect(clavesLee).toEqual(['Formato', 'Género', 'Tipo textual']);
    });

    it('resolverTituloCategoria toma por defecto Tipo textual, o el primer valor, o nombre legado', () => {
      expect(
        resolverTituloCategoria({
          nombre: 'Otro',
          atributos: [
            { id: '1', clave: 'Género', valor: 'Anécdota' },
            { id: '2', clave: 'Tipo textual', valor: 'Narrativo' },
          ],
        })
      ).toBe('Narrativo');

      expect(
        resolverTituloCategoria({
          nombre: '',
          atributos: [{ id: '1', clave: '', valor: 'Resuelve problemas de cantidad' }],
        })
      ).toBe('Resuelve problemas de cantidad');

      expect(resolverTituloCategoria({ nombre: 'Legado' })).toBe('Legado');
    });
  });
});
