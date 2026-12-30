import PrivateRouteAdmins from '@/components/layouts/PrivateRoutes'
import { useGlobalContext } from '@/features/context/GlolbalContext'
import useUsuario from '@/features/hooks/useUsuario'
import React, { useEffect, useMemo, useState } from 'react'
import { doc, getFirestore, onSnapshot } from 'firebase/firestore'
import { RiLoader4Line, RiAddLine, RiGroupLine, RiUserStarLine } from 'react-icons/ri'
import styles from './agregarEspecialista.module.css'
import UpdateUsuarioEspecialista from '@/modals/updateUsuarioEspecialista'
import DeleteUsuario from '@/modals/deleteUsuario'
import AdminEspecialistaModal from '@/components/modals/AdminEspecialistaModal'
import DesempenoHeroBanner from '@/components/evaluaciones-desempeno/containers/DesempenoHeroBanner'
import { genero, tipoEspecialista } from '@/fuctions/regiones'
import useEvaluacionCurricular from '@/features/hooks/useEvaluacionCurricular'
import TablaUsuariosAdminEspecialistas from '@/components/curricular/tablas/tablaUsuariosAdmin'
import { nivelInstitucion } from '@/fuctions/regiones'
// Tipos para el formulario
type FormValues = {
  dni: string;
  region: number;
  nombres: string;
  apellidos: string;
  genero: string;
  tipoEspecialista: number;
  nivelDeInstitucion: number[];
}

// Componente de Input reutilizable
const FormInput = ({ label, register, errors, name, type = "text", placeholder, validation }: {
  label: string;
  register: any;
  errors: any;
  name: keyof FormValues;
  type?: string;
  placeholder: string;
  validation: any;
}) => (
  <div className={styles.formGroup}>
    <label className={styles.label} htmlFor={name}>{label}:</label>
    <input
      id={name}
      {...register(name, validation)}
      className={styles.input}
      type={type}
      placeholder={placeholder}
    />
    {errors[name] && (
      <span className={styles.error}>{errors[name].message as string}</span>
    )}
  </div>
)

// Componente de Select reutilizable
const FormSelect = ({ label, register, errors, name, options }: {
  label: string;
  register: any;
  errors: any;
  name: keyof FormValues;
  options: Array<{ codigo: number; region: string }>;
}) => (
  <div className={styles.formGroup}>
    <label className={styles.label} htmlFor={name}>{label}:</label>
    <select
      id={name}
      {...register(name, { required: { value: true, message: `${label} es requerido` } })}
      className={styles.select}
    >
      <option value="">--{label.toUpperCase()}--</option>
      {options?.map((region) => (
        <option key={region.codigo} value={Number(region.codigo)}>
          {region.region?.toUpperCase()}
        </option>
      ))}
    </select>
    {errors[name] && (
      <span className={styles.error}>{errors[name].message as string}</span>
    )}
  </div>
)

// Componente de Checkbox reutilizable para niveles de institución
const FormCheckbox = ({ label, register, errors, name, options }: {
  label: string;
  register: any;
  errors: any;
  name: keyof FormValues;
  options: Array<{ id: number; name: string }>;
}) => (
  <div className={styles.formGroup}>
    <label className={styles.label}>{label}:</label>
    <div className={styles.checkboxContainer}>
      {options?.map((option) => (
        <div key={option.id} className={styles.checkboxItem}>
          <input
            type="checkbox"
            id={`${name}-${option.id}`}
            value={option.id}
            {...register(name, {
              setValueAs: (value: string[]) => {
                // Convertir los valores string a números
                return value ? value.map(v => Number(v)) : [];
              }
            })}
            className={styles.checkbox}
          />
          <label htmlFor={`${name}-${option.id}`} className={styles.checkboxLabel}>
            {option.name.charAt(0).toUpperCase() + option.name.slice(1)}
          </label>
        </div>
      ))}
    </div>
    {errors[name] && (
      <span className={styles.error}>{errors[name].message as string}</span>
    )}
  </div>
)

const AgregareEspecialista = () => {
  const { getUserData, getRegiones } = useUsuario()
  const [idUsuario, setIdUsuario] = useState<string>("")
  const { loaderPages, docentesDeDirectores, currentUserData } = useGlobalContext()
  const [showModalActualizarEspecialista, setShowModalActualizarEspecialista] = useState<boolean>(false)
  const { getUsuariosToAdmin } = useEvaluacionCurricular()
  const [showModalDeleteUsuario, setShowModalDeleteUsuario] = useState<boolean>(false)
  const [showModalCrearEspecialista, setShowModalCrearEspecialista] = useState<boolean>(false)
  const [activeScopeTab, setActiveScopeTab] = useState<'todos' | 'propios'>('todos')
  const [isLoadingEspecialistas, setIsLoadingEspecialistas] = useState<boolean>(true)

  const userRol = Number(currentUserData?.rol ?? (currentUserData as any)?.perfil?.rol)
  const isEspecialistaRegional = userRol === 5

  const [permisoVerTodos, setPermisoVerTodos] = useState<boolean>(
    Boolean(currentUserData?.permisoVerTodosEspecialistasUgel === true)
  )
  const [permisoEditarTodos, setPermisoEditarTodos] = useState<boolean>(
    Boolean(
      currentUserData?.permisoVerTodosEspecialistasUgel === true &&
      currentUserData?.permisoEditarTodosEspecialistasUgel === true
    )
  )

  useEffect(() => {
    getUserData()
    getRegiones()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Escucha en tiempo real de los permisos individuales para Especialista Regional (rol 5)
  useEffect(() => {
    if (!isEspecialistaRegional) {
      setPermisoVerTodos(false)
      setPermisoEditarTodos(false)
      return
    }
    const dni = currentUserData?.dni ? String(currentUserData.dni).trim() : ''
    if (!dni) return

    const db = getFirestore()
    const userRef = doc(db, 'usuarios', dni)
    const unsubscribe = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data()
          const canView = Boolean(data?.permisoVerTodosEspecialistasUgel === true)
          const canEdit = Boolean(canView && data?.permisoEditarTodosEspecialistasUgel === true)
          setPermisoVerTodos(canView)
          setPermisoEditarTodos(canEdit)
        }
      },
      (err) => {
        console.error('Error al escuchar permisos de Especialistas UGEL:', err)
      }
    )

    return () => unsubscribe()
  }, [isEspecialistaRegional, currentUserData?.dni])

  useEffect(() => {
    if (userRol) {
      setIsLoadingEspecialistas(true)
      const unsubscribe = getUsuariosToAdmin(
        userRol,
        isEspecialistaRegional && permisoVerTodos,
        () => setIsLoadingEspecialistas(false)
      )
      return () => {
        if (typeof unsubscribe === 'function') unsubscribe()
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userRol, currentUserData?.dni, isEspecialistaRegional, permisoVerTodos])

  const propiosEspecialistas = useMemo(() => {
    if (!isEspecialistaRegional || !currentUserData?.dni) return docentesDeDirectores || []
    return (docentesDeDirectores || []).filter(
      (u) => String(u.dniEspecialistaRegional || '') === String(currentUserData.dni)
    )
  }, [docentesDeDirectores, isEspecialistaRegional, currentUserData?.dni])

  const especialistasVisibles = useMemo(() => {
    if (isEspecialistaRegional && permisoVerTodos) {
      return activeScopeTab === 'propios' ? propiosEspecialistas : docentesDeDirectores || []
    }
    return docentesDeDirectores || []
  }, [isEspecialistaRegional, permisoVerTodos, activeScopeTab, propiosEspecialistas, docentesDeDirectores])

  const handleShowModal = () => {
    setShowModalActualizarEspecialista(!showModalActualizarEspecialista)
  }
  const handleShowModalDelete = () => {
    setShowModalDeleteUsuario(!showModalDeleteUsuario)
  }

  const handleShowModalCrear = () => {
    setShowModalCrearEspecialista(!showModalCrearEspecialista)
  }

  if (loaderPages) {
    return (
      <div className={styles.loaderContainer}>
        <div className={styles.loaderContent}>
          <RiLoader4Line className={styles.loaderIcon} />
          <span className={styles.loaderText}>...cargando</span>
        </div>
      </div>
    )
  }
  const totalEspecialistas = especialistasVisibles.length
  const especialistasActivos = especialistasVisibles.filter((u) => u.activo !== false).length
  const especialistasInactivos = totalEspecialistas - especialistasActivos

  return (
    <div className={styles.container}>
      {showModalActualizarEspecialista && <UpdateUsuarioEspecialista idUsuario={idUsuario} handleShowModal={handleShowModal} />}
      {showModalDeleteUsuario && <DeleteUsuario idUsuario={idUsuario} handleShowModalDelete={handleShowModalDelete} />}
      {showModalCrearEspecialista && <AdminEspecialistaModal onClose={handleShowModalCrear} />}

      <DesempenoHeroBanner
        routeKey="admin_especialistas_ugel"
        paletteTargets={[
          { key: 'especialistas_agregar_directores', label: 'Directores' },
          { key: 'directores_agregar_profesores', label: 'Docentes' },
          { key: 'admin_especialistas_ugel', label: 'Esp. UGEL' },
          { key: 'admin_especialistas_regionales', label: 'Esp. Regional' },
        ]}
        title="GESTIÓN DE ESPECIALISTAS UGEL"
        subtitle="Administra, registra y gestiona el estado de los especialistas UGEL de la región"
        badgeTema="Gestión de Especialistas"
        colegio="DRE Puno"
        metrics={[
          {
            id: 'activos',
            label: 'Activos',
            value: especialistasActivos,
            colorTheme: 'emerald',
          },
          {
            id: 'inactivos',
            label: 'De baja',
            value: especialistasInactivos,
            colorTheme: 'amber',
          },
          {
            id: 'total',
            label: 'Total',
            value: totalEspecialistas,
            colorTheme: 'blue',
          },
        ]}
        actions={
          <button
            type="button"
            onClick={handleShowModalCrear}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-slate-900 font-bold text-xs sm:text-sm shadow-sm hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer"
          >
            <RiAddLine size={18} />
            <span>Registrar Especialista</span>
          </button>
        }
      />

      <div className={styles.mainContent}>
        {isEspecialistaRegional && permisoVerTodos && (
          <div className="flex flex-wrap items-center gap-2 mb-4 pb-2 border-b border-slate-200">
            <button
              type="button"
              onClick={() => setActiveScopeTab('todos')}
              style={
                activeScopeTab === 'todos'
                  ? {
                      color: 'var(--eva-700, #2563eb)',
                      backgroundColor: 'var(--eva-50, #eff6ff)',
                      borderColor: 'var(--eva-200, #bfdbfe)',
                    }
                  : undefined
              }
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                activeScopeTab === 'todos'
                  ? ''
                  : 'text-slate-600 bg-transparent border-transparent hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <RiGroupLine className="w-4 h-4" />
              <span>Todos los Especialistas UGEL</span>
              <span
                style={
                  activeScopeTab === 'todos'
                    ? { backgroundColor: 'var(--eva-600, #2563eb)', color: '#ffffff' }
                    : undefined
                }
                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  activeScopeTab === 'todos' ? '' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {docentesDeDirectores?.length || 0}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveScopeTab('propios')}
              style={
                activeScopeTab === 'propios'
                  ? {
                      color: 'var(--eva-700, #2563eb)',
                      backgroundColor: 'var(--eva-50, #eff6ff)',
                      borderColor: 'var(--eva-200, #bfdbfe)',
                    }
                  : undefined
              }
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border transition-all cursor-pointer ${
                activeScopeTab === 'propios'
                  ? ''
                  : 'text-slate-600 bg-transparent border-transparent hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <RiUserStarLine className="w-4 h-4" />
              <span>Mis Especialistas</span>
              <span
                style={
                  activeScopeTab === 'propios'
                    ? { backgroundColor: 'var(--eva-600, #2563eb)', color: '#ffffff' }
                    : undefined
                }
                className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                  activeScopeTab === 'propios' ? '' : 'bg-slate-200 text-slate-600'
                }`}
              >
                {propiosEspecialistas.length}
              </span>
            </button>
          </div>
        )}

        <TablaUsuariosAdminEspecialistas
          rol={1}
          docentesDeDirectores={especialistasVisibles}
          canManageAll={!isEspecialistaRegional || permisoEditarTodos}
          isLoading={isLoadingEspecialistas}
        />
      </div>
      <div id="portal-modal" />
    </div>
  )
}

export default AgregareEspecialista
AgregareEspecialista.Auth = PrivateRouteAdmins