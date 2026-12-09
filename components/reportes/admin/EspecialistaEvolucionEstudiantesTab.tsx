import React, { useMemo, useState, useEffect } from 'react';
import {
  MdArrowBack,
  MdClose,
  MdPerson,
  MdSchool,
  MdSearch,
  MdTimeline,
  MdVisibility,
  MdRestartAlt,
} from 'react-icons/md';
import { RiBuilding4Line, RiLoader4Line } from 'react-icons/ri';
import { Evaluaciones, PreguntasRespuestas } from '@/features/types/types';
import { nivelInstitucion, regiones, regionTexto } from '@/fuctions/regiones';
import { DirectorEvolucionEstudiantesTab } from '@/components/reportes/director/DirectorEvolucionEstudiantesTab';
import styles from './EspecialistaEvolucionEstudiantesTab.module.css';

export interface DirectorParticipanteItem {
  dniDirector: string;
  nombres: string;
  apellidos: string;
  institucion: string;
  region?: string | number;
  distrito?: string;
  nivelDeInstitucion?: number[] | number | string;
  totalEstudiantes: number;
  promedioGlobal?: number;
  participo?: boolean;
}

export interface EspecialistaEvolucionEstudiantesTabProps {
  evaluacion: Evaluaciones;
  matrizConfigGrados?: Record<string, any>;
  evaluacionesDb?: any[];
  directoresData: DirectorParticipanteItem[];
  loadingDirectores?: boolean;
  isRealtimePendiente?: boolean;
  onLoadRealtimeDetalle?: () => void;
  yearSelected: number | string;
  monthSelected: number;
  preguntasRespuestas?: PreguntasRespuestas[];
  docentesMap?: Map<string, string>;
  canChangeRegion?: boolean;
  userRegion?: string | number;
  allowExportAndPrint?: boolean;
  includeQrInPdf?: boolean;
  includePhotosInPdf?: boolean;
  showCategoriasOuterRing?: boolean;
  totalEstudiantesRegion?: number;
}

const getNivelTexto = (nivel: any): string => {
  if (Array.isArray(nivel)) {
    const list = nivel
      .map((n) => nivelInstitucion.find((item) => item.id === Number(n))?.name)
      .filter(Boolean);
    return list.map((s) => s!.charAt(0).toUpperCase() + s!.slice(1)).join(', ') || '-';
  }
  if (nivel !== undefined && nivel !== null && nivel !== '') {
    const item = nivelInstitucion.find((i) => i.id === Number(nivel));
    return item ? item.name.charAt(0).toUpperCase() + item.name.slice(1) : String(nivel);
  }
  return '-';
};

const escapeRegex = (str: string) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const EspecialistaEvolucionEstudiantesTab: React.FC<
  EspecialistaEvolucionEstudiantesTabProps
> = ({
  evaluacion,
  matrizConfigGrados = {},
  evaluacionesDb = [],
  directoresData = [],
  loadingDirectores = false,
  isRealtimePendiente = false,
  onLoadRealtimeDetalle,
  yearSelected,
  monthSelected,
  preguntasRespuestas = [],
  docentesMap = new Map(),
  canChangeRegion = true,
  userRegion,
  allowExportAndPrint = true,
  includeQrInPdf = true,
  includePhotosInPdf = true,
  showCategoriasOuterRing = true,
  totalEstudiantesRegion,
}) => {
  const [selectedDirectorDni, setSelectedDirectorDni] = useState<string | null>(null);
  const [selectedUgelConsolidado, setSelectedUgelConsolidado] = useState<string | null>(null);
  const [listScope, setListScope] = useState<'ugel' | 'ie'>('ugel');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [regionFilter, setRegionFilter] = useState<string>(() =>
    !canChangeRegion && userRegion ? String(userRegion) : 'all'
  );
  const [nivelFilter, setNivelFilter] = useState<string>('all');
  const [pageSize, setPageSize] = useState<number | 'all'>(15);
  const [currentPage, setCurrentPage] = useState<number>(0);

  // Sincronizar filtro de región si el usuario es especialista UGEL
  useEffect(() => {
    if (!canChangeRegion && userRegion) {
      setRegionFilter(String(userRegion));
    }
  }, [canChangeRegion, userRegion]);

  // Resetear selección al cambiar de evaluación
  useEffect(() => {
    setSelectedDirectorDni(null);
    setSelectedUgelConsolidado(null);
    setCurrentPage(0);
  }, [evaluacion?.id]);

  // Solo colegios/directores reales que hayan participado en la evaluación
  const participatingDirectores = useMemo(() => {
    return (directoresData || [])
      .filter(
        (d) =>
          Boolean(d?.dniDirector) &&
          (Boolean(d.participo) || (Number(d.totalEstudiantes) || 0) > 0)
      )
      .slice()
      .sort((a, b) =>
        (a.institucion || '').localeCompare(b.institucion || '', 'es', { sensitivity: 'base' })
      );
  }, [directoresData]);

  // Aplicar filtros de búsqueda, UGEL y Nivel
  const filteredDirectores = useMemo(() => {
    if (!canChangeRegion && !userRegion) {
      return [];
    }

    let list = participatingDirectores;

    const effectiveRegion = !canChangeRegion ? String(userRegion) : regionFilter;
    if (effectiveRegion !== 'all') {
      list = list.filter((d) => String(d.region ?? '') === effectiveRegion);
    }

    if (nivelFilter !== 'all') {
      list = list.filter((d) => {
        if (Array.isArray(d.nivelDeInstitucion)) {
          return d.nivelDeInstitucion.some((n) => String(n) === nivelFilter);
        }
        return String(d.nivelDeInstitucion ?? '') === nivelFilter;
      });
    }

    const q = searchTerm.trim().toLowerCase();
    if (q) {
      list = list.filter((d) => {
        const fullName = `${d.nombres || ''} ${d.apellidos || ''}`.toLowerCase();
        return (
          (d.institucion || '').toLowerCase().includes(q) ||
          fullName.includes(q) ||
          (d.dniDirector || '').toLowerCase().includes(q) ||
          (d.distrito || '').toLowerCase().includes(q)
        );
      });
    }

    return list;
  }, [participatingDirectores, regionFilter, nivelFilter, searchTerm, canChangeRegion, userRegion]);

  useEffect(() => {
    setCurrentPage(0);
  }, [searchTerm, regionFilter, nivelFilter, pageSize]);

  const totalPages = useMemo(() => {
    if (pageSize === 'all') return 1;
    return Math.max(1, Math.ceil(filteredDirectores.length / Number(pageSize)));
  }, [filteredDirectores.length, pageSize]);

  const paginatedDirectores = useMemo(() => {
    if (pageSize === 'all') return filteredDirectores;
    const size = Number(pageSize);
    return filteredDirectores.slice(currentPage * size, (currentPage + 1) * size);
  }, [filteredDirectores, currentPage, pageSize]);

  const totalEstudiantesParticipantes = useMemo(() => {
    return filteredDirectores.reduce((acc, d) => acc + (Number(d.totalEstudiantes) || 0), 0);
  }, [filteredDirectores]);

  const selectedDirector = useMemo(() => {
    if (!selectedDirectorDni) return null;
    return (
      participatingDirectores.find((d) => String(d.dniDirector) === String(selectedDirectorDni)) ||
      null
    );
  }, [participatingDirectores, selectedDirectorDni]);

  const highlightText = (text: string, term: string) => {
    const cleanTerm = term.trim();
    if (!cleanTerm || !text) return text;
    const regex = new RegExp(`(${escapeRegex(cleanTerm)})`, 'gi');
    const parts = String(text).split(regex);
    return (
      <>
        {parts.map((part, i) =>
          part.toLowerCase() === cleanTerm.toLowerCase() ? (
            <mark key={i} className="bg-amber-200/80 text-slate-900 px-0.5 rounded-xs">
              {part}
            </mark>
          ) : (
            part
          )
        )}
      </>
    );
  };

  const activeUgelRegion = useMemo(() => {
    if (!canChangeRegion) {
      return userRegion ? String(userRegion) : null;
    }
    return regionFilter !== 'all' ? regionFilter : null;
  }, [canChangeRegion, userRegion, regionFilter]);

  const activeUgelLabel = activeUgelRegion
    ? `UGEL ${regionTexto(activeUgelRegion) || activeUgelRegion}`
    : null;

  const ugelRows = useMemo(() => {
    const groups = new Map<
      string,
      {
        region: string;
        ugelName: string;
        totalIes: number;
        totalEstudiantes: number;
        weightedSum: number;
        weightedCount: number;
        simpleSum: number;
        simpleCount: number;
      }
    >();

    for (const d of participatingDirectores) {
      const reg = String(d.region ?? '').trim();
      if (!reg) continue;
      if (!canChangeRegion && userRegion && reg !== String(userRegion)) continue;

      let g = groups.get(reg);
      if (!g) {
        g = {
          region: reg,
          ugelName: `UGEL ${regionTexto(reg) || reg}`,
          totalIes: 0,
          totalEstudiantes: 0,
          weightedSum: 0,
          weightedCount: 0,
          simpleSum: 0,
          simpleCount: 0,
        };
        groups.set(reg, g);
      }

      const est = Number(d.totalEstudiantes) || 0;
      const prom = Number(d.promedioGlobal ?? (d as any).promedio ?? (d as any).promedioScore);
      g.totalIes += 1;
      g.totalEstudiantes += est;
      if (!Number.isNaN(prom) && prom > 0) {
        if (est > 0) {
          g.weightedSum += prom * est;
          g.weightedCount += est;
        }
        g.simpleSum += prom;
        g.simpleCount += 1;
      }
    }

    const q = searchTerm.trim().toLowerCase();
    return Array.from(groups.values())
      .map((g) => ({
        region: g.region,
        ugelName: g.ugelName,
        totalIes: g.totalIes,
        totalEstudiantes: g.totalEstudiantes,
        promedio:
          g.weightedCount > 0
            ? g.weightedSum / g.weightedCount
            : g.simpleCount > 0
              ? g.simpleSum / g.simpleCount
              : null,
      }))
      .filter((r) => !q || r.ugelName.toLowerCase().includes(q))
      .sort((a, b) => a.ugelName.localeCompare(b.ugelName, 'es', { sensitivity: 'base' }));
  }, [participatingDirectores, canChangeRegion, userRegion, searchTerm]);

  // Vista consolidada a nivel UGEL o Regional completo (Admin)
  if (selectedUgelConsolidado) {
    const isAllRegional = selectedUgelConsolidado === '__ALL__';
    const ugelTitle = isAllRegional
      ? 'Toda la Región (Todas las UGELs)'
      : `UGEL ${regionTexto(selectedUgelConsolidado) || selectedUgelConsolidado}`;
    const ugelSummary = isAllRegional
      ? {
          totalIes: participatingDirectores.length,
          totalEstudiantes:
            typeof totalEstudiantesRegion === 'number' && totalEstudiantesRegion > 0
              ? totalEstudiantesRegion
              : totalEstudiantesParticipantes,
        }
      : ugelRows.find((r) => r.region === selectedUgelConsolidado);
    return (
      <div className="space-y-5">
        <div className="bg-slate-50/90 border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedUgelConsolidado(null)}
              className="
                inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px]
                rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-300
                hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200
                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2
                transition-colors duration-150 shrink-0 cursor-pointer shadow-2xs
              "
            >
              <MdArrowBack className="w-4 h-4" />
              <span>Volver al listado</span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  Consolidado General — {ugelTitle}
                </h3>
                {ugelSummary && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/80">
                    {ugelSummary.totalIes} I.E. · {ugelSummary.totalEstudiantes.toLocaleString('es-PE')} est.
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 truncate">
                Promedio y evolución consolidada de estudiantes de toda la UGEL
              </p>
            </div>
          </div>
        </div>

        <DirectorEvolucionEstudiantesTab
          key={`ugel-${selectedUgelConsolidado}`}
          evaluacion={evaluacion}
          matrizConfigGrados={matrizConfigGrados}
          evaluacionesDb={evaluacionesDb}
          dniDirector=""
          regionUgel={selectedUgelConsolidado}
          nombreDirector="Consolidado UGEL"
          nombreColegio={ugelTitle}
          currentEstudiantes={[]}
          yearSelected={yearSelected}
          monthSelected={monthSelected}
          docentesMap={docentesMap}
          preguntasRespuestas={preguntasRespuestas}
          allowExportAndPrint={allowExportAndPrint}
          includeQrInPdf={includeQrInPdf}
          includePhotosInPdf={includePhotosInPdf}
          showCategoriasOuterRing={showCategoriasOuterRing}
          canRefreshUgel={canChangeRegion}
        />
      </div>
    );
  }

  // Vista de detalle evolutivo para el colegio/director seleccionado
  if (selectedDirector) {
    const directorFullName =
      `${selectedDirector.nombres || ''} ${selectedDirector.apellidos || ''}`.trim() ||
      'Director(a)';
    const nombreColegio = selectedDirector.institucion || 'Institución Educativa';
    const ugelLabel = selectedDirector.region
      ? `UGEL ${regionTexto(selectedDirector.region) || selectedDirector.region}`
      : 'UGEL';

    return (
      <div className="space-y-5">
        {/* Barra superior de contexto y retorno al listado */}
        <div className="bg-slate-50/90 border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedDirectorDni(null)}
              className="
                inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px]
                rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-300
                hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200
                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2
                transition-colors duration-150 shrink-0 cursor-pointer shadow-2xs
              "
            >
              <MdArrowBack className="w-4 h-4" />
              <span>Volver al listado</span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {nombreColegio}
                </h3>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/80">
                  {ugelLabel}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  {selectedDirector.totalEstudiantes} est.
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <MdPerson className="w-4 h-4 text-slate-400" />
                  <strong>Director(a):</strong> {directorFullName}
                </span>
                <span className="text-slate-300">•</span>
                <span>DNI: {selectedDirector.dniDirector}</span>
                {selectedDirector.nivelDeInstitucion !== undefined && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span>Nivel: {getNivelTexto(selectedDirector.nivelDeInstitucion)}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Selector rápido para cambiar de institución sin salir del detalle */}
          {filteredDirectores.length > 1 && (
            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="quick-switch-ie-select"
                className="text-xs font-semibold text-slate-600 whitespace-nowrap"
              >
                Cambiar I.E.:
              </label>
              <select
                id="quick-switch-ie-select"
                value={selectedDirector.dniDirector}
                onChange={(e) => setSelectedDirectorDni(e.target.value)}
                className="
                  min-h-[40px] max-w-[260px] px-3 py-1.5 text-sm text-slate-800 bg-white
                  border border-slate-300 rounded-xl shadow-2xs
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1
                "
              >
                {filteredDirectores.map((dir) => (
                  <option key={dir.dniDirector} value={dir.dniDirector}>
                    {dir.institucion || dir.dniDirector} — {dir.nombres} {dir.apellidos}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <DirectorEvolucionEstudiantesTab
          key={selectedDirector.dniDirector}
          evaluacion={evaluacion}
          matrizConfigGrados={matrizConfigGrados}
          evaluacionesDb={evaluacionesDb}
          dniDirector={selectedDirector.dniDirector}
          nombreDirector={directorFullName}
          nombreColegio={nombreColegio}
          currentEstudiantes={[]}
          yearSelected={yearSelected}
          monthSelected={monthSelected}
          docentesMap={docentesMap}
          preguntasRespuestas={preguntasRespuestas}
          allowExportAndPrint={allowExportAndPrint}
          includeQrInPdf={includeQrInPdf}
          includePhotosInPdf={includePhotosInPdf}
          showCategoriasOuterRing={showCategoriasOuterRing}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Cabecera descriptiva y métricas de participación */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-200/80 flex items-center justify-center shrink-0">
            <MdTimeline className="w-5 h-5 text-violet-600" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              {!canChangeRegion && listScope === 'ugel'
                ? `Evolución de Estudiantes — ${activeUgelLabel || 'Mi UGEL'}`
                : 'Evolución de Estudiantes por Institución Educativa'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {!canChangeRegion && listScope === 'ugel'
                ? 'Consolidado general longitudinal de los estudiantes pertenecientes a tu UGEL.'
                : 'Selecciona una institución educativa o director(a) participante para consultar la trayectoria longitudinal de sus estudiantes.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/70">
            <RiBuilding4Line className="w-3.5 h-3.5" />
            {filteredDirectores.length} I.E. participantes
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
            <MdSchool className="w-3.5 h-3.5" />
            {(!canChangeRegion &&
            listScope === 'ugel' &&
            typeof totalEstudiantesRegion === 'number' &&
            totalEstudiantesRegion > 0
              ? totalEstudiantesRegion
              : totalEstudiantesParticipantes
            ).toLocaleString('es-PE')}{' '}
            estudiantes
          </span>
          <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setListScope('ugel')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                listScope === 'ugel'
                  ? 'bg-white text-violet-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {canChangeRegion ? 'Por UGEL' : 'Mi UGEL'}
            </button>
            <button
              type="button"
              onClick={() => setListScope('ie')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                listScope === 'ie'
                  ? 'bg-white text-violet-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Por Institución
            </button>
          </div>
          {canChangeRegion && (
            <button
              type="button"
              onClick={() => setSelectedUgelConsolidado('__ALL__')}
              className="
                inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold
                text-white bg-violet-600 hover:bg-violet-700 active:bg-violet-800
                focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2
                transition-colors cursor-pointer shadow-2xs
              "
              title="Ver consolidado global de toda la región (todas las UGELs)"
            >
              <MdTimeline className="w-4 h-4" />
              <span>Consolidado Regional</span>
            </button>
          )}
        </div>
      </div>

      {/* Estado de carga o detalle realtime pendiente */}
      {loadingDirectores ? (
        <div className="flex flex-col items-center justify-center py-14 px-4 bg-slate-50/70 rounded-2xl border border-slate-200/80">
          <RiLoader4Line className="w-8 h-8 text-blue-600 animate-spin mb-2" />
          <p className="text-sm font-medium text-slate-600">
            Cargando instituciones educativas y directores participantes...
          </p>
        </div>
      ) : isRealtimePendiente ? (
        <div className="flex flex-col items-center justify-center py-12 px-6 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-full">
            <RiBuilding4Line className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-base font-semibold text-slate-800">
              Detalle de instituciones pendiente de carga
            </h4>
            <p className="text-sm text-slate-600 max-w-md mt-1">
              Carga el padrón detallado de directores participantes para explorar la evolución de
              estudiantes por colegio.
            </p>
          </div>
          {onLoadRealtimeDetalle && (
            <button
              type="button"
              onClick={onLoadRealtimeDetalle}
              className="
                inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px]
                rounded-xl text-sm font-semibold text-white bg-blue-600
                hover:bg-blue-700 active:bg-blue-800
                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2
                transition-colors cursor-pointer shadow-xs
              "
            >
              Cargar Instituciones Participantes
            </button>
          )}
        </div>
      ) : participatingDirectores.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 px-6 bg-slate-50/70 rounded-2xl border border-slate-200 text-center">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-full mb-3">
            <RiBuilding4Line className="w-6 h-6" />
          </div>
          <h4 className="text-base font-semibold text-slate-800">
            No hay colegios participantes registrados
          </h4>
          <p className="text-sm text-slate-600 max-w-md mt-1">
            Aún no se registran directores ni instituciones educativas con estudiantes evaluados para
            este periodo.
          </p>
        </div>
      ) : !canChangeRegion && listScope === 'ugel' ? (
        activeUgelRegion ? (
          <DirectorEvolucionEstudiantesTab
            key={`especialista-ugel-${activeUgelRegion}`}
            evaluacion={evaluacion}
            matrizConfigGrados={matrizConfigGrados}
            evaluacionesDb={evaluacionesDb}
            dniDirector=""
            regionUgel={activeUgelRegion}
            nombreDirector="Consolidado UGEL"
            nombreColegio={activeUgelLabel || 'UGEL'}
            currentEstudiantes={[]}
            yearSelected={yearSelected}
            monthSelected={monthSelected}
            docentesMap={docentesMap}
            preguntasRespuestas={preguntasRespuestas}
            allowExportAndPrint={allowExportAndPrint}
            includeQrInPdf={includeQrInPdf}
            includePhotosInPdf={includePhotosInPdf}
            showCategoriasOuterRing={showCategoriasOuterRing}
            canRefreshUgel={canChangeRegion}
          />
        ) : (
          <div className="flex flex-col items-center justify-center py-14 px-6 bg-slate-50/70 rounded-2xl border border-slate-200 text-center">
            <p className="text-sm font-medium text-slate-600">
              No se encontró una UGEL asignada para tu perfil.
            </p>
          </div>
        )
      ) : (
        <>
          {/* Barra de búsqueda y filtros */}
          <div className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-3.5 sm:p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="relative flex-1 min-w-0">
              <MdSearch
                className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por institución educativa, nombre del director o DNI..."
                aria-label="Buscar por institución educativa, director o DNI"
                className="
                  w-full min-h-[42px] pl-10 pr-9 py-2 text-sm text-slate-800 bg-white
                  border border-slate-300 rounded-xl
                  placeholder:text-slate-400
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                "
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  aria-label="Limpiar búsqueda"
                  title="Limpiar búsqueda"
                  className="
                    absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400
                    hover:text-slate-700 hover:bg-slate-100
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer
                  "
                >
                  <MdClose className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Filtro UGEL */}
              {canChangeRegion ? (
                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                  aria-label="Filtrar por UGEL"
                  className="
                    min-h-[42px] px-3 py-2 text-sm text-slate-700 bg-white border border-slate-300 rounded-xl
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                  "
                >
                  <option value="all">Todas las UGEL</option>
                  {regiones.map((reg) => (
                    <option key={reg.id} value={String(reg.id)}>
                      UGEL {reg.region}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="inline-flex items-center min-h-[42px] px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl">
                  UGEL {regionTexto(userRegion) || userRegion || 'Asignada'}
                </span>
              )}

              {/* Filtro Nivel */}
              <select
                value={nivelFilter}
                onChange={(e) => setNivelFilter(e.target.value)}
                aria-label="Filtrar por nivel educativo"
                className="
                  min-h-[42px] px-3 py-2 text-sm text-slate-700 bg-white border border-slate-300 rounded-xl
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                "
              >
                <option value="all">Todos los niveles</option>
                {nivelInstitucion.map((n) => (
                  <option key={n.id} value={String(n.id)}>
                    {n.name.charAt(0).toUpperCase() + n.name.slice(1)}
                  </option>
                ))}
              </select>

              {/* Tamaño de página */}
              <select
                value={pageSize}
                onChange={(e) =>
                  setPageSize(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                aria-label="Cantidad de filas por página"
                className="
                  min-h-[42px] px-3 py-2 text-sm text-slate-700 bg-white border border-slate-300 rounded-xl
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                "
              >
                <option value={15}>15 por pág.</option>
                <option value={25}>25 por pág.</option>
                <option value={50}>50 por pág.</option>
                <option value="all">Mostrar todos</option>
              </select>

              {(searchTerm || nivelFilter !== 'all' || (canChangeRegion && regionFilter !== 'all')) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setNivelFilter('all');
                    if (canChangeRegion) setRegionFilter('all');
                  }}
                  className="
                    inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold
                    text-rose-600 bg-white border border-rose-200 hover:bg-rose-50
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer
                  "
                >
                  <MdRestartAlt className="w-4 h-4" />
                  <span>Limpiar</span>
                </button>
              )}
            </div>
          </div>

          {/* Tabla responsiva de colegios/directores participantes */}
          {listScope === 'ugel' ? (
            ugelRows.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-6 bg-slate-50/70 rounded-2xl border border-slate-200 text-center">
                <p className="text-sm font-medium text-slate-600">
                  No hay UGELs participantes para los filtros actuales.
                </p>
              </div>
            ) : (
              <div
                tabIndex={0}
                role="region"
                aria-label="Consolidado de participación y promedio por UGEL"
                className={`${styles.tableWrapper} focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500`}
              >
                <table className={styles.responsiveTable}>
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className={`${styles.stickyCorner} px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-left`}
                      >
                        UGEL
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right"
                      >
                        I.E. Participantes
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right"
                      >
                        Estudiantes
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right"
                      >
                        Promedio UGEL
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right"
                      >
                        Acción
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {ugelRows.map((row) => (
                      <tr
                        key={row.region}
                        onClick={() => setSelectedUgelConsolidado(row.region)}
                        className="cursor-pointer hover:bg-violet-50/60 transition-colors group"
                        title={`Clic para ver consolidado global de ${row.ugelName}`}
                      >
                        <th
                          scope="row"
                          data-label="UGEL"
                          className={`${styles.rowHeader} px-4 py-3.5 text-sm font-semibold text-slate-900 border-b border-slate-100 group-hover:text-violet-700 transition-colors`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
                            <span>{highlightText(row.ugelName, searchTerm)}</span>
                          </div>
                        </th>
                        <td
                          data-label="I.E. Participantes"
                          className="px-4 py-3.5 text-sm font-medium text-slate-700 border-b border-slate-100 text-right whitespace-nowrap"
                        >
                          {row.totalIes.toLocaleString('es-PE')}
                        </td>
                        <td
                          data-label="Estudiantes"
                          className="px-4 py-3.5 text-sm text-slate-800 font-semibold border-b border-slate-100 text-right whitespace-nowrap"
                        >
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
                            {row.totalEstudiantes.toLocaleString('es-PE')}
                          </span>
                        </td>
                        <td
                          data-label="Promedio UGEL"
                          className="px-4 py-3.5 text-sm font-bold text-slate-800 border-b border-slate-100 text-right whitespace-nowrap"
                        >
                          {row.promedio !== null ? row.promedio.toFixed(1) : '-'}
                        </td>
                        <td
                          data-label="Acción"
                          className="px-4 py-3.5 text-sm border-b border-slate-100 text-right whitespace-nowrap"
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRegionFilter(row.region);
                              setListScope('ie');
                            }}
                            className="
                              inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px]
                              rounded-lg text-xs sm:text-sm font-semibold text-slate-700 bg-white
                              border border-slate-300 hover:bg-slate-100 hover:text-slate-900
                              focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-1
                              transition-colors cursor-pointer shadow-2xs
                            "
                          >
                            <RiBuilding4Line className="w-4 h-4 text-slate-500" />
                            <span>Ver Instituciones</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )
          ) : filteredDirectores.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-6 bg-slate-50/70 rounded-2xl border border-slate-200 text-center">
              <div className="p-3 bg-slate-100 text-slate-500 rounded-full mb-3">
                <MdSearch className="w-6 h-6" />
              </div>
              <h4 className="text-base font-semibold text-slate-800">
                Sin coincidencias para los filtros actuales
              </h4>
              <p className="text-sm text-slate-600 mt-1">
                Prueba con otro término de búsqueda o restablece los filtros de UGEL y nivel.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <div
                tabIndex={0}
                role="region"
                aria-labelledby="especialista-evolucion-table-caption"
                className={`${styles.tableWrapper} focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500`}
              >
                <table className={styles.responsiveTable}>
                  <caption id="especialista-evolucion-table-caption" className="sr-only">
                    Listado de instituciones educativas y directores participantes para consultar
                    evolución de estudiantes
                  </caption>
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className={`${styles.stickyCorner} px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600`}
                      >
                        Institución Educativa
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600"
                      >
                        Director(a)
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600"
                      >
                        DNI
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600"
                      >
                        UGEL
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600"
                      >
                        Nivel
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right"
                      >
                        Estudiantes
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right"
                      >
                        Promedio
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right"
                      >
                        Acción
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedDirectores.map((dir) => {
                      const fullName =
                        `${dir.nombres || ''} ${dir.apellidos || ''}`.trim() || 'Director(a)';
                      const institucion = dir.institucion || 'Institución Educativa';
                      const ugelName = dir.region ? regionTexto(dir.region) || dir.region : '-';

                      return (
                        <tr key={dir.dniDirector} className="transition-colors">
                          <th
                            scope="row"
                            className={`${styles.rowHeader} px-4 py-3.5 text-sm text-slate-900 border-b border-slate-100`}
                          >
                            <div className="flex flex-col">
                              <span className="font-semibold text-slate-900 leading-snug">
                                {highlightText(institucion, searchTerm)}
                              </span>
                              {dir.distrito && (
                                <span className="text-xs font-normal text-slate-500 mt-0.5">
                                  {highlightText(dir.distrito, searchTerm)}
                                </span>
                              )}
                            </div>
                          </th>
                          <td className="px-4 py-3.5 text-sm text-slate-700 border-b border-slate-100">
                            {highlightText(fullName, searchTerm)}
                          </td>
                          <td className="px-4 py-3.5 text-sm font-medium text-slate-600 border-b border-slate-100 whitespace-nowrap">
                            {highlightText(dir.dniDirector, searchTerm)}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-slate-700 border-b border-slate-100 whitespace-nowrap">
                            {ugelName !== '-' ? `UGEL ${ugelName}` : '-'}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-slate-600 border-b border-slate-100">
                            {getNivelTexto(dir.nivelDeInstitucion)}
                          </td>
                          <td className="px-4 py-3.5 text-sm text-slate-800 font-semibold border-b border-slate-100 text-right whitespace-nowrap">
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
                              {dir.totalEstudiantes.toLocaleString('es-PE')}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-sm font-semibold text-slate-700 border-b border-slate-100 text-right whitespace-nowrap">
                            {dir.promedioGlobal && dir.promedioGlobal > 0
                              ? Number(dir.promedioGlobal).toFixed(1)
                              : '-'}
                          </td>
                          <td className="px-4 py-3.5 text-sm border-b border-slate-100 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => setSelectedDirectorDni(dir.dniDirector)}
                              className="
                                inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px]
                                rounded-lg text-xs sm:text-sm font-semibold text-white bg-blue-600
                                hover:bg-blue-700 active:bg-blue-800
                                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2
                                transition-colors cursor-pointer shadow-2xs
                              "
                            >
                              <MdVisibility className="w-4 h-4" />
                              <span>Ver evolución</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              {pageSize !== 'all' && totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <span className="text-xs sm:text-sm text-slate-600 font-medium">
                    Mostrando {currentPage * Number(pageSize) + 1} a{' '}
                    {Math.min((currentPage + 1) * Number(pageSize), filteredDirectores.length)} de{' '}
                    {filteredDirectores.length} instituciones participantes
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                      disabled={currentPage === 0}
                      className="
                        px-3 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold
                        border border-slate-300 bg-white text-slate-700
                        hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed
                        focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer
                      "
                    >
                      ← Anterior
                    </button>
                    <span className="text-xs sm:text-sm font-semibold text-slate-700 px-2">
                      Página {currentPage + 1} de {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                      disabled={currentPage >= totalPages - 1}
                      className="
                        px-3 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold
                        border border-slate-300 bg-white text-slate-700
                        hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed
                        focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer
                      "
                    >
                      Siguiente →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default EspecialistaEvolucionEstudiantesTab;
