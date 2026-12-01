import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import EspecialistaEvolucionEstudiantesTab, {
  DirectorParticipanteItem,
} from '../EspecialistaEvolucionEstudiantesTab';

jest.mock('@/components/reportes/director/DirectorEvolucionEstudiantesTab', () => ({
  DirectorEvolucionEstudiantesTab: ({
    dniDirector,
    nombreDirector,
    nombreColegio,
    allowExportAndPrint,
    includeQrInPdf,
    includePhotosInPdf,
  }: {
    dniDirector: string;
    nombreDirector: string;
    nombreColegio: string;
    allowExportAndPrint?: boolean;
    includeQrInPdf?: boolean;
    includePhotosInPdf?: boolean;
  }) => (
    <div data-testid="mock-director-evolucion-tab">
      <span data-testid="selected-dni">{dniDirector}</span>
      <span data-testid="selected-director">{nombreDirector}</span>
      <span data-testid="selected-colegio">{nombreColegio}</span>
      <span data-testid="prop-allow-export">{String(allowExportAndPrint)}</span>
      <span data-testid="prop-include-qr">{String(includeQrInPdf)}</span>
      <span data-testid="prop-include-photos">{String(includePhotosInPdf)}</span>
    </div>
  ),
}));

const mockEvaluacion: any = {
  id: 'eval-2026-1',
  nombre: 'Evaluación Diagnóstica',
  grado: 4,
  categoria: 1,
};

const mockDirectores: DirectorParticipanteItem[] = [
  {
    dniDirector: '11111111',
    nombres: 'María',
    apellidos: 'Quispe Mamani',
    institucion: 'I.E. 70001 José Carlos Mariátegui',
    region: 1,
    distrito: 'Puno',
    nivelDeInstitucion: [2],
    totalEstudiantes: 45,
    promedioGlobal: 15.4,
    participo: true,
  },
  {
    dniDirector: '22222222',
    nombres: 'Carlos',
    apellidos: 'Apaza Condori',
    institucion: 'I.E.S. San Román',
    region: 2,
    distrito: 'Juliaca',
    nivelDeInstitucion: [3],
    totalEstudiantes: 80,
    promedioGlobal: 14.2,
    participo: true,
  },
  {
    dniDirector: '33333333',
    nombres: 'Pedro',
    apellidos: 'Omiso Pérez',
    institucion: 'I.E. Sin Participación',
    region: 1,
    nivelDeInstitucion: [2],
    totalEstudiantes: 0,
    promedioGlobal: 0,
    participo: false,
  },
];

describe('EspecialistaEvolucionEstudiantesTab', () => {
  it('renderiza en una tabla únicamente los colegios y directores que han participado', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={mockDirectores}
        yearSelected={2026}
        monthSelected={4}
        canChangeRegion={true}
      />
    );

    expect(screen.getByText('I.E. 70001 José Carlos Mariátegui')).toBeInTheDocument();
    expect(screen.getByText('I.E.S. San Román')).toBeInTheDocument();
    expect(screen.queryByText('I.E. Sin Participación')).not.toBeInTheDocument();
    expect(screen.getByText('2 I.E. participantes')).toBeInTheDocument();
    expect(screen.getByText('125 estudiantes')).toBeInTheDocument();
  });

  it('filtra por institución, director o DNI usando el buscador', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={mockDirectores}
        yearSelected={2026}
        monthSelected={4}
        canChangeRegion={true}
      />
    );

    const searchInput = screen.getByPlaceholderText(
      /buscar por institución educativa, nombre del director o dni/i
    );
    fireEvent.change(searchInput, { target: { value: '22222222' } });

    expect(screen.getByText('I.E.S. San Román')).toBeInTheDocument();
    expect(screen.queryByText('I.E. 70001 José Carlos Mariátegui')).not.toBeInTheDocument();
  });

  it('permite filtrar por UGEL cuando canChangeRegion es true', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={mockDirectores}
        yearSelected={2026}
        monthSelected={4}
        canChangeRegion={true}
      />
    );

    const ugelSelect = screen.getByLabelText(/filtrar por ugel/i);
    fireEvent.change(ugelSelect, { target: { value: '2' } });

    expect(screen.getByText('I.E.S. San Román')).toBeInTheDocument();
    expect(screen.queryByText('I.E. 70001 José Carlos Mariátegui')).not.toBeInTheDocument();
  });

  it('restringe la lista a la UGEL asignada cuando canChangeRegion es false', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={mockDirectores}
        yearSelected={2026}
        monthSelected={4}
        canChangeRegion={false}
        userRegion={1}
      />
    );

    expect(screen.getByText('I.E. 70001 José Carlos Mariátegui')).toBeInTheDocument();
    expect(screen.queryByText('I.E.S. San Román')).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/filtrar por ugel/i)).not.toBeInTheDocument();
  });

  it('abre DirectorEvolucionEstudiantesTab al hacer clic en Ver evolución y permite volver al listado', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={mockDirectores}
        yearSelected={2026}
        monthSelected={4}
        canChangeRegion={true}
      />
    );

    const viewButtons = screen.getAllByRole('button', { name: /ver evolución/i });
    fireEvent.click(viewButtons[0]);

    expect(screen.getByTestId('mock-director-evolucion-tab')).toBeInTheDocument();
    expect(screen.getByTestId('selected-dni')).toHaveTextContent('11111111');
    expect(screen.getByTestId('selected-director')).toHaveTextContent('María Quispe Mamani');
    expect(screen.getByTestId('selected-colegio')).toHaveTextContent(
      'I.E. 70001 José Carlos Mariátegui'
    );

    const backButton = screen.getByRole('button', { name: /volver al listado/i });
    fireEvent.click(backButton);

    expect(screen.queryByTestId('mock-director-evolucion-tab')).not.toBeInTheDocument();
    expect(screen.getByText('I.E. 70001 José Carlos Mariátegui')).toBeInTheDocument();
  });

  it('muestra estado de carga cuando loadingDirectores es true', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={[]}
        loadingDirectores={true}
        yearSelected={2026}
        monthSelected={4}
      />
    );

    expect(
      screen.getByText(/cargando instituciones educativas y directores participantes/i)
    ).toBeInTheDocument();
  });

  it('propaga allowExportAndPrint, includeQrInPdf e includePhotosInPdf hacia DirectorEvolucionEstudiantesTab', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={mockDirectores}
        yearSelected={2026}
        monthSelected={4}
        allowExportAndPrint={false}
        includeQrInPdf={false}
        includePhotosInPdf={false}
      />
    );

    const viewButtons = screen.getAllByRole('button', { name: /ver evolución/i });
    fireEvent.click(viewButtons[0]);

    expect(screen.getByTestId('prop-allow-export')).toHaveTextContent('false');
    expect(screen.getByTestId('prop-include-qr')).toHaveTextContent('false');
    expect(screen.getByTestId('prop-include-photos')).toHaveTextContent('false');
  });
});
