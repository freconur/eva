import { fetchConsolidadoJson } from '../fetchConsolidadoJson';

describe('fetchConsolidadoJson', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.resetAllMocks();
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  it('usa el proxy del mismo origen sin llamar al URL externo de Storage cuando responde ok', async () => {
    const mockFetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ success: true, data: [{ id: 'dir-1', sumaPuntajes: 100 }] }),
    });
    global.fetch = mockFetch as any;

    const result = await fetchConsolidadoJson(
      'eval-edi',
      'directores_2026_3',
      'https://storage.googleapis.com/evaluaciones-ugel.firebasestorage.app/test.json'
    );

    expect(mockFetch).toHaveBeenCalledTimes(1);
    expect(mockFetch).toHaveBeenCalledWith(
      '/api/reportes/consolidado-json?evalId=eval-edi&docId=directores_2026_3'
    );
    expect(result).toEqual({
      success: true,
      data: [{ id: 'dir-1', sumaPuntajes: 100 }],
    });
  });

  it('usa el fallback directo respetando query params previos si el proxy no responde ok', async () => {
    const mockFetch = jest
      .fn()
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ success: true, data: [{ id: 'dir-2' }] }),
      });
    global.fetch = mockFetch as any;

    const result = await fetchConsolidadoJson(
      'eval-edi',
      'directores_2026_3',
      'https://firebasestorage.googleapis.com/v0/b/bucket/o/file.json?alt=media&token=abc'
    );

    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[1][0]).toMatch(
      /^https:\/\/firebasestorage\.googleapis\.com\/v0\/b\/bucket\/o\/file\.json\?alt=media&token=abc&t=\d+$/
    );
    expect(result).toEqual({ success: true, data: [{ id: 'dir-2' }] });
  });

  it('retorna null sin lanzar error si tanto el proxy como el fallback fallan (ej. CORS)', async () => {
    const mockFetch = jest
      .fn()
      .mockRejectedValueOnce(new Error('network error'))
      .mockRejectedValueOnce(new TypeError('Failed to fetch'));
    global.fetch = mockFetch as any;

    const result = await fetchConsolidadoJson(
      'eval-edi',
      'directores_2026_3',
      'https://storage.googleapis.com/evaluaciones-ugel.firebasestorage.app/test.json'
    );

    expect(result).toBeNull();
  });
});
