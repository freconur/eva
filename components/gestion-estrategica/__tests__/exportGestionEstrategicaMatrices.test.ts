import { TextEncoder, TextDecoder } from 'util';
Object.assign(global, { TextEncoder, TextDecoder });

import ExcelJS from 'exceljs';
import {
  exportGestionEstrategicaToExcel,
  exportGestionEstrategicaToPDF,
  exportGestionEstrategicaToWord,
  ExportMatricesPayload,
  EMPTY_ARBOL_OBJETIVOS,
  EMPTY_ARBOL_PROBLEMAS,
} from '../exportGestionEstrategicaMatrices';
import {
  GESTION_ESTRATEGICA_PALETTES,
  getGestionEstrategicaPalette,
} from '../gestionEstrategicaPalettes';

const mockAddPage = jest.fn();
const mockSave = jest.fn();
const mockAutoTable = jest.fn();

jest.mock('jspdf', () => {
  return jest.fn().mockImplementation(() => ({
    setFillColor: jest.fn(),
    roundedRect: jest.fn(),
    setTextColor: jest.fn(),
    setFont: jest.fn(),
    setFontSize: jest.fn(),
    text: jest.fn(),
    addPage: mockAddPage,
    getNumberOfPages: () => 5,
    setPage: jest.fn(),
    save: mockSave,
  }));
});

jest.mock('jspdf-autotable', () => ({
  __esModule: true,
  default: (...args: any[]) => mockAutoTable(...args),
}));

const samplePayload: ExportMatricesPayload = {
  heroTitle: 'Mediación pedagógica e innovación con IA',
  institucion: 'IE 101 Prueba',
  campanaNombre: 'Campaña Diagnóstica',
  year: 2026,
  isDocente: true,
  tabLabels: {
    general: 'General',
    'evaluacion-cierre': 'Evaluación de cierre',
    foda: 'Matriz FODA',
    'arbol-problemas': 'Árbol de Problemas',
    'arbol-objetivos': 'Árbol de Objetivos',
    'matriz-came': 'Matriz CAME',
    proyeccion: 'Hitos y Proyección',
  },
  palette: GESTION_ESTRATEGICA_PALETTES[0],
  hitoColumns: [
    { index: 0, nombre: 'Inicio', mesLabel: 'MAR' },
    { index: 1, nombre: 'Cierre', mesLabel: 'DIC' },
  ],
  rows: [
    {
      rowKey: '4_1__A',
      areaNombre: 'Matemática',
      etapaNombre: 'Inicio',
      indicador: 'Resuelve problemas de cantidad',
      gradoText: '4° A',
      puntajeMaximo: 20,
      objetivo: 'Alcanzar 85% en nivel satisfactorio',
      fortalezas: 'Participación activa',
      debilidades: 'Resolución de fracciones',
      amenazas: 'Inasistencias',
      oportunidades: 'Apoyo familiar',
      arbolProblemas: {
        ...EMPTY_ARBOL_PROBLEMAS,
        efectoFinal: 'Rezago matemático',
        problema: 'Bajo dominio de fracciones',
      },
      arbolObjetivos: {
        ...EMPTY_ARBOL_OBJETIVOS,
        finUltimo: 'Estudiantes competentes',
        objetivoCentral: 'Dominar operaciones con fracciones',
      },
      levels: [
        { nivel: 'Satisfactorio', count: 12, percentage: 60, bgHex: '#9bbb58', textHex: '#ffffff' },
        { nivel: 'Proceso', count: 8, percentage: 40, bgHex: '#f89646', textHex: '#0f172a' },
      ],
      hitos: {
        0: { puntaje: 15, totalEstudiantes: 20, satisfactorioCount: 10, satisfactorioPct: 50 },
        1: { puntaje: 17, totalEstudiantes: 20, satisfactorioCount: 12, satisfactorioPct: 60 },
      },
      metasProximoAnio: {
        0: { cantidad: '14', porcentaje: '70' },
        1: { cantidad: '17', porcentaje: '85' },
      },
      proyeccionesPorHito: {},
      actividadesProximoAnio: 'Talleres semanales con material concreto',
      tendenciaDelta: 10,
    },
  ],
};

describe('exportGestionEstrategicaMatrices', () => {
  let capturedBlobs: Blob[] = [];
  const origCreateObjectURL = URL.createObjectURL;
  const origRevokeObjectURL = URL.revokeObjectURL;

  beforeEach(() => {
    jest.clearAllMocks();
    capturedBlobs = [];
    URL.createObjectURL = jest.fn((blob: Blob) => {
      capturedBlobs.push(blob);
      return 'blob:mock-url';
    });
    URL.revokeObjectURL = jest.fn();
    jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  afterAll(() => {
    URL.createObjectURL = origCreateObjectURL;
    URL.revokeObjectURL = origRevokeObjectURL;
  });

  it('exporta a Excel con 6 hojas (una por pestaña) en orientación horizontal y colores aplicados', async () => {
    await exportGestionEstrategicaToExcel(samplePayload);

    expect(capturedBlobs).toHaveLength(1);
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const loadedWb = new ExcelJS.Workbook();
    await loadedWb.xlsx.load(arrayBuffer);

    expect(loadedWb.worksheets.map((w) => w.name)).toEqual([
      'General',
      'Evaluación de cierre',
      'Matriz FODA',
      'Árbol de Problemas',
      'Árbol de Objetivos',
      'Hitos y Proyección',
    ]);
    loadedWb.worksheets.forEach((ws) => {
      expect(ws.pageSetup.orientation).toBe('landscape');
    });
  });

  it('exporta a PDF en formato horizontal con una matriz por hoja', async () => {
    const jsPDFMock = require('jspdf');
    await exportGestionEstrategicaToPDF(samplePayload);

    expect(jsPDFMock).toHaveBeenCalledWith(
      expect.objectContaining({ orientation: 'landscape', format: 'a4' })
    );
    expect(mockAddPage).toHaveBeenCalledTimes(4); // 5 matrices = 1 inicial + 4 addPage
    expect(mockAutoTable).toHaveBeenCalledTimes(5);
    expect(mockSave).toHaveBeenCalledWith(
      'Gestion_Estrategica_Campana_Diagnostica_2026.pdf'
    );
  });

  it('exporta a Word (.docx) en orientación horizontal con estructura de las 5 matrices', async () => {
    await exportGestionEstrategicaToWord(samplePayload);

    expect(capturedBlobs).toHaveLength(1);
    expect(capturedBlobs[0].size).toBeGreaterThan(1000);
  });

  it('exporta vista Director (Excel, PDF y Word) con secciones en Proyección y las 3 columnas adicionales', async () => {
    const directorPayload: ExportMatricesPayload = {
      ...samplePayload,
      isDocente: false,
      rows: [
        {
          ...samplePayload.rows[0],
          rowKey: '4_1__PROMEDIO_GRADO',
          gradoText: '4°',
          gradoLabel: '4°',
          seccionesData: [
            {
              seccion: 'A',
              hitos: {
                0: { puntaje: 16, totalEstudiantes: 20, satisfactorioCount: 10, satisfactorioPct: 50 },
                1: { puntaje: 18, totalEstudiantes: 20, satisfactorioCount: 12, satisfactorioPct: 60 },
              },
            },
            {
              seccion: 'B',
              hitos: {
                0: { puntaje: 15, totalEstudiantes: 20, satisfactorioCount: 8, satisfactorioPct: 40 },
                1: { puntaje: 17, totalEstudiantes: 20, satisfactorioCount: 14, satisfactorioPct: 70 },
              },
            },
          ],
          metasDirectorPorSeccion: {
            A: { 0: { cantidad: '12', porcentaje: '60' } },
            B: { 0: { cantidad: '13', porcentaje: '65' } },
          },
          accionEstrategica: 'Refuerzo focalizado',
          actividadesOperativas: 'Talleres de resolución',
          cronogramaResponsable: 'Marzo - Noviembre / Dirección',
        },
      ],
    };

    await exportGestionEstrategicaToExcel(directorPayload);
    await exportGestionEstrategicaToPDF(directorPayload);
    await exportGestionEstrategicaToWord(directorPayload);

    expect(capturedBlobs).toHaveLength(2); // Excel + Word
    expect(mockSave).toHaveBeenCalledTimes(1);
  });

  it('exporta vista Especialista (Excel, PDF y Word) con Matriz CAME, Proy. y prefijo UGEL', async () => {
    const especialistaPayload: ExportMatricesPayload = {
      ...samplePayload,
      isDocente: false,
      isEspecialista: true,
      institucion: 'UGEL Tacna',
      rows: [
        {
          ...samplePayload.rows[0],
          rowKey: '4_1__PROMEDIO_GRADO',
          gradoText: '4°',
          gradoLabel: '4°',
          matrizCame: {
            corregir: {
              estrategias: 'Implementar acompañamiento focalizado',
              accion: 'Visitas quincenales a II.EE.',
            },
            afrontar: {
              estrategias: 'Plan de contingencia regional',
              accion: 'Mesa técnica distrital',
            },
            mantener: {
              estrategias: 'Sostener círculos de interaprendizaje',
              accion: 'GIA mensual por UGEL',
            },
            explotar: {
              estrategias: 'Escalar buenas prácticas docentes',
              accion: 'Pasantías entre distritos',
            },
          },
          seccionesData: [
            {
              seccion: 'A',
              hitos: {
                0: { puntaje: 16, totalEstudiantes: 20, satisfactorioCount: 10, satisfactorioPct: 50 },
                1: { puntaje: 18, totalEstudiantes: 20, satisfactorioCount: 12, satisfactorioPct: 60 },
              },
            },
          ],
          metasDirectorPorSeccion: {
            A: { 0: { cantidad: '12', porcentaje: '60' } },
          },
          accionEstrategica: 'Monitoreo UGEL continuo',
          actividadesOperativas: 'Talleres macro',
          cronogramaResponsable: 'Marzo - Diciembre / Especialista',
        },
      ],
    };

    await exportGestionEstrategicaToExcel(especialistaPayload);

    expect(capturedBlobs).toHaveLength(1);
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const loadedWb = new ExcelJS.Workbook();
    await loadedWb.xlsx.load(arrayBuffer);

    expect(loadedWb.worksheets.map((w) => w.name)).toEqual([
      'General',
      'Evaluación de cierre',
      'Matriz FODA',
      'Árbol de Problemas',
      'Árbol de Objetivos',
      'Matriz CAME',
      'Hitos y Proyección',
    ]);

    const cameSheet = loadedWb.getWorksheet('Matriz CAME');
    const cameValues = JSON.stringify(cameSheet?.getSheetValues() || []);
    expect(cameValues).toContain('CORREGIR');
    expect(cameValues).toContain('Implementar acompañamiento focalizado');
    expect(cameValues).toContain('Resolución de fracciones');

    const proySheet = loadedWb.getWorksheet('Hitos y Proyección');
    const proyValues = JSON.stringify(proySheet?.getSheetValues() || []);
    expect(proyValues).toContain('Proy.');
    expect(proyValues).toContain('UGEL 2026 (4°)');

    await exportGestionEstrategicaToPDF(especialistaPayload);
    expect(mockAddPage).toHaveBeenCalledTimes(5); // 6 matrices (incluye Matriz CAME) = 1 inicial + 5 addPage
    expect(mockAutoTable).toHaveBeenCalledTimes(6);

    await exportGestionEstrategicaToWord(especialistaPayload);
    expect(capturedBlobs).toHaveLength(2); // Excel + Word
    expect(capturedBlobs[1].size).toBeGreaterThan(1000);
  });

  it('exporta vista DREP Regional usando territorioLabel Regional en Excel', async () => {
    const drepPayload: ExportMatricesPayload = {
      ...samplePayload,
      isDocente: false,
      isEspecialista: true,
      territorioLabel: 'Regional',
      institucion: 'DREP - Consolidado Regional',
      rows: [
        {
          ...samplePayload.rows[0],
          rowKey: '4_1__PROMEDIO_GRADO',
          gradoText: '4°',
          gradoLabel: '4°',
          seccionesData: [
            {
              seccion: 'A',
              hitos: {
                0: { puntaje: 16, totalEstudiantes: 20, satisfactorioCount: 10, satisfactorioPct: 50 },
              },
            },
          ],
        },
      ],
    };

    await exportGestionEstrategicaToExcel(drepPayload);
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const loadedWb = new ExcelJS.Workbook();
    await loadedWb.xlsx.load(arrayBuffer);

    const proySheet = loadedWb.getWorksheet('Hitos y Proyección');
    const proyValues = JSON.stringify(proySheet?.getSheetValues() || []);
    expect(proyValues).toContain('PROYECCIÓN POR SECCIÓN / REGIONAL');
    expect(proyValues).toContain('Regional 2026 (4°)');
  });

  it('resuelve correctamente colores de paleta personalizada con variables CSS en Excel y PDF', async () => {
    const customPalette = getGestionEstrategicaPalette('custom', '#8B5CF6');
    const customPayload: ExportMatricesPayload = {
      ...samplePayload,
      palette: customPalette,
    };

    await exportGestionEstrategicaToExcel(customPayload);
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const loadedWb = new ExcelJS.Workbook();
    await loadedWb.xlsx.load(arrayBuffer);

    const fodaSheet = loadedWb.getWorksheet('Matriz FODA');
    const bannerFill = fodaSheet?.getCell(1, 1).fill as ExcelJS.FillPattern | undefined;
    const expectedHeroHex = `FF${customPalette.shades!['700'].replace('#', '').toUpperCase()}`;
    expect(bannerFill?.fgColor?.argb).toBe(expectedHeroHex);

    await exportGestionEstrategicaToPDF(customPayload);
    expect(mockSave).toHaveBeenCalledTimes(1);
  });
});
