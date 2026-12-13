import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { RevisionPropuestasModal } from '@/components/gestion-estrategica/RevisionPropuestasModal';
import { FodaPropuesta } from '@/components/gestion-estrategica/ugelGovernanceUtils';

const buildPropuesta = (overrides: Partial<FodaPropuesta>): FodaPropuesta => ({
  id: 'prop_base',
  fodaDocId: 'ugel_2_camp_1_2026',
  ugelId: '2',
  ugelNombre: 'UGEL San Román',
  campanaId: 'camp_1',
  campanaNombre: 'Campaña Diagnóstica',
  year: 2026,
  autorDni: '11111111',
  autorNombre: 'Especialista Base',
  autorRol: 'especialista',
  createdAtIso: '2026-12-12T15:00:00.000Z',
  estado: 'pendiente',
  summary: '1 cambio en 1 fila',
  changes: [
    {
      rowKey: '4_1__PROMEDIO_GRADO',
      rowLabel: 'Matemática · 4°',
      path: ['objetivo'],
      fieldLabel: 'Objetivo de Aprendizaje',
      beforeText: '',
      afterText: 'Objetivo propuesto',
    },
  ],
  ...overrides,
});

describe('RevisionPropuestasModal (organización multi-especialista)', () => {
  it('agrupa por UGEL/Sección/Especialista, filtra por chips/búsqueda, alerta conflictos en misma celda y permite aprobación parcial', async () => {
    const onApprove = jest.fn().mockResolvedValue(true);
    const onReject = jest.fn().mockResolvedValue(true);

    const propObjetivoA = buildPropuesta({
      id: 'p_obj_a',
      autorDni: '10000001',
      autorNombre: 'Carlos Quispe',
      createdAtIso: '2026-12-12T16:00:00.000Z',
      summary: '2 cambios en 1 fila',
      changes: [
        {
          rowKey: '4_1__PROMEDIO_GRADO',
          rowLabel: 'Matemática · 4°',
          path: ['objetivo'],
          fieldLabel: 'Objetivo de Aprendizaje',
          beforeText: '',
          afterText: 'Objetivo de Carlos',
        },
        {
          rowKey: '4_1__PROMEDIO_GRADO',
          rowLabel: 'Matemática · 4°',
          path: ['accionEstrategica'],
          fieldLabel: 'Proyección → Acción Estratégica',
          beforeText: '',
          afterText: 'Acción estratégica de Carlos',
        },
      ],
    });

    const propConflictB = buildPropuesta({
      id: 'p_obj_b',
      autorDni: '10000002',
      autorNombre: 'Lucía Mamani',
      createdAtIso: '2026-12-12T15:30:00.000Z',
      changes: [
        {
          rowKey: '4_1__PROMEDIO_GRADO',
          rowLabel: 'Matemática · 4°',
          path: ['objetivo'],
          fieldLabel: 'Objetivo de Aprendizaje',
          beforeText: '',
          afterText: 'Objetivo alternativo de Lucía',
        },
      ],
    });

    const propArbolProbC = buildPropuesta({
      id: 'p_arb_c',
      ugelId: '1',
      ugelNombre: 'UGEL Puno',
      fodaDocId: 'ugel_1_camp_1_2026',
      autorDni: '10000003',
      autorNombre: 'Jorge Condori',
      createdAtIso: '2026-12-12T14:00:00.000Z',
      changes: [
        {
          rowKey: '5_2__PROMEDIO_GRADO',
          rowLabel: 'Comunicación · 5°',
          path: ['arbolProblemas', 'problema'],
          fieldLabel: 'Árbol de Problemas → Problema Central',
          beforeText: '',
          afterText: 'Dificultad en inferencia lectora',
        },
      ],
    });

    render(
      <RevisionPropuestasModal
        isOpen={true}
        onClose={jest.fn()}
        propuestas={[propObjetivoA, propConflictB, propArbolProbC]}
        loading={false}
        currentFodaDocId="ugel_2_camp_1_2026"
        currentOfficialRows={{}}
        onLoadOfficialRowsForDoc={jest.fn().mockResolvedValue({})}
        onApprove={onApprove}
        onReject={onReject}
      />
    );

    // 1. Agrupado por UGEL por defecto y con chips informativos sin expandir
    expect(screen.getAllByText(/UGEL San Román/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText(/2 solicitudes/i)).toBeInTheDocument();
    expect(screen.getByText(/1 solicitud/i)).toBeInTheDocument();
    expect(screen.getAllByText('Comunicación · 5°').length).toBeGreaterThanOrEqual(1);

    // 2. Detección de conflicto en la misma celda entre Carlos y Lucía
    expect(screen.getAllByText('Conflicto en celda').length).toBeGreaterThanOrEqual(2);
    expect(
      screen.getByText(/Conflicto: otro especialista también envió cambio para esta misma celda/i)
    ).toBeInTheDocument();
    expect(screen.getByText(/Objetivo alternativo de Lucía/i)).toBeInTheDocument();

    // 3. Aprobación parcial: desmarcar "Objetivo de Aprendizaje" en Carlos y publicar solo 1 de 2
    const checkboxObjetivo = screen.getByRole('checkbox', {
      name: /incluir cambio objetivo de aprendizaje/i,
    });
    fireEvent.click(checkboxObjetivo);

    const partialBtn = screen.getByRole('button', {
      name: /aceptar seleccionados \(1 de 2\)/i,
    });
    await act(async () => {
      fireEvent.click(partialBtn);
    });
    await waitFor(() => {
      expect(onApprove).toHaveBeenCalledWith(propObjetivoA, [1]);
    });

    // 4. Filtrar por chip de sección "Árbol de Problemas" -> muestra solo la propuesta de Jorge
    fireEvent.click(screen.getByRole('button', { name: /árbol de problemas/i }));
    expect(screen.getByText('Jorge Condori')).toBeInTheDocument();
    expect(screen.queryByText('Carlos Quispe')).not.toBeInTheDocument();

    // Volver a "Todas" y probar agrupación por Especialista + búsqueda
    fireEvent.click(screen.getByRole('button', { name: /todas \(3\)/i }));
    fireEvent.change(screen.getByLabelText(/agrupar solicitudes por/i), {
      target: { value: 'especialista' },
    });
    fireEvent.change(screen.getByLabelText(/buscar solicitudes de cambio/i), {
      target: { value: '10000002' },
    });
    expect(screen.getByText(/DNI: 10000002/i)).toBeInTheDocument();
    expect(screen.queryByText('Jorge Condori')).not.toBeInTheDocument();
  });
});
