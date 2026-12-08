import {
  Firestore,
  collection,
  doc,
  getDoc,
  getDocs,
} from 'firebase/firestore';
import { fetchConsolidadoJson } from './fetchConsolidadoJson';

export interface StageConsolidadosResult {
  directoresList: any[];
  regionStatsMap: Map<number, any>;
  consolidadoDoc?: any;
  resolvedMonth?: number;
}

const mapRegionDocs = (snap: any): Map<number, any> => {
  const map = new Map<number, any>();
  if (!snap || snap.empty) return map;
  snap.forEach((d: any) => {
    const data = d.data();
    const rId =
      data.region !== undefined && data.region !== null ? Number(data.region) : Number(d.id);
    if (!isNaN(rId)) {
      map.set(rId, data);
    }
  });
  return map;
};

/**
 * Carga en paralelo los consolidados de directores y regiones de una evaluación,
 * priorizando el mes principal (`candidateMonths[0]`) y consultando meses alternativos
 * en paralelo solo si el mes principal no devolvió resultados.
 */
export const fetchStageConsolidados = async (
  db: Firestore,
  evalId: string,
  targetYear: number,
  candidateMonths: number[]
): Promise<StageConsolidadosResult> => {
  const primaryMonth = candidateMonths[0];
  const fallbackMonths = primaryMonth ? candidateMonths.slice(1) : candidateMonths;

  const safeGetDocs = async (path: string) => {
    try {
      return await getDocs(collection(db, path));
    } catch {
      return null;
    }
  };

  const safeGetDoc = async (path: string, id: string) => {
    try {
      return await getDoc(doc(db, path, id));
    } catch {
      return null;
    }
  };

  // Fase 1: Consultar en paralelo colecciones base + mes principal de la evaluación
  const [
    plainDirsSnap,
    plainRegSnap,
    primaryDirsSnap,
    primaryConsolidadoDoc,
    primaryRegSnap,
  ] = await Promise.all([
    safeGetDocs(`evaluaciones/${evalId}/consolidados_realtime_directores`),
    safeGetDocs(`evaluaciones/${evalId}/consolidados_realtime_regiones`),
    primaryMonth
      ? safeGetDocs(`evaluaciones/${evalId}/consolidados_realtime_directores_${targetYear}_${primaryMonth}`)
      : Promise.resolve(null),
    primaryMonth
      ? safeGetDoc(`evaluaciones/${evalId}/consolidados`, `directores_${targetYear}_${primaryMonth}`)
      : Promise.resolve(null),
    primaryMonth
      ? safeGetDocs(`evaluaciones/${evalId}/consolidados_realtime_regiones_${targetYear}_${primaryMonth}`)
      : Promise.resolve(null),
  ]);

  let directoresList: any[] = [];
  let consolidadoDocData: any = undefined;
  let resolvedMonth: number | undefined = primaryMonth;

  if (plainDirsSnap && !plainDirsSnap.empty) {
    plainDirsSnap.forEach((docSnap: any) => {
      directoresList.push({ id: docSnap.id, ...docSnap.data() });
    });
  } else if (primaryDirsSnap && !primaryDirsSnap.empty) {
    primaryDirsSnap.forEach((docSnap: any) => {
      directoresList.push({ id: docSnap.id, ...docSnap.data() });
    });
  } else if (primaryConsolidadoDoc && primaryConsolidadoDoc.exists() && primaryMonth) {
    consolidadoDocData = primaryConsolidadoDoc.data();
    const url = consolidadoDocData?.url;
    if (url) {
      const res = await fetchConsolidadoJson(
        evalId,
        `directores_${targetYear}_${primaryMonth}`,
        url
      );
      if (res?.success && Array.isArray(res?.data)) {
        directoresList = res.data;
      }
    }
  }

  let regionStatsMap = mapRegionDocs(primaryRegSnap);
  if (regionStatsMap.size === 0) {
    regionStatsMap = mapRegionDocs(plainRegSnap);
  }

  // Fase 2 (solo si falta alguno de los dos): consultar meses alternativos en paralelo
  if (fallbackMonths.length > 0 && (directoresList.length === 0 || regionStatsMap.size === 0)) {
    const needDirs = directoresList.length === 0;
    const needRegs = regionStatsMap.size === 0;

    const fallbackResults = await Promise.all(
      fallbackMonths.map(async (testM) => {
        const [dirsSnap, regSnap, jsonDoc] = await Promise.all([
          needDirs
            ? safeGetDocs(`evaluaciones/${evalId}/consolidados_realtime_directores_${targetYear}_${testM}`)
            : Promise.resolve(null),
          needRegs
            ? safeGetDocs(`evaluaciones/${evalId}/consolidados_realtime_regiones_${targetYear}_${testM}`)
            : Promise.resolve(null),
          needDirs
            ? safeGetDoc(`evaluaciones/${evalId}/consolidados`, `directores_${targetYear}_${testM}`)
            : Promise.resolve(null),
        ]);
        return { testM, dirsSnap, regSnap, jsonDoc };
      })
    );

    if (needDirs) {
      // Priorizar consolidados_realtime_directores si alguno tiene datos
      const hitRealtime = fallbackResults.find((r) => r.dirsSnap && !r.dirsSnap.empty);
      if (hitRealtime?.dirsSnap) {
        hitRealtime.dirsSnap.forEach((docSnap: any) => {
          directoresList.push({ id: docSnap.id, ...docSnap.data() });
        });
      } else {
        // Fallback a JSON en Storage
        for (const r of fallbackResults) {
          if (r.jsonDoc && r.jsonDoc.exists()) {
            const jData = r.jsonDoc.data();
            const url = jData?.url;
            if (url) {
              const res = await fetchConsolidadoJson(
                evalId,
                `directores_${targetYear}_${r.testM}`,
                url
              );
              if (res?.success && Array.isArray(res?.data)) {
                directoresList = res.data;
                consolidadoDocData = jData;
                resolvedMonth = r.testM;
                break;
              }
            }
          }
        }
      }
    }

    if (needRegs) {
      const hitReg = fallbackResults.find((r) => r.regSnap && !r.regSnap.empty);
      if (hitReg?.regSnap) {
        regionStatsMap = mapRegionDocs(hitReg.regSnap);
        resolvedMonth = hitReg.testM;
      }
    }
  }

  return { directoresList, regionStatsMap, consolidadoDoc: consolidadoDocData, resolvedMonth };
};
