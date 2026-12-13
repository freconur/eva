import { useCallback, useEffect, useState } from 'react';
import {
  deleteField,
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
} from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';

export interface FodaData {
  fortalezas?: string;
  oportunidades?: string;
  debilidades?: string;
  amenazas?: string;
}

export interface ArbolProblemasData {
  problemaCentral?: string;
  causas?: string[];
  efectos?: string[];
}

export interface ArbolObjetivosData {
  objetivoCentral?: string;
  medios?: string[];
  fines?: string[];
}

export interface ProyeccionData {
  meta?: number;
  acciones?: string;
  responsable?: string;
  etapas?: Record<string, string | number>;
}

export interface FilaMatrizDocente {
  objetivo?: string;
  foda?: FodaData;
  arbolProblemas?: ArbolProblemasData;
  arbolObjetivos?: ArbolObjetivosData;
  proyeccion?: ProyeccionData;
}

export interface GestionEstrategicaDocenteDoc {
  docenteId: string;
  institucionId?: string;
  anio: number;
  updatedAt?: Timestamp;
  filas: Record<string, FilaMatrizDocente>;
}

const COLLECTION_NAME = 'gestion_estrategica_docentes';

function isEmptyValue(value: unknown): boolean {
  if (value === undefined || value === null) return true;
  if (typeof value === 'string') return value.trim() === '';
  if (Array.isArray(value)) return value.length === 0;
  return false;
}

export function useGestionEstrategicaDocenteData(
  docenteId?: string,
  anio?: number,
  institucionId?: string
) {
  const [filas, setFilas] = useState<Record<string, FilaMatrizDocente>>({});
  const [loading, setLoading] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [docExists, setDocExists] = useState<boolean>(false);

  const docId = docenteId && anio ? `${docenteId}_${anio}` : null;

  useEffect(() => {
    if (!docId) {
      setFilas({});
      setDocExists(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);

    getDoc(doc(db, COLLECTION_NAME, docId))
      .then((snap) => {
        if (cancelled) return;
        if (snap.exists()) {
          const data = snap.data() as Partial<GestionEstrategicaDocenteDoc>;
          setFilas(data.filas ?? {});
          setDocExists(true);
        } else {
          setFilas({});
          setDocExists(false);
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Error al cargar matrices del docente:', err);
        setError('No se pudo cargar la información de las matrices.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [docId]);

  /**
   * Actualiza un campo puntual dentro de `filas.{filaKey}.{fieldPath}` usando dot-notation
   * para minimizar escrituras y omite valores vacíos con `deleteField()`.
   */
  const updateFilaCampo = useCallback(
    async (filaKey: string, fieldPath: string, value: unknown) => {
      if (!docId || !docenteId || !anio) return;

      const empty = isEmptyValue(value);

      // Actualización optimista en memoria
      setFilas((prev) => {
        const currentFila = { ...(prev[filaKey] ?? {}) } as Record<string, unknown>;
        const parts = fieldPath.split('.');
        if (parts.length === 1) {
          if (empty) delete currentFila[parts[0]];
          else currentFila[parts[0]] = value;
        } else if (parts.length === 2) {
          const [section, key] = parts;
          const currentSection = {
            ...((currentFila[section] as Record<string, unknown>) ?? {}),
          };
          if (empty) delete currentSection[key];
          else currentSection[key] = value;
          currentFila[section] = currentSection;
        }
        return { ...prev, [filaKey]: currentFila as FilaMatrizDocente };
      });

      setSaving(true);
      setError(null);

      try {
        const docRef = doc(db, COLLECTION_NAME, docId);
        const dotPath = `filas.${filaKey}.${fieldPath}`;

        if (!docExists) {
          if (empty) return;
          const parts = fieldPath.split('.');
          const nestedFila: Record<string, unknown> =
            parts.length === 2
              ? { [parts[0]]: { [parts[1]]: value } }
              : { [parts[0]]: value };

          await setDoc(
            docRef,
            {
              docenteId,
              ...(institucionId ? { institucionId } : {}),
              anio,
              updatedAt: serverTimestamp(),
              filas: { [filaKey]: nestedFila },
            },
            { merge: true }
          );
          setDocExists(true);
        } else {
          await updateDoc(docRef, {
            [dotPath]: empty ? deleteField() : value,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        console.error('Error al guardar campo de matriz:', err);
        setError('No se pudo guardar el cambio.');
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [docId, docenteId, anio, institucionId, docExists]
  );

  return {
    filas,
    loading,
    saving,
    error,
    updateFilaCampo,
  };
}
