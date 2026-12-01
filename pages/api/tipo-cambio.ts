import type { NextApiRequest, NextApiResponse } from 'next';
import { fetchTipoCambioUsdPen, TipoCambioResponse } from '@/features/utils/tipoCambioService';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<TipoCambioResponse | { error: string }>
) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Método no permitido' });
  }

  const data = await fetchTipoCambioUsdPen();
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
  return res.status(200).json(data);
}
