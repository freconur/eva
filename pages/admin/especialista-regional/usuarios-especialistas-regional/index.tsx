import React, { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { HiPlus, HiChartBar } from 'react-icons/hi'
import { MdEditSquare } from 'react-icons/md'
import {
  RiCloseLine,
  RiDeleteBinLine,
  RiSearchLine,
  RiUserFollowLine,
  RiUserUnfollowLine,
} from 'react-icons/ri'
import { toast } from 'react-toastify'
import ModalAgregarEspecialista, { EspecialistaData } from './ModalAgregarEspecialista'
import ModalEditarEspecialista from './ModalEditarEspecialista'
import CambiarEstadoUsuarioModal from '@/modals/CambiarEstadoUsuarioModal'
import DesempenoHeroBanner from '@/components/evaluaciones-desempeno/containers/DesempenoHeroBanner'
import { useEspecialistasRegionales } from '@/features/hooks/useEspecialistasRegionales'
import useUsuario from '@/features/hooks/useUsuario'
import { useGlobalContext } from '@/features/context/GlolbalContext'
import { User } from '@/features/types/types'

const EspecialistaRegionales = () => {
  const { currentUserData } = useGlobalContext()
  const { cambiarEstadoUsuario } = useUsuario()
  const [showModal, setShowModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [selectedEspecialista, setSelectedEspecialista] = useState<User | null>(null)
  const [selectedForStatus, setSelectedForStatus] = useState<User | null>(null)
  const [togglingEvolucionDni, setTogglingEvolucionDni] = useState<string | null>(null)
  const [togglingEspUgelDni, setTogglingEspUgelDni] = useState<string | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'activos' | 'inactivos' | 'todos'>('activos')

  const {
    createEspecialistaRegional,
    warningMessage,
    setWarningMessage,
    getEspecialistasRegionales,
    especialistasRegionales,
    updateEspecialistaRegional,
    togglePermisoEvolucionRegional,
    updatePermisosEspecialistasUgelRegional,
    deleteEspecialistaRegional,
  } = useEspecialistasRegionales()

  const isDrep = Number(currentUserData?.rol ?? (currentUserData as any)?.perfil?.rol) === 4

  const handleCreateEspecialista = async (data: EspecialistaData) => {
    try {
      await createEspecialistaRegional(data)
    } catch (error) {
      console.error('Error al crear especialista:', error)
      throw error
    }
  }

  const handleSuccess = () => {
    toast.success('Especialista regional creado exitosamente')
  }

  const handleError = (error: Error) => {
    toast.error(`Error al crear el especialista: ${error.message}`)
  }

  const handleEditEspecialista = (especialista: User) => {
    setSelectedEspecialista(especialista)
    setShowEditModal(true)
  }

  const handleUpdateEspecialista = async (dni: string, data: User) => {
    try {
      await updateEspecialistaRegional(dni, data)
      toast.success('Especialista actualizado exitosamente')
    } catch (error) {
      console.error('Error al actualizar especialista:', error)
      throw error
    }
  }

  const handleDeleteEspecialista = async (dni: string) => {
    try {
      await deleteEspecialistaRegional(dni)
      toast.success('Especialista eliminado exitosamente')
    } catch (error) {
      console.error('Error al eliminar especialista:', error)
      throw error
    }
  }

  const handleTogglePermisoEvolucion = async (especialista: User) => {
    const dni = especialista.dni ? String(especialista.dni).trim() : ''
    if (!dni || togglingEvolucionDni) return

    const nextValue = !Boolean(especialista.permisoEvolucionEstudiantes === true)
    try {
      setTogglingEvolucionDni(dni)
      await togglePermisoEvolucionRegional(dni, nextValue)
      const nombreCompleto =
        `${especialista.nombres || ''} ${especialista.apellidos || ''}`.trim().toUpperCase() || dni
      toast.success(
        nextValue
          ? `Acceso a Evolución de Estudiantes habilitado para ${nombreCompleto}`
          : `Acceso a Evolución de Estudiantes revocado para ${nombreCompleto}`
      )
    } catch (error) {
      console.error('Error al actualizar permiso de evolución:', error)
      toast.error('No se pudo actualizar el permiso de Evolución de Estudiantes')
    } finally {
      setTogglingEvolucionDni(null)
    }
  }

  const handleToggleVerTodosEspUgel = async (especialista: User) => {
    const dni = especialista.dni ? String(especialista.dni).trim() : ''
    if (!dni || togglingEspUgelDni) return

    const nextVerTodos = !Boolean(especialista.permisoVerTodosEspecialistasUgel === true)
    try {
      setTogglingEspUgelDni(dni)
      await updatePermisosEspecialistasUgelRegional(dni, {
        permisoVerTodosEspecialistasUgel: nextVerTodos,
        // Si se revoca ver todos, también se revoca editar todos
        ...(nextVerTodos ? {} : { permisoEditarTodosEspecialistasUgel: false }),
      })
      const nombreCompleto =
        `${especialista.nombres || ''} ${especialista.apellidos || ''}`.trim().toUpperCase() || dni
      toast.success(
        nextVerTodos
          ? `Acceso a todos los Especialistas UGEL habilitado para ${nombreCompleto}`
          : `Acceso a todos los Especialistas UGEL revocado para ${nombreCompleto}`
      )
    } catch (error) {
      console.error('Error al actualizar permiso de ver Especialistas UGEL:', error)
      toast.error('No se pudo actualizar el permiso de Especialistas UGEL')
    } finally {
      setTogglingEspUgelDni(null)
    }
  }

  const handleToggleEditarTodosEspUgel = async (especialista: User) => {
    const dni = especialista.dni ? String(especialista.dni).trim() : ''
    if (!dni || togglingEspUgelDni || !especialista.permisoVerTodosEspecialistasUgel) return

    const nextEditar = !Boolean(especialista.permisoEditarTodosEspecialistasUgel === true)
    try {
      setTogglingEspUgelDni(dni)
      await updatePermisosEspecialistasUgelRegional(dni, {
        permisoEditarTodosEspecialistasUgel: nextEditar,
      })
      const nombreCompleto =
        `${especialista.nombres || ''} ${especialista.apellidos || ''}`.trim().toUpperCase() || dni
      toast.success(
        nextEditar
          ? `Permiso para gestionar todos los Especialistas UGEL habilitado para ${nombreCompleto}`
          : `Permiso para gestionar todos los Especialistas UGEL revocado para ${nombreCompleto}`
      )
    } catch (error) {
      console.error('Error al actualizar permiso de gestionar Especialistas UGEL:', error)
      toast.error('No se pudo actualizar el permiso de gestión')
    } finally {
      setTogglingEspUgelDni(null)
    }
  }

  const handleConfirmToggleStatus = async (
    dni: string,
    targetActivo: boolean,
    motivoBaja?: string
  ) => {
    try {
      await cambiarEstadoUsuario(dni, targetActivo, motivoBaja)
      toast.success(
        targetActivo
          ? 'Cuenta del especialista regional reactivada exitosamente.'
          : 'Especialista regional dado de baja. Se conservó toda su información histórica.'
      )
    } catch (err: any) {
      console.error('Error al cambiar estado del especialista regional:', err)
      toast.error(err?.message || 'No se pudo actualizar el estado de la cuenta.')
      throw err
    }
  }

  const handleEditSuccess = () => {
    setShowEditModal(false)
    setSelectedEspecialista(null)
  }

  const handleEditError = (error: Error) => {
    toast.error(`Error: ${error.message}`)
  }

  useEffect(() => {
    const unsubscribe = getEspecialistasRegionales()
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const statusCounts = useMemo(() => {
    let activos = 0
    let inactivos = 0
    especialistasRegionales.forEach((u) => {
      if (u.activo === false) inactivos += 1
      else activos += 1
    })
    return { activos, inactivos, todos: especialistasRegionales.length }
  }, [especialistasRegionales])

  const filteredEspecialistas = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    return especialistasRegionales.filter((esp) => {
      const isActive = esp.activo !== false
      if (statusFilter === 'activos' && !isActive) return false
      if (statusFilter === 'inactivos' && isActive) return false
      if (!q) return true
      const fullName = `${esp.nombres || ''} ${esp.apellidos || ''}`.toLowerCase()
      const dni = String(esp.dni || '').toLowerCase()
      return fullName.includes(q) || dni.includes(q)
    })
  }, [especialistasRegionales, searchTerm, statusFilter])

  return (
    <div className="min-h-screen w-full bg-slate-50 px-5 sm:px-7 py-6 flex flex-col gap-6">
      <DesempenoHeroBanner
        routeKey="admin_especialistas_regionales"
        paletteTargets={[
          { key: 'especialistas_agregar_directores', label: 'Directores' },
          { key: 'directores_agregar_profesores', label: 'Docentes' },
          { key: 'admin_especialistas_ugel', label: 'Esp. UGEL' },
          { key: 'admin_especialistas_regionales', label: 'Esp. Regional' },
        ]}
        title="GESTIÓN DE ESPECIALISTAS REGIONALES"
        subtitle="Administra, registra, asigna permisos y gestiona el estado de los especialistas regionales"
        badgeTema="Especialistas Regionales"
        colegio="DRE Puno"
        metrics={[
          {
            id: 'activos',
            label: 'Activos',
            value: statusCounts.activos,
            colorTheme: 'emerald',
          },
          {
            id: 'inactivos',
            label: 'De baja',
            value: statusCounts.inactivos,
            colorTheme: 'amber',
          },
          {
            id: 'total',
            label: 'Total',
            value: statusCounts.todos,
            colorTheme: 'blue',
          },
        ]}
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-slate-900 font-bold text-xs sm:text-sm shadow-sm hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer"
            >
              <HiPlus className="w-4 h-4" />
              <span>Agregar Especialista</span>
            </button>
            <Link
              prefetch={false}
              href="/admin/especialista-regional/usuarios-especialistas-regional/reporte"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 text-white border border-white/25 font-semibold text-xs sm:text-sm hover:bg-white/25 transition-all"
            >
              <HiChartBar className="w-4 h-4" />
              <span>Reporte</span>
            </Link>
          </div>
        }
      />

      {/* Barra de búsqueda y filtro de estado */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-md">
          <RiSearchLine className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por DNI, nombres o apellidos..."
            className="w-full pl-10 pr-9 py-2.5 text-sm rounded-xl border border-slate-200 bg-white text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-2 focus:ring-[var(--eva-500,#3b82f6)]/25 focus:border-[var(--eva-500,#3b82f6)]"
          />
          {searchTerm && (
            <button
              type="button"
              onClick={() => setSearchTerm('')}
              aria-label="Limpiar búsqueda"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <RiCloseLine className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200/80">
          <button
            type="button"
            onClick={() => setStatusFilter('activos')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === 'activos'
                ? 'bg-white text-emerald-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Activos ({statusCounts.activos})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('inactivos')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === 'inactivos'
                ? 'bg-white text-amber-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            De baja ({statusCounts.inactivos})
          </button>
          <button
            type="button"
            onClick={() => setStatusFilter('todos')}
            className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              statusFilter === 'todos'
                ? 'bg-white text-slate-800 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Todos ({statusCounts.todos})
          </button>
        </div>
      </div>

      {/* Tabla unificada con paleta monocromática */}
      <div
        className="w-full bg-white rounded-2xl shadow-sm overflow-x-auto"
        style={{ border: '1px solid rgba(var(--eva-200-rgb, 226, 232, 240), 0.85)' }}
      >
        <table className="w-full border-separate border-spacing-0">
          <thead>
            <tr style={{ backgroundColor: 'var(--eva-50, #f8fafc)' }}>
              <th
                className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                style={{
                  color: 'var(--eva-900, #64748b)',
                  borderBottom: '1px solid var(--eva-200, #e2e8f0)',
                }}
              >
                #
              </th>
              <th
                className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                style={{
                  color: 'var(--eva-900, #64748b)',
                  borderBottom: '1px solid var(--eva-200, #e2e8f0)',
                }}
              >
                DNI
              </th>
              <th
                className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                style={{
                  color: 'var(--eva-900, #64748b)',
                  borderBottom: '1px solid var(--eva-200, #e2e8f0)',
                }}
              >
                Nombres
              </th>
              <th
                className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                style={{
                  color: 'var(--eva-900, #64748b)',
                  borderBottom: '1px solid var(--eva-200, #e2e8f0)',
                }}
              >
                Apellidos
              </th>
              <th
                className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                style={{
                  color: 'var(--eva-900, #64748b)',
                  borderBottom: '1px solid var(--eva-200, #e2e8f0)',
                }}
              >
                Evolución de Estudiantes
              </th>
              <th
                className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                style={{
                  color: 'var(--eva-900, #64748b)',
                  borderBottom: '1px solid var(--eva-200, #e2e8f0)',
                }}
              >
                Especialistas UGEL
              </th>
              <th
                className="px-5 py-4 text-left text-xs font-semibold uppercase tracking-wider whitespace-nowrap"
                style={{
                  color: 'var(--eva-900, #64748b)',
                  borderBottom: '1px solid var(--eva-200, #e2e8f0)',
                }}
              >
                Acciones
              </th>
            </tr>
          </thead>
          <tbody>
            {filteredEspecialistas.length > 0 ? (
              filteredEspecialistas.map((especialista, index) => {
                const hasEvolucionPermiso = Boolean(
                  especialista.permisoEvolucionEstudiantes === true
                )
                const hasVerTodosEspUgel = Boolean(
                  especialista.permisoVerTodosEspecialistasUgel === true
                )
                const hasEditarTodosEspUgel = Boolean(
                  hasVerTodosEspUgel && especialista.permisoEditarTodosEspecialistasUgel === true
                )
                const isToggling = togglingEvolucionDni === especialista.dni
                const isTogglingEspUgel = togglingEspUgelDni === especialista.dni
                const isInactive = especialista.activo === false
                const nombreLabel =
                  `${especialista.nombres || ''} ${especialista.apellidos || ''}`
                    .trim()
                    .toUpperCase() ||
                  especialista.dni ||
                  'especialista'

                return (
                  <tr
                    key={especialista.dni || index}
                    className="transition-colors hover:bg-[rgba(var(--eva-50-rgb,248,250,252),0.75)]"
                    style={
                      isInactive
                        ? { opacity: 0.72, backgroundColor: '#fffbeb' }
                        : undefined
                    }
                  >
                    <td className="px-5 py-4 text-sm text-slate-600 border-b border-slate-100">
                      {index + 1}
                    </td>
                    <td className="px-5 py-4 border-b border-slate-100">
                      <span
                        className="inline-block font-mono text-xs font-medium px-2.5 py-1 rounded-lg whitespace-nowrap"
                        style={{
                          backgroundColor: 'var(--eva-50, #f1f5f9)',
                          color: 'var(--eva-800, #64748b)',
                          border: '1px solid var(--eva-200, #e2e8f0)',
                        }}
                      >
                        {especialista.dni || 'N/A'}
                      </span>
                    </td>
                    <td className="px-5 py-4 border-b border-slate-100">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-bold text-slate-800">
                          {(especialista.nombres || 'N/A').toUpperCase()}
                        </span>
                        {isInactive && (
                          <span
                            className="inline-flex items-center w-fit mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200"
                            title={
                              especialista.motivoBaja
                                ? `Motivo: ${especialista.motivoBaja}`
                                : 'Cuenta dada de baja'
                            }
                          >
                            De baja
                            {especialista.motivoBaja ? ` · ${especialista.motivoBaja}` : ''}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm font-semibold text-slate-700 border-b border-slate-100">
                      {(especialista.apellidos || 'N/A').toUpperCase()}
                    </td>
                    <td className="px-5 py-4 border-b border-slate-100">
                      <div className="inline-flex items-center gap-2.5">
                        <button
                          type="button"
                          role="switch"
                          aria-checked={hasEvolucionPermiso}
                          aria-label={`Habilitar Evolución de Estudiantes para ${nombreLabel}`}
                          disabled={isToggling || !especialista.dni}
                          onClick={() => handleTogglePermisoEvolucion(especialista)}
                          style={
                            hasEvolucionPermiso
                              ? { backgroundColor: 'var(--eva-600, #4f46e5)' }
                              : undefined
                          }
                          className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed ${
                            hasEvolucionPermiso ? '' : 'bg-slate-300'
                          }`}
                        >
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                              hasEvolucionPermiso ? 'translate-x-5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                            hasEvolucionPermiso
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                          }`}
                        >
                          {isToggling
                            ? 'Guardando...'
                            : hasEvolucionPermiso
                            ? 'Habilitado'
                            : 'Sin acceso'}
                        </span>
                      </div>
                    </td>
                    <td className="px-5 py-4 border-b border-slate-100">
                      <div className="flex flex-col gap-1.5">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={hasVerTodosEspUgel}
                            aria-label={`Ver todos los Especialistas UGEL para ${nombreLabel}`}
                            disabled={isTogglingEspUgel || !especialista.dni}
                            onClick={() => handleToggleVerTodosEspUgel(especialista)}
                            style={
                              hasVerTodosEspUgel
                                ? { backgroundColor: 'var(--eva-600, #4f46e5)' }
                                : undefined
                            }
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-50 disabled:cursor-not-allowed ${
                              hasVerTodosEspUgel ? '' : 'bg-slate-300'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                hasVerTodosEspUgel ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                          <span className="text-xs font-medium text-slate-700 whitespace-nowrap">
                            Ver todos
                          </span>
                        </div>
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={hasEditarTodosEspUgel}
                            aria-label={`Gestionar todos los Especialistas UGEL para ${nombreLabel}`}
                            disabled={isTogglingEspUgel || !hasVerTodosEspUgel || !especialista.dni}
                            onClick={() => handleToggleEditarTodosEspUgel(especialista)}
                            style={
                              hasEditarTodosEspUgel
                                ? { backgroundColor: 'var(--eva-600, #4f46e5)' }
                                : undefined
                            }
                            className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:opacity-40 disabled:cursor-not-allowed ${
                              hasEditarTodosEspUgel ? '' : 'bg-slate-300'
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                                hasEditarTodosEspUgel ? 'translate-x-4' : 'translate-x-0'
                              }`}
                            />
                          </button>
                          <span
                            className={`text-xs whitespace-nowrap ${
                              hasVerTodosEspUgel ? 'font-medium text-slate-700' : 'text-slate-400'
                            }`}
                          >
                            Editar / eliminar
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4 border-b border-slate-100">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleEditEspecialista(especialista)}
                          title="Editar especialista regional"
                          aria-label={`Editar a ${nombreLabel}`}
                          style={{
                            backgroundColor: 'var(--eva-600, #2563eb)',
                            borderColor: 'var(--eva-600, #2563eb)',
                          }}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-white border shadow-2xs transition-all hover:brightness-90 hover:-translate-y-0.5 cursor-pointer"
                        >
                          <MdEditSquare size={18} />
                        </button>
                        {isDrep && (
                          <button
                            type="button"
                            onClick={() => setSelectedForStatus(especialista)}
                            title={isInactive ? 'Reactivar cuenta' : 'Dar de baja cuenta'}
                            aria-label={
                              isInactive
                                ? `Reactivar cuenta de ${nombreLabel}`
                                : `Dar de baja cuenta de ${nombreLabel}`
                            }
                            style={{
                              backgroundColor: 'var(--eva-600, #2563eb)',
                              borderColor: 'var(--eva-600, #2563eb)',
                            }}
                            className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-white border shadow-2xs transition-all hover:brightness-90 hover:-translate-y-0.5 cursor-pointer"
                          >
                            {isInactive ? (
                              <RiUserFollowLine size={18} />
                            ) : (
                              <RiUserUnfollowLine size={18} />
                            )}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (
                              confirm(
                                `¿Estás seguro de que quieres eliminar a ${nombreLabel}?`
                              )
                            ) {
                              handleDeleteEspecialista(especialista.dni || '')
                            }
                          }}
                          title="Eliminar permanentemente"
                          aria-label={`Eliminar a ${nombreLabel}`}
                          style={{
                            backgroundColor: 'var(--eva-600, #2563eb)',
                            borderColor: 'var(--eva-600, #2563eb)',
                          }}
                          className="inline-flex items-center justify-center w-9 h-9 rounded-xl text-white border shadow-2xs transition-all hover:brightness-90 hover:-translate-y-0.5 cursor-pointer"
                        >
                          <RiDeleteBinLine size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })
            ) : (
              <tr>
                <td colSpan={7} className="px-6 py-16 text-center text-sm text-slate-400">
                  {searchTerm.trim()
                    ? `No se encontraron especialistas regionales que coincidan con "${searchTerm}".`
                    : statusFilter === 'inactivos'
                    ? 'No hay especialistas regionales dados de baja.'
                    : 'No hay especialistas regionales registrados.'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Modal para agregar especialista */}
      <ModalAgregarEspecialista
        isOpen={showModal}
        onClose={() => setShowModal(false)}
        onSubmit={handleCreateEspecialista}
        onSuccess={handleSuccess}
        onError={handleError}
        warningMessage={warningMessage}
        setWarningMessage={setWarningMessage}
      />

      {/* Modal para editar especialista */}
      <ModalEditarEspecialista
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false)
          setSelectedEspecialista(null)
        }}
        onUpdate={handleUpdateEspecialista}
        onDelete={handleDeleteEspecialista}
        onSuccess={handleEditSuccess}
        onError={handleEditError}
        especialista={selectedEspecialista}
        warningMessage={warningMessage}
        setWarningMessage={setWarningMessage}
      />

      {/* Modal para dar de baja / reactivar */}
      <CambiarEstadoUsuarioModal
        isOpen={Boolean(selectedForStatus)}
        user={selectedForStatus}
        onClose={() => setSelectedForStatus(null)}
        onConfirm={handleConfirmToggleStatus}
      />

      <div id="portal-modal" />
    </div>
  )
}

export default EspecialistaRegionales
