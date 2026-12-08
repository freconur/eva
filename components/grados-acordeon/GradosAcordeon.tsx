import React, { useState } from 'react'
import { Grades, Evaluaciones } from '@/features/types/types'
import { MdExpandMore, MdExpandLess, MdDeleteForever, MdEditSquare, MdVisibility, MdVisibilityOff, MdCalendarToday } from 'react-icons/md'
import { RiLoader4Line } from 'react-icons/ri'
import { getMonthName } from '@/fuctions/dates'
import { getAllMonths } from '@/fuctions/dates'
import Link from 'next/link'
import { useGlobalContext } from '@/features/context/GlolbalContext'
import styles from './grados-acordeon.module.css'
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DesktopDatePicker } from "@mui/x-date-pickers";
import dayjs from "dayjs";
import "dayjs/locale/es";

interface GradosAcordeonProps {
  grados: Grades[]
  evaluaciones: Evaluaciones[]
  onToggleActive?: (evaluacion: Evaluaciones) => void
  onEditMonth?: (evaluacion: Evaluaciones) => void
  onCancelEditMonth?: () => void
  onSaveMonth?: (newMonth: string, newYear: string) => void
  onEdit?: (evaluacion: Evaluaciones) => void
  onDelete?: (evaluacion: Evaluaciones) => void
  editingMonth?: boolean
  editingMonthId?: string
  updatingMonth?: boolean
  dataEvaluacion?: Evaluaciones
  setDataEvaluacion?: (evaluacion: Evaluaciones) => void
  baseRoute?: string
}

const GradosAcordeon: React.FC<GradosAcordeonProps> = ({
  grados,
  evaluaciones,
  onToggleActive,
  onEditMonth,
  onCancelEditMonth,
  onSaveMonth,
  onEdit,
  onDelete,
  editingMonth,
  editingMonthId,
  updatingMonth,
  dataEvaluacion,
  setDataEvaluacion,
  baseRoute = '/admin/evaluaciones/evaluacion'
}) => {
  const { currentUserData } = useGlobalContext()
  const [expandedGrado, setExpandedGrado] = useState<string | null>(null)
  const [columnas, setColumnas] = useState<number>(4)

  // Filtrar grados según el rol del usuario
  const gradosFiltrados = React.useMemo(() => {
    let list = grados
    const rol = currentUserData?.perfil?.rol

    // Rol 1: Especialista UGEL usa 'nivelDeInstitucion'
    // Rol 5: Especialista Regional usa 'nivelesInstitucion'
    let rawNiveles: any = null
    if (rol === 1) {
      rawNiveles = currentUserData?.nivelDeInstitucion
    } else if (rol === 5) {
      rawNiveles = currentUserData?.nivelesInstitucion
    }

    if (rawNiveles !== null && rawNiveles !== undefined) {
      const nivelesArray = Array.isArray(rawNiveles) ? rawNiveles : [rawNiveles]
      const nivelesNumericos = nivelesArray.map(n => Number(n)).filter(n => !isNaN(n))
      return list.filter(grado => {
        const gradoNum = grado.grado ?? 1
        const nivel = grado.nivel !== undefined ? Number(grado.nivel) : (gradoNum === 12 ? 0 : gradoNum <= 6 ? 1 : 2)
        return nivelesNumericos.includes(nivel)
      })
    }
    // Para otros roles, mostrar todos los grados
    return list
  }, [grados, currentUserData?.perfil?.rol, currentUserData?.nivelDeInstitucion, currentUserData?.nivelesInstitucion])

  const toggleGrado = (gradoId: string) => {
    setExpandedGrado(expandedGrado === gradoId ? null : gradoId)
  }

  const getNivelGrado = (grado: number) => {
    if (grado === 12) return 'Inicial'
    if (grado >= 1 && grado <= 6) return 'Primaria'
    if (grado >= 7 && grado <= 11) return 'Secundaria'
    return 'Otro'
  }

  const getColorNivel = (grado: number) => {
    if (grado === 12) return styles.nivelInicial
    if (grado >= 1 && grado <= 6) return styles.nivelPrimaria
    if (grado >= 7 && grado <= 11) return styles.nivelSecundaria
    return styles.nivelOtro
  }

  // Función para validar acceso a evaluación
  const tieneAccesoAEvaluacion = (evaluacion: Evaluaciones) => {
    const rol = currentUserData?.perfil?.rol
    const dni = currentUserData?.dni

    // Rol 4 siempre puede acceder
    if (rol === 4) {
      return true
    }

    // Rol 5 solo puede acceder si su DNI está en usuariosConPermisos
    if (rol === 5) {
      return evaluacion.usuariosConPermisos?.includes(dni || '') || false
    }

    if (rol === 1) {
      return evaluacion.usuariosConPermisosUgel?.includes(dni || '') || false
    }

    // Otros roles no tienen acceso
    return false
  }

  // Filtrar evaluaciones por grado
  const getEvaluacionesPorGrado = (grado: number) => {
    const evaluacionesFiltradas = evaluaciones.filter(evaluacion => evaluacion.grado === grado)

    // Debug para 4to grado
    if (grado === 4) {
      console.log('Evaluaciones de 4to grado:', evaluacionesFiltradas)
      console.log('Todas las evaluaciones:', evaluaciones)
    }

    return evaluacionesFiltradas
  }
  console.log('currentUserData', currentUserData)
  return (
    <div className={styles.acordeonContainer}>
      <div className={styles.acordeonHeader}>
        <h2 className={styles.acordeonTitle}>Grados Disponibles</h2>
        <div className={styles.columnSelector}>
          <span className={styles.columnLabel}>Columnas:</span>
          <div className={styles.columnButtons}>
            <button
              className={`${styles.columnButton} ${columnas === 2 ? styles.active : ''}`}
              onClick={() => setColumnas(2)}
              title="2 columnas"
            >
              2
            </button>
            <button
              className={`${styles.columnButton} ${columnas === 3 ? styles.active : ''}`}
              onClick={() => setColumnas(3)}
              title="3 columnas"
            >
              3
            </button>
            <button
              className={`${styles.columnButton} ${columnas === 4 ? styles.active : ''}`}
              onClick={() => setColumnas(4)}
              title="4 columnas"
            >
              4
            </button>
          </div>
        </div>
      </div>
      <div className={styles.acordeonContent}>
        {gradosFiltrados.map((grado) => (
          <div key={grado.id} className={styles.acordeonItem}>
            <div
              className={`${styles.acordeonItemHeader} ${getColorNivel(grado.grado || 0)}`}
              onClick={() => toggleGrado(grado.id || '')}
            >
              <div className={styles.headerContent}>
                <span className={styles.gradoNumber}>{grado.grado}°</span>
                <span className={styles.gradoName}>{grado.nombre}</span>
                <span className={styles.nivelTag}>{getNivelGrado(grado.grado || 0)}</span>
              </div>
              <div className={styles.expandIcon}>
                {expandedGrado === grado.id ? (
                  <MdExpandLess className={styles.icon} />
                ) : (
                  <MdExpandMore className={styles.icon} />
                )}
              </div>
            </div>

            <div className={`${styles.acordeonBody} ${expandedGrado === grado.id ? styles.expanded : ''}`}>
              <div className={styles.acordeonBodyContent}>
                {(() => {
                  const evaluacionesDelGrado = getEvaluacionesPorGrado(grado.grado || 0)
                  return (
                    <>

                      {evaluacionesDelGrado.length > 0 ? (
                        <div className={styles.evaluacionesContainer}>
                          <h3 className={styles.evaluacionesTitle}>Evaluaciones del Grado</h3>
                          <div className={`${styles.evaluacionesList} ${styles[`columns${columnas}`]}`}>
                            {evaluacionesDelGrado.map((evaluacion, index) => {
                              const puedeAcceder = tieneAccesoAEvaluacion(evaluacion)

                              return (
                                <div key={evaluacion.id} className={styles.evaluacionCardWrapper}>
                                  {puedeAcceder ? (
                                    <Link
                                      prefetch={false}
                                      href={`${baseRoute}/${evaluacion.id}`}
                                      className={styles.evaluacionCardLink}
                                    >
                                      <div className={`${styles.evaluacionCard} ${evaluacion.tipoDeEvaluacion === '0' ? styles.tipoEvaluacion0 : styles.tipoEvaluacion1}`}>
                                        <div className={styles.evaluacionInfo}>
                                          <div className={styles.evaluacionHeader}>
                                            <h4
                                              className={styles.evaluacionNombre}
                                              data-tooltip={evaluacion.nombre || 'Sin nombre'}
                                              title={evaluacion.nombre || 'Sin nombre'}
                                            >
                                              {evaluacion.nombre?.toUpperCase() || 'Sin nombre'}
                                            </h4>
                                          </div>
                                          <div className={styles.evaluacionDetails}>
                                            <span className={styles.evaluacionMes}>
                                              <strong>Mes:</strong> {evaluacion.mesDelExamen ? getMonthName(Number(evaluacion.mesDelExamen)) : 'No especificado'}
                                            </span>
                                            <span className={`${styles.evaluacionEstado} ${evaluacion.active ? styles.activo : styles.inactivo}`}>
                                              {evaluacion.active ? 'Activa' : 'Inactiva'}
                                            </span>
                                          </div>
                                        </div>
                                      </div>
                                    </Link>
                                  ) : (
                                    <div className={`${styles.evaluacionCard} ${evaluacion.tipoDeEvaluacion === '0' ? styles.tipoEvaluacion0 : styles.tipoEvaluacion1} ${styles.sinAcceso}`}>
                                      <div className={styles.evaluacionInfo}>
                                        <div className={styles.evaluacionHeader}>
                                          <h4
                                            className={styles.evaluacionNombre}
                                            data-tooltip={evaluacion.nombre || 'Sin nombre'}
                                            title={evaluacion.nombre || 'Sin nombre'}
                                          >
                                            {evaluacion.nombre?.toUpperCase() || 'Sin nombre'}
                                          </h4>
                                        </div>
                                        <div className={styles.evaluacionDetails}>
                                          <span className={styles.evaluacionMes}>
                                            <strong>Mes:</strong> {evaluacion.mesDelExamen ? getMonthName(Number(evaluacion.mesDelExamen)) : 'No especificado'}
                                          </span>
                                          <span className={`${styles.evaluacionEstado} ${evaluacion.active ? styles.activo : styles.inactivo}`}>
                                            {evaluacion.active ? 'Activa' : 'Inactiva'}
                                          </span>
                                          <div className={styles.sinAccesoLabel}>
                                            <span className={styles.sinAccesoIcon}>🔒</span>
                                            <span className={styles.sinAccesoText}>Sin acceso</span>
                                          </div>
                                        </div>
                                      </div>
                                    </div>
                                  )}

                                  {/* Botones de acción posicionados por delante - Solo se muestran si es rol 4 (Admin) */}
                                  {puedeAcceder && currentUserData?.perfil?.rol === 4 && (
                                    <div className={styles.evaluacionActions}>
                                      {editingMonth && editingMonthId === evaluacion.id ? (
                                        <div className={styles.monthEditContainer}>
                                          <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
                                            <DesktopDatePicker
                                              views={['year', 'month']}
                                              label="Mes y Año"
                                              value={dataEvaluacion?.mesDelExamen ? dayjs().month(Number(dataEvaluacion.mesDelExamen)).year(Number(dataEvaluacion.añoDelExamen || dayjs().year())) : dayjs()}
                                              onChange={(newValue: any) => {
                                                if (newValue && setDataEvaluacion) {
                                                  setDataEvaluacion({
                                                    ...dataEvaluacion,
                                                    mesDelExamen: newValue.month().toString(),
                                                    añoDelExamen: newValue.year().toString()
                                                  } as Evaluaciones)
                                                }
                                              }}
                                              slotProps={{
                                                textField: {
                                                  size: 'small',
                                                  className: styles.datePickerInput
                                                }
                                              }}
                                            />
                                          </LocalizationProvider>
                                          <div className={styles.monthEditActions}>
                                            <button
                                              onClick={() => onSaveMonth && onSaveMonth(dataEvaluacion?.mesDelExamen || "0", dataEvaluacion?.añoDelExamen || dayjs().year().toString())}
                                              className={styles.saveMonthButton}
                                              title="Guardar mes y año"
                                            >
                                              {updatingMonth ? <RiLoader4Line className={styles.loaderIcon} /> : "✓"}
                                            </button>
                                            <button
                                              onClick={onCancelEditMonth}
                                              className={styles.cancelMonthButton}
                                              title="Cancelar"
                                            >
                                              ✕
                                            </button>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className={styles.actionsContainer}>
                                          <button
                                            onClick={() => onEditMonth && onEditMonth(evaluacion)}
                                            className={`${styles.actionButton} ${styles.calendarButton}`}
                                            title="Editar mes del examen"
                                          >
                                            <MdCalendarToday className={styles.actionIcon} />
                                          </button>
                                          {evaluacion.active ? (
                                            <button
                                              onClick={() => onToggleActive && onToggleActive(evaluacion)}
                                              className={`${styles.actionButton} ${styles.toggleButton}`}
                                              title="Desactivar evaluación"
                                            >
                                              <MdVisibility className={styles.actionIcon} />
                                            </button>
                                          ) : (
                                            <button
                                              onClick={() => onToggleActive && onToggleActive(evaluacion)}
                                              className={`${styles.actionButton} ${styles.toggleButton}`}
                                              title="Activar evaluación"
                                            >
                                              <MdVisibilityOff className={styles.actionIcon} />
                                            </button>
                                          )}
                                          <button
                                            onClick={() => onEdit && onEdit(evaluacion)}
                                            className={`${styles.actionButton} ${styles.editButton}`}
                                            title="Editar evaluación"
                                          >
                                            <MdEditSquare className={styles.actionIcon} />
                                          </button>
                                          <button
                                            onClick={() => onDelete && onDelete(evaluacion)}
                                            className={`${styles.actionButton} ${styles.deleteButton}`}
                                            title="Eliminar evaluación"
                                          >
                                            <MdDeleteForever className={styles.actionIcon} />
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  )}
                                </div>
                              )
                            })}
                          </div>
                        </div>
                      ) : (
                        <div className={styles.noEvaluaciones}>
                          <p>No hay evaluaciones disponibles para este grado</p>
                        </div>
                      )}
                    </>
                  )
                })()}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

export default GradosAcordeon

