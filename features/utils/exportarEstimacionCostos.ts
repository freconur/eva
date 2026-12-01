import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import {
  EstimacionCostosInput,
  EstimacionCostosResultado,
} from './estimacionCostosEvaluacion';

export interface ComparativaEscalaRow {
  escala: number;
  data: EstimacionCostosResultado;
}

export interface ExportarEstimacionParams {
  input: EstimacionCostosInput;
  resultado: EstimacionCostosResultado;
  comparativaEscalas: ComparativaEscalaRow[];
}

const fmtInt = (val: number) => new Intl.NumberFormat('es-PE').format(Math.round(val));
const fmtNum2 = (val: number) => Number(val.toFixed(2));

/**
 * Construye las filas normalizadas del desglose técnico por servicio GCP.
 */
export function buildDesgloseServicioRows(
  input: EstimacionCostosInput,
  resultado: EstimacionCostosResultado,
  simplificadoCliente = false
) {
  const tc = input.tipoCambio;
  const rows = [
    {
      servicio: 'Firestore Escrituras',
      consumoActual: simplificadoCliente
        ? `${fmtInt(resultado.actual.totalEscrituras)} ops`
        : `${fmtInt(resultado.actual.totalEscrituras)} ops (${resultado.actual.escriturasPorExamen}/ex.)`,
      actualUSD: fmtNum2(resultado.actual.costoEscriturasUSD),
      actualPEN: fmtNum2(resultado.actual.costoEscriturasUSD * tc),
      optimizadoUSD: fmtNum2(resultado.optimizado.costoEscriturasUSD),
      optimizadoPEN: fmtNum2(resultado.optimizado.costoEscriturasUSD * tc),
    },
    {
      servicio: 'Firestore Lecturas',
      consumoActual: simplificadoCliente
        ? `${fmtInt(resultado.actual.totalLecturas)} ops`
        : `${fmtInt(resultado.actual.totalLecturas)} ops (${resultado.actual.lecturasEntradaDocente}/doc. + ${resultado.actual.lecturasRecurrentesPorExamen}/ex.)`,
      actualUSD: fmtNum2(resultado.actual.costoLecturasUSD),
      actualPEN: fmtNum2(resultado.actual.costoLecturasUSD * tc),
      optimizadoUSD: fmtNum2(resultado.optimizado.costoLecturasUSD),
      optimizadoPEN: fmtNum2(resultado.optimizado.costoLecturasUSD * tc),
    },
    {
      servicio: 'Almacenamiento Firestore (mes)',
      consumoActual: `${resultado.actual.almacenamientoGB.toFixed(2)} GB nuevos (~17 KB/ex.)`,
      actualUSD: fmtNum2(resultado.actual.costoAlmacenamientoMensualUSD),
      actualPEN: fmtNum2(resultado.actual.costoAlmacenamientoMensualUSD * tc),
      optimizadoUSD: fmtNum2(resultado.optimizado.costoAlmacenamientoMensualUSD),
      optimizadoPEN: fmtNum2(resultado.optimizado.costoAlmacenamientoMensualUSD * tc),
    },
    {
      servicio: 'Cloud Functions v2 (CPU/RAM)',
      consumoActual: `${fmtInt(resultado.examenesRendidos)} invocaciones (256MiB)`,
      actualUSD: fmtNum2(resultado.actual.costoCloudFunctionsUSD),
      actualPEN: fmtNum2(resultado.actual.costoCloudFunctionsUSD * tc),
      optimizadoUSD: fmtNum2(resultado.optimizado.costoCloudFunctionsUSD),
      optimizadoPEN: fmtNum2(resultado.optimizado.costoCloudFunctionsUSD * tc),
    },
    {
      servicio: 'Transferencia de Red (Egress)',
      consumoActual: `${resultado.actual.egressGB.toFixed(2)} GB salientes`,
      actualUSD: fmtNum2(resultado.actual.costoEgressUSD),
      actualPEN: fmtNum2(resultado.actual.costoEgressUSD * tc),
      optimizadoUSD: fmtNum2(resultado.optimizado.costoEgressUSD),
      optimizadoPEN: fmtNum2(resultado.optimizado.costoEgressUSD * tc),
    },
    {
      servicio: 'Subtotal Campaña (Evaluación)',
      consumoActual: `${fmtInt(resultado.examenesRendidos)} exámenes`,
      actualUSD: fmtNum2(resultado.actual.totalUSD),
      actualPEN: fmtNum2(resultado.actual.totalPEN),
      optimizadoUSD: fmtNum2(resultado.optimizado.totalUSD),
      optimizadoPEN: fmtNum2(resultado.optimizado.totalPEN),
    },
    {
      servicio: 'Base fija mensual BD (Storage histórico)',
      consumoActual: 'Almacenamiento histórico acumulado',
      actualUSD: fmtNum2(resultado.proyeccionMensual.baseFijaMensualUSD),
      actualPEN: fmtNum2(resultado.proyeccionMensual.baseFijaMensualPEN),
      optimizadoUSD: fmtNum2(resultado.proyeccionMensual.baseFijaMensualUSD),
      optimizadoPEN: fmtNum2(resultado.proyeccionMensual.baseFijaMensualPEN),
    },
    {
      servicio: `Uso recurrente y reportes (+${resultado.proyeccionMensual.margenRecurrentePct}%)`,
      consumoActual: 'Reportes, consultas y navegación diaria',
      actualUSD: fmtNum2(resultado.proyeccionMensual.adicionalRecurrenteUSD),
      actualPEN: fmtNum2(resultado.proyeccionMensual.adicionalRecurrentePEN),
      optimizadoUSD: fmtNum2(
        resultado.optimizado.totalUSD * (resultado.proyeccionMensual.margenRecurrentePct / 100)
      ),
      optimizadoPEN: fmtNum2(
        resultado.optimizado.totalPEN * (resultado.proyeccionMensual.margenRecurrentePct / 100)
      ),
    },
    {
      servicio: 'TOTAL MENSUAL PLATAFORMA (SIN IGV)',
      consumoActual: 'Campaña + Base fija + Uso recurrente',
      actualUSD: fmtNum2(resultado.proyeccionMensual.totalMensualActualUSD),
      actualPEN: fmtNum2(resultado.proyeccionMensual.totalMensualActualPEN),
      optimizadoUSD: fmtNum2(resultado.proyeccionMensual.totalMensualOptimizadoUSD),
      optimizadoPEN: fmtNum2(resultado.proyeccionMensual.totalMensualOptimizadoPEN),
    },
  ];

  return rows;
}

/**
 * Construye las filas normalizadas de la tabla comparativa por escala de estudiantes.
 */
export function buildComparativaEscalasRows(
  input: EstimacionCostosInput,
  comparativaEscalas: ComparativaEscalaRow[]
) {
  return comparativaEscalas.map(({ escala, data }) => ({
    estudiantesConvocados: escala,
    examenesRendidos: data.examenesRendidos,
    escriturasActual: data.actual.totalEscrituras,
    lecturasActual: data.actual.totalLecturas,
    totalActualUSD: fmtNum2(data.actual.totalUSD),
    totalActualPEN: fmtNum2(data.actual.totalPEN),
    baseFijaMensualUSD: fmtNum2(data.proyeccionMensual.baseFijaMensualUSD),
    baseFijaMensualPEN: fmtNum2(data.proyeccionMensual.baseFijaMensualPEN),
    adicionalRecurrenteUSD: fmtNum2(data.proyeccionMensual.adicionalRecurrenteUSD),
    adicionalRecurrentePEN: fmtNum2(data.proyeccionMensual.adicionalRecurrentePEN),
    totalMensualActualUSD: fmtNum2(data.proyeccionMensual.totalMensualActualUSD),
    totalMensualActualPEN: fmtNum2(data.proyeccionMensual.totalMensualActualPEN),
    totalOptimizadoUSD: fmtNum2(data.optimizado.totalUSD),
    totalOptimizadoPEN: fmtNum2(data.optimizado.totalPEN),
    totalMensualOptimizadoUSD: fmtNum2(data.proyeccionMensual.totalMensualOptimizadoUSD),
    totalMensualOptimizadoPEN: fmtNum2(data.proyeccionMensual.totalMensualOptimizadoPEN),
    storageNuevoGB: fmtNum2(data.actual.almacenamientoGB),
    storageMensualPEN: fmtNum2(data.actual.costoAlmacenamientoMensualUSD * input.tipoCambio),
  }));
}

function getDateStampForFilename() {
  return new Date().toISOString().split('T')[0];
}

/**
 * Exporta en formato PDF el desglose por servicio GCP y la comparativa por escala de estudiantes.
 */
export function exportarEstimacionCostosPDF({
  input,
  resultado,
  comparativaEscalas,
}: ExportarEstimacionParams) {
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Cabecera
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 26, 'F');
  doc.setFillColor(37, 99, 235);
  doc.rect(0, 26, pageWidth, 2, 'F');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(255, 255, 255);
  doc.text('ESTIMACIÓN DE COSTOS EN LA NUBE (GCP / FIREBASE)', 14, 12);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(203, 213, 225);
  doc.text('Sistema EVA — Desglose por Servicio y Comparativa por Escala de Estudiantes', 14, 20);

  const fechaHoy = new Date().toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
  doc.text(`Fecha de Emisión: ${fechaHoy}`, pageWidth - 14, 20, { align: 'right' });

  // Resumen de parámetros
  let currentY = 34;
  doc.setFillColor(248, 250, 252);
  doc.roundedRect(14, currentY, pageWidth - 28, 22, 2, 2, 'F');
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, currentY, pageWidth - 28, 22, 2, 2, 'S');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(30, 41, 59);
  doc.text('PARÁMETROS DE SIMULACIÓN SELECCIONADOS', 18, currentY + 6);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `Estudiantes convocados: ${fmtInt(resultado.estudiantesConvocados)} | Asistencia: ${input.asistenciaPct}% (${fmtInt(resultado.estudiantesEfectivos)}) | Pruebas/alumno: ${input.momentosOAreas} | Exámenes rendidos: ${fmtInt(resultado.examenesRendidos)}`,
    18,
    currentY + 12
  );
  doc.text(
    `Preguntas por prueba: ${input.preguntas} | Tipo de cambio: S/. ${input.tipoCambio.toFixed(2)} | Free Tier: ${input.incluirFreeTier ? 'Sí' : 'No (Techo bruto)'} | Valores sin IGV`,
    18,
    currentY + 18
  );

  currentY += 28;

  // Tabla 1: Desglose por Servicio GCP
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Desglose por Servicio GCP', 14, currentY);

  const desgloseRows = buildDesgloseServicioRows(input, resultado, true);

  autoTable(doc, {
    startY: currentY + 3,
    head: [['Servicio', 'Consumo Estimado', 'Costo (USD)', 'Costo (PEN)']],
    body: desgloseRows.map((r) => [
      r.servicio,
      r.consumoActual,
      `$${r.actualUSD.toFixed(2)}`,
      `S/. ${r.actualPEN.toFixed(2)}`,
    ]),
    theme: 'grid',
    styles: { fontSize: 8.5, cellPadding: 2.5, textColor: [30, 41, 59] },
    headStyles: { fillColor: [30, 41, 59], textColor: 255, fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 65 },
      2: { halign: 'right' },
      3: { halign: 'right' },
    },
    didParseCell: (hookData) => {
      if (
        hookData.section === 'body' &&
        (hookData.row.index === desgloseRows.length - 1 ||
          hookData.row.index === desgloseRows.length - 4)
      ) {
        hookData.cell.styles.fillColor =
          hookData.row.index === desgloseRows.length - 1 ? [239, 246, 255] : [248, 250, 252];
        hookData.cell.styles.fontStyle = 'bold';
      }
    },
  });

  const afterFirstTableY = (doc as any).lastAutoTable?.finalY || currentY + 55;
  const secondTitleY = afterFirstTableY + 10;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(15, 23, 42);
  doc.text('2. Comparativa por Escala de Estudiantes (Sin IGV)', 14, secondTitleY);

  const escalaRows = buildComparativaEscalasRows(input, comparativaEscalas);

  autoTable(doc, {
    startY: secondTitleY + 3,
    head: [
      [
        'Estudiantes Convocados',
        'Exámenes Rendidos',
        'Escrituras',
        'Lecturas',
        'Campaña (PEN / USD)',
        'Base Fija BD',
        `Uso Recurrente (+${resultado.proyeccionMensual.margenRecurrentePct}%)`,
        'Total Mensual Plataforma (PEN / USD)',
      ],
    ],
    body: escalaRows.map((r) => [
      `${fmtInt(r.estudiantesConvocados)} alumnos`,
      fmtInt(r.examenesRendidos),
      fmtInt(r.escriturasActual),
      fmtInt(r.lecturasActual),
      `S/. ${r.totalActualPEN.toFixed(2)} ($${r.totalActualUSD.toFixed(2)})`,
      `S/. ${r.baseFijaMensualPEN.toFixed(2)} ($${r.baseFijaMensualUSD.toFixed(2)})`,
      `S/. ${r.adicionalRecurrentePEN.toFixed(2)} ($${r.adicionalRecurrenteUSD.toFixed(2)})`,
      `S/. ${r.totalMensualActualPEN.toFixed(2)} ($${r.totalMensualActualUSD.toFixed(2)})`,
    ]),
    theme: 'grid',
    styles: { fontSize: 8, cellPadding: 2.2, textColor: [30, 41, 59] },
    headStyles: { fillColor: [37, 99, 235], textColor: 255, fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold' },
      1: { halign: 'right' },
      2: { halign: 'right' },
      3: { halign: 'right' },
      4: { halign: 'right' },
      5: { halign: 'right' },
      6: { halign: 'right' },
      7: { halign: 'right', fontStyle: 'bold' },
    },
    didParseCell: (hookData) => {
      if (
        hookData.section === 'body' &&
        escalaRows[hookData.row.index]?.estudiantesConvocados === input.estudiantes
      ) {
        hookData.cell.styles.fillColor = [239, 246, 255];
        hookData.cell.styles.fontStyle = 'bold';
      }
    },
  });

  // Pie de página
  const totalPages = doc.getNumberOfPages();
  for (let i = 1; i <= totalPages; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `EVA • Montos estimados sin IGV (incluye base fija mensual + ${resultado.proyeccionMensual.margenRecurrentePct}% por reportes y uso recurrente) — Página ${i} de ${totalPages}`,
      14,
      pageHeight - 8
    );
  }

  doc.save(`estimacion-costos-eva-${getDateStampForFilename()}.pdf`);
}

/**
 * Exporta a un libro Excel (.xlsx) los parámetros, el desglose por servicio y la comparativa por escala.
 */
export function exportarEstimacionCostosExcel({
  input,
  resultado,
  comparativaEscalas,
}: ExportarEstimacionParams) {
  const workbook = XLSX.utils.book_new();

  const resumenData = [
    { Parámetro: 'Estudiantes convocados', Valor: resultado.estudiantesConvocados },
    { Parámetro: 'Asistencia (%)', Valor: input.asistenciaPct },
    { Parámetro: 'Estudiantes efectivos', Valor: resultado.estudiantesEfectivos },
    { Parámetro: 'Pruebas por estudiante', Valor: input.momentosOAreas },
    { Parámetro: 'Exámenes rendidos', Valor: resultado.examenesRendidos },
    { Parámetro: 'Preguntas por prueba', Valor: input.preguntas },
    { Parámetro: 'Exámenes por docente (aula)', Valor: input.alumnosPorDocente },
    { Parámetro: 'Catálogo inicial (docs)', Valor: input.catalogoDocsPorDocente ?? 40 },
    { Parámetro: 'Docentes estimados', Valor: resultado.docentesEstimados },
    { Parámetro: 'Tipo de cambio (PEN/USD)', Valor: input.tipoCambio },
    { Parámetro: 'Descuenta Free Tier mensual', Valor: input.incluirFreeTier ? 'Sí' : 'No' },
    { Parámetro: 'Total Campaña Actual (USD, sin IGV)', Valor: fmtNum2(resultado.actual.totalUSD) },
    { Parámetro: 'Total Campaña Actual (PEN, sin IGV)', Valor: fmtNum2(resultado.actual.totalPEN) },
    { Parámetro: 'Base fija mensual BD (USD, sin IGV)', Valor: fmtNum2(resultado.proyeccionMensual.baseFijaMensualUSD) },
    { Parámetro: 'Uso recurrente y reportes (%)', Valor: resultado.proyeccionMensual.margenRecurrentePct },
    { Parámetro: 'Total Mensual Plataforma Actual (USD, sin IGV)', Valor: fmtNum2(resultado.proyeccionMensual.totalMensualActualUSD) },
    { Parámetro: 'Total Mensual Plataforma Actual (PEN, sin IGV)', Valor: fmtNum2(resultado.proyeccionMensual.totalMensualActualPEN) },
    { Parámetro: 'Total Campaña Optimizado Fase 1 (USD, sin IGV)', Valor: fmtNum2(resultado.optimizado.totalUSD) },
    { Parámetro: 'Total Campaña Optimizado Fase 1 (PEN, sin IGV)', Valor: fmtNum2(resultado.optimizado.totalPEN) },
    { Parámetro: 'Total Mensual Optimizado (PEN, sin IGV)', Valor: fmtNum2(resultado.proyeccionMensual.totalMensualOptimizadoPEN) },
    { Parámetro: 'Ahorro Proyectado Campaña (%)', Valor: fmtNum2(resultado.ahorroPorcentaje) },
  ];

  const desgloseData = buildDesgloseServicioRows(input, resultado).map((r) => ({
    Servicio: r.servicio,
    'Consumo (Actual)': r.consumoActual,
    'Actual (USD, sin IGV)': r.actualUSD,
    'Actual (PEN, sin IGV)': r.actualPEN,
    'Optimizado Fase 1 (USD, sin IGV)': r.optimizadoUSD,
    'Optimizado Fase 1 (PEN, sin IGV)': r.optimizadoPEN,
  }));

  const comparativaData = buildComparativaEscalasRows(input, comparativaEscalas).map((r) => ({
    'Estudiantes Convocados': r.estudiantesConvocados,
    'Exámenes Rendidos': r.examenesRendidos,
    'Escrituras (Actual)': r.escriturasActual,
    'Lecturas (Actual)': r.lecturasActual,
    'Campaña Actual (USD, sin IGV)': r.totalActualUSD,
    'Campaña Actual (PEN, sin IGV)': r.totalActualPEN,
    'Base Fija BD (USD, sin IGV)': r.baseFijaMensualUSD,
    'Base Fija BD (PEN, sin IGV)': r.baseFijaMensualPEN,
    'Uso Recurrente (USD, sin IGV)': r.adicionalRecurrenteUSD,
    'Uso Recurrente (PEN, sin IGV)': r.adicionalRecurrentePEN,
    'Total Mensual Plataforma (USD, sin IGV)': r.totalMensualActualUSD,
    'Total Mensual Plataforma (PEN, sin IGV)': r.totalMensualActualPEN,
    'Campaña Optimizado (USD, sin IGV)': r.totalOptimizadoUSD,
    'Campaña Optimizado (PEN, sin IGV)': r.totalOptimizadoPEN,
    'Storage Nuevo (GB)': r.storageNuevoGB,
    'Storage Mensual (PEN)': r.storageMensualPEN,
  }));

  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet(resumenData), 'Parámetros');
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(desgloseData),
    'Desglose por Servicio'
  );
  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(comparativaData),
    'Comparativa por Escala'
  );

  XLSX.writeFile(workbook, `estimacion-costos-eva-${getDateStampForFilename()}.xlsx`);
}
