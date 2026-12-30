import React from 'react';

export interface ChartCardSkeletonProps {
  title?: string;
  variant?: 'bar' | 'donut' | 'table';
  minHeight?: number;
}

export const ChartCardSkeleton: React.FC<ChartCardSkeletonProps> = ({
  title = 'Cargando visualización...',
  variant = 'bar',
  minHeight = 300,
}) => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={title}
      style={{ minHeight: `${minHeight}px` }}
      className="w-full bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs flex flex-col justify-between gap-5 animate-pulse motion-reduce:animate-none"
    >
      {/* Cabecera de tarjeta */}
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2 flex-1 max-w-xs">
          <div className="h-4 w-3/4 bg-slate-200 rounded-md" />
          <div className="h-3 w-1/2 bg-slate-100 rounded-md" />
        </div>
        <div className="h-8 w-24 bg-slate-100 rounded-lg shrink-0" />
      </div>

      {/* Cuerpo según variante */}
      {variant === 'donut' && (
        <div className="flex-1 flex flex-col sm:flex-row items-center justify-center gap-6 py-2">
          <div className="w-40 h-40 rounded-full border-[18px] border-slate-200 bg-slate-50 shrink-0" />
          <div className="space-y-3 w-full max-w-[200px]">
            <div className="h-12 w-full bg-slate-100 rounded-xl" />
            <div className="h-12 w-full bg-slate-100 rounded-xl" />
          </div>
        </div>
      )}

      {variant === 'bar' && (
        <div className="flex-1 flex flex-col justify-center gap-3.5 py-2">
          {[88, 72, 95, 60, 78].map((width, idx) => (
            <div key={idx} className="flex items-center gap-3">
              <div className="h-3 w-20 bg-slate-200 rounded shrink-0" />
              <div className="flex-1 h-5 bg-slate-100 rounded-md overflow-hidden">
                <div
                  className="h-full bg-slate-200/90 rounded-md"
                  style={{ width: `${width}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {variant === 'table' && (
        <div className="flex-1 space-y-2.5 py-1">
          <div className="grid grid-cols-5 gap-3 pb-2 border-b border-slate-100">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="h-3.5 bg-slate-200 rounded" />
            ))}
          </div>
          {Array.from({ length: 4 }).map((_, rowIdx) => (
            <div key={rowIdx} className="grid grid-cols-5 gap-3 py-2">
              {Array.from({ length: 5 }).map((__, colIdx) => (
                <div
                  key={colIdx}
                  className={`h-3.5 rounded ${
                    colIdx === 0 ? 'bg-slate-200/80' : 'bg-slate-100'
                  }`}
                />
              ))}
            </div>
          ))}
        </div>
      )}

      <span className="sr-only">{title}</span>
    </div>
  );
};

export interface AdminReporteSkeletonProps {
  bannerMode?: 'compacto' | 'ejecutivo';
}

export const AdminReporteSkeleton: React.FC<AdminReporteSkeletonProps> = ({
  bannerMode = 'ejecutivo',
}) => {
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Cargando reporte de evaluación"
      className="space-y-6 animate-pulse motion-reduce:animate-none"
    >
      {/* 1. Hero Banner o Título Compacto */}
      {bannerMode === 'ejecutivo' ? (
        <div
          className="rounded-3xl p-5 sm:p-7 border border-white/20 shadow-sm overflow-hidden"
          style={{
            background:
              'linear-gradient(135deg, var(--eva-700, #1d4ed8) 0%, var(--eva-600, #2563eb) 55%, var(--eva-800, #1e40af) 100%)',
          }}
        >
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
            <div className="space-y-2.5 flex-1 max-w-xl">
              <div className="flex items-center gap-2">
                <div className="h-5 w-28 bg-white/20 rounded-full" />
                <div className="h-5 w-20 bg-white/15 rounded-full" />
              </div>
              <div className="h-7 sm:h-8 w-3/4 bg-white/25 rounded-lg" />
              <div className="h-4 w-2/3 bg-white/15 rounded-md" />
            </div>
            <div className="flex items-center gap-2">
              <div className="h-9 w-28 bg-white/15 rounded-xl" />
              <div className="h-9 w-28 bg-white/15 rounded-xl" />
            </div>
          </div>

          {/* 4 Tarjetas KPI */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="rounded-2xl bg-white/12 border border-white/15 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="w-9 h-9 rounded-xl bg-white/20" />
                  <div className="h-4 w-14 bg-white/15 rounded-full" />
                </div>
                <div className="h-3 w-20 bg-white/15 rounded" />
                <div className="h-7 w-24 bg-white/25 rounded-md" />
                <div className="h-3 w-32 bg-white/15 rounded" />
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="pb-3 border-b border-slate-200 space-y-2">
          <div className="h-8 w-72 sm:w-96 bg-slate-200 rounded-lg" />
        </div>
      )}

      {/* 2. Toolbar de Controles */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-white/90 border border-slate-200/80 rounded-xl">
        <div className="flex items-center gap-2.5">
          <div className="h-9 w-28 bg-slate-200/80 rounded-lg" />
          <div className="h-9 w-24 bg-slate-100 rounded-lg" />
          <div className="h-9 w-24 bg-slate-100 rounded-lg" />
        </div>
        <div className="h-9 w-40 bg-slate-200/80 rounded-lg" />
      </div>

      {/* 3. Barra de Pestañas */}
      <div className="space-y-0">
        <div className="flex items-center gap-2 overflow-hidden pb-0.5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className={`h-11 rounded-t-2xl border border-b-0 ${
                idx === 0
                  ? 'w-40 bg-white border-slate-300'
                  : 'w-32 bg-slate-100/80 border-slate-200/70'
              }`}
            />
          ))}
        </div>

        {/* 4. Contenedor Principal de Gráficos (2 columnas) */}
        <div className="bg-white border-2 border-slate-200/90 rounded-b-3xl rounded-tr-3xl p-4 sm:p-6 shadow-2xs">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <ChartCardSkeleton title="Cargando distribución de niveles..." variant="donut" minHeight={360} />
            <ChartCardSkeleton title="Cargando comparativa regional..." variant="bar" minHeight={360} />
          </div>
        </div>
      </div>

      <span className="sr-only">Cargando reporte de evaluación...</span>
    </div>
  );
};

export default AdminReporteSkeleton;
