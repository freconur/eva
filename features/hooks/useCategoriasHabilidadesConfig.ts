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
  CategoriaHabilidadRango,
  EsquemaCategoriasHabilidades,
  Evaluaciones,
} from '@/features/types/types';

export interface CategoriasHabilidadesConfigDoc {
  esquemas: EsquemaCategoriasHabilidades[];
  updatedAt?: string;
  updatedBy?: string;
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

/**
 * Normaliza y ordena las categorías por pregunta inicial ascendente.
 */
export function ordenarCategoriasPorRango(
  categorias: CategoriaHabilidadRango[]
): CategoriaHabilidadRango[] {
  return [...(categorias || [])].sort((a, b) => a.desde - b.desde || a.hasta - b.hasta);
}

/**
 * Valida un esquema de categorías de habilidades:
 * - Nombre no vacío
 * - totalPreguntas >= 1 (entero)
 * - Al menos 1 categoría con nombre válido
 * - Rangos contiguos sin huecos ni solapamientos cubriendo exactamente 1..totalPreguntas
 */
export function validarEsquemaCategoriasHabilidades(esquema: {
  nombre: string;
  totalPreguntas: number;
  categorias: CategoriaHabilidadRango[];
}): { valido: boolean; error?: string } {
  if (!esquema.nombre || !esquema.nombre.trim()) {
    return { valido: false, error: 'El esquema debe tener un nombre descriptivo.' };
  }

  const total = Number(esquema.totalPreguntas);
  if (!Number.isInteger(total) || total < 1 || total > 300) {
    return {
      valido: false,
      error: 'La cantidad total de preguntas debe ser un número entero entre 1 y 300.',
    };
  }

  if (!esquema.categorias || esquema.categorias.length === 0) {
    return { valido: false, error: 'Debes configurar al menos una categoría de habilidades.' };
  }

  for (let i = 0; i < esquema.categorias.length; i++) {
    const cat = esquema.categorias[i];
    if (!cat.nombre || !cat.nombre.trim()) {
      return {
        valido: false,
        error: `La categoría #${i + 1} debe tener un nombre válido.`,
      };
    }
    if (!Number.isInteger(cat.desde) || !Number.isInteger(cat.hasta)) {
      return {
        valido: false,
        error: `Los límites de preguntas en "${cat.nombre}" deben ser números enteros.`,
      };
    }
    if (cat.desde < 1 || cat.hasta < cat.desde) {
      return {
        valido: false,
        error: `En "${cat.nombre}", el rango (${cat.desde}–${cat.hasta}) es inválido.`,
      };
    }
    if (cat.hasta > total) {
      return {
        valido: false,
        error: `En "${cat.nombre}", la pregunta final (${cat.hasta}) supera el total configurado (${total}).`,
      };
    }
  }

  const ordenadas = ordenarCategoriasPorRango(esquema.categorias);

  if (ordenadas[0].desde !== 1) {
    return {
      valido: false,
      error: `La primera categoría ("${ordenadas[0].nombre}") debe iniciar en la pregunta 1.`,
    };
  }

  for (let i = 0; i < ordenadas.length - 1; i++) {
    const actual = ordenadas[i];
    const siguiente = ordenadas[i + 1];
    if (siguiente.desde <= actual.hasta) {
      return {
        valido: false,
        error: `Los rangos se superponen entre "${actual.nombre}" (${actual.desde}–${actual.hasta}) y "${siguiente.nombre}" (${siguiente.desde}–${siguiente.hasta}).`,
      };
    }
    if (siguiente.desde !== actual.hasta + 1) {
      return {
        valido: false,
        error: `Hay preguntas sin asignar entre "${actual.nombre}" (hasta ${actual.hasta}) y "${siguiente.nombre}" (desde ${siguiente.desde}).`,
      };
    }
  }

  const ultima = ordenadas[ordenadas.length - 1];
  if (ultima.hasta !== total) {
    return {
      valido: false,
      error: `La última categoría ("${ultima.nombre}") debe terminar en la pregunta ${total} (actualmente termina en ${ultima.hasta}).`,
    };
  }

  return { valido: true };
}

/**
 * Resuelve el esquema y categorías activas para una evaluación dada.
 * Devuelve null si la evaluación no tiene un esquema asignado o si no coincide.
 */
export function resolverCategoriasParaEvaluacion(
  esquemas: EsquemaCategoriasHabilidades[],
  evaluacion?: Pick<Evaluaciones, 'categoriaHabilidadesId'> | null,
  totalPreguntasActual?: number
): EsquemaCategoriasHabilidades | null {
  const esquemaId = evaluacion?.categoriaHabilidadesId;
  if (!esquemaId || !Array.isArray(esquemas) || esquemas.length === 0) {
    return null;
  }

  const encontrado = esquemas.find((e) => e.id === esquemaId);
  if (!encontrado || !Array.isArray(encontrado.categorias) || encontrado.categorias.length === 0) {
    return null;
  }

  if (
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
          } else {
            setEsquemas([]);
          }
          setLoading(false);
        },
        (err) => {
          console.warn(
            'No se pudo sincronizar configuraciones/categorias_habilidades en tiempo real:',
            err
          );
          setEsquemas([]);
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
      const normalizado: EsquemaCategoriasHabilidades = {
        ...esquemaInput,
        nombre: esquemaInput.nombre.trim(),
        totalPreguntas: Number(esquemaInput.totalPreguntas),
        categorias: ordenarCategoriasPorRango(
          esquemaInput.categorias.map((c, idx) => ({
            ...c,
            nombre: c.nombre.trim(),
            desde: Number(c.desde),
            hasta: Number(c.hasta),
            color:
              c.color ||
              PALETA_CATEGORIAS_HABILIDADES[idx % PALETA_CATEGORIAS_HABILIDADES.length],
          }))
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
    [esquemas]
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

  return {
    esquemas,
    loading,
    isSaving,
    guardarEsquema,
    eliminarEsquema,
    cargarEvaluacionesConConteo,
    asignarEsquemaAEvaluaciones,
  };
};
