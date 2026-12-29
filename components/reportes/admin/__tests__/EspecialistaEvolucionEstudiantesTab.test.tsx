import React from 'react';
import { render, screen, fireEvent, within } from '@testing-library/react';
import EspecialistaEvolucionEstudiantesTab, {
  DirectorParticipanteItem,
  DocenteParticipanteItem,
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
  nivelYPuntaje: [
    { id: 1, nivel: 'Previo al inicio', min: 0, max: 5 },
    { id: 2, nivel: 'En inicio', min: 6, max: 10 },
    { id: 3, nivel: 'En proceso', min: 11, max: 14 },
    { id: 4, nivel: 'Satisfactorio', min: 15, max: 20 },
  ],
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
    promedioGlobal: 16.4,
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
    promedioGlobal: 12.2,
    participo: true,
  },
  {
    dniDirector: '44444444',
    nombres: 'Lucía',
    apellidos: 'Flores Choque',
    institucion: 'I.E. 70055 Santa Rosa',
    region: 1,
    distrito: 'Puno',
    nivelDeInstitucion: [2],
    totalEstudiantes: 30,
    promedioGlobal: 8.5,
    participo: true,
  },
  {
    dniDirector: '55555555',
    nombres: 'Jorge',
    apellidos: 'Ticona Cruz',
    institucion: 'I.E. 70099 Altiplano',
    region: 1,
    distrito: 'Puno',
    nivelDeInstitucion: [2],
    totalEstudiantes: 25,
    promedioGlobal: 4.1,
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

const mockDocentes: DocenteParticipanteItem[] = [
  {
    dniDocente: '70000001',
    dniDirector: '11111111',
    nombres: 'Ana',
    apellidos: 'Mamani Soto',
    institucion: 'I.E. 70001 José Carlos Mariátegui',
    region: 1,
    secciones: [1, 2],
    totalEstudiantes: 20,
    participo: true,
  },
  {
    dniDocente: '70000002',
    dniDirector: '11111111',
    nombres: 'Bruno',
    apellidos: 'Paredes Lima',
    institucion: 'I.E. 70001 José Carlos Mariátegui',
    region: 1,
    secciones: [3],
    totalEstudiantes: 15,
    participo: true,
  },
  {
    dniDocente: '70000003',
    dniDirector: '11111111',
    nombres: 'Carmen',
    apellidos: 'Vargas Quispe',
    institucion: 'I.E. 70001 José Carlos Mariátegui',
    region: 1,
    secciones: [4],
    totalEstudiantes: 10,
    participo: true,
  },
  {
    // Sin dniDirector: debe asociarse por institución + región
    dniDocente: '70000004',
    nombres: 'Diego',
    apellidos: 'Ramos Vilca',
    institucion: 'I.E.S. San Román',
    region: 2,
    seccion: 1,
    totalEstudiantes: 40,
    participo: true,
  },
];

const switchToPorInstitucion = () => {
  fireEvent.click(screen.getByRole('button', { name: /por institución/i }));
};

describe('EspecialistaEvolucionEstudiantesTab', () => {
  it('renderiza en una tabla únicamente los colegios y directores que han participado', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={mockDirectores}
        docentesData={mockDocentes}
        yearSelected={2026}
        monthSelected={4}
        canChangeRegion={true}
      />
    );

    switchToPorInstitucion();

    expect(screen.getByText('I.E. 70001 José Carlos Mariátegui')).toBeInTheDocument();
    expect(screen.getByText('I.E.S. San Román')).toBeInTheDocument();
    expect(screen.queryByText('I.E. Sin Participación')).not.toBeInTheDocument();
    expect(screen.getByText('4 I.E. participantes')).toBeInTheDocument();
    expect(screen.getByText('180 estudiantes')).toBeInTheDocument();
  });

  it('muestra la columna de docentes con DNI, sección evaluada y permite expandir cuando hay más de 2', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={mockDirectores}
        docentesData={mockDocentes}
        yearSelected={2026}
        monthSelected={4}
        canChangeRegion={true}
      />
    );

    switchToPorInstitucion();

    expect(screen.getByRole('columnheader', { name: /^docentes$/i })).toBeInTheDocument();
    expect(screen.getByText('Ana Mamani Soto')).toBeInTheDocument();
    expect(screen.getByText('70000001')).toBeInTheDocument();
    expect(screen.getByText('Sec. A, B')).toBeInTheDocument();
    expect(screen.getByText('Bruno Paredes Lima')).toBeInTheDocument();
    expect(screen.getByText('70000002')).toBeInTheDocument();
    expect(screen.getByText('Sec. C')).toBeInTheDocument();
    expect(screen.queryByText('Carmen Vargas Quispe')).not.toBeInTheDocument();
    // Fallback por institución + región
    expect(screen.getByText('Diego Ramos Vilca')).toBeInTheDocument();
    expect(screen.getByText('70000004')).toBeInTheDocument();
    expect(screen.getByText('Sec. A')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /\+1 más/i }));
    expect(screen.getByText('Carmen Vargas Quispe')).toBeInTheDocument();
    expect(screen.getByText('70000003')).toBeInTheDocument();
    expect(screen.getByText('Sec. D')).toBeInTheDocument();
  });

  it('muestra la columna de Nivel de Logro con colores oficiales y permite filtrar desde el thead', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={mockDirectores}
        docentesData={mockDocentes}
        yearSelected={2026}
        monthSelected={4}
        canChangeRegion={true}
      />
    );

    switchToPorInstitucion();

    const table = screen.getByRole('table');
    const thead = table.querySelector('thead') as HTMLElement;
    expect(thead).toBeTruthy();

    const nivelLogroTrigger = within(thead).getByRole('button', {
      name: /filtrar por nivel de logro/i,
    });
    expect(nivelLogroTrigger).toBeInTheDocument();

    // Verifica que se muestran los 4 niveles con sus colores oficiales (sin punto de color)
    const tbody = table.querySelector('tbody') as HTMLElement;
    const satBadge = tbody.querySelector('[data-nivel-logro="satisfactorio"]') as HTMLElement;
    const procBadge = tbody.querySelector('[data-nivel-logro="en proceso"]') as HTMLElement;
    const iniBadge = tbody.querySelector('[data-nivel-logro="en inicio"]') as HTMLElement;
    const prevBadge = tbody.querySelector('[data-nivel-logro="previo al inicio"]') as HTMLElement;

    expect(satBadge).toBeInTheDocument();
    expect(procBadge).toBeInTheDocument();
    expect(iniBadge).toBeInTheDocument();
    expect(prevBadge).toBeInTheDocument();
    expect(satBadge.querySelector('span')).toBeNull();
    expect(satBadge.getAttribute('style')).toContain('--satisfactorio');
    expect(procBadge.getAttribute('style')).toContain('--en-proceso');
    expect(iniBadge.getAttribute('style')).toContain('--inicio');
    expect(prevBadge.getAttribute('style')).toContain('--previo-al-inicio');

    // Abrir popover en el thead y filtrar por Satisfactorio
    fireEvent.click(nivelLogroTrigger);
    const listbox = within(thead).getByRole('listbox', { name: /opciones de nivel de logro/i });
    fireEvent.click(within(listbox).getByRole('option', { name: /satisfactorio/i }));
    expect(screen.getByText('I.E. 70001 José Carlos Mariátegui')).toBeInTheDocument();
    expect(screen.queryByText('I.E.S. San Román')).not.toBeInTheDocument();
    expect(screen.queryByText('I.E. 70055 Santa Rosa')).not.toBeInTheDocument();
    expect(screen.queryByText('I.E. 70099 Altiplano')).not.toBeInTheDocument();

    // Filtrar por Previo al inicio
    fireEvent.click(nivelLogroTrigger);
    const listbox2 = within(thead).getByRole('listbox', { name: /opciones de nivel de logro/i });
    fireEvent.click(within(listbox2).getByRole('option', { name: /previo al inicio/i }));
    expect(screen.getByText('I.E. 70099 Altiplano')).toBeInTheDocument();
    expect(screen.queryByText('I.E. 70001 José Carlos Mariátegui')).not.toBeInTheDocument();

    // Quitar filtro desde el botón rápido del thead
    fireEvent.click(within(thead).getByRole('button', { name: /quitar filtro de nivel de logro/i }));
    expect(screen.getByText('I.E. 70001 José Carlos Mariátegui')).toBeInTheDocument();
    expect(screen.getByText('I.E.S. San Román')).toBeInTheDocument();
  });

  it('permite ordenar por Promedio de mayor a menor y de menor a mayor desde el thead', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={mockDirectores}
        docentesData={mockDocentes}
        yearSelected={2026}
        monthSelected={4}
        canChangeRegion={true}
      />
    );

    switchToPorInstitucion();

    const table = screen.getByRole('table');
    const thead = table.querySelector('thead') as HTMLElement;
    const tbody = table.querySelector('tbody') as HTMLElement;

    const getRowPromedios = () =>
      Array.from(tbody.querySelectorAll('tr')).map(
        (tr) => tr.querySelector('td[data-label="Promedio"]')?.textContent?.trim() || ''
      );

    const sortTrigger = within(thead).getByRole('button', { name: /ordenar por promedio/i });

    // Ordenar de mayor a menor
    fireEvent.click(sortTrigger);
    const listboxDesc = within(thead).getByRole('listbox', {
      name: /opciones de ordenamiento de promedio/i,
    });
    fireEvent.click(within(listboxDesc).getByRole('option', { name: /mayor a menor/i }));
    expect(getRowPromedios()).toEqual(['16.4', '12.2', '8.5', '4.1']);

    // Ordenar de menor a mayor
    fireEvent.click(sortTrigger);
    const listboxAsc = within(thead).getByRole('listbox', {
      name: /opciones de ordenamiento de promedio/i,
    });
    fireEvent.click(within(listboxAsc).getByRole('option', { name: /menor a mayor/i }));
    expect(getRowPromedios()).toEqual(['4.1', '8.5', '12.2', '16.4']);

    // Quitar orden desde el botón rápido del thead
    fireEvent.click(within(thead).getByRole('button', { name: /quitar orden de promedio/i }));
    expect(getRowPromedios()).toEqual(['16.4', '8.5', '4.1', '12.2']);
  });

  it('en la tabla Por UGEL muestra la columna de Nivel, permite filtrar por nivel y ordenar por Promedio UGEL desde el thead', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={mockDirectores}
        docentesData={mockDocentes}
        yearSelected={2026}
        monthSelected={4}
        canChangeRegion={true}
      />
    );

    // Por defecto arranca en "Por UGEL"
    const table = screen.getByRole('table');
    const thead = table.querySelector('thead') as HTMLElement;
    const tbody = table.querySelector('tbody') as HTMLElement;

    const getUgelPromedios = () =>
      Array.from(tbody.querySelectorAll('tr')).map(
        (tr) => tr.querySelector('td[data-label="Promedio UGEL"]')?.textContent?.trim() || ''
      );

    // Región 1 promedio ponderado: (16.4*45 + 8.5*30 + 4.1*25) / 100 = 10.955 -> 11.0 (En proceso)
    // Región 2 promedio ponderado: 12.2 (En proceso)
    expect(tbody.querySelectorAll('[data-ugel-nivel-logro="en proceso"]').length).toBe(2);

    // Ordenar Promedio UGEL de mayor a menor
    const sortTrigger = within(thead).getByRole('button', { name: /ordenar por promedio ugel/i });
    fireEvent.click(sortTrigger);
    const sortListbox = within(thead).getByRole('listbox', {
      name: /opciones de ordenamiento de promedio ugel/i,
    });
    fireEvent.click(within(sortListbox).getByRole('option', { name: /mayor a menor/i }));
    expect(getUgelPromedios()).toEqual(['12.2', '11.0']);

    // Ordenar Promedio UGEL de menor a mayor
    fireEvent.click(sortTrigger);
    const sortListboxAsc = within(thead).getByRole('listbox', {
      name: /opciones de ordenamiento de promedio ugel/i,
    });
    fireEvent.click(within(sortListboxAsc).getByRole('option', { name: /menor a mayor/i }));
    expect(getUgelPromedios()).toEqual(['11.0', '12.2']);

    // Filtrar por nivel Satisfactorio (0 UGELs -> mantiene el thead visible)
    const nivelTrigger = within(thead).getByRole('button', {
      name: /filtrar ugel por nivel de logro/i,
    });
    fireEvent.click(nivelTrigger);
    const nivelListbox = within(thead).getByRole('listbox', {
      name: /opciones de nivel de logro ugel/i,
    });
    fireEvent.click(within(nivelListbox).getByRole('option', { name: /satisfactorio/i }));
    expect(
      screen.getByText(/no hay ugels participantes para los filtros actuales/i)
    ).toBeInTheDocument();

    // Quitar filtro desde el botón rápido del thead
    fireEvent.click(
      within(thead).getByRole('button', { name: /quitar filtro de nivel de logro ugel/i })
    );
    expect(tbody.querySelectorAll('[data-ugel-nivel-logro="en proceso"]').length).toBe(2);
  });

  it('filtra por institución, director, DNI o docente (nombres, apellidos y DNI) y resalta las coincidencias', () => {
    render(
      <EspecialistaEvolucionEstudiantesTab
        evaluacion={mockEvaluacion}
        directoresData={mockDirectores}
        docentesData={mockDocentes}
        yearSelected={2026}
        monthSelected={4}
        canChangeRegion={true}
      />
    );

    switchToPorInstitucion();

    const searchInput = screen.getByPlaceholderText(
      /buscar por institución, director\(a\), docente/i
    );
    fireEvent.change(searchInput, { target: { value: '22222222' } });

    expect(screen.getByText('I.E.S. San Román')).toBeInTheDocument();
    expect(screen.queryByText('I.E. 70001 José Carlos Mariátegui')).not.toBeInTheDocument();

    // Buscar por 3ra docente (normalmente oculta en "+1 más") por apellido + nombre
    fireEvent.change(searchInput, { target: { value: 'vargas carmen' } });
    expect(screen.getByText('I.E. 70001 José Carlos Mariátegui')).toBeInTheDocument();
    expect(screen.queryByText('I.E.S. San Román')).not.toBeInTheDocument();

    const matchedCard = document.querySelector('[data-docente-match="true"]') as HTMLElement;
    expect(matchedCard).toBeInTheDocument();
    const marks = matchedCard.querySelectorAll('mark');
    expect(marks.length).toBeGreaterThanOrEqual(2);
    expect(Array.from(marks).map((m) => m.textContent?.toLowerCase())).toEqual(
      expect.arrayContaining(['carmen', 'vargas'])
    );

    // Buscar por DNI del docente y verificar marcado <mark>
    fireEvent.change(searchInput, { target: { value: '70000004' } });
    expect(screen.getByText('I.E.S. San Román')).toBeInTheDocument();
    expect(screen.queryByText('I.E. 70001 José Carlos Mariátegui')).not.toBeInTheDocument();
    const matchedDniCard = document.querySelector('[data-docente-match="true"]') as HTMLElement;
    expect(matchedDniCard).toBeInTheDocument();
    expect(matchedDniCard.querySelector('mark')?.textContent).toBe('70000004');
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

    switchToPorInstitucion();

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

    switchToPorInstitucion();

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

    switchToPorInstitucion();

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

    switchToPorInstitucion();

    const viewButtons = screen.getAllByRole('button', { name: /ver evolución/i });
    fireEvent.click(viewButtons[0]);

    expect(screen.getByTestId('prop-allow-export')).toHaveTextContent('false');
    expect(screen.getByTestId('prop-include-qr')).toHaveTextContent('false');
    expect(screen.getByTestId('prop-include-photos')).toHaveTextContent('false');
  });
});
