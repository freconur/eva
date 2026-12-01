import { fetchTipoCambioUsdPen } from '../tipoCambioService';

describe('tipoCambioService - fetchTipoCambioUsdPen', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('obtiene el tipo de cambio USD -> PEN desde la fuente primaria', async () => {
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        result: 'success',
        rates: { PEN: 3.469812 },
        time_last_update_utc: 'Fri, 27 Nov 2026 00:02:31 +0000',
      }),
    }) as any;

    const data = await fetchTipoCambioUsdPen();
    expect(data.rate).toBe(3.47);
    expect(data.source).toBe('open.er-api.com');
    expect(data.isFallback).toBe(false);
  });

  it('usa la fuente de respaldo si falla la primaria', async () => {
    global.fetch = jest
      .fn()
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          date: '2026-11-27',
          usd: { pen: 3.481 },
        }),
      }) as any;

    const data = await fetchTipoCambioUsdPen();
    expect(data.rate).toBe(3.481);
    expect(data.source).toContain('jsDelivr');
    expect(data.isFallback).toBe(false);
  });

  it('retorna el valor referencial si fallan ambas APIs', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Offline')) as any;

    const data = await fetchTipoCambioUsdPen();
    expect(data.rate).toBe(3.5);
    expect(data.isFallback).toBe(true);
  });
});
