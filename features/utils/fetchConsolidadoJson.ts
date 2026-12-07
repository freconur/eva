/**
 * Descarga un archivo JSON de consolidados de Firebase Storage usando el endpoint
 * proxy del mismo origen (`/api/reportes/consolidado-json`) para evitar bloqueos CORS
 * en navegadores (como en localhost), con fallback opcional al URL directo.
 */
export const fetchConsolidadoJson = async (
  evalId: string,
  docId: string,
  directUrl?: string
): Promise<any | null> => {
  const cleanEvalId = (evalId || '').trim();
  const cleanDocId = (docId || '').trim();

  if (cleanEvalId && cleanDocId) {
    try {
      const params = new URLSearchParams({
        evalId: cleanEvalId,
        docId: cleanDocId,
      });
      const response = await fetch(`/api/reportes/consolidado-json?${params.toString()}`);
      if (response.ok) {
        return await response.json();
      }
    } catch {
      // Continuar al fallback directo si estuviera disponible
    }
  }

  if (directUrl) {
    try {
      const separator = directUrl.includes('?') ? '&' : '?';
      const response = await fetch(`${directUrl}${separator}t=${Date.now()}`);
      if (response.ok) {
        return await response.json();
      }
    } catch {
      // Ignorar fallo de CORS o red en fallback
    }
  }

  return null;
};
