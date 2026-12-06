import {
  validarEsquemaCategoriasHabilidades,
  resolverCategoriasParaEvaluacion,
} from '../useCategoriasHabilidadesConfig';
import type { EsquemaCategoriasHabilidades } from '@/features/types/types';

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

describe('useCategoriasHabilidadesConfig helpers', () => {
  const esquemaValido25: EsquemaCategoriasHabilidades = {
    id: 'esq-lee-25',
    nombre: 'Evaluación Progresiva LEE 25',
    totalPreguntas: 25,
    categorias: [
      { id: 'c1', nombre: 'Literal', desde: 1, hasta: 3, color: '#3b82f6' },
      { id: 'c2', nombre: 'Inferencial', desde: 4, hasta: 11, color: '#a78bfa' },
      { id: 'c3', nombre: 'Crítico', desde: 12, hasta: 14, color: '#f5b041' },
      { id: 'c4', nombre: 'Reflexivo', desde: 15, hasta: 25, color: '#facc15' },
    ],
  };

  describe('validarEsquemaCategoriasHabilidades', () => {
    it('acepta rangos contiguos flexibles que cubren exactamente 1..totalPreguntas', () => {
      const res = validarEsquemaCategoriasHabilidades(esquemaValido25);
      expect(res.valido).toBe(true);
      expect(res.error).toBeUndefined();
    });

    it('rechaza si el nombre del esquema está vacío', () => {
      const res = validarEsquemaCategoriasHabilidades({
        ...esquemaValido25,
        nombre: '   ',
      });
      expect(res.valido).toBe(false);
      expect(res.error).toMatch(/nombre/i);
    });

    it('rechaza si la primera categoría no empieza en la pregunta 1', () => {
      const res = validarEsquemaCategoriasHabilidades({
        nombre: 'Prueba',
        totalPreguntas: 10,
        categorias: [
          { id: 'c1', nombre: 'Cat 1', desde: 2, hasta: 5, color: '#3b82f6' },
          { id: 'c2', nombre: 'Cat 2', desde: 6, hasta: 10, color: '#10b981' },
        ],
      });
      expect(res.valido).toBe(false);
      expect(res.error).toMatch(/pregunta 1/i);
    });

    it('rechaza si hay un hueco entre rangos', () => {
      const res = validarEsquemaCategoriasHabilidades({
        nombre: 'Prueba',
        totalPreguntas: 10,
        categorias: [
          { id: 'c1', nombre: 'Cat 1', desde: 1, hasta: 4, color: '#3b82f6' },
          { id: 'c2', nombre: 'Cat 2', desde: 6, hasta: 10, color: '#10b981' },
        ],
      });
      expect(res.valido).toBe(false);
      expect(res.error).toMatch(/sin asignar/i);
    });

    it('rechaza si los rangos se superponen', () => {
      const res = validarEsquemaCategoriasHabilidades({
        nombre: 'Prueba',
        totalPreguntas: 10,
        categorias: [
          { id: 'c1', nombre: 'Cat 1', desde: 1, hasta: 5, color: '#3b82f6' },
          { id: 'c2', nombre: 'Cat 2', desde: 5, hasta: 10, color: '#10b981' },
        ],
      });
      expect(res.valido).toBe(false);
      expect(res.error).toMatch(/superponen/i);
    });

    it('rechaza si la última categoría no termina en totalPreguntas', () => {
      const res = validarEsquemaCategoriasHabilidades({
        nombre: 'Prueba',
        totalPreguntas: 10,
        categorias: [
          { id: 'c1', nombre: 'Cat 1', desde: 1, hasta: 5, color: '#3b82f6' },
          { id: 'c2', nombre: 'Cat 2', desde: 6, hasta: 9, color: '#10b981' },
        ],
      });
      expect(res.valido).toBe(false);
      expect(res.error).toMatch(/terminar en la pregunta 10/i);
    });
  });

  describe('resolverCategoriasParaEvaluacion', () => {
    it('retorna null si la evaluación no tiene categoriaHabilidadesId asignado', () => {
      const res = resolverCategoriasParaEvaluacion([esquemaValido25], { categoriaHabilidadesId: null }, 25);
      expect(res).toBeNull();
    });

    it('retorna null si el total de preguntas actual de la prueba no coincide con el esquema', () => {
      const res = resolverCategoriasParaEvaluacion(
        [esquemaValido25],
        { categoriaHabilidadesId: 'esq-lee-25' },
        18
      );
      expect(res).toBeNull();
    });

    it('retorna el esquema y sus categorías ordenadas cuando coincide ID y cantidad de preguntas', () => {
      const desordenado: EsquemaCategoriasHabilidades = {
        ...esquemaValido25,
        categorias: [...esquemaValido25.categorias].reverse(),
      };
      const res = resolverCategoriasParaEvaluacion(
        [desordenado],
        { categoriaHabilidadesId: 'esq-lee-25' },
        25
      );
      expect(res).not.toBeNull();
      expect(res?.categorias.map((c) => c.nombre)).toEqual([
        'Literal',
        'Inferencial',
        'Crítico',
        'Reflexivo',
      ]);
    });
  });
});
