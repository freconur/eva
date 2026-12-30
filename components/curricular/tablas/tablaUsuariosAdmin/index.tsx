import { User } from '@/features/types/types'
import React, { useState, useMemo } from 'react'
import styles from './tablasUsuarios.module.css'
import Link from 'next/link'
import { useGlobalContext } from '@/features/context/GlolbalContext'
import { convertRolToPath, convertRolToTitle, regionTexto, nivelInstitucion } from '@/fuctions/regiones'
import UpdateDataDocente from '@/modals/updateDocente'
import DeleteUsuario from '@/modals/deleteUsuario'
import CambiarEstadoUsuarioModal from '@/modals/CambiarEstadoUsuarioModal'
import TableSkeleton from '@/components/common/TableSkeleton'
import useUsuario from '@/features/hooks/useUsuario'
import { toast } from 'react-toastify'
import { MdEditSquare } from 'react-icons/md'
import { RiDeleteBinLine, RiSearchLine, RiCloseLine, RiUserFollowLine, RiUserUnfollowLine } from 'react-icons/ri'

interface TablaUsuariosProps {
	docentesDeDirectores: User[]
	rol: number
	canManageAll?: boolean
	isLoading?: boolean
}

const normalizeText = (text: string = ''): string =>
	text
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '')
		.trim()

/**
 * Obtiene la lista unificada de niveles asociados al especialista,
 * evaluando tanto 'nivelDeInstitucion' como 'nivelesInstitucion' o 'nivel'.
 */
const getNivelesEspecialista = (user: User): number[] => {
	const set = new Set<number>()
	const agregar = (val: any) => {
		if (Array.isArray(val)) {
			val.forEach((v) => {
				if (v !== undefined && v !== null && v !== '' && !isNaN(Number(v))) {
					set.add(Number(v))
				}
			})
		} else if (val !== undefined && val !== null && val !== '' && !isNaN(Number(val))) {
			set.add(Number(val))
		}
	}

	agregar(user.nivelDeInstitucion)
	agregar(user.nivelesInstitucion)
	if ((user as any).nivel !== undefined) {
		agregar((user as any).nivel)
	}

	return Array.from(set).sort((a, b) => a - b)
}

/**
 * Formatea el ID de nivel con su nombre legible y su clase de badge semántico.
 */
const getNivelInfo = (id: number) => {
	const found = nivelInstitucion.find((n) => n.id === id)
	if (found) {
		const nombre = found.name.charAt(0).toUpperCase() + found.name.slice(1)
		let badgeClass = styles.nivelBadgeDefault
		if (id === 0) badgeClass = styles.nivelBadgeInicial
		else if (id === 1) badgeClass = styles.nivelBadgePrimaria
		else if (id === 2) badgeClass = styles.nivelBadgeSecundaria
		return { nombre, badgeClass }
	}
	return { nombre: `Nivel ${id}`, badgeClass: styles.nivelBadgeDefault }
}

const TablaUsuariosAdminEspecialistas = ({
	docentesDeDirectores = [],
	rol,
	canManageAll = true,
	isLoading = false,
}: TablaUsuariosProps) => {
	const { currentUserData } = useGlobalContext()
	const { cambiarEstadoUsuario } = useUsuario()
	const [searchQuery, setSearchQuery] = useState<string>('')
	const [statusFilter, setStatusFilter] = useState<'activos' | 'inactivos' | 'todos'>('activos')
	const [localStatusOverrides, setLocalStatusOverrides] = useState<
		Record<string, { activo: boolean; motivoBaja?: string }>
	>({})
	const [selectedForStatus, setSelectedForStatus] = useState<User | null>(null)
	const [usuario, setUsuario] = useState<User>({})
	const [showUpdateDataDocente, setShowUpdateDataDocente] = useState(false)
	const [showDeleteUsuario, setShowDeleteUsuario] = useState(false)

	const normalizedUsuarios = useMemo(() => {
		return (docentesDeDirectores || []).map((u) => {
			const override = u.dni ? localStatusOverrides[String(u.dni)] : undefined
			if (!override) return u
			return { ...u, activo: override.activo, motivoBaja: override.motivoBaja }
		})
	}, [docentesDeDirectores, localStatusOverrides])

	const statusCounts = useMemo(() => {
		let activos = 0
		let inactivos = 0
		normalizedUsuarios.forEach((u) => {
			if (u.activo === false) inactivos += 1
			else activos += 1
		})
		return { activos, inactivos, todos: normalizedUsuarios.length }
	}, [normalizedUsuarios])

	const isDrep = Number(currentUserData?.rol ?? (currentUserData as any)?.perfil?.rol) === 4

	const canEditOrDeleteRow = (targetUser: User): boolean => {
		if (isDrep || canManageAll) return true
		const myDni = currentUserData?.dni ? String(currentUserData.dni).trim() : ''
		return Boolean(myDni && String(targetUser.dniEspecialistaRegional || '').trim() === myDni)
	}

	const handleConfirmToggleStatus = async (
		dni: string,
		targetActivo: boolean,
		motivoBaja?: string
	) => {
		try {
			await cambiarEstadoUsuario(dni, targetActivo, motivoBaja)
			setLocalStatusOverrides((prev) => ({
				...prev,
				[dni]: { activo: targetActivo, motivoBaja: targetActivo ? '' : motivoBaja },
			}))
			toast.success(
				targetActivo
					? 'Cuenta del especialista reactivada exitosamente.'
					: 'Especialista dado de baja. Se conservó toda su información histórica.'
			)
		} catch (err: any) {
			console.error('Error al cambiar estado del especialista:', err)
			toast.error(err?.message || 'No se pudo actualizar el estado de la cuenta.')
			throw err
		}
	}

	// Filtrado reactivo en memoria por estado, DNI, nombres, apellidos, UGEL y nivel
	const filteredUsuarios = useMemo(() => {
		const query = normalizeText(searchQuery)

		return normalizedUsuarios.filter((user) => {
			const isActive = user.activo !== false
			if (statusFilter === 'activos' && !isActive) return false
			if (statusFilter === 'inactivos' && isActive) return false
			if (!query) return true

			const dni = (user.dni || '').trim()
			const nombres = normalizeText(user.nombres)
			const apellidos = normalizeText(user.apellidos)
			const nombreCompleto = `${nombres} ${apellidos}`
			const ugel = normalizeText(regionTexto(String(user.region)) || '')
			const niveles = getNivelesEspecialista(user)
			const nivelesTexto = normalizeText(
				niveles.map((id) => getNivelInfo(id).nombre).join(' ')
			)

			return (
				dni.includes(query) ||
				nombres.includes(query) ||
				apellidos.includes(query) ||
				nombreCompleto.includes(query) ||
				ugel.includes(query) ||
				nivelesTexto.includes(query)
			)
		})
	}, [normalizedUsuarios, searchQuery, statusFilter])

	return (
		<div className={styles.tableSection}>
			{showUpdateDataDocente && (
				<UpdateDataDocente
					dataDocente={usuario}
					onClose={() => setShowUpdateDataDocente(false)}
				/>
			)}
			{showDeleteUsuario && (
				<DeleteUsuario
					handleShowModalDelete={() => setShowDeleteUsuario(false)}
					idUsuario={`${usuario.dni}`}
				/>
			)}
			<CambiarEstadoUsuarioModal
				isOpen={Boolean(selectedForStatus)}
				user={selectedForStatus}
				onClose={() => setSelectedForStatus(null)}
				onConfirm={handleConfirmToggleStatus}
			/>

			<div className="flex flex-wrap items-center justify-between gap-3">
				<div className={styles.inputContainer}>
					<RiSearchLine className={styles.searchIcon} />
					<input
						className={styles.input}
						type="text"
						placeholder="Buscar por DNI, nombres, apellidos, UGEL o nivel..."
						value={searchQuery}
						onChange={(e) => setSearchQuery(e.target.value)}
					/>
					{searchQuery && (
						<button
							type="button"
							className={styles.clearButton}
							onClick={() => setSearchQuery('')}
							title="Limpiar búsqueda"
							aria-label="Limpiar búsqueda"
						>
							<RiCloseLine />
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

			{isLoading ? (
				<TableSkeleton
					columns={['#', 'DNI', convertRolToTitle(rol) || 'Especialista', 'UGEL', 'Nivel', 'Acciones']}
					rows={8}
					actionButtons={isDrep ? 3 : 2}
				/>
			) : (
			<div className={styles.tableWrapper}>
			<table className={styles.table}>
				<thead className={styles.tableHeader}>
					<tr>
						<th>#</th>
						<th>Dni</th>
						<th>{convertRolToTitle(rol) || 'Especialista'}</th>
						<th>UGEL</th>
						<th>Nivel</th>
						<th className={styles.tableHeaderActions}>Acciones</th>
					</tr>
				</thead>
				<tbody className={styles.tableBody}>
					{filteredUsuarios.length === 0 ? (
						<tr>
							<td colSpan={6} className={styles.emptyCell}>
								{searchQuery.trim()
									? `No se encontraron especialistas que coincidan con "${searchQuery}"`
									: 'No hay especialistas registrados'}
							</td>
						</tr>
					) : (
						filteredUsuarios.map((director, index) => {
							const niveles = getNivelesEspecialista(director)
							const isInactive = director.activo === false
							return (
								<tr
									key={director.dni || index}
									className={styles.tableRow}
									style={isInactive ? { opacity: 0.72, backgroundColor: '#fffbeb' } : undefined}
								>
									<td className={styles.tableCell}>
										<Link
											prefetch={false}
											href={`/${convertRolToPath(currentUserData.rol || 0)}/cobertura-curricular/curricular/evaluar-curricula?idDocente=${director.dni}`}
											className={styles.tableLink}
										>
											{index + 1}
										</Link>
									</td>
									<td className={styles.tableCell}>
										<span className={styles.dniBadge}>{director.dni}</span>
									</td>
									<td className={styles.tableCell}>
										<div className="flex flex-col gap-0.5">
											<Link
												prefetch={false}
												href={`/${convertRolToPath(currentUserData.rol || 0)}/cobertura-curricular/curricular/evaluar-curricula?idDocente=${director.dni}`}
												className={styles.nameLink}
											>
												{director.nombres?.toLocaleUpperCase()} {director.apellidos?.toLocaleUpperCase()}
											</Link>
											{isInactive && (
												<span
													className="inline-flex items-center w-fit mt-0.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 border border-amber-200"
													title={director.motivoBaja ? `Motivo: ${director.motivoBaja}` : 'Cuenta dada de baja'}
												>
													De baja{director.motivoBaja ? ` · ${director.motivoBaja}` : ''}
												</span>
											)}
										</div>
									</td>
									<td className={styles.tableCell}>
										{regionTexto(String(director.region))}
									</td>
									<td className={styles.tableCell}>
										{niveles.length > 0 ? (
											<div className={styles.nivelesContainer}>
												{niveles.map((nivelId) => {
													const info = getNivelInfo(nivelId)
													return (
														<span
															key={nivelId}
															className={`${styles.nivelBadge} ${info.badgeClass}`}
														>
															{info.nombre}
														</span>
													)
												})}
											</div>
										) : (
											<span className={styles.nivelSinAsignar}>Sin asignar</span>
										)}
									</td>
									<td className={styles.tableCellActions}>
										{canEditOrDeleteRow(director) ? (
											<div className={styles.actions}>
												<button
													type="button"
													className={styles.rowIconBtn}
													onClick={() => {
														setUsuario(director)
														setShowUpdateDataDocente(!showUpdateDataDocente)
													}}
													title="Editar datos del especialista"
													aria-label="Editar especialista"
												>
													<MdEditSquare size={18} />
												</button>
												{isDrep && (
													<button
														type="button"
														className={styles.rowIconBtn}
														onClick={() => setSelectedForStatus(director)}
														title={isInactive ? 'Reactivar cuenta' : 'Dar de baja cuenta'}
														aria-label={
															isInactive
																? `Reactivar cuenta de ${director.nombres || ''} ${director.apellidos || ''}`
																: `Dar de baja cuenta de ${director.nombres || ''} ${director.apellidos || ''}`
														}
													>
														{isInactive ? <RiUserFollowLine size={18} /> : <RiUserUnfollowLine size={18} />}
													</button>
												)}
												<button
													type="button"
													className={styles.rowIconBtn}
													onClick={() => {
														setShowDeleteUsuario(!showDeleteUsuario)
														setUsuario(director)
													}}
													title="Eliminar especialista"
													aria-label="Eliminar especialista"
												>
													<RiDeleteBinLine size={18} />
												</button>
											</div>
										) : (
											<span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-500 border border-slate-200 whitespace-nowrap">
												Solo consulta
											</span>
										)}
									</td>
								</tr>
							)
						})
					)}
				</tbody>
			</table>
			</div>
			)}
		</div>
	)
}

export default TablaUsuariosAdminEspecialistas