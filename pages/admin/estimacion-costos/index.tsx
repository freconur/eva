import Head from 'next/head';
import EstimacionCostosDashboard from '@/components/matriz-costos/EstimacionCostosDashboard';

export default function EstimacionCostosPage() {
  return (
    <>
      <Head>
        <title>Estimación de Costos Cloud | EVA</title>
      </Head>
      <EstimacionCostosDashboard />
    </>
  );
}
