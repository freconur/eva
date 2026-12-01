import React, { useState } from 'react';
import ReporteEvaluacionPorPregunta from '@/components/reportes/ReporteEvaluacionPorPregunta';
import { PreguntasRespuestas, DataEstadisticas } from '@/features/types/types';
import styles from './Acordeon.module.css';

interface AcordeonReportePreguntaProps {
  preguntasMap: Map<string, PreguntasRespuestas>;
  iterarPregunta?: (idPregunta: string) => React.ReactNode;
  obtenerRespuestaPorId?: (idPregunta: string) => string;
  iterateData?: (data: DataEstadisticas, respuesta: string) => any;
  options?: any;
  filtros?: {
    region: string;
    distrito: string;
    genero: string;
    area: string;
  };
  distritosDisponibles?: string[];
  handleChangeFiltros?: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  handleRestablecerFiltros?: () => void;
  handleFiltrar?: () => void;
  yearSelected?: number;
  dataReportePreguntas?: any[];
  dataEstadisticasOrdenadas?: any[];
  loadingReportePreguntas?: boolean;
  loading?: boolean;
  questionColumns?: number;
  setQuestionColumns?: (val: number) => void;
  columns?: number;
  globalStyles?: any;
  mostrarDistrito?: boolean;
  hideUgelSelect?: boolean;
  isDirectView?: boolean;
}

const AcordeonReportePregunta: React.FC<AcordeonReportePreguntaProps> = ({
  preguntasMap,
  iterarPregunta,
  filtros,
  distritosDisponibles = [],
  handleChangeFiltros,
  handleRestablecerFiltros,
  handleFiltrar,
  dataReportePreguntas,
  dataEstadisticasOrdenadas,
  loadingReportePreguntas,
  loading = false,
  questionColumns,
  setQuestionColumns,
  columns,
  mostrarDistrito = false,
  hideUgelSelect = false,
  isDirectView = false,
}) => {
  const [mostrarReporte, setMostrarReporte] = useState(false);
  const activo = isDirectView ? true : mostrarReporte;

  const datosFinales = dataEstadisticasOrdenadas || dataReportePreguntas || [];
  const isLoading = loading || loadingReportePreguntas || false;
  const colVal = questionColumns !== undefined ? questionColumns : columns;

  const toggleReporte = () => {
    setMostrarReporte(!mostrarReporte);
  };

  if (isDirectView) {
    return (
      <div className="w-full">
        <ReporteEvaluacionPorPregunta
          dataEstadisticasOrdenadas={datosFinales}
          preguntasMap={preguntasMap}
          iterarPregunta={iterarPregunta}
          filtros={filtros}
          distritosDisponibles={distritosDisponibles}
          handleChangeFiltros={handleChangeFiltros}
          handleRestablecerFiltros={handleRestablecerFiltros}
          handleFiltrar={handleFiltrar}
          loading={isLoading}
          columns={colVal}
          onColumnsChange={setQuestionColumns}
          mostrarDistrito={mostrarDistrito}
          hideUgelSelect={hideUgelSelect}
        />
      </div>
    );
  }

  return (
    <div className={styles.accordionContainer}>
      <div className={mostrarReporte ? styles.headerOpen : styles.header}>
        <div onClick={toggleReporte} className={styles.titleGroup} style={{ flex: 1, cursor: 'pointer' }}>
          <span className={styles.icon}>
            {mostrarReporte ? '📋' : '📊'}
          </span>
          <h3 className={styles.title}>
            Reporte de Evaluación por Pregunta
          </h3>
        </div>

        <div onClick={toggleReporte} className={mostrarReporte ? styles.chevronOpen : styles.chevron} style={{ cursor: 'pointer' }}>
          ▼
        </div>
      </div>

      <div className={`${styles.contentWrapper} ${mostrarReporte ? styles.contentWrapperOpen : ''}`}>
        <div className={`${styles.contentInner} ${mostrarReporte ? styles.innerVisible : ''}`}>
          {activo && (
            <div className="pt-4">
              <ReporteEvaluacionPorPregunta
                dataEstadisticasOrdenadas={datosFinales}
                preguntasMap={preguntasMap}
                iterarPregunta={iterarPregunta}
                filtros={filtros}
                distritosDisponibles={distritosDisponibles}
                handleChangeFiltros={handleChangeFiltros}
                handleRestablecerFiltros={handleRestablecerFiltros}
                handleFiltrar={handleFiltrar}
                loading={isLoading}
                columns={colVal}
                onColumnsChange={setQuestionColumns}
                mostrarDistrito={mostrarDistrito}
                hideUgelSelect={hideUgelSelect}
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AcordeonReportePregunta;
