import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import PrivateRoutesAdmin from '@/components/layouts/PrivateRoutesAdmin';
import {
  RiArrowLeftLine,
  RiRefreshLine,
  RiSave2Line,
  RiShieldUserLine,
} from 'react-icons/ri';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { toast } from 'react-toastify';

const DEFAULT_ACCIONES_DIRECTOR = {
  exportarGrillaPdf: true,
  exportarExcel: true,
  generarPdfPreguntas: true,
};

const DEFAULT_ACCIONES_ESPECIALISTA = {
  exportarEstudiantes: true,
  exportarExcel: true,
};

const DEFAULT_ACCIONES_DOCENTE = {
  exportarGrillaPdf: true,
  exportarExcel: true,
  generarPdfPreguntas: true,
  actualizarRespuestas: false,
  verAlternativasMatriz: false,
  verRespuestaCorrecta: false,
};

const PermisosReportesPage = () => {
  const [accionesDirector, setAccionesDirector] = useState(DEFAULT_ACCIONES_DIRECTOR);
  const [accionesEspecialista, setAccionesEspecialista] = useState(DEFAULT_ACCIONES_ESPECIALISTA);
  const [accionesDocente, setAccionesDocente] = useState(DEFAULT_ACCIONES_DOCENTE);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const fetchPermisos = async () => {
      try {
        const docRef = doc(db, 'configuracion', 'branding');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();

          if (data.accionesDirector) {
            setAccionesDirector({
              exportarGrillaPdf: data.accionesDirector.exportarGrillaPdf !== false,
              exportarExcel: data.accionesDirector.exportarExcel !== false,
              generarPdfPreguntas: data.accionesDirector.generarPdfPreguntas !== false,
            });
          }
          if (data.accionesEspecialista) {
            setAccionesEspecialista({
              exportarEstudiantes: data.accionesEspecialista.exportarEstudiantes !== false,
              exportarExcel: data.accionesEspecialista.exportarExcel !== false,
            });
          }
          if (data.accionesDocente) {
            setAccionesDocente({
              exportarGrillaPdf: data.accionesDocente.exportarGrillaPdf !== false,
              exportarExcel: data.accionesDocente.exportarExcel !== false,
              generarPdfPreguntas: data.accionesDocente.generarPdfPreguntas !== false,
              actualizarRespuestas: Boolean(data.accionesDocente.actualizarRespuestas),
              verAlternativasMatriz: Boolean(data.accionesDocente.verAlternativasMatriz),
              verRespuestaCorrecta: Boolean(data.accionesDocente.verRespuestaCorrecta),
            });
          }
        }
      } catch (error) {
        console.error('Error al obtener permisos de reportes:', error);
        toast.error('No se pudieron cargar los permisos de reportes');
      } finally {
        setLoading(false);
      }
    };

    fetchPermisos();
  }, []);

  const persistAccionesDocente = async (
    nextAcciones: typeof accionesDocente,
    prevAcciones: typeof accionesDocente,
    labelNombre: string,
    habilitado: boolean
  ) => {
    try {
      const docRef = doc(db, 'configuracion', 'branding');
      await setDoc(
        docRef,
        {
          accionesDocente: nextAcciones,
          ultimaActualizacion: new Date(),
        },
        { merge: true }
      );
      toast.success(
        `${labelNombre} ${habilitado ? 'habilitado' : 'desactivado'} para docentes`
      );
    } catch (error) {
      console.error('Error al actualizar permisos de docente:', error);
      setAccionesDocente(prevAcciones);
      toast.error('No se pudo guardar el permiso en Firestore');
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const docRef = doc(db, 'configuracion', 'branding');
      await setDoc(
        docRef,
        {
          accionesDirector,
          accionesEspecialista,
          accionesDocente,
          ultimaActualizacion: new Date(),
        },
        { merge: true }
      );
      toast.success('¡Permisos de reportes guardados exitosamente!');
    } catch (error) {
      console.error('Error al guardar permisos de reportes:', error);
      toast.error('Ocurrió un error al guardar los permisos');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (
      window.confirm(
        '¿Está seguro de que desea restablecer los permisos de reportes a sus valores predeterminados?'
      )
    ) {
      setAccionesDirector(DEFAULT_ACCIONES_DIRECTOR);
      setAccionesEspecialista(DEFAULT_ACCIONES_ESPECIALISTA);
      setAccionesDocente(DEFAULT_ACCIONES_DOCENTE);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-12 h-12 border-4 border-amber-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 max-w-6xl mx-auto min-h-screen">
      <div className="mb-6">
        <Link
          prefetch={false}
          href="/admin/configuracion"
          className="text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors inline-flex items-center gap-1"
        >
          <RiArrowLeftLine /> Volver a Configuración
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <RiShieldUserLine className="text-2xl" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">
              Permisos de Reportes (Acciones)
            </h1>
            <p className="text-slate-500 text-sm">
              Configura globalmente qué opciones de exportación, descarga y edición pueden utilizar Directores, Especialistas y Docentes.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-sm transition-all inline-flex items-center justify-center gap-2 active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-slate-400"
          >
            <RiRefreshLine /> Restablecer
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="min-h-[42px] px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all inline-flex items-center justify-center gap-2 shadow-sm hover:shadow active:scale-95 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 focus-visible:ring-offset-2"
          >
            {saving ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <RiSave2Line /> Guardar Permisos
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
        <div className="space-y-6">
          {/* Acciones para el Director */}
          <section className="p-5 sm:p-6 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            <h2 className="text-xs font-extrabold text-violet-700 uppercase tracking-wider mb-4">
              Acciones en Reporte de Director
            </h2>

            <div className="divide-y divide-slate-100">
              <label className="flex items-center gap-3 py-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={accionesDirector.exportarGrillaPdf}
                  onChange={(e) =>
                    setAccionesDirector((prev) => ({
                      ...prev,
                      exportarGrillaPdf: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-violet-600 rounded focus:ring-violet-500"
                />
                <div>
                  <span className="block text-sm font-bold text-slate-700">
                    Exportar Grilla PDF
                  </span>
                  <span className="block text-xs text-slate-500">
                    Reporte tabular con grilla de resultados por estudiante
                  </span>
                </div>
              </label>

              <label className="flex items-center gap-3 py-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={accionesDirector.exportarExcel}
                  onChange={(e) =>
                    setAccionesDirector((prev) => ({
                      ...prev,
                      exportarExcel: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-violet-600 rounded focus:ring-violet-500"
                />
                <div>
                  <span className="block text-sm font-bold text-slate-700">
                    Exportar a Excel
                  </span>
                  <span className="block text-xs text-slate-500">
                    Descarga de datos crudos filtrados para análisis
                  </span>
                </div>
              </label>

              <label className="flex items-center gap-3 py-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={accionesDirector.generarPdfPreguntas}
                  onChange={(e) =>
                    setAccionesDirector((prev) => ({
                      ...prev,
                      generarPdfPreguntas: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-violet-600 rounded focus:ring-violet-500"
                />
                <div>
                  <span className="block text-sm font-bold text-slate-700">
                    Generar PDF Preguntas
                  </span>
                  <span className="block text-xs text-slate-500">
                    Reporte gráfico detallado por cada pregunta del examen
                  </span>
                </div>
              </label>
            </div>
          </section>

          {/* Acciones para el Especialista */}
          <section className="p-5 sm:p-6 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            <h2 className="text-xs font-extrabold text-blue-700 uppercase tracking-wider mb-4">
              Acciones en Reporte de Especialista
            </h2>

            <div className="divide-y divide-slate-100">
              <label className="flex items-center gap-3 py-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={accionesEspecialista.exportarEstudiantes}
                  onChange={(e) =>
                    setAccionesEspecialista((prev) => ({
                      ...prev,
                      exportarEstudiantes: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="block text-sm font-bold text-slate-700">
                    Exportar Estudiantes
                  </span>
                  <span className="block text-xs text-slate-500">
                    Descarga del padrón detallado de estudiantes
                  </span>
                </div>
              </label>

              <label className="flex items-center gap-3 py-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={accionesEspecialista.exportarExcel}
                  onChange={(e) =>
                    setAccionesEspecialista((prev) => ({
                      ...prev,
                      exportarExcel: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 text-blue-600 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="block text-sm font-bold text-slate-700">
                    Exportar Excel
                  </span>
                  <span className="block text-xs text-slate-500">
                    Descarga del reporte consolidado general en Excel
                  </span>
                </div>
              </label>
            </div>
          </section>
        </div>

        {/* Acciones para el Docente */}
        <section className="p-5 sm:p-6 bg-white border border-slate-200/80 rounded-2xl shadow-sm">
          <h2 className="text-xs font-extrabold text-emerald-700 uppercase tracking-wider mb-4">
            Acciones en Reporte de Docente
          </h2>

          <div className="divide-y divide-slate-100">
            <label className="flex items-center gap-3 py-3 cursor-pointer">
              <input
                type="checkbox"
                checked={accionesDocente.exportarGrillaPdf}
                onChange={(e) =>
                  setAccionesDocente((prev) => ({
                    ...prev,
                    exportarGrillaPdf: e.target.checked,
                  }))
                }
                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
              />
              <div>
                <span className="block text-sm font-bold text-slate-700">
                  Exportar Grilla PDF
                </span>
                <span className="block text-xs text-slate-500">
                  Reporte tabular con grilla de resultados por estudiante
                </span>
              </div>
            </label>

            <label className="flex items-center gap-3 py-3 cursor-pointer">
              <input
                type="checkbox"
                checked={accionesDocente.exportarExcel}
                onChange={(e) =>
                  setAccionesDocente((prev) => ({
                    ...prev,
                    exportarExcel: e.target.checked,
                  }))
                }
                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
              />
              <div>
                <span className="block text-sm font-bold text-slate-700">
                  Exportar a Excel
                </span>
                <span className="block text-xs text-slate-500">
                  Descarga de datos crudos filtrados de la sección
                </span>
              </div>
            </label>

            <label className="flex items-center gap-3 py-3 cursor-pointer">
              <input
                type="checkbox"
                checked={accionesDocente.generarPdfPreguntas}
                onChange={(e) =>
                  setAccionesDocente((prev) => ({
                    ...prev,
                    generarPdfPreguntas: e.target.checked,
                  }))
                }
                className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500"
              />
              <div>
                <span className="block text-sm font-bold text-slate-700">
                  Generar PDF Preguntas
                </span>
                <span className="block text-xs text-slate-500">
                  Reporte gráfico detallado por cada pregunta del examen
                </span>
              </div>
            </label>
          </div>

          <div className="space-y-3 mt-4 pt-4 border-t border-slate-100">
            <label className="flex items-start gap-3 py-3 px-3.5 cursor-pointer bg-amber-50/60 rounded-xl border border-amber-200/80 hover:bg-amber-50 transition-colors">
              <input
                type="checkbox"
                checked={Boolean(accionesDocente.actualizarRespuestas)}
                onChange={(e) =>
                  setAccionesDocente((prev) => ({
                    ...prev,
                    actualizarRespuestas: e.target.checked,
                  }))
                }
                className="w-4 h-4 text-amber-600 rounded focus:ring-amber-500 mt-0.5"
              />
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="block text-sm font-bold text-slate-800">
                    Actualizar Respuestas de Estudiantes
                  </span>
                  {accionesDocente.actualizarRespuestas ? (
                    <span className="px-2 py-0.5 text-xs font-bold text-emerald-700 bg-emerald-100 rounded-full border border-emerald-300">
                      HABILITADO
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-xs font-bold text-slate-500 bg-slate-100 rounded-full border border-slate-200">
                      BLOQUEADO
                    </span>
                  )}
                </div>
                <span className="block text-xs text-slate-600 mt-1 leading-relaxed">
                  Permite a los docentes hacer clic sobre el nombre del estudiante para rectificar y guardar respuestas (funciona incluso en evaluaciones cerradas). Si está apagado, la edición queda 100% bloqueada.
                </span>
              </div>
            </label>

            <label className="flex items-start justify-between gap-3 py-3 px-3.5 cursor-pointer bg-blue-50/50 rounded-xl border border-blue-200/80 hover:bg-blue-50 transition-colors">
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="block text-sm font-bold text-slate-800">
                    Ver Alternativas Marcadas en la Matriz
                  </span>
                  {accionesDocente.verAlternativasMatriz ? (
                    <span className="px-2 py-0.5 text-xs font-bold text-emerald-700 bg-emerald-100 rounded-full border border-emerald-300">
                      HABILITADO
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-xs font-bold text-slate-500 bg-slate-100 rounded-full border border-slate-200">
                      BLOQUEADO
                    </span>
                  )}
                </div>
                <span className="block text-xs text-slate-600 mt-1 leading-relaxed">
                  Habilita el switch y muestra la alternativa elegida por cada estudiante (A, B, C...) dentro de la grilla de Primaria y Secundaria.
                </span>
              </div>
              <span className="relative inline-flex items-center shrink-0 mt-0.5">
                <input
                  type="checkbox"
                  role="switch"
                  aria-checked={Boolean(accionesDocente.verAlternativasMatriz)}
                  checked={Boolean(accionesDocente.verAlternativasMatriz)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    const nextAcciones = {
                      ...accionesDocente,
                      verAlternativasMatriz: checked,
                    };
                    setAccionesDocente(nextAcciones);
                    void persistAccionesDocente(
                      nextAcciones,
                      accionesDocente,
                      'Ver Alternativas Marcadas en la Matriz',
                      checked
                    );
                  }}
                  className="sr-only peer"
                />
                <span
                  aria-hidden="true"
                  className={`w-10 h-5 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-focus-visible:ring-offset-2 transition-colors duration-150 ${
                    accionesDocente.verAlternativasMatriz ? 'bg-blue-600' : 'bg-slate-300'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                    accionesDocente.verAlternativasMatriz ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </span>
            </label>

            <label className="flex items-start justify-between gap-3 py-3 px-3.5 cursor-pointer bg-emerald-50/50 rounded-xl border border-emerald-200/80 hover:bg-emerald-50 transition-colors">
              <div className="flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="block text-sm font-bold text-slate-800">
                    Ver Respuesta Correcta en el Popup
                  </span>
                  {accionesDocente.verRespuestaCorrecta ? (
                    <span className="px-2 py-0.5 text-xs font-bold text-emerald-700 bg-emerald-100 rounded-full border border-emerald-300">
                      HABILITADO
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 text-xs font-bold text-slate-500 bg-slate-100 rounded-full border border-slate-200">
                      BLOQUEADO
                    </span>
                  )}
                </div>
                <span className="block text-xs text-slate-600 mt-1 leading-relaxed">
                  Muestra la clave correcta de cada pregunta en la ventana flotante y en el detalle emergente de las celdas.
                </span>
              </div>
              <span className="relative inline-flex items-center shrink-0 mt-0.5">
                <input
                  type="checkbox"
                  role="switch"
                  aria-checked={Boolean(accionesDocente.verRespuestaCorrecta)}
                  checked={Boolean(accionesDocente.verRespuestaCorrecta)}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    const nextAcciones = {
                      ...accionesDocente,
                      verRespuestaCorrecta: checked,
                    };
                    setAccionesDocente(nextAcciones);
                    void persistAccionesDocente(
                      nextAcciones,
                      accionesDocente,
                      'Ver Respuesta Correcta en el Popup',
                      checked
                    );
                  }}
                  className="sr-only peer"
                />
                <span
                  aria-hidden="true"
                  className={`w-10 h-5 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-emerald-500 peer-focus-visible:ring-offset-2 transition-colors duration-150 ${
                    accionesDocente.verRespuestaCorrecta ? 'bg-emerald-600' : 'bg-slate-300'
                  }`}
                />
                <span
                  aria-hidden="true"
                  className={`absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                    accionesDocente.verRespuestaCorrecta ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </span>
            </label>
          </div>
        </section>
      </div>
    </div>
  );
};

PermisosReportesPage.Auth = PrivateRoutesAdmin;

export default PermisosReportesPage;
