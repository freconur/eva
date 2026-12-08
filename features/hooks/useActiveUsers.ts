import { useCallback, useEffect, useRef, useState } from 'react';

interface ActiveUsersState {
  activeUsers: number;
  isLoading: boolean;
  error: string | null;
  lastUpdated: number | null;
}

const DEFAULT_POLL_INTERVAL_MS = 180000; // 3 minutos

export const useActiveUsers = (pollIntervalMs: number = DEFAULT_POLL_INTERVAL_MS) => {
  const [state, setState] = useState<ActiveUsersState>({
    activeUsers: 0,
    isLoading: true,
    error: null,
    lastUpdated: null,
  });

  const lastFetchedAtRef = useRef<number>(0);
  const inFlightRef = useRef<boolean>(false);

  const fetchActiveUsers = useCallback(async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    try {
      const res = await fetch('/api/analytics/realtime');
      if (!res.ok) {
        throw new Error(`HTTP error! status: ${res.status}`);
      }
      const data = await res.json();
      lastFetchedAtRef.current = Date.now();
      setState({
        activeUsers: data.activeUsers ?? 0,
        isLoading: false,
        error: data.error || null,
        lastUpdated: data.lastUpdated || Date.now(),
      });
    } catch (err: any) {
      console.warn('Error al obtener usuarios activos:', err);
      lastFetchedAtRef.current = Date.now();
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: err?.message || 'Error de conexión',
      }));
    } finally {
      inFlightRef.current = false;
    }
  }, []);

  useEffect(() => {
    const isHidden = () =>
      typeof document !== 'undefined' && document.visibilityState === 'hidden';

    // Consultar solo si la pestaña está visible
    if (!isHidden()) {
      fetchActiveUsers();
    }

    const interval = setInterval(() => {
      if (!isHidden()) {
        fetchActiveUsers();
      }
    }, pollIntervalMs);

    const handleVisibilityChange = () => {
      if (!isHidden() && Date.now() - lastFetchedAtRef.current >= pollIntervalMs) {
        fetchActiveUsers();
      }
    };

    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityChange);
    }

    return () => {
      clearInterval(interval);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityChange);
      }
    };
  }, [fetchActiveUsers, pollIntervalMs]);

  return {
    ...state,
    refetch: fetchActiveUsers,
  };
};

export default useActiveUsers;
