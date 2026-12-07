import { renderHook, act, waitFor } from '@testing-library/react';
import {
  useEvaluacionesMatriz,
  isEvaluacionEnMatriz,
  hasEvaluacionAsignadaEnMatriz,
  resolvePreferredEvalIdFromAssignment,
  formatEtapaOptionLabel,
  formatEtapaTendenciasLabel,
  getEtapaPalette,
} from '../useEvaluacionesMatriz';

const mockGetDoc = jest.fn();

jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(() => ({})),
  doc: jest.fn((_, col, id) => ({ col, id })),
  getDoc: (...args: any[]) => mockGetDoc(...args),
}));

jest.mock('react-toastify', () => ({
  toast: {
    info: jest.fn(),
  },
}));

describe('useEvaluacionesMatriz y helpers dinámicos', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('detecta etapas dinámicas en hasEvaluacionAsignadaEnMatriz y isEvaluacionEnMatriz', () => {
    const configMap = {
      '2_1': {
        etapas: [
          { id: 'edi', codigo: 'EDI', nombre: 'Evaluación Diagnóstica / de Inicio', evaluacionId: 'eval-edi' },
          { id: 'ep1', codigo: 'EP1', nombre: 'Evaluación Progresiva 1', evaluacionId: 'eval-ep1' },
          { id: 'ep2', codigo: 'EP2', nombre: 'Evaluación Progresiva 2', evaluacionId: 'eval-ep2' },
          { id: 'ep3', codigo: 'EP3', nombre: 'Evaluación Progresiva 3', evaluacionId: 'eval-ep3' },
          { id: 'es', codigo: 'ES', nombre: 'Evaluación de Salida', evaluacionId: 'eval-es' },
        ],
      },
      '3_1': {
        ep3Id: 'eval-legacy-ep3',
      },
      '4_1': {
        etapas: [{ id: 'edi', codigo: 'EDI', nombre: 'EDI', evaluacionId: '' }],
      },
    };

    expect(hasEvaluacionAsignadaEnMatriz(configMap['2_1'])).toBe(true);
    expect(hasEvaluacionAsignadaEnMatriz(configMap['3_1'])).toBe(true);
    expect(hasEvaluacionAsignadaEnMatriz(configMap['4_1'])).toBe(false);
    expect(hasEvaluacionAsignadaEnMatriz(null)).toBe(false);

    expect(isEvaluacionEnMatriz('eval-ep3', configMap)).toBe(true);
    expect(isEvaluacionEnMatriz('eval-es', configMap)).toBe(true);
    expect(isEvaluacionEnMatriz('eval-legacy-ep3', configMap)).toBe(true);
    expect(isEvaluacionEnMatriz('inexistente', configMap)).toBe(false);
  });

  it('resuelve la evaluación preferida incluyendo etapas dinámicas', () => {
    const assignment = {
      etapas: [
        { id: 'edi', codigo: 'EDI', nombre: 'EDI', evaluacionId: 'eval-edi' },
        { id: 'ep3', codigo: 'EP3', nombre: 'Evaluación Progresiva 3', evaluacionId: 'eval-ep3' },
        { id: 'es', codigo: 'ES', nombre: 'Evaluación de Salida', evaluacionId: 'eval-es' },
      ],
    };

    expect(resolvePreferredEvalIdFromAssignment(assignment, 'ep3')).toBe('eval-ep3');
    expect(resolvePreferredEvalIdFromAssignment(assignment, 'es')).toBe('eval-es');
    expect(resolvePreferredEvalIdFromAssignment(assignment, 'ep1')).toBe('eval-edi');
  });

  it('formatea etiquetas y paletas para etapas legadas y nuevas', () => {
    expect(formatEtapaOptionLabel({ id: 'edi', codigo: 'EDI', nombre: 'Evaluación Diagnóstica / de Inicio' })).toBe('EDI · Diagnóstica');
    expect(formatEtapaOptionLabel({ id: 'ep3', codigo: 'EP3', nombre: 'Evaluación Progresiva 3' })).toBe('EP3 · Progresiva 3');
    expect(formatEtapaTendenciasLabel({ id: 'ep1', codigo: 'EP1', nombre: 'Evaluación Progresiva 1' })).toBe('EP1 (Progresiva 1)');
    expect(formatEtapaTendenciasLabel({ id: 'es', codigo: 'ES', nombre: 'Evaluación de Salida' })).toBe('ES (Salida)');

    expect(getEtapaPalette('ep3').barBorder).toBe('#7c3aed');
    expect(getEtapaPalette('es').barBorder).toBe('#db2777');
  });

  it('expone etapaOptions, selectedEtapa y handleSelectEtapa dinámicamente con EP3 y ES', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        grados: {
          '2_1': {
            etapas: [
              { id: 'edi', codigo: 'EDI', nombre: 'Evaluación Diagnóstica / de Inicio', evaluacionId: 'eval-edi' },
              { id: 'ep1', codigo: 'EP1', nombre: 'Evaluación Progresiva 1', evaluacionId: 'eval-ep1' },
              { id: 'ep2', codigo: 'EP2', nombre: 'Evaluación Progresiva 2', evaluacionId: 'eval-ep2' },
              { id: 'ep3', codigo: 'EP3', nombre: 'Evaluación Progresiva 3', evaluacionId: 'eval-ep3' },
              { id: 'es', codigo: 'ES', nombre: 'Evaluación de Salida', evaluacionId: 'eval-es' },
            ],
          },
          '2_2': {
            etapas: [
              { id: 'ep3', codigo: 'EP3', nombre: 'Evaluación Progresiva 3', evaluacionId: 'eval-mat-ep3' },
            ],
          },
        },
      }),
    });

    const onSelectEvaluacion = jest.fn();
    const evaluacionesDb: any[] = [
      { id: 'eval-edi', nombre: 'EDI', grado: 2, categoria: 1, mesDelExamen: 3 },
      { id: 'eval-ep1', nombre: 'EP1', grado: 2, categoria: 1, mesDelExamen: 6 },
      { id: 'eval-ep2', nombre: 'EP2', grado: 2, categoria: 1, mesDelExamen: 9 },
      { id: 'eval-ep3', nombre: 'EP3', grado: 2, categoria: 1, mesDelExamen: 10 },
      { id: 'eval-es', nombre: 'ES', grado: 2, categoria: 1, mesDelExamen: 11 },
      { id: 'eval-mat-ep3', nombre: 'EP3 Mat', grado: 2, categoria: 2, mesDelExamen: 10 },
    ];

    const { result } = renderHook(() =>
      useEvaluacionesMatriz({
        grado: 2,
        evaluacion: evaluacionesDb[3], // eval-ep3 activa
        evaluacionesDb,
        selectedCategoriaId: 1,
        onSelectEvaluacion,
      })
    );

    await waitFor(() => {
      expect(result.current.loadingConfig).toBe(false);
    });

    expect(result.current.selectedEtapa).toBe('ep3');
    expect(result.current.etapaOptions.map((o) => o.value)).toEqual(['edi', 'ep1', 'ep2', 'ep3', 'es']);
    expect(result.current.etapaOptions.map((o) => o.label)).toEqual([
      'EDI · Diagnóstica',
      'EP1 · Progresiva 1',
      'EP2 · Progresiva 2',
      'EP3 · Progresiva 3',
      'ES · Salida',
    ]);
    expect(result.current.isEvaluacionConfigurada).toBe(true);

    act(() => {
      result.current.handleSelectEtapa('es');
    });
    expect(onSelectEvaluacion).toHaveBeenCalledWith('eval-es', 11, 2);

    act(() => {
      result.current.handleSelectCategoria(2);
    });
    expect(onSelectEvaluacion).toHaveBeenCalledWith('eval-mat-ep3', 10, 2);
  });

  it('detecta automáticamente una campaña personalizada cuando la evaluación pertenece a data.campanas sin mezclarla con la principal', async () => {
    mockGetDoc.mockResolvedValue({
      exists: () => true,
      data: () => ({
        grados: {
          '2_2': {
            etapas: [
              { id: 'edi', codigo: 'EDI', nombre: 'Evaluación Diagnóstica / de Inicio', evaluacionId: 'principal-edi' },
              { id: 'ep1', codigo: 'EP1', nombre: 'Evaluación Progresiva 1', evaluacionId: 'principal-ep1' },
            ],
          },
        },
        campanas: {
          refuerzo_2026: {
            id: 'refuerzo_2026',
            nombre: 'Refuerzo Escolar 2026',
            grados: {
              '2_2': {
                etapas: [
                  { id: 'edi', codigo: 'EDI', nombre: 'Evaluación Diagnóstica / de Inicio', evaluacionId: 'refuerzo-edi' },
                  { id: 'ep1', codigo: 'EP1', nombre: 'Evaluación Progresiva 1', evaluacionId: 'refuerzo-ep1' },
                ],
              },
            },
          },
        },
      }),
    });

    const onSelectEvaluacion = jest.fn();
    const evaluacionesDb: any[] = [
      { id: 'principal-edi', nombre: 'Principal EDI', grado: 2, categoria: 2, mesDelExamen: 3 },
      { id: 'refuerzo-edi', nombre: 'Refuerzo EDI', grado: 2, categoria: 2, mesDelExamen: 5 },
      { id: 'refuerzo-ep1', nombre: 'Refuerzo EP1', grado: 2, categoria: 2, mesDelExamen: 8 },
    ];

    const { result } = renderHook(() =>
      useEvaluacionesMatriz({
        grado: 2,
        evaluacion: evaluacionesDb[1], // refuerzo-edi
        evaluacionesDb,
        selectedCategoriaId: 2,
        onSelectEvaluacion,
      })
    );

    await waitFor(() => {
      expect(result.current.loadingConfig).toBe(false);
    });

    expect(result.current.isEvaluacionConfigurada).toBe(true);
    expect(result.current.campanaActual).toEqual({
      id: 'refuerzo_2026',
      nombre: 'Refuerzo Escolar 2026',
      isDefault: false,
    });
    expect(result.current.selectedEtapa).toBe('edi');
    expect(result.current.evalByEtapa.edi?.id).toBe('refuerzo-edi');
    expect(result.current.evalByEtapa.ep1?.id).toBe('refuerzo-ep1');

    act(() => {
      result.current.handleSelectEtapa('ep1');
    });
    expect(onSelectEvaluacion).toHaveBeenCalledWith('refuerzo-ep1', 8, 2);
  });
});
