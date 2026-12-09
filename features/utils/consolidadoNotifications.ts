import { useEffect } from 'react';
import { doc, getFirestore, onSnapshot } from 'firebase/firestore';
import { toast } from 'react-toastify';

interface PendingConsolidadoJob {
  evalId: string;
  docId: string;
  label: string;
  startedAt: number;
}

const STORAGE_KEY = 'eva_pending_consolidados_v1';
const JOB_MAX_AGE_MS = 5 * 60 * 1000;

const activeListeners = new Map<string, () => void>();
const listenersSet = new Set<() => void>();

function readJobs(): PendingConsolidadoJob[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const now = Date.now();
    return parsed.filter(
      (j: any) =>
        j &&
        typeof j.evalId === 'string' &&
        typeof j.docId === 'string' &&
        typeof j.startedAt === 'number' &&
        now - j.startedAt < JOB_MAX_AGE_MS
    );
  } catch {
    return [];
  }
}

function writeJobs(jobs: PendingConsolidadoJob[]) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(jobs));
  } catch {
    // noop
  }
  listenersSet.forEach((cb) => cb());
}

function getJobKey(evalId: string, docId: string) {
  return `${evalId}::${docId}`;
}

export function trackPendingConsolidado(job: Omit<PendingConsolidadoJob, 'startedAt'>) {
  if (typeof window === 'undefined') return;
  const jobs = readJobs().filter((j) => getJobKey(j.evalId, j.docId) !== getJobKey(job.evalId, job.docId));
  jobs.push({ ...job, startedAt: Date.now() });
  writeJobs(jobs);
}

export function clearPendingConsolidado(evalId: string, docId: string) {
  if (typeof window === 'undefined') return;
  const key = getJobKey(evalId, docId);
  const unsub = activeListeners.get(key);
  if (unsub) {
    unsub();
    activeListeners.delete(key);
  }
  const jobs = readJobs().filter((j) => getJobKey(j.evalId, j.docId) !== key);
  writeJobs(jobs);
}

export const ConsolidadoNotificationWatcher = () => {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const syncWatchers = () => {
      const jobs = readJobs();
      const currentKeys = new Set(jobs.map((j) => getJobKey(j.evalId, j.docId)));

      // Limpiar listeners obsoletos
      Array.from(activeListeners.entries()).forEach(([key, unsub]) => {
        if (!currentKeys.has(key)) {
          unsub();
          activeListeners.delete(key);
        }
      });

      const db = getFirestore();
      jobs.forEach((job) => {
        const key = getJobKey(job.evalId, job.docId);
        if (activeListeners.has(key)) return;

        const ref = doc(db, 'evaluaciones', job.evalId, 'consolidados', job.docId);
        const unsub = onSnapshot(
          ref,
          (snap) => {
            if (!snap.exists()) return;
            const data = snap.data() || {};
            const updatedAt = typeof data.updatedAt === 'number' ? data.updatedAt : 0;
            if (!data.isUpdating && typeof data.chunkCount === 'number' && updatedAt >= job.startedAt) {
              clearPendingConsolidado(job.evalId, job.docId);
              toast.success(`Consolidado "${job.label}" listo para visualizar.`, {
                autoClose: 6000,
              });
            }
          },
          () => {
            clearPendingConsolidado(job.evalId, job.docId);
          }
        );
        activeListeners.set(key, unsub);
      });
    };

    syncWatchers();
    listenersSet.add(syncWatchers);
    return () => {
      listenersSet.delete(syncWatchers);
      Array.from(activeListeners.values()).forEach((unsub) => unsub());
      activeListeners.clear();
    };
  }, []);

  return null;
};
