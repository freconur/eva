import { renderHook, act } from '@testing-library/react';
import { useActiveUsers } from '../useActiveUsers';

describe('useActiveUsers', () => {
  const originalFetch = global.fetch;
  let visibilityStateValue: DocumentVisibilityState = 'visible';

  beforeEach(() => {
    jest.useFakeTimers();
    visibilityStateValue = 'visible';
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => visibilityStateValue,
    });
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ activeUsers: 12, lastUpdated: 1000 }),
    }) as jest.Mock;
  });

  afterEach(() => {
    jest.useRealTimers();
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('consulta al montar cuando la pestaña está visible y pausa polling en segundo plano', async () => {
    const { result } = renderHook(() => useActiveUsers(180000));

    await act(async () => {
      await Promise.resolve();
    });

    expect(global.fetch).toHaveBeenCalledTimes(1);
    expect(result.current.activeUsers).toBe(12);

    // Ocultar pestaña: el intervalo no debe disparar peticiones
    visibilityStateValue = 'hidden';
    await act(async () => {
      jest.advanceTimersByTime(360000);
      await Promise.resolve();
    });

    expect(global.fetch).toHaveBeenCalledTimes(1);

    // Volver a pestaña visible habiendo transcurrido el intervalo: debe refrescar
    visibilityStateValue = 'visible';
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
      await Promise.resolve();
    });

    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});
