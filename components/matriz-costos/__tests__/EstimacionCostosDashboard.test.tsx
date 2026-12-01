import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { httpsCallable } from 'firebase/functions';
import EstimacionCostosDashboard from '../EstimacionCostosDashboard';
import {
  exportarEstimacionCostosExcel,
  exportarEstimacionCostosPDF,
} from '@/features/utils/exportarEstimacionCostos';

jest.mock('@/features/utils/exportarEstimacionCostos', () => ({
  exportarEstimacionCostosPDF: jest.fn(),
  exportarEstimacionCostosExcel: jest.fn(),
}));

const mockPush = jest.fn();
jest.mock('next/router', () => ({
  useRouter: () => ({
    push: mockPush,
    pathname: '/admin/estimacion-costos',
  }),
}));

jest.mock('@/firebase/firebase.config', () => ({
  functions: {},
}));

jest.mock('firebase/functions', () => ({
  httpsCallable: jest.fn(),
}));

const mockUseGlobalContext = jest.fn();
jest.mock('@/features/context/GlolbalContext', () => ({
  useGlobalContext: () => mockUseGlobalContext(),
}));

describe('EstimacionCostosDashboard', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        rate: 3.47,
        source: 'open.er-api.com',
        updatedAt: '2026-11-27T00:02:31Z',
        isFallback: false,
      }),
    }) as any;
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('muestra Acceso Restringido para cualquier usuario distinto a DNI 47163626 con rol 4', () => {
    mockUseGlobalContext.mockReturnValue({
      currentUserData: { rol: 4, dni: '99999999', nombres: 'Otro Admin' },
    });

    render(<EstimacionCostosDashboard />);

    expect(screen.getByText('Acceso Restringido')).toBeInTheDocument();
    expect(screen.queryByText('Estimación de Costos en la Nube')).not.toBeInTheDocument();
  });

  it('permite acceso al desarrollador 47163626 y recalcula al cambiar volumen de estudiantes', async () => {
    mockUseGlobalContext.mockReturnValue({
      currentUserData: { rol: 4, dni: '47163626', nombres: 'Dev' },
    });

    render(<EstimacionCostosDashboard />);

    expect(await screen.findByText(/Fuente: open\.er-api\.com/i)).toBeInTheDocument();
    expect(
      screen.getByRole('heading', { name: /Estimación de Costos en la Nube/i })
    ).toBeInTheDocument();

    const btn100k = screen.getByRole('button', { name: '100,000' });
    fireEvent.click(btn100k);

    const inputEstudiantes = screen.getByLabelText(
      /Cantidad exacta de estudiantes convocados/i
    ) as HTMLInputElement;
    expect(inputEstudiantes.value).toBe('100000');
  });

  it('abre el modal estático del padrón por UGEL y permite simular una región', async () => {
    mockUseGlobalContext.mockReturnValue({
      currentUserData: { rol: 4, dni: '47163626', nombres: 'Dev' },
    });

    render(<EstimacionCostosDashboard />);
    expect(await screen.findByText(/Fuente: open\.er-api\.com/i)).toBeInTheDocument();

    const openBtn = screen.getByRole('button', { name: /Padrón por UGEL/i });
    fireEvent.click(openBtn);

    expect(screen.getByText(/Padrón Real por Región \/ UGEL/i)).toBeInTheDocument();
    expect(screen.getByText('San Román')).toBeInTheDocument();
    expect(screen.getByText('182,719')).toBeInTheDocument();

    const simularSanRoman = screen.getByRole('button', {
      name: /Simular 63,066 estudiantes de San Román/i,
    });
    fireEvent.click(simularSanRoman);

    const inputEstudiantes = screen.getByLabelText(
      /Cantidad exacta de estudiantes convocados/i
    ) as HTMLInputElement;
    expect(inputEstudiantes.value).toBe('63066');
  });

  it('muestra el peso actual de Firestore y costo fijo mensual al consultar consumo real', async () => {
    mockUseGlobalContext.mockReturnValue({
      currentUserData: { rol: 4, dni: '47163626', nombres: 'Dev' },
    });

    const callableMock = jest.fn().mockResolvedValue({
      data: {
        success: true,
        projectId: 'evaluaciones-ugel',
        period: 'current_month',
        periodLabel: 'Noviembre 2026 (del 01 al 26)',
        totals: {
          reads: 100000,
          writes: 50000,
          deletes: 0,
          costReads: 0.06,
          costWrites: 0.09,
          costDeletes: 0,
          totalCost: 0.15,
        },
        storage: {
          firestoreBytes: 21096994177,
          firestoreGiB: 19.6481,
          firestoreMonthlyCostGrossUSD: 3.5366,
          firestoreMonthlyCostNetUSD: 3.3566,
          firebaseStorageBytes: 153220490,
          firebaseStorageGiB: 0.1427,
          firebaseStorageMonthlyCostUSD: 0,
          totalFixedMonthlyCostGrossUSD: 3.5366,
          totalFixedMonthlyCostNetUSD: 3.3566,
          measuredAt: '2026-11-27T03:15:00.000Z',
        },
      },
    });
    (httpsCallable as jest.Mock).mockReturnValue(callableMock);

    render(<EstimacionCostosDashboard />);
    expect(await screen.findByText(/Fuente: open\.er-api\.com/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cruce Consumo Real/i }));

    await waitFor(() => {
      expect(screen.getByText('19.65 GiB')).toBeInTheDocument();
    });
    expect(callableMock).toHaveBeenCalledWith({ period: 'current_month' });
    expect(screen.getByText(/Almacenamiento Actual y Costo Fijo Mensual/i)).toBeInTheDocument();
  });

  it('incluye botones rápidos 150,000 y 250,000 y botones de exportación PDF y Excel', async () => {
    mockUseGlobalContext.mockReturnValue({
      currentUserData: { rol: 4, dni: '47163626', nombres: 'Dev' },
    });

    render(<EstimacionCostosDashboard />);
    expect(await screen.findByText(/Fuente: open\.er-api\.com/i)).toBeInTheDocument();

    expect(screen.getByRole('button', { name: '150,000' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: '250,000' })).toBeInTheDocument();
    expect(screen.getByText('150,000 alumnos')).toBeInTheDocument();
    expect(screen.getByText('250,000 alumnos')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Exportar PDF/i }));
    expect(exportarEstimacionCostosPDF).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Exportar Excel/i }));
    expect(exportarEstimacionCostosExcel).toHaveBeenCalledTimes(1);
  });
});
