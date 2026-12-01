export interface TipoCambioResponse {
  rate: number;
  source: string;
  updatedAt: string;
  isFallback: boolean;
}

const FALLBACK_RATE = 3.5;

function isValidPenRate(val: unknown): val is number {
  return typeof val === 'number' && Number.isFinite(val) && val > 1 && val < 10;
}

async function fetchWithTimeout(url: string, timeoutMs = 4500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Obtiene el tipo de cambio oficial USD -> PEN desde APIs públicas HTTPS seguras
 * (sin claves ni exposición de credenciales), con respaldo automático.
 */
export async function fetchTipoCambioUsdPen(): Promise<TipoCambioResponse> {
  // 1. Fuente principal: ExchangeRate-API Open Access
  try {
    const res = await fetchWithTimeout('https://open.er-api.com/v6/latest/USD');
    if (res.ok) {
      const data = await res.json();
      const rate = Number(data?.rates?.PEN);
      if (isValidPenRate(rate)) {
        return {
          rate: Number(rate.toFixed(3)),
          source: 'open.er-api.com',
          updatedAt: data?.time_last_update_utc || new Date().toISOString(),
          isFallback: false,
        };
      }
    }
  } catch {
    // Continuar al respaldo
  }

  // 2. Respaldo CDN estático: fawazahmed0 currency-api
  try {
    const res = await fetchWithTimeout(
      'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json'
    );
    if (res.ok) {
      const data = await res.json();
      const rate = Number(data?.usd?.pen);
      if (isValidPenRate(rate)) {
        return {
          rate: Number(rate.toFixed(3)),
          source: 'currency-api (jsDelivr)',
          updatedAt: data?.date || new Date().toISOString(),
          isFallback: false,
        };
      }
    }
  } catch {
    // Usar valor referencial seguro
  }

  return {
    rate: FALLBACK_RATE,
    source: 'referencial',
    updatedAt: new Date().toISOString(),
    isFallback: true,
  };
}
