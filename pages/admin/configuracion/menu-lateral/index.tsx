import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import PrivateRoutesAdmin from '@/components/layouts/PrivateRoutesAdmin';
import {
  RiArrowLeftLine,
  RiSave2Line,
  RiRefreshLine,
  RiGlobalLine,
  RiSideBarLine,
  RiSearchLine,
  RiCloseLine,
  RiRestartLine,
  RiBuilding4Line,
  RiUserStarLine,
  RiTeamLine,
  RiCheckLine,
  RiEditLine,
  RiInformationLine,
  RiArrowRightSLine,
  RiDeleteBinLine,
  RiFolderAddLine,
  RiExternalLinkLine,
  RiCompass3Line,
  RiFoldersLine,
  RiShieldUserLine,
  RiPaletteLine,
} from 'react-icons/ri';
import {
  MdAccountBalance,
  MdAccountCircle,
  MdHome,
  MdPeople,
  MdSettings,
  MdAssignment,
  MdAttachMoney,
} from 'react-icons/md';
import { FaUserGraduate, FaUserTie, FaUsers } from 'react-icons/fa';
import { LuListTodo } from 'react-icons/lu';
import { IoIosArrowDown, IoIosArrowForward } from 'react-icons/io';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { toast } from 'react-toastify';
import {
  SidebarLabels,
  SidebarLabelKey,
  DEFAULT_SIDEBAR_LABELS,
  SIDEBAR_ROLES_METADATA,
  mergeSidebarLabelsWithLegacy,
} from '@/features/sidebar/sidebarLabelsConfig';
import {
  SidebarOrderMap,
  SidebarPlacementsMap,
  SidebarConfigurableRole,
  SIDEBAR_SECTIONS_BY_ROLE,
  DEFAULT_SIDEBAR_ORDER,
  ResolvedScopeItem,
  normalizeSidebarOrder,
  normalizeSidebarPlacements,
  getScopeKeysForRole,
  getAllValidScopesForRole,
  getDefaultPlacementScope,
  getResolvedItemsForScope,
  canMoveItemToScope,
  moveItemToScope,
} from '@/features/sidebar/sidebarOrderConfig';
import { useSidebarLabels } from '@/features/context/SidebarLabelsContext';
import {
  CustomSidebarItem,
  renderCustomSidebarIcon,
} from '@/features/sidebar/customSidebarConfig';
import { RoleMultiContainerDnd, SortableMenuList } from '@/components/sidebar/SortableMenuList';
import SidebarShapeBackdrop from '@/components/sidebar/SidebarShapeBackdrop';

const DEFAULT_SIDEBAR_COLORS = {
  colorSidebarBackground: '#141d2b',
  colorSidebarAccent: '#f5c518',
};

const MenuLateralConfigPage = () => {
  const [colorSidebarBackground, setColorSidebarBackground] = useState(
    DEFAULT_SIDEBAR_COLORS.colorSidebarBackground
  );
  const [colorSidebarAccent, setColorSidebarAccent] = useState(
    DEFAULT_SIDEBAR_COLORS.colorSidebarAccent
  );

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [sidebarLabels, setSidebarLabels] = useState<SidebarLabels>(DEFAULT_SIDEBAR_LABELS);
  const [sidebarRoleTab, setSidebarRoleTab] = useState<
    'all' | 'admin' | 'director' | 'docente' | 'especialista' | 'general'
  >('admin');
  const [sidebarSearch, setSidebarSearch] = useState<string>('');
  const [sidebarPreviewRole, setSidebarPreviewRole] = useState<
    'admin' | 'director' | 'docente' | 'especialista'
  >('admin');

  const { customItems, deleteCustomItem } =
    useSidebarLabels();

  const [selectedCustomItemId, setSelectedCustomItemId] = useState<string | null>(null);

  const [selectedSidebarKey, setSelectedSidebarKey] = useState<SidebarLabelKey | null>(
    'admin_miCuenta'
  );
  const [editingKey, setEditingKey] = useState<SidebarLabelKey | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const [savedSidebarLabels, setSavedSidebarLabels] = useState<SidebarLabels>(DEFAULT_SIDEBAR_LABELS);
  const [sidebarOrder, setSidebarOrder] = useState<SidebarOrderMap>({});
  const [savedSidebarOrder, setSavedSidebarOrder] = useState<SidebarOrderMap>({});
  const [sidebarPlacements, setSidebarPlacements] = useState<SidebarPlacementsMap>({});
  const [savedSidebarPlacements, setSavedSidebarPlacements] = useState<SidebarPlacementsMap>({});

  const isSubmenuItem = (key: SidebarLabelKey): boolean => {
    if (key === 'admin_matrizCostos' || key === 'admin_estimacionCostos') return true;
    return String(key).split('_').length >= 3;
  };
  const [openPreviewDropdowns, setOpenPreviewDropdowns] = useState<Record<string, boolean>>({
    perfiles: true,
    'especialistas-regional': false,
    especialistas: true,
    directores: false,
    docentes: true,
    estudiantes: false,
    directivos: true,
    'docentes-usuarios': false,
  });
  const [expandedEditorGroups, setExpandedEditorGroups] = useState<Record<string, boolean>>({
    admin_especialistas: true,
    admin_directores: true,
    admin_docentes: true,
    admin_estudiantes: true,
    director_estudiantes: true,
    director_docentes: true,
    especialista_directivos: true,
    especialista_docentes: true,
    especialista_estudiantes: true,
  });

  const toggleEditorGroup = (groupKey: string) => {
    setExpandedEditorGroups((prev) => ({
      ...prev,
      [groupKey]: !(prev[groupKey] ?? true),
    }));
  };

  const PREVIEW_SYSTEM_ICONS: Record<string, React.ReactNode> = {
    admin_inicio: <MdHome />,
    admin_miCuenta: <MdAccountCircle />,
    admin_gestionEstrategica: <RiCompass3Line />,
    admin_gestionUsuarios: <MdPeople />,
    admin_configuracion: <MdSettings />,
    admin_pizarra: <MdAssignment />,
    admin_costos: <MdAttachMoney />,
    admin_especialistaRegional: <FaUsers />,
    admin_especialistas: <FaUsers />,
    admin_directores: <MdAccountBalance />,
    admin_docentes: <FaUserTie />,
    admin_estudiantes: <FaUserGraduate />,
    director_inicio: <MdHome />,
    director_miCuenta: <MdAccountCircle />,
    director_gestionEstrategica: <RiCompass3Line />,
    director_estudiantes: <FaUserGraduate />,
    director_docentes: <FaUserTie />,
    docente_inicio: <MdHome />,
    docente_miCuenta: <MdAccountCircle />,
    docente_gestionEstrategica: <RiCompass3Line />,
    docente_seguimiento: <MdAssignment />,
    docente_estudiantes: <FaUserGraduate />,
    especialista_inicio: <MdHome />,
    especialista_miCuenta: <MdAccountCircle />,
    especialista_gestionEstrategica: <RiCompass3Line />,
    especialista_directivos: <FaUsers />,
    especialista_docentes: <FaUserTie />,
    especialista_estudiantes: <FaUserGraduate />,
  };

  const findItemMeta = (key: SidebarLabelKey) => {
    for (const r of SIDEBAR_ROLES_METADATA) {
      for (const c of r.categories) {
        const found = c.items.find((i) => i.key === key);
        if (found) return found;
      }
    }
    return {
      key,
      labelOriginal: DEFAULT_SIDEBAR_LABELS[key] || String(key),
      description: '',
    };
  };
  const handleSelectItem = (key: SidebarLabelKey) => {
    setSelectedSidebarKey(key);
    setSelectedCustomItemId(null);
    setEditingKey(null);
  };

  const handleStartInlineEdit = (key: SidebarLabelKey) => {
    setSelectedSidebarKey(key);
    setSelectedCustomItemId(null);
    setEditingKey(key);
    setEditingText(sidebarLabels[key] ?? DEFAULT_SIDEBAR_LABELS[key]);
  };

  const handleSelectCustomItem = (id: string) => {
    setSelectedCustomItemId(id);
    setSelectedSidebarKey(null);
    setEditingKey(null);
  };

  const handleDeleteCustomItem = async (id: string) => {
    const item = customItems.find((i) => i.id === id);
    const confirmMsg = item?.parentId 
      ? `¿Estás seguro de eliminar el submenú "${item.label}"?`
      : `¿Estás seguro de eliminar el menú "${item?.label || 'personalizado'}" y sus posibles submenús?`;

    if (window.confirm(confirmMsg)) {
      try {
        await deleteCustomItem(id);
        if (selectedCustomItemId === id) {
          setSelectedCustomItemId(null);
        }
        toast.success('Elemento eliminado del menú');
      } catch (e) {
        console.error('Error al eliminar menú personalizado:', e);
        toast.error('Error al eliminar el elemento');
      }
    }
  };

  const handleCommitInlineEdit = (key: SidebarLabelKey) => {
    handleSidebarLabelChange(key, editingText);
    setEditingKey(null);
    toast.success('Nombre actualizado en la previsualización');
  };

  const handleCancelInlineEdit = () => {
    setEditingKey(null);
  };

  const togglePreviewDropdown = (dropdownId: string) => {
    setOpenPreviewDropdowns((prev) => ({
      ...prev,
      [dropdownId]: !prev[dropdownId],
    }));
  };

  const getItemMeta = (key: SidebarLabelKey): {
    key: SidebarLabelKey;
    labelOriginal: string;
    description: string;
    categoryTitle: string;
    roleName?: string;
    roleId?: string;
    route?: string;
    isHeader?: boolean;
  } => {
    for (const role of SIDEBAR_ROLES_METADATA) {
      for (const cat of role.categories) {
        const item = cat.items.find((i) => i.key === key);
        if (item) {
          return {
            ...item,
            categoryTitle: cat.categoryTitle,
            roleName: role.roleName,
            roleId: role.roleId,
          };
        }
      }
    }
    if (key === 'sidebar_tituloSistema') {
      return { key, labelOriginal: 'Competence-Lab', description: 'Título principal en la cabecera del sidebar', categoryTitle: 'Cabecera', route: undefined };
    }
    if (key === 'sidebar_subtituloPrefix') {
      return { key, labelOriginal: 'ugel', description: 'Prefijo institucional en la cabecera', categoryTitle: 'Cabecera', route: undefined };
    }
    if (key === 'sidebar_seccionPrincipal') {
      return { key, labelOriginal: 'Principal', description: 'Título de la primera sección de navegación', categoryTitle: 'Secciones', route: undefined };
    }
    if (key === 'sidebar_seccionGestion') {
      return { key, labelOriginal: 'Gestión', description: 'Título de la sección de módulos de gestión', categoryTitle: 'Secciones', route: undefined };
    }
    return {
      key,
      labelOriginal: DEFAULT_SIDEBAR_LABELS[key] || String(key),
      description: 'Elemento del menú lateral',
      categoryTitle: 'Navegación',
      route: undefined,
    };
  };

  const renderMockItem = (
    key: SidebarLabelKey,
    defaultLabel: string,
    options?: {
      icon?: React.ReactNode;
      isSubitem?: boolean;
      subitemLevel?: number;
      isDropdownHeader?: boolean;
      dropdownId?: string;
    }
  ) => {
    const isSelected = selectedSidebarKey === key;
    const isEditing = editingKey === key;
    const currentLabel = sidebarLabels[key] ?? defaultLabel;
    const isModified = currentLabel.trim() !== '' && currentLabel !== defaultLabel;
    const isDropdownOpen = options?.dropdownId ? !!openPreviewDropdowns[options.dropdownId] : false;

    if (isEditing) {
      return (
        <div 
          key={key}
          className={`flex items-center gap-1.5 px-2 py-1.5 rounded-lg border text-xs bg-slate-900/95 shadow-lg z-10 ${
            options?.subitemLevel === 2 ? 'ml-6' : options?.isSubitem ? 'ml-3' : ''
          }`}
          style={{ borderColor: colorSidebarAccent }}
          onClick={(e) => e.stopPropagation()}
        >
          <input
            type="text"
            autoFocus
            value={editingText}
            onChange={(e) => setEditingText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleCommitInlineEdit(key);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                handleCancelInlineEdit();
              }
            }}
            placeholder={defaultLabel}
            className="flex-1 bg-black/60 text-white font-medium text-xs px-2 py-1 rounded outline-none border border-white/20 focus:border-white/60 min-w-0"
          />
          <button
            type="button"
            onClick={() => handleCommitInlineEdit(key)}
            title="Guardar nombre (Enter)"
            className="p-1 rounded bg-emerald-500 hover:bg-emerald-600 text-white shrink-0 transition-colors"
          >
            <RiCheckLine className="text-sm" />
          </button>
          <button
            type="button"
            onClick={handleCancelInlineEdit}
            title="Cancelar (Esc)"
            className="p-1 rounded bg-slate-700 hover:bg-slate-600 text-white shrink-0 transition-colors"
          >
            <RiCloseLine className="text-sm" />
          </button>
        </div>
      );
    }

    return (
      <div
        key={key}
        onClick={() => handleSelectItem(key)}
        onDoubleClick={() => handleStartInlineEdit(key)}
        className={`group relative flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-all select-none ${
          options?.subitemLevel === 2 
            ? 'ml-5 pl-2.5 border-l border-white/10' 
            : options?.isSubitem 
            ? 'ml-2.5 pl-2.5 border-l border-white/10' 
            : ''
        } ${
          isSelected
            ? 'font-semibold text-white shadow-sm ring-1'
            : 'text-white/75 hover:text-white hover:bg-white/5'
        }`}
        style={
          isSelected
            ? {
                backgroundColor: `color-mix(in srgb, ${colorSidebarAccent} 22%, transparent)`,
                borderColor: colorSidebarAccent,
                color: '#ffffff',
                boxShadow: `0 0 0 1px ${colorSidebarAccent}`,
              }
            : undefined
        }
      >
        <div className="flex items-center gap-2 min-w-0 flex-1 mr-1">
          {options?.icon && (
            <span className="text-sm shrink-0 opacity-80 group-hover:opacity-100">
              {options.icon}
            </span>
          )}
          {options?.isSubitem && !options.icon && (
            <span 
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isModified ? 'bg-amber-400' : 'bg-white/30 group-hover:bg-white/70'
              }`}
            />
          )}
          <span className="truncate">{currentLabel || defaultLabel}</span>
          {isModified && (
            <span 
              className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" 
              title="Texto personalizado"
            />
          )}
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              handleStartInlineEdit(key);
            }}
            title="Editar nombre"
            className="opacity-0 group-hover:opacity-100 p-1 rounded text-white/70 hover:text-white hover:bg-white/20 transition-all"
          >
            <RiEditLine className="text-xs" />
          </button>

          {options?.isDropdownHeader && options.dropdownId && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                togglePreviewDropdown(options.dropdownId!);
              }}
              title={isDropdownOpen ? 'Contraer' : 'Desplegar'}
              className="p-0.5 text-white/50 hover:text-white transition-colors"
            >
              {isDropdownOpen ? <IoIosArrowDown className="text-xs" /> : <IoIosArrowForward className="text-xs" />}
            </button>
          )}
        </div>
      </div>
    );
  };

  const renderMockCustomItems = (parentId?: string, isSubmenu?: boolean) => {
    const items = customItems.filter((item) => {
      const roleMatches = item.role === sidebarPreviewRole || item.role === 'all';
      if (!roleMatches) return false;
      if (parentId) return item.parentId === parentId;
      return !item.parentId;
    });

    if (items.length === 0) return null;

    return (
      <>
        {items.map((item) => {
          const isSelected = selectedCustomItemId === item.id;
          const children = customItems.filter(
            (c) => (c.role === sidebarPreviewRole || c.role === 'all') && c.parentId === item.id
          );
          const hasChildren = children.length > 0;
          const isExpanded = openPreviewDropdowns[item.id] ?? true;

          return (
            <React.Fragment key={item.id}>
              <div
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectCustomItem(item.id);
                }}
                className={`group relative flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-all select-none ${
                  isSubmenu ? 'ml-2.5 pl-2.5 border-l border-white/10' : ''
                } ${
                  isSelected
                    ? 'font-semibold text-white shadow-sm ring-1'
                    : 'text-white/80 hover:text-white hover:bg-white/5'
                }`}
                style={
                  isSelected
                    ? {
                        backgroundColor: `color-mix(in srgb, ${colorSidebarAccent} 22%, transparent)`,
                        borderColor: colorSidebarAccent,
                        color: '#ffffff',
                        boxShadow: `0 0 0 1px ${colorSidebarAccent}`,
                      }
                    : undefined
                }
              >
                <div className="flex items-center gap-2 min-w-0 flex-1 mr-1" title={item.label}>
                  {!isSubmenu && item.iconName ? (
                    <span className="text-sm shrink-0 opacity-80 group-hover:opacity-100">
                      {renderCustomSidebarIcon(item.iconName, 'text-sm')}
                    </span>
                  ) : null}
                  <span className="truncate">{item.label}</span>
                  <span className="px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider bg-indigo-500/25 text-indigo-200 border border-indigo-400/25 shrink-0">
                    Personalizado
                  </span>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {hasChildren && !isSubmenu && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePreviewDropdown(item.id);
                      }}
                      className="p-0.5 text-white/50 hover:text-white transition-colors"
                      title={isExpanded ? 'Contraer' : 'Expandir'}
                    >
                      {isExpanded ? <IoIosArrowDown className="text-xs" /> : <IoIosArrowForward className="text-xs" />}
                    </button>
                  )}
                  {item.targetType === 'external' ? (
                    <RiExternalLinkLine className="text-xs text-white/50" title="Enlace Web Externo" />
                  ) : item.targetType === 'none' || !item.route ? (
                    <span className="text-[10px] text-amber-300/80 font-bold" title="Sin ruta asignada (Contenedor)">📁</span>
                  ) : (
                    <RiCompass3Line className="text-xs text-white/50" title="Ruta Interna" />
                  )}
                </div>
              </div>

              {!isSubmenu && hasChildren && isExpanded && (
                <div className="space-y-1">
                  {renderMockCustomItems(item.id, true)}
                </div>
              )}
            </React.Fragment>
          );
        })}
      </>
    );
  };

  useEffect(() => {
    const fetchSidebarConfig = async () => {
      try {
        const docRef = doc(db, 'configuracion', 'branding');
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.colorSidebarBackground) {
            setColorSidebarBackground(data.colorSidebarBackground);
          }
          if (data.colorSidebarAccent) {
            setColorSidebarAccent(data.colorSidebarAccent);
          }
          if (data.sidebarLabels && typeof data.sidebarLabels === 'object') {
            const merged = mergeSidebarLabelsWithLegacy(data.sidebarLabels);
            setSidebarLabels(merged);
            setSavedSidebarLabels(merged);
          }
          if (data.sidebarOrder !== undefined) {
            const normalizedOrder = normalizeSidebarOrder(data.sidebarOrder);
            setSidebarOrder(normalizedOrder);
            setSavedSidebarOrder(normalizedOrder);
          }
          if (data.sidebarPlacements !== undefined) {
            const normalizedPlacements = normalizeSidebarPlacements(data.sidebarPlacements);
            setSidebarPlacements(normalizedPlacements);
            setSavedSidebarPlacements(normalizedPlacements);
          }
        }
      } catch (error) {
        console.error('Error al obtener configuración del menú lateral:', error);
        toast.error('No se pudo cargar la configuración del menú lateral');
      } finally {
        setLoading(false);
      }
    };

    fetchSidebarConfig();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      const docRef = doc(db, 'configuracion', 'branding');
      const normalizedOrder = normalizeSidebarOrder(sidebarOrder);
      const normalizedPlacements = normalizeSidebarPlacements(sidebarPlacements);

      try {
        await updateDoc(docRef, {
          sidebarLabels,
          sidebarOrder: normalizedOrder,
          sidebarPlacements: normalizedPlacements,
          ultimaActualizacion: new Date(),
        });
      } catch {
        await setDoc(
          docRef,
          {
            sidebarLabels,
            sidebarOrder: normalizedOrder,
            sidebarPlacements: normalizedPlacements,
            ultimaActualizacion: new Date(),
          },
          { merge: true }
        );
      }

      if (typeof window !== 'undefined') {
        localStorage.setItem('sidebar_labels', JSON.stringify(sidebarLabels));
        localStorage.setItem('sidebar_order', JSON.stringify(normalizedOrder));
        localStorage.setItem('sidebar_placements', JSON.stringify(normalizedPlacements));
      }

      setSavedSidebarLabels(sidebarLabels);
      setSavedSidebarOrder(normalizedOrder);
      setSavedSidebarPlacements(normalizedPlacements);
      toast.success('¡Configuración y orden del menú lateral guardados en tiempo real!');
    } catch (error) {
      console.error('Error al guardar menú lateral:', error);
      toast.error('Ocurrió un error al guardar el menú lateral');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = () => {
    if (
      window.confirm(
        '¿Desea restablecer todos los nombres, ubicaciones y el orden personalizado del menú lateral a sus valores predeterminados?'
      )
    ) {
      setSidebarLabels(DEFAULT_SIDEBAR_LABELS);
      setSidebarOrder({});
      setSidebarPlacements({});
    }
  };

  const handleMoveItemInRole = (
    roleId: SidebarConfigurableRole,
    itemId: string,
    targetScopeKey: string,
    targetIndex?: number
  ) => {
    const { nextOrder, nextPlacements, moved } = moveItemToScope({
      role: roleId,
      itemId,
      targetScopeKey,
      targetIndex,
      customItems,
      sidebarOrder,
      sidebarPlacements,
    });
    if (!moved) return;
    setSidebarOrder(nextOrder);
    setSidebarPlacements(nextPlacements);
    if (targetScopeKey.startsWith('sub:')) {
      const targetParentId = targetScopeKey.slice(4);
      setExpandedEditorGroups((prev) => ({ ...prev, [targetParentId]: true }));
      setOpenPreviewDropdowns((prev) => ({ ...prev, [targetParentId]: true }));
    }
  };

  const handleSidebarLabelChange = (key: SidebarLabelKey, val: string) => {
    setSidebarLabels((prev) => ({ ...prev, [key]: val }));
  };

  const handleResetSingleSidebarLabel = (key: SidebarLabelKey) => {
    setSidebarLabels((prev) => ({ ...prev, [key]: DEFAULT_SIDEBAR_LABELS[key] }));
  };

  const handleResetRoleSidebarLabels = (roleId: string) => {
    const roleMeta = SIDEBAR_ROLES_METADATA.find((r) => r.roleId === roleId);
    if (!roleMeta) return;
    if (
      window.confirm(
        `¿Está seguro de que desea restablecer los nombres y el orden de "${roleMeta.roleName}" a sus valores originales?`
      )
    ) {
      setSidebarLabels((prev) => {
        const next = { ...prev };
        roleMeta.categories.forEach((cat) => {
          cat.items.forEach((item) => {
            next[item.key] = DEFAULT_SIDEBAR_LABELS[item.key];
          });
        });
        return next;
      });
      if (roleId !== 'general') {
        const cfgRole = roleId as SidebarConfigurableRole;
        const allValidScopes = getAllValidScopesForRole(cfgRole, customItems);
        const validSet = new Set(allValidScopes);
        setSidebarOrder((prev) => {
          const next = { ...prev };
          allValidScopes.forEach((k) => {
            delete next[k];
          });
          return next;
        });
        setSidebarPlacements((prev) => {
          const next = { ...prev };
          Object.entries(prev).forEach(([id, sc]) => {
            if (validSet.has(sc) || getDefaultPlacementScope(cfgRole, id, customItems) !== null) {
              delete next[id];
            }
          });
          return next;
        });
      }
      toast.info(`Nombres, orden y ubicaciones de ${roleMeta.roleName} restablecidos.`);
    }
  };

  const getCustomizedCount = (roleId?: string) => {
    if (!roleId || roleId === 'all') {
      return Object.keys(sidebarLabels).filter(
        (k) =>
          sidebarLabels[k as SidebarLabelKey] &&
          sidebarLabels[k as SidebarLabelKey] !== DEFAULT_SIDEBAR_LABELS[k as SidebarLabelKey]
      ).length;
    }
    const roleMeta = SIDEBAR_ROLES_METADATA.find((r) => r.roleId === roleId);
    if (!roleMeta) return 0;
    let count = 0;
    roleMeta.categories.forEach((cat) => {
      cat.items.forEach((item) => {
        const val = sidebarLabels[item.key];
        if (val && val !== DEFAULT_SIDEBAR_LABELS[item.key]) {
          count++;
        }
      });
    });
    return count;
  };

  const customizedCountTotal = getCustomizedCount('all');
  const hasLabelChanges = Object.keys(DEFAULT_SIDEBAR_LABELS).some(
    (k) =>
      (sidebarLabels[k as SidebarLabelKey] ?? DEFAULT_SIDEBAR_LABELS[k as SidebarLabelKey]) !==
      (savedSidebarLabels[k as SidebarLabelKey] ?? DEFAULT_SIDEBAR_LABELS[k as SidebarLabelKey])
  );
  const hasOrderChanges =
    JSON.stringify(normalizeSidebarOrder(sidebarOrder)) !==
    JSON.stringify(normalizeSidebarOrder(savedSidebarOrder));
  const hasPlacementChanges =
    JSON.stringify(normalizeSidebarPlacements(sidebarPlacements)) !==
    JSON.stringify(normalizeSidebarPlacements(savedSidebarPlacements));
  const hasUnsavedChanges = hasLabelChanges || hasOrderChanges || hasPlacementChanges;

  const getScopeDestinationLabel = (
    roleId: SidebarConfigurableRole,
    scopeKey: string
  ): string => {
    const sections = SIDEBAR_SECTIONS_BY_ROLE[roleId] || [];
    const sec = sections.find((s) => s.scopeKey === scopeKey);
    if (sec) {
      return `Sección: ${sidebarLabels[sec.sectionLabelKey] || sec.sectionDefaultLabel}`;
    }
    if (scopeKey.startsWith('sub:')) {
      const parentId = scopeKey.slice(4);
      const customParent = customItems.find((c) => c.id === parentId);
      if (customParent) {
        return `Submenú: ${customParent.label}`;
      }
      const meta = findItemMeta(parentId as SidebarLabelKey);
      return `Submenú: ${sidebarLabels[parentId as SidebarLabelKey] || meta.labelOriginal}`;
    }
    return scopeKey;
  };

  const renderDestinationSelect = (
    roleId: SidebarConfigurableRole,
    itemId: string,
    currentScopeKey: string,
    compact = false
  ) => {
    const validScopes = getAllValidScopesForRole(roleId, customItems);
    const allowedScopes = validScopes.filter((sc) =>
      canMoveItemToScope(roleId, itemId, sc, {
        customItems,
        sidebarOrder,
        sidebarPlacements,
      })
    );
    if (allowedScopes.length <= 1) return null;

    return (
      <select
        aria-label={`Mover ${itemId} a otra ubicación`}
        value={currentScopeKey}
        onClick={(e) => e.stopPropagation()}
        onChange={(e) => {
          e.stopPropagation();
          const nextScope = e.target.value;
          if (nextScope && nextScope !== currentScopeKey) {
            handleMoveItemInRole(roleId, itemId, nextScope);
          }
        }}
        className={`rounded-lg border border-slate-200 bg-slate-50 hover:bg-white text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-indigo-400 transition-colors max-w-[175px] truncate ${
          compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2 py-1 text-[10px]'
        }`}
        title="Mover este menú o submenú a otra sección o dentro de otro menú"
      >
        {allowedScopes.map((sc) => (
          <option key={sc} value={sc}>
            {sc === currentScopeKey
              ? `En: ${getScopeDestinationLabel(roleId, sc)}`
              : `Mover a → ${getScopeDestinationLabel(roleId, sc)}`}
          </option>
        ))}
      </select>
    );
  };

  const filteredRoleMetas = SIDEBAR_ROLES_METADATA.filter((roleMeta) => {
    if (sidebarRoleTab === 'all') return true;
    return roleMeta.roleId === sidebarRoleTab;
  })
    .map((roleMeta) => {
      if (!sidebarSearch.trim()) return roleMeta;
      const q = sidebarSearch.toLowerCase().trim();
      const filteredCategories = roleMeta.categories
        .map((cat) => {
          const filteredItems = cat.items.filter((item) => {
            const currentVal = (sidebarLabels[item.key] || '').toLowerCase();
            const defaultVal = item.labelOriginal.toLowerCase();
            const desc = item.description.toLowerCase();
            const route = (item.route || '').toLowerCase();
            return (
              currentVal.includes(q) ||
              defaultVal.includes(q) ||
              desc.includes(q) ||
              route.includes(q)
            );
          });
          return { ...cat, items: filteredItems };
        })
        .filter((cat) => cat.items.length > 0);

      return { ...roleMeta, categories: filteredCategories };
    })
    .filter((roleMeta) => roleMeta.categories.length > 0);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 sm:p-6 mx-auto min-h-screen max-w-[1720px] w-full">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          prefetch={false}
          href="/admin/configuracion"
          className="text-sm font-semibold text-slate-500 hover:text-slate-800 transition-colors inline-flex items-center gap-1"
        >
          <RiArrowLeftLine /> Volver a Configuración
        </Link>

        <Link
          prefetch={false}
          href="/admin/configuracion/personalizacion?section=sidebar"
          className="text-xs font-semibold text-violet-600 hover:text-violet-700 bg-violet-50 hover:bg-violet-100 px-3 py-1.5 rounded-xl border border-violet-200/80 transition-colors inline-flex items-center gap-1.5"
        >
          <RiPaletteLine className="text-sm" />
          Editar colores del Sidebar →
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <RiSideBarLine className="text-2xl" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">
              Menú y Navegación (Sidebar)
            </h1>
            <p className="text-slate-500 text-sm">
              Edita directamente los nombres de cada menú y submenú por rol, y visualiza el resultado en tiempo real.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {hasUnsavedChanges && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              Cambios sin guardar
            </span>
          )}
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[42px] px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 font-semibold text-sm transition-all inline-flex items-center justify-center gap-2 active:scale-95"
          >
            <RiRefreshLine /> Restablecer todo
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="min-h-[42px] px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-semibold text-sm transition-all inline-flex items-center justify-center gap-2 shadow-sm hover:shadow active:scale-95"
          >
            {saving ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                <RiSave2Line /> Guardar Cambios
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Panel de Controles */}
        <div className="lg:col-span-7 bg-white p-5 sm:p-6 rounded-3xl border border-slate-100 shadow-sm flex flex-col justify-between">
          <div>
            <div className="space-y-4">
              {/* Tabs de Rol */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-thin">
                {[
                  { id: 'admin', label: 'Administrador', icon: RiShieldUserLine, count: getCustomizedCount('admin') },
                  { id: 'director', label: 'Directores', icon: RiBuilding4Line, count: getCustomizedCount('director') },
                  { id: 'docente', label: 'Docentes', icon: RiUserStarLine, count: getCustomizedCount('docente') },
                  { id: 'especialista', label: 'Especialistas', icon: RiTeamLine, count: getCustomizedCount('especialista') },
                  { id: 'general', label: 'Cabecera', icon: RiGlobalLine, count: getCustomizedCount('general') },
                  { id: 'all', label: 'Todos', icon: RiSideBarLine, count: customizedCountTotal },
                ].map((tab) => {
                  const Icon = tab.icon;
                  const isActive = sidebarRoleTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setSidebarRoleTab(tab.id as any);
                        if (tab.id !== 'all' && tab.id !== 'general') {
                          setSidebarPreviewRole(tab.id as any);
                        }
                      }}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap min-h-[38px] ${
                        isActive
                          ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-200'
                          : 'bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900 border border-slate-200/80'
                      }`}
                    >
                      <Icon className={`text-sm ${isActive ? 'text-white' : 'text-slate-400'}`} />
                      <span>{tab.label}</span>
                      {tab.count > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                            isActive ? 'bg-white/20 text-white' : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Barra de Búsqueda + Restablecer Rol */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 bg-slate-50 p-2.5 rounded-2xl border border-slate-200/70">
                <div className="relative flex-1">
                  <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-base" />
                  <input
                    type="text"
                    value={sidebarSearch}
                    onChange={(e) => setSidebarSearch(e.target.value)}
                    placeholder="Buscar menú, submenú o enlace..."
                    className="w-full pl-9 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[38px]"
                  />
                  {sidebarSearch && (
                    <button
                      type="button"
                      onClick={() => setSidebarSearch('')}
                      aria-label="Limpiar búsqueda"
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                    >
                      <RiCloseLine className="text-base" />
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {sidebarRoleTab !== 'all' && (
                    <button
                      type="button"
                      onClick={() => handleResetRoleSidebarLabels(sidebarRoleTab)}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 bg-white hover:bg-rose-50 hover:text-rose-600 border border-slate-200 hover:border-rose-200 transition-colors min-h-[38px]"
                      title="Restablecer los textos de este rol a sus valores predeterminados"
                    >
                      <RiRestartLine className="text-sm" />
                      <span>Restablecer rol</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Árbol Unificado: Secciones Editables + Menús del Sistema y Personalizados con Drag & Drop */}
              {sidebarSearch.trim() ? (
                filteredRoleMetas.length === 0 ? (
                  <div className="text-center py-8 px-4 bg-slate-50 rounded-2xl border border-dashed border-slate-300">
                    <RiSearchLine className="mx-auto text-3xl text-slate-400 mb-2" />
                    <p className="text-xs font-semibold text-slate-600">No se encontraron elementos de menú</p>
                    <p className="text-[11px] text-slate-400 mt-1">Intenta con otro término de búsqueda.</p>
                    <button
                      type="button"
                      onClick={() => setSidebarSearch('')}
                      className="mt-3 px-3 py-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 bg-indigo-50 rounded-lg transition-colors"
                    >
                      Limpiar búsqueda
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4 max-h-[68vh] overflow-y-auto pr-1 scrollbar-thin">
                    <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-medium">
                      <RiInformationLine className="text-sm shrink-0" />
                      <span>Limpia la búsqueda para reordenar menús mediante arrastrar y soltar.</span>
                    </div>
                    {filteredRoleMetas.map((roleMeta) => (
                      <div key={roleMeta.roleId} className="space-y-3">
                        {roleMeta.categories.map((cat) => (
                          <div key={cat.categoryId} className="bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/70 space-y-2.5">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                              {cat.categoryTitle}
                            </h3>
                            {cat.items.map((item) => {
                              const currentVal = sidebarLabels[item.key] ?? '';
                              const isModified = currentVal.trim() !== '' && currentVal !== item.labelOriginal;
                              const isSubmenu = isSubmenuItem(item.key);
                              const isSelected = selectedSidebarKey === item.key;

                              return (
                                <div key={item.key} className={`${isSubmenu ? 'ml-4 pl-3 border-l-2 border-indigo-200' : ''}`}>
                                  <div
                                    onClick={() => {
                                      handleSelectItem(item.key);
                                      if (roleMeta.roleId !== 'general') {
                                        setSidebarPreviewRole(roleMeta.roleId as any);
                                      }
                                    }}
                                    className={`p-3 bg-white rounded-xl border transition-all shadow-xs ${
                                      isSelected ? 'border-indigo-400 ring-1 ring-indigo-200' : 'border-slate-200 hover:border-indigo-200'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2 mb-1.5">
                                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                        <span
                                          className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                            item.isHeader
                                              ? 'bg-amber-100 text-amber-800'
                                              : isSubmenu
                                              ? 'bg-slate-100 text-slate-600'
                                              : 'bg-indigo-50 text-indigo-700'
                                          }`}
                                        >
                                          {item.isHeader ? 'Sección' : isSubmenu ? 'Submenú' : 'Menú'}
                                        </span>
                                        <span className="text-xs font-semibold text-slate-700 truncate">
                                          {item.labelOriginal}
                                        </span>
                                        {isModified && (
                                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                            Modificado
                                          </span>
                                        )}
                                      </div>
                                      {isModified && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleResetSingleSidebarLabel(item.key);
                                          }}
                                          title={`Restablecer a "${item.labelOriginal}"`}
                                          aria-label={`Restablecer texto de ${item.labelOriginal}`}
                                          className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors shrink-0"
                                        >
                                          <RiRestartLine className="text-sm" />
                                        </button>
                                      )}
                                    </div>
                                    <input
                                      type="text"
                                      value={currentVal}
                                      onFocus={() => {
                                        handleSelectItem(item.key);
                                        if (roleMeta.roleId !== 'general') {
                                          setSidebarPreviewRole(roleMeta.roleId as any);
                                        }
                                      }}
                                      onChange={(e) => handleSidebarLabelChange(item.key, e.target.value)}
                                      placeholder={item.labelOriginal}
                                      className={`w-full px-3 py-2 rounded-lg text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[38px] border ${
                                        isModified
                                          ? 'border-indigo-300 bg-indigo-50/20 text-slate-900 font-semibold'
                                          : 'border-slate-200 bg-slate-50/50 text-slate-700'
                                      }`}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <div className="space-y-4 max-h-[68vh] overflow-y-auto pr-1 scrollbar-thin">
                  {SIDEBAR_ROLES_METADATA.filter((roleMeta) => {
                    if (sidebarRoleTab === 'all') return true;
                    return roleMeta.roleId === sidebarRoleTab;
                  }).map((roleMeta) => {
                    if (roleMeta.roleId === 'general') {
                      return (
                        <div key="general" className="space-y-3">
                          {sidebarRoleTab === 'all' && (
                            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                  {roleMeta.roleName}
                                </span>
                                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600">
                                  {roleMeta.roleBadge}
                                </span>
                              </div>
                            </div>
                          )}
                          {roleMeta.categories.map((cat) => (
                            <div key={cat.categoryId} className="bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/70 space-y-2.5">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <div className="w-1.5 h-3.5 bg-amber-500 rounded-full" />
                                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                                    {cat.categoryTitle}
                                  </h3>
                                </div>
                                <span className="text-[10px] font-medium text-slate-400">
                                  {cat.items.length} {cat.items.length === 1 ? 'opción' : 'opciones'}
                                </span>
                              </div>
                              {cat.items.map((item) => {
                                const currentVal = sidebarLabels[item.key] ?? '';
                                const isModified = currentVal.trim() !== '' && currentVal !== item.labelOriginal;
                                const isSelected = selectedSidebarKey === item.key;
                                return (
                                  <div
                                    key={item.key}
                                    onClick={() => handleSelectItem(item.key)}
                                    className={`p-3 bg-white rounded-xl border transition-all shadow-xs ${
                                      isSelected ? 'border-indigo-400 ring-1 ring-indigo-200' : 'border-slate-200 hover:border-indigo-200'
                                    }`}
                                  >
                                    <div className="flex items-center justify-between gap-2 mb-1.5">
                                      <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                                          {cat.categoryId === 'cabecera_secciones' ? 'Sección' : 'Cabecera'}
                                        </span>
                                        <span className="text-xs font-semibold text-slate-700 truncate">
                                          {item.labelOriginal}
                                        </span>
                                        {isModified && (
                                          <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                            Modificado
                                          </span>
                                        )}
                                      </div>
                                      {isModified && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleResetSingleSidebarLabel(item.key);
                                          }}
                                          title={`Restablecer a "${item.labelOriginal}"`}
                                          aria-label={`Restablecer texto de ${item.labelOriginal}`}
                                          className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors shrink-0"
                                        >
                                          <RiRestartLine className="text-sm" />
                                        </button>
                                      )}
                                    </div>
                                    <input
                                      type="text"
                                      value={currentVal}
                                      onFocus={() => handleSelectItem(item.key)}
                                      onChange={(e) => handleSidebarLabelChange(item.key, e.target.value)}
                                      placeholder={item.labelOriginal}
                                      className={`w-full px-3 py-2 rounded-lg text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[38px] border ${
                                        isModified
                                          ? 'border-indigo-300 bg-indigo-50/20 text-slate-900 font-semibold'
                                          : 'border-slate-200 bg-slate-50/50 text-slate-700'
                                      }`}
                                    />
                                    <p className="text-[11px] text-slate-400 mt-1">{item.description}</p>
                                  </div>
                                );
                              })}
                            </div>
                          ))}
                        </div>
                      );
                    }

                    const roleId = roleMeta.roleId as SidebarConfigurableRole;
                    const sections = SIDEBAR_SECTIONS_BY_ROLE[roleId] || [];
                    const validScopesForRole = getAllValidScopesForRole(roleId, customItems);

                    const getDragItemLabel = (entry: ResolvedScopeItem): string =>
                      entry.kind === 'custom' && entry.customItem
                        ? entry.customItem.label
                        : sidebarLabels[entry.key!] || findItemMeta(entry.key!).labelOriginal;

                    const renderSubmenuItemCard = (
                      sub: ResolvedScopeItem,
                      subDragHandle: React.ReactNode,
                      subScopeKey: string
                    ) => {
                      if (sub.kind === 'custom' && sub.customItem) {
                        const cItem = sub.customItem;
                        return (
                          <div className="p-2.5 bg-indigo-50/50 rounded-xl border border-indigo-200/80 flex items-center justify-between gap-2 flex-wrap sm:flex-nowrap">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              {subDragHandle}
                              <span className="text-indigo-600 shrink-0">
                                {renderCustomSidebarIcon(cItem.iconName, 'text-sm')}
                              </span>
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-100 text-indigo-700">
                                    Personalizado
                                  </span>
                                  <span className="text-xs font-bold text-slate-800 truncate">
                                    {cItem.label}
                                  </span>
                                </div>
                                {cItem.route && (
                                  <p className="text-[10px] font-mono text-slate-500 truncate mt-0.5">
                                    {cItem.route}
                                  </p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {renderDestinationSelect(roleId, sub.id, subScopeKey, true)}
                              <button
                                type="button"
                                onClick={() => handleDeleteCustomItem(cItem.id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-600 hover:bg-white transition-colors"
                                title="Eliminar submenú"
                                aria-label={`Eliminar ${cItem.label}`}
                              >
                                <RiDeleteBinLine className="text-sm" />
                              </button>
                            </div>
                          </div>
                        );
                      }

                      const subKey = sub.key!;
                      const subMeta = findItemMeta(subKey);
                      const subVal = sidebarLabels[subKey] ?? '';
                      const isSubModified =
                        subVal.trim() !== '' && subVal !== subMeta.labelOriginal;
                      const isSubSelected = selectedSidebarKey === subKey;

                      return (
                        <div
                          onClick={() => {
                            handleSelectItem(subKey);
                            setSidebarPreviewRole(roleId);
                          }}
                          className={`p-2.5 bg-white rounded-xl border transition-all shadow-xs ${
                            isSubSelected
                              ? 'border-indigo-400 ring-1 ring-indigo-200'
                              : 'border-slate-200 hover:border-indigo-200'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                            <div className="flex items-center gap-1.5 flex-wrap min-w-0 flex-1">
                              {subDragHandle}
                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                                Submenú
                              </span>
                              <span className="text-xs font-semibold text-slate-700 truncate">
                                {subMeta.labelOriginal}
                              </span>
                              {isSubModified && (
                                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                  Modificado
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {renderDestinationSelect(roleId, sub.id, subScopeKey, true)}
                              {isSubModified && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleResetSingleSidebarLabel(subKey);
                                  }}
                                  title={`Restablecer a "${subMeta.labelOriginal}"`}
                                  aria-label={`Restablecer texto de ${subMeta.labelOriginal}`}
                                  className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors shrink-0"
                                >
                                  <RiRestartLine className="text-sm" />
                                </button>
                              )}
                            </div>
                          </div>
                          <input
                            type="text"
                            value={subVal}
                            onFocus={() => {
                              handleSelectItem(subKey);
                              setSidebarPreviewRole(roleId);
                            }}
                            onChange={(e) => handleSidebarLabelChange(subKey, e.target.value)}
                            placeholder={subMeta.labelOriginal}
                            className={`w-full px-3 py-1.5 rounded-lg text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[36px] border ${
                              isSubModified
                                ? 'border-indigo-300 bg-indigo-50/20 text-slate-900 font-semibold'
                                : 'border-slate-200 bg-slate-50/50 text-slate-700'
                            }`}
                          />
                        </div>
                      );
                    };

                    return (
                      <RoleMultiContainerDnd
                        key={roleId}
                        roleId={roleId}
                        onMoveItem={(itemId, targetScopeKey, targetIndex) =>
                          handleMoveItemInRole(roleId, itemId, targetScopeKey, targetIndex)
                        }
                        getDragOverlayLabel={(activeId) => {
                          const cItem = customItems.find((c) => c.id === activeId);
                          return cItem
                            ? cItem.label
                            : sidebarLabels[activeId as SidebarLabelKey] ||
                                findItemMeta(activeId as SidebarLabelKey).labelOriginal;
                        }}
                      >
                        <div className="space-y-3.5">
                          {sidebarRoleTab === 'all' && (
                            <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200">
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                                  {roleMeta.roleName}
                                </span>
                                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600">
                                  {roleMeta.roleBadge}
                                </span>
                              </div>
                            </div>
                          )}

                          {sections.map((section) => {
                            const sectionVal = sidebarLabels[section.sectionLabelKey] ?? '';
                            const isSectionModified =
                              sectionVal.trim() !== '' && sectionVal !== section.sectionDefaultLabel;
                            const isSectionSelected = selectedSidebarKey === section.sectionLabelKey;

                            const sortedRoots = getResolvedItemsForScope(roleId, section.scopeKey, {
                              customItems,
                              sidebarOrder,
                              sidebarPlacements,
                            });

                            return (
                              <div
                                key={section.scopeKey}
                                className="bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/80 space-y-3"
                              >
                                {/* Encabezado Editable de la Sección del Navbar / Sidebar */}
                                <div
                                  onClick={() => {
                                    handleSelectItem(section.sectionLabelKey);
                                    setSidebarPreviewRole(roleId);
                                  }}
                                  className={`p-3 rounded-xl border bg-amber-50/50 transition-all ${
                                    isSectionSelected
                                      ? 'border-amber-400 ring-1 ring-amber-200'
                                      : 'border-amber-200/80 hover:border-amber-300'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <div className="flex items-center gap-1.5 flex-wrap">
                                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-amber-100 text-amber-800">
                                        Sección del Menú
                                      </span>
                                      <span className="text-xs font-bold text-slate-800">
                                        {section.sectionDefaultLabel}
                                      </span>
                                      {isSectionModified && (
                                        <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-200/70 text-amber-900">
                                          Modificado
                                        </span>
                                      )}
                                    </div>
                                    <div className="flex items-center gap-1.5">
                                      <span className="text-[10px] font-medium text-slate-500">
                                        {sortedRoots.length} {sortedRoots.length === 1 ? 'menú' : 'menús'}
                                      </span>
                                      {isSectionModified && (
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleResetSingleSidebarLabel(section.sectionLabelKey);
                                          }}
                                          title={`Restablecer sección a "${section.sectionDefaultLabel}"`}
                                          aria-label={`Restablecer sección ${section.sectionDefaultLabel}`}
                                          className="p-1 text-slate-500 hover:text-amber-700 hover:bg-amber-100 rounded-lg transition-colors"
                                        >
                                          <RiRestartLine className="text-sm" />
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                  <input
                                    type="text"
                                    aria-label={`Nombre de sección ${section.sectionDefaultLabel}`}
                                    value={sectionVal}
                                    onFocus={() => {
                                      handleSelectItem(section.sectionLabelKey);
                                      setSidebarPreviewRole(roleId);
                                    }}
                                    onChange={(e) =>
                                      handleSidebarLabelChange(section.sectionLabelKey, e.target.value)
                                    }
                                    placeholder={section.sectionDefaultLabel}
                                    className="w-full px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wide border border-amber-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-amber-400 min-h-[36px]"
                                  />
                                </div>

                                {/* Menús Principales Ordenables con Drag & Drop dentro o entre secciones y submenús */}
                                <SortableMenuList
                                  scopeKey={section.scopeKey}
                                  items={sortedRoots}
                                  getDragLabel={(entry) => `Mover ${getDragItemLabel(entry)}`}
                                  emptyDropLabel="Suelta aquí un menú o submenú"
                                  className="space-y-2.5"
                                  renderItem={(entry, dragHandle) => {
                                    if (entry.kind === 'custom' && entry.customItem) {
                                      const cItem = entry.customItem;
                                      const subScopeKey = `sub:${cItem.id}`;
                                      const subItems = getResolvedItemsForScope(roleId, subScopeKey, {
                                        customItems,
                                        sidebarOrder,
                                        sidebarPlacements,
                                      });
                                      const canHaveSubContainer = !cItem.parentId || subItems.length > 0;
                                      const isExpanded = expandedEditorGroups[cItem.id] ?? true;

                                      return (
                                        <div className="space-y-2">
                                          <div
                                            onClick={() => {
                                              handleSelectCustomItem(cItem.id);
                                              setSidebarPreviewRole(roleId);
                                            }}
                                            className={`p-3 bg-white rounded-xl border flex items-center justify-between gap-2 flex-wrap shadow-xs transition-all ${
                                              selectedCustomItemId === cItem.id
                                                ? 'border-indigo-400 ring-1 ring-indigo-200'
                                                : 'border-indigo-200 hover:border-indigo-300'
                                            }`}
                                          >
                                            <div className="flex items-center gap-2 min-w-0 flex-1">
                                              {dragHandle}
                                              <span className="text-indigo-600 shrink-0">
                                                {renderCustomSidebarIcon(cItem.iconName, 'text-base')}
                                              </span>
                                              <div className="min-w-0 flex-1">
                                                <div className="flex items-center gap-1.5 flex-wrap">
                                                  <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-100 text-indigo-700">
                                                    Personalizado
                                                  </span>
                                                  {cItem.role === 'all' && (
                                                    <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600">
                                                      Todos
                                                    </span>
                                                  )}
                                                  <span className="text-xs font-bold text-slate-800 truncate">
                                                    {cItem.label}
                                                  </span>
                                                </div>
                                                <p className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                                                  {cItem.targetType === 'none' || !cItem.route
                                                    ? 'Contenedor desplegable (sin ruta)'
                                                    : cItem.route}
                                                </p>
                                              </div>
                                            </div>

                                            <div className="flex items-center gap-1 shrink-0 flex-wrap">
                                              {renderDestinationSelect(roleId, entry.id, section.scopeKey)}
                                              {canHaveSubContainer && (
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    toggleEditorGroup(cItem.id);
                                                  }}
                                                  className="inline-flex items-center gap-1 px-1.5 py-1 rounded-lg text-[10px] font-semibold text-slate-500 hover:text-slate-700 hover:bg-slate-100"
                                                  title={isExpanded ? 'Ocultar submenús' : 'Ver submenús'}
                                                >
                                                  <span>{subItems.length}</span>
                                                  {isExpanded ? <IoIosArrowDown className="text-xs" /> : <IoIosArrowForward className="text-xs" />}
                                                </button>
                                              )}
                                              <button
                                                type="button"
                                                onClick={(e) => {
                                                  e.stopPropagation();
                                                  handleDeleteCustomItem(cItem.id);
                                                }}
                                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                                title="Eliminar menú"
                                                aria-label={`Eliminar ${cItem.label}`}
                                              >
                                                <RiDeleteBinLine className="text-sm" />
                                              </button>
                                            </div>
                                          </div>

                                          {canHaveSubContainer && isExpanded && (
                                            <div className="ml-5 pl-3 border-l-2 border-indigo-200">
                                              <SortableMenuList
                                                scopeKey={subScopeKey}
                                                items={subItems}
                                                getDragLabel={(sub) => `Mover submenú ${getDragItemLabel(sub)}`}
                                                emptyDropLabel="Arrastra aquí un menú o submenú"
                                                className="space-y-1.5"
                                                renderItem={(sub, subDragHandle) =>
                                                  renderSubmenuItemCard(sub, subDragHandle, subScopeKey)
                                                }
                                              />
                                            </div>
                                          )}
                                        </div>
                                      );
                                    }

                                    const sysKey = entry.key!;
                                    const meta = findItemMeta(sysKey);
                                    const currentVal = sidebarLabels[sysKey] ?? '';
                                    const isModified =
                                      currentVal.trim() !== '' && currentVal !== meta.labelOriginal;
                                    const isSelected = selectedSidebarKey === sysKey;

                                    const subScopeKey = `sub:${entry.id}`;
                                    const hasSubContainer = validScopesForRole.includes(subScopeKey);
                                    const sortedSubEntries = hasSubContainer
                                      ? getResolvedItemsForScope(roleId, subScopeKey, {
                                          customItems,
                                          sidebarOrder,
                                          sidebarPlacements,
                                        })
                                      : [];
                                    const isGroupExpanded = expandedEditorGroups[entry.id] ?? true;

                                    return (
                                      <div className="space-y-2">
                                        <div
                                          onClick={() => {
                                            handleSelectItem(sysKey);
                                            setSidebarPreviewRole(roleId);
                                          }}
                                          className={`p-3 bg-white rounded-xl border transition-all shadow-xs ${
                                            isSelected
                                              ? 'border-indigo-400 ring-1 ring-indigo-200'
                                              : 'border-slate-200 hover:border-indigo-200'
                                          }`}
                                        >
                                          <div className="flex items-center justify-between gap-2 mb-1.5 flex-wrap">
                                            <div className="flex items-center gap-1.5 flex-wrap min-w-0 flex-1">
                                              {dragHandle}
                                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-50 text-indigo-700">
                                                {hasSubContainer ? 'Menú / Grupo' : 'Menú'}
                                              </span>
                                              <span className="text-xs font-semibold text-slate-700 truncate">
                                                {meta.labelOriginal}
                                              </span>
                                              {isModified && (
                                                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                                                  Modificado
                                                </span>
                                              )}
                                            </div>
                                            <div className="flex items-center gap-1 shrink-0 flex-wrap">
                                              {renderDestinationSelect(roleId, entry.id, section.scopeKey)}
                                              {hasSubContainer && (
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    toggleEditorGroup(entry.id);
                                                  }}
                                                  title={isGroupExpanded ? 'Ocultar submenús' : 'Ver submenús'}
                                                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[10px] font-semibold text-slate-500 hover:text-indigo-700 hover:bg-indigo-50 transition-colors"
                                                >
                                                  <span>{sortedSubEntries.length}</span>
                                                  {isGroupExpanded ? (
                                                    <IoIosArrowDown className="text-xs" />
                                                  ) : (
                                                    <IoIosArrowForward className="text-xs" />
                                                  )}
                                                </button>
                                              )}
                                              {isModified && (
                                                <button
                                                  type="button"
                                                  onClick={(e) => {
                                                    e.stopPropagation();
                                                    handleResetSingleSidebarLabel(sysKey);
                                                  }}
                                                  title={`Restablecer a "${meta.labelOriginal}"`}
                                                  aria-label={`Restablecer texto de ${meta.labelOriginal}`}
                                                  className="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors shrink-0"
                                                >
                                                  <RiRestartLine className="text-sm" />
                                                </button>
                                              )}
                                            </div>
                                          </div>

                                          <input
                                            type="text"
                                            value={currentVal}
                                            onFocus={() => {
                                              handleSelectItem(sysKey);
                                              setSidebarPreviewRole(roleId);
                                            }}
                                            onChange={(e) =>
                                              handleSidebarLabelChange(sysKey, e.target.value)
                                            }
                                            placeholder={meta.labelOriginal}
                                            className={`w-full px-3 py-2 rounded-lg text-xs transition-colors focus:outline-none focus:ring-2 focus:ring-indigo-500 min-h-[38px] border ${
                                              isModified
                                                ? 'border-indigo-300 bg-indigo-50/20 text-slate-900 font-semibold'
                                                : 'border-slate-200 bg-slate-50/50 text-slate-700'
                                            }`}
                                          />
                                        </div>

                                        {/* Submenús ordenables y movibles entre contenedores */}
                                        {hasSubContainer && isGroupExpanded && (
                                          <div className="ml-5 pl-3 border-l-2 border-indigo-200 space-y-2">
                                            <SortableMenuList
                                              scopeKey={subScopeKey}
                                              items={sortedSubEntries}
                                              getDragLabel={(sub) =>
                                                `Mover submenú ${getDragItemLabel(sub)}`
                                              }
                                              emptyDropLabel="Arrastra aquí un menú o submenú"
                                              className="space-y-2"
                                              renderItem={(sub, subDragHandle) =>
                                                renderSubmenuItemCard(sub, subDragHandle, subScopeKey)
                                              }
                                            />
                                          </div>
                                        )}
                                      </div>
                                    );
                                  }}
                                />
                              </div>
                            );
                          })}
                        </div>
                      </RoleMultiContainerDnd>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Panel de Previsualización en Vivo */}
        <div className="lg:col-span-5 lg:sticky lg:top-6 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden flex flex-col">
          <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
              Previsualización del Menú Lateral
            </span>
            <div className="flex gap-1.5">
              <div className="w-2.5 h-2.5 rounded-full bg-red-400" />
              <div className="w-2.5 h-2.5 rounded-full bg-amber-400" />
              <div className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
            </div>
          </div>

          <div className="flex-1 flex flex-col">
              <div className="flex-1 flex flex-col bg-slate-900 overflow-hidden text-white min-h-[650px]">
                {/* Cabecera del Preview */}
                <div className="px-5 py-3.5 bg-slate-950/90 border-b border-white/10 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse shadow-sm shadow-emerald-400/50" />
                    <div>
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-200 block">
                        Vista Previa en Tiempo Real
                      </span>
                      <span className="text-[11px] text-slate-400">
                        Refleja los cambios de la izquierda al instante
                      </span>
                    </div>
                  </div>

                  <span className="px-2.5 py-1 rounded-lg bg-indigo-600/20 text-indigo-300 border border-indigo-500/30 text-xs font-semibold capitalize">
                    {sidebarPreviewRole === 'admin' ? 'Administrador' : sidebarPreviewRole}
                  </span>
                </div>

                {/* Área de Visualización: Mock Sidebar */}
                <div className="flex-1 p-6 flex items-start justify-center overflow-y-auto">
                  {/* Mock Sidebar */}
                  <div 
                    className="w-full max-w-[320px] shrink-0 rounded-2xl p-4 flex flex-col gap-2.5 border shadow-2xl transition-all relative overflow-hidden"
                    style={{ 
                      background: `linear-gradient(175deg, ${colorSidebarBackground} 0%, color-mix(in srgb, ${colorSidebarBackground} 88%, #000000) 45%, color-mix(in srgb, ${colorSidebarBackground} 65%, #000000) 100%)`,
                      borderColor: `color-mix(in srgb, ${colorSidebarBackground} 125%, #334155)`
                    }}
                  >
                    {/* Capa de Resplandor Ambiental y Focos de Profundidad (Ambient Glow) */}
                    <div 
                      className="absolute inset-0 pointer-events-none z-[1]"
                      style={{
                        background: `
                          radial-gradient(ellipse 120% 240px at 50% -40px, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.02) 50%, transparent 80%),
                          radial-gradient(circle 240px at 100% 16%, rgba(191, 219, 254, 0.08) 0%, transparent 70%),
                          radial-gradient(circle 300px at 0% 90%, rgba(147, 197, 253, 0.06) 0%, transparent 75%)
                        `
                      }}
                    />

                    {/* Capa de textura de grano / ruido fotográfico */}
                    <div 
                      className="absolute inset-0 pointer-events-none opacity-[0.055] mix-blend-overlay z-[2]"
                      style={{
                        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 250 250' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
                        backgroundSize: '180px 180px',
                        backgroundRepeat: 'repeat'
                      }}
                    />

                    <SidebarShapeBackdrop />

                    {/* Header del Sidebar */}
                    <div className="pb-3 mb-1 border-b border-white/10 flex items-center gap-2.5 relative z-[2]">
                      <div 
                        className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs shadow-inner shrink-0"
                        style={{ backgroundColor: colorSidebarAccent, color: '#0f172a' }}
                      >
                        EVA
                      </div>
                      <div className="flex-1 min-w-0">
                        {editingKey === 'sidebar_tituloSistema' ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              autoFocus
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleCommitInlineEdit('sidebar_tituloSistema');
                                if (e.key === 'Escape') handleCancelInlineEdit();
                              }}
                              className="bg-black/60 text-white font-extrabold text-xs px-1.5 py-0.5 rounded border border-white/30 outline-none w-full"
                            />
                            <button
                              type="button"
                              onClick={() => handleCommitInlineEdit('sidebar_tituloSistema')}
                              className="p-1 rounded bg-emerald-500 text-white text-xs shrink-0"
                            >
                              <RiCheckLine />
                            </button>
                          </div>
                        ) : (
                          <div 
                            onClick={() => handleSelectItem('sidebar_tituloSistema')}
                            onDoubleClick={() => handleStartInlineEdit('sidebar_tituloSistema')}
                            className={`group flex items-center justify-between font-extrabold text-xs tracking-wider uppercase truncate cursor-pointer rounded px-1.5 py-0.5 transition-all ${
                              selectedSidebarKey === 'sidebar_tituloSistema'
                                ? 'bg-white/15 text-white ring-1 ring-white/30'
                                : 'text-white hover:bg-white/10'
                            }`}
                          >
                            <span className="truncate">{sidebarLabels.sidebar_tituloSistema || 'Competence-Lab'}</span>
                            <RiEditLine className="text-xs opacity-0 group-hover:opacity-100 ml-1 shrink-0" />
                          </div>
                        )}

                        {editingKey === 'sidebar_subtituloPrefix' ? (
                          <div className="flex items-center gap-1 mt-0.5">
                            <input
                              type="text"
                              autoFocus
                              value={editingText}
                              onChange={(e) => setEditingText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleCommitInlineEdit('sidebar_subtituloPrefix');
                                if (e.key === 'Escape') handleCancelInlineEdit();
                              }}
                              className="bg-black/60 text-white font-medium text-[10px] px-1.5 py-0.5 rounded border border-white/30 outline-none w-full"
                            />
                            <button
                              type="button"
                              onClick={() => handleCommitInlineEdit('sidebar_subtituloPrefix')}
                              className="p-1 rounded bg-emerald-500 text-white text-xs shrink-0"
                            >
                              <RiCheckLine />
                            </button>
                          </div>
                        ) : (
                          <div 
                            onClick={() => handleSelectItem('sidebar_subtituloPrefix')}
                            onDoubleClick={() => handleStartInlineEdit('sidebar_subtituloPrefix')}
                            className={`group flex items-center justify-between text-[10px] uppercase tracking-widest truncate font-medium cursor-pointer rounded px-1.5 py-0.5 transition-all ${
                              selectedSidebarKey === 'sidebar_subtituloPrefix'
                                ? 'bg-white/15 text-white/90 ring-1 ring-white/30'
                                : 'text-white/60 hover:text-white hover:bg-white/10'
                            }`}
                          >
                            <span className="truncate">{(sidebarLabels.sidebar_subtituloPrefix || 'ugel') + ' SAN IGNACIO'}</span>
                            <RiEditLine className="text-xs opacity-0 group-hover:opacity-100 ml-1 shrink-0" />
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Menús y Secciones dinámicas según el Rol y Orden Seleccionado */}
                    <div className="flex-1 space-y-1.5 overflow-y-auto max-h-[480px] pr-1 relative z-[2]">
                      {SIDEBAR_SECTIONS_BY_ROLE[sidebarPreviewRole].map((section, sIdx) => {
                        const secKey = section.sectionLabelKey;
                        const isSecEditing = editingKey === secKey;
                        const isSecSelected = selectedSidebarKey === secKey;

                        const sortedRoots = getResolvedItemsForScope(
                          sidebarPreviewRole,
                          section.scopeKey,
                          {
                            customItems,
                            sidebarOrder,
                            sidebarPlacements,
                          }
                        );

                        const renderPreviewSubItems = (sortedSubs: ResolvedScopeItem[]) => (
                          <div className="space-y-1">
                            {sortedSubs.map((sub) => {
                              if (sub.kind === 'custom' && sub.customItem) {
                                return (
                                  <div
                                    key={sub.id}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleSelectCustomItem(sub.id);
                                    }}
                                    className="ml-2.5 pl-2.5 border-l border-white/10 flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs text-white/80 hover:text-white hover:bg-white/5 cursor-pointer"
                                  >
                                    <span className="truncate">{sub.customItem.label}</span>
                                    <span className="px-1 py-0.5 rounded text-[8px] font-bold uppercase bg-indigo-500/25 text-indigo-200 shrink-0">
                                      Pers.
                                    </span>
                                  </div>
                                );
                              }
                              const subMeta = findItemMeta(sub.key!);
                              return renderMockItem(sub.key!, subMeta.labelOriginal, {
                                isSubitem: true,
                              });
                            })}
                          </div>
                        );

                        return (
                          <div key={section.scopeKey} className={sIdx > 0 ? 'pt-2' : ''}>
                            {/* Encabezado de Sección editable inline */}
                            {isSecEditing ? (
                              <div
                                className="flex items-center gap-1 px-1.5 py-1 rounded bg-black/60 border mb-1"
                                style={{ borderColor: colorSidebarAccent }}
                              >
                                <input
                                  type="text"
                                  autoFocus
                                  value={editingText}
                                  onChange={(e) => setEditingText(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleCommitInlineEdit(secKey);
                                    if (e.key === 'Escape') handleCancelInlineEdit();
                                  }}
                                  className="bg-transparent text-white font-bold text-[10px] uppercase tracking-wider outline-none w-full"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleCommitInlineEdit(secKey)}
                                  className="p-0.5 rounded bg-emerald-500 text-white text-xs shrink-0"
                                >
                                  <RiCheckLine />
                                </button>
                              </div>
                            ) : (
                              <div
                                onClick={() => handleSelectItem(secKey)}
                                onDoubleClick={() => handleStartInlineEdit(secKey)}
                                className={`group flex items-center justify-between text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded cursor-pointer transition-all mb-1 ${
                                  isSecSelected
                                    ? 'bg-white/15 text-white ring-1 ring-white/30'
                                    : 'text-white/45 hover:text-white/75 hover:bg-white/5'
                                }`}
                              >
                                <span className="truncate">
                                  {sidebarLabels[secKey] || section.sectionDefaultLabel}
                                </span>
                                <RiEditLine className="text-xs opacity-0 group-hover:opacity-100 shrink-0" />
                              </div>
                            )}

                            <div className="space-y-1">
                              {sortedRoots.map((entry) => {
                                const sortedSubs = getResolvedItemsForScope(
                                  sidebarPreviewRole,
                                  `sub:${entry.id}`,
                                  {
                                    customItems,
                                    sidebarOrder,
                                    sidebarPlacements,
                                  }
                                );

                                if (entry.kind === 'custom' && entry.customItem) {
                                  const cItem = entry.customItem;
                                  const isSelected = selectedCustomItemId === cItem.id;
                                  const hasChildren = sortedSubs.length > 0;
                                  const isExpanded = openPreviewDropdowns[cItem.id] ?? true;

                                  return (
                                    <React.Fragment key={cItem.id}>
                                      <div
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          handleSelectCustomItem(cItem.id);
                                        }}
                                        className={`group relative flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition-all select-none ${
                                          isSelected
                                            ? 'font-semibold text-white shadow-sm ring-1'
                                            : 'text-white/80 hover:text-white hover:bg-white/5'
                                        }`}
                                        style={
                                          isSelected
                                            ? {
                                                backgroundColor: `color-mix(in srgb, ${colorSidebarAccent} 22%, transparent)`,
                                                borderColor: colorSidebarAccent,
                                                color: '#ffffff',
                                                boxShadow: `0 0 0 1px ${colorSidebarAccent}`,
                                              }
                                            : undefined
                                        }
                                      >
                                        <div className="flex items-center gap-2 min-w-0 flex-1 mr-1">
                                          {cItem.iconName && (
                                            <span className="text-sm shrink-0 opacity-80">
                                              {renderCustomSidebarIcon(cItem.iconName, 'text-sm')}
                                            </span>
                                          )}
                                          <span className="truncate">{cItem.label}</span>
                                          <span className="px-1.5 py-0.5 rounded text-[8px] font-bold uppercase tracking-wider bg-indigo-500/25 text-indigo-200 border border-indigo-400/25 shrink-0">
                                            Personalizado
                                          </span>
                                        </div>
                                        {hasChildren && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              togglePreviewDropdown(cItem.id);
                                            }}
                                            className="p-0.5 text-white/50 hover:text-white"
                                          >
                                            {isExpanded ? <IoIosArrowDown className="text-xs" /> : <IoIosArrowForward className="text-xs" />}
                                          </button>
                                        )}
                                      </div>
                                      {hasChildren && isExpanded && renderPreviewSubItems(sortedSubs)}
                                    </React.Fragment>
                                  );
                                }

                                const sysKey = entry.key!;
                                const meta = findItemMeta(sysKey);
                                const isDropdown = sortedSubs.length > 0;
                                const dropdownKey = String(sysKey);
                                const isOpen = openPreviewDropdowns[dropdownKey] ?? true;

                                return (
                                  <React.Fragment key={sysKey}>
                                    {renderMockItem(sysKey, meta.labelOriginal, {
                                      icon: PREVIEW_SYSTEM_ICONS[sysKey] || <MdAssignment />,
                                      isDropdownHeader: isDropdown,
                                      dropdownId: isDropdown ? dropdownKey : undefined,
                                    })}
                                    {isDropdown && isOpen && renderPreviewSubItems(sortedSubs)}
                                  </React.Fragment>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-2 border-t border-white/10 text-[10px] text-white/40 text-center relative z-[2]">
                      Vista previa del perfil seleccionado
                    </div>
                  </div>

                </div>
              </div>

          </div>
        </div>
      </div>

    </div>
  );
};

MenuLateralConfigPage.Auth = PrivateRoutesAdmin;

export default MenuLateralConfigPage;
