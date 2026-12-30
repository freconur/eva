import React from 'react';
import { MdFilterList, MdLockOutline, MdRefresh } from 'react-icons/md';
import { RiLoader4Line } from 'react-icons/ri';
import {
  genero,
  regiones,
  area,
} from '@/fuctions/regiones';

interface FiltrosReporteProps {
  filtros: {
    region: string;
    distrito: string;
    genero: string;
    area: string;
  };
  distritosDisponibles: string[];
  handleChangeFiltros: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  handleRestablecerFiltros: () => void;
  handleFiltrar?: () => void;
  loading?: boolean;
  soloUgel?: boolean;
  mostrarDistrito?: boolean;
  hideUgelSelect?: boolean;
}

const FiltrosReporte: React.FC<FiltrosReporteProps> = ({
  filtros,
  distritosDisponibles,
  handleChangeFiltros,
  handleRestablecerFiltros,
  handleFiltrar,
  loading = false,
  soloUgel = false,
  mostrarDistrito = false,
  hideUgelSelect = false,
}) => {
  const showDistrito = !soloUgel || mostrarDistrito;
  const showActions = !hideUgelSelect || showDistrito || !soloUgel;

  return (
    <div
      className="bg-white rounded-2xl border shadow-2xs p-4 sm:p-5"
      style={{ borderColor: 'rgba(var(--eva-200-rgb, 226, 232, 240), 0.9)' }}
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap items-end gap-3.5 flex-1">
          {hideUgelSelect ? (
            <div className="flex flex-col gap-1.5 min-w-[180px]">
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                UGEL
              </label>
              <div className="inline-flex items-center gap-2 px-3 py-2 min-h-[40px] rounded-xl bg-slate-50 border border-slate-200 text-xs font-bold text-slate-700">
                <MdLockOutline className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>
                  {regiones.find((r) => String(r.id) === filtros.region)?.region.toUpperCase() ||
                    'MI UGEL'}
                </span>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-1.5 min-w-[190px]">
              <label
                htmlFor="filtro-reporte-region"
                className="text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                UGEL
              </label>
              <select
                id="filtro-reporte-region"
                name="region"
                onChange={handleChangeFiltros}
                value={filtros.region}
                className="px-3 py-2 min-h-[40px] text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl shadow-2xs focus:outline-none focus:ring-2 focus:ring-[var(--eva-500,#3b82f6)]/25 focus:border-[var(--eva-500,#3b82f6)] cursor-pointer transition-all"
              >
                <option value="">Todas las UGELs</option>
                {regiones.map((region, index) => (
                  <option key={index} value={region.id}>
                    UGEL {region.region}
                  </option>
                ))}
              </select>
            </div>
          )}

          {showDistrito && (
            <div className="flex flex-col gap-1.5 min-w-[190px]">
              <label
                htmlFor="filtro-reporte-distrito"
                className="text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Distrito
              </label>
              <select
                id="filtro-reporte-distrito"
                name="distrito"
                onChange={handleChangeFiltros}
                value={filtros.distrito}
                disabled={!filtros.region}
                className="px-3 py-2 min-h-[40px] text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl shadow-2xs focus:outline-none focus:ring-2 focus:ring-[var(--eva-500,#3b82f6)]/25 focus:border-[var(--eva-500,#3b82f6)] disabled:bg-slate-50 disabled:text-slate-400 disabled:cursor-not-allowed cursor-pointer transition-all"
              >
                <option value="">Todos los Distritos</option>
                {distritosDisponibles.map((distrito, index) => (
                  <option key={index} value={distrito}>
                    {distrito}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!soloUgel && (
            <div className="flex flex-col gap-1.5 min-w-[160px]">
              <label
                htmlFor="filtro-reporte-area"
                className="text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Área
              </label>
              <select
                id="filtro-reporte-area"
                name="area"
                value={filtros.area}
                onChange={handleChangeFiltros}
                className="px-3 py-2 min-h-[40px] text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl shadow-2xs focus:outline-none focus:ring-2 focus:ring-[var(--eva-500,#3b82f6)]/25 focus:border-[var(--eva-500,#3b82f6)] cursor-pointer transition-all"
              >
                <option value="">Todas las Áreas</option>
                {area.map((are) => (
                  <option key={are.id} value={are.id}>
                    {are.name.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          )}

          {!soloUgel && (
            <div className="flex flex-col gap-1.5 min-w-[140px]">
              <label
                htmlFor="filtro-reporte-genero"
                className="text-[11px] font-bold uppercase tracking-wider text-slate-500"
              >
                Género
              </label>
              <select
                id="filtro-reporte-genero"
                name="genero"
                value={filtros.genero}
                onChange={handleChangeFiltros}
                className="px-3 py-2 min-h-[40px] text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl shadow-2xs focus:outline-none focus:ring-2 focus:ring-[var(--eva-500,#3b82f6)]/25 focus:border-[var(--eva-500,#3b82f6)] cursor-pointer transition-all"
              >
                <option value="">Todos</option>
                {genero.map((gen) => (
                  <option key={gen.id} value={gen.id}>
                    {gen.name.toUpperCase()}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {showActions && (
          <div className="flex items-center gap-2 shrink-0">
            {handleFiltrar && (
              <button
                type="button"
                onClick={handleFiltrar}
                disabled={loading}
                style={{ backgroundColor: 'var(--eva-600, #2563eb)' }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-white shadow-2xs hover:brightness-90 disabled:opacity-60 disabled:cursor-not-allowed transition-all cursor-pointer"
              >
                {loading ? (
                  <RiLoader4Line className="w-4 h-4 animate-spin" />
                ) : (
                  <MdFilterList className="w-4 h-4" />
                )}
                <span>{loading ? 'Filtrando...' : 'Filtrar'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleRestablecerFiltros}
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-xl text-xs font-semibold text-rose-600 bg-rose-50/70 border border-rose-200/80 hover:bg-rose-50 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
            >
              <MdRefresh className="w-4 h-4" />
              <span>Restablecer</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default FiltrosReporte;
