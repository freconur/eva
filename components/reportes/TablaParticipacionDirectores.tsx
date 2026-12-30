import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { MdSearch, MdClose } from 'react-icons/md';
import {
  regiones,
  regionTexto,
  getAreaTexto,
  getCaracteristicasDirectivoTexto,
  nivelInstitucion
} from '@/fuctions/regiones';
import drawerStyles from './BarChartDirectores.module.css';

interface DirectorData {
  dniDirector: string;
  nombres: string;
  apellidos: string;
  institucion: string;
  region: string | number;
  totalEstudiantes: number;
  participo?: boolean;
  area?: string | number;
  caracteristicaCurricular?: string | number;
  tipoGestion?: string;
  nivelDeInstitucion?: number[] | number | string;
}

interface TablaParticipacionDirectoresProps {
  styles: any;
  directorsDetailRef: React.RefObject<HTMLDivElement>;
  selectedDirectorStatus: 'participo' | 'no_participo' | 'all' | null;
  setSelectedDirectorStatus: (status: 'participo' | 'no_participo' | 'all' | null) => void;
  selectedRegionDirector: string;
  setSelectedRegionDirector: (region: string) => void;
  selectedNivelDirector: string;
  setSelectedNivelDirector: (nivel: string) => void;
  pageSizeDirector: number | 'all';
  setPageSizeDirector: (size: number | 'all') => void;
  searchTermDirector: string;
  setSearchTermDirector: (term: string) => void;
  filteredDirectoresByStatus: DirectorData[];
  directoresStats: { participo: number; no_participo: number; total: number };
  canChangeRegion?: boolean;
}

const getNivelTexto = (nivel: any) => {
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

const TablaParticipacionDirectores: React.FC<TablaParticipacionDirectoresProps> = ({
  styles,
  directorsDetailRef,
  selectedDirectorStatus,
  setSelectedDirectorStatus,
  selectedRegionDirector,
  setSelectedRegionDirector,
  selectedNivelDirector,
  setSelectedNivelDirector,
  pageSizeDirector,
  setPageSizeDirector,
  searchTermDirector,
  setSearchTermDirector,
  filteredDirectoresByStatus,
  directoresStats,
  canChangeRegion = true,
}) => {
  const [mounted, setMounted] = useState(false);
  const [currentPage, setCurrentPage] = useState(0);

  useEffect(() => {
    setCurrentPage(0);
  }, [pageSizeDirector, selectedRegionDirector, selectedNivelDirector, searchTermDirector, selectedDirectorStatus]);

  useEffect(() => {
    setMounted(true);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedDirectorStatus) {
        setSelectedDirectorStatus(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedDirectorStatus, setSelectedDirectorStatus]);

  // Función para resaltar el texto buscado (escapando caracteres especiales de RegExp)
  const highlightText = (text: string, term: string) => {
    if (!term.trim() || !text) return text;
    const escapedTerm = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const parts = String(text).split(new RegExp(`(${escapedTerm})`, 'gi'));
    return (
      <>
        {parts.map((part, i) => 
          part.toLowerCase() === term.toLowerCase() 
            ? (
              <mark
                key={i}
                style={{
                  backgroundColor: 'var(--eva-100, #fef08a)',
                  color: 'var(--eva-900, #1e293b)',
                  textDecoration: 'underline',
                  textDecorationColor: 'var(--eva-600, #2563eb)',
                  textDecorationThickness: '2px',
                  textUnderlineOffset: '2px',
                  padding: '0 2px',
                  borderRadius: '3px',
                  fontWeight: 700,
                }}
              >
                {part}
              </mark>
            )
            : part
        )}
      </>
    );
  };

  const totalPages = pageSizeDirector === 'all' 
    ? 1 
    : Math.max(1, Math.ceil(filteredDirectoresByStatus.length / Number(pageSizeDirector)));

  const paginatedDirectores = pageSizeDirector === 'all'
    ? filteredDirectoresByStatus
    : filteredDirectoresByStatus.slice(currentPage * Number(pageSizeDirector), (currentPage + 1) * Number(pageSizeDirector));

  const renderPaginationControls = () => (
    pageSizeDirector !== 'all' && totalPages > 1 && (
      <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-slate-100">
        <span className="text-xs sm:text-sm text-slate-500 font-medium">
          Mostrando {currentPage * Number(pageSizeDirector) + 1} a {Math.min((currentPage + 1) * Number(pageSizeDirector), filteredDirectoresByStatus.length)} de {filteredDirectoresByStatus.length} directores
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setCurrentPage(p => Math.max(0, p - 1))}
            disabled={currentPage === 0}
            style={currentPage > 0 ? { backgroundColor: 'var(--eva-600, #2563eb)', borderColor: 'var(--eva-600, #2563eb)', color: '#ffffff' } : undefined}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 bg-slate-100 text-slate-400 disabled:cursor-not-allowed cursor-pointer transition-all hover:brightness-95"
          >
            ← Anterior
          </button>
          <span className="text-xs sm:text-sm text-slate-700 font-semibold px-1">
            Página {currentPage + 1} de {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setCurrentPage(p => Math.min(totalPages - 1, p + 1))}
            disabled={currentPage >= totalPages - 1}
            style={currentPage < totalPages - 1 ? { backgroundColor: 'var(--eva-600, #2563eb)', borderColor: 'var(--eva-600, #2563eb)', color: '#ffffff' } : undefined}
            className="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-200 bg-slate-100 text-slate-400 disabled:cursor-not-allowed cursor-pointer transition-all hover:brightness-95"
          >
            Siguiente →
          </button>
        </div>
      </div>
    )
  );

  const renderTableContent = () => (
    <>
      <div
        className="w-full bg-white rounded-2xl shadow-2xs overflow-x-auto"
        style={{ border: '1px solid rgba(var(--eva-200-rgb, 226, 232, 240), 0.85)' }}
      >
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr style={{ backgroundColor: 'var(--eva-50, #f8fafc)' }}>
              {['DNI', 'Director', 'Institución Educativa', 'Nivel', 'Área', 'Característica', 'UGEL / Región', 'Tipo Gestión', 'Estado'].map((col) => (
                <th
                  key={col}
                  className="px-4 py-3.5 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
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
            {filteredDirectoresByStatus.length === 0 ? (
              <tr>
                <td colSpan={9} className="text-center py-12 px-4 text-sm text-slate-400">
                  No se encontraron directores que coincidan con la búsqueda o filtros.
                </td>
              </tr>
            ) : (
              paginatedDirectores.map((dir, idx) => {
                const isParticipante = !!dir.participo || (dir.totalEstudiantes > 0);
                const nivelTxt = getNivelTexto(dir.nivelDeInstitucion);
                const caractTxt = getCaracteristicasDirectivoTexto(dir.caracteristicaCurricular);
                return (
                  <tr
                    key={dir.dniDirector || idx}
                    className="transition-colors hover:bg-[rgba(var(--eva-50-rgb,248,250,252),0.75)]"
                  >
                    <td className="px-4 py-3.5 border-b border-slate-100">
                      <span
                        className="inline-block font-mono text-xs font-medium px-2.5 py-1 rounded-lg whitespace-nowrap"
                        style={{
                          backgroundColor: 'var(--eva-50, #f1f5f9)',
                          color: 'var(--eva-800, #64748b)',
                          border: '1px solid var(--eva-200, #e2e8f0)',
                        }}
                      >
                        {highlightText(dir.dniDirector || '', searchTermDirector)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 border-b border-slate-100 text-sm font-bold text-slate-800">
                      {highlightText(`${dir.nombres || ''} ${dir.apellidos || ''}`.toUpperCase(), searchTermDirector)}
                    </td>
                    <td className="px-4 py-3.5 border-b border-slate-100 text-sm text-slate-700 font-medium">
                      {highlightText((dir.institucion || '').toUpperCase(), searchTermDirector)}
                    </td>
                    <td className="px-4 py-3.5 border-b border-slate-100">
                      {nivelTxt !== '-' ? (
                        <span className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap">
                          {nivelTxt}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 border-b border-slate-100 text-xs font-medium text-slate-600">
                      {getAreaTexto(dir.area) || '-'}
                    </td>
                    <td className="px-4 py-3.5 border-b border-slate-100">
                      {caractTxt ? (
                        <span
                          className="inline-block px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap border"
                          style={{
                            backgroundColor: 'var(--eva-100, #eff6ff)',
                            color: 'var(--eva-700, #2563eb)',
                            borderColor: 'var(--eva-200, #dbeafe)',
                          }}
                        >
                          {caractTxt}
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 border-b border-slate-100 text-xs font-semibold text-slate-700 whitespace-nowrap">
                      UGEL {regionTexto(dir.region) || '-'}
                    </td>
                    <td className="px-4 py-3.5 border-b border-slate-100 text-xs font-medium text-slate-600">
                      {dir.tipoGestion ? dir.tipoGestion.charAt(0).toUpperCase() + dir.tipoGestion.slice(1) : '-'}
                    </td>
                    <td className="px-4 py-3.5 border-b border-slate-100">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold border whitespace-nowrap ${
                          isParticipante
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {isParticipante ? 'Participó' : 'Pendiente'}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
      {renderPaginationControls()}
    </>
  );

  return (
    <div ref={directorsDetailRef}>
      {/* FULLSCREEN DRAWER MODAL */}
      {selectedDirectorStatus && mounted && typeof window !== 'undefined' && createPortal(
        <>
          <div className={drawerStyles.drawerBackdrop} onClick={() => setSelectedDirectorStatus(null)} />
          <div
            className={drawerStyles.drawer}
            role="dialog"
            aria-modal="true"
            aria-label="Reporte de Participación de Directores"
          >
            <div className={drawerStyles.drawerHeader}>
              <div>
                <h2 className={drawerStyles.drawerTitle}>
                  {selectedDirectorStatus === 'participo' ? 'Directores que Participaron' : 
                   selectedDirectorStatus === 'no_participo' ? 'Directores que No Participaron (Omisos)' : 
                   'Reporte de Participación de Directores'}
                </h2>
                <p className={drawerStyles.drawerSubtitle}>
                  {selectedRegionDirector !== 'all' && <strong>UGEL {regionTexto(selectedRegionDirector)} | </strong>}
                  Participaron: <strong style={{ color: '#10b981' }}>{directoresStats.participo}</strong> | 
                  No Participaron: <strong style={{ color: '#ef4444' }}>{directoresStats.no_participo}</strong> | 
                  Total: <strong>{directoresStats.total}</strong>
                </p>
              </div>
              <button
                type="button"
                className={drawerStyles.drawerClose}
                onClick={() => setSelectedDirectorStatus(null)}
                aria-label="Cerrar panel de participación de directores"
              >
                <MdClose size={24} aria-hidden="true" /> Cerrar
              </button>
            </div>

            <div className={drawerStyles.drawerBody} style={{ padding: '24px 32px', overflowY: 'auto', flex: 1 }}>
              <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', marginBottom: '1.5rem', alignItems: 'center' }}>
                <div className={drawerStyles.drawerSearchGroup} style={{ flex: 1, minWidth: '280px' }}>
                  <MdSearch style={{ color: '#64748b', fontSize: '1.2rem', marginLeft: '12px' }} />
                  <input 
                    type="text" 
                    placeholder="Buscar DNI, Nombre o Institución Educativa..." 
                    className={drawerStyles.drawerSearchInput}
                    value={searchTermDirector}
                    onChange={(e) => setSearchTermDirector(e.target.value)}
                  />
                </div>

                <div className={drawerStyles.drawerFilterGroup}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#475569' }}>Nivel:</span>
                  <select 
                    className={drawerStyles.drawerRowsPerPageSelect}
                    value={selectedNivelDirector}
                    onChange={(e) => setSelectedNivelDirector(e.target.value)}
                    style={{ minWidth: '150px' }}
                  >
                    <option value="all">Todos los Niveles</option>
                    {nivelInstitucion.map((n) => (
                      <option key={n.id} value={n.id}>
                        {n.name.charAt(0).toUpperCase() + n.name.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className={drawerStyles.drawerFilterGroup}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#475569' }}>UGEL:</span>
                  <select 
                    className={drawerStyles.drawerRowsPerPageSelect}
                    value={selectedRegionDirector}
                    disabled={!canChangeRegion}
                    onChange={(e) => {
                      if (!canChangeRegion) return;
                      setSelectedRegionDirector(e.target.value);
                    }}
                    style={{
                      minWidth: '160px',
                      cursor: !canChangeRegion ? 'not-allowed' : 'pointer',
                      opacity: !canChangeRegion ? 0.85 : 1
                    }}
                    aria-label="Filtrar por UGEL"
                  >
                    {canChangeRegion && <option value="all">Todas las UGEL</option>}
                    {regiones
                      .filter(r => canChangeRegion ? true : String(r.id) === String(selectedRegionDirector))
                      .map(r => (
                        <option key={r.id} value={r.id}>UGEL {r.region}</option>
                      ))}
                  </select>
                </div>

                <div className={drawerStyles.drawerFilterGroup}>
                  <span style={{ fontSize: '0.9rem', fontWeight: 600, color: '#475569' }}>Filas:</span>
                  <select 
                    className={drawerStyles.drawerRowsPerPageSelect}
                    value={pageSizeDirector}
                    onChange={(e) => setPageSizeDirector(e.target.value === 'all' ? 'all' : Number(e.target.value))}
                  >
                    <option value={25}>25 registros</option>
                    <option value={50}>50 registros</option>
                    <option value={100}>100 registros</option>
                    <option value={200}>200 registros</option>
                    <option value="all">Mostrar Todos</option>
                  </select>
                </div>
              </div>

              {renderTableContent()}
            </div>
          </div>
        </>,
        document.body
      )}

      {/* VISTA TRADICIONAL EN PÁGINA (Al fondo si no hay modal activo) */}
      {!selectedDirectorStatus && selectedRegionDirector !== 'all' && (
        <div className={styles.detailCard} style={{ marginTop: '2rem' }}>
          <div className={styles.detailHeader}>
            <div className={styles.detailTitleWrapper}>
              <h3 className={styles.detailTitle}>Reporte de Participación de Directores</h3>
              <span className={styles.detailSubtitle}>
                {selectedRegionDirector !== 'all' && <strong style={{ color: '#1e293b' }}>UGEL {regionTexto(selectedRegionDirector)} | </strong>}
                Participaron: <strong style={{ color: '#10b981' }}>{directoresStats.participo}</strong> | 
                No Participaron: <strong style={{ color: '#ef4444' }}>{directoresStats.no_participo}</strong> | 
                Total: <strong>{directoresStats.total}</strong>
              </span>
            </div>
          </div>
          {renderTableContent()}
        </div>
      )}
    </div>
  );
};

export default TablaParticipacionDirectores;
