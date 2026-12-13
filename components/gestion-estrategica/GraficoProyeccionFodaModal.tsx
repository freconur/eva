import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
  ChartData,
  ChartOptions,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import {
  MdCalendarToday,
  MdClose,
  MdInsights,
  MdShowChart,
  MdTrendingDown,
  MdTrendingFlat,
  MdTrendingUp,
} from 'react-icons/md';
import { RiLineChartLine } from 'react-icons/ri';
import GenericDropdown from '@/components/common/GenericDropdown';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export interface HitoColumnChart {
  index: number;
  nombre: string;
  codigo?: string;
  mesLabel?: string;
}

export interface StageStatChart {
  puntaje: number;
  puntajeMaximo?: number | null;
  totalEstudiantes: number;
  nivel: string;
  satisfactorioCount?: number;
  satisfactorioPct?: number;
}

export interface ChartFodaRow {
  rowKey: string;
  areaNombre: string;
  gradoLabel: string;
  seccion: string;
  isGradoPromedio?: boolean;
  seccionesData?: Array<{
    seccion: string;
    hitos: Record<number, StageStatChart>;
  }>;
  hitos: Record<number, StageStatChart>;
}

export interface MetaStageGoal {
  cantidad?: string;
  porcentaje?: string;
}

export interface ChartFodaEntry {
  proyeccionesPorHito?: Record<number, string>;
  metasProximoAnio?: Record<number, MetaStageGoal>;
  metasDirectorPorSeccion?: Record<string, Record<number, MetaStageGoal>>;
}

export type ChartMetricMode = 'satisfactorio' | 'puntaje';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  hitoColumns: HitoColumnChart[];
  rows: ChartFodaRow[];
  initialRowKey: string | null;
  proyeccionesByRow: Record<string, Record<number, string>>;
  fodaValuesByRow?: Record<string, ChartFodaEntry>;
  effectiveYear?: number;
  campanaNombre?: string;
  roleLabel?: string;
}

interface StageAnalyticsPoint {
  stageIndex: number;
  positionIdx: number;
  acronym: string;
  fullName: string;
  mesLabel?: string;
  axisLabel: string;
  realPct: number | null;
  realSatCount: number | null;
  totalEstudiantes: number | null;
  realPuntaje: number | null;
  puntajeMaximo: number | null;
  nivel: string;
  metaPct: number | null;
  metaCantidad: number | null;
  legacyProyPuntaje: number | null;
  deltaVsPrevPct: number | null;
  deltaVsPrevPuntaje: number | null;
  gapToMetaPct: number | null;
}

const resolveEtapaDisplay = (
  etapa: HitoColumnChart,
  posIdx: number,
  totalEtapas: number
): { acronym: string; fullName: string } => {
  const baseNombre = (etapa.nombre || '').trim();
  if (totalEtapas > 1 && posIdx === totalEtapas - 1) {
    return {
      acronym: 'EDC',
      fullName: baseNombre
        ? `Evaluación Diagnóstica de Cierre (${baseNombre})`
        : 'Evaluación Diagnóstica de Cierre',
    };
  }
  const rawCode = (etapa.codigo || '').trim();
  if (rawCode) {
    return {
      acronym: rawCode.toUpperCase(),
      fullName: baseNombre || rawCode.toUpperCase(),
    };
  }
  if (/evaluaci[oó]n\s+diagn[oó]stica/i.test(baseNombre)) {
    return { acronym: 'EDI', fullName: baseNombre };
  }
  const epMatch = baseNombre.match(/evaluaci[oó]n\s+progresiva\s*(\d+)/i);
  if (epMatch) {
    return { acronym: `EP${epMatch[1]}`, fullName: baseNombre };
  }
  return {
    acronym: baseNombre || `Etapa ${posIdx + 1}`,
    fullName: baseNombre || `Etapa ${posIdx + 1}`,
  };
};

const parseNumericInput = (val: unknown): number | null => {
  if (val === undefined || val === null) return null;
  const trimmed = String(val).trim();
  if (!trimmed) return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
};

const computeLinearTrendSeries = (values: Array<number | null>): Array<number | null> => {
  const pts: Array<{ x: number; y: number }> = [];
  values.forEach((v, idx) => {
    if (v !== null && Number.isFinite(v)) {
      pts.push({ x: idx, y: v });
    }
  });
  if (pts.length < 2) {
    return values.map(() => null);
  }
  const n = pts.length;
  const sumX = pts.reduce((acc, p) => acc + p.x, 0);
  const sumY = pts.reduce((acc, p) => acc + p.y, 0);
  const sumXY = pts.reduce((acc, p) => acc + p.x * p.y, 0);
  const sumXX = pts.reduce((acc, p) => acc + p.x * p.x, 0);
  const denom = n * sumXX - sumX * sumX;
  const slope = denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
  const intercept = (sumY - slope * sumX) / n;

  return values.map((_, idx) => Math.round((intercept + slope * idx) * 10) / 10);
};

export const resolveGoalForEtapa = ({
  entry,
  legacyRowProys,
  etapaIndex,
  selectedScope,
  seccionesList,
}: {
  entry?: ChartFodaEntry;
  legacyRowProys?: Record<number, string>;
  etapaIndex: number;
  selectedScope: string;
  seccionesList: Array<{ seccion: string }>;
}): { metaPct: number | null; metaCantidad: number | null; legacyProyPuntaje: number | null } => {
  const legacyRaw = legacyRowProys?.[etapaIndex] ?? entry?.proyeccionesPorHito?.[etapaIndex];
  const legacyProyPuntaje = parseNumericInput(legacyRaw);

  if (selectedScope !== 'ALL' && entry?.metasDirectorPorSeccion?.[selectedScope]) {
    const secGoal = entry.metasDirectorPorSeccion[selectedScope][etapaIndex];
    return {
      metaPct: parseNumericInput(secGoal?.porcentaje),
      metaCantidad: parseNumericInput(secGoal?.cantidad),
      legacyProyPuntaje,
    };
  }

  // En vista consolidada: priorizar __INSTITUCIONAL__, con auto-suma de secciones como respaldo para cantidad
  const instGoal = entry?.metasDirectorPorSeccion?.['__INSTITUCIONAL__']?.[etapaIndex];
  if (instGoal) {
    const instPct = parseNumericInput(instGoal.porcentaje);
    let instCant = parseNumericInput(instGoal.cantidad);
    if (instCant === null && seccionesList.length > 0) {
      const sumCant = seccionesList.reduce((acc, s) => {
        const val = parseNumericInput(
          entry?.metasDirectorPorSeccion?.[s.seccion]?.[etapaIndex]?.cantidad
        );
        return val !== null && val > 0 ? acc + val : acc;
      }, 0);
      if (sumCant > 0) instCant = sumCant;
    }
    if (instPct !== null || instCant !== null) {
      return { metaPct: instPct, metaCantidad: instCant, legacyProyPuntaje };
    }
  }

  if (seccionesList.length > 0 && entry?.metasDirectorPorSeccion) {
    let sumCant = 0;
    let hasCant = false;
    const pcts: number[] = [];
    seccionesList.forEach((s) => {
      const g = entry.metasDirectorPorSeccion?.[s.seccion]?.[etapaIndex];
      const c = parseNumericInput(g?.cantidad);
      const p = parseNumericInput(g?.porcentaje);
      if (c !== null && c >= 0) {
        sumCant += c;
        hasCant = true;
      }
      if (p !== null && p >= 0) {
        pcts.push(p);
      }
    });
    if (hasCant || pcts.length > 0) {
      return {
        metaPct:
          pcts.length > 0
            ? Math.round(pcts.reduce((a, b) => a + b, 0) / pcts.length)
            : null,
        metaCantidad: hasCant ? sumCant : null,
        legacyProyPuntaje,
      };
    }
  }

  // Vista Docente: metasProximoAnio
  const docGoal = entry?.metasProximoAnio?.[etapaIndex];
  if (docGoal) {
    return {
      metaPct: parseNumericInput(docGoal.porcentaje),
      metaCantidad: parseNumericInput(docGoal.cantidad),
      legacyProyPuntaje,
    };
  }

  return { metaPct: null, metaCantidad: null, legacyProyPuntaje };
};

export const GraficoProyeccionFodaModal: React.FC<Props> = ({
  isOpen,
  onClose,
  hitoColumns,
  rows,
  initialRowKey,
  proyeccionesByRow,
  fodaValuesByRow,
  effectiveYear,
  campanaNombre,
  roleLabel,
}) => {
  const [mounted, setMounted] = useState(false);
  const [selectedRowKey, setSelectedRowKey] = useState<string>('');
  const [selectedScope, setSelectedScope] = useState<string>('ALL');
  const [metricMode, setMetricMode] = useState<ChartMetricMode>('satisfactorio');

  const baseYear = effectiveYear && Number.isFinite(effectiveYear)
    ? effectiveYear
    : new Date().getFullYear();
  const nextYear = baseYear + 1;

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSelectedRowKey(initialRowKey || rows[0]?.rowKey || '');
      setSelectedScope('ALL');
    }
  }, [isOpen, initialRowKey, rows]);

  useEffect(() => {
    setSelectedScope('ALL');
  }, [selectedRowKey]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const activeRow = useMemo(
    () => rows.find((r) => r.rowKey === selectedRowKey) || rows[0] || null,
    [rows, selectedRowKey]
  );

  const seccionesList = useMemo(
    () => activeRow?.seccionesData || [],
    [activeRow]
  );

  // Resolver mapa de resultados reales según alcance (Consolidado vs Sección específica)
  const activeStatsByStage = useMemo<Record<number, StageStatChart>>(() => {
    if (!activeRow) return {};
    if (selectedScope !== 'ALL' && seccionesList.length > 0) {
      const found = seccionesList.find((s) => s.seccion === selectedScope);
      if (found) return found.hitos;
    }
    return activeRow.hitos || {};
  }, [activeRow, selectedScope, seccionesList]);

  const hasSatisfactorioPct = useMemo(
    () =>
      hitoColumns.some(
        (et) => typeof activeStatsByStage[et.index]?.satisfactorioPct === 'number'
      ),
    [hitoColumns, activeStatsByStage]
  );

  useEffect(() => {
    if (isOpen && !hasSatisfactorioPct) {
      setMetricMode('puntaje');
    } else if (isOpen && hasSatisfactorioPct) {
      setMetricMode('satisfactorio');
    }
  }, [isOpen, hasSatisfactorioPct, selectedRowKey]);

  const analyticsPoints = useMemo<StageAnalyticsPoint[]>(() => {
    if (!activeRow) return [];
    const entry = fodaValuesByRow?.[activeRow.rowKey];
    const legacyRowProys = proyeccionesByRow[activeRow.rowKey];
    let prevRealPct: number | null = null;
    let prevRealPuntaje: number | null = null;

    return hitoColumns.map((etapa, posIdx) => {
      const { acronym, fullName } = resolveEtapaDisplay(etapa, posIdx, hitoColumns.length);
      const stat = activeStatsByStage[etapa.index];
      const realPct =
        stat && typeof stat.satisfactorioPct === 'number' ? stat.satisfactorioPct : null;
      const realSatCount =
        stat && typeof stat.satisfactorioCount === 'number'
          ? stat.satisfactorioCount
          : null;
      const realPuntaje = stat ? stat.puntaje : null;
      const totalEstudiantes = stat ? stat.totalEstudiantes : null;
      const puntajeMaximo = stat?.puntajeMaximo ?? null;

      const { metaPct, metaCantidad, legacyProyPuntaje } = resolveGoalForEtapa({
        entry,
        legacyRowProys,
        etapaIndex: etapa.index,
        selectedScope,
        seccionesList,
      });

      const deltaVsPrevPct =
        realPct !== null && prevRealPct !== null ? realPct - prevRealPct : null;
      const deltaVsPrevPuntaje =
        realPuntaje !== null && prevRealPuntaje !== null
          ? realPuntaje - prevRealPuntaje
          : null;

      if (realPct !== null) prevRealPct = realPct;
      if (realPuntaje !== null) prevRealPuntaje = realPuntaje;

      const gapToMetaPct =
        realPct !== null && metaPct !== null ? realPct - metaPct : null;

      const axisLabel = etapa.mesLabel
        ? `${acronym} · ${etapa.mesLabel} ${baseYear}`
        : `${acronym} (${baseYear})`;

      return {
        stageIndex: etapa.index,
        positionIdx: posIdx,
        acronym,
        fullName,
        mesLabel: etapa.mesLabel,
        axisLabel,
        realPct,
        realSatCount,
        totalEstudiantes,
        realPuntaje,
        puntajeMaximo,
        nivel: stat?.nivel || '—',
        metaPct,
        metaCantidad,
        legacyProyPuntaje,
        deltaVsPrevPct,
        deltaVsPrevPuntaje,
        gapToMetaPct,
      };
    });
  }, [
    activeRow,
    hitoColumns,
    activeStatsByStage,
    fodaValuesByRow,
    proyeccionesByRow,
    selectedScope,
    seccionesList,
    baseYear,
  ]);

  const kpiSummary = useMemo(() => {
    const evaluatedPctPoints = analyticsPoints.filter((p) => p.realPct !== null);
    const evaluatedScorePoints = analyticsPoints.filter((p) => p.realPuntaje !== null);
    const goalPctPoints = analyticsPoints.filter((p) => p.metaPct !== null);
    const goalCountPoints = analyticsPoints.filter((p) => p.metaCantidad !== null);

    const firstPctPt = evaluatedPctPoints[0] || null;
    const lastPctPt =
      evaluatedPctPoints.length > 0
        ? evaluatedPctPoints[evaluatedPctPoints.length - 1]
        : null;
    const firstScorePt = evaluatedScorePoints[0] || null;
    const lastScorePt =
      evaluatedScorePoints.length > 0
        ? evaluatedScorePoints[evaluatedScorePoints.length - 1]
        : null;

    const netDeltaPct =
      firstPctPt &&
      lastPctPt &&
      evaluatedPctPoints.length >= 2 &&
      firstPctPt.realPct !== null &&
      lastPctPt.realPct !== null
        ? lastPctPt.realPct - firstPctPt.realPct
        : null;

    const netDeltaPuntaje =
      firstScorePt &&
      lastScorePt &&
      evaluatedScorePoints.length >= 2 &&
      firstScorePt.realPuntaje !== null &&
      lastScorePt.realPuntaje !== null
        ? lastScorePt.realPuntaje - firstScorePt.realPuntaje
        : null;

    const closingGoalPoint =
      [...analyticsPoints]
        .reverse()
        .find((p) => p.metaPct !== null || p.metaCantidad !== null) || null;

    const avgRealPct =
      evaluatedPctPoints.length > 0
        ? Math.round(
            evaluatedPctPoints.reduce((acc, p) => acc + (p.realPct ?? 0), 0) /
              evaluatedPctPoints.length
          )
        : null;

    const avgGoalPct =
      goalPctPoints.length > 0
        ? Math.round(
            goalPctPoints.reduce((acc, p) => acc + (p.metaPct ?? 0), 0) /
              goalPctPoints.length
          )
        : null;

    const closingGapPct =
      lastPctPt?.realPct !== null &&
      lastPctPt?.realPct !== undefined &&
      closingGoalPoint?.metaPct !== null &&
      closingGoalPoint?.metaPct !== undefined
        ? lastPctPt.realPct - closingGoalPoint.metaPct
        : null;

    const closingGapCount =
      lastPctPt?.realSatCount !== null &&
      lastPctPt?.realSatCount !== undefined &&
      closingGoalPoint?.metaCantidad !== null &&
      closingGoalPoint?.metaCantidad !== undefined
        ? lastPctPt.realSatCount - closingGoalPoint.metaCantidad
        : null;

    const bestAdvancePoint =
      analyticsPoints
        .filter((p) => p.deltaVsPrevPct !== null)
        .sort((a, b) => (b.deltaVsPrevPct ?? -999) - (a.deltaVsPrevPct ?? -999))[0] ||
      null;

    const maxScoreScale =
      evaluatedScorePoints.find((p) => p.puntajeMaximo && p.puntajeMaximo > 0)
        ?.puntajeMaximo ?? null;

    // Insight narrativo claro con años explícitos
    let insightText = '';
    if (lastPctPt && firstPctPt) {
      const startLabel = `${firstPctPt.acronym}${firstPctPt.mesLabel ? ` (${firstPctPt.mesLabel} ${baseYear})` : ` (${baseYear})`}`;
      const endLabel = `${lastPctPt.acronym}${lastPctPt.mesLabel ? ` (${lastPctPt.mesLabel} ${baseYear})` : ` (${baseYear})`}`;

      const parts: string[] = [];
      if (netDeltaPct !== null) {
        if (netDeltaPct > 0) {
          parts.push(
            `En ${baseYear}, el nivel Satisfactorio avanzó +${netDeltaPct} pp desde ${startLabel} (${firstPctPt.realPct}%) hasta ${endLabel} (${lastPctPt.realPct}%).`
          );
        } else if (netDeltaPct < 0) {
          parts.push(
            `En ${baseYear}, el nivel Satisfactorio retrocedió ${netDeltaPct} pp entre ${startLabel} (${firstPctPt.realPct}%) y ${endLabel} (${lastPctPt.realPct}%).`
          );
        } else {
          parts.push(
            `En ${baseYear}, el nivel Satisfactorio se mantuvo estable en ${lastPctPt.realPct}% entre ${startLabel} y ${endLabel}.`
          );
        }
      } else {
        parts.push(
          `En ${baseYear}, ${endLabel} registra ${lastPctPt.realPct}% en nivel Satisfactorio (${lastPctPt.realSatCount ?? 0} de ${lastPctPt.totalEstudiantes ?? 0} estudiantes).`
        );
      }

      if (bestAdvancePoint && (bestAdvancePoint.deltaVsPrevPct ?? 0) > 0) {
        parts.push(
          `El mayor impulso se dio en ${bestAdvancePoint.acronym} (+${bestAdvancePoint.deltaVsPrevPct} pp respecto a la etapa previa).`
        );
      }

      if (closingGoalPoint && closingGoalPoint.metaPct !== null) {
        if (closingGapPct !== null) {
          if (closingGapPct >= 0) {
            parts.push(
              `El cierre ${baseYear} supera en +${closingGapPct} pp la meta proyectada para ${nextYear} (${closingGoalPoint.metaPct}% en ${closingGoalPoint.acronym}).`
            );
          } else {
            parts.push(
              `Para alcanzar la meta de ${nextYear} (${closingGoalPoint.metaPct}% en ${closingGoalPoint.acronym}), se requiere incrementar +${Math.abs(closingGapPct)} pp respecto al cierre ${baseYear}.`
            );
          }
        }
      } else if (goalCountPoints.length > 0 && closingGoalPoint && closingGoalPoint.metaCantidad !== null) {
        parts.push(
          `Para ${nextYear}, la meta de cierre proyectada contempla ${closingGoalPoint.metaCantidad} estudiantes en nivel Satisfactorio (${closingGoalPoint.acronym}).`
        );
      } else {
        parts.push(
          `Registra las metas de ${nextYear} en la columna de Proyección para visualizar la brecha comparativa año a año.`
        );
      }

      insightText = parts.join(' ');
    } else if (lastScorePt) {
      insightText = `Puntaje promedio en ${lastScorePt.acronym} (${baseYear}): ${lastScorePt.realPuntaje} pts${maxScoreScale ? ` de ${maxScoreScale}` : ''}.`;
    }

    return {
      firstPctPt,
      lastPctPt,
      firstScorePt,
      lastScorePt,
      netDeltaPct,
      netDeltaPuntaje,
      evaluatedCount: Math.max(evaluatedPctPoints.length, evaluatedScorePoints.length),
      closingGoalPoint,
      avgRealPct,
      avgGoalPct,
      closingGapPct,
      closingGapCount,
      maxScoreScale,
      insightText,
    };
  }, [analyticsPoints, baseYear, nextYear]);

  const chartData = useMemo<ChartData<'line'>>(() => {
    const labels = analyticsPoints.map((p) => p.axisLabel);

    if (metricMode === 'satisfactorio') {
      const realSeries = analyticsPoints.map((p) => p.realPct);
      const goalSeries = analyticsPoints.map((p) => p.metaPct);
      const trendSeries = computeLinearTrendSeries(realSeries);
      const hasAnyGoal = goalSeries.some((v) => v !== null);
      const hasTrend = trendSeries.some((v) => v !== null);

      const datasets: ChartData<'line'>['datasets'] = [
        {
          label: `Satisfactorio Real ${baseYear} (%)`,
          data: realSeries,
          borderColor: '#4f46e5',
          backgroundColor: 'rgba(79, 70, 229, 0.12)',
          pointBackgroundColor: '#4f46e5',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 5.5,
          pointHoverRadius: 7,
          borderWidth: 3,
          tension: 0.25,
          fill: true,
          spanGaps: true,
        },
      ];

      if (hasAnyGoal) {
        datasets.push({
          label: `Meta Proyectada ${nextYear} (%)`,
          data: goalSeries,
          borderColor: '#0d9488',
          backgroundColor: 'rgba(13, 148, 136, 0.08)',
          pointBackgroundColor: '#0d9488',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 2,
          pointRadius: 5.5,
          pointHoverRadius: 7,
          borderWidth: 2.5,
          borderDash: [6, 4],
          tension: 0.25,
          fill: false,
          spanGaps: true,
        });
      }

      if (hasTrend) {
        datasets.push({
          label: `Tendencia Lineal ${baseYear}`,
          data: trendSeries,
          borderColor: '#f59e0b',
          backgroundColor: 'transparent',
          pointRadius: 0,
          pointHoverRadius: 4,
          borderWidth: 2,
          borderDash: [3, 4],
          tension: 0,
          fill: false,
          spanGaps: true,
        });
      }

      return { labels, datasets };
    }

    // Modo Puntaje Promedio
    const realScoreSeries = analyticsPoints.map((p) => p.realPuntaje);
    const legacyProySeries = analyticsPoints.map((p) => p.legacyProyPuntaje);
    const trendScoreSeries = computeLinearTrendSeries(realScoreSeries);
    const hasLegacyProy = legacyProySeries.some((v) => v !== null);
    const hasTrendScore = trendScoreSeries.some((v) => v !== null);

    const datasets: ChartData<'line'>['datasets'] = [
      {
        label: `Puntaje Promedio Real ${baseYear}`,
        data: realScoreSeries,
        borderColor: '#4f46e5',
        backgroundColor: 'rgba(79, 70, 229, 0.12)',
        pointBackgroundColor: '#4f46e5',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointRadius: 5.5,
        pointHoverRadius: 7,
        borderWidth: 3,
        tension: 0.25,
        fill: true,
        spanGaps: true,
      },
    ];

    if (hasLegacyProy) {
      datasets.push({
        label: `Proyección ${nextYear} (pts)`,
        data: legacyProySeries,
        borderColor: '#0d9488',
        backgroundColor: 'rgba(13, 148, 136, 0.08)',
        pointBackgroundColor: '#0d9488',
        pointBorderColor: '#ffffff',
        pointBorderWidth: 2,
        pointRadius: 5.5,
        borderWidth: 2.5,
        borderDash: [6, 4],
        tension: 0.25,
        fill: false,
        spanGaps: true,
      });
    }

    if (hasTrendScore) {
      datasets.push({
        label: `Tendencia Lineal ${baseYear}`,
        data: trendScoreSeries,
        borderColor: '#f59e0b',
        backgroundColor: 'transparent',
        pointRadius: 0,
        pointHoverRadius: 4,
        borderWidth: 2,
        borderDash: [3, 4],
        tension: 0,
        fill: false,
        spanGaps: true,
      });
    }

    return { labels, datasets };
  }, [analyticsPoints, metricMode, baseYear, nextYear]);

  const chartOptions = useMemo<ChartOptions<'line'>>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: {
          position: 'top',
          align: 'start',
          labels: {
            usePointStyle: true,
            boxWidth: 10,
            padding: 16,
            color: '#334155',
            font: { size: 12, weight: 'bold' },
          },
        },
        tooltip: {
          backgroundColor: '#0f172a',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          borderColor: '#334155',
          borderWidth: 1,
          padding: 12,
          cornerRadius: 12,
          callbacks: {
            title: (items) => {
              const idx = items[0]?.dataIndex ?? 0;
              const pt = analyticsPoints[idx];
              if (!pt) return '';
              return `${pt.acronym} — ${pt.fullName}${pt.mesLabel ? ` (${pt.mesLabel} ${baseYear})` : ` (${baseYear})`}`;
            },
            afterBody: (items) => {
              const idx = items[0]?.dataIndex ?? 0;
              const pt = analyticsPoints[idx];
              if (!pt) return [];
              const lines: string[] = [];
              if (pt.realSatCount !== null && pt.totalEstudiantes !== null) {
                lines.push(
                  `Estudiantes ${baseYear}: ${pt.realSatCount} de ${pt.totalEstudiantes} en Satisfactorio`
                );
              }
              if (pt.realPuntaje !== null) {
                lines.push(
                  `Puntaje prom. ${baseYear}: ${pt.realPuntaje}${pt.puntajeMaximo ? ` / ${pt.puntajeMaximo}` : ' pts'}`
                );
              }
              if (pt.metaCantidad !== null || pt.metaPct !== null) {
                lines.push(
                  `Meta ${nextYear}: ${pt.metaPct !== null ? `${pt.metaPct}%` : '—'}${pt.metaCantidad !== null ? ` (${pt.metaCantidad} est.)` : ''}`
                );
              }
              if (pt.gapToMetaPct !== null) {
                const sign = pt.gapToMetaPct > 0 ? `+${pt.gapToMetaPct}` : `${pt.gapToMetaPct}`;
                lines.push(`Brecha (${baseYear} vs ${nextYear}): ${sign} pp`);
              }
              return lines;
            },
          },
        },
      },
      scales: {
        y: {
          beginAtZero: true,
          suggestedMax:
            metricMode === 'satisfactorio'
              ? 100
              : kpiSummary.maxScoreScale || undefined,
          grid: {
            color: 'rgba(148, 163, 184, 0.18)',
          },
          ticks: {
            color: '#475569',
            font: { size: 11 },
            callback: (val) =>
              metricMode === 'satisfactorio' ? `${val}%` : `${val} pts`,
          },
        },
        x: {
          grid: {
            display: false,
          },
          ticks: {
            color: '#334155',
            font: { size: 11, weight: 'bold' },
          },
        },
      },
    }),
    [analyticsPoints, metricMode, baseYear, nextYear, kpiSummary.maxScoreScale]
  );

  if (!isOpen || !mounted || !activeRow) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100000] flex items-center justify-center p-3 sm:p-4 bg-slate-900/55 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-grafico-tendencia-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-3xl shadow-2xl border border-slate-200 w-full max-w-4xl overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Cabecera Ejecutiva */}
        <div className="px-5 sm:px-6 py-4 border-b border-slate-200 bg-gradient-to-r from-slate-50 via-white to-indigo-50/40 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
              <RiLineChartLine className="text-xl" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2
                  id="modal-grafico-tendencia-title"
                  className="text-base sm:text-lg font-extrabold text-slate-900 truncate"
                >
                  Tendencia: Resultado Real ({baseYear}) vs Proyección ({nextYear})
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-bold shrink-0">
                  <MdCalendarToday className="text-[11px]" />
                  <span>
                    {baseYear} – {nextYear}
                  </span>
                </span>
              </div>
              <p className="text-xs text-slate-600 truncate mt-0.5">
                {campanaNombre ? `${campanaNombre} · ` : ''}
                {roleLabel ? `${roleLabel} · ` : ''}
                <strong className="text-slate-800">{activeRow.areaNombre}</strong> ·{' '}
                {activeRow.gradoLabel} ·{' '}
                {selectedScope !== 'ALL'
                  ? `Sección ${selectedScope}`
                  : activeRow.isGradoPromedio
                    ? 'Promedio del Grado'
                    : seccionesList.length > 0
                      ? 'Consolidado del Grado'
                      : `Sección ${activeRow.seccion}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar gráfico"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500"
          >
            <MdClose className="text-xl" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5 max-h-[82vh] overflow-y-auto">
          {/* Controles de Área/Grado, Alcance y Métrica */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80">
            <div className={seccionesList.length > 0 ? 'md:col-span-5' : 'md:col-span-7'}>
              <label
                htmlFor="select-row-chart"
                className="block text-xs font-bold text-slate-600 mb-1"
              >
                Área / Grado
              </label>
              <GenericDropdown
                id="select-row-chart"
                value={activeRow.rowKey}
                onChange={(val) => setSelectedRowKey(val)}
                placeholder="Seleccionar fila"
                className="w-full"
                buttonClassName="!py-2 !px-3 !bg-white !text-xs !font-semibold !text-slate-800 !border-slate-300"
                options={rows.map((r) => ({
                  id: r.rowKey,
                  name: `${r.areaNombre} — ${r.gradoLabel}${
                    r.isGradoPromedio
                      ? ' (Promedio del Grado)'
                      : r.seccionesData && r.seccionesData.length > 0
                        ? ` (${r.seccionesData.length} secciones)`
                        : r.seccion
                          ? ` · Sección ${r.seccion}`
                          : ''
                  }`,
                }))}
              />
            </div>

            {seccionesList.length > 0 && (
              <div className="md:col-span-3">
                <label
                  htmlFor="select-scope-chart"
                  className="block text-xs font-bold text-slate-600 mb-1"
                >
                  Alcance / Sección
                </label>
                <GenericDropdown
                  id="select-scope-chart"
                  value={selectedScope}
                  onChange={(val) => setSelectedScope(val)}
                  placeholder="Consolidado"
                  className="w-full"
                  buttonClassName="!py-2 !px-3 !bg-white !text-xs !font-semibold !text-slate-800 !border-slate-300"
                  options={[
                    { id: 'ALL', name: 'Consolidado (Todas)' },
                    ...seccionesList.map((s) => ({
                      id: s.seccion,
                      name: `Sección ${s.seccion}`,
                    })),
                  ]}
                />
              </div>
            )}

            <div className={seccionesList.length > 0 ? 'md:col-span-4' : 'md:col-span-5'}>
              <span className="block text-xs font-bold text-slate-600 mb-1">
                Métrica del gráfico
              </span>
              <div
                role="group"
                aria-label="Seleccionar métrica del gráfico"
                className="grid grid-cols-2 p-1 rounded-xl bg-slate-200/75 border border-slate-200"
              >
                <button
                  type="button"
                  aria-pressed={metricMode === 'satisfactorio'}
                  disabled={!hasSatisfactorioPct}
                  onClick={() => setMetricMode('satisfactorio')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all disabled:opacity-45 ${
                    metricMode === 'satisfactorio'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  % Satisfactorio
                </button>
                <button
                  type="button"
                  aria-pressed={metricMode === 'puntaje'}
                  onClick={() => setMetricMode('puntaje')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-bold transition-all ${
                    metricMode === 'puntaje'
                      ? 'bg-white text-indigo-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Puntaje prom.
                </button>
              </div>
            </div>
          </div>

          {/* 4 Tarjetas KPI de Análisis Rápido */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {/* KPI 1: Última etapa del año base */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-500">
                  Cierre Real {baseYear}
                </span>
                {kpiSummary.lastPctPt && (
                  <span className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 text-xs font-extrabold">
                    {kpiSummary.lastPctPt.acronym}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-slate-900">
                  {kpiSummary.lastPctPt?.realPct !== null &&
                  kpiSummary.lastPctPt?.realPct !== undefined
                    ? `${kpiSummary.lastPctPt.realPct}%`
                    : kpiSummary.lastScorePt
                      ? `${kpiSummary.lastScorePt.realPuntaje} pts`
                      : '—'}
                </span>
                {kpiSummary.lastPctPt?.realPuntaje !== null &&
                  kpiSummary.lastPctPt?.realPuntaje !== undefined && (
                    <span className="text-xs font-semibold text-slate-500">
                      ({kpiSummary.lastPctPt.realPuntaje}
                      {kpiSummary.maxScoreScale ? `/${kpiSummary.maxScoreScale}` : ''} pts)
                    </span>
                  )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {kpiSummary.lastPctPt?.totalEstudiantes !== null &&
                kpiSummary.lastPctPt?.totalEstudiantes !== undefined
                  ? `${kpiSummary.lastPctPt.realSatCount ?? 0} de ${kpiSummary.lastPctPt.totalEstudiantes} est. en Satisfactorio`
                  : `${kpiSummary.evaluatedCount} etapa${kpiSummary.evaluatedCount === 1 ? '' : 's'} evaluada${kpiSummary.evaluatedCount === 1 ? '' : 's'}`}
              </p>
            </div>

            {/* KPI 2: Evolución entre etapas del año base */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-500">
                  Evolución {baseYear}
                </span>
                <MdShowChart className="text-base text-slate-400" />
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                {kpiSummary.netDeltaPct !== null ? (
                  <>
                    <span
                      className={`inline-flex items-center gap-1 text-xl font-extrabold ${
                        kpiSummary.netDeltaPct > 0
                          ? 'text-emerald-700'
                          : kpiSummary.netDeltaPct < 0
                            ? 'text-rose-700'
                            : 'text-slate-700'
                      }`}
                    >
                      {kpiSummary.netDeltaPct > 0 ? (
                        <MdTrendingUp className="text-xl" />
                      ) : kpiSummary.netDeltaPct < 0 ? (
                        <MdTrendingDown className="text-xl" />
                      ) : (
                        <MdTrendingFlat className="text-xl" />
                      )}
                      {kpiSummary.netDeltaPct > 0
                        ? `+${kpiSummary.netDeltaPct} pp`
                        : `${kpiSummary.netDeltaPct} pp`}
                    </span>
                    {kpiSummary.netDeltaPuntaje !== null && (
                      <span className="text-xs font-semibold text-slate-500">
                        ({kpiSummary.netDeltaPuntaje > 0 ? '+' : ''}
                        {kpiSummary.netDeltaPuntaje} pts)
                      </span>
                    )}
                  </>
                ) : (
                  <span className="text-sm font-bold text-slate-500">
                    {kpiSummary.evaluatedCount <= 1 ? '1 etapa evaluada' : 'Sin variación'}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {kpiSummary.firstPctPt && kpiSummary.lastPctPt && kpiSummary.evaluatedCount >= 2
                  ? `De ${kpiSummary.firstPctPt.acronym} (${kpiSummary.firstPctPt.realPct}%) a ${kpiSummary.lastPctPt.acronym} (${kpiSummary.lastPctPt.realPct}%)`
                  : `Comparativo entre etapas de ${baseYear}`}
              </p>
            </div>

            {/* KPI 3: Meta Proyectada del año siguiente */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-500">
                  Meta Proyectada {nextYear}
                </span>
                {kpiSummary.closingGoalPoint && (
                  <span className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 text-xs font-extrabold">
                    {kpiSummary.closingGoalPoint.acronym}
                  </span>
                )}
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-2xl font-extrabold text-teal-700">
                  {kpiSummary.closingGoalPoint?.metaPct !== null &&
                  kpiSummary.closingGoalPoint?.metaPct !== undefined
                    ? `${kpiSummary.closingGoalPoint.metaPct}%`
                    : kpiSummary.closingGoalPoint?.metaCantidad !== null &&
                        kpiSummary.closingGoalPoint?.metaCantidad !== undefined
                      ? `${kpiSummary.closingGoalPoint.metaCantidad} est.`
                      : 'Sin meta'}
                </span>
                {kpiSummary.closingGoalPoint?.metaPct !== null &&
                  kpiSummary.closingGoalPoint?.metaCantidad !== null &&
                  kpiSummary.closingGoalPoint?.metaCantidad !== undefined && (
                    <span className="text-xs font-semibold text-slate-500">
                      ({kpiSummary.closingGoalPoint.metaCantidad} est.)
                    </span>
                  )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {kpiSummary.avgGoalPct !== null
                  ? `Meta promedio ${nextYear}: ${kpiSummary.avgGoalPct}%`
                  : `Objetivo de cierre para ${nextYear}`}
              </p>
            </div>

            {/* KPI 4: Brecha Real vs Meta año siguiente */}
            <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-2xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-500">
                  Brecha {baseYear} vs {nextYear}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-2">
                {kpiSummary.closingGapPct !== null ? (
                  <span
                    className={`text-2xl font-extrabold ${
                      kpiSummary.closingGapPct >= 0 ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {kpiSummary.closingGapPct > 0
                      ? `+${kpiSummary.closingGapPct} pp`
                      : `${kpiSummary.closingGapPct} pp`}
                  </span>
                ) : kpiSummary.avgRealPct !== null ? (
                  <span className="text-2xl font-extrabold text-slate-800">
                    {kpiSummary.avgRealPct}%
                  </span>
                ) : (
                  <span className="text-sm font-bold text-slate-400">Sin cálculo</span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-1">
                {kpiSummary.closingGapPct !== null
                  ? kpiSummary.closingGapPct >= 0
                    ? `Meta ${nextYear} alcanzada en cierre ${baseYear}`
                    : `Faltan +${Math.abs(kpiSummary.closingGapPct)} pp para meta ${nextYear}${
                        kpiSummary.closingGapCount !== null && kpiSummary.closingGapCount < 0
                          ? ` (${Math.abs(kpiSummary.closingGapCount)} est.)`
                          : ''
                      }`
                  : `Promedio acumulado de ${baseYear}`}
              </p>
            </div>
          </div>

          {/* Gráfico de Líneas Profesional */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
                  Curva Comparativa por Etapa ({baseYear} Real vs {nextYear} Proyección)
                </h3>
                <p className="text-xs text-slate-500">
                  {metricMode === 'satisfactorio'
                    ? `Porcentaje de estudiantes en nivel Satisfactorio durante ${baseYear} frente a las metas planificadas para ${nextYear}.`
                    : `Evolución del puntaje promedio por etapa en ${baseYear}${kpiSummary.maxScoreScale ? ` (escala máxima: ${kpiSummary.maxScoreScale} pts)` : ''}.`}
                </p>
              </div>
            </div>
            <div className="h-72 w-full">
              <Line data={chartData} options={chartOptions} />
            </div>
          </div>

          {/* Lectura Analítica Automática */}
          {kpiSummary.insightText && (
            <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center shrink-0 mt-0.5">
                <MdInsights className="text-lg" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-900">
                  Análisis de Datos ({baseYear} – {nextYear})
                </div>
                <p className="text-xs text-slate-700 leading-relaxed mt-0.5">
                  {kpiSummary.insightText}
                </p>
              </div>
            </div>
          )}

          {/* Tabla Comparativa por Etapa */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-700 uppercase font-extrabold border-b border-slate-200">
                  <th className="py-2.5 px-3">Etapa / Periodo</th>
                  <th className="py-2.5 px-3 text-center">Estudiantes ({baseYear})</th>
                  <th className="py-2.5 px-3 text-center">Real {baseYear}</th>
                  <th className="py-2.5 px-3 text-center">Var. Etapa</th>
                  <th className="py-2.5 px-3 text-center">Meta {nextYear}</th>
                  <th className="py-2.5 px-3 text-center">
                    Brecha ({baseYear} vs {nextYear})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {analyticsPoints.map((pt) => {
                  const activeGap =
                    metricMode === 'satisfactorio'
                      ? pt.gapToMetaPct
                      : pt.realPuntaje !== null && pt.legacyProyPuntaje !== null
                        ? pt.realPuntaje - pt.legacyProyPuntaje
                        : pt.gapToMetaPct;
                  const gapUnit =
                    metricMode === 'puntaje' &&
                    pt.legacyProyPuntaje !== null &&
                    pt.gapToMetaPct === null
                      ? 'pts'
                      : 'pp';

                  return (
                    <tr key={pt.stageIndex} className="bg-white hover:bg-slate-50/70">
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-slate-800 font-extrabold">
                            {pt.acronym}
                          </span>
                          <div>
                            <div className="font-semibold text-slate-800">{pt.fullName}</div>
                            <div className="text-[11px] text-slate-500">
                              {pt.mesLabel ? `${pt.mesLabel} ${baseYear}` : `Año ${baseYear}`}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-center text-slate-700 font-semibold">
                        {pt.totalEstudiantes !== null ? (
                          <span>
                            {pt.realSatCount !== null ? `${pt.realSatCount} / ` : ''}
                            {pt.totalEstudiantes}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {pt.realPct !== null || pt.realPuntaje !== null ? (
                          <div className="inline-flex flex-col items-center">
                            {pt.realPct !== null && (
                              <span className="font-extrabold text-indigo-700">
                                {pt.realPct}%
                              </span>
                            )}
                            {pt.realPuntaje !== null && (
                              <span className="text-[11px] font-semibold text-slate-500">
                                {pt.realPuntaje}
                                {pt.puntajeMaximo ? `/${pt.puntajeMaximo}` : ''} pts
                              </span>
                            )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {pt.deltaVsPrevPct !== null ? (
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full font-bold ${
                              pt.deltaVsPrevPct > 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : pt.deltaVsPrevPct < 0
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {pt.deltaVsPrevPct > 0
                              ? `+${pt.deltaVsPrevPct}`
                              : pt.deltaVsPrevPct}{' '}
                            pp
                          </span>
                        ) : pt.deltaVsPrevPuntaje !== null ? (
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full font-bold ${
                              pt.deltaVsPrevPuntaje > 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : pt.deltaVsPrevPuntaje < 0
                                  ? 'bg-rose-50 text-rose-700'
                                  : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {pt.deltaVsPrevPuntaje > 0
                              ? `+${pt.deltaVsPrevPuntaje}`
                              : pt.deltaVsPrevPuntaje}{' '}
                            pts
                          </span>
                        ) : (
                          <span className="text-slate-400">Base</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {pt.metaPct !== null ||
                        pt.metaCantidad !== null ||
                        pt.legacyProyPuntaje !== null ? (
                          <div className="inline-flex flex-col items-center">
                            {pt.metaPct !== null && (
                              <span className="font-extrabold text-teal-700">
                                {pt.metaPct}%
                              </span>
                            )}
                            {pt.metaCantidad !== null && (
                              <span className="text-[11px] font-semibold text-slate-500">
                                {pt.metaCantidad} est.
                              </span>
                            )}
                            {pt.metaPct === null &&
                              pt.metaCantidad === null &&
                              pt.legacyProyPuntaje !== null && (
                                <span className="font-bold text-teal-700">
                                  {pt.legacyProyPuntaje} pts
                                </span>
                              )}
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        {activeGap !== null ? (
                          <span
                            className={`inline-block px-2 py-0.5 rounded-full font-bold ${
                              activeGap >= 0
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {activeGap > 0 ? `+${activeGap}` : activeGap} {gapUnit}
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};
