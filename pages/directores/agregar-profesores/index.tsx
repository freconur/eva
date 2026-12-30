import PrivateRouteDirectores from '@/components/layouts/PrivateRoutesDirectores'
import { useGlobalContext } from '@/features/context/GlolbalContext'
import useUsuario from '@/features/hooks/useUsuario'
import React, { useEffect, useState } from 'react'
import { RiAddLine, RiLoader4Line, RiUserFollowLine, RiUserSearchLine } from 'react-icons/ri'
import styles from './styles.module.css'
import { useDirectores } from '@/features/hooks/useDirectores'
import UsuariosByRol from '@/components/usuariosByRol'
import { useAgregarEvaluaciones } from '@/features/hooks/useAgregarEvaluaciones'
import DocenteModal from '@/components/modals/DocenteModal'
import ReclamarDocenteModal from '@/components/modals/ReclamarDocenteModal'
import DesempenoHeroBanner from '@/components/evaluaciones-desempeno/containers/DesempenoHeroBanner'
import TableSkeleton from '@/components/common/TableSkeleton'
import { User } from '@/features/types/types'
import { toast } from 'react-toastify'

const AgregarDirectores = () => {
  const [showModal, setShowModal] = useState(false)
  const [activeTab, setActiveTab] = useState<'asignados' | 'coincidentes'>('asignados')
  const [isLoadingDocentes, setIsLoadingDocentes] = useState<boolean>(true)
  const [docentesCoincidentes, setDocentesCoincidentes] = useState<User[]>([])
  const [loadingCoincidentes, setLoadingCoincidentes] = useState<boolean>(false)
  const [coincidentesLoadedKey, setCoincidentesLoadedKey] = useState<string>('')
  const [selectedDocenteToReclamar, setSelectedDocenteToReclamar] = useState<User | null>(null)

  const { getUserData } = useUsuario()
  const { currentUserData, usuariosByRol } = useGlobalContext()
  const { getDocentesByDniDirector, getDocentesCoincidentesByNombreApellido, reclamarDocente } = useDirectores()
  const { getGrades } = useAgregarEvaluaciones()

  useEffect(() => {
    getUserData()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (currentUserData?.dni) {
      setIsLoadingDocentes(true)
      const unsubscribe = getDocentesByDniDirector(
        `${currentUserData.dni}`,
        currentUserData.dniDirectorPredecesor,
        () => setIsLoadingDocentes(false)
      );
      return () => {
        if (typeof unsubscribe === 'function') unsubscribe();
      };
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserData?.dni, currentUserData?.dniDirectorPredecesor])

  useEffect(() => {
    getGrades()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Clave estable basada en la lista de DNIs/identificadores para evitar peticiones duplicadas o bucles infinitos
  const usuariosByRolKey = JSON.stringify(
    (usuariosByRol || []).map(u => u.dni || `${u.nombres}-${u.apellidos}`)
  )

  // Carga diferida (lazy-load): solo consultar coincidencias cuando el usuario abre esa pestaña
  useEffect(() => {
    if (activeTab !== 'coincidentes') return
    if (coincidentesLoadedKey === usuariosByRolKey) return

    if (usuariosByRol && usuariosByRol.length > 0) {
      let isMounted = true
      setLoadingCoincidentes(true)
      getDocentesCoincidentesByNombreApellido(usuariosByRol)
        .then((data) => {
          if (isMounted) {
            setDocentesCoincidentes(data)
            setCoincidentesLoadedKey(usuariosByRolKey)
          }
        })
        .catch((err) => {
          console.error("Error al buscar coincidencias por nombre y apellido:", err)
        })
        .finally(() => {
          if (isMounted) setLoadingCoincidentes(false)
        })
      return () => {
        isMounted = false
      }
    } else {
      setDocentesCoincidentes([])
      setCoincidentesLoadedKey(usuariosByRolKey)
      setLoadingCoincidentes(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, usuariosByRolKey, coincidentesLoadedKey])

  const handleConfirmReclamar = async () => {
    if (!selectedDocenteToReclamar || !selectedDocenteToReclamar.dni || !currentUserData?.dni) {
      toast.error('Ocurrió un error al identificar al docente o director.')
      return
    }

    try {
      await reclamarDocente(
        String(selectedDocenteToReclamar.dni),
        String(currentUserData.dni),
        selectedDocenteToReclamar.dniDirector
      )
      toast.success(`Docente ${selectedDocenteToReclamar.nombres} ${selectedDocenteToReclamar.apellidos} reclamado e incorporado exitosamente a tu plantilla académica.`)
      setSelectedDocenteToReclamar(null)
    } catch (error: any) {
      console.error('Error al reclamar docente:', error)
      toast.error(error.message || 'No se pudo reclamar el docente. Intenta nuevamente.')
    }
  }

  const totalDocentes = usuariosByRol?.length || 0
  const docentesActivosCount = (usuariosByRol || []).filter((u) => u.activo !== false).length
  const docentesInactivosCount = totalDocentes - docentesActivosCount

  return (
    <div className={styles.container}>
      <DesempenoHeroBanner
        routeKey="directores_agregar_profesores"
        paletteTargets={[
          { key: 'especialistas_agregar_directores', label: 'Directores' },
          { key: 'directores_agregar_profesores', label: 'Docentes' },
          { key: 'admin_especialistas_ugel', label: 'Esp. UGEL' },
          { key: 'admin_especialistas_regionales', label: 'Esp. Regional' },
        ]}
        title="GESTIÓN DE PROFESORES"
        subtitle="Administra, registra y gestiona el estado de los docentes de tu institución"
        badgeTema="Gestión Docente"
        colegio={currentUserData?.institucion || 'Institución Educativa'}
        metrics={[
          {
            id: 'activos',
            label: 'Activos',
            value: docentesActivosCount,
            colorTheme: 'emerald',
          },
          {
            id: 'inactivos',
            label: 'De baja',
            value: docentesInactivosCount,
            colorTheme: 'amber',
          },
          {
            id: 'total',
            label: 'Total',
            value: totalDocentes,
            colorTheme: 'blue',
          },
        ]}
        actions={
          <button
            type="button"
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-slate-900 font-bold text-xs sm:text-sm shadow-sm hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer"
          >
            <RiAddLine size={18} />
            <span>Registrar Profesor</span>
          </button>
        }
      />

      <div className={styles.mainContent}>
        <div className={styles.tabsContainer}>
          <button
            className={`${styles.tabBtn} ${activeTab === 'asignados' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('asignados')}
          >
            <RiUserFollowLine size={18} />
            <span>Docentes Asignados</span>
            <span className={styles.tabBadge}>{usuariosByRol?.length || 0}</span>
          </button>
          <button
            className={`${styles.tabBtn} ${activeTab === 'coincidentes' ? styles.activeTab : ''}`}
            onClick={() => setActiveTab('coincidentes')}
          >
            <RiUserSearchLine size={18} />
            <span>Coincidencias (Nombre/Apellido)</span>
            <span className={styles.tabBadge}>
              {loadingCoincidentes ? (
                <RiLoader4Line className={styles.badgeSpinner} title="Buscando coincidencias..." />
              ) : coincidentesLoadedKey ? (
                docentesCoincidentes.length
              ) : (
                'Ver'
              )}
            </span>
          </button>
        </div>

        {activeTab === 'asignados' && (
          <UsuariosByRol usuariosByRol={usuariosByRol} isLoading={isLoadingDocentes} />
        )}

        {activeTab === 'coincidentes' && (
          loadingCoincidentes ? (
            <TableSkeleton
              columns={['Docente', 'DNI', 'Rol', 'UGEL', 'Provincia', 'Nivel', 'Área', 'Tipo', 'Gestión', 'Grados', 'Estudiantes', 'Secciones', 'Acciones']}
              rows={5}
              actionButtons={1}
              showMobileCards
            />
          ) : (
            <UsuariosByRol
              usuariosByRol={docentesCoincidentes}
              onReclamarDocente={(user) => setSelectedDocenteToReclamar(user)}
            />
          )
        )}
      </div>

      <div id="portal-modal" />

      {showModal && (
        <DocenteModal
          onClose={() => setShowModal(false)}
        />
      )}

      {selectedDocenteToReclamar && (
        <ReclamarDocenteModal
          docente={selectedDocenteToReclamar}
          onClose={() => setSelectedDocenteToReclamar(null)}
          onConfirm={handleConfirmReclamar}
        />
      )}
    </div>
  )
}

export default AgregarDirectores
AgregarDirectores.Auth = PrivateRouteDirectores