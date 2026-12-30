import React from 'react';

export interface TableSkeletonProps {
  /** Columnas a renderizar en el encabezado del skeleton */
  columns: string[];
  /** Cantidad de filas simuladas. Default: 8 */
  rows?: number;
  /** Cantidad de botones de acción simulados por fila. Default: 3 */
  actionButtons?: number;
  /** Mostrar versión móvil en tarjetas debajo de 768px */
  showMobileCards?: boolean;
}

/**
 * Skeleton reutilizable y adaptado a la paleta monocromática (--eva-*)
 * para las tablas de Directores, Docentes y Especialistas.
 */
const TableSkeleton: React.FC<TableSkeletonProps> = ({
  columns,
  rows = 8,
  actionButtons = 3,
  showMobileCards = false,
}) => {
  const rowIndices = Array.from({ length: rows }, (_, i) => i);
  const actionIndices = Array.from({ length: actionButtons }, (_, i) => i);

  return (
    <div className="w-full" role="status" aria-busy="true" aria-label="Cargando registros">
      <div
        className={`w-full bg-white rounded-[1.25rem] shadow-sm overflow-x-auto ${
          showMobileCards ? 'hidden md:block' : 'block'
        }`}
        style={{ border: '1px solid rgba(var(--eva-200-rgb, 226, 232, 240), 0.85)' }}
      >
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr style={{ backgroundColor: 'var(--eva-50, #f8fafc)' }}>
              {columns.map((col, idx) => (
                <th
                  key={`${col}-${idx}`}
                  className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                  style={{
                    color: 'var(--eva-900, #64748b)',
                    borderBottom: '1px solid var(--eva-200, #e2e8f0)',
                  }}
                >
                  {col}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rowIndices.map((rowIdx) => (
              <tr key={rowIdx} className="animate-pulse">
                {columns.map((col, colIdx) => {
                  const isLast = colIdx === columns.length - 1;
                  const isFirst = colIdx === 0;
                  const isDni = col.toLowerCase().includes('dni');
                  const isName =
                    col.toLowerCase().includes('director') ||
                    col.toLowerCase().includes('docente') ||
                    col.toLowerCase().includes('especialista') ||
                    col.toLowerCase().includes('nombre');

                  return (
                    <td
                      key={`${rowIdx}-${colIdx}`}
                      className="px-5 py-4 border-b border-slate-100 align-middle"
                    >
                      {isLast ? (
                        <div className="flex items-center gap-2">
                          {actionIndices.map((aIdx) => (
                            <div
                              key={aIdx}
                              className="w-9 h-9 rounded-xl opacity-25"
                              style={{ backgroundColor: 'var(--eva-400, #94a3b8)' }}
                            />
                          ))}
                        </div>
                      ) : isFirst && col === '#' ? (
                        <div className="h-4 w-5 rounded bg-slate-200/80" />
                      ) : isDni ? (
                        <div
                          className="h-6 w-20 rounded-lg"
                          style={{ backgroundColor: 'var(--eva-100, #e2e8f0)' }}
                        />
                      ) : isName ? (
                        <div className="space-y-1.5">
                          <div className="h-4 w-40 rounded bg-slate-200" />
                          <div className="h-3 w-24 rounded bg-slate-100" />
                        </div>
                      ) : (
                        <div
                          className="h-4 rounded bg-slate-200/80"
                          style={{ width: `${62 + ((rowIdx * 13 + colIdx * 19) % 32)}%` }}
                        />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showMobileCards && (
        <div className="flex md:hidden flex-col gap-3">
          {rowIndices.slice(0, 4).map((rowIdx) => (
            <div
              key={rowIdx}
              className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 animate-pulse space-y-3"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="space-y-1.5 flex-1">
                  <div className="h-4 w-44 rounded bg-slate-200" />
                  <div className="h-3 w-24 rounded bg-slate-100" />
                </div>
                <div className="flex items-center gap-1.5">
                  {actionIndices.map((aIdx) => (
                    <div
                      key={aIdx}
                      className="w-8 h-8 rounded-lg opacity-25"
                      style={{ backgroundColor: 'var(--eva-400, #94a3b8)' }}
                    />
                  ))}
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100 grid grid-cols-2 gap-2">
                <div className="h-3.5 w-28 rounded bg-slate-100" />
                <div className="h-3.5 w-24 rounded bg-slate-100" />
                <div className="h-3.5 w-32 rounded bg-slate-100" />
                <div className="h-3.5 w-20 rounded bg-slate-100" />
              </div>
            </div>
          ))}
        </div>
      )}

      <span className="sr-only">Cargando datos de la tabla...</span>
    </div>
  );
};

export default TableSkeleton;
