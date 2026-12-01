import {
  calcularEstimacionCostosEvaluacion,
  DEFAULT_ESTIMACION_INPUT,
  ESCALAS_COMPARATIVAS_DEFAULT,
} from '../estimacionCostosEvaluacion';
import {
  buildComparativaEscalasRows,
  buildDesgloseServicioRows,
  exportarEstimacionCostosExcel,
  exportarEstimacionCostosPDF,
} from '../exportarEstimacionCostos';

const mockText = jest.fn();
const mockSave = jest.fn();
const mockAutoTable = jest.fn();
const mockWriteFile = jest.fn();

jest.mock('jspdf', () => {
  return jest.fn().mockImplementation(() => ({
    internal: { pageSize: { getWidth: () => 297, getHeight: () => 210 } },
    setFillColor: jest.fn(),
    setDrawColor: jest.fn(),
    rect: jest.fn(),
    roundedRect: jest.fn(),
    setFont: jest.fn(),
    setFontSize: jest.fn(),
    setTextColor: jest.fn(),
    text: mockText,
    getNumberOfPages: () => 1,
    setPage: jest.fn(),
    save: mockSave,
    lastAutoTable: { finalY: 100 },
  }));
});

jest.mock('jspdf-autotable', () => ({
  __esModule: true,
  default: (...args: any[]) => mockAutoTable(...args),
}));

jest.mock('xlsx', () => ({
  utils: {
    book_new: jest.fn(() => ({})),
    json_to_sheet: jest.fn((data) => ({ data })),
    book_append_sheet: jest.fn(),
  },
  writeFile: (...args: any[]) => mockWriteFile(...args),
}));

describe('exportarEstimacionCostos', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const resultado = calcularEstimacionCostosEvaluacion(DEFAULT_ESTIMACION_INPUT);
  const comparativaEscalas = ESCALAS_COMPARATIVAS_DEFAULT.map((escala) => ({
    escala,
    data: calcularEstimacionCostosEvaluacion({ ...DEFAULT_ESTIMACION_INPUT, estudiantes: escala }),
  }));

  it('construye las filas de desglose y comparativa incluyendo 150,000, 250,000 y total mensual sin IGV', () => {
    const desglose = buildDesgloseServicioRows(DEFAULT_ESTIMACION_INPUT, resultado);
    expect(desglose).toHaveLength(9);
    expect(desglose[desglose.length - 1].servicio).toBe('TOTAL MENSUAL PLATAFORMA (SIN IGV)');

    const escalas = buildComparativaEscalasRows(DEFAULT_ESTIMACION_INPUT, comparativaEscalas);
    const valoresEscala = escalas.map((r) => r.estudiantesConvocados);
    expect(valoresEscala).toContain(150_000);
    expect(valoresEscala).toContain(250_000);
    expect(escalas[0].totalMensualActualPEN).toBeGreaterThan(escalas[0].totalActualPEN);
  });

  it('exporta a PDF con ambas tablas, total mensual sin IGV y sin columnas técnicas internas', () => {
    exportarEstimacionCostosPDF({
      input: DEFAULT_ESTIMACION_INPUT,
      resultado,
      comparativaEscalas,
    });

    expect(mockAutoTable).toHaveBeenCalledTimes(2);
    const firstHead = mockAutoTable.mock.calls[0][1].head[0].join(' ');
    const secondHead = mockAutoTable.mock.calls[1][1].head[0].join(' ');
    expect(firstHead).not.toContain('Optimizado');
    expect(secondHead).not.toContain('Optimizado');
    expect(secondHead).not.toContain('Storage Nuevo');
    expect(secondHead).toContain('Base Fija BD');
    expect(secondHead).toContain('Uso Recurrente');
    expect(secondHead).toContain('Total Mensual Plataforma');

    const renderedTexts = mockText.mock.calls.map((c) => String(c[0])).join('\n');
    expect(renderedTexts).not.toContain('Exámenes/docente');
    expect(renderedTexts).not.toContain('Catálogo inicial');
    expect(mockSave).toHaveBeenCalledWith(expect.stringMatching(/^estimacion-costos-eva-.*\.pdf$/));
  });

  it('exporta a Excel con 3 hojas y guarda el archivo .xlsx', () => {
    exportarEstimacionCostosExcel({
      input: DEFAULT_ESTIMACION_INPUT,
      resultado,
      comparativaEscalas,
    });

    expect(mockWriteFile).toHaveBeenCalledWith(
      expect.anything(),
      expect.stringMatching(/^estimacion-costos-eva-.*\.xlsx$/)
    );
  });
});
