import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { MdClose, MdPerson } from 'react-icons/md';
import {
  RiCalendarLine,
  RiFileList3Line,
  RiTeamLine,
  RiTimeLine,
} from 'react-icons/ri';
import {
  formatAuditDateTime,
  resolveHitoDisplayMeta,
} from '@/components/gestion-estrategica/ugelGovernanceUtils';
import { getHitoStageColorTheme } from '@/components/gestion-estrategica/gestionEstrategicaPalettes';

export interface DocenteIngresoPrimerGradoSubmission {
  docId: string;
  dniDocente: string;
  autorNombre: string;
  fechaIso?: string;
  secciones: string[];
  metas: Record<number, { cantidad?: string; porcentaje?: string }>;
}

export interface DetalleIngresoPrimerGradoModalProps {
  isOpen: boolean;
  onClose: () => void;
  areaNombre: string;
  targetYear: number;
  hitoColumns: Array<{ index: number; nombre: string; mesLabel?: string }>;
  submissions: DocenteIngresoPrimerGradoSubmission[];
  seccionesDelGrado: string[];
}

export const DetalleIngresoPrimerGradoModal: React.FC<
  DetalleIngresoPrimerGradoModalProps
> = ({
  isOpen,
  onClose,
  areaNombre,
  targetYear,
  hitoColumns,
  submissions,
  seccionesDelGrado,
}) => {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const hitos = useMemo(
    () =>
      hitoColumns.length > 0 ? hitoColumns : [{ index: 0, nombre: 'Hito' }],
    [hitoColumns]
  );

  // Construir filas ordenadas por sección: primero las enviadas y luego las pendientes del grado
  const { orderedRows, submittedSectionsCount, totalSectionsCount, totalsByHito } =
    useMemo(() => {
      const coveredSections = new Set<string>();
      submissions.forEach((sub) => {
        sub.secciones.forEach((sec) => coveredSections.add(sec));
      });

      const pendingSections = seccionesDelGrado
        .filter((sec) => !coveredSections.has(sec))
        .sort((a, b) => a.localeCompare(b, 'es'));

      const totals: Record<
        number,
        { sumN: number; hasN: boolean; pctValues: number[] }
      > = {};
      hitos.forEach((h) => {
        totals[h.index] = { sumN: 0, hasN: false, pctValues: [] };
      });

      submissions.forEach((sub) => {
        hitos.forEach((h) => {
          const m = sub.metas[h.index];
          const rawN = (m?.cantidad ?? '').trim();
          if (rawN !== '') {
            const numN = Number(rawN);
            if (Number.isFinite(numN)) {
              totals[h.index].sumN += numN;
              totals[h.index].hasN = true;
            }
          }
          const rawPct = (m?.porcentaje ?? '').replace(/%/g, '').trim();
          if (rawPct !== '') {
            const numPct = Number(rawPct);
            if (Number.isFinite(numPct)) {
              totals[h.index].pctValues.push(numPct);
            }
          }
        });
      });

      const sortedSubs = [...submissions].sort((a, b) => {
        const secA = a.secciones[0] || '\uffff';
        const secB = b.secciones[0] || '\uffff';
        const secCmp = secA.localeCompare(secB, 'es');
        if (secCmp !== 0) return secCmp;
        return a.autorNombre.localeCompare(b.autorNombre, 'es');
      });

      const rows: Array<
        | { kind: 'submitted'; submission: DocenteIngresoPrimerGradoSubmission }
        | { kind: 'pending'; seccion: string }
      > = [
        ...sortedSubs.map((submission) => ({
          kind: 'submitted' as const,
          submission,
        })),
        ...pendingSections.map((seccion) => ({
          kind: 'pending' as const,
          seccion,
        })),
      ];

      return {
        orderedRows: rows,
        submittedSectionsCount: coveredSections.size,
        totalSectionsCount: Math.max(seccionesDelGrado.length, coveredSections.size),
        totalsByHito: totals,
      };
    }, [submissions, seccionesDelGrado, hitos]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="detalle-ingreso-1-title"
      className="fixed inset-0 z-[56000] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-5xl max-h-[88vh] flex flex-col rounded-3xl bg-white border border-slate-200 shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-gradient-to-r from-teal-700 to-cyan-700 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
              <RiTeamLine className="text-xl" />
            </div>
            <div className="min-w-0">
              <h2
                id="detalle-ingreso-1-title"
                className="text-base sm:text-lg font-extrabold tracking-tight"
              >
                Proyecciones {targetYear} (1°) por sección — {areaNombre}
              </h2>
              <p className="text-xs text-teal-50/90 mt-0.5">
                {submissions.length}{' '}
                {submissions.length === 1 ? 'docente envió' : 'docentes enviaron'} su
                versión definitiva
                {totalSectionsCount > 0
                  ? ` (${submittedSectionsCount} de ${totalSectionsCount} secciones)`
                  : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle de proyecciones 2027 (1°)"
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white cursor-pointer"
          >
            <MdClose className="text-xl" />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-4 sm:p-6">
          {submissions.length === 0 && seccionesDelGrado.length === 0 ? (
            <div className="py-12 px-6 text-center rounded-2xl border border-dashed border-slate-300 bg-slate-50/70">
              <div className="w-12 h-12 rounded-full bg-slate-100 text-slate-500 flex items-center justify-center mx-auto mb-3">
                <RiFileList3Line className="text-2xl" />
              </div>
              <h3 className="text-base font-bold text-slate-800">
                Aún no hay proyecciones enviadas para {targetYear} (1°)
              </h3>
              <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-md mx-auto">
                Cuando tus docentes envíen su versión definitiva con datos en {targetYear} (1°),
                aparecerán aquí automáticamente en solo lectura.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {submissions.length === 0 && (
                <div className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900">
                  Ningún docente ha enviado todavía una versión definitiva con datos para{' '}
                  <strong>{targetYear} (1°)</strong> en {areaNombre}.
                </div>
              )}

              <div className="rounded-2xl border border-slate-200 overflow-x-auto bg-white shadow-xs">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-100 border-b border-slate-200 text-xs font-extrabold uppercase tracking-wider text-slate-700">
                      <th
                        rowSpan={2}
                        className="px-3 py-2.5 border-r border-slate-200 text-center w-24"
                      >
                        Sección
                      </th>
                      <th
                        rowSpan={2}
                        className="px-3.5 py-2.5 border-r border-slate-200 min-w-[200px]"
                      >
                        Docente
                      </th>
                      {hitos.map((hito, hitoIdx) => {
                        const { acronym, fullTitle } = resolveHitoDisplayMeta(
                          hito,
                          hitos,
                          hitoIdx
                        );
                        const stageTheme = getHitoStageColorTheme(hitoIdx);
                        return (
                          <th
                            key={`modal-hito-${hito.index}`}
                            colSpan={2}
                            title={fullTitle}
                            className={`px-2 py-1.5 border-r border-b border-slate-200 last:border-r-0 text-center ${stageTheme.headerClass}`}
                          >
                            <div>{acronym}</div>
                            {hito.mesLabel && (
                              <div
                                className={`text-xs font-semibold ${stageTheme.mesTextClass}`}
                              >
                                {hito.mesLabel}
                              </div>
                            )}
                          </th>
                        );
                      })}
                    </tr>
                    <tr className="border-b border-slate-200 text-xs font-extrabold">
                      {hitos.map((hito, hitoIdx) => {
                        const stageTheme = getHitoStageColorTheme(hitoIdx);
                        return (
                          <React.Fragment key={`modal-hito-sub-${hito.index}`}>
                            <th
                              className={`px-2 py-1 border-r border-slate-200 text-center w-14 ${stageTheme.subHeaderClass}`}
                            >
                              N°
                            </th>
                            <th
                              className={`px-2 py-1 border-r border-slate-200 last:border-r-0 text-center w-14 ${stageTheme.subHeaderClass}`}
                            >
                              %
                            </th>
                          </React.Fragment>
                        );
                      })}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {orderedRows.map((item) => {
                      if (item.kind === 'pending') {
                        return (
                          <tr
                            key={`pending-${item.seccion}`}
                            className="bg-slate-50/60 text-slate-500"
                          >
                            <td className="px-3 py-3 border-r border-slate-200 text-center font-bold text-slate-700">
                              {item.seccion}
                            </td>
                            <td className="px-3.5 py-3 border-r border-slate-200">
                              <span className="inline-flex items-center gap-1.5 text-xs italic text-slate-500">
                                <RiTimeLine className="text-sm text-slate-400" />
                                <span>Pendiente de envío</span>
                              </span>
                            </td>
                            {hitos.map((hito) => (
                              <React.Fragment key={`pend-${item.seccion}-${hito.index}`}>
                                <td className="px-2 py-3 border-r border-slate-200 text-center text-slate-400">
                                  —
                                </td>
                                <td className="px-2 py-3 border-r border-slate-200 last:border-r-0 text-center text-slate-400">
                                  —
                                </td>
                              </React.Fragment>
                            ))}
                          </tr>
                        );
                      }

                      const sub = item.submission;
                      const secText =
                        sub.secciones.length > 0 ? sub.secciones.join(', ') : '—';
                      return (
                        <tr
                          key={sub.docId}
                          className="hover:bg-teal-50/30 transition-colors"
                        >
                          <td className="px-3 py-3 border-r border-slate-200 text-center font-extrabold text-slate-900">
                            {secText}
                          </td>
                          <td className="px-3.5 py-3 border-r border-slate-200">
                            <div className="flex items-start gap-2">
                              <MdPerson className="text-base text-teal-600 shrink-0 mt-0.5" />
                              <div className="min-w-0">
                                <div className="font-bold text-slate-900">
                                  {sub.autorNombre}
                                </div>
                                <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2">
                                  <span>DNI {sub.dniDocente || '—'}</span>
                                  {sub.fechaIso && (
                                    <span className="inline-flex items-center gap-1">
                                      <RiCalendarLine className="text-slate-400" />
                                      <span>{formatAuditDateTime(sub.fechaIso)}</span>
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                          {hitos.map((hito, hitoIdx) => {
                            const m = sub.metas[hito.index];
                            const stageTheme = getHitoStageColorTheme(hitoIdx);
                            const qty = (m?.cantidad ?? '').trim();
                            const pct = (m?.porcentaje ?? '').replace(/%/g, '').trim();
                            return (
                              <React.Fragment key={`${sub.docId}-${hito.index}`}>
                                <td
                                  className={`px-2 py-3 border-r border-slate-200 text-center font-extrabold text-slate-900 ${stageTheme.bodyTintClass}`}
                                >
                                  {qty !== '' ? qty : '—'}
                                </td>
                                <td
                                  className={`px-2 py-3 border-r border-slate-200 last:border-r-0 text-center font-bold text-slate-700 ${stageTheme.bodyTintClass}`}
                                >
                                  {pct !== '' ? `${pct}%` : '—'}
                                </td>
                              </React.Fragment>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                  {submissions.length > 0 && (
                    <tfoot>
                      <tr className="bg-teal-50/70 border-t-2 border-teal-200 text-xs font-extrabold text-teal-950">
                        <td
                          colSpan={2}
                          className="px-3.5 py-2.5 border-r border-slate-200 text-right"
                        >
                          Total N° / Promedio % (enviados)
                        </td>
                        {hitos.map((hito) => {
                          const t = totalsByHito[hito.index];
                          const avgPct =
                            t.pctValues.length > 0
                              ? Math.round(
                                  t.pctValues.reduce((a, b) => a + b, 0) /
                                    t.pctValues.length
                                )
                              : null;
                          return (
                            <React.Fragment key={`tot-${hito.index}`}>
                              <td className="px-2 py-2.5 border-r border-slate-200 text-center">
                                {t.hasN ? t.sumN : '—'}
                              </td>
                              <td className="px-2 py-2.5 border-r border-slate-200 last:border-r-0 text-center">
                                {avgPct !== null ? `${avgPct}%` : '—'}
                              </td>
                            </React.Fragment>
                          );
                        })}
                      </tr>
                    </tfoot>
                  )}
                </table>
              </div>
            </div>
          )}
        </div>

        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] px-5 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-sm font-bold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 cursor-pointer"
          >
            Cerrar
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};

export default DetalleIngresoPrimerGradoModal;
