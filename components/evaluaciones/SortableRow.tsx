import React, { useState, useRef, useEffect, useCallback } from 'react'
import { createPortal } from 'react-dom'
import Link from 'next/link'
import {
  MdDeleteForever,
  MdEditSquare,
  MdVisibility,
  MdVisibilityOff,
  MdDragIndicator,
  MdAnalytics,
  MdContentCopy,
  MdLock,
  MdCheck,
  MdCheckCircle,
  MdCancel,
  MdMoreVert,
} from 'react-icons/md'
import { RiLoader4Line, RiMapPin2Line, RiGlobalLine } from 'react-icons/ri'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider"
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs"
import { DesktopDatePicker } from "@mui/x-date-pickers"
import dayjs from "dayjs"
import "dayjs/locale/es"
import { getMonthName } from '@/fuctions/dates'
import { regionTexto, getUgelsTexto } from '@/fuctions/regiones'
import styles from '../../pages/admin/evaluaciones/evaluaciones.module.css'
import ConsolidationAction from './ConsolidationAction'
import { HighlightMatch } from './HighlightMatch'

export interface SortableRowProps {
  eva: any
  puedeAcceder: boolean
  gradoObj: any
  nivelGrado: string
  categoriaNombre?: string
  currentYear: string
  editingMonth: boolean
  editingMonthId: string
  dataEvaluacion: any
  setDataEvaluacion: (val: any) => void
  updatingMonth: boolean
  handleSaveMonth: (newMonth: string, newYear: string) => Promise<void>
  handleCancelEditMonth: () => void
  handleEditMonth: (eva: any) => void
  handleCopyId: (id: string) => void
  toggleActiveStatus: (eva: any) => Promise<void>
  onChangeEstado?: (eva: any, nuevoEstado: 'activa' | 'cerrada' | 'inactiva') => Promise<void>
  handleShowInputUpdate: () => void
  setNameEva: (name: string) => void
  setIdEva: (id: string) => void
  handleShowModalDelete: () => void
  currentUserData: any
  visibleColumns: Record<string, boolean>
  selectedGrado: string
  handleOpenPuntuacionModal: (eva: any) => void
  handleOpenDuplicateModal?: (eva: any) => void
  isEnMatriz?: boolean
  isSelected?: boolean
  onToggleSelect?: (id: string) => void
  searchQuery?: string
  isDragDisabled?: boolean
  onSelectUgelFilter?: (ugelId: string) => void
}

function useFloatingDropdown(isDragging: boolean, defaultWidth: number, defaultHeight: number) {
  const [isOpen, setIsOpen] = useState(false)
  const [pos, setPos] = useState<{
    top: number
    left: number
    placement: 'top' | 'bottom'
  } | null>(null)
  const triggerWrapRef = useRef<HTMLDivElement>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  const calculatePosition = useCallback(() => {
    if (!triggerWrapRef.current) return
    const rect = triggerWrapRef.current.getBoundingClientRect()
    const menuHeight = menuRef.current ? menuRef.current.offsetHeight : defaultHeight
    const menuWidth = menuRef.current ? menuRef.current.offsetWidth : defaultWidth

    const spaceBelow = window.innerHeight - rect.bottom
    const spaceAbove = rect.top
    const openUpward = spaceBelow < menuHeight + 12 && spaceAbove > spaceBelow

    let left = rect.left
    if (left + menuWidth > window.innerWidth - 12) {
      left = Math.max(12, rect.right - menuWidth)
    }
    if (left + menuWidth > window.innerWidth - 12) {
      left = Math.max(12, window.innerWidth - menuWidth - 12)
    }

    const top = openUpward
      ? Math.max(10, rect.top - menuHeight - 6)
      : Math.min(window.innerHeight - menuHeight - 10, rect.bottom + 6)

    setPos({
      top,
      left,
      placement: openUpward ? 'top' : 'bottom',
    })
  }, [defaultHeight, defaultWidth])

  const toggle = useCallback(() => {
    setIsOpen((prev) => {
      const next = !prev
      if (next) {
        calculatePosition()
      }
      return next
    })
  }, [calculatePosition])

  const close = useCallback(() => {
    setIsOpen(false)
  }, [])

  useEffect(() => {
    if (isOpen && menuRef.current) {
      calculatePosition()
    }
  }, [isOpen, calculatePosition])

  useEffect(() => {
    if (isDragging) {
      setIsOpen(false)
    }
  }, [isDragging])

  useEffect(() => {
    if (!isOpen) return

    calculatePosition()

    const handleOutsideClick = (e: MouseEvent) => {
      const target = e.target as Node
      if (
        triggerWrapRef.current &&
        !triggerWrapRef.current.contains(target) &&
        menuRef.current &&
        !menuRef.current.contains(target)
      ) {
        setIsOpen(false)
      }
    }

    const handleScrollOrResize = (e: Event) => {
      if (menuRef.current && menuRef.current.contains(e.target as Node)) {
        return
      }
      setIsOpen(false)
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handleOutsideClick)
    window.addEventListener('scroll', handleScrollOrResize, true)
    window.addEventListener('resize', handleScrollOrResize)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handleOutsideClick)
      window.removeEventListener('scroll', handleScrollOrResize, true)
      window.removeEventListener('resize', handleScrollOrResize)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen, calculatePosition])

  return { isOpen, pos, triggerWrapRef, menuRef, toggle, close }
}

const SortableRow = ({
  eva,
  puedeAcceder,
  gradoObj,
  nivelGrado,
  categoriaNombre,
  currentYear,
  editingMonth,
  editingMonthId,
  dataEvaluacion,
  setDataEvaluacion,
  updatingMonth,
  handleSaveMonth,
  handleCancelEditMonth,
  handleEditMonth,
  handleCopyId,
  toggleActiveStatus,
  onChangeEstado,
  handleShowInputUpdate,
  setNameEva,
  setIdEva,
  handleShowModalDelete,
  currentUserData,
  visibleColumns,
  selectedGrado,
  handleOpenPuntuacionModal,
  handleOpenDuplicateModal,
  isEnMatriz,
  isSelected,
  onToggleSelect,
  searchQuery,
  isDragDisabled = false,
  onSelectUgelFilter,
}: SortableRowProps) => {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: eva.id, disabled: isDragDisabled })

  const [mounted, setMounted] = useState(false)
  const estadoMenu = useFloatingDropdown(isDragging, 275, 230)
  const accionesMenu = useFloatingDropdown(isDragging, 240, 210)

  useEffect(() => {
    setMounted(true)
  }, [])

  const userRol = Number(currentUserData?.perfil?.rol ?? currentUserData?.rol)
  const canChangeEstado = puedeAcceder && userRol === 4

  const handleSelectEstado = async (nuevoEstado: 'activa' | 'cerrada' | 'inactiva') => {
    estadoMenu.close()
    if (!canChangeEstado) return
    if (onChangeEstado) {
      await onChangeEstado(eva, nuevoEstado)
    } else {
      await toggleActiveStatus(eva)
    }
  }

  const hasNivelesConfigured =
    eva.nivelYPuntaje !== undefined &&
    (!Array.isArray(eva.nivelYPuntaje) || eva.nivelYPuntaje.length > 0)
  const nivelesCount = Array.isArray(eva.nivelYPuntaje) ? eva.nivelYPuntaje.length : 0
  const nivelesStatusLabel = hasNivelesConfigured
    ? `Niveles configurados (${nivelesCount})`
    : eva.nivelYPuntaje === undefined
      ? 'Niveles sin configurar (Undefined)'
      : 'Niveles sin configurar (Vacío)'

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : puedeAcceder ? 1 : 0.6,
    background: isDragging ? '#f8fafc' : puedeAcceder ? 'inherit' : '#f8fafc',
    zIndex: isDragging ? 1000 : 'auto',
    position: isDragging ? 'relative' : 'initial',
    boxShadow: isDragging ? '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)' : 'none',
  }

  const isSearchActive = Boolean(searchQuery && searchQuery.trim())
  const isActiva = Boolean(eva.active && !eva.cerrada)
  const isCerrada = Boolean(eva.active && eva.cerrada)
  const isInactiva = Boolean(!eva.active)

  return (
    <tr
      ref={setNodeRef}
      style={style}
      className={styles.tableRow}
    >
      {currentUserData?.perfil?.rol === 4 && (
        <td className={styles.tableCell} style={{ textAlign: 'center', width: '38px', padding: '0 0.25rem' }}>
          <input
            type="checkbox"
            checked={Boolean(isSelected)}
            onChange={() => onToggleSelect && onToggleSelect(eva.id)}
            style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: 'var(--eva-600, #2563eb)' }}
            title={isSelected ? "Deseleccionar" : "Seleccionar para duplicar"}
            data-tour="tour-checkbox-select"
          />
        </td>
      )}
      {selectedGrado !== 'all' && (
        <td className={styles.tableCell} style={{ width: '40px', paddingRight: 0 }}>
          {!isSearchActive && !isDragDisabled && (
            <div
              {...attributes}
              {...listeners}
              className={styles.dragHandle}
              title="Arrastrar para reordenar"
            >
              <MdDragIndicator style={{ fontSize: '1.25rem' }} />
            </div>
          )}
        </td>
      )}
      {visibleColumns.id && (
        <td 
          className={`${styles.tableCell} ${styles.tableCellId}`}
          onClick={() => handleCopyId(eva.id || '')}
          style={{ cursor: 'pointer' }}
          title="Click para copiar ID"
        >
          <span style={{ fontSize: '0.75rem', color: '#64748b', fontFamily: 'monospace' }}>
            {eva.id}
          </span>
        </td>
      )}
      {visibleColumns.niveles && (
        <td className={styles.tableCell}>
          {puedeAcceder ? (
            <button
              type="button"
              className={`${styles.nivelesStatusBtn} ${hasNivelesConfigured ? styles.nivelesStatusConfigured : styles.nivelesStatusUnconfigured}`}
              onClick={() => handleOpenPuntuacionModal(eva)}
              title={`${nivelesStatusLabel} — Clic para ver o configurar`}
              aria-label={nivelesStatusLabel}
              data-testid={hasNivelesConfigured ? 'niveles-status-configured' : 'niveles-status-unconfigured'}
            >
              {hasNivelesConfigured ? (
                <MdCheckCircle className={styles.nivelesStatusIcon} />
              ) : (
                <MdCancel className={styles.nivelesStatusIcon} />
              )}
            </button>
          ) : (
            <span
              className={`${styles.nivelesStatusBtn} ${hasNivelesConfigured ? styles.nivelesStatusConfigured : styles.nivelesStatusUnconfigured}`}
              title={nivelesStatusLabel}
              aria-label={nivelesStatusLabel}
              data-testid={hasNivelesConfigured ? 'niveles-status-configured' : 'niveles-status-unconfigured'}
            >
              {hasNivelesConfigured ? (
                <MdCheckCircle className={styles.nivelesStatusIcon} />
              ) : (
                <MdCancel className={styles.nivelesStatusIcon} />
              )}
            </span>
          )}
        </td>
      )}
      {visibleColumns.nombre && (
        <td className={styles.tableCell}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', flexWrap: 'wrap' }}>
            {puedeAcceder ? (
              <Link prefetch={false} href={`/admin/evaluaciones/evaluacion/${eva.id}`}>
                <HighlightMatch text={eva.nombre || ''} query={searchQuery} />
              </Link>
            ) : (
              <span>
                <HighlightMatch text={eva.nombre || ''} query={searchQuery} />
              </span>
            )}
            {visibleColumns.alcance === false && eva.ugels && Array.isArray(eva.ugels) && eva.ugels.length > 0 && (
              <span
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                  padding: '2px 7px',
                  borderRadius: '6px',
                  fontSize: '0.675rem',
                  fontWeight: 600,
                  backgroundColor: '#f1f5f9',
                  color: '#475569',
                  border: '1px solid #cbd5e1',
                  whiteSpace: 'nowrap',
                }}
                title={`Exclusiva para: ${getUgelsTexto(eva.ugels)}`}
              >
                <RiMapPin2Line style={{ width: '11px', height: '11px', color: '#64748b' }} />
                <span>{eva.ugels.length === 1 ? regionTexto(eva.ugels[0]) : `${eva.ugels.length} UGELs`}</span>
              </span>
            )}
          </div>
        </td>
      )}
      {visibleColumns.grado && (
        <td className={styles.tableCell}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem' }}>
            <span style={{ fontWeight: 600 }}>{gradoObj?.nombre || `Grado ${eva.grado}`}</span>
            <span style={{ fontSize: '0.75rem', color: '#64748b' }}>{nivelGrado}</span>
          </div>
        </td>
      )}
      {(visibleColumns.categoria ?? true) && (
        <td className={styles.tableCell}>
          {categoriaNombre ? (
            <span className={styles.categoriaBadge} title={categoriaNombre.toUpperCase()}>
              {categoriaNombre.toUpperCase()}
            </span>
          ) : (
            <span className={styles.categoriaEmpty}>Sin área</span>
          )}
        </td>
      )}
      {(visibleColumns.alcance ?? true) && (
        <td className={styles.tableCell}>
          <div className={styles.alcanceCellWrap}>
            {!Array.isArray(eva.ugels) || eva.ugels.length === 0 ? (
              <span
                className={styles.alcanceBadgeGeneral}
                title="Disponible para todas las UGELs"
              >
                <RiGlobalLine style={{ fontSize: '0.85rem' }} />
                <span>Todas las UGELs</span>
              </span>
            ) : eva.ugels.length <= 2 ? (
              eva.ugels.map((u: any) => {
                const label = (regionTexto(u) || `UGEL ${u}`).toUpperCase()
                return onSelectUgelFilter ? (
                  <button
                    key={String(u)}
                    type="button"
                    onClick={() => onSelectUgelFilter(String(u))}
                    className={styles.alcanceBadgeSpecific}
                    title={`Exclusiva para ${label} — Clic para filtrar`}
                  >
                    <RiMapPin2Line style={{ fontSize: '0.8rem' }} />
                    <span>{label}</span>
                  </button>
                ) : (
                  <span
                    key={String(u)}
                    className={styles.alcanceBadgeSpecific}
                    title={`Exclusiva para ${label}`}
                  >
                    <RiMapPin2Line style={{ fontSize: '0.8rem' }} />
                    <span>{label}</span>
                  </span>
                )
              })
            ) : (
              <span
                className={styles.alcanceBadgeMultiple}
                title={`Exclusiva para: ${getUgelsTexto(eva.ugels)}`}
              >
                <RiMapPin2Line style={{ fontSize: '0.82rem' }} />
                <span>{eva.ugels.length} UGELs</span>
              </span>
            )}
          </div>
        </td>
      )}
      {visibleColumns.fecha && (
        <td className={styles.tableCell} style={{ position: 'relative' }}>
          {(!puedeAcceder) ? (
            <div className={styles.monthContainer}>
              <span className={styles.monthText}>
                {getMonthName(Number(eva.mesDelExamen))} {eva.añoDelExamen || currentYear}
              </span>
            </div>
          ) : (
            <div style={{ display: 'inline-block', position: 'relative' }}>
              <div
                className={styles.monthContainer}
                style={{
                  opacity: editingMonth && editingMonthId === eva.id ? 0 : 1,
                  pointerEvents: editingMonth && editingMonthId === eva.id ? 'none' : 'auto',
                  cursor: currentUserData?.perfil?.rol === 4 ? 'pointer' : 'default'
                }}
                onClick={currentUserData?.perfil?.rol === 4 ? () => handleEditMonth(eva) : undefined}
                title={currentUserData?.perfil?.rol === 4 ? "Click para editar mes y año de la evaluación" : undefined}
              >
                <span className={styles.monthText}>
                  {getMonthName(Number(eva.mesDelExamen))} {eva.añoDelExamen || currentYear}
                </span>
              </div>
              {editingMonth && editingMonthId === eva.id && (
                <div className={styles.monthEditContainer}>
                  <LocalizationProvider dateAdapter={AdapterDayjs} adapterLocale="es">
                    <DesktopDatePicker
                      views={['year', 'month']}
                      value={dataEvaluacion?.mesDelExamen ? dayjs().month(Number(dataEvaluacion.mesDelExamen)).year(Number(dataEvaluacion.añoDelExamen || currentYear)) : dayjs()}
                      onChange={(newValue: any) => {
                        if (newValue) {
                          setDataEvaluacion({
                            ...dataEvaluacion,
                            mesDelExamen: newValue.month().toString(),
                            añoDelExamen: newValue.year().toString()
                          } as any)
                        }
                      }}
                      slotProps={{
                        textField: {
                          size: 'small',
                        }
                      }}
                    />
                  </LocalizationProvider>
                  <div className={styles.monthEditActions}>
                    <button
                      onClick={() => handleSaveMonth(dataEvaluacion.mesDelExamen || "0", dataEvaluacion.añoDelExamen || currentYear)}
                      className={styles.saveMonthButton}
                      title="Guardar mes"
                    >
                      {updatingMonth ? <RiLoader4Line className={styles.loaderIcon} /> : "✓"}
                    </button>
                    <button
                      onClick={handleCancelEditMonth}
                      className={styles.cancelMonthButton}
                      title="Cancelar"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </td>
      )}
      {visibleColumns.estado && (
        <td className={styles.tableCell} style={{ position: 'relative' }}>
          {!puedeAcceder ? (
            <span className={`${styles.estadoPillTrigger} ${styles.inactiveIcon}`}>
              <MdLock className="w-3.5 h-3.5 shrink-0" />
              <span>Sin acceso</span>
            </span>
          ) : !canChangeEstado ? (
            isActiva ? (
              <span
                className={`${styles.estadoPillTrigger} ${styles.activeIcon}`}
                style={{ cursor: 'default' }}
                title="Evaluación Activa (Abierta para calificar)"
                aria-label="Estado activa (solo lectura)"
              >
                <MdVisibility className="w-3.5 h-3.5 shrink-0" />
                <span>Activa</span>
              </span>
            ) : isCerrada ? (
              <span
                className={`${styles.estadoPillTrigger} ${styles.cerradaIcon}`}
                style={{ cursor: 'default' }}
                title="Evaluación Cerrada (Solo lectura, visible para docentes)"
                aria-label="Estado cerrada (solo lectura)"
              >
                <MdLock className="w-3.5 h-3.5 shrink-0" />
                <span>Cerrada</span>
              </span>
            ) : (
              <span
                className={`${styles.estadoPillTrigger} ${styles.inactiveIcon}`}
                style={{ cursor: 'default' }}
                title="Evaluación Inactiva (Oculta para docentes)"
                aria-label="Estado inactiva (solo lectura)"
              >
                <MdVisibilityOff className="w-3.5 h-3.5 shrink-0" />
                <span>Inactiva</span>
              </span>
            )
          ) : (
            <div ref={estadoMenu.triggerWrapRef} style={{ display: 'inline-block', position: 'relative' }}>
              {isActiva ? (
                <button
                  type="button"
                  onClick={estadoMenu.toggle}
                  className={`${styles.estadoPillTrigger} ${styles.activeIcon}`}
                  title="Evaluación Activa (Abierta para calificar) - Clic para cambiar estado"
                  aria-label="Estado activa. Clic para cambiar estado."
                >
                  <MdVisibility className="w-3.5 h-3.5 shrink-0" />
                  <span>Activa</span>
                </button>
              ) : isCerrada ? (
                <button
                  type="button"
                  onClick={estadoMenu.toggle}
                  className={`${styles.estadoPillTrigger} ${styles.cerradaIcon}`}
                  title="Evaluación Cerrada (Solo lectura, visible para docentes) - Clic para cambiar estado"
                  aria-label="Estado cerrada solo lectura. Clic para cambiar estado."
                >
                  <MdLock className="w-3.5 h-3.5 shrink-0" />
                  <span>Cerrada</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={estadoMenu.toggle}
                  className={`${styles.estadoPillTrigger} ${styles.inactiveIcon}`}
                  title="Evaluación Inactiva (Oculta para docentes) - Clic para cambiar estado"
                  aria-label="Estado inactiva. Clic para cambiar estado."
                >
                  <MdVisibilityOff className="w-3.5 h-3.5 shrink-0" />
                  <span>Inactiva</span>
                </button>
              )}

              {mounted && estadoMenu.isOpen && estadoMenu.pos && typeof document !== 'undefined' && createPortal(
                <div
                  ref={estadoMenu.menuRef}
                  className={`${styles.estadoDropdownMenu} ${estadoMenu.pos.placement === 'top' ? styles.estadoDropdownDropup : ''}`}
                  style={{
                    position: 'fixed',
                    top: `${estadoMenu.pos.top}px`,
                    left: `${estadoMenu.pos.left}px`,
                    zIndex: 9999,
                  }}
                >
                  <div className={styles.estadoDropdownHeader}>
                    <span>Estado para Docentes</span>
                  </div>

                  <button
                    type="button"
                    className={`${styles.estadoDropdownOption} ${isActiva ? styles.estadoOptionActive : ''}`}
                    onClick={() => handleSelectEstado('activa')}
                  >
                    <div className={styles.estadoOptionIconBox} style={{ color: '#10b981', background: 'rgba(16, 185, 129, 0.1)' }}>
                      <MdVisibility />
                    </div>
                    <div className={styles.estadoOptionTextBox}>
                      <span className={styles.estadoOptionTitle}>Activa (Abierta)</span>
                      <span className={styles.estadoOptionDesc}>Visible y permite calificar estudiantes</span>
                    </div>
                    {isActiva && <MdCheck className={styles.estadoCheckIcon} />}
                  </button>

                  <button
                    type="button"
                    className={`${styles.estadoDropdownOption} ${isCerrada ? styles.estadoOptionCerrada : ''}`}
                    onClick={() => handleSelectEstado('cerrada')}
                  >
                    <div className={styles.estadoOptionIconBox} style={{ color: '#d97706', background: 'rgba(217, 119, 6, 0.1)' }}>
                      <MdLock />
                    </div>
                    <div className={styles.estadoOptionTextBox}>
                      <span className={styles.estadoOptionTitle}>Cerrada (Solo lectura)</span>
                      <span className={styles.estadoOptionDesc}>Visible pero bloqueada para ingresar datos</span>
                    </div>
                    {isCerrada && <MdCheck className={styles.estadoCheckIcon} />}
                  </button>

                  <button
                    type="button"
                    className={`${styles.estadoDropdownOption} ${isInactiva ? styles.estadoOptionInactiva : ''}`}
                    onClick={() => handleSelectEstado('inactiva')}
                  >
                    <div className={styles.estadoOptionIconBox} style={{ color: '#6b7280', background: 'rgba(107, 114, 128, 0.1)' }}>
                      <MdVisibilityOff />
                    </div>
                    <div className={styles.estadoOptionTextBox}>
                      <span className={styles.estadoOptionTitle}>Inactiva (Oculta)</span>
                      <span className={styles.estadoOptionDesc}>Oculta completamente para los docentes</span>
                    </div>
                    {isInactiva && <MdCheck className={styles.estadoCheckIcon} />}
                  </button>
                </div>,
                document.body
              )}
            </div>
          )}
        </td>
      )}
      {visibleColumns.reporte && (
        <td className={styles.tableCell}>
          {(puedeAcceder || currentUserData?.perfil?.rol === 5) ? (
            <Link
              prefetch={false}
              href={`/admin/evaluaciones/evaluacion/reporte?id=${currentUserData?.dni}&idEvaluacion=${eva.id}`}
              className={styles.reportLink}
            >
              <MdAnalytics style={{ fontSize: '1rem' }} />
              <span>Ver</span>
            </Link>
          ) : (
            <span className={styles.inactiveIcon}>-</span>
          )}
        </td>
      )}
      {visibleColumns.acciones && (
        <td className={styles.tableCell} style={{ textAlign: 'right' }}>
          {puedeAcceder && currentUserData?.perfil?.rol === 4 ? (
            <div ref={accionesMenu.triggerWrapRef} className={styles.accionesDropdownWrap}>
              <button
                type="button"
                onClick={accionesMenu.toggle}
                className={`${styles.accionesDropdownTrigger} ${accionesMenu.isOpen ? styles.accionesDropdownTriggerOpen : ''}`}
                aria-expanded={accionesMenu.isOpen}
                aria-label={`Acciones para ${eva.nombre || 'evaluación'}`}
                title="Acciones de evaluación"
                data-tour="tour-btn-duplicate-single"
              >
                <MdMoreVert className={styles.accionesTriggerDots} />
              </button>

              {mounted && accionesMenu.isOpen && accionesMenu.pos && typeof document !== 'undefined' && createPortal(
                <div
                  ref={accionesMenu.menuRef}
                  className={`${styles.accionesDropdownMenu} ${accionesMenu.pos.placement === 'top' ? styles.estadoDropdownDropup : ''}`}
                  style={{
                    position: 'fixed',
                    top: `${accionesMenu.pos.top}px`,
                    left: `${accionesMenu.pos.left}px`,
                    zIndex: 9999,
                  }}
                >
                  <div className={styles.accionesDropdownHeader}>
                    <span>Acciones de Evaluación</span>
                  </div>

                  {!eva.realtimeEnabled && <ConsolidationAction eva={eva} menuItem />}

                  <button
                    type="button"
                    className={styles.accionesDropdownOption}
                    onClick={() => {
                      accionesMenu.close()
                      handleOpenDuplicateModal && handleOpenDuplicateModal(eva)
                    }}
                  >
                    <div className={styles.accionesOptionIconBox} style={{ color: 'var(--eva-600, #4f46e5)', background: 'rgba(var(--eva-500-rgb, 99, 102, 241), 0.12)' }}>
                      <MdContentCopy />
                    </div>
                    <div className={styles.estadoOptionTextBox}>
                      <span className={styles.estadoOptionTitle}>Duplicar</span>
                      <span className={styles.estadoOptionDesc}>Copiar preguntas y respuestas</span>
                    </div>
                  </button>

                  <button
                    type="button"
                    className={styles.accionesDropdownOption}
                    onClick={() => {
                      accionesMenu.close()
                      setNameEva(`${eva.nombre}`)
                      handleShowInputUpdate()
                      setIdEva(`${eva.id}`)
                    }}
                  >
                    <div className={styles.accionesOptionIconBox} style={{ color: '#d97706', background: 'rgba(245, 158, 11, 0.12)' }}>
                      <MdEditSquare />
                    </div>
                    <div className={styles.estadoOptionTextBox}>
                      <span className={styles.estadoOptionTitle}>Editar</span>
                      <span className={styles.estadoOptionDesc}>Modificar nombre y categoría</span>
                    </div>
                  </button>

                  <div className={styles.accionesDropdownDivider} />

                  <button
                    type="button"
                    className={`${styles.accionesDropdownOption} ${styles.accionesDropdownOptionDanger}`}
                    onClick={() => {
                      accionesMenu.close()
                      handleShowModalDelete()
                      setIdEva(`${eva.id}`)
                    }}
                  >
                    <div className={styles.accionesOptionIconBox} style={{ color: '#dc2626', background: 'rgba(239, 68, 68, 0.1)' }}>
                      <MdDeleteForever />
                    </div>
                    <div className={styles.estadoOptionTextBox}>
                      <span className={styles.accionesOptionTitleDanger}>Eliminar</span>
                      <span className={styles.estadoOptionDesc}>Borrar evaluación permanentemente</span>
                    </div>
                  </button>
                </div>,
                document.body
              )}
            </div>
          ) : null}
        </td>
      )}
    </tr>
  )
}

export default SortableRow
