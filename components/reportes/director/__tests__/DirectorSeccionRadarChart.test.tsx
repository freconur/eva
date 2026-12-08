import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

import {
  DirectorSeccionRadarChart,
  determinarNivelSalonHabilidad,
  getSeccionRadarEtapaPalette,
} from '../DirectorSeccionRadarChart';
import type { CategoriaHabilidadRango } from '@/features/types/types';

describe('DirectorSeccionRadarChart', () => {
  const mockCatalogoActuaciones = [
    { order: 1, actuacion: 'Establece relaciones que involucran acciones de juntar y quitar' },
    { order: 2, actuacion: 'Establece relaciones que involucran acciones de reiterar' },
    { order: 3, actuacion: 'Acciones de repartir cantidades en situaciones multiplicativas' },
  ];

  const mockEtapasConfiguradas = [
    { key: 'edi', label: 'Diagnóstica (EDI)' },
    { key: 'ep1', label: 'Proceso 1 (EP1)' },
    { key: 'ep2', label: 'Proceso 2 (EP2)' },
  ];

  const mockActiveStages = {
    edi: true,
    ep1: true,
    ep2: true,
  };

  const mockSeccionData = {
    id: '1',
    label: 'Sección 1° A',
    docenteNombre: 'Profesor Juan',
    totalEstudiantes: 25,
    etapas: {
      edi: {
        etapaKey: 'edi',
        etapaLabel: 'Diagnóstica (EDI)',
        totalParticipantes: 25,
        promedioPuntaje: 11.5,
        promedioPorcentaje: 57.5,
        promedioCorrectas: 11.5,
        maxPuntaje: 20,
        tasaLogroPorActuacion: { 1: 60, 2: 52, 3: 40 },
      },
      ep1: {
        etapaKey: 'ep1',
        etapaLabel: 'Proceso 1 (EP1)',
        totalParticipantes: 25,
        promedioPuntaje: 14.0,
        promedioPorcentaje: 70.0,
        promedioCorrectas: 14.0,
        maxPuntaje: 20,
        tasaLogroPorActuacion: { 1: 75, 2: 68, 3: 45 },
      },
      ep2: {
        etapaKey: 'ep2',
        etapaLabel: 'Proceso 2 (EP2)',
        totalParticipantes: 25,
        promedioPuntaje: 17.0,
        promedioPorcentaje: 85.0,
        promedioCorrectas: 17.0,
        maxPuntaje: 20,
        tasaLogroPorActuacion: { 1: 92, 2: 84, 3: 58 },
      },
    },
    deltaPuntaje: 5.5,
    deltaPorcentaje: 27.5,
  };

  test('calcula correctamente los niveles formativos consolidados del salón', () => {
    expect(determinarNivelSalonHabilidad(90).nombre).toBe('Autonomía');
    expect(determinarNivelSalonHabilidad(75).nombre).toBe('Consolidación');
    expect(determinarNivelSalonHabilidad(55).nombre).toBe('Iniciándose');
    expect(determinarNivelSalonHabilidad(42).nombre).toBe('Por desarrollo');
  });

  test('renderiza el radar con vértices numerados y la tabla de habilidades al lado derecho', () => {
    render(
      <DirectorSeccionRadarChart
        catalogoActuaciones={mockCatalogoActuaciones}
        seccionData={mockSeccionData}
        etapasConfiguradas={mockEtapasConfiguradas}
        activeStages={mockActiveStages}
        seccionLabel="Sección 1° A"
      />
    );

    expect(screen.getByText(/Radar de Competencias y Actuaciones Pedagógicas • Sección 1° A/i)).toBeInTheDocument();
    
    // Vértices del radar SVG Modo Claro: ['1', '2', '3']
    expect(screen.getByTestId('seccion-radar-claro-svg')).toBeInTheDocument();
    expect(
      screen.getAllByTestId('radar-claro-vertex-label').map((el) => el.textContent)
    ).toEqual(['1', '2', '3']);

    // Tabla de la derecha: columnas presentes
    expect(screen.getByText('Habilidad Evaluada')).toBeInTheDocument();
    expect(screen.getByText(/Estudiantes por Nivel/i)).toBeInTheDocument();
    expect(screen.getByText('Δ')).toBeInTheDocument();

    // Habilidad 1 visible con texto completo
    expect(screen.getByText(/Establece relaciones que involucran acciones de juntar y quitar/i)).toBeInTheDocument();
  });

  test('la tabla no contiene input de buscador y muestra todas las habilidades evaluadas con cabecera propia', () => {
    render(
      <DirectorSeccionRadarChart
        catalogoActuaciones={mockCatalogoActuaciones}
        seccionData={mockSeccionData}
        etapasConfiguradas={mockEtapasConfiguradas}
        activeStages={mockActiveStages}
        seccionLabel="Sección 1° A"
      />
    );

    // No debe existir el buscador
    expect(screen.queryByPlaceholderText(/Buscar habilidad por número o descripción.../i)).not.toBeInTheDocument();

    // Todas las habilidades deben estar presentes
    expect(screen.getByText(/Acciones de repartir cantidades/i)).toBeInTheDocument();
    expect(screen.getByText(/Establece relaciones que involucran acciones de juntar y quitar/i)).toBeInTheDocument();
    expect(screen.getByText(/Matriz de Habilidades Evaluadas \(3\)/i)).toBeInTheDocument();
  });

  test('permite alternar entre Modo Claro y Modo Oscuro mediante el switch interno del radar', () => {
    const handleVariantChange = jest.fn();
    const handleToggleStage = jest.fn();

    render(
      <DirectorSeccionRadarChart
        catalogoActuaciones={mockCatalogoActuaciones}
        seccionData={mockSeccionData}
        etapasConfiguradas={mockEtapasConfiguradas}
        activeStages={mockActiveStages}
        seccionLabel="Sección 1° A"
        onVariantChange={handleVariantChange}
        onToggleStage={handleToggleStage}
      />
    );

    // Inicialmente está en Modo Claro (clásico)
    expect(screen.getByText(/Radar de Competencias y Actuaciones Pedagógicas/i)).toBeInTheDocument();
    const btnModoOscuro = screen.getByRole('button', { name: /Modo Oscuro/i });
    expect(btnModoOscuro).toBeInTheDocument();

    // Clic en el switch para cambiar a Modo Oscuro (el nuevo diseño circular estelar)
    fireEvent.click(btnModoOscuro);

    expect(handleVariantChange).toHaveBeenCalledWith('oscuro');

    // Ahora se renderiza el diseño circular estelar en Modo Oscuro
    expect(screen.getByText(/Radar Circular Estelar de Competencias/i)).toBeInTheDocument();

    // Verifica que al salir de Solo Global, alternar una etapa llama onToggleStage
    fireEvent.click(screen.getByTestId('toggle-solo-global-btn'));
    const btnEtapaEDI = screen.getByTitle(/Alternar Diagnóstica \(EDI\)/i);
    expect(btnEtapaEDI).toBeInTheDocument();
    fireEvent.click(btnEtapaEDI);
    expect(handleToggleStage).toHaveBeenCalledWith('edi');

    // Clic en Modo Claro para volver al diseño tradicional
    const btnModoClaro = screen.getByRole('button', { name: /Modo Claro/i });
    fireEvent.click(btnModoClaro);
    expect(handleVariantChange).toHaveBeenCalledWith('claro');
    expect(screen.getByText(/Radar de Competencias y Actuaciones Pedagógicas/i)).toBeInTheDocument();
  });

  test('renderiza directamente la variante oscuro cuando se especifica por prop', () => {
    render(
      <DirectorSeccionRadarChart
        catalogoActuaciones={mockCatalogoActuaciones}
        seccionData={mockSeccionData}
        etapasConfiguradas={mockEtapasConfiguradas}
        activeStages={mockActiveStages}
        seccionLabel="Sección 1° A"
        variant="oscuro"
      />
    );

    expect(screen.getByText(/Radar Circular Estelar de Competencias • Sección 1° A/i)).toBeInTheDocument();
    expect(screen.getByText(/Diseño circular concéntrico con halo de habilidades/i)).toBeInTheDocument();
  });

  test('en Modo Claro renderiza también la cabecera institucional Radar del Aprendizaje', () => {
    render(
      <DirectorSeccionRadarChart
        catalogoActuaciones={mockCatalogoActuaciones}
        seccionData={mockSeccionData}
        etapasConfiguradas={mockEtapasConfiguradas}
        activeStages={mockActiveStages}
        seccionLabel="Sección 1° A"
        variant="claro"
      />
    );

    expect(screen.getByText(/Radar del Aprendizaje · 3 habilidades/i)).toBeInTheDocument();
    expect(screen.getByText(/Tres momentos de aprendizaje, 3 caminos de progreso/i)).toBeInTheDocument();
  });

  test('asigna el color violeta configurado (#7c3aed) a EP3 en el gráfico, leyenda y tabla', () => {
    expect(getSeccionRadarEtapaPalette('ep3', 3).border).toBe('#7c3aed');
    expect(getSeccionRadarEtapaPalette('EP3', 3).border).toBe('#7c3aed');

    render(
      <DirectorSeccionRadarChart
        catalogoActuaciones={mockCatalogoActuaciones}
        seccionData={{
          ...mockSeccionData,
          etapas: {
            ...mockSeccionData.etapas,
            ep3: {
              etapaKey: 'ep3',
              etapaLabel: 'Proceso 3 (EP3)',
              totalParticipantes: 25,
              promedioPuntaje: 19,
              promedioPorcentaje: 95,
              promedioCorrectas: 19,
              maxPuntaje: 20,
              tasaLogroPorActuacion: { 1: 95, 2: 92, 3: 90 },
            },
          },
        }}
        etapasConfiguradas={[
          ...mockEtapasConfiguradas,
          { key: 'ep3', label: 'Proceso 3 (EP3)' },
        ]}
        activeStages={{ ...mockActiveStages, ep3: true }}
        seccionLabel="Sección 1° A"
        variant="claro"
      />
    );

    // Salir de Solo Global para verificar las curvas individuales y columnas de cada etapa
    fireEvent.click(screen.getByTestId('toggle-solo-global-btn'));

    expect(
      screen
        .getAllByTestId('radar-claro-stage-polygon')
        .map((el) => el.getAttribute('stroke'))
    ).toEqual(['#2563eb', '#d97706', '#059669', '#7c3aed']);
    const ep3LegendBtn = screen.getByTitle('Alternar Proceso 3 (EP3)');
    expect(ep3LegendBtn.querySelector('span')).toHaveStyle({ backgroundColor: '#7c3aed' });
    const ep3CellPill = screen.getByTitle('Proceso 3 (EP3): 95% de acierto');
    expect(ep3CellPill).toHaveStyle({ backgroundColor: '#7c3aed' });
  });

  test('renderiza el anillo exterior de categorías por aula en Modo Claro y Modo Oscuro con regla Opción A', () => {
    const categoriasHabilidades: CategoriaHabilidadRango[] = [
      { id: 'cat-num', nombre: 'Conteo y Suma', desde: 1, hasta: 2, color: '#3b82f6' },
      { id: 'cat-mult', nombre: 'Multiplicativo', desde: 3, hasta: 3, color: '#a855f7' },
    ];

    // Con mockSeccionData: act 1 tiene prom=(60+75+92)/3 = 75.6% -> Consolidación; act 2 = 68% -> Iniciándose; act 3 = 47.6% -> Por desarrollo
    // Pasamos 5 estudiantes reales por fila para comprobar Opción A (4 autonómicos de 5 en act 1 = 80%, 0 de 5 en act 2 -> total 4/10 = 40% Aut / 60% No Aut)
    const estudiantesAula: any[] = [
      ...Array.from({ length: 4 }, (_, i) => ({
        dni: `a-${i}`,
        nombres: `A${i}`,
        apellidos: 'Test',
        nombresApellidos: `A${i} Test`,
        nombreCompleto: `A${i} Test`,
        seccion: '1',
        grado: 3,
        puntajeInicial: 10,
        puntajeFinal: 20,
        deltaPuntaje: 10,
        nivelInicial: 'En Inicio',
        nivelFinal: 'Satisfactorio',
        estadoTrayectoria: 'superacion',
        porcentajeAsistencia: 100,
        diferenciaConAula: 0,
        etapas: {
          edi: { actuacionesResultados: { 1: 2, 2: 1, 3: 2 } },
          ep1: { actuacionesResultados: { 1: 2, 2: 1, 3: 2 } },
          ep2: { actuacionesResultados: { 1: 2, 2: 1, 3: 2 } },
        },
        historial: [],
      })),
      {
        dni: 'a-last',
        nombres: 'ALast',
        apellidos: 'Test',
        nombresApellidos: 'ALast Test',
        nombreCompleto: 'ALast Test',
        seccion: '1',
        grado: 3,
        puntajeInicial: 10,
        puntajeFinal: 12,
        deltaPuntaje: 2,
        nivelInicial: 'En Inicio',
        nivelFinal: 'En Proceso',
        estadoTrayectoria: 'estable',
        porcentajeAsistencia: 100,
        diferenciaConAula: 0,
        etapas: {
          edi: { actuacionesResultados: { 1: 1, 2: 1, 3: 1 } },
          ep1: { actuacionesResultados: { 1: 1, 2: 1, 3: 1 } },
          ep2: { actuacionesResultados: { 1: 1, 2: 1, 3: 1 } },
        },
        historial: [],
      },
    ];

    const { rerender } = render(
      <DirectorSeccionRadarChart
        catalogoActuaciones={mockCatalogoActuaciones}
        seccionData={mockSeccionData}
        estudiantes={estudiantesAula}
        etapasConfiguradas={mockEtapasConfiguradas}
        activeStages={mockActiveStages}
        seccionLabel="Sección 1° A"
        variant="claro"
        categoriasHabilidades={categoriasHabilidades}
      />
    );

    expect(screen.getByTestId('seccion-radar-claro-svg')).toBeInTheDocument();
    expect(screen.getByTestId('diana-categorias-outer-ring')).toBeInTheDocument();
    expect(screen.getByTestId('diana-categoria-sector-cat-num')).toBeInTheDocument();

    // Regla Opción A en cat-num: act 1 (4/5 Aut) + act 2 (0/5 Aut) = 4/10 = 40% Autonomía y 60% Restante
    // Y desglose de estudiantes únicos: 0/5 lograron en ambas preguntas del bloque
    fireEvent.mouseEnter(screen.getByTestId('diana-categoria-sector-cat-num'));
    const estudiantesHover = screen.getByTestId('diana-categoria-estudiantes-autonomia');
    expect(estudiantesHover).toHaveTextContent('Estudiantes (5):');
    expect(estudiantesHover).toHaveTextContent(/0 lograron Autonomía\s*\(0%\)/);
    expect(estudiantesHover).toHaveTextContent(/5 no lograron\s*\(100%\)/);
    fireEvent.mouseLeave(screen.getByTestId('diana-categoria-sector-cat-num'));

    fireEvent.click(screen.getByTestId('diana-categoria-sector-cat-num'));
    const panelClaro = screen.getByTestId('detalle-categorias-resumen-panel');
    expect(panelClaro).toHaveTextContent('Conteo y Suma');
    expect(panelClaro).toHaveTextContent('40%');
    expect(panelClaro).toHaveTextContent('60%');
    const estudiantesPanelNum = screen.getByTestId('diana-categoria-estudiantes-autonomia');
    expect(estudiantesPanelNum).toHaveTextContent('Estudiantes (5):');
    expect(estudiantesPanelNum).toHaveTextContent('0 lograron Autonomía');
    expect(estudiantesPanelNum).toHaveTextContent('5 no lograron');

    // En cat-mult (preg 3): 4 estudiantes lograron Autonomía (80%) y 1 no logró (20%)
    fireEvent.click(screen.getByTestId('diana-categoria-sector-cat-mult'));
    const estudiantesPanelMult = screen.getByTestId('diana-categoria-estudiantes-autonomia');
    expect(estudiantesPanelMult).toHaveTextContent('Estudiantes (5):');
    expect(estudiantesPanelMult).toHaveTextContent('4 lograron Autonomía');
    expect(estudiantesPanelMult).toHaveTextContent('1 no logró');

    // Botón de fórmula con texto de nivel aula
    fireEvent.click(screen.getByTestId('diana-categoria-formula-info-btn'));
    expect(screen.getByTestId('diana-categoria-formula-popover')).toHaveTextContent(
      /35 estudiantes/i
    );

    // También debe renderizarse en Modo Oscuro manteniendo el anillo exterior y popup
    rerender(
      <DirectorSeccionRadarChart
        catalogoActuaciones={mockCatalogoActuaciones}
        seccionData={mockSeccionData}
        estudiantes={estudiantesAula}
        etapasConfiguradas={mockEtapasConfiguradas}
        activeStages={mockActiveStages}
        seccionLabel="Sección 1° A"
        variant="oscuro"
        categoriasHabilidades={categoriasHabilidades}
      />
    );

    expect(screen.getByTestId('seccion-radar-oscuro-svg')).toBeInTheDocument();
    expect(screen.getByTestId('diana-categorias-outer-ring')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('diana-categoria-sector-cat-mult'));
    expect(screen.getByTestId('diana-categoria-sector-cat-mult')).toHaveAttribute('data-active', 'true');
  });

  test('muestra y permite alternar el Promedio Global consolidado en Modo Claro y Modo Oscuro', () => {
    window.localStorage.removeItem('eva_director_seccion_radar_theme');
    render(
      <DirectorSeccionRadarChart
        catalogoActuaciones={mockCatalogoActuaciones}
        seccionData={mockSeccionData}
        etapasConfiguradas={mockEtapasConfiguradas}
        activeStages={mockActiveStages}
        seccionLabel="Sección 1° A"
      />
    );

    // Con mockSeccionData: act 1=(60+75+92)/3=75.7%, act 2=(52+68+84)/3=68%, act 3=(40+45+58)/3=47.7% -> prom=63.8%
    const toggleBtn = screen.getByTestId('toggle-promedio-global-btn');
    expect(toggleBtn).toHaveTextContent('Promedio Global');
    expect(toggleBtn).toHaveTextContent('(63.8%)');
    expect(screen.getByTestId('radar-claro-global-polygon')).toBeInTheDocument();

    // Salir de Solo Global para probar ocultar/mostrar la curva de Promedio Global junto a las etapas
    fireEvent.click(screen.getByTestId('toggle-solo-global-btn'));

    // Ocultar Promedio Global en Modo Claro
    fireEvent.click(toggleBtn);
    expect(screen.queryByTestId('radar-claro-global-polygon')).not.toBeInTheDocument();

    // Volver a activar y cambiar a Modo Oscuro -> mantiene el polígono de Promedio Global
    fireEvent.click(toggleBtn);
    expect(screen.getByTestId('radar-claro-global-polygon')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Modo Oscuro/i }));
    expect(screen.getByTestId('radar-oscuro-global-polygon')).toBeInTheDocument();

    // Ocultarlo desde el toggle sincronizado también lo oculta en Modo Oscuro
    fireEvent.click(toggleBtn);
    expect(screen.queryByTestId('radar-oscuro-global-polygon')).not.toBeInTheDocument();
    window.localStorage.removeItem('eva_director_seccion_radar_theme');
  });

  test('en modo Solo Global oculta curvas individuales, mantiene Promedio Global, anillo Variante A y columna GLOBAL en tabla', () => {
    window.localStorage.removeItem('eva_director_seccion_radar_theme');
    const categoriasHabilidades: CategoriaHabilidadRango[] = [
      { id: 'cat-num', nombre: 'Conteo y Suma', desde: 1, hasta: 2, color: '#3b82f6' },
      { id: 'cat-mult', nombre: 'Multiplicativo', desde: 3, hasta: 3, color: '#a855f7' },
    ];

    const estudiantesAula: any[] = [
      ...Array.from({ length: 4 }, (_, i) => ({
        dni: `sg-${i}`,
        nombres: `S${i}`,
        apellidos: 'Test',
        nombresApellidos: `S${i} Test`,
        nombreCompleto: `S${i} Test`,
        seccion: '1',
        grado: 3,
        puntajeInicial: 10,
        puntajeFinal: 20,
        deltaPuntaje: 10,
        nivelInicial: 'En Inicio',
        nivelFinal: 'Satisfactorio',
        estadoTrayectoria: 'superacion',
        porcentajeAsistencia: 100,
        diferenciaConAula: 0,
        etapas: {
          edi: { actuacionesResultados: { 1: 2, 2: 1, 3: 2 } },
          ep1: { actuacionesResultados: { 1: 2, 2: 1, 3: 2 } },
          ep2: { actuacionesResultados: { 1: 2, 2: 1, 3: 2 } },
        },
        historial: [],
      })),
      {
        dni: 'sg-last',
        nombres: 'SLast',
        apellidos: 'Test',
        nombresApellidos: 'SLast Test',
        nombreCompleto: 'SLast Test',
        seccion: '1',
        grado: 3,
        puntajeInicial: 10,
        puntajeFinal: 12,
        deltaPuntaje: 2,
        nivelInicial: 'En Inicio',
        nivelFinal: 'En Proceso',
        estadoTrayectoria: 'estable',
        porcentajeAsistencia: 100,
        diferenciaConAula: 0,
        etapas: {
          edi: { actuacionesResultados: { 1: 1, 2: 1, 3: 1 } },
          ep1: { actuacionesResultados: { 1: 1, 2: 1, 3: 1 } },
          ep2: { actuacionesResultados: { 1: 1, 2: 1, 3: 1 } },
        },
        historial: [],
      },
    ];

    render(
      <DirectorSeccionRadarChart
        catalogoActuaciones={mockCatalogoActuaciones}
        seccionData={mockSeccionData}
        estudiantes={estudiantesAula}
        etapasConfiguradas={mockEtapasConfiguradas}
        activeStages={mockActiveStages}
        seccionLabel="Sección 1° A"
        categoriasHabilidades={categoriasHabilidades}
      />
    );

    // Inicia automáticamente en modo Solo Global
    const soloGlobalBtn = screen.getByTestId('toggle-solo-global-btn');
    expect(soloGlobalBtn).toHaveAttribute('aria-pressed', 'true');
    expect(screen.queryAllByTestId('radar-claro-stage-polygon')).toHaveLength(0);
    expect(screen.getByTestId('radar-claro-global-polygon')).toBeInTheDocument();
    expect(screen.getByTestId('th-tabla-global')).toHaveTextContent('GLOBAL');
    expect(screen.getByTestId('cell-global-1')).toHaveTextContent('75.7%');

    // Anillo mantiene cálculo global Variante A (cat-num: 4/10 = 40% Autonomía)
    expect(screen.getByTestId('diana-categorias-outer-ring')).toBeInTheDocument();
    fireEvent.click(screen.getByTestId('diana-categoria-sector-cat-num'));
    expect(screen.getByTestId('detalle-categorias-resumen-panel')).toHaveTextContent('40%');

    // Al cambiar a Modo Oscuro sigue en Solo Global
    fireEvent.click(screen.getByRole('button', { name: /Modo Oscuro/i }));
    expect(screen.queryAllByTestId('radar-oscuro-stage-polygon')).toHaveLength(0);
    expect(screen.getByTestId('radar-oscuro-global-polygon')).toBeInTheDocument();
    expect(screen.getByTestId('diana-categorias-outer-ring')).toBeInTheDocument();

    // Hacer clic en una etapa sale automáticamente de Solo Global y muestra todas las curvas
    fireEvent.click(screen.getByTitle(/Salir de Solo Global y mostrar Diagnóstica \(EDI\)/i));
    expect(screen.getAllByTestId('radar-oscuro-stage-polygon')).toHaveLength(3);
    expect(screen.queryByTestId('th-tabla-global')).not.toBeInTheDocument();

    // Volver a pulsar Solo Global reactiva la vista exclusiva global
    fireEvent.click(soloGlobalBtn);
    expect(screen.queryAllByTestId('radar-oscuro-stage-polygon')).toHaveLength(0);
    expect(screen.getByTestId('th-tabla-global')).toBeInTheDocument();
    window.localStorage.removeItem('eva_director_seccion_radar_theme');
  });

  test('sincroniza hover desde fila de la tabla hacia overlay ligero SVG en Modo Claro y Modo Oscuro', () => {
    window.localStorage.removeItem('eva_director_seccion_radar_theme');
    render(
      <DirectorSeccionRadarChart
        catalogoActuaciones={mockCatalogoActuaciones}
        seccionData={mockSeccionData}
        etapasConfiguradas={mockEtapasConfiguradas}
        activeStages={mockActiveStages}
        seccionLabel="Sección 1° A"
      />
    );

    const row2 = screen.getByTestId('radar-table-row-2');
    expect(screen.queryByTestId('claro-radar-hover-overlay')).not.toBeInTheDocument();

    fireEvent.mouseEnter(row2);
    expect(screen.getByTestId('claro-radar-hover-overlay')).toBeInTheDocument();

    fireEvent.mouseLeave(row2);
    expect(screen.queryByTestId('claro-radar-hover-overlay')).not.toBeInTheDocument();

    // En Modo Oscuro también resalta instantáneamente vía overlay ligero
    fireEvent.click(screen.getByRole('button', { name: /Modo Oscuro/i }));
    const row3 = screen.getByTestId('radar-table-row-3');
    fireEvent.mouseEnter(row3);
    expect(screen.getByTestId('dark-radar-hover-overlay')).toBeInTheDocument();

    fireEvent.mouseLeave(row3);
    expect(screen.queryByTestId('dark-radar-hover-overlay')).not.toBeInTheDocument();
    window.localStorage.removeItem('eva_director_seccion_radar_theme');
  });
});
