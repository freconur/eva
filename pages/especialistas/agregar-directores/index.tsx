import PrivateRouteEspecialista from '@/components/layouts/PrivateRoutesEspecialista'
import { useGlobalContext } from '@/features/context/GlolbalContext'
import useUsuario from '@/features/hooks/useUsuario'
import DeleteUsuario from '@/modals/deleteUsuario'
import UpdateUsuarioDirector from '@/modals/updateUsuarioDirector'
import CambiarEstadoUsuarioModal from '@/modals/CambiarEstadoUsuarioModal'
import React, { useEffect, useRef, useState, useMemo } from 'react'
import { RiAddLine, RiSearchLine, RiLoader4Line, RiCloseLine } from 'react-icons/ri'
import { MdEditSquare } from 'react-icons/md'
import { toast } from 'react-toastify'
import { User } from '@/features/types/types'
import useEvaluacionCurricular, { invalidateDirectoresUgelCache } from '@/features/hooks/useEvaluacionCurricular'
import TablaDirectores from '@/components/curricular/tablas/tablaDirectores'
import DirectorModal from '@/components/modals/DirectorModal'
import CustomDropdown from '@/components/common/CustomDropdown'
import DesempenoHeroBanner from '@/components/evaluaciones-desempeno/containers/DesempenoHeroBanner'
import styles from './agregar-directores.module.css'
import { regiones, regionTexto } from '@/fuctions/regiones'

const AgregarDirectores = () => {
  const { getUserData, getRegiones, cambiarEstadoUsuario } = useUsuario()
  const { currentUserData, docentesDeDirectores, resultadoBusquedaUsuario, warningDataDocente } = useGlobalContext()
  const { getDirectoresTabla, getDirectoresBySearch, getTotalDirectoresCount, getDirectorFromEspecialistaCurricular } = useEvaluacionCurricular()
  const [showModal, setShowModal] = useState<boolean>(false)
  const [idUsuario, setIdUsuario] = useState<string>("")
  const [showDeleteUsuario, setShowDeleteUsuario] = useState<boolean>(false)
  const [selectedSearchUserForStatus, setSelectedSearchUserForStatus] = useState<User | null>(null)
  const [searchResultOverride, setSearchResultOverride] = useState<{ dni: string; activo: boolean; motivoBaja?: string } | null>(null)
  const [regionId, setRegionId] = useState<number | undefined>(undefined)
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [isSearching, setIsSearching] = useState(false)
  const [isInitialLoading, setIsInitialLoading] = useState(true)
  const [totalGlobal, setTotalGlobal] = useState<number>(0)
  const [totalRegion, setTotalRegion] = useState<number>(0)
  const [activePopup, setActivePopup] = useState<string | null>(null)
  const [showPopupsHelp, setShowPopupsHelp] = useState(true)
  const searchInputRef = useRef<HTMLInputElement | null>(null)

  // Atajo global Ctrl + K (o Cmd + K en Mac) para enfocar el buscador unificado
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        searchInputRef.current?.focus()
        searchInputRef.current?.select()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    const saved = localStorage.getItem('hideDirectorsPopups_v2')
    if (saved === 'true') {
      setShowPopupsHelp(false)
    }
  }, [])

  useEffect(() => {
    if (!showPopupsHelp) {
      setActivePopup(null)
      return
    }

    if (currentUserData.rol === 4 || currentUserData.rol === 5) {
      if (!regionId) {
        setActivePopup('ugel')
      } else if (regionId && !searchTerm.trim()) {
        setActivePopup('search')
      } else {
        setActivePopup(null)
      }
    } else if (currentUserData.rol === 1) {
      if (!searchTerm.trim()) {
        setActivePopup('search')
      } else {
        setActivePopup(null)
      }
    }
  }, [regionId, searchTerm, currentUserData.rol, showPopupsHelp])

  const closePopup = () => {
    setActivePopup(null)
  }

  const disablePopupsPermanently = () => {
    setShowPopupsHelp(false)
    localStorage.setItem('hideDirectorsPopups_v2', 'true')
  }

  // UseEffects for data loading
  useEffect(() => {
    getUserData()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Lógica de Debouncing para la búsqueda en Firestore
  useEffect(() => {
    // Solo activamos isSearching en el input si NO hay región Y NO es rol 1 (búsqueda en Firestore)
    const isRemoteSearch = !regionId && currentUserData.rol !== 1;
    if (searchTerm.trim() && isRemoteSearch) {
      setIsSearching(true)
    }
    const handler = setTimeout(() => {
      setDebouncedSearch(searchTerm)
    }, 500)
    return () => clearTimeout(handler)
  }, [searchTerm, regionId, currentUserData.rol])

  // Efecto para cargar datos base (cuando cambia la región o se limpia la búsqueda)
  useEffect(() => {
    let isMounted = true
    let unsubscribe: (() => void) | undefined

    const loadData = async () => {
      if (currentUserData.dni) {
        // Para rol 1, siempre cargamos sus datos base (ya filtrados por su UGEL)
        // Para otros roles, cargamos si no hay búsqueda o hay una región seleccionada
        const shouldLoadBase = currentUserData.rol === 1 || !debouncedSearch.trim() || regionId;

        if (shouldLoadBase) {
          setIsSearching(true)
          unsubscribe = await getDirectoresTabla(currentUserData, regionId, () => {
            if (isMounted) {
              setIsSearching(false)
              setIsInitialLoading(false)
            }
          })
        }
      }
    }
    loadData()
    return () => {
      isMounted = false
      if (typeof unsubscribe === 'function') unsubscribe()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserData.dni, regionId, debouncedSearch === '', currentUserData.rol])

  // Efecto para búsqueda remota (Solo cuando NO hay región Y NO es rol 1)
  useEffect(() => {
    const remoteSearch = async () => {
      const isRemoteSearch = !regionId && currentUserData.rol !== 1;
      if (currentUserData.dni && isRemoteSearch && debouncedSearch.trim()) {
        setIsSearching(true)
        await getDirectoresBySearch(currentUserData, debouncedSearch, undefined)
        setIsSearching(false)
      }
    }
    remoteSearch()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch, regionId, currentUserData.rol])

  const normalizeForSearch = (value?: string | number | null): string => {
    if (value === undefined || value === null) return ''
    return String(value)
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
  }

  const docentesParaMostrar = useMemo(() => {
    // Si es rol 1 (Especialista UGEL) o hay una región seleccionada, filtramos inteligentemente en memoria
    const isMemorySearch = currentUserData.rol === 1 || Boolean(regionId)
    const cleanQuery = normalizeForSearch(searchTerm)

    if (!isMemorySearch || !cleanQuery) {
      return docentesDeDirectores
    }

    const tokens = cleanQuery.split(/\s+/).filter(Boolean)
    if (tokens.length === 0) return docentesDeDirectores

    const scored: Array<{ item: User; score: number }> = []

    for (const d of docentesDeDirectores) {
      const dni = normalizeForSearch(d.dni)
      const nombres = normalizeForSearch(d.nombres)
      const apellidos = normalizeForSearch(d.apellidos)
      const institucion = normalizeForSearch(d.institucion)
      const distrito = normalizeForSearch(d.distrito)
      const fullName = `${nombres} ${apellidos}`.trim()
      const combined = `${dni} ${nombres} ${apellidos} ${institucion} ${distrito}`

      // Todos los tokens deben coincidir en al menos uno de los campos
      const allMatch = tokens.every((token) => combined.includes(token))
      if (!allMatch) continue

      // Puntuación de relevancia para mostrar los resultados más exactos primero
      let score = 0
      if (dni === cleanQuery) score += 120
      else if (dni.startsWith(cleanQuery)) score += 90
      else if (dni.includes(cleanQuery)) score += 60

      if (institucion.startsWith(cleanQuery)) score += 80
      else if (institucion.includes(cleanQuery)) score += 50

      if (fullName.startsWith(cleanQuery) || apellidos.startsWith(cleanQuery)) score += 75
      else if (fullName.includes(cleanQuery)) score += 45

      tokens.forEach((token) => {
        if (dni.startsWith(token)) score += 20
        if (institucion.startsWith(token)) score += 15
        if (nombres.startsWith(token) || apellidos.startsWith(token)) score += 15
      })

      scored.push({ item: d, score })
    }

    scored.sort((a, b) => b.score - a.score)
    return scored.map((entry) => entry.item)
  }, [docentesDeDirectores, searchTerm, regionId, currentUserData.rol])

  useEffect(() => {
    const fetchCounts = async () => {
      if (currentUserData.rol === 4 || currentUserData.rol === 5) {
        const global = await getTotalDirectoresCount()
        setTotalGlobal(global)
      }
    }
    fetchCounts()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUserData.rol])

  useEffect(() => {
    const fetchRegionCount = async () => {
      // Determinamos qué región contar: la seleccionada manualmente o la del usuario si es rol 1
      const targetRegion = regionId || (currentUserData.rol === 1 ? currentUserData.region : undefined);

      if (targetRegion) {
        const regionCount = await getTotalDirectoresCount(targetRegion)
        setTotalRegion(regionCount)
      } else {
        setTotalRegion(totalGlobal)
      }
    }
    fetchRegionCount()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [regionId, currentUserData.rol, currentUserData.region, totalGlobal])

  const handleShowModalDelete = () => {
    setShowDeleteUsuario(!showDeleteUsuario)
  }

  const handleShowModal = () => {
    setShowModal(!showModal)
  }

  const [showCreateModal, setShowCreateModal] = useState(false)

  return (
    <>
      <div className={styles.container}>
        {/* Modal for Updating Director */}
        {
          showModal &&
          <UpdateUsuarioDirector idUsuario={idUsuario} handleShowModal={handleShowModal} />
        }

        {/* Modal for Deleting Director */}
        {
          showDeleteUsuario &&
          <DeleteUsuario idUsuario={idUsuario} handleShowModalDelete={handleShowModalDelete} />
        }

        {/* Modal for Creating Director */}
        {showCreateModal && (
          <DirectorModal
            onClose={() => {
              invalidateDirectoresUgelCache(regionId)
              setShowCreateModal(false)
            }}
          />
        )}

        <DesempenoHeroBanner
          routeKey="especialistas_agregar_directores"
          paletteTargets={[
            { key: 'especialistas_agregar_directores', label: 'Directores' },
            { key: 'directores_agregar_profesores', label: 'Docentes' },
            { key: 'admin_especialistas_ugel', label: 'Esp. UGEL' },
            { key: 'admin_especialistas_regionales', label: 'Esp. Regional' },
          ]}
          title="GESTIÓN DE DIRECTIVOS"
          subtitle="Administra, registra y gestiona el estado de los directores de tu jurisdicción"
          badgeTema="Gestión de Directivos"
          colegio={
            currentUserData?.rol === 4
              ? 'DRE Puno'
              : currentUserData?.region
              ? `UGEL ${regionTexto(String(currentUserData.region))}`
              : 'UGEL'
          }
          metrics={
            currentUserData?.rol === 1
              ? [
                  {
                    id: 'ugel',
                    label: 'En esta UGEL',
                    value: totalRegion,
                    colorTheme: 'emerald',
                  },
                ]
              : [
                  {
                    id: 'ugel',
                    label: 'En esta UGEL',
                    value: totalRegion,
                    colorTheme: 'emerald',
                  },
                  {
                    id: 'global',
                    label: 'Total Global',
                    value: totalGlobal,
                    colorTheme: 'blue',
                  },
                ]
          }
          actions={
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-slate-900 font-bold text-xs sm:text-sm shadow-sm hover:bg-slate-50 active:scale-[0.98] transition-all cursor-pointer"
            >
              <RiAddLine size={18} />
              <span>Registrar Director</span>
            </button>
          }
        />



        <div className={styles.filtersContainer}>
          {(currentUserData.rol === 4 || currentUserData.rol === 5) && (
            <div className={styles.filterGroup}>
              <CustomDropdown
                label="Filtrar por UGEL / Región:"
                options={regiones}
                value={regionId}
                onChange={(val) => {
                  setRegionId(val)
                }}
                placeholder="Todas las regiones"
              />
              {activePopup === 'ugel' && (
                <div className={styles.popupContainerInline}>
                  <div className={styles.tourArrow}></div>
                  <div className={styles.tourCardCompact}>
                    <div className={styles.tourContentCompact}>
                      <p>📍 <strong>Selecciona una región</strong> para obtener búsquedas más precisas.</p>
                      <button className={styles.dontShowAgainBtn} onClick={disablePopupsPermanently}>
                        No volver a mostrar
                      </button>
                    </div>
                    <button className={styles.popupCloseBtn} onClick={closePopup}>&times;</button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className={styles.filterGroup} style={{ flex: '1 1 380px', maxWidth: '520px' }}>
            <label htmlFor="searchInput" className={styles.filterLabel}>Buscar directivo:</label>
            <div className={styles.searchWrapper} style={{ width: '100%' }}>
              {isSearching && !regionId && currentUserData.rol !== 1 ? (
                <RiLoader4Line className={`${styles.searchIcon} ${styles.spinner}`} />
              ) : (
                <RiSearchLine className={styles.searchIcon} />
              )}
              <input
                ref={searchInputRef}
                id="searchInput"
                type="text"
                placeholder="Buscar por institución, nombre, apellido o DNI..."
                className={styles.filterSelect}
                style={{ width: '100%', paddingRight: searchTerm ? '5.25rem' : '4.5rem' }}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape' && searchTerm) {
                    setSearchTerm('')
                  }
                }}
              />
              <div className="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                {searchTerm && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchTerm('')
                      searchInputRef.current?.focus()
                    }}
                    title="Limpiar búsqueda (Esc)"
                    aria-label="Limpiar búsqueda"
                    className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                  >
                    <RiCloseLine size={16} />
                  </button>
                )}
                <kbd
                  className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[11px] font-semibold text-slate-500 bg-slate-100 border border-slate-200 rounded-md select-none pointer-events-none"
                  title="Presiona Ctrl + K para buscar"
                >
                  Ctrl K
                </kbd>
              </div>
            </div>
            {activePopup === 'search' && (
              <div className={styles.popupContainerInline}>
                <div className={styles.tourArrow}></div>
                <div className={styles.tourCardCompact}>
                  <div className={styles.tourContentCompact}>
                    <p>🔍 <strong>¡Listo!</strong> Presiona <strong>Ctrl + K</strong> para buscar por institución, nombre, apellido o DNI.</p>
                    <button className={styles.dontShowAgainBtn} onClick={disablePopupsPermanently}>
                      No volver a mostrar
                    </button>
                  </div>
                  <button className={styles.popupCloseBtn} onClick={closePopup}>&times;</button>
                </div>
              </div>
            )}
          </div>

          <div className={styles.statsPillsContainer}>
            <div className={styles.statsPillUgel}>
              EN ESTA UGEL: <span className={styles.statsPillValue}>{totalRegion}</span>
            </div>
            {currentUserData.rol !== 1 && (
              <div className={styles.statsPillGlobal}>
                TOTAL GLOBAL: <span className={styles.statsPillValue}>{totalGlobal}</span>
              </div>
            )}
          </div>
        </div>

        <div className={styles.mainContent}>
          <TablaDirectores
            rol={2}
            docentesDeDirectores={docentesParaMostrar}
            isSearching={searchTerm.trim().length > 0 && !regionId && currentUserData.rol !== 1}
            isLoadingExternal={isSearching}
            isLoadingInitial={isInitialLoading}
            isFiltered={regionId !== undefined || currentUserData.rol === 1}
            searchTerm={searchTerm}
            showGestionHelp={showPopupsHelp}
            onDisablePopupsPermanently={disablePopupsPermanently}
          />
        </div>

        <CambiarEstadoUsuarioModal
          isOpen={Boolean(selectedSearchUserForStatus)}
          user={selectedSearchUserForStatus}
          onClose={() => setSelectedSearchUserForStatus(null)}
          onConfirm={async (dni, targetActivo, motivoBaja) => {
            try {
              await cambiarEstadoUsuario(dni, targetActivo, motivoBaja);
              setSearchResultOverride({
                dni,
                activo: targetActivo,
                motivoBaja: targetActivo ? '' : motivoBaja,
              });
              toast.success(
                targetActivo
                  ? 'Cuenta reactivada exitosamente.'
                  : 'Cuenta dada de baja. Se conservó toda su información histórica.'
              );
            } catch (err: any) {
              console.error('Error al cambiar estado de usuario:', err);
              toast.error(err?.message || 'No se pudo actualizar el estado de la cuenta.');
              throw err;
            }
          }}
        />

        <div id="portal-modal" />
      </div>
    </>
  )
}

export default AgregarDirectores
AgregarDirectores.Auth = PrivateRouteEspecialista