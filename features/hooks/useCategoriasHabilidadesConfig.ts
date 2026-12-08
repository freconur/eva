import { useState, useEffect, useCallback } from 'react';
import {
  collection,
  deleteField,
  doc,
  getCountFromServer,
  getDocs,
  onSnapshot,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { toast } from 'react-toastify';
import type {
  CatalogosValoresPorArea,
  CategoriaHabilidadAtributo,
  CategoriaHabilidadRango,
  EsquemaCategoriasHabilidades,
  Evaluaciones,
} from '@/features/types/types';

export const DEFAULT_COLOR_NO_AUTONOMIA = '#9f1414';

export interface CategoriasHabilidadesConfigDoc {
  esquemas: EsquemaCategoriasHabilidades[];
  catalogosPorArea?: CatalogosValoresPorArea;
  colorNoAutonomia?: string;
  paletaColores?: string[];
  updatedAt?: string;
  updatedBy?: string;
}

export const SOLO_VALOR_CATALOG_KEY = 'solo_valor';

export function getCatalogKeyForClave(clave?: string): string {
  const trimmed = (clave ? clave.trim() : '').replace(/^__+|__+$/g, '');
  return trimmed !== '' ? trimmed : SOLO_VALOR_CATALOG_KEY;
}

/**
 * Fusiona un conjunto de valores en una lista sin duplicados (insensible a mayúsculas/tildes).
 */
export function mergeUniqueCatalogValues(existing: string[], incoming: string[]): string[] {
  const seen = new Map<string, string>();
  [...existing, ...incoming].forEach((val) => {
    const trimmed = String(val || '').trim();
    if (!trimmed) return;
    const normKey = trimmed.toLowerCase();
    if (!seen.has(normKey)) {
      seen.set(normKey, trimmed);
    }
  });
  return Array.from(seen.values()).sort((a, b) => a.localeCompare(b));
}

/**
 * Incorpora automáticamente los valores usados en las categorías de un esquema al catálogo compartido del área.
 */
export function mergeCategoriasIntoCatalogosPorArea(
  currentCatalogos: CatalogosValoresPorArea,
  esquemas: EsquemaCategoriasHabilidades[],
  areaId: number | undefined,
  categorias: CategoriaHabilidadRango[]
): CatalogosValoresPorArea {
  if (!areaId) return currentCatalogos;
  const areaKey = String(Number(areaId));
  const prevAreaCatalog = currentCatalogos[areaKey] || {};
  const nextAreaCatalog: Record<string, string[]> = { ...prevAreaCatalog };

  const incomingByKey = new Map<string, string[]>();
  categorias.forEach((cat) => {
    normalizarAtributosCategoria(cat.atributos).forEach((attr) => {
      if (!attr.valor) return;
      const k = getCatalogKeyForClave(attr.clave);
      const arr = incomingByKey.get(k) || [];
      arr.push(attr.valor);
      incomingByKey.set(k, arr);
    });
  });

  incomingByKey.forEach((vals, catKey) => {
    const baseList =
      nextAreaCatalog[catKey] !== undefined
        ? nextAreaCatalog[catKey]
        : collectSchemaValuesForAreaClave(esquemas, Number(areaId), catKey);
    nextAreaCatalog[catKey] = mergeUniqueCatalogValues(baseList, vals);
  });

  return {
    ...currentCatalogos,
    [areaKey]: nextAreaCatalog,
  };
}

function collectSchemaValuesForAreaClave(
  esquemas: EsquemaCategoriasHabilidades[],
  areaId: number,
  catalogKey: string
): string[] {
  const collected: string[] = [];
  esquemas.forEach((esq) => {
    if (Number(esq.categoriaAreaId) !== Number(areaId)) return;
    (esq.categorias || []).forEach((cat) => {
      normalizarAtributosCategoria(cat.atributos).forEach((attr) => {
        if (!attr.valor) return;
        if (getCatalogKeyForClave(attr.clave) === catalogKey) {
          collected.push(attr.valor);
        }
      });
    });
  });
  return mergeUniqueCatalogValues([], collected);
}

/**
 * Devuelve las opciones de valores disponibles para una (Área, Clave) combinando el catálogo
 * compartido del área y (como respaldo inicial) los valores ya guardados en otros grados del área.
 */
export function obtenerValoresCatalogoParaAreaClave(
  catalogosPorArea: CatalogosValoresPorArea,
  esquemas: EsquemaCategoriasHabilidades[],
  areaId?: number,
  clave?: string
): string[] {
  if (!areaId) return [];
  const areaKey = String(Number(areaId));
  const catalogKey = getCatalogKeyForClave(clave);
  const explicitList = catalogosPorArea?.[areaKey]?.[catalogKey];

  if (Array.isArray(explicitList)) {
    return mergeUniqueCatalogValues([], explicitList);
  }

  return collectSchemaValuesForAreaClave(esquemas, Number(areaId), catalogKey);
}

/**
 * Devuelve las claves de propiedades usadas previamente en esta área para sugerirlas en otros grados.
 */
export function obtenerClavesCatalogoParaArea(
  catalogosPorArea: CatalogosValoresPorArea,
  esquemas: EsquemaCategoriasHabilidades[],
  areaId?: number
): string[] {
  if (!areaId) return [];
  const areaKey = String(Number(areaId));
  const keys = new Set<string>();

  const areaCat = catalogosPorArea?.[areaKey];
  if (areaCat) {
    Object.keys(areaCat).forEach((k) => {
      if (k !== SOLO_VALOR_CATALOG_KEY && k.trim()) {
        keys.add(k.trim());
      }
    });
  }

  esquemas.forEach((esq) => {
    if (Number(esq.categoriaAreaId) !== Number(areaId)) return;
    (esq.categorias || []).forEach((cat) => {
      normalizarAtributosCategoria(cat.atributos).forEach((attr) => {
        if (attr.clave && attr.clave.trim()) {
          keys.add(attr.clave.trim());
        }
      });
    });
  });

  return Array.from(keys).sort((a, b) => a.localeCompare(b));
}

export interface EvaluacionConConteoPreguntas extends Evaluaciones {
  id: string;
  totalPreguntas: number;
}

export const PALETA_CATEGORIAS_HABILIDADES: string[] = [
  '#3b82f6', // Azul
  '#a78bfa', // Violeta
  '#f5b041', // Ámbar / Dorado
  '#facc15', // Amarillo
  '#10b981', // Esmeralda
  '#ec4899', // Rosa
  '#06b6d4', // Cian
  '#f97316', // Naranja
];

export function buildEsquemaGradoAreaId(grado: number, categoriaAreaId: number): string {
  return `esq_g${Number(grado)}_c${Number(categoriaAreaId)}`;
}

/**
 * Normaliza los atributos dinámicos de una categoría, conservando clave opcional y valor.
 */
export function normalizarAtributosCategoria(
  atributos?: CategoriaHabilidadAtributo[]
): CategoriaHabilidadAtributo[] {
  if (!Array.isArray(atributos)) return [];
  return atributos
    .map((attr, idx) => ({
      id: attr.id || `attr_${Date.now()}_${idx}`,
      clave: attr.clave !== undefined ? String(attr.clave).trim() : '',
      valor: attr.valor !== undefined ? String(attr.valor).trim() : '',
    }))
    .filter((attr) => attr.valor !== '' || attr.clave !== '');
}

/**
 * Resuelve el título de un bloque de categoría tomando por defecto la propiedad "Tipo textual"
 * (insensible a mayúsculas/tildes), si no existe toma el primer atributo con valor, o el nombre legado.
 */
export function resolverTituloCategoria(cat: {
  nombre?: string;
  atributos?: CategoriaHabilidadAtributo[];
}): string {
  const attrs = normalizarAtributosCategoria(cat.atributos);
  const tipoTextualAttr = attrs.find(
    (a) =>
      a.valor !== '' &&
      a.clave !== undefined &&
      a.clave
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .includes('tipo textual')
  );
  if (tipoTextualAttr?.valor) {
    return tipoTextualAttr.valor;
  }
  const firstWithValor = attrs.find((a) => a.valor !== '');
  if (firstWithValor?.valor) {
    return firstWithValor.valor;
  }
  return (cat.nombre || '').trim();
}

/**
 * Normaliza y ordena las categorías por pregunta inicial ascendente.
 */
export function ordenarCategoriasPorRango(
  categorias: CategoriaHabilidadRango[]
): CategoriaHabilidadRango[] {
  return [...(categorias || [])].sort((a, b) => a.desde - b.desde || a.hasta - b.hasta);
}

/**
 * Valida un esquema de categorías de habilidades por Grado + Área:
 * - Nombre descriptivo o grado/área definidos
 * - Al menos 1 categoría con nombre (o atributo con valor)
 * - Rangos designados libremente por el usuario (desde >= 1, hasta >= desde) sin superposiciones
 * - Atributos dinámicos con valor no vacío cuando tienen clave definida
 */
export function validarEsquemaCategoriasHabilidades(esquema: {
  nombre: string;
  grado?: number;
  categoriaAreaId?: number;
  totalPreguntas?: number;
  categorias: CategoriaHabilidadRango[];
}): { valido: boolean; error?: string } {
  const tieneGradoYArea =
    esquema.grado !== undefined &&
    esquema.categoriaAreaId !== undefined &&
    Number(esquema.grado) > 0 &&
    Number(esquema.categoriaAreaId) > 0;

  if (!tieneGradoYArea && (!esquema.nombre || !esquema.nombre.trim())) {
    return {
      valido: false,
      error: 'Debes seleccionar un grado y área o indicar un nombre descriptivo para el esquema.',
    };
  }

  if (esquema.grado !== undefined && (!Number.isInteger(Number(esquema.grado)) || Number(esquema.grado) < 1)) {
    return {
      valido: false,
      error: 'Debes seleccionar un grado válido.',
    };
  }

  if (
    esquema.categoriaAreaId !== undefined &&
    (!Number.isInteger(Number(esquema.categoriaAreaId)) || Number(esquema.categoriaAreaId) < 1)
  ) {
    return {
      valido: false,
      error: 'Debes seleccionar un área/categoría válida.',
    };
  }

  if (!esquema.categorias || esquema.categorias.length === 0) {
    return { valido: false, error: 'Debes configurar al menos una categoría de habilidades.' };
  }

  for (let i = 0; i < esquema.categorias.length; i++) {
    const cat = esquema.categorias[i];
    const attrs = normalizarAtributosCategoria(cat.atributos);
    const hasValorAttr = attrs.some((a) => a.valor !== '');

    for (let j = 0; j < attrs.length; j++) {
      if (attrs[j].clave && !attrs[j].valor) {
        return {
          valido: false,
          error: `En el bloque #${i + 1}, falta completar el valor para la propiedad "${attrs[j].clave}".`,
        };
      }
    }

    const displayNombre = resolverTituloCategoria(cat);
    if (!displayNombre) {
      return {
        valido: false,
        error: `El bloque #${i + 1} debe tener al menos una propiedad con valor (ej. Tipo textual).`,
      };
    }

    if (!Number.isInteger(cat.desde) || !Number.isInteger(cat.hasta)) {
      return {
        valido: false,
        error: `Los límites de preguntas en "${displayNombre}" deben ser números enteros.`,
      };
    }
    if (cat.desde < 1 || cat.hasta < cat.desde) {
      return {
        valido: false,
        error: `En "${displayNombre}", el rango (${cat.desde}–${cat.hasta}) es inválido.`,
      };
    }
    if (cat.hasta > 300) {
      return {
        valido: false,
        error: `En "${displayNombre}", la pregunta final (${cat.hasta}) no puede superar 300.`,
      };
    }
  }

  const ordenadas = ordenarCategoriasPorRango(esquema.categorias);

  for (let i = 0; i < ordenadas.length - 1; i++) {
    const actual = ordenadas[i];
    const siguiente = ordenadas[i + 1];
    const actualLabel = resolverTituloCategoria(actual) || `Bloque #${i + 1}`;
    const siguienteLabel = resolverTituloCategoria(siguiente) || `Bloque #${i + 2}`;

    if (siguiente.desde <= actual.hasta) {
      return {
        valido: false,
        error: `Los rangos se superponen entre "${actualLabel}" (${actual.desde}–${actual.hasta}) y "${siguienteLabel}" (${siguiente.desde}–${siguiente.hasta}).`,
      };
    }
  }

  return { valido: true };
}

/**
 * Resuelve el esquema y categorías activas para una evaluación dada.
 * Prioriza coincidencia por (grado, categoria) y mantiene fallback a `categoriaHabilidadesId`
 * para compatibilidad retroactiva con evaluaciones configuradas manualmente.
 */
export function resolverCategoriasParaEvaluacion(
  esquemas: EsquemaCategoriasHabilidades[],
  evaluacion?: Pick<Evaluaciones, 'categoriaHabilidadesId' | 'grado' | 'categoria'> | null,
  totalPreguntasActual?: number
): EsquemaCategoriasHabilidades | null {
  if (!evaluacion || !Array.isArray(esquemas) || esquemas.length === 0) {
    return null;
  }

  // 1. Resolución principal por Grado + Área/Categoría
  if (evaluacion.grado !== undefined && evaluacion.categoria !== undefined) {
    const porGradoYArea = esquemas.find(
      (e) =>
        e.grado !== undefined &&
        e.categoriaAreaId !== undefined &&
        Number(e.grado) === Number(evaluacion.grado) &&
        Number(e.categoriaAreaId) === Number(evaluacion.categoria)
    );
    if (porGradoYArea && Array.isArray(porGradoYArea.categorias) && porGradoYArea.categorias.length > 0) {
      return {
        ...porGradoYArea,
        categorias: ordenarCategoriasPorRango(porGradoYArea.categorias),
      };
    }
  }

  // 2. Fallback retroactivo por categoriaHabilidadesId heredado
  const esquemaId = evaluacion.categoriaHabilidadesId;
  if (!esquemaId) {
    return null;
  }

  const encontrado = esquemas.find((e) => e.id === esquemaId);
  if (!encontrado || !Array.isArray(encontrado.categorias) || encontrado.categorias.length === 0) {
    return null;
  }

  if (
    encontrado.grado === undefined &&
    encontrado.categoriaAreaId === undefined &&
    typeof encontrado.totalPreguntas === 'number' &&
    typeof totalPreguntasActual === 'number' &&
    totalPreguntasActual > 0 &&
    encontrado.totalPreguntas !== totalPreguntasActual
  ) {
    return null;
  }

  return {
    ...encontrado,
    categorias: ordenarCategoriasPorRango(encontrado.categorias),
  };
}

/**
 * Hook para gestionar esquemas independientes de Categorías de Habilidades en Firestore
 * (`configuraciones/categorias_habilidades`) y su asignación manual a evaluaciones.
 */
export const useCategoriasHabilidadesConfig = () => {
  const [esquemas, setEsquemas] = useState<EsquemaCategoriasHabilidades[]>([]);
  const [catalogosPorArea, setCatalogosPorArea] = useState<CatalogosValoresPorArea>({});
  const [colorNoAutonomia, setColorNoAutonomia] = useState<string>(DEFAULT_COLOR_NO_AUTONOMIA);
  const [paletaColores, setPaletaColores] = useState<string[]>(PALETA_CATEGORIAS_HABILIDADES);
  const [loading, setLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  useEffect(() => {
    let unsubscribe = () => {};
    try {
      if (!db || (Object.keys(db).length === 0 && !(db as any).app)) {
        setLoading(false);
        return;
      }

      const configDocRef = doc(db, 'configuraciones', 'categorias_habilidades');
      unsubscribe = onSnapshot(
        configDocRef,
        (snapshot) => {
          if (snapshot.exists()) {
            const data = snapshot.data() as CategoriasHabilidadesConfigDoc;
            if (data && Array.isArray(data.esquemas)) {
              setEsquemas(
                data.esquemas.map((esq) => ({
                  ...esq,
                  categorias: ordenarCategoriasPorRango(esq.categorias || []),
                }))
              );
            } else {
              setEsquemas([]);
            }
            setCatalogosPorArea(data?.catalogosPorArea || {});
            setColorNoAutonomia(
              typeof data?.colorNoAutonomia === 'string' && /^#[0-9a-fA-F]{6}$/.test(data.colorNoAutonomia)
                ? data.colorNoAutonomia
                : DEFAULT_COLOR_NO_AUTONOMIA
            );
            const rawPaleta = Array.isArray(data?.paletaColores)
              ? data.paletaColores
                  .map((c) => String(c || '').trim().toLowerCase())
                  .filter((c) => /^#[0-9a-f]{6}$/.test(c))
              : [];
            const uniquePaleta = Array.from(new Set(rawPaleta));
            setPaletaColores(
              uniquePaleta.length > 0 ? uniquePaleta : PALETA_CATEGORIAS_HABILIDADES
            );
          } else {
            setEsquemas([]);
            setCatalogosPorArea({});
            setColorNoAutonomia(DEFAULT_COLOR_NO_AUTONOMIA);
            setPaletaColores(PALETA_CATEGORIAS_HABILIDADES);
          }
          setLoading(false);
        },
        (err) => {
          console.warn(
            'No se pudo sincronizar configuraciones/categorias_habilidades en tiempo real:',
            err
          );
          setEsquemas([]);
          setCatalogosPorArea({});
          setLoading(false);
        }
      );
    } catch (err) {
      console.warn('Error al suscribir a configuraciones/categorias_habilidades:', err);
      setLoading(false);
    }

    return () => {
      unsubscribe();
    };
  }, []);

  const guardarEsquema = useCallback(
    async (
      esquemaInput: EsquemaCategoriasHabilidades,
      userEmail?: string
    ): Promise<{ ok: boolean; error?: string; esquema?: EsquemaCategoriasHabilidades }> => {
      const gradoNum =
        esquemaInput.grado !== undefined ? Number(esquemaInput.grado) : undefined;
      const areaNum =
        esquemaInput.categoriaAreaId !== undefined
          ? Number(esquemaInput.categoriaAreaId)
          : undefined;

      const resolvedId =
        gradoNum && areaNum ? buildEsquemaGradoAreaId(gradoNum, areaNum) : esquemaInput.id;

      const { totalPreguntas: _legacyTotal, ...restInput } = esquemaInput;

      const normalizado: EsquemaCategoriasHabilidades = {
        ...restInput,
        id: resolvedId,
        nombre: esquemaInput.nombre.trim(),
        ...(gradoNum ? { grado: gradoNum } : {}),
        ...(areaNum ? { categoriaAreaId: areaNum } : {}),
        ...(!gradoNum && !areaNum && _legacyTotal !== undefined
          ? { totalPreguntas: Number(_legacyTotal) }
          : {}),
        categorias: ordenarCategoriasPorRango(
          esquemaInput.categorias.map((c, idx) => {
            const attrsClean = normalizarAtributosCategoria(c.atributos).filter(
              (a) => a.valor !== ''
            );
            const tituloResuelto = resolverTituloCategoria({
              nombre: c.nombre,
              atributos: attrsClean,
            });
            return {
              ...c,
              nombre: tituloResuelto,
              desde: Number(c.desde),
              hasta: Number(c.hasta),
              color:
                c.color ||
                PALETA_CATEGORIAS_HABILIDADES[idx % PALETA_CATEGORIAS_HABILIDADES.length],
              ...(attrsClean.length > 0 ? { atributos: attrsClean } : { atributos: [] }),
            };
          })
        ),
        updatedAt: new Date().toISOString(),
        updatedBy: userEmail || 'admin',
      };

      const validacion = validarEsquemaCategoriasHabilidades(normalizado);
      if (!validacion.valido) {
        return { ok: false, error: validacion.error };
      }

      setIsSaving(true);
      try {
        const existe = esquemas.some((e) => e.id === normalizado.id);
        const siguienteLista = existe
          ? esquemas.map((e) => (e.id === normalizado.id ? normalizado : e))
          : [...esquemas, normalizado];

        const siguienteCatalogos = mergeCategoriasIntoCatalogosPorArea(
          catalogosPorArea,
          esquemas,
          areaNum,
          normalizado.categorias
        );

        const configDocRef = doc(db, 'configuraciones', 'categorias_habilidades');
        await setDoc(
          configDocRef,
          {
            esquemas: siguienteLista,
            catalogosPorArea: siguienteCatalogos,
            updatedAt: new Date().toISOString(),
            updatedBy: userEmail || 'admin',
          },
          { merge: true }
        );

        toast.success(
          existe
            ? `Esquema "${normalizado.nombre}" actualizado correctamente.`
            : `Esquema "${normalizado.nombre}" creado correctamente.`
        );
        return { ok: true, esquema: normalizado };
      } catch (err: any) {
        console.error('Error al guardar esquema de categorías de habilidades:', err);
        const message = err?.message || 'Error al guardar esquema en Firestore.';
        toast.error(message);
        return { ok: false, error: message };
      } finally {
        setIsSaving(false);
      }
    },
    [esquemas, catalogosPorArea]
  );

  const agregarValorCatalogoArea = useCallback(
    async (
      areaId: number,
      clave: string | undefined,
      valor: string,
      userEmail?: string
    ): Promise<boolean> => {
      const trimmedVal = String(valor || '').trim();
      if (!areaId || !trimmedVal) return false;

      const areaKey = String(Number(areaId));
      const catKey = getCatalogKeyForClave(clave);
      const actuales = obtenerValoresCatalogoParaAreaClave(
        catalogosPorArea,
        esquemas,
        areaId,
        clave
      );
      const siguientes = mergeUniqueCatalogValues(actuales, [trimmedVal]);

      const nextCatalogos: CatalogosValoresPorArea = {
        ...catalogosPorArea,
        [areaKey]: {
          ...(catalogosPorArea[areaKey] || {}),
          [catKey]: siguientes,
        },
      };

      setCatalogosPorArea(nextCatalogos);
      try {
        const configDocRef = doc(db, 'configuraciones', 'categorias_habilidades');
        await setDoc(
          configDocRef,
          {
            catalogosPorArea: nextCatalogos,
            updatedAt: new Date().toISOString(),
            updatedBy: userEmail || 'admin',
          },
          { merge: true }
        );
        return true;
      } catch (err) {
        console.error('Error al guardar valor en catálogo del área:', err);
        toast.error('No se pudo guardar el valor en el catálogo del área.');
        return false;
      }
    },
    [catalogosPorArea, esquemas]
  );

  const eliminarValorCatalogoArea = useCallback(
    async (
      areaId: number,
      clave: string | undefined,
      valor: string,
      userEmail?: string
    ): Promise<boolean> => {
      const trimmedVal = String(valor || '').trim();
      if (!areaId || !trimmedVal) return false;

      const areaKey = String(Number(areaId));
      const catKey = getCatalogKeyForClave(clave);
      const actuales = obtenerValoresCatalogoParaAreaClave(
        catalogosPorArea,
        esquemas,
        areaId,
        clave
      );
      const siguientes = actuales.filter(
        (item) => item.toLowerCase() !== trimmedVal.toLowerCase()
      );

      const nextCatalogos: CatalogosValoresPorArea = {
        ...catalogosPorArea,
        [areaKey]: {
          ...(catalogosPorArea[areaKey] || {}),
          [catKey]: siguientes,
        },
      };

      setCatalogosPorArea(nextCatalogos);
      try {
        const configDocRef = doc(db, 'configuraciones', 'categorias_habilidades');
        await setDoc(
          configDocRef,
          {
            catalogosPorArea: nextCatalogos,
            updatedAt: new Date().toISOString(),
            updatedBy: userEmail || 'admin',
          },
          { merge: true }
        );
        return true;
      } catch (err) {
        console.error('Error al quitar valor del catálogo del área:', err);
        toast.error('No se pudo quitar el valor del catálogo.');
        return false;
      }
    },
    [catalogosPorArea, esquemas]
  );

  const eliminarEsquema = useCallback(
    async (
      esquemaId: string,
      evaluacionesAsignadasIds: string[] = [],
      userEmail?: string
    ): Promise<boolean> => {
      setIsSaving(true);
      try {
        const siguienteLista = esquemas.filter((e) => e.id !== esquemaId);
        const configDocRef = doc(db, 'configuraciones', 'categorias_habilidades');
        await setDoc(
          configDocRef,
          {
            esquemas: siguienteLista,
            updatedAt: new Date().toISOString(),
            updatedBy: userEmail || 'admin',
          },
          { merge: true }
        );

        // Desasignar de evaluaciones vinculadas si existen
        if (evaluacionesAsignadasIds.length > 0) {
          const chunkSize = 400;
          for (let i = 0; i < evaluacionesAsignadasIds.length; i += chunkSize) {
            const batch = writeBatch(db);
            const slice = evaluacionesAsignadasIds.slice(i, i + chunkSize);
            slice.forEach((evalId) => {
              batch.update(doc(db, 'evaluaciones', evalId), {
                categoriaHabilidadesId: deleteField(),
              });
            });
            await batch.commit();
          }
        }

        toast.info('Esquema de categorías eliminado.');
        return true;
      } catch (err) {
        console.error('Error al eliminar esquema de categorías:', err);
        toast.error('No se pudo eliminar el esquema de categorías.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    [esquemas]
  );

  const cargarEvaluacionesConConteo = useCallback(async (): Promise<
    EvaluacionConConteoPreguntas[]
  > => {
    const snap = await getDocs(collection(db, 'evaluaciones'));
    const evalsBase: Evaluaciones[] = [];
    snap.forEach((d) => {
      evalsBase.push({ id: d.id, ...(d.data() as Evaluaciones) });
    });

    const resultados: EvaluacionConConteoPreguntas[] = [];
    const concurrency = 12;
    for (let i = 0; i < evalsBase.length; i += concurrency) {
      const grupo = evalsBase.slice(i, i + concurrency);
      const conteos = await Promise.all(
        grupo.map(async (ev) => {
          if (!ev.id) return { ...ev, id: '', totalPreguntas: 0 };
          try {
            const countSnap = await getCountFromServer(
              collection(db, 'evaluaciones', ev.id, 'preguntasRespuestas')
            );
            return {
              ...ev,
              id: ev.id,
              totalPreguntas: countSnap.data().count || 0,
            };
          } catch {
            return { ...ev, id: ev.id, totalPreguntas: 0 };
          }
        })
      );
      resultados.push(...conteos);
    }

    return resultados.sort((a, b) => {
      const yearDiff = Number(b.añoDelExamen || 0) - Number(a.añoDelExamen || 0);
      if (yearDiff !== 0) return yearDiff;
      return (a.nombre || '').localeCompare(b.nombre || '');
    });
  }, []);

  const asignarEsquemaAEvaluaciones = useCallback(
    async (
      esquemaId: string,
      selectedEvalIds: string[],
      evaluacionesEvaluadas: EvaluacionConConteoPreguntas[]
    ): Promise<{ ok: boolean; asignadas: number; desasignadas: number }> => {
      setIsSaving(true);
      try {
        const selectedSet = new Set(selectedEvalIds);
        const toAssign: string[] = [];
        const toUnassign: string[] = [];

        evaluacionesEvaluadas.forEach((ev) => {
          const yaTieneEsteEsquema = ev.categoriaHabilidadesId === esquemaId;
          const marcado = selectedSet.has(ev.id);
          if (marcado && !yaTieneEsteEsquema) {
            toAssign.push(ev.id);
          } else if (!marcado && yaTieneEsteEsquema) {
            toUnassign.push(ev.id);
          }
        });

        const operaciones = [
          ...toAssign.map((id) => ({ id, asignar: true })),
          ...toUnassign.map((id) => ({ id, asignar: false })),
        ];

        const chunkSize = 400;
        for (let i = 0; i < operaciones.length; i += chunkSize) {
          const batch = writeBatch(db);
          const slice = operaciones.slice(i, i + chunkSize);
          slice.forEach((op) => {
            const ref = doc(db, 'evaluaciones', op.id);
            if (op.asignar) {
              batch.update(ref, { categoriaHabilidadesId: esquemaId });
            } else {
              batch.update(ref, { categoriaHabilidadesId: deleteField() });
            }
          });
          await batch.commit();
        }

        toast.success(
          `Asignación guardada (${selectedEvalIds.length} evaluación${selectedEvalIds.length === 1 ? '' : 'es'} vinculada${selectedEvalIds.length === 1 ? '' : 's'}).`
        );
        return { ok: true, asignadas: toAssign.length, desasignadas: toUnassign.length };
      } catch (err) {
        console.error('Error al asignar esquema a evaluaciones:', err);
        toast.error('No se pudo actualizar la asignación en las evaluaciones.');
        return { ok: false, asignadas: 0, desasignadas: 0 };
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  const guardarColorNoAutonomia = useCallback(
    async (nuevoColor: string, userEmail?: string): Promise<boolean> => {
      const hex = /^#[0-9a-fA-F]{6}$/.test(nuevoColor)
        ? nuevoColor
        : DEFAULT_COLOR_NO_AUTONOMIA;
      setIsSaving(true);
      try {
        const configDocRef = doc(db, 'configuraciones', 'categorias_habilidades');
        await setDoc(
          configDocRef,
          {
            colorNoAutonomia: hex,
            updatedAt: new Date().toISOString(),
            ...(userEmail ? { updatedBy: userEmail } : {}),
          },
          { merge: true }
        );
        setColorNoAutonomia(hex);
        toast.success('Color para habilidades sin autonomía actualizado.');
        return true;
      } catch (err) {
        console.error('Error al guardar colorNoAutonomia:', err);
        toast.error('No se pudo guardar el color.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  const guardarPaletaColores = useCallback(
    async (nuevaPaleta: string[], userEmail?: string): Promise<boolean> => {
      const cleanList = Array.from(
        new Set(
          (nuevaPaleta || [])
            .map((c) => String(c || '').trim().toLowerCase())
            .filter((c) => /^#[0-9a-f]{6}$/.test(c))
        )
      );
      if (cleanList.length === 0) {
        toast.error('La paleta debe conservar al menos un color válido.');
        return false;
      }
      setIsSaving(true);
      try {
        const configDocRef = doc(db, 'configuraciones', 'categorias_habilidades');
        await setDoc(
          configDocRef,
          {
            paletaColores: cleanList,
            updatedAt: new Date().toISOString(),
            ...(userEmail ? { updatedBy: userEmail } : {}),
          },
          { merge: true }
        );
        setPaletaColores(cleanList);
        toast.success('Paleta de colores actualizada.');
        return true;
      } catch (err) {
        console.error('Error al guardar paletaColores:', err);
        toast.error('No se pudo guardar la paleta de colores.');
        return false;
      } finally {
        setIsSaving(false);
      }
    },
    []
  );

  return {
    esquemas,
    catalogosPorArea,
    colorNoAutonomia,
    paletaColores,
    loading,
    isSaving,
    guardarEsquema,
    guardarColorNoAutonomia,
    guardarPaletaColores,
    eliminarEsquema,
    agregarValorCatalogoArea,
    eliminarValorCatalogoArea,
    cargarEvaluacionesConConteo,
    asignarEsquemaAEvaluaciones,
  };
};
