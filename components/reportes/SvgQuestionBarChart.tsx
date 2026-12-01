import React, { useState, useRef, useEffect, useId } from 'react';

export interface SvgBarItem {
  id: string; // "a", "b", "c", "d", "nr"
  label: string; // "A", "B", "C", "D", "NR"
  count: number;
  percentage: number;
  isCorrect: boolean;
  color: string;
  description?: string;
}

export interface SvgQuestionBarChartProps {
  questionId: string;
  items: SvgBarItem[];
  totalResponses: number;
  onCanvasReady?: (canvas: HTMLCanvasElement) => void;
  height?: number;
  width?: number;
}

export const SvgQuestionBarChart: React.FC<SvgQuestionBarChartProps> = ({
  questionId,
  items,
  totalResponses,
  onCanvasReady,
  height = 250,
  width = 560,
}) => {
  const uniqueId = useId().replace(/[:]/g, '');
  const svgRef = useRef<SVGSVGElement | null>(null);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  // Dimensiones y márgenes de trazado interno
  const padding = { top: 36, right: 24, bottom: 44, left: 42 };
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  // Cálculo de escala Y
  const maxCount = Math.max(...items.map((it) => it.count), 0);
  const yMax = maxCount <= 4 ? 4 : Math.ceil(maxCount * 1.15);

  // 4 líneas de referencia horizontal
  const stepCount = 4;
  const yTicks = Array.from({ length: stepCount + 1 }, (_, i) => {
    const val = Math.round((yMax / stepCount) * i);
    const yPos = padding.top + plotHeight - (val / (yMax || 1)) * plotHeight;
    return { val, yPos };
  });

  // Cálculo de distribución de barras
  const countItems = items.length || 1;
  const slotWidth = plotWidth / countItems;
  const barWidth = Math.min(54, Math.max(34, slotWidth * 0.6));

  // Generación de Canvas de alta resolución para exportación a PDF (300 DPI nítido)
  useEffect(() => {
    if (!onCanvasReady || !svgRef.current) return;

    let isMounted = true;
    const timer = setTimeout(() => {
      if (!isMounted || !svgRef.current) return;

      try {
        const svgElement = svgRef.current;
        const exportWidth = 1050;
        const exportHeight = 600;

        // Clonar SVG para no alterar la vista del DOM
        const clonedSvg = svgElement.cloneNode(true) as SVGSVGElement;
        clonedSvg.setAttribute('width', `${exportWidth}`);
        clonedSvg.setAttribute('height', `${exportHeight}`);
        clonedSvg.setAttribute('viewBox', `0 0 ${width} ${height}`);

        // Añadir fondo blanco opaco para el PDF
        const bgRect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
        bgRect.setAttribute('width', '100%');
        bgRect.setAttribute('height', '100%');
        bgRect.setAttribute('fill', '#ffffff');
        clonedSvg.insertBefore(bgRect, clonedSvg.firstChild);

        const svgData = new XMLSerializer().serializeToString(clonedSvg);
        const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
        const URLObj = window.URL || window.webkitURL || window;
        const blobUrl = URLObj.createObjectURL(svgBlob);

        const img = new Image();
        img.onload = () => {
          if (!isMounted) {
            URLObj.revokeObjectURL(blobUrl);
            return;
          }
          const canvas = document.createElement('canvas');
          canvas.width = exportWidth;
          canvas.height = exportHeight;
          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, exportWidth, exportHeight);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
            ctx.drawImage(img, 0, 0, exportWidth, exportHeight);
          }
          URLObj.revokeObjectURL(blobUrl);
          onCanvasReady(canvas);
        };
        img.onerror = () => {
          URLObj.revokeObjectURL(blobUrl);
        };
        img.src = blobUrl;
      } catch (err) {
        console.error('Error al generar canvas nítido desde SVG:', err);
      }
    }, 350);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [items, onCanvasReady, width, height]);

  return (
    <div className="relative w-full h-[250px] sm:h-[270px] select-none flex items-center justify-center">
      <svg
        ref={svgRef}
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-full overflow-visible"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={`Gráfico de barras para la pregunta ${questionId}`}
      >
        <defs>
          {items.map((it, idx) => (
            <linearGradient
              key={`grad-${idx}`}
              id={`bar-grad-${uniqueId}-${idx}`}
              x1="0"
              y1="0"
              x2="0"
              y2="1"
            >
              <stop
                offset="0%"
                stopColor={it.isCorrect ? '#22c55e' : it.color}
                stopOpacity="1"
              />
              <stop
                offset="100%"
                stopColor={it.isCorrect ? '#16a34a' : it.color}
                stopOpacity="0.85"
              />
            </linearGradient>
          ))}
          {/* Sombra suave para barras en hover */}
          <filter id={`drop-shadow-${uniqueId}`} x="-10%" y="-10%" width="120%" height="120%">
            <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0f172a" floodOpacity="0.12" />
          </filter>
        </defs>

        {/* Líneas de cuadrícula horizontal y etiquetas de eje Y */}
        {yTicks.map(({ val, yPos }, idx) => (
          <g key={`ytick-${idx}`}>
            <line
              x1={padding.left}
              y1={yPos}
              x2={width - padding.right}
              y2={yPos}
              stroke="#f1f5f9"
              strokeWidth="1.2"
              strokeDasharray={val === 0 ? 'none' : '3 3'}
            />
            <text
              x={padding.left - 8}
              y={yPos + 3.5}
              textAnchor="end"
              fill="#94a3b8"
              fontSize="11"
              fontWeight="500"
              fontFamily="Inter, system-ui, -apple-system, sans-serif"
            >
              {val}
            </text>
          </g>
        ))}

        {/* Eje base horizontal */}
        <line
          x1={padding.left}
          y1={padding.top + plotHeight}
          x2={width - padding.right}
          y2={padding.top + plotHeight}
          stroke="#e2e8f0"
          strokeWidth="1.5"
        />

        {/* Barras y etiquetas */}
        {items.map((it, idx) => {
          const barX = padding.left + idx * slotWidth + (slotWidth - barWidth) / 2;
          const barHeight = yMax > 0 ? (it.count / yMax) * plotHeight : 0;
          const barY = padding.top + plotHeight - barHeight;
          const barCenterX = barX + barWidth / 2;
          const radius = Math.min(6, barHeight);
          const isHovered = hoveredIdx === idx;

          // Trazo con esquinas superiores redondeadas y base recta
          const barPath =
            barHeight > 0
              ? `M ${barX},${barY + radius} 
                 Q ${barX},${barY} ${barX + radius},${barY} 
                 L ${barX + barWidth - radius},${barY} 
                 Q ${barX + barWidth},${barY} ${barX + barWidth},${barY + radius} 
                 L ${barX + barWidth},${padding.top + plotHeight} 
                 L ${barX},${padding.top + plotHeight} Z`
              : '';

          return (
            <g
              key={`bar-group-${idx}`}
              className="cursor-pointer transition-all duration-150"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Área interactiva transparente para facilitar el hover */}
              <rect
                x={barX - 4}
                y={padding.top}
                width={barWidth + 8}
                height={plotHeight}
                fill="transparent"
              />

              {/* Barra SVG */}
              {barHeight > 0 && (
                <path
                  d={barPath}
                  fill={`url(#bar-grad-${uniqueId}-${idx})`}
                  filter={isHovered ? `url(#drop-shadow-${uniqueId})` : undefined}
                  className="transition-all duration-150"
                  style={{
                    transform: isHovered ? 'scaleY(1.015)' : 'scaleY(1)',
                    transformOrigin: `${barCenterX}px ${padding.top + plotHeight}px`,
                  }}
                />
              )}

              {/* Valor numérico y Porcentaje arriba de la barra */}
              <text
                x={barCenterX}
                y={it.count > 0 ? barY - 8 : padding.top + plotHeight - 8}
                textAnchor="middle"
                fill={it.isCorrect ? '#15803d' : '#334155'}
                fontSize="11.5"
                fontWeight="700"
                fontFamily="Inter, system-ui, -apple-system, sans-serif"
                className="select-none"
              >
                {it.count}{' '}
                <tspan fill="#64748b" fontWeight="500" fontSize="10.5">
                  ({it.percentage}%)
                </tspan>
              </text>

              {/* Etiqueta X: Pill / Badge de alternativa con letra */}
              <g transform={`translate(${barCenterX}, ${padding.top + plotHeight + 17})`}>
                <rect
                  x="-13"
                  y="-11"
                  width="26"
                  height="22"
                  rx="6"
                  fill={it.isCorrect ? '#dcfce7' : isHovered ? '#f1f5f9' : '#f8fafc'}
                  stroke={it.isCorrect ? '#86efac' : isHovered ? '#cbd5e1' : '#e2e8f0'}
                  strokeWidth="1.2"
                  className="transition-colors duration-150"
                />
                <text
                  x="0"
                  y="4"
                  textAnchor="middle"
                  fill={it.isCorrect ? '#15803d' : '#475569'}
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="Inter, system-ui, -apple-system, sans-serif"
                  className="select-none"
                >
                  {it.label}
                </text>
                {it.isCorrect && (
                  <text
                    x="16"
                    y="4"
                    fill="#16a34a"
                    fontSize="11"
                    fontWeight="bold"
                    className="select-none"
                  >
                    <title>Respuesta Correcta</title>
                    ✓
                  </text>
                )}
              </g>
            </g>
          );
        })}
      </svg>

      {/* Tooltip flotante interactivo en frontend */}
      {hoveredIdx !== null && items[hoveredIdx] && (
        <div
          className="absolute z-20 pointer-events-none bg-slate-900/95 text-white rounded-xl px-3 py-2 text-xs shadow-xl border border-slate-700/80 backdrop-blur-xs transition-opacity duration-150"
          style={{
            top: '12px',
            right: '16px',
            maxWidth: '260px',
          }}
        >
          <div className="flex items-center gap-1.5 font-bold mb-1">
            <span
              className="w-2.5 h-2.5 rounded-full inline-block"
              style={{
                backgroundColor: items[hoveredIdx].isCorrect
                  ? '#22c55e'
                  : items[hoveredIdx].color,
              }}
            />
            <span>Opción {items[hoveredIdx].label}</span>
            {items[hoveredIdx].isCorrect && (
              <span className="text-emerald-400 font-bold ml-auto text-[11px]">
                ✓ Correcta
              </span>
            )}
          </div>
          {items[hoveredIdx].description && (
            <p className="text-slate-300 text-[11px] leading-relaxed mb-1.5 line-clamp-2">
              {items[hoveredIdx].description}
            </p>
          )}
          <div className="flex items-center justify-between text-[11px] text-slate-300 border-t border-slate-700/80 pt-1">
            <span>Elecciones:</span>
            <strong className="text-white font-semibold">
              {items[hoveredIdx].count} ({items[hoveredIdx].percentage}%)
            </strong>
          </div>
        </div>
      )}
    </div>
  );
};

export default SvgQuestionBarChart;
