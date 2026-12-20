import { TextEncoder, TextDecoder } from 'util';
Object.assign(global, { TextEncoder, TextDecoder });

import ExcelJS from 'exceljs';
import JSZip from 'jszip';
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
    busqueda: 'Búsqueda',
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

    const buf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const zip = await JSZip.loadAsync(buf);
    const docXml = await zip.file('word/document.xml')?.async('string');
    expect(docXml).toBeDefined();
    expect(docXml).toContain('w:orient="landscape"');
    const pgSzMatch = docXml!.match(/<w:pgSz[^>]*w:w="(\d+)"[^>]*w:h="(\d+)"/);
    expect(pgSzMatch).not.toBeNull();
    expect(Number(pgSzMatch![1])).toBeGreaterThan(Number(pgSzMatch![2]));
    expect(pgSzMatch![1]).toBe('16838');
    expect(pgSzMatch![2]).toBe('11906');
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
    expect(proyValues).toContain('PROYECCIÓN POR GRADO / UGEL');
    expect(proyValues).not.toContain('"SECCIÓN"');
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
    expect(proyValues).toContain('PROYECCIÓN POR GRADO / REGIONAL');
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

  it('exporta modo unificado (unifiedFodaDiagnostico) con FODA y Árboles únicos en Excel, PDF y Word', async () => {
    const unifiedPayload: ExportMatricesPayload = {
      ...samplePayload,
      isDocente: false,
      unifiedFodaDiagnostico: true,
      rows: [
        {
          ...samplePayload.rows[0],
          rowKey: '4_1__PROMEDIO_GRADO',
          areaNombre: 'Matemática',
          gradoText: '4°',
          gradoLabel: '4°',
          fortalezas: 'Fortaleza institucional única',
        },
        {
          ...samplePayload.rows[0],
          rowKey: '5_2__PROMEDIO_GRADO',
          areaNombre: 'Lectura',
          gradoText: '5°',
          gradoLabel: '5°',
          fortalezas: 'Fortaleza institucional única',
        },
      ],
    };

    await exportGestionEstrategicaToExcel(unifiedPayload);
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const loadedWb = new ExcelJS.Workbook();
    await loadedWb.xlsx.load(arrayBuffer);

    const fodaSheet = loadedWb.getWorksheet('Matriz FODA');
    // 2 filas de banner + 1 fila vacía + 1 cabecera + 2 filas de Indicador por área (Matemática y Lectura) con columnas FODA combinadas verticalmente (C5:C6)
    expect(fodaSheet?.actualRowCount).toBe(5);
    expect((fodaSheet?.model as any).merges || []).toContain('C5:C6');
    const fodaValues = JSON.stringify(fodaSheet?.getSheetValues() || []);
    expect(fodaValues).toContain('Fortaleza institucional única');
    expect(fodaValues).toContain('MATEMÁTICA');
    expect(fodaValues).toContain('LECTURA');

    await exportGestionEstrategicaToPDF(unifiedPayload);
    await exportGestionEstrategicaToWord(unifiedPayload);
    expect(capturedBlobs).toHaveLength(2);
    expect(mockSave).toHaveBeenCalledTimes(1);
  });

  it('exporta FODA por área (unifiedFodaPorArea) preservando fortalezas propias de cada área en Excel, PDF y Word', async () => {
    const fodaPorAreaPayload: ExportMatricesPayload = {
      ...samplePayload,
      isDocente: false,
      isEspecialista: true,
      unifiedFodaDiagnostico: true,
      unifiedFodaPorArea: true,
      rows: [
        {
          ...samplePayload.rows[0],
          rowKey: '4_1__PROMEDIO_GRADO',
          areaKey: '1',
          areaNombre: 'Matemática',
          gradoText: '4°',
          gradoLabel: '4°',
          fortalezas: 'Fortaleza Matemática',
        },
        {
          ...samplePayload.rows[0],
          rowKey: '5_2__PROMEDIO_GRADO',
          areaKey: '2',
          areaNombre: 'Lectura',
          gradoText: '5°',
          gradoLabel: '5°',
          fortalezas: 'Fortaleza Lectura',
        },
      ],
    };

    await exportGestionEstrategicaToExcel(fodaPorAreaPayload);
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const loadedWb = new ExcelJS.Workbook();
    await loadedWb.xlsx.load(arrayBuffer);

    const fodaSheet = loadedWb.getWorksheet('Matriz FODA');
    expect((fodaSheet?.model as any).merges || []).not.toContain('C5:C6');
    const fodaValues = JSON.stringify(fodaSheet?.getSheetValues() || []);
    expect(fodaValues).toContain('Fortaleza Matemática');
    expect(fodaValues).toContain('Fortaleza Lectura');

    await exportGestionEstrategicaToPDF(fodaPorAreaPayload);
    await exportGestionEstrategicaToWord(fodaPorAreaPayload);
    expect(capturedBlobs).toHaveLength(2);
    expect(mockSave).toHaveBeenCalledTimes(1);
  });

  it('exporta árboles dinámicos con 4 efectos directos y múltiples causas indirectas en Excel, PDF y Word', async () => {
    const dynamicTreePayload: ExportMatricesPayload = {
      ...samplePayload,
      rows: [
        {
          ...samplePayload.rows[0],
          arbolProblemas: {
            ...samplePayload.rows[0].arbolProblemas,
            efectoDirecto4: 'Cuarto efecto independiente',
            causaIndirecta1_2: 'Subcausa 1.2 profunda',
            _upperCount: 4,
            _lowerSubCounts: [2, 1, 1],
          },
        },
      ],
    };

    await exportGestionEstrategicaToExcel(dynamicTreePayload);
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const loadedWb = new ExcelJS.Workbook();
    await loadedWb.xlsx.load(arrayBuffer);

    const probSheet = loadedWb.getWorksheet('Árbol de Problemas');
    const probValues = JSON.stringify(probSheet?.getSheetValues() || []);
    expect(probValues).toContain('Cuarto efecto independiente');
    expect(probValues).toContain('Subcausa 1.2 profunda');

    await exportGestionEstrategicaToPDF(dynamicTreePayload);
    await exportGestionEstrategicaToWord(dynamicTreePayload);
    expect(capturedBlobs).toHaveLength(2);
    expect(mockSave).toHaveBeenCalledTimes(1);
  });

  it('aplica colores distintos por cada etapa de Proyección en Excel (Hitos y Proyección)', async () => {
    await exportGestionEstrategicaToExcel(samplePayload);
    const arrayBuffer = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const loadedWb = new ExcelJS.Workbook();
    await loadedWb.xlsx.load(arrayBuffer);

    const proySheet = loadedWb.getWorksheet('Hitos y Proyección');
    // En Docente, fila 5 = encabezados por hito (col 4=SECCIÓN, 5=PROYECCIÓN, 6=TENDENCIA, 7=Hito 0 EDI, 9=Hito 1 EP1)
    const hito0Fill = proySheet?.getCell(5, 7).fill as ExcelJS.FillPattern | undefined;
    const hito1Fill = proySheet?.getCell(5, 9).fill as ExcelJS.FillPattern | undefined;
    expect(hito0Fill?.fgColor?.argb).toBe('FFE0F2FE');
    expect(hito1Fill?.fgColor?.argb).toBe('FFD1FAE5');
  });

  it('exporta vista Director con unifiedAccionPorNivelArea fusionando Acción, Actividades y Cronograma por nivel y área en Excel, PDF y Word horizontal', async () => {
    const baseSec = [
      {
        seccion: 'A',
        hitos: {
          0: { puntaje: 15, totalEstudiantes: 20, satisfactorioCount: 10, satisfactorioPct: 50 },
        },
      },
    ];
    const unifiedActionPayload: ExportMatricesPayload = {
      ...samplePayload,
      isDocente: false,
      isEspecialista: false,
      unifiedAccionPorNivelArea: true,
      rows: [
        {
          ...samplePayload.rows[0],
          rowKey: '4_1__PROMEDIO_GRADO',
          areaKey: '1',
          areaNombre: 'Matemática',
          nivelKey: 'nivel_1',
          nivelLabel: 'Primaria',
          gradoText: '4°',
          gradoLabel: '4°',
          seccionesData: baseSec,
          accionEstrategica: 'Acción Primaria Matemática',
          actividadesOperativas: 'Actividades Primaria Matemática',
          cronogramaResponsable: 'Mar - Nov / Dir. Primaria',
        },
        {
          ...samplePayload.rows[0],
          rowKey: '5_1__PROMEDIO_GRADO',
          areaKey: '1',
          areaNombre: 'Matemática',
          nivelKey: 'nivel_1',
          nivelLabel: 'Primaria',
          gradoText: '5°',
          gradoLabel: '5°',
          seccionesData: baseSec,
          accionEstrategica: 'Acción Primaria Matemática',
          actividadesOperativas: 'Actividades Primaria Matemática',
          cronogramaResponsable: 'Mar - Nov / Dir. Primaria',
        },
        {
          ...samplePayload.rows[0],
          rowKey: '7_1__PROMEDIO_GRADO',
          areaKey: '1',
          areaNombre: 'Matemática',
          nivelKey: 'nivel_2',
          nivelLabel: 'Secundaria',
          gradoText: '7°',
          gradoLabel: '7°',
          seccionesData: baseSec,
          accionEstrategica: 'Acción Secundaria Matemática',
          actividadesOperativas: 'Actividades Secundaria Matemática',
          cronogramaResponsable: 'Mar - Dic / Coord. Sec.',
        },
        {
          ...samplePayload.rows[0],
          rowKey: '4_2__PROMEDIO_GRADO',
          areaKey: '2',
          areaNombre: 'Comunicación',
          nivelKey: 'nivel_1',
          nivelLabel: 'Primaria',
          gradoText: '4°',
          gradoLabel: '4°',
          seccionesData: baseSec,
          accionEstrategica: 'Acción Primaria Comunicación',
          actividadesOperativas: 'Actividades Primaria Comunicación',
          cronogramaResponsable: 'Abr - Nov / Dir. Comunicación',
        },
      ],
    };

    // 1. Excel: en Hitos y Proyección, 4°+5° Matemática Primaria comparten la celda combinada de Acción estratégica
    await exportGestionEstrategicaToExcel(unifiedActionPayload);
    const excelBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(excelBuf);
    const proySheet = wb.getWorksheet('Hitos y Proyección')!;
    // Hitos=2 -> metasEndCol = 5 + 4 = 9 -> Acción estratégica = col 11 (K)
    // Header ocupa filas 4..6 -> datos inician en fila 7; cada fila tiene 4 subfilas (A 2026/2027 + Proy. 2026/2027)
    const merges: string[] = (proySheet.model as any).merges || [];
    expect(merges).toContain('K7:K14'); // Matemática Primaria (4° + 5°) -> 8 subfilas
    expect(merges).toContain('K15:K18'); // Matemática Secundaria (7°) -> 4 subfilas
    expect(merges).toContain('K19:K22'); // Comunicación Primaria (4°) -> 4 subfilas

    // 2. PDF: Hitos y Proyección (última llamada a autoTable) usa rowSpan=8 para Matemática Primaria
    await exportGestionEstrategicaToPDF(unifiedActionPayload);
    const lastAutoTableCall = mockAutoTable.mock.calls[mockAutoTable.mock.calls.length - 1][1];
    const firstRowFirstSub = lastAutoTableCall.body[0];
    const matPrimActionCell = firstRowFirstSub.find(
      (c: any) => c?.content === 'Acción Primaria Matemática'
    );
    expect(matPrimActionCell?.rowSpan).toBe(8);
    // La segunda fila (5° Matemática Primaria, inicia en subfila índice 4) no debe duplicar la celda de acción
    const secondGradeFirstSub = lastAutoTableCall.body[4];
    expect(
      secondGradeFirstSub.some((c: any) => c?.content === 'Acción Primaria Matemática')
    ).toBe(false);

    // 3. Word (.docx): horizontal y con el contenido por nivel y área
    await exportGestionEstrategicaToWord(unifiedActionPayload);
    const wordBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[1]);
    });
    const zip = await JSZip.loadAsync(wordBuf);
    const docXml = await zip.file('word/document.xml')?.async('string');
    expect(docXml).toContain('w:orient="landscape"');
    expect(docXml).toContain('Acción Primaria Matemática');
    expect(docXml).toContain('Acción Secundaria Matemática');
    expect(docXml).toContain('Acción Primaria Comunicación');
  });

  it('combina Objetivo por área (unifiedObjetivoPorArea) en Excel, PDF y Word para todos los roles (incluyendo Especialista y DREP)', async () => {
    const baseSec = [
      { seccion: 'A', hitos: { 0: { puntaje: 16, totalEstudiantes: 20, satisfactorioCount: 10, satisfactorioPct: 50 } } },
    ];
    const unifiedObjPayload: ExportMatricesPayload = {
      ...samplePayload,
      isDocente: false,
      isEspecialista: true,
      unifiedObjetivoPorArea: true,
      rows: [
        {
          ...samplePayload.rows[0],
          rowKey: '4_1__PROMEDIO_GRADO',
          areaKey: '1',
          areaNombre: 'Matemática',
          gradoText: '4°',
          gradoLabel: '4°',
          seccionesData: baseSec,
          objetivo: 'Objetivo único Matemática',
        },
        {
          ...samplePayload.rows[0],
          rowKey: '5_1__PROMEDIO_GRADO',
          areaKey: '1',
          areaNombre: 'Matemática',
          gradoText: '5°',
          gradoLabel: '5°',
          seccionesData: baseSec,
          objetivo: 'Objetivo único Matemática',
        },
        {
          ...samplePayload.rows[0],
          rowKey: '4_2__PROMEDIO_GRADO',
          areaKey: '2',
          areaNombre: 'Lectura',
          gradoText: '4°',
          gradoLabel: '4°',
          seccionesData: baseSec,
          objetivo: 'Objetivo único Lectura',
        },
      ],
    };

    await exportGestionEstrategicaToExcel(unifiedObjPayload);
    const excelBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(excelBuf);
    const proySheet = wb.getWorksheet('Hitos y Proyección')!;
    const merges: string[] = (proySheet.model as any).merges || [];
    expect(merges).toContain('A7:A10'); // 4° + 5° Matemática -> 4 subfilas en col A (vista grado Especialista/DREP)
    expect(merges).toContain('A11:A12'); // 4° Lectura -> 2 subfilas en col A

    await exportGestionEstrategicaToPDF(unifiedObjPayload);
    const lastAutoTableCall = mockAutoTable.mock.calls[mockAutoTable.mock.calls.length - 1][1];
    const objMatCell = lastAutoTableCall.body[0][0];
    expect(objMatCell.content).toBe('Objetivo único Matemática');
    expect(objMatCell.rowSpan).toBe(4);
    expect(
      lastAutoTableCall.body[2].some((c: any) => c?.content === 'Objetivo único Matemática')
    ).toBe(false);

    await exportGestionEstrategicaToWord(unifiedObjPayload);
    expect(capturedBlobs).toHaveLength(2);
  });

  it('combina Objetivo global (unifiedObjetivoGlobal) para todas las áreas y Matriz CAME única (unifiedMatrizCame) para Especialista/DREP', async () => {
    const baseSec = [
      { seccion: 'A', hitos: { 0: { puntaje: 16, totalEstudiantes: 20, satisfactorioCount: 10, satisfactorioPct: 50 } } },
    ];
    const globalPayload: ExportMatricesPayload = {
      ...samplePayload,
      isDocente: false,
      isEspecialista: true,
      unifiedFodaDiagnostico: true,
      unifiedObjetivoGlobal: true,
      unifiedMatrizCame: true,
      rows: [
        {
          ...samplePayload.rows[0],
          rowKey: '4_1__PROMEDIO_GRADO',
          areaKey: '1',
          areaNombre: 'Matemática',
          gradoText: '4°',
          gradoLabel: '4°',
          seccionesData: baseSec,
          objetivo: 'Objetivo global de campaña',
          matrizCame: {
            corregir: { estrategias: 'Estrategia CAME global', accion: 'Acción CAME global' },
          },
        },
        {
          ...samplePayload.rows[0],
          rowKey: '5_1__PROMEDIO_GRADO',
          areaKey: '1',
          areaNombre: 'Matemática',
          gradoText: '5°',
          gradoLabel: '5°',
          seccionesData: baseSec,
          objetivo: 'Objetivo global de campaña',
          matrizCame: {
            corregir: { estrategias: 'Estrategia CAME global', accion: 'Acción CAME global' },
          },
        },
        {
          ...samplePayload.rows[0],
          rowKey: '4_2__PROMEDIO_GRADO',
          areaKey: '2',
          areaNombre: 'Lectura',
          gradoText: '4°',
          gradoLabel: '4°',
          seccionesData: baseSec,
          objetivo: 'Objetivo global de campaña',
          matrizCame: {
            corregir: { estrategias: 'Estrategia CAME global', accion: 'Acción CAME global' },
          },
        },
      ],
    };

    // Excel: A7:A12 fusiona Objetivo global (3 filas x 2 subfilas); B7:B10 y B11:B12 fusionan 1 Indicador por área; Matriz CAME tiene 1 solo bloque con indicadores por área sin badges
    await exportGestionEstrategicaToExcel(globalPayload);
    const excelBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(excelBuf);
    const proySheet = wb.getWorksheet('Hitos y Proyección')!;
    const proyMerges = (proySheet.model as any).merges || [];
    expect(proyMerges).toContain('A7:A12');
    expect(proyMerges).toContain('B7:B10');
    expect(proyMerges).toContain('B11:B12');

    const cameSheet = wb.getWorksheet('Matriz CAME')!;
    const cameValues = JSON.stringify(cameSheet.getSheetValues() || []);
    expect(cameValues).toContain('MATEMÁTICA');
    expect(cameValues).toContain('LECTURA');
    expect(cameValues).toContain('Estrategia CAME global');
    expect(cameValues.match(/CORREGIR/g)).toHaveLength(1);

    // PDF: Matriz CAME tiene exactamente 4 filas (1 bloque único), FODA tiene 2 filas (1 por área) con rowSpan=2, y Hitos y Proyección rowSpan=6 para Objetivo global + rowSpan=4 para Indicador Matemática
    await exportGestionEstrategicaToPDF(globalPayload);
    const cameAutoTable = mockAutoTable.mock.calls[mockAutoTable.mock.calls.length - 2][1];
    expect(cameAutoTable.body).toHaveLength(4);
    expect(cameAutoTable.body[0][0].content).toContain('MATEMÁTICA');
    expect(cameAutoTable.body[0][0].content).toContain('LECTURA');
    const proyAutoTable = mockAutoTable.mock.calls[mockAutoTable.mock.calls.length - 1][1];
    expect(proyAutoTable.body[0][0].content).toBe('Objetivo global de campaña');
    expect(proyAutoTable.body[0][0].rowSpan).toBe(6);
    expect(proyAutoTable.body[0][1].rowSpan).toBe(4);

    // Word: Matriz CAME unificada incluida con indicadores por área
    await exportGestionEstrategicaToWord(globalPayload);
    const wordBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[1]);
    });
    const zip = await JSZip.loadAsync(wordBuf);
    const docXml = await zip.file('word/document.xml')?.async('string');
    expect(docXml).toContain('MATEMÁTICA');
    expect(docXml).toContain('LECTURA');
    expect(docXml).toContain('Estrategia CAME global');
  });

  it('fusiona Acción, Actividades y Cronograma por área (unifiedAccionPorArea) cruzando niveles y grados para Especialista/DREP y Directores en Excel, PDF y Word', async () => {
    const baseSec = [
      {
        seccion: 'A',
        hitos: {
          0: { puntaje: 16, totalEstudiantes: 20, satisfactorioCount: 10, satisfactorioPct: 50 },
        },
      },
    ];
    const unifiedAreaActionPayload: ExportMatricesPayload = {
      ...samplePayload,
      isDocente: false,
      isEspecialista: true,
      unifiedAccionPorArea: true,
      rows: [
        {
          ...samplePayload.rows[0],
          rowKey: '4_1__PROMEDIO_GRADO',
          areaKey: '1',
          areaNombre: 'Matemática',
          nivelKey: 'nivel_1',
          nivelLabel: 'Primaria',
          gradoText: '4°',
          gradoLabel: '4°',
          seccionesData: baseSec,
          accionEstrategica: 'Acción integral Matemática',
          actividadesOperativas: 'Actividades integrales Matemática',
          cronogramaResponsable: 'Mar - Dic / Especialista Mat',
        },
        {
          ...samplePayload.rows[0],
          rowKey: '7_1__PROMEDIO_GRADO',
          areaKey: '1',
          areaNombre: 'Matemática',
          nivelKey: 'nivel_2',
          nivelLabel: 'Secundaria',
          gradoText: '7°',
          gradoLabel: '7°',
          seccionesData: baseSec,
          accionEstrategica: 'Acción integral Matemática',
          actividadesOperativas: 'Actividades integrales Matemática',
          cronogramaResponsable: 'Mar - Dic / Especialista Mat',
        },
        {
          ...samplePayload.rows[0],
          rowKey: '4_2__PROMEDIO_GRADO',
          areaKey: '2',
          areaNombre: 'Comunicación',
          nivelKey: 'nivel_1',
          nivelLabel: 'Primaria',
          gradoText: '4°',
          gradoLabel: '4°',
          seccionesData: baseSec,
          accionEstrategica: 'Acción integral Comunicación',
          actividadesOperativas: 'Actividades integrales Comunicación',
          cronogramaResponsable: 'Abr - Nov / Especialista Com',
        },
      ],
    };

    // 1. Excel: en Hitos y Proyección (vista Especialista/DREP: 2 subfilas por grado, sin col Sección -> col J=10 es Acción, K=11 Actividades, L=12 Cronograma),
    // Matemática Primaria + Secundaria (4° + 7° -> 4 subfilas) comparten J7:J10; Comunicación (4° -> 2 subfilas) ocupa J11:J12.
    await exportGestionEstrategicaToExcel(unifiedAreaActionPayload);
    const excelBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(excelBuf);
    const proySheet = wb.getWorksheet('Hitos y Proyección')!;
    const merges: string[] = (proySheet.model as any).merges || [];
    expect(merges).toContain('J7:J10');
    expect(merges).toContain('K7:K10');
    expect(merges).toContain('L7:L10');
    expect(merges).toContain('J11:J12');

    // 2. PDF: Matemática usa rowSpan=4 (2 grados x 2 subfilas) y la fila 7° no duplica celda
    await exportGestionEstrategicaToPDF(unifiedAreaActionPayload);
    const lastAutoTableCall = mockAutoTable.mock.calls[mockAutoTable.mock.calls.length - 1][1];
    const matActionCell = lastAutoTableCall.body[0].find(
      (c: any) => c?.content === 'Acción integral Matemática'
    );
    expect(matActionCell?.rowSpan).toBe(4);
    expect(
      lastAutoTableCall.body[2].some((c: any) => c?.content === 'Acción integral Matemática')
    ).toBe(false);

    // 3. Word (.docx): incluye textos por área
    await exportGestionEstrategicaToWord(unifiedAreaActionPayload);
    const wordBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[1]);
    });
    const zip = await JSZip.loadAsync(wordBuf);
    const docXml = await zip.file('word/document.xml')?.async('string');
    expect(docXml).toContain('Acción integral Matemática');
    expect(docXml).toContain('Acción integral Comunicación');
  });

  it('exporta Docente con GRADO agrupado, SECCIÓN (con Evaluados/Estudiantes), TENDENCIA antes de METAS y título/rol en Excel, PDF y Word', async () => {
    const docenteMultiSecPayload: ExportMatricesPayload = {
      ...samplePayload,
      heroTitle: 'Mediación Pedagógica Docente',
      roleLabel: 'Docente',
      isDocente: true,
      rows: [
        {
          ...samplePayload.rows[0],
          rowKey: '4_1__A',
          gradoText: '4° A',
          gradoLabel: '4°',
          seccion: 'A',
          evaluadosCount: 18,
          rosterTotalCount: 25,
        },
        {
          ...samplePayload.rows[0],
          rowKey: '4_1__B',
          gradoText: '4° B',
          gradoLabel: '4°',
          seccion: 'B',
          evaluadosCount: 20,
          rosterTotalCount: 24,
        },
      ],
    };

    // 1. Excel: en Hitos y Proyección, col D=SECCIÓN, E=PROYECCIÓN, F=TENDENCIA, G..=METAS, y C7:C14 fusiona "4°"
    await exportGestionEstrategicaToExcel(docenteMultiSecPayload);
    const excelBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[0]);
    });
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(excelBuf);

    const proySheet = wb.getWorksheet('Hitos y Proyección')!;
    expect(proySheet.getCell(1, 1).value).toBe('Mediación Pedagógica Docente — Hitos y Proyección');
    expect(String(proySheet.getCell(2, 1).value)).toContain('Rol: Docente');
    expect(proySheet.getCell(4, 3).value).toBe('GRADO');
    expect(proySheet.getCell(4, 4).value).toBe('SECCIÓN');
    expect(proySheet.getCell(4, 5).value).toBe('PROYECCIÓN POR INSTITUCIÓN Y SECCIÓN');
    expect(proySheet.getCell(4, 6).value).toBe('TENDENCIA');
    expect(String(proySheet.getCell(4, 7).value)).toContain('METAS DE NIVEL SATISFACTORIO');
    expect((proySheet.model as any).merges || []).toContain('C7:C14');
    expect(String(proySheet.getCell(7, 4).value)).toContain('Evaluados: 18');
    expect(String(proySheet.getCell(7, 4).value)).toContain('Estudiantes: 25');
    expect(String(proySheet.getCell(11, 4).value)).toContain('Evaluados: 20');
    expect(proySheet.getCell(8, 8).value).toBe('70%');

    const genSheet = wb.getWorksheet('General')!;
    expect(genSheet.getCell(4, 17).value).toBe('SECCIÓN');
    expect(genSheet.getCell(4, 18).value).toBe('PROYECCIÓN POR INSTITUCIÓN Y SECCIÓN');
    expect(genSheet.getCell(4, 19).value).toBe('TENDENCIA');
    expect(String(genSheet.getCell(4, 20).value)).toContain('METAS DE NIVEL SATISFACTORIO');

    // 2. PDF: cabecera con SECCIÓN -> PROYECCIÓN -> TENDENCIA -> METAS, y GRADO con rowSpan=8
    await exportGestionEstrategicaToPDF(docenteMultiSecPayload);
    const proyPdfCall = mockAutoTable.mock.calls[mockAutoTable.mock.calls.length - 1][1];
    expect(proyPdfCall.head[0].map((c: any) => c.content)).toEqual([
      'OBJETIVO',
      'INDICADORES',
      'GRADO',
      'SECCIÓN',
      'PROYECCIÓN POR INSTITUCIÓN Y SECCIÓN',
      'TENDENCIA',
      'METAS DE NIVEL SATISFACTORIO 2026-2027',
    ]);
    expect(proyPdfCall.body[0][2].content).toContain('4°');
    expect(proyPdfCall.body[0][2].content).not.toContain('4° A');
    expect(proyPdfCall.body[0][2].rowSpan).toBe(8);
    expect(proyPdfCall.body[0][3].content).toContain('Evaluados: 18');

    // 3. Word (.docx): incluye título por rol, Rol: Docente y secciones con conteos
    await exportGestionEstrategicaToWord(docenteMultiSecPayload);
    const wordBuf = await new Promise<ArrayBuffer>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(capturedBlobs[1]);
    });
    const zip = await JSZip.loadAsync(wordBuf);
    const docXml = await zip.file('word/document.xml')?.async('string');
    expect(docXml).toContain('Mediación Pedagógica Docente');
    expect(docXml).toContain('Rol: Docente');
    expect(docXml).toContain('Evaluados: 18');
    expect(docXml).toContain('Estudiantes: 25');
  });
});
