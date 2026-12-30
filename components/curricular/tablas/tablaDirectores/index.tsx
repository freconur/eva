import { User } from '@/features/types/types'
import React, { useState, useMemo } from 'react'
import styles from './tablasUsuarios.module.css'
import Link from 'next/link'
import { useGlobalContext } from '@/features/context/GlolbalContext'
import { convertRolToPath, convertRolToTitle, regionTexto, getAreaTexto, getCaracteristicasDirectivoTexto, nivelInstitucion } from '@/fuctions/regiones'
import useEvaluacionCurricular, { invalidateDirectoresUgelCache } from '@/features/hooks/useEvaluacionCurricular'
import { RiDeleteBinLine, RiLoader4Line, RiUserFollowLine, RiUserUnfollowLine } from 'react-icons/ri'
import { MdEditSquare } from 'react-icons/md'
import UpdateUsuarioDirector from '@/modals/updateUsuarioDirector'
import DeleteUsuario from '@/modals/deleteUsuario'
import CambiarEstadoUsuarioModal from '@/modals/CambiarEstadoUsuarioModal'
import TableSkeleton from '@/components/common/TableSkeleton'
import Loader from '@/components/loader/loader'
import { useEffect } from 'react'
import useUsuario from '@/features/hooks/useUsuario'
import { toast } from 'react-toastify'


interface TablaUsuariosProps {
	docentesDeDirectores: User[],
	rol: number,
	isSearching?: boolean,
	isLoadingExternal?: boolean,
	isLoadingInitial?: boolean,
	isFiltered?: boolean,
	searchTerm?: string,
	showGestionHelp?: boolean,
	onDisablePopupsPermanently?: () => void
}
const normalizeAccents = (str: string): string =>
	str
		.toLowerCase()
		.normalize('NFD')
		.replace(/[\u0300-\u036f]/g, '');

const HighlightedText = ({ text, highlight }: { text: string; highlight: string }) => {
	const rawQuery = highlight.trim();
	if (!rawQuery || !text) return <>{text}</>;

	const tokens = Array.from(
		new Set(
			normalizeAccents(rawQuery)
				.split(/\s+/)
				.filter(Boolean)
		)
	);
	if (tokens.length === 0) return <>{text}</>;

	// Mapear cada carácter del texto original a su posición normalizada (sin tildes)
	const normChars: string[] = [];
	const origIndexMap: number[] = [];
	for (let i = 0; i < text.length; i++) {
		const normalizedChar = text[i].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
		for (let j = 0; j < normalizedChar.length; j++) {
			normChars.push(normalizedChar[j]);
			origIndexMap.push(i);
		}
	}
	const normText = normChars.join('');

	// Marcar los índices del texto original que coinciden con algún token
	const matched = new Array<boolean>(text.length).fill(false);
	tokens.forEach((token) => {
		let startPos = 0;
		while (startPos < normText.length) {
			const foundIdx = normText.indexOf(token, startPos);
			if (foundIdx === -1) break;
			for (let k = foundIdx; k < foundIdx + token.length; k++) {
				matched[origIndexMap[k]] = true;
			}
			startPos = foundIdx + token.length;
		}
	});

	// Construir segmentos contiguos (resaltados con subrayado monocromático vs normales)
	const segments: Array<{ text: string; isMatch: boolean }> = [];
	let cursor = 0;
	while (cursor < text.length) {
		const isMatch = matched[cursor];
		let end = cursor + 1;
		while (end < text.length && matched[end] === isMatch) {
			end++;
		}
		segments.push({ text: text.slice(cursor, end), isMatch });
		cursor = end;
	}

	return (
		<>
			{segments.map((seg, idx) =>
				seg.isMatch ? (
					<mark
						key={idx}
						style={{
							backgroundColor: 'var(--eva-100, #fef08a)',
							color: 'var(--eva-900, #1e293b)',
							textDecoration: 'underline',
							textDecorationColor: 'var(--eva-600, #2563eb)',
							textDecorationThickness: '2px',
							textUnderlineOffset: '2px',
							padding: '0 2px',
							borderRadius: '3px',
							fontWeight: 700,
						}}
					>
						{seg.text}
					</mark>
				) : (
					<React.Fragment key={idx}>{seg.text}</React.Fragment>
				)
			)}
		</>
	);
};



const getNivelInstitucionTexto = (niveles: number[] | undefined): string => {
	if (!niveles || !Array.isArray(niveles)) return '';
	return niveles
		.map(id => {
			const item = nivelInstitucion.find(n => n.id === id);
			return item ? item.name.charAt(0).toUpperCase() + item.name.slice(1) : '';
		})
		.filter(Boolean)
		.join(', ');
};

const TablaDirectores = ({
	docentesDeDirectores,
	rol,
	isSearching,
	isLoadingExternal,
	isLoadingInitial = false,
	isFiltered,
	searchTerm,
	showGestionHelp,
	onDisablePopupsPermanently
}: TablaUsuariosProps) => {
	const [showLocalPopup, setShowLocalPopup] = useState(true)
	const { currentUserData, resultadoBusquedaUsuario, lastVisible, warningDataDocente } = useGlobalContext()
	const [dniUsuario, setDniUsuario] = useState<string>("")
	const [error, setError] = useState<string>("")

	const [headerFilters, setHeaderFilters] = useState({
		distrito: '',
		area: '',
		caracteristica: '',
		nivel: '',
		gestion: ''
	});
	const [statusFilter, setStatusFilter] = useState<'activos' | 'inactivos' | 'todos'>('activos');
	const [localStatusOverrides, setLocalStatusOverrides] = useState<
		Record<string, { activo: boolean; motivoBaja?: string }>
	>({});
	const [selectedDirectorForStatus, setSelectedDirectorForStatus] = useState<User | null>(null);

	const normalizedDirectores = useMemo(() => {
		if (!docentesDeDirectores) return [];
		return docentesDeDirectores.map((d) => {
			const override = d.dni ? localStatusOverrides[String(d.dni)] : undefined;
			if (!override) return d;
			return {
				...d,
				activo: override.activo,
				motivoBaja: override.motivoBaja,
			};
		});
	}, [docentesDeDirectores, localStatusOverrides]);

	const statusCounts = useMemo(() => {
		let activos = 0;
		let inactivos = 0;
		normalizedDirectores.forEach((d) => {
			if (d.activo === false) inactivos += 1;
			else activos += 1;
		});
		return { activos, inactivos, todos: normalizedDirectores.length };
	}, [normalizedDirectores]);

	const canToggleDirectorStatus = (director: User): boolean => {
		const callerRol = Number(currentUserData?.rol ?? (currentUserData as any)?.perfil?.rol);
		if (callerRol === 4) return true;
		if (callerRol === 1) {
			const callerRegion = currentUserData?.region ?? (currentUserData as any)?.perfil?.region;
			return (
				callerRegion !== undefined &&
				callerRegion !== null &&
				String(callerRegion) === String(director.region)
			);
		}
		return false;
	};

	// Unique values extracted dynamically from memory
	const uniqueDistritos = useMemo(() => {
		const set = new Set<string>();
		docentesDeDirectores?.forEach(d => {
			if (d.distrito) set.add(d.distrito);
		});
		return Array.from(set).sort();
	}, [docentesDeDirectores]);

	const uniqueAreas = useMemo(() => {
		const set = new Set<string>();
		docentesDeDirectores?.forEach(d => {
			const text = getAreaTexto(d.area);
			if (text) set.add(text);
		});
		return Array.from(set).sort();
	}, [docentesDeDirectores]);

	const uniqueCD = useMemo(() => {
		const set = new Set<string>();
		docentesDeDirectores?.forEach(d => {
			const text = getCaracteristicasDirectivoTexto(d.caracteristicaCurricular);
			if (text) set.add(text);
		});
		return Array.from(set).sort();
	}, [docentesDeDirectores]);

	const uniqueNiveles = useMemo(() => {
		const set = new Set<string>();
		docentesDeDirectores?.forEach(d => {
			if (d.nivelDeInstitucion && Array.isArray(d.nivelDeInstitucion)) {
				d.nivelDeInstitucion.forEach(nId => {
					const item = nivelInstitucion.find(n => n.id === nId);
					if (item) set.add(item.name.charAt(0).toUpperCase() + item.name.slice(1));
				});
			}
		});
		return Array.from(set).sort();
	}, [docentesDeDirectores]);

	const uniqueGestiones = useMemo(() => {
		const set = new Set<string>();
		docentesDeDirectores?.forEach(d => {
			const text = d.tipoGestion ? d.tipoGestion.charAt(0).toUpperCase() + d.tipoGestion.slice(1) : '';
			if (text) set.add(text);
		});
		return Array.from(set).sort();
	}, [docentesDeDirectores]);

	// Filtered list
	const filteredDocentes = useMemo(() => {
		if (!normalizedDirectores) return [];
		return normalizedDirectores.filter(d => {
			const isActive = d.activo !== false;
			if (statusFilter === 'activos' && !isActive) return false;
			if (statusFilter === 'inactivos' && isActive) return false;
			// 1. Distrito filter
			if (headerFilters.distrito) {
				if (d.distrito !== headerFilters.distrito) return false;
			}
			// 2. Area filter
			if (headerFilters.area) {
				const text = getAreaTexto(d.area);
				if (text !== headerFilters.area) return false;
			}
			// 3. Caracteristica filter
			if (headerFilters.caracteristica) {
				const text = getCaracteristicasDirectivoTexto(d.caracteristicaCurricular);
				if (text !== headerFilters.caracteristica) return false;
			}
			// 4. Nivel filter
			if (headerFilters.nivel) {
				const hasNivel = d.nivelDeInstitucion?.some(nId => {
					const item = nivelInstitucion.find(n => n.id === nId);
					const name = item ? item.name.charAt(0).toUpperCase() + item.name.slice(1) : '';
					return name === headerFilters.nivel;
				});
				if (!hasNivel) return false;
			}
			// 5. Gestion filter
			if (headerFilters.gestion) {
				const text = d.tipoGestion ? d.tipoGestion.charAt(0).toUpperCase() + d.tipoGestion.slice(1) : '';
				if (text !== headerFilters.gestion) return false;
			}
			return true;
		});
	}, [normalizedDirectores, headerFilters, statusFilter]);
	const [isLoading, setIsLoading] = useState<boolean>(false)
	const { getDirectorFromEspecialistaCurricular, getNextUsuarios, getPreviousUsuarios, getNextUsuariosEspecialista, getPreviousUsuariosEspecialista, getNextDirectoresAdmin, getPreviousDirectoresAdmin } = useEvaluacionCurricular()
	const { updateTipoGestion, cambiarEstadoUsuario } = useUsuario()
	const [docente, setDocente] = useState<User>({})
	const [showUpdateDirector, setShowUpdateDirector] = useState(false)
	const [idDirector, setIdDirector] = useState<string>("")
	const [showDeleteUsuario, setShowDeleteUsuario] = useState(false)

	const handleConfirmToggleStatus = async (
		dni: string,
		targetActivo: boolean,
		motivoBaja?: string
	) => {
		try {
			await cambiarEstadoUsuario(dni, targetActivo, motivoBaja);
			invalidateDirectoresUgelCache(selectedDirectorForStatus?.region);
			setLocalStatusOverrides((prev) => ({
				...prev,
				[dni]: { activo: targetActivo, motivoBaja: targetActivo ? '' : motivoBaja },
			}));
			toast.success(
				targetActivo
					? 'Cuenta del director reactivada exitosamente.'
					: 'Director dado de baja. Se conservó toda su información histórica.'
			);
		} catch (err: any) {
			console.error('Error al cambiar estado del director:', err);
			toast.error(err?.message || 'No se pudo actualizar el estado de la cuenta.');
			throw err;
		}
	};

	useEffect(() => {
		if (Object.keys(resultadoBusquedaUsuario).length > 0 || warningDataDocente) {
			setIsLoading(false)
		}
	}, [resultadoBusquedaUsuario, warningDataDocente])

	const [activeDropdown, setActiveDropdown] = useState<'distrito' | 'area' | 'caracteristica' | 'nivel' | 'gestion' | null>(null);

	useEffect(() => {
		const handleClickOutside = (event: MouseEvent) => {
			const target = event.target as HTMLElement;
			if (!target.closest(`.${styles.headerFilterWrapper}`)) {
				setActiveDropdown(null);
			}
		};
		document.addEventListener('click', handleClickOutside);
		return () => document.removeEventListener('click', handleClickOutside);
	}, []);

	const renderFilterHeader = (title: string, key: 'distrito' | 'area' | 'caracteristica' | 'nivel' | 'gestion', options: string[]) => {
		const isFiltered = !!headerFilters[key];
		const isOpen = activeDropdown === key;
		const alignRight = key === 'nivel' || key === 'gestion';

		return (
			<div 
				className={styles.headerFilterWrapper}
				onClick={() => setActiveDropdown(prev => prev === key ? null : key)}
			>
				<span>{title}</span>
				<div className={styles.headerFilterIconContainer}>
					<svg 
						className={`${styles.headerFilterIcon} ${isFiltered ? styles.headerFilterIconActive : ''}`} 
						viewBox="0 0 24 24" 
						fill="none" 
						stroke="currentColor" 
						strokeWidth="2.5" 
						strokeLinecap="round" 
						strokeLinejoin="round"
					>
						<polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"></polygon>
					</svg>
				</div>

				{isOpen && (
					<div 
						className={`${styles.customDropdownMenu} ${alignRight ? styles.customDropdownMenuRight : ''}`}
						onClick={(e) => e.stopPropagation()}
					>
						<div 
							className={`${styles.customDropdownItem} ${!headerFilters[key] ? styles.customDropdownItemActive : ''}`}
							onClick={() => {
								setHeaderFilters(prev => ({ ...prev, [key]: '' }));
								setActiveDropdown(null);
							}}
						>
							(Todas)
						</div>
						{options.map(opt => {
							const isSelected = headerFilters[key] === opt;
							return (
								<div 
									key={opt}
									className={`${styles.customDropdownItem} ${isSelected ? styles.customDropdownItemActive : ''}`}
									onClick={() => {
										setHeaderFilters(prev => ({ ...prev, [key]: opt }));
										setActiveDropdown(null);
									}}
								>
									{opt}
								</div>
							);
						})}
					</div>
				)}
			</div>
		);
	};

	return (
		<div className={styles.tableSection}>
			{
				showUpdateDirector &&
				<UpdateUsuarioDirector
					idUsuario={idDirector}
					handleShowModal={() => {
						invalidateDirectoresUgelCache()
						setShowUpdateDirector(false)
					}}
				/>
			}
			{
				showDeleteUsuario &&
				<DeleteUsuario
					handleShowModalDelete={() => {
						invalidateDirectoresUgelCache(docente?.region)
						setShowDeleteUsuario(false)
					}}
					idUsuario={`${docente.dni}`}
				/>
			}
			<CambiarEstadoUsuarioModal
				isOpen={Boolean(selectedDirectorForStatus)}
				user={selectedDirectorForStatus}
				onClose={() => setSelectedDirectorForStatus(null)}
				onConfirm={handleConfirmToggleStatus}
			/>

			<div className="flex items-center justify-between flex-wrap gap-2 mb-3">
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
			{/* <h2 className={styles.sectionTitle}>
				<span className={styles.sectionTitleIndicator}></span>
				{convertRolToTitle(rol)}sdasd
			</h2> */}


			{isLoadingInitial || (isLoadingExternal && (!filteredDocentes || filteredDocentes.length === 0)) ? (
				<TableSkeleton
					columns={[
						'#',
						'DNI',
						'Directores',
						'Institución',
						'UGEL',
						'Distrito',
						'Área',
						'Característica',
						'Nivel',
						'Gestión',
						'Acciones',
					]}
					rows={8}
					actionButtons={3}
				/>
			) : (
			<div className={styles.tableWrapper}>
			<table className={`${styles.table} ${isLoadingExternal ? styles.tableLoading : ''}`}>
				<thead className={styles.tableHeader}>
					<tr>
						<th>#</th>
						<th>DNI</th>
						<th>Directores</th>
						<th>Institución</th>
						<th>UGEL</th>
						<th>{renderFilterHeader('Distrito', 'distrito', uniqueDistritos)}</th>
						<th>{renderFilterHeader('Área', 'area', uniqueAreas)}</th>
						<th>{renderFilterHeader('Característica', 'caracteristica', uniqueCD)}</th>
						<th>{renderFilterHeader('Nivel', 'nivel', uniqueNiveles)}</th>
						<th className={styles.relativeHeader}>
							{renderFilterHeader('Gestión', 'gestion', uniqueGestiones)}
							{showLocalPopup && showGestionHelp && (
								<div className={styles.popupContainerHeader}>
									<div className={styles.tourArrow}></div>
									<div className={styles.tourCardCompact}>
										<div className={styles.tourContentCompact}>
											<span className={styles.newBadge}>NUEVO</span>
											<p>⚙️ Ahora puedes actualizar los datos de gestión de los directores a público o privado</p>
											<button className={styles.dontShowAgainBtn} onClick={onDisablePopupsPermanently}>
												No volver a mostrar
											</button>
										</div>
										<button className={styles.popupCloseBtn} onClick={() => setShowLocalPopup(false)}>&times;</button>
									</div>
								</div>
							)}
						</th>
						<th>Acciones</th>
					</tr>
				</thead>
				<tbody className={styles.tableBody}>
					{
						filteredDocentes && filteredDocentes.length > 0 ? filteredDocentes.map((director, index) => {
							const isInactive = director.activo === false;
							const allowToggleStatus = canToggleDirectorStatus(director);
							const nivelTexto = getNivelInstitucionTexto(director.nivelDeInstitucion);
							const caractTexto = getCaracteristicasDirectivoTexto(director.caracteristicaCurricular);
							return (
								<tr
									key={director.dni || index}
									className={styles.tableRow}
									style={isInactive ? { opacity: 0.72, backgroundColor: '#fffbeb' } : undefined}
								>
									<td className={styles.tableCell}>
										<span className={styles.tableText}>{index + 1}</span>
									</td>
									<td className={styles.tableCell}>
										<span className={styles.dniBadge}>
											<HighlightedText text={director.dni || ''} highlight={searchTerm || ''} />
										</span>
									</td>
									<td className={styles.tableCell}>
										<div className="flex flex-col gap-0.5">
											<span className={styles.nameText}>
												<HighlightedText text={director.nombres?.toLocaleUpperCase() || ''} highlight={searchTerm || ''} />{' '}
												<HighlightedText text={director.apellidos?.toLocaleUpperCase() || ''} highlight={searchTerm || ''} />
											</span>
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
										<span className={styles.tableText}>
											<HighlightedText text={director.institucion?.toLocaleUpperCase() || ''} highlight={searchTerm || ''} />
										</span>
									</td>
									<td className={styles.tableCell}>
										<span className={styles.tableText}>{regionTexto(String(director.region))}</span>
									</td>
									<td className={styles.tableCell}>
										<span className={styles.tableText}>
											{director.distrito ? (
												<HighlightedText text={director.distrito} highlight={searchTerm || ''} />
											) : (
												'-'
											)}
										</span>
									</td>
									<td className={styles.tableCell}>
										<span className={styles.tableText}>{getAreaTexto(director.area) || '-'}</span>
									</td>
									<td className={styles.tableCell}>
										{caractTexto ? (
											<span className={styles.caracteristicaBadge}>{caractTexto}</span>
										) : (
											<span className={styles.tableText}>-</span>
										)}
									</td>
									<td className={styles.tableCell}>
										{nivelTexto ? (
											<span className={styles.levelBadge}>{nivelTexto}</span>
										) : (
											<span className={styles.tableText}>-</span>
										)}
									</td>
									<td className={styles.tableCell}>
										<select
											value={director.tipoGestion || ''}
											onChange={(e) => updateTipoGestion(director.dni || '', e.target.value as 'publico' | 'privado')}
											className={`${styles.gestionSelect} ${director.tipoGestion === 'publico' ? styles.selectPublic : director.tipoGestion === 'privado' ? styles.selectPrivate : ''}`}
										>
											<option value="" disabled>Sin definir</option>
											<option value="publico">Público</option>
											<option value="privado">Privado</option>
										</select>
									</td>
									<td className={styles.tableCell}>
										<div className={styles.actions}>
											<button
												type="button"
												onClick={() => { setIdDirector(director.dni || ""); setShowUpdateDirector(true) }}
												className={`${styles.rowIconBtn} ${styles.editButton}`}
												title="Editar director"
											>
												<MdEditSquare />
											</button>
											{allowToggleStatus && (
												<button
													type="button"
													onClick={() => setSelectedDirectorForStatus(director)}
													title={isInactive ? 'Reactivar cuenta' : 'Dar de baja cuenta'}
													aria-label={
														isInactive
															? `Reactivar cuenta de ${director.nombres || ''} ${director.apellidos || ''}`
															: `Dar de baja cuenta de ${director.nombres || ''} ${director.apellidos || ''}`
													}
													className={`${styles.rowIconBtn} ${isInactive ? styles.reactivateButton : styles.deactivateButton}`}
												>
													{isInactive ? <RiUserFollowLine /> : <RiUserUnfollowLine />}
												</button>
											)}
											<button
												type="button"
												onClick={() => { setShowDeleteUsuario(!showDeleteUsuario); setDocente(director) }}
												className={`${styles.rowIconBtn} ${styles.deleteButton}`}
												title="Eliminar permanentemente"
											>
												<RiDeleteBinLine />
											</button>
										</div>
									</td>
								</tr>
							)
						}) : (
							<tr>
								<td colSpan={11} className={styles.emptyState}>
									No se encontraron directores.
								</td>
							</tr>
						)
					}
				</tbody>
			</table>
			</div>
			)}
			{/* Paginación solo para administradores/especialistas regionales y cuando no hay búsqueda ni filtros activos */}
			{(currentUserData.rol === 4 || currentUserData.rol === 5) && !isSearching && !isFiltered && (
				<div className={styles.paginationContainer} style={{ display: 'flex', justifyContent: 'center', marginTop: '20px', gap: '10px' }}>
					<button
						className={styles.button}
						onClick={() => getPreviousDirectoresAdmin()}
						disabled={!lastVisible} // Ajustar lógica si es necesario, pero getPrevious maneja internamente si puede retroceder
						style={{ opacity: 1, cursor: 'pointer' }}
					>
						Anterior
					</button>
					<button
						className={styles.button}
						onClick={() => getNextDirectoresAdmin(lastVisible)}
						disabled={docentesDeDirectores.length < 50}
						style={{ opacity: docentesDeDirectores.length < 50 ? 0.5 : 1, cursor: docentesDeDirectores.length < 50 ? 'not-allowed' : 'pointer' }}
					>
						Siguiente
					</button>
				</div>
			)}
		</div>
	)
}

export default TablaDirectores