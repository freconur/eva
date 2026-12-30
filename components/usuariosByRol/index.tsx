import { useGlobalContext } from '@/features/context/GlolbalContext'
import { User } from '@/features/types/types'
import React, { useMemo, useState } from 'react'
import styles from './styles.module.css'
import { RiDeleteBinLine, RiSearchLine, RiUserAddLine, RiUserFollowLine, RiUserUnfollowLine } from 'react-icons/ri'
import { MdEditSquare } from 'react-icons/md'
import DeleteUsuario from '@/modals/deleteUsuario'
import DocenteModal from '@/components/modals/DocenteModal'
import CambiarEstadoUsuarioModal from '@/modals/CambiarEstadoUsuarioModal'
import TableSkeleton from '@/components/common/TableSkeleton'
import useUsuario from '@/features/hooks/useUsuario'
import { toast } from 'react-toastify'
import { getGradoTexto, getSeccionTexto, regiones, area, getCaracteristicasDirectivoTexto, rolTexto } from '@/fuctions/regiones'

interface Props {
    usuariosByRol: User[]
    showSearch?: boolean
    onReclamarDocente?: (user: User) => void
    isLoading?: boolean
}

const UsuariosByRol = ({ usuariosByRol, showSearch = true, onReclamarDocente, isLoading = false }: Props) => {
    const { currentUserData } = useGlobalContext()
    const { cambiarEstadoUsuario } = useUsuario()
    const [showModalEdit, setShowModalEdit] = useState(false)
    const [showModalDelete, setShowModalDelete] = useState(false)
    const [dataDocente, setDataDocente] = useState<User>({} as User)
    const [selectedUserForStatus, setSelectedUserForStatus] = useState<User | null>(null)
    const [statusFilter, setStatusFilter] = useState<'activos' | 'inactivos' | 'todos'>('activos')
    const [localStatusOverrides, setLocalStatusOverrides] = useState<
        Record<string, { activo: boolean; motivoBaja?: string }>
    >({})
    const [searchTerm, setSearchTerm] = useState('')

    const getUgelText = (regionId?: number | string) => {
        if (regionId === undefined || regionId === null) return '-'
        const found = regiones.find(r => r.id === Number(regionId))
        return found ? found.region : '-'
    }

    const getNivelText = (user: User) => {
        const list = user.nivelDeInstitucion || []
        if (list.length > 0) {
            return list.map(n => {
                if (n === 0) return 'Inicial'
                if (n === 1) return 'Primaria'
                if (n === 2) return 'Secundaria'
                return '-'
            }).join(', ')
        }
        if (user.nivel === 0) return 'Inicial'
        if (user.nivel === 1) return 'Primaria'
        if (user.nivel === 2) return 'Secundaria'
        return '-'
    }

    const getAreaText = (areaId?: number | string) => {
        if (areaId === undefined || areaId === null) return '-'
        const found = area.find(a => a.id === Number(areaId))
        return found ? found.name : '-'
    }

    const getRolText = (user: User) => {
        if (user.rolDirectivo === 1) return 'Director'
        if (user.rolDirectivo === 2) return 'Sub-director'
        if (user.perfil?.nombre) {
            return user.perfil.nombre.charAt(0).toUpperCase() + user.perfil.nombre.slice(1).toLowerCase()
        }
        const rolNum = user.perfil?.rol ?? user.rol
        if (rolNum !== undefined && rolNum !== null) {
            const txt = rolTexto(Number(rolNum))
            if (txt) return txt
            if (Number(rolNum) === 3) return 'Docente'
            if (Number(rolNum) === 2) return 'Director'
            if (Number(rolNum) === 1) return 'Especialista UGEL'
            if (Number(rolNum) === 4) return 'Especialista DREP'
            if (Number(rolNum) === 5) return 'Especialista Regional'
            return `Rol ${rolNum}`
        }
        if (user.cargo) {
            return user.cargo
        }
        return 'Docente'
    }

    const handleEdit = (user: User) => {
        setDataDocente(user)
        setShowModalEdit(true)
    }

    const handleDelete = (user: User) => {
        setDataDocente(user)
        setShowModalDelete(true)
    }

    const normalizedUsers = useMemo(() => {
        return (usuariosByRol || []).map(u => {
            const override = u.dni ? localStatusOverrides[String(u.dni)] : undefined
            if (!override) return u
            return {
                ...u,
                activo: override.activo,
                motivoBaja: override.motivoBaja,
            }
        })
    }, [usuariosByRol, localStatusOverrides])

    const statusCounts = useMemo(() => {
        let activos = 0
        let inactivos = 0
        normalizedUsers.forEach(u => {
            if (u.activo === false) inactivos += 1
            else activos += 1
        })
        return { activos, inactivos, todos: normalizedUsers.length }
    }, [normalizedUsers])

    const canToggleUserStatus = (user: User): boolean => {
        if (onReclamarDocente) return false
        const callerRol = Number(currentUserData?.rol ?? (currentUserData as any)?.perfil?.rol)
        if (callerRol === 4) return true
        if (callerRol === 2) {
            const targetRol = Number(user.rol ?? user.perfil?.rol ?? 3)
            return targetRol === 3
        }
        return false
    }

    const handleConfirmToggleStatus = async (
        dni: string,
        targetActivo: boolean,
        motivoBaja?: string
    ) => {
        try {
            await cambiarEstadoUsuario(dni, targetActivo, motivoBaja)
            setLocalStatusOverrides(prev => ({
                ...prev,
                [dni]: { activo: targetActivo, motivoBaja: targetActivo ? '' : motivoBaja },
            }))
            toast.success(
                targetActivo
                    ? 'Cuenta del docente reactivada exitosamente.'
                    : 'Docente dado de baja. Se conservó toda su información histórica.'
            )
        } catch (err: any) {
            console.error('Error al cambiar estado del docente:', err)
            toast.error(err?.message || 'No se pudo actualizar el estado de la cuenta.')
            throw err
        }
    }

    const filteredUsers = normalizedUsers.filter(user => {
        if (!onReclamarDocente) {
            const isActive = user.activo !== false
            if (statusFilter === 'activos' && !isActive) return false
            if (statusFilter === 'inactivos' && isActive) return false
        }
        return (
            `${user.nombres} ${user.apellidos}`.toLowerCase().includes(searchTerm.toLowerCase()) ||
            user.dni?.includes(searchTerm)
        )
    })

    return (
        <div className={styles.container}>
            {(showSearch || !onReclamarDocente) && (
                <div className={styles.tableActions} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
                    {showSearch && (
                        <div className={styles.searchBar}>
                            <RiSearchLine className={styles.searchIcon} />
                            <input
                                type="text"
                                placeholder="Buscar por nombre o DNI..."
                                className={styles.searchInput}
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                            />
                        </div>
                    )}
                    {!onReclamarDocente && (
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
                    )}
                </div>
            )}

            {isLoading ? (
                <TableSkeleton
                    columns={['Docente', 'DNI', 'Rol', 'UGEL', 'Provincia', 'Nivel', 'Área', 'Tipo', 'Gestión', 'Grados', 'Estudiantes', 'Secciones', 'Acciones']}
                    rows={6}
                    actionButtons={onReclamarDocente ? 1 : 3}
                    showMobileCards
                />
            ) : (
            <>
            <div className={styles.tableContainer}>
                <table className={styles.table}>
                    <thead>
                        <tr>
                            <th>Docente</th>
                            <th>DNI</th>
                            <th>Rol</th>
                            <th>Ugel</th>
                            <th>Provincia</th>
                            <th>Nivel</th>
                            <th>Área</th>
                            <th>Tipo</th>
                            <th>Gestión</th>
                            <th>Grados</th>
                            <th>Estudiantes</th>
                            <th>Secciones</th>
                            <th>Acciones</th>
                        </tr>
                    </thead>
                    <tbody>
                        {filteredUsers.length > 0 ? (
                            filteredUsers.map((user, index) => {
                                const porGrado = user.estudiantesPorGrado || {};
                                const isInactive = user.activo === false;
                                const allowToggle = canToggleUserStatus(user);
                                return (
                                <tr
                                    key={user.dni || index}
                                    style={isInactive ? { opacity: 0.72, backgroundColor: '#fffbeb' } : undefined}
                                >
                                    <td>
                                        <div className={styles.teacherInfo}>
                                            <div className={styles.details}>
                                                <span className={styles.name}>{user.nombres} {user.apellidos}</span>
                                                <span className={styles.email}>{user.celular || 'Sin celular'}</span>
                                                {isInactive && (
                                                    <span
                                                        className="inline-flex items-center w-fit mt-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200"
                                                        title={user.motivoBaja ? `Motivo: ${user.motivoBaja}` : 'Cuenta dada de baja'}
                                                    >
                                                        De baja{user.motivoBaja ? ` · ${user.motivoBaja}` : ''}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </td>
                                    <td>
                                        <span className={styles.dniBadge}>
                                            {user.dni}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={styles.rolBadge}>
                                            {getRolText(user)}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={styles.tableText}>{getUgelText(user.region)}</span>
                                    </td>
                                    <td>
                                        <span className={styles.tableText}>{user.distrito || '-'}</span>
                                    </td>
                                    <td>
                                        <span className={styles.levelBadge}>{getNivelText(user)}</span>
                                    </td>
                                    <td>
                                        <span className={styles.areaBadge}>{getAreaText(user.area)}</span>
                                    </td>
                                    <td>
                                        <span className={styles.caracteristicaBadge}>
                                            {getCaracteristicasDirectivoTexto(user.caracteristicaCurricular) || '-'}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={styles.gestionBadge}>
                                            {user.tipoGestion ? (user.tipoGestion === 'publico' ? 'Público' : 'Privado') : '-'}
                                        </span>
                                    </td>
                                    <td>
                                        <div className={styles.gradosContainer}>
                                            {(() => {
                                                const docenteGrados = Array.isArray(user.grados) ? user.grados.map(g => String(g)) : [];
                                                const extraGradosConEstudiantes = Object.keys(porGrado).filter(
                                                    gKey => (porGrado[gKey] || 0) > 0 && !docenteGrados.includes(String(gKey))
                                                );
                                                const todosLosGrados = Array.from(new Set([...docenteGrados, ...extraGradosConEstudiantes]))
                                                    .sort((a, b) => Number(a) - Number(b));

                                                if (todosLosGrados.length === 0) return '-';

                                                const gradeTexts = todosLosGrados.map(g => {
                                                    const texto = getGradoTexto(g);
                                                    const cant = porGrado[String(g)] || 0;
                                                    return `${texto} (${cant})`;
                                                });
                                                const chunks = [];
                                                for (let i = 0; i < gradeTexts.length; i += 2) {
                                                    chunks.push(gradeTexts.slice(i, i + 2));
                                                }
                                                return chunks.map((chunk, index) => {
                                                    const isLast = index === chunks.length - 1;
                                                    const chunkStr = chunk.join(', ');
                                                    return (
                                                        <span key={index} className={styles.gradoFila}>
                                                            {chunkStr}{!isLast ? ',' : ''}
                                                        </span>
                                                    );
                                                });
                                            })()}
                                        </div>
                                    </td>
                                    <td>
                                        <span className={styles.totalBadge}>
                                            {user.totalEstudiantes !== undefined ? user.totalEstudiantes : 0}
                                        </span>
                                    </td>
                                    <td>
                                        <span className={styles.gradoFila}>
                                            {Array.isArray(user.secciones) && user.secciones.length > 0
                                                ? user.secciones.map(s => getSeccionTexto(s).toUpperCase()).join(',')
                                                : '-'}
                                        </span>
                                    </td>
                                    <td>
                                        {onReclamarDocente ? (
                                            <button
                                                className={styles.reclamarBtn}
                                                onClick={() => onReclamarDocente(user)}
                                                title="Reclamar docente para mi plantilla"
                                            >
                                                <RiUserAddLine size={16} />
                                                <span>Reclamar</span>
                                            </button>
                                        ) : (
                                            <div className={styles.actions}>
                                                <button
                                                    className={`${styles.rowIconBtn} ${styles.editButton}`}
                                                    onClick={() => handleEdit(user)}
                                                    title="Editar docente"
                                                >
                                                    <MdEditSquare />
                                                </button>
                                                {allowToggle && (
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedUserForStatus(user)}
                                                        title={isInactive ? 'Reactivar cuenta' : 'Dar de baja cuenta'}
                                                        aria-label={
                                                            isInactive
                                                                ? `Reactivar cuenta de ${user.nombres || ''} ${user.apellidos || ''}`
                                                                : `Dar de baja cuenta de ${user.nombres || ''} ${user.apellidos || ''}`
                                                        }
                                                        className={styles.rowIconBtn}
                                                    >
                                                        {isInactive ? <RiUserFollowLine /> : <RiUserUnfollowLine />}
                                                    </button>
                                                )}
                                                <button
                                                    className={`${styles.rowIconBtn} ${styles.deleteButton}`}
                                                    onClick={() => handleDelete(user)}
                                                    title="Eliminar docente"
                                                >
                                                    <RiDeleteBinLine />
                                                </button>
                                            </div>
                                        )}
                                    </td>
                                </tr>
                            )})
                        ) : (
                            <tr>
                                <td colSpan={13} className={styles.emptyState}>
                                    No se encontraron docentes.
                                </td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>

            <div className={styles.cardContainer}>
                {filteredUsers.length > 0 ? (
                    filteredUsers.map((user, index) => {
                        const porGrado = user.estudiantesPorGrado || {};
                        const isInactive = user.activo === false;
                        const allowToggle = canToggleUserStatus(user);
                        return (
                        <div
                            key={user.dni || index}
                            className={styles.card}
                            style={isInactive ? { opacity: 0.78, borderColor: '#fde68a', backgroundColor: '#fffbeb' } : undefined}
                        >
                            <div className={styles.cardHeader}>
                                <div className={styles.cardMainInfo}>
                                    <h3 className={styles.cardName}>{user.nombres} {user.apellidos}</h3>
                                    <span className={styles.cardDni}>DNI: {user.dni}</span>
                                    {isInactive && (
                                        <span className="inline-flex items-center w-fit mt-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                                            De baja{user.motivoBaja ? ` · ${user.motivoBaja}` : ''}
                                        </span>
                                    )}
                                </div>
                                <div className={styles.cardActions}>
                                    {onReclamarDocente ? (
                                        <button className={styles.reclamarBtn} onClick={() => onReclamarDocente(user)}>
                                            <RiUserAddLine size={16} />
                                            <span>Reclamar</span>
                                        </button>
                                    ) : (
                                        <>
                                            <button className={styles.mobileEditButton} onClick={() => handleEdit(user)}>
                                                <MdEditSquare size={20} />
                                            </button>
                                            {allowToggle && (
                                                <button
                                                    type="button"
                                                    onClick={() => setSelectedUserForStatus(user)}
                                                    title={isInactive ? 'Reactivar cuenta' : 'Dar de baja cuenta'}
                                                    className={styles.mobileEditButton}
                                                >
                                                    {isInactive ? <RiUserFollowLine size={18} /> : <RiUserUnfollowLine size={18} />}
                                                </button>
                                            )}
                                            <button className={styles.mobileDeleteButton} onClick={() => handleDelete(user)}>
                                                <RiDeleteBinLine size={20} />
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>

                             <div className={styles.cardBody}>
                                <div className={styles.cardDataRow}>
                                    <span className={styles.cardLabel}>Rol:</span>
                                    <span className={styles.rolBadge}>{getRolText(user)}</span>
                                </div>
                                <div className={styles.cardDataRow}>
                                    <span className={styles.cardLabel}>Celular:</span>
                                    <span className={styles.cardValue}>{user.celular || 'Sin celular'}</span>
                                </div>
                                <div className={styles.cardDataRow}>
                                    <span className={styles.cardLabel}>Ugel:</span>
                                    <span className={styles.cardValue}>{getUgelText(user.region)}</span>
                                </div>
                                <div className={styles.cardDataRow}>
                                    <span className={styles.cardLabel}>Provincia:</span>
                                    <span className={styles.cardValue}>{user.distrito || '-'}</span>
                                </div>
                                <div className={styles.cardDataRow}>
                                    <span className={styles.cardLabel}>Nivel:</span>
                                    <span className={styles.cardValue}>{getNivelText(user)}</span>
                                </div>
                                <div className={styles.cardDataRow}>
                                    <span className={styles.cardLabel}>Área:</span>
                                    <span className={styles.cardValue} style={{ textTransform: 'uppercase' }}>{getAreaText(user.area)}</span>
                                </div>
                                <div className={styles.cardDataRow}>
                                    <span className={styles.cardLabel}>Característica:</span>
                                    <span className={styles.cardValue}>{getCaracteristicasDirectivoTexto(user.caracteristicaCurricular) || '-'}</span>
                                </div>
                                <div className={styles.cardDataRow}>
                                    <span className={styles.cardLabel}>Gestión:</span>
                                    <span className={styles.cardValue}>{user.tipoGestion ? (user.tipoGestion === 'publico' ? 'Público' : 'Privado') : '-'}</span>
                                </div>
                                <div className={styles.cardDataRow}>
                                    <span className={styles.cardLabel}>Total Estudiantes:</span>
                                    <span className={styles.totalBadge}>
                                        {`${user.totalEstudiantes !== undefined ? user.totalEstudiantes : 0} alumnos`}
                                    </span>
                                </div>
                                <div className={styles.cardInfoGrid}>
                                    <div className={styles.cardDataGroup}>
                                        <span className={styles.cardLabel}>Grados</span>
                                        <div className={styles.chipsContainer}>
                                            {(() => {
                                                const docenteGrados = Array.isArray(user.grados) ? user.grados.map(g => String(g)) : [];
                                                const extraGradosConEstudiantes = Object.keys(porGrado).filter(
                                                    gKey => (porGrado[gKey] || 0) > 0 && !docenteGrados.includes(String(gKey))
                                                );
                                                const todosLosGrados = Array.from(new Set([...docenteGrados, ...extraGradosConEstudiantes]))
                                                    .sort((a, b) => Number(a) - Number(b));

                                                if (todosLosGrados.length === 0) return '-';

                                                return todosLosGrados.map(g => {
                                                    const texto = getGradoTexto(g);
                                                    const cant = porGrado[String(g)] || 0;
                                                    return (
                                                        <span key={g} className={styles.tableChip}>
                                                            {texto} ({cant})
                                                        </span>
                                                    );
                                                });
                                            })()}
                                        </div>
                                    </div>
                                    <div className={styles.cardDataGroup}>
                                        <span className={styles.cardLabel}>Secciones</span>
                                        <div className={styles.chipsContainer}>
                                            {Array.isArray(user.secciones) && user.secciones.length > 0 ? (
                                                user.secciones.map(s => (
                                                    <span key={s} className={styles.tableChip}>{getSeccionTexto(s).toUpperCase()}</span>
                                                ))
                                            ) : '-'}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )})
                ) : (
                    <div className={styles.emptyState}>No se encontraron docentes.</div>
                )}
            </div>
            </>
            )}

            {showModalEdit && (
                <DocenteModal
                    dataDocente={dataDocente}
                    onClose={() => setShowModalEdit(false)}
                />
            )}

            {showModalDelete && (
                <DeleteUsuario
                    idUsuario={dataDocente.dni || ''}
                    handleShowModalDelete={() => setShowModalDelete(false)}
                />
            )}

            <CambiarEstadoUsuarioModal
                isOpen={Boolean(selectedUserForStatus)}
                user={selectedUserForStatus}
                onClose={() => setSelectedUserForStatus(null)}
                onConfirm={handleConfirmToggleStatus}
            />
        </div>
    )
}

export default UsuariosByRol