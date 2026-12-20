import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { BusquedaMatricesEnviadasPanel } from '../BusquedaMatricesEnviadasPanel';

const mockGetDocs = jest.fn();
const mockCollection = jest.fn((_db, ...segments: string[]) => ({ path: segments.join('/') }));
const mockQuery = jest.fn((ref, ...constraints: any[]) => ({ ref, constraints }));
const mockWhere = jest.fn((field: string, op: string, value: any) => ({ field, op, value }));

jest.mock('firebase/firestore', () => ({
  collection: (db: any, ...segments: string[]) => mockCollection(db, ...segments),
  getDocs: (...args: any[]) => mockGetDocs(...args),
  query: (ref: any, ...constraints: any[]) => mockQuery(ref, ...constraints),
  where: (field: string, op: string, value: any) => mockWhere(field, op, value),
}));

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

const categorias = [
  { id: 1, descripcion: 'Matemática' },
  { id: 2, descripcion: 'Comunicación' },
];

describe('BusquedaMatricesEnviadasPanel', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('en modo especialista lista solo instituciones de su UGEL, filtra por nombre y muestra detalle completo en solo lectura', async () => {
    mockGetDocs.mockResolvedValueOnce({
      docs: [
        {
          id: '11112222_camp_1_2026',
          data: () => ({
            rol: 'director',
            dniDirector: '11112222',
            ugelId: '1',
            ugelNombre: 'UGEL Puno',
            institucion: 'IE 70001 José Carlos Mariátegui',
            campanaId: 'camp_1',
            campanaNombre: 'Campaña 2026',
            year: 2026,
            version: 2,
            lastChangeMeta: {
              autorDni: '33334444',
              autorNombre: 'Elena Torres',
              autorRol: 'subdirector',
              tipo: 'edicion_directa',
              fechaIso: '2026-12-20T15:00:00.000Z',
            },
            rows: {
              GLOBAL_CAMPANA: {
                objetivo: 'Elevar al 85% el nivel satisfactorio institucional',
                fortalezas: 'Equipo docente comprometido',
                debilidades: 'Limitado uso de materiales concretos',
                arbolProblemas: {
                  problema: 'Bajo nivel de resolución de problemas',
                },
                arbolObjetivos: {
                  objetivoCentral: 'Fortalecer resolución de problemas',
                },
              },
              __AREA_ACCION__1: {
                accionEstrategica: 'Jornadas mensuales de acompañamiento',
                actividadesOperativas: 'Talleres de resolución de problemas',
                cronogramaResponsable: 'Marzo - Noviembre / Dirección',
              },
              '4_1__PROMEDIO_GRADO': {
                metasDirectorPorSeccion: {
                  INSTITUCIONAL_CONSOLIDADO: {
                    0: { cantidad: '28', porcentaje: '80' },
                  },
                },
              },
            },
          }),
        },
        {
          id: '99998888_camp_1_2026',
          data: () => ({
            rol: 'director',
            dniDirector: '99998888',
            ugelId: '1',
            institucion: 'IE 70099 San Martín',
            campanaId: 'camp_1',
            year: 2026,
            version: 1,
            rows: {
              GLOBAL_CAMPANA: { objetivo: 'Otro objetivo IE 70099' },
            },
          }),
        },
        {
          id: '55556666_camp_1_2026',
          data: () => ({
            rol: 'director',
            dniDirector: '55556666',
            ugelId: '2', // Otra UGEL: debe ignorarse
            institucion: 'IE Otra UGEL',
            campanaId: 'camp_1',
            year: 2026,
            version: 1,
            rows: {
              GLOBAL_CAMPANA: { objetivo: 'No visible' },
            },
          }),
        },
      ],
    });

    render(
      <BusquedaMatricesEnviadasPanel
        mode="especialista"
        campanaId="camp_1"
        campanaNombre="Campaña 2026"
        year={2026}
        regionId={1}
        categorias={categorias}
      />
    );

    expect(await screen.findByText('IE 70001 José Carlos Mariátegui')).toBeInTheDocument();
    expect(screen.getByText('IE 70099 San Martín')).toBeInTheDocument();
    expect(screen.queryByText('IE Otra UGEL')).not.toBeInTheDocument();

    // Verifica filtros enviados a Firestore
    expect(mockWhere).toHaveBeenCalledWith('rol', '==', 'director');
    expect(mockWhere).toHaveBeenCalledWith('ugelId', '==', '1');
    expect(mockWhere).toHaveBeenCalledWith('campanaId', '==', 'camp_1');
    expect(mockWhere).toHaveBeenCalledWith('year', '==', 2026);

    // Buscar por nombre de institución
    const searchInput = screen.getByRole('textbox', {
      name: /buscar institución educativa/i,
    });
    fireEvent.change(searchInput, { target: { value: 'Mariátegui' } });
    expect(screen.getByText('IE 70001 José Carlos Mariátegui')).toBeInTheDocument();
    expect(screen.queryByText('IE 70099 San Martín')).not.toBeInTheDocument();

    // Hacer clic en la fila para ver todo el detalle en solo lectura
    fireEvent.click(screen.getByText('IE 70001 José Carlos Mariátegui'));
    expect(await screen.findByText(/vista de solo lectura/i)).toBeInTheDocument();
    expect(screen.getByText('Elevar al 85% el nivel satisfactorio institucional')).toBeInTheDocument();
    expect(screen.getByText('Equipo docente comprometido')).toBeInTheDocument();
    expect(screen.getByText('Bajo nivel de resolución de problemas')).toBeInTheDocument();
    expect(screen.getByText('Fortalecer resolución de problemas')).toBeInTheDocument();
    expect(screen.getByText('Jornadas mensuales de acompañamiento')).toBeInTheDocument();
    expect(screen.getByText('Área: Matemática')).toBeInTheDocument();
    expect(screen.getByText('Consolidado del Grado')).toBeInTheDocument();
    expect(screen.getByText('28 (80%)')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();

    // Volver a la lista
    fireEvent.click(screen.getByRole('button', { name: /volver a la lista/i }));
    expect(await screen.findByRole('textbox', { name: /buscar institución educativa/i })).toBeInTheDocument();
  });

  it('en modo director lista solo sus docentes vinculados y muestra el detalle en solo lectura', async () => {
    mockGetDocs.mockResolvedValueOnce({
      docs: [
        {
          id: '44445555_camp_1_2026',
          data: () => ({
            rol: 'docente',
            dniDocente: '44445555',
            dniDirector: '11112222',
            institucion: 'IE 70001',
            campanaId: 'camp_1',
            campanaNombre: 'Campaña 2026',
            year: 2026,
            version: 1,
            lastChangeMeta: {
              autorDni: '44445555',
              autorNombre: 'Rosa Paredes',
              autorRol: 'docente',
              tipo: 'edicion_directa',
              fechaIso: '2026-12-20T16:00:00.000Z',
            },
            rows: {
              GLOBAL_CAMPANA: {
                objetivo: 'Mejorar comprensión lectora en 4° A',
              },
            },
          }),
        },
        {
          id: '77776666_camp_1_2026',
          data: () => ({
            rol: 'docente',
            dniDocente: '77776666',
            dniDirector: '99990000', // Otro director
            institucion: 'IE Ajena',
            campanaId: 'camp_1',
            year: 2026,
            version: 1,
            rows: {
              GLOBAL_CAMPANA: { objetivo: 'No visible' },
            },
          }),
        },
      ],
    });

    render(
      <BusquedaMatricesEnviadasPanel
        mode="director"
        campanaId="camp_1"
        campanaNombre="Campaña 2026"
        year={2026}
        directorEquipoDni="11112222"
        categorias={categorias}
      />
    );

    expect(await screen.findByText('Rosa Paredes')).toBeInTheDocument();
    expect(screen.queryByText('77776666')).not.toBeInTheDocument();
    expect(mockWhere).toHaveBeenCalledWith('rol', '==', 'docente');
    expect(mockWhere).toHaveBeenCalledWith('dniDirector', '==', '11112222');

    fireEvent.click(screen.getByRole('button', { name: /ver matriz/i }));
    expect(
      await screen.findByText('Mejorar comprensión lectora en 4° A')
    ).toBeInTheDocument();
    expect(screen.getByText(/vista de solo lectura/i)).toBeInTheDocument();
  });

  it('usa consulta de respaldo si falta índice compuesto (failed-precondition)', async () => {
    const idxErr: any = new Error('The query requires an index.');
    idxErr.code = 'failed-precondition';
    mockGetDocs
      .mockRejectedValueOnce(idxErr)
      .mockResolvedValueOnce({
        docs: [
          {
            id: '11112222_camp_1_2026',
            data: () => ({
              rol: 'director',
              dniDirector: '11112222',
              ugelId: '1',
              institucion: 'IE Fallback Index',
              campanaId: 'camp_1',
              year: 2026,
              version: 1,
              rows: { GLOBAL_CAMPANA: { objetivo: 'Objetivo recuperado' } },
            }),
          },
        ],
      });

    render(
      <BusquedaMatricesEnviadasPanel
        mode="especialista"
        campanaId="camp_1"
        campanaNombre="Campaña 2026"
        year={2026}
        regionId={1}
        categorias={categorias}
      />
    );

    await waitFor(() => {
      expect(screen.getByText('IE Fallback Index')).toBeInTheDocument();
    });
    expect(mockGetDocs).toHaveBeenCalledTimes(2);
  });
});
