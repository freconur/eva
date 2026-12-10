import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useGestionEstrategicaConfig } from '@/features/hooks/useGestionEstrategicaConfig';
import { GestionEstrategicaView } from '@/components/gestion-estrategica/GestionEstrategicaView';
import {
  RiCompass3Line,
  RiLoader4Line,
  RiInformationLine,
  RiArrowRightLine,
} from 'react-icons/ri';

export const AdminGestionEstrategica: React.FC = () => {
  const {
    campanas,
    campanasVisiblesDirector,
    loading,
    isSaving,
    toggleCampanaDirector,
  } = useGestionEstrategicaConfig();

  const visibleSet = new Set(campanasVisiblesDirector);
  const activeCount = campanas.filter((c) => visibleSet.has(c.id)).length;

  return (
    <>
      <Head>
        <title>Gestión Estratégica | EVA</title>
      </Head>

      <div className="space-y-8">
        {/* Vista base de indicadores y accesos del Admin */}
        <GestionEstrategicaView role="admin" />

        {/* Herramienta de Gestión: Campañas visibles en Matriz FODA (Rol Director) */}
        <section
          aria-label="Configuración de campañas para Matriz FODA"
          className="px-4 sm:px-6 max-w-7xl mx-auto pb-12"
        >
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                  <RiCompass3Line className="text-2xl" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-lg font-extrabold text-slate-800">
                      Campañas Visibles en Matriz FODA (Director)
                    </h2>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                        activeCount > 0
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          activeCount > 0 ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                        }`}
                      />
                      {activeCount} de {campanas.length} activas
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Habilita qué campañas pueden consultar los Directores en su Matriz FODA. Se tomará automáticamente la última evaluación de la etapa configurada.
                  </p>
                </div>
              </div>

              <Link
                prefetch={false}
                href="/admin/matriz-resultados"
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 bg-teal-50 hover:bg-teal-100 px-3.5 py-2 rounded-xl border border-teal-200/80 transition-colors inline-flex items-center gap-1.5 shrink-0"
              >
                Administrar Campañas en Matriz <RiArrowRightLine />
              </Link>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="p-3.5 rounded-2xl bg-teal-50/60 border border-teal-200/70 flex items-start gap-2.5 text-xs text-teal-900">
                <RiInformationLine className="text-base text-teal-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Los cambios se guardan inmediatamente. Solo las campañas marcadas como <strong>Visible para Director</strong> aparecerán en el selector de <code>/directores/gestion-estrategica</code>.
                </p>
              </div>

              {loading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-slate-500 text-sm">
                  <RiLoader4Line className="animate-spin text-lg text-teal-600" />
                  <span>Cargando campañas configuradas...</span>
                </div>
              ) : campanas.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  No hay campañas registradas en Matriz de Resultados.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {campanas.map((camp) => {
                    const isEnabled = visibleSet.has(camp.id);
                    const gradosCount = Object.keys(camp.grados || {}).length;

                    return (
                      <label
                        key={camp.id}
                        className={`p-4 rounded-2xl border flex items-center justify-between gap-4 cursor-pointer transition-all ${
                          isEnabled
                            ? 'bg-teal-50/40 border-teal-300 shadow-xs'
                            : 'bg-white border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-bold text-slate-800">
                              {camp.nombre}
                            </span>
                            {camp.isDefault && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                Principal
                              </span>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                isEnabled
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-500 border-slate-200'
                              }`}
                            >
                              {isEnabled ? 'VISIBLE PARA DIRECTOR' : 'OCULTA'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-1">
                            {gradosCount}{' '}
                            {gradosCount === 1
                              ? 'grado/área configurado'
                              : 'grados/áreas configurados'}
                          </p>
                        </div>

                        <span className="relative inline-flex items-center shrink-0">
                          <input
                            type="checkbox"
                            role="switch"
                            aria-checked={isEnabled}
                            disabled={isSaving}
                            checked={isEnabled}
                            onChange={(e) => toggleCampanaDirector(camp.id, e.target.checked)}
                            className="sr-only peer"
                          />
                          <span
                            aria-hidden="true"
                            className={`w-11 h-6 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-teal-500 peer-focus-visible:ring-offset-2 transition-colors duration-150 ${
                              isEnabled ? 'bg-teal-600' : 'bg-slate-300'
                            }`}
                          />
                          <span
                            aria-hidden="true"
                            className={`absolute left-0.5 top-0.5 w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                              isEnabled ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </>
  );
};
