import React, { useState, useMemo, useRef, useEffect, useId, useCallback } from 'react';
import Link from 'next/link';
import { MdDeleteForever } from 'react-icons/md';
import { PreguntasRespuestas, Alternativa, UserEstudiante } from '@/features/types/types';
import styles from './TablaPreguntas.module.css';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import DraggableQuestionPopover from './DraggableQuestionPopover';

// Interfaces para las props del componente
export interface EstudianteTabla {
  dni?: string;
  nombresApellidos?: string;
  respuestasCorrectas?: number;
  totalPreguntas?: number;
  puntaje?: number;
  nivel?: string;
  respuestas?: PreguntasRespuestas[];
  dniDocente?: string;
}

export interface TablaPreguntasProps {
  estudiantes: EstudianteTabla[] | UserEstudiante[];
  preguntasRespuestas: PreguntasRespuestas[];
  warningEvaEstudianteSinRegistro?: string;
  onDeleteEstudiante?: (dni: string) => void;
  onEditEstudiante?: (dni: string) => void;
  linkToEdit?: string;
  showDeleteButton?: boolean;
  showEditButton?: boolean;
  customColumns?: {
    showPuntaje?: boolean;
    showNivel?: boolean;
    showRC?: boolean;
    showTP?: boolean;
    showDniDocente?: boolean;
    showAlternativas?: boolean;
  };
  onToggleAlternativas?: () => void;
  allowVerAlternativas?: boolean;
  allowVerRespuestaCorrecta?: boolean;
  className?: string;
  itemsPerPage?: number | 'all';
  currentPage?: number;
  onPageChange?: (page: number) => void;
  onItemsPerPageChange?: (limit: number | 'all') => void;
}

const TablaPreguntas: React.FC<TablaPreguntasProps> = ({
  estudiantes,
  preguntasRespuestas,
  warningEvaEstudianteSinRegistro,
  onDeleteEstudiante,
  onEditEstudiante,
  linkToEdit,
  showDeleteButton = true,
  showEditButton = true,
  customColumns,
  onToggleAlternativas,
  allowVerAlternativas = false,
  allowVerRespuestaCorrecta = false,
  className = '',
  itemsPerPage: itemsPerPageProp = 10,
  currentPage: currentPageProp,
  onPageChange,
  onItemsPerPageChange
}) => {
  const { currentUserData } = useGlobalContext()

  // Estados internos (se usan si no se pasan props controladas)
  const [internalPage, setInternalPage] = useState(1);
  const [internalLimit, setInternalLimit] = useState<number | 'all'>(itemsPerPageProp);

  // Determinar valores actuales (priorizando props)
  const currentPage = currentPageProp !== undefined ? currentPageProp : internalPage;
  const currentItemsPerPage = onItemsPerPageChange !== undefined ? itemsPerPageProp : internalLimit;

  // Estado para el popover arrastrable (sin retardos ni doble render)
  const [activePopover, setActivePopover] = useState<string | null>(null);

  // Calcular datos de paginación
  const paginationData = useMemo(() => {
    const totalItems = estudiantes?.length || 0;
    const currentLimit = currentItemsPerPage === 'all' ? (totalItems || 1) : currentItemsPerPage;
    const totalPages = Math.ceil(totalItems / currentLimit);
    const startIndex = currentItemsPerPage === 'all' ? 0 : (currentPage - 1) * currentItemsPerPage;
    const endIndex = currentItemsPerPage === 'all' ? totalItems : startIndex + currentItemsPerPage;
    const currentStudents = estudiantes?.slice(startIndex, endIndex) || [];

    return {
      totalItems,
      totalPages,
      currentStudents,
      startIndex,
      endIndex
    };
  }, [estudiantes, currentPage, currentItemsPerPage]);

  // Función para cambiar de página
  const handlePageChange = (newPage: number) => {
    if (newPage >= 1 && newPage <= paginationData.totalPages) {
      if (onPageChange) {
        onPageChange(newPage);
      } else {
        setInternalPage(newPage);
      }
    }
  };

  // Referencia para rastrear cambios reales en el límite de ítems por página
  const prevLimitRef = useRef(currentItemsPerPage);

  // Resetear a la primera página solo si el límite realmente cambió y no estamos ya en la página 1
  useEffect(() => {
    if (prevLimitRef.current !== currentItemsPerPage) {
      prevLimitRef.current = currentItemsPerPage;
      if (currentPage !== 1) {
        if (onPageChange) {
          onPageChange(1);
        } else {
          setInternalPage(1);
        }
      }
    }
  }, [currentItemsPerPage, currentPage, onPageChange]);

  // Función para validar respuestas usando la definición global como fuente de verdad
  const switchId = useId();
  const showAlternativas = allowVerAlternativas && customColumns?.showAlternativas !== false;
  const showAlternativasSwitch = allowVerAlternativas && typeof onToggleAlternativas === 'function';

  const handleValidateRespuesta = useCallback((data: PreguntasRespuestas, questionIndex: number) => {
    // Buscar la respuesta correcta en la definición global por ID o por Orden como respaldo
    const globalPregunta = preguntasRespuestas.find(p =>
      (data.id && p.id === data.id) || (data.order !== undefined && p.order === data.order)
    );
    const correctRespuesta = globalPregunta?.respuesta;
    const correctOption = correctRespuesta ? correctRespuesta.trim().toUpperCase() : null;

    const rta: Alternativa | undefined = data.alternativas?.find((r) => r.selected === true);
    const selectedOption = rta?.alternativa ? rta.alternativa.trim().toUpperCase() : null;
    const preguntaLabel = `Pregunta ${questionIndex + 1}`;

    if (selectedOption && correctOption) {
      const isCorrect = selectedOption === correctOption;
      const baseStatus = isCorrect ? 'Correcto' : 'Incorrecto';
      const detailParts: string[] = [];
      if (allowVerAlternativas) detailParts.push(`Marcó: ${selectedOption}`);
      if (allowVerRespuestaCorrecta) detailParts.push(`Correcta: ${correctOption}`);
      const titleText = detailParts.length > 0 ? `${baseStatus} — ${detailParts.join(' | ')}` : baseStatus;
      const ariaText = detailParts.length > 0
        ? `${preguntaLabel}: ${baseStatus}, ${detailParts.join(', ')}`
        : `${preguntaLabel}: ${baseStatus}`;

      return (
        <div
          className={isCorrect ? styles.correctAnswer : styles.incorrectAnswer}
          title={titleText}
          aria-label={ariaText}
        >
          {showAlternativas && <span className={styles.answerLetter}>{selectedOption}</span>}
        </div>
      );
    }

    if (selectedOption) {
      return (
        <div
          className={styles.noAnswer}
          title={allowVerAlternativas ? `Marcó: ${selectedOption} (Sin clave configurada)` : 'Sin clave configurada'}
          aria-label={allowVerAlternativas ? `${preguntaLabel}: Marcó ${selectedOption}` : `${preguntaLabel}: Sin clave configurada`}
        >
          {showAlternativas && <span className={styles.answerLetterMuted}>{selectedOption}</span>}
        </div>
      );
    }

    return (
      <div
        className={styles.noAnswer}
        title={allowVerRespuestaCorrecta && correctOption ? `Sin respuesta | Correcta: ${correctOption}` : 'Sin respuesta'}
        aria-label={`${preguntaLabel}: Sin respuesta`}
      >
        {showAlternativas && <span className={styles.answerLetterMuted}>—</span>}
      </div>
    );
  }, [preguntasRespuestas, showAlternativas, allowVerAlternativas, allowVerRespuestaCorrecta]);

  // Función para calcular el total de respuestas correctas basadas en la definición global
  const calculateCorrectCount = useCallback((respuestas?: PreguntasRespuestas[]) => {
    if (!respuestas || !preguntasRespuestas) return 0;

    let count = 0;
    respuestas.forEach((res) => {
      const globalPregunta = preguntasRespuestas.find(p =>
        (res.id && p.id === res.id) || (res.order !== undefined && p.order === res.order)
      );
      const correctRespuesta = globalPregunta?.respuesta;
      const rta: Alternativa | undefined = res.alternativas?.find((r) => r.selected === true);

      if (rta?.alternativa && correctRespuesta && rta.alternativa.toLowerCase() === correctRespuesta.toLowerCase()) {
        count++;
      }
    });
    return count;
  }, [preguntasRespuestas]);

  // Funciones memoizadas para evitar recalcular en cada apertura/arrastre del popover
  const validPuntaje = useMemo(() => {
    return estudiantes?.some(est => est.puntaje !== undefined && est.puntaje !== null && est.puntaje !== 0) ?? false;
  }, [estudiantes]);

  const validNivel = useMemo(() => {
    return estudiantes?.some(est => est.nivel !== undefined && est.nivel !== null && est.nivel !== '-' && est.nivel !== '') ?? false;
  }, [estudiantes]);

  // Estadísticas por pregunta calculadas en un solo pase y memoizadas
  const questionStatsMap = useMemo(() => {
    const map = new Map<string, { percent: number; correct: number; total: number }>();
    const total = estudiantes?.length || 0;

    preguntasRespuestas.forEach((pr, index) => {
      const popoverId = `${pr.order || index}`;
      if (total === 0) {
        map.set(popoverId, { percent: 0, correct: 0, total: 0 });
        return;
      }

      let correct = 0;
      const expected = pr.respuesta?.toLowerCase();
      estudiantes.forEach((est) => {
        const resp = est.respuestas?.find(
          (r) => (pr.id && r.id === pr.id) || (pr.order !== undefined && r.order === pr.order)
        );
        const rta = resp?.alternativas?.find((alt) => alt.selected === true);
        if (rta?.alternativa && expected && rta.alternativa.toLowerCase() === expected) {
          correct++;
        }
      });

      const percent = Math.round((correct / total) * 100);
      map.set(popoverId, { percent, correct, total });
    });

    return map;
  }, [estudiantes, preguntasRespuestas]);

  const activeQuestionData = useMemo(() => {
    if (!activePopover) return null;
    const foundIndex = preguntasRespuestas.findIndex(
      (pr, idx) => `${pr.order || idx}` === activePopover
    );
    if (foundIndex === -1) return null;
    const question = preguntasRespuestas[foundIndex];
    const correctKey = question?.respuesta?.trim();
    const matchedAlt = correctKey
      ? question?.alternativas?.find(
          (alt) => alt.alternativa?.trim().toLowerCase() === correctKey.toLowerCase()
        )
      : undefined;

    return {
      questionNumber: foundIndex + 1,
      preguntaDocente: question?.preguntaDocente,
      respuestaCorrecta: allowVerRespuestaCorrecta && correctKey ? correctKey.toUpperCase() : undefined,
      alternativaCorrectaDescripcion: allowVerRespuestaCorrecta ? matchedAlt?.descripcion?.trim() || undefined : undefined,
    };
  }, [activePopover, preguntasRespuestas, allowVerRespuestaCorrecta]);

  // Verificar visibilidad de columnas personalizadas
  const showRC = customColumns?.showRC !== false; // Por defecto true
  const showTP = customColumns?.showTP !== false; // Por defecto true
  const showDniDocente = customColumns?.showDniDocente !== undefined 
    ? customColumns.showDniDocente 
    : currentUserData.rol === 2; // Por defecto basado en rol si no se especifica

  // Función para manejar el clic en eliminar
  const handleDeleteClick = useCallback((dni?: string) => {
    if (onDeleteEstudiante && dni) {
      onDeleteEstudiante(dni);
    }
  }, [onDeleteEstudiante]);

  // Función para manejar el clic en editar
  const handleEditClick = useCallback((dni?: string) => {
    if (onEditEstudiante && dni) {
      onEditEstudiante(dni);
    }
  }, [onEditEstudiante]);

  // Función para obtener la clase CSS según el nivel
  const getNivelClass = (nivel?: string) => {
    if (!nivel || nivel === '-' || nivel === 'sin clasificar') return styles.nivelSinClasificar;

    const lowerNivel = nivel.toLowerCase();

    if (lowerNivel.includes('satisfactorio')) return styles.nivelSatisfactorio;
    if (lowerNivel.includes('proceso')) return styles.nivelEnProceso;
    if (lowerNivel.includes('previo')) return styles.nivelPrevioInicio;
    if (lowerNivel.includes('inicio')) return styles.nivelEnInicio;

    return styles.nivelSinClasificar;
  };

  // Funciones para el popover arrastrable
  const handlePopoverToggle = useCallback((popoverId: string) => {
    setActivePopover((prev) => (prev === popoverId ? null : popoverId));
  }, []);

  const handleClosePopover = useCallback(() => {
    setActivePopover(null);
  }, []);

  // Generar números de página visibles con elipsis para evitar desbordamientos horizontales
  const getVisiblePageNumbers = () => {
    const total = paginationData.totalPages;
    const current = currentPage;
    const delta = 2; // páginas adyacentes a la actual

    if (total <= 7) {
      return Array.from({ length: total }, (_, i) => i + 1);
    }

    const pages: (number | string)[] = [];
    pages.push(1);

    let start = Math.max(2, current - delta);
    let end = Math.min(total - 1, current + delta);

    if (current - delta <= 2) {
      end = 1 + delta * 2;
    }
    if (current + delta >= total - 1) {
      start = total - delta * 2;
    }

    if (start > 2) {
      pages.push('...');
    }

    for (let i = start; i <= end; i++) {
      pages.push(i);
    }

    if (end < total - 1) {
      pages.push('...');
    }

    pages.push(total);
    return pages;
  };

  // Memoizar filas de estudiantes para que abrir o mover el popover sea instantáneo
  const tableBodyRows = useMemo(() => {
    if (warningEvaEstudianteSinRegistro) {
      return (
        <tr>
          <td colSpan={preguntasRespuestas.length + (showDeleteButton && onDeleteEstudiante ? 3 : 2) + (showDniDocente ? 1 : 0) + (showRC ? 1 : 0) + (showTP ? 1 : 0) + ((customColumns?.showPuntaje ?? validPuntaje) ? 1 : 0) + ((customColumns?.showNivel ?? validNivel) ? 1 : 0)}>
            <div className={styles.warningContainer}>
              {warningEvaEstudianteSinRegistro}
            </div>
          </td>
        </tr>
      );
    }

    return paginationData.currentStudents?.map((estudiante, index) => {
      // Clave estable por fila para evitar desmontar/remontar toda la tabla al interactuar
      const uniqueRowKey = `${estudiante.dni || 'no-dni'}-${paginationData.startIndex + index}`;

      return (
        <tr key={uniqueRowKey}>
          {showDeleteButton && onDeleteEstudiante && (
            <td>
              <MdDeleteForever
                onClick={() => handleDeleteClick(estudiante.dni)}
                className={styles.deleteIcon}
                title="Eliminar estudiante"
              />
            </td>
          )}
          <td>{paginationData.startIndex + index + 1}</td>
          <td>
            {showEditButton && linkToEdit && estudiante.dni ? (
              <Link
                prefetch={false}
                href={`${linkToEdit}&idEstudiante=${estudiante.dni}`}
                className={styles.studentLink}
                onClick={(e) => {
                  if (onEditEstudiante && estudiante.dni) {
                    e.preventDefault();
                    onEditEstudiante(estudiante.dni);
                  }
                }}
              >
                {estudiante.nombresApellidos || 'Sin nombre'}
              </Link>
            ) : (
              <span className={styles.studentName}>
                {estudiante.nombresApellidos || 'Sin nombre'}
              </span>
            )}
          </td>
          {showDniDocente && <td><span className={styles.dniDocenteText}>{estudiante.dniDocente}</span></td>}
          {showRC && <td>{calculateCorrectCount(estudiante.respuestas)}</td>}
          {showTP && <td>{estudiante.totalPreguntas || 0}</td>}
          {(customColumns?.showPuntaje ?? validPuntaje) && <td>{estudiante.puntaje || '-'}</td>}
          {(customColumns?.showNivel ?? validNivel) && (
            <td>
              <div className={styles.levelContainer}>
                <div
                  className={`${styles.nivelCircle} ${getNivelClass(estudiante.nivel)}`}
                  title={estudiante.nivel || 'Sin clasificar'}
                ></div>
              </div>
            </td>
          )}
          {estudiante.respuestas?.map((res, resIndex) => {
            const uniqueCellKey = `${uniqueRowKey}-respuesta-${res.id || resIndex}-${res.order || resIndex}`;
            return (
              <td key={uniqueCellKey} className={styles.answerCell}>
                {handleValidateRespuesta(res, resIndex)}
              </td>
            );
          })}
        </tr>
      );
    });
  }, [
    warningEvaEstudianteSinRegistro,
    preguntasRespuestas.length,
    showDeleteButton,
    onDeleteEstudiante,
    showDniDocente,
    showRC,
    showTP,
    customColumns?.showPuntaje,
    customColumns?.showNivel,
    validPuntaje,
    validNivel,
    paginationData.currentStudents,
    paginationData.startIndex,
    showEditButton,
    linkToEdit,
    onEditEstudiante,
    handleDeleteClick,
    calculateCorrectCount,
    handleValidateRespuesta,
  ]);

  // Verificar si no hay estudiantes para mostrar
  const hasNoStudents = !estudiantes || estudiantes.length === 0;

  return (
    <>
      <div className={`${styles.mainContainer} ${className}`}>
        {hasNoStudents ? (
          <div className={styles.noDataContainer}>
            <div className={styles.noDataMessage}>
              No se encontraron datos para mostrar
            </div>
          </div>
        ) : (
          <>
            <div className={styles.tableControls}>
              <div className={styles.itemsPerPageSelector}>
                <span>Mostrar:</span>
                <select
                  value={currentItemsPerPage}
                  onChange={(e) => {
                    const val = e.target.value;
                    const newLimit = val === 'all' ? 'all' : Number(val);
                    if (onItemsPerPageChange) {
                      onItemsPerPageChange(newLimit);
                    } else {
                      setInternalLimit(newLimit);
                    }
                  }}
                  className={styles.limitSelect}
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value="all">Todos</option>
                </select>
                <span className={styles.selectorLabel}>estudiantes</span>
              </div>

              {showAlternativasSwitch && (
                <label
                  htmlFor={switchId}
                  className="inline-flex items-center gap-2.5 min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100/90 border border-slate-200/80 cursor-pointer select-none transition-colors"
                  title="Mostrar u ocultar la letra de la alternativa seleccionada por cada estudiante"
                >
                  <span className="text-xs sm:text-sm font-semibold text-slate-700">
                    Mostrar alternativas marcadas
                  </span>
                  <span className="relative inline-flex items-center shrink-0">
                    <input
                      id={switchId}
                      type="checkbox"
                      role="switch"
                      aria-checked={showAlternativas}
                      checked={showAlternativas}
                      onChange={() => onToggleAlternativas?.()}
                      className="sr-only peer"
                    />
                    <span
                      aria-hidden="true"
                      className={`w-10 h-5 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-blue-500 peer-focus-visible:ring-offset-2 transition-colors duration-150 ${
                        showAlternativas ? 'bg-blue-600' : 'bg-slate-300'
                      }`}
                    />
                    <span
                      aria-hidden="true"
                      className={`absolute left-0.5 top-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                        showAlternativas ? 'translate-x-5' : 'translate-x-0'
                      }`}
                    />
                  </span>
                </label>
              )}
            </div>

            <div
              className={styles.tableWrapper}
              tabIndex={0}
              role="region"
              aria-label="Matriz de respuestas por estudiante"
            >
              <table className={styles.table}>
                <thead className={styles.tableHeader}>
                  <tr>
                    {showDeleteButton && onDeleteEstudiante && <th scope="col"></th>}
                    <th scope="col">#</th>
                    <th scope="col">N-A</th>
                    {showDniDocente && <th scope="col">Dni Docente</th>}
                    {showRC && <th scope="col">r.c</th>}
                    {showTP && <th scope="col">t.p.</th>}
                    {(customColumns?.showPuntaje ?? validPuntaje) && <th scope="col">puntaje</th>}
                    {(customColumns?.showNivel ?? validNivel) && <th scope="col">nivel</th>}
                    {preguntasRespuestas.map((pr, index) => {
                      const popoverId = `${pr.order || index}`;
                      const stats = questionStatsMap.get(popoverId) || { percent: 0, correct: 0, total: 0 };

                      return (
                        <th key={pr.order || index} scope="col" className={styles.questionHeader}>
                          <div className={styles.headerStack}>
                            <button
                              type="button"
                              className={styles.questionButton}
                              onClick={() => handlePopoverToggle(popoverId)}
                              aria-label={`Ver detalle de pregunta ${index + 1}`}
                            >
                              {index + 1}
                            </button>
                            <div className={styles.questionStats} title={`${stats.correct} de ${stats.total} correctas`}>
                              <span className={styles.statPercent}>{stats.percent}%</span>
                              <span className={styles.statCount}>{stats.correct}/{stats.total}</span>
                            </div>
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>
                <tbody className={styles.tableBody}>
                  {tableBodyRows}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Controles de paginación - Completamente fuera del contenedor de la tabla */}
      {!hasNoStudents && !warningEvaEstudianteSinRegistro && paginationData.totalPages > 1 && (
        <div className={styles.paginationContainer}>
          <div className={styles.paginationInfo}>
            Mostrando {paginationData.startIndex + 1} - {Math.min(paginationData.endIndex, paginationData.totalItems)} de {paginationData.totalItems} estudiantes
          </div>

          <div className={styles.paginationControls}>
            <button
              className={`${styles.paginationArrow} ${currentPage === 1 ? styles.disabled : ''}`}
              onClick={() => handlePageChange(currentPage - 1)}
              disabled={currentPage === 1}
            >
              ‹
            </button>

            <div className={styles.pageNumbers}>
              {getVisiblePageNumbers().map((page, index) => (
                typeof page === 'string' ? (
                  <span key={`ellipsis-${index}`} className={styles.ellipsis}>
                    {page}
                  </span>
                ) : (
                  <button
                    key={page}
                    className={`${styles.pageNumber} ${currentPage === page ? styles.active : ''}`}
                    onClick={() => handlePageChange(page)}
                  >
                    {page}
                  </button>
                )
              ))}
            </div>

            <button
              className={`${styles.paginationArrow} ${currentPage === paginationData.totalPages ? styles.disabled : ''}`}
              onClick={() => handlePageChange(currentPage + 1)}
              disabled={currentPage === paginationData.totalPages}
            >
              ›
            </button>
          </div>
        </div>
      )}

      {/* Popover arrastrable de detalle de pregunta */}
      {activeQuestionData && (
        <DraggableQuestionPopover
          questionNumber={activeQuestionData.questionNumber}
          preguntaDocente={activeQuestionData.preguntaDocente}
          respuestaCorrecta={activeQuestionData.respuestaCorrecta}
          alternativaCorrectaDescripcion={activeQuestionData.alternativaCorrectaDescripcion}
          showRespuestaCorrecta={allowVerRespuestaCorrecta}
          onClose={handleClosePopover}
        />
      )}
    </>
  );
};

export default TablaPreguntas;
