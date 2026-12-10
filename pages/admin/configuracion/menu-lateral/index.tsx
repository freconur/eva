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
  RiAddLine,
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
  MdPeople,
  MdSettings,
  MdAssignment,
  MdAttachMoney,
} from 'react-icons/md';
import { FaUserGraduate, FaUserTie, FaUsers } from 'react-icons/fa';
import { LuListTodo } from 'react-icons/lu';
import { IoIosArrowDown, IoIosArrowForward } from 'react-icons/io';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { toast } from 'react-toastify';
import {
  SidebarLabels,
  SidebarLabelKey,
  DEFAULT_SIDEBAR_LABELS,
  SIDEBAR_ROLES_METADATA,
} from '@/features/sidebar/sidebarLabelsConfig';
import { useSidebarLabels } from '@/features/context/SidebarLabelsContext';
import {
  CustomSidebarItem,
  CustomTargetType,
  PARENT_MENUS_BY_ROLE,
  PLATFORM_ROUTES_CATALOG,
  renderCustomSidebarIcon,
} from '@/features/sidebar/customSidebarConfig';
import { ModalCrearMenuPersonalizado } from '@/components/sidebar/ModalCrearMenuPersonalizado';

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

  const { customItems, addCustomItem, updateCustomItem, deleteCustomItem } =
    useSidebarLabels();

  const [isModalCreateMenuOpen, setIsModalCreateMenuOpen] = useState<boolean>(false);
  const [customItemToEdit, setCustomItemToEdit] = useState<CustomSidebarItem | null>(null);
  const [selectedCustomItemId, setSelectedCustomItemId] = useState<string | null>(null);
  const [editingCustomItemLabel, setEditingCustomItemLabel] = useState<string>('');
  const [editingCustomItemRoute, setEditingCustomItemRoute] = useState<string>('');
  const [editingCustomItemTargetType, setEditingCustomItemTargetType] =
    useState<CustomTargetType>('internal');
  const [editingCustomItemOpenInNewTab, setEditingCustomItemOpenInNewTab] =
    useState<boolean>(true);
  const [isSavingCustomItem, setIsSavingCustomItem] = useState<boolean>(false);
  const [isSavingCustomItemRoute, setIsSavingCustomItemRoute] = useState<boolean>(false);

  const [selectedSidebarKey, setSelectedSidebarKey] = useState<SidebarLabelKey | null>(
    'admin_miCuenta'
  );
  const [editingKey, setEditingKey] = useState<SidebarLabelKey | null>(null);
  const [editingText, setEditingText] = useState<string>('');
  const [savedSidebarLabels, setSavedSidebarLabels] = useState<SidebarLabels>(DEFAULT_SIDEBAR_LABELS);
  const [createModalRole, setCreateModalRole] = useState<'admin' | 'director' | 'docente' | 'especialista' | 'all'>('admin');
  const [createModalParentId, setCreateModalParentId] = useState<string>('');

  const openCreateMenuModal = (
    role: 'admin' | 'director' | 'docente' | 'especialista' | 'all',
    parentId = ''
  ) => {
    setCustomItemToEdit(null);
    setCreateModalRole(role);
    setCreateModalParentId(parentId);
    setIsModalCreateMenuOpen(true);
  };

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
    const item = customItems.find((i) => i.id === id);
    if (item) {
      setEditingCustomItemLabel(item.label);
      setEditingCustomItemRoute(item.route || '');
      setEditingCustomItemTargetType(item.targetType || (item.route ? 'internal' : 'none'));
      setEditingCustomItemOpenInNewTab(item.openInNewTab ?? true);
    }
  };

  const handleSaveCustomItemLabel = async (id: string) => {
    if (!editingCustomItemLabel.trim()) {
      toast.error('El nombre no puede estar vacío');
      return;
    }
    setIsSavingCustomItem(true);
    try {
      await updateCustomItem(id, { label: editingCustomItemLabel.trim() });
      toast.success('Nombre del menú personalizado actualizado');
    } catch (e) {
      console.error('Error al actualizar item personalizado:', e);
      toast.error('Error al actualizar el menú personalizado');
    } finally {
      setIsSavingCustomItem(false);
    }
  };

  const handleSaveCustomItemRoute = async (
    id: string,
    overrideTargetType?: CustomTargetType,
    overrideRoute?: string
  ) => {
    const currentTargetType = overrideTargetType ?? editingCustomItemTargetType;
    const currentRoute = overrideRoute !== undefined ? overrideRoute : editingCustomItemRoute;

    if (currentTargetType === 'none') {
      setIsSavingCustomItemRoute(true);
      try {
        await updateCustomItem(id, {
          route: '',
          targetType: 'none',
          openInNewTab: false,
        });
        setEditingCustomItemRoute('');
        setEditingCustomItemTargetType('none');
        toast.success('Menú configurado sin ruta (modo contenedor / desplegable)');
      } catch (e) {
        console.error('Error al actualizar la ruta del menú:', e);
        toast.error('Error al actualizar el menú');
      } finally {
        setIsSavingCustomItemRoute(false);
      }
      return;
    }

    if (!currentRoute.trim()) {
      toast.error('La ruta no puede estar vacía');
      return;
    }
    if (currentTargetType === 'external') {
      const url = currentRoute.trim();
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        toast.error('El enlace externo debe comenzar con https:// o http://');
        return;
      }
    }
    setIsSavingCustomItemRoute(true);
    try {
      await updateCustomItem(id, {
        route: currentRoute.trim(),
        targetType: currentTargetType,
        openInNewTab: currentTargetType === 'external' ? editingCustomItemOpenInNewTab : false,
      });
      toast.success('Ruta del menú actualizada exitosamente');
    } catch (e) {
      console.error('Error al actualizar la ruta del menú:', e);
      toast.error('Error al actualizar la ruta del menú');
    } finally {
      setIsSavingCustomItemRoute(false);
    }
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
            const merged = { ...DEFAULT_SIDEBAR_LABELS, ...data.sidebarLabels };
            setSidebarLabels(merged);
            setSavedSidebarLabels(merged);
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
      await setDoc(
        docRef,
        {
          sidebarLabels,
          ultimaActualizacion: new Date(),
        },
        { merge: true }
      );

      if (typeof window !== 'undefined') {
        localStorage.setItem('sidebar_labels', JSON.stringify(sidebarLabels));
      }

      setSavedSidebarLabels(sidebarLabels);
      toast.success('¡Configuración del menú lateral guardada exitosamente!');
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
        '¿Desea restablecer todos los nombres personalizados del menú lateral a sus valores predeterminados?'
      )
    ) {
      setSidebarLabels(DEFAULT_SIDEBAR_LABELS);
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
        `¿Está seguro de que desea restablecer todos los nombres de "${roleMeta.roleName}" a sus valores originales?`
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
      toast.info(`Nombres de ${roleMeta.roleName} restablecidos.`);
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
  const hasUnsavedChanges = Object.keys(DEFAULT_SIDEBAR_LABELS).some(
    (k) =>
      (sidebarLabels[k as SidebarLabelKey] ?? DEFAULT_SIDEBAR_LABELS[k as SidebarLabelKey]) !==
      (savedSidebarLabels[k as SidebarLabelKey] ?? DEFAULT_SIDEBAR_LABELS[k as SidebarLabelKey])
  );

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

              {/* Barra de Búsqueda + Acción Contextual de Nuevo Menú */}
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
                  {sidebarRoleTab !== 'general' && (
                    <button
                      type="button"
                      onClick={() =>
                        openCreateMenuModal(
                          sidebarRoleTab === 'all' ? sidebarPreviewRole : (sidebarRoleTab as any),
                          ''
                        )
                      }
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-colors min-h-[38px]"
                    >
                      <RiAddLine className="text-sm" />
                      <span>Nuevo Menú</span>
                    </button>
                  )}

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

              {/* Árbol Unificado: Menús del Sistema + Submenús Personalizados + Menús Propios */}
              {filteredRoleMetas.length === 0 ? (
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
                  {filteredRoleMetas.map((roleMeta) => {
                    const roleCustomRootItems =
                      roleMeta.roleId === 'general'
                        ? []
                        : customItems.filter(
                            (c) =>
                              !c.parentId &&
                              (c.role === roleMeta.roleId || c.role === 'all') &&
                              (!sidebarSearch.trim() ||
                                c.label.toLowerCase().includes(sidebarSearch.toLowerCase()) ||
                                (c.route || '').toLowerCase().includes(sidebarSearch.toLowerCase()))
                          );

                    return (
                      <div key={roleMeta.roleId} className="space-y-3">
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
                            {roleMeta.roleId !== 'general' && (
                              <button
                                type="button"
                                onClick={() => openCreateMenuModal(roleMeta.roleId as any, '')}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                              >
                                <RiAddLine /> Nuevo menú
                              </button>
                            )}
                          </div>
                        )}

                        {roleMeta.categories.map((cat) => {
                          const parentItemsInCat = cat.items.filter((i) =>
                            PARENT_MENUS_BY_ROLE.some((p) => p.id === i.key)
                          );

                          return (
                            <div key={cat.categoryId} className="bg-slate-50/70 p-3.5 rounded-2xl border border-slate-200/70">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <div className="w-1.5 h-3.5 bg-indigo-500 rounded-full" />
                                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                                    {cat.categoryTitle}
                                  </h3>
                                </div>
                                <span className="text-[10px] font-medium text-slate-400">
                                  {cat.items.length} {cat.items.length === 1 ? 'opción' : 'opciones'}
                                </span>
                              </div>

                              <div className="space-y-2.5">
                                {cat.items.map((item) => {
                                  const currentVal = sidebarLabels[item.key] ?? '';
                                  const isModified = currentVal.trim() !== '' && currentVal !== item.labelOriginal;
                                  const isSubmenu = isSubmenuItem(item.key);
                                  const isSelected = selectedSidebarKey === item.key;

                                  return (
                                    <div
                                      key={item.key}
                                      className={`${isSubmenu ? 'ml-4 pl-3 border-l-2 border-indigo-200' : ''}`}
                                    >
                                      <div
                                        onClick={() => {
                                          handleSelectItem(item.key);
                                          if (roleMeta.roleId !== 'general') {
                                            setSidebarPreviewRole(roleMeta.roleId as any);
                                          }
                                        }}
                                        className={`p-3 bg-white rounded-xl border transition-all shadow-xs ${
                                          isSelected
                                            ? 'border-indigo-400 ring-1 ring-indigo-200'
                                            : 'border-slate-200 hover:border-indigo-200'
                                        }`}
                                      >
                                        <div className="flex items-center justify-between gap-2 mb-1.5">
                                          <div className="flex items-center gap-1.5 flex-wrap min-w-0">
                                            <span
                                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase ${
                                                isSubmenu
                                                  ? 'bg-slate-100 text-slate-600'
                                                  : 'bg-indigo-50 text-indigo-700'
                                              }`}
                                            >
                                              {roleMeta.roleId === 'general' ? 'Cabecera' : isSubmenu ? 'Submenú' : 'Menú'}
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

                                {/* Submenús personalizados que pertenecen a un menú padre de esta categoría */}
                                {parentItemsInCat.map((parentItem) => {
                                  const childCustomItems = customItems.filter(
                                    (c) =>
                                      c.parentId === parentItem.key &&
                                      (c.role === roleMeta.roleId || c.role === 'all')
                                  );

                                  return (
                                    <div key={`custom-children-${parentItem.key}`} className="ml-4 pl-3 border-l-2 border-indigo-200 space-y-2 pt-1">
                                      {childCustomItems.map((cItem) => (
                                        <div
                                          key={cItem.id}
                                          className="p-2.5 bg-indigo-50/50 rounded-xl border border-indigo-200/80 flex items-center justify-between gap-2"
                                        >
                                          <div className="flex items-center gap-2 min-w-0 flex-1">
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
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setCustomItemToEdit(cItem);
                                                setIsModalCreateMenuOpen(true);
                                              }}
                                              className="p-1.5 rounded-lg text-slate-500 hover:text-indigo-600 hover:bg-white transition-colors"
                                              title="Editar submenú"
                                              aria-label={`Editar ${cItem.label}`}
                                            >
                                              <RiEditLine className="text-sm" />
                                            </button>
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
                                      ))}

                                      <button
                                        type="button"
                                        onClick={() => openCreateMenuModal(roleMeta.roleId as any, parentItem.key)}
                                        className="w-full py-2 px-3 rounded-xl border border-dashed border-indigo-300 bg-white/70 hover:bg-indigo-50 text-indigo-600 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1.5"
                                      >
                                        <RiAddLine className="text-sm" />
                                        <span>Agregar submenú en {sidebarLabels[parentItem.key] || parentItem.labelOriginal}</span>
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}

                        {/* Menús Raíz Personalizados de este rol */}
                        {roleMeta.roleId !== 'general' && (
                          <div className="bg-indigo-50/40 p-3.5 rounded-2xl border border-indigo-200/70">
                            <div className="flex items-center justify-between mb-3">
                              <div className="flex items-center gap-2">
                                <div className="w-1.5 h-3.5 bg-indigo-600 rounded-full" />
                                <h3 className="text-xs font-bold uppercase tracking-wider text-indigo-900">
                                  Menús Personalizados ({roleCustomRootItems.length})
                                </h3>
                              </div>
                              <button
                                type="button"
                                onClick={() => openCreateMenuModal(roleMeta.roleId as any, '')}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-[11px] font-semibold transition-colors"
                              >
                                <RiAddLine /> Agregar menú
                              </button>
                            </div>

                            {roleCustomRootItems.length === 0 ? (
                              <p className="text-xs text-slate-500 text-center py-2">
                                No hay menús principales personalizados para este rol.
                              </p>
                            ) : (
                              <div className="space-y-2.5">
                                {roleCustomRootItems.map((cItem) => {
                                  const subItems = customItems.filter((sub) => sub.parentId === cItem.id);
                                  return (
                                    <div key={cItem.id} className="space-y-2">
                                      <div className="p-3 bg-white rounded-xl border border-indigo-200 flex items-center justify-between gap-2 shadow-xs">
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                          <span className="text-indigo-600 shrink-0">
                                            {renderCustomSidebarIcon(cItem.iconName, 'text-base')}
                                          </span>
                                          <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-1.5 flex-wrap">
                                              <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-indigo-100 text-indigo-700">
                                                Menú Personalizado
                                              </span>
                                              {cItem.role === 'all' && (
                                                <span className="px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-600">
                                                  Todos los roles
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

                                        <div className="flex items-center gap-1 shrink-0">
                                          <button
                                            type="button"
                                            onClick={() => openCreateMenuModal(roleMeta.roleId as any, cItem.id)}
                                            className="px-2 py-1 rounded-lg text-[11px] font-semibold text-indigo-600 hover:bg-indigo-50 transition-colors"
                                            title="Agregar submenú dentro de este menú"
                                          >
                                            + Submenú
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setCustomItemToEdit(cItem);
                                              setIsModalCreateMenuOpen(true);
                                            }}
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 transition-colors"
                                            title="Editar menú"
                                            aria-label={`Editar ${cItem.label}`}
                                          >
                                            <RiEditLine className="text-sm" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={() => handleDeleteCustomItem(cItem.id)}
                                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                                            title="Eliminar menú"
                                            aria-label={`Eliminar ${cItem.label}`}
                                          >
                                            <RiDeleteBinLine className="text-sm" />
                                          </button>
                                        </div>
                                      </div>

                                      {subItems.length > 0 && (
                                        <div className="ml-4 pl-3 border-l-2 border-indigo-200 space-y-1.5">
                                          {subItems.map((sub) => (
                                            <div
                                              key={sub.id}
                                              className="p-2.5 bg-white/90 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                                            >
                                              <div className="flex items-center gap-2 min-w-0 flex-1">
                                                <span className="text-indigo-500 shrink-0">
                                                  {renderCustomSidebarIcon(sub.iconName, 'text-sm')}
                                                </span>
                                                <div className="min-w-0 flex-1">
                                                  <div className="flex items-center gap-1.5">
                                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-slate-100 text-slate-600">
                                                      Submenú
                                                    </span>
                                                    <span className="text-xs font-semibold text-slate-800 truncate">
                                                      {sub.label}
                                                    </span>
                                                  </div>
                                                  {sub.route && (
                                                    <p className="text-[10px] font-mono text-slate-400 truncate mt-0.5">
                                                      {sub.route}
                                                    </p>
                                                  )}
                                                </div>
                                              </div>
                                              <div className="flex items-center gap-1 shrink-0">
                                                <button
                                                  type="button"
                                                  onClick={() => {
                                                    setCustomItemToEdit(sub);
                                                    setIsModalCreateMenuOpen(true);
                                                  }}
                                                  className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50"
                                                  title="Editar submenú"
                                                >
                                                  <RiEditLine className="text-sm" />
                                                </button>
                                                <button
                                                  type="button"
                                                  onClick={() => handleDeleteCustomItem(sub.id)}
                                                  className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                                                  title="Eliminar submenú"
                                                >
                                                  <RiDeleteBinLine className="text-sm" />
                                                </button>
                                              </div>
                                            </div>
                                          ))}
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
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

                    {/* Sección Principal */}
                    <div 
                      onClick={() => handleSelectItem('sidebar_seccionPrincipal')}
                      onDoubleClick={() => handleStartInlineEdit('sidebar_seccionPrincipal')}
                      className={`group flex items-center justify-between text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded cursor-pointer transition-all relative z-[2] ${
                        selectedSidebarKey === 'sidebar_seccionPrincipal'
                          ? 'bg-white/15 text-white ring-1 ring-white/30'
                          : 'text-white/40 hover:text-white/70 hover:bg-white/5'
                      }`}
                    >
                      <span className="truncate">{sidebarLabels.sidebar_seccionPrincipal || 'PRINCIPAL'}</span>
                      <RiEditLine className="text-xs opacity-0 group-hover:opacity-100 shrink-0" />
                    </div>

                    {/* Menús según el Rol Seleccionado */}
                    <div className="flex-1 space-y-1 overflow-y-auto max-h-[460px] pr-1 relative z-[2]">
                      {/* === ROL ADMIN === */}
                      {sidebarPreviewRole === 'admin' && (
                        <>
                          {renderMockItem('admin_miCuenta', 'Mi cuenta', { icon: <MdAccountCircle /> })}
                          {renderMockItem('admin_gestionUsuarios', 'Gestión de Usuarios', { icon: <MdPeople /> })}
                          {renderMockItem('admin_configuracion', 'Configuración', { icon: <MdSettings /> })}

                          {/* Sección Gestión */}
                          <div 
                            onClick={() => handleSelectItem('sidebar_seccionGestion')}
                            onDoubleClick={() => handleStartInlineEdit('sidebar_seccionGestion')}
                            className={`group flex items-center justify-between text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded cursor-pointer transition-all mt-2 ${
                              selectedSidebarKey === 'sidebar_seccionGestion'
                                ? 'bg-white/15 text-white ring-1 ring-white/30'
                                : 'text-white/40 hover:text-white/70 hover:bg-white/5'
                            }`}
                          >
                            <span className="truncate">{sidebarLabels.sidebar_seccionGestion || 'GESTIÓN'}</span>
                            <RiEditLine className="text-xs opacity-0 group-hover:opacity-100 shrink-0" />
                          </div>

                          {renderMockItem('admin_pizarra', 'Pizarra', { icon: <MdAssignment /> })}
                          {renderMockItem('admin_matrizCostos', 'Matriz de Costos', { icon: <MdAttachMoney /> })}

                          {/* Desplegable Perfiles */}
                          {renderMockItem('admin_perfiles', 'Perfiles', {
                            icon: <FaUsers />,
                            isDropdownHeader: true,
                            dropdownId: 'perfiles'
                          })}

                          {openPreviewDropdowns.perfiles && (
                            <div className="space-y-1">
                              {/* Sub-desplegable Especialista Regional */}
                              {renderMockItem('admin_especialistaRegional', 'Especialista Regional', {
                                isSubitem: true,
                                isDropdownHeader: true,
                                dropdownId: 'especialistas-regional'
                              })}
                              {openPreviewDropdowns['especialistas-regional'] && (
                                <div className="space-y-1">
                                  {renderMockItem('admin_especialistaRegional_crearUsuario', 'Crear usuario', {
                                    isSubitem: true,
                                    subitemLevel: 2
                                  })}
                                </div>
                              )}

                              {/* Sub-desplegable Especialistas */}
                              {renderMockItem('admin_especialistas', 'Especialistas', {
                                isSubitem: true,
                                isDropdownHeader: true,
                                dropdownId: 'especialistas'
                              })}
                              {openPreviewDropdowns.especialistas && (
                                <div className="space-y-1">
                                  {renderMockItem('admin_especialistas_crearUsuario', 'Crear usuario', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockItem('admin_especialistas_seguimiento', 'Seguimiento y retroalimentacion', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockItem('admin_especialistas_cobertura', 'Cobertura curricular', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockItem('admin_especialistas_autorreporte', 'Autorreporte', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockCustomItems('admin_especialistas', true)}
                                </div>
                              )}

                              {/* Sub-desplegable Directores */}
                              {renderMockItem('admin_directores', 'Directores', {
                                isSubitem: true,
                                isDropdownHeader: true,
                                dropdownId: 'directores'
                              })}
                              {openPreviewDropdowns.directores && (
                                <div className="space-y-1">
                                  {renderMockItem('admin_directores_crearUsuario', 'Crear usuario', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockItem('admin_directores_seguimiento', 'Seguimiento y retroalimentacion', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockItem('admin_directores_cobertura', 'Cobertura curricular', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockItem('admin_directores_autorreporte', 'Autorreporte', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockCustomItems('admin_directores', true)}
                                </div>
                              )}

                              {/* Sub-desplegable Docentes */}
                              {renderMockItem('admin_docentes', 'Docentes', {
                                isSubitem: true,
                                isDropdownHeader: true,
                                dropdownId: 'docentes'
                              })}
                              {openPreviewDropdowns.docentes && (
                                <div className="space-y-1">
                                  {renderMockItem('admin_docentes_usuarios', 'Usuarios', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockItem('admin_docentes_seguimiento', 'Seguimiento y retroalimentacion', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockItem('admin_docentes_cobertura', 'Cobertura curricular', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockItem('admin_docentes_autorreporte', 'Autorreporte', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockCustomItems('admin_docentes', true)}
                                </div>
                              )}

                              {/* Sub-desplegable Estudiantes */}
                              {renderMockItem('admin_estudiantes', 'Estudiantes', {
                                isSubitem: true,
                                isDropdownHeader: true,
                                dropdownId: 'estudiantes'
                              })}
                              {openPreviewDropdowns.estudiantes && (
                                <div className="space-y-1">
                                  {renderMockItem('admin_estudiantes_seguimiento', 'Seguimiento de Aprendizaje', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockItem('admin_estudiantes_matriz', 'Matriz de Resultados', { isSubitem: true, subitemLevel: 2 })}
                                  {renderMockCustomItems('admin_estudiantes', true)}
                                </div>
                              )}

                              {/* Menús personalizados dentro de Perfiles */}
                              {renderMockCustomItems('admin_perfiles', true)}
                            </div>
                          )}

                          {/* Menús de nivel superior personalizados para Admin */}
                          {renderMockCustomItems(undefined, false)}
                        </>
                      )}

                      {/* === ROL DIRECTOR === */}
                      {sidebarPreviewRole === 'director' && (
                        <>
                          {renderMockItem('director_miCuenta', 'Mi cuenta', { icon: <MdAccountCircle /> })}

                          {/* Sección Gestión */}
                          <div 
                            onClick={() => handleSelectItem('sidebar_seccionGestion')}
                            onDoubleClick={() => handleStartInlineEdit('sidebar_seccionGestion')}
                            className={`group flex items-center justify-between text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded cursor-pointer transition-all mt-2 ${
                              selectedSidebarKey === 'sidebar_seccionGestion'
                                ? 'bg-white/15 text-white ring-1 ring-white/30'
                                : 'text-white/40 hover:text-white/70 hover:bg-white/5'
                            }`}
                          >
                            <span className="truncate">{sidebarLabels.sidebar_seccionGestion || 'GESTIÓN'}</span>
                            <RiEditLine className="text-xs opacity-0 group-hover:opacity-100 shrink-0" />
                          </div>

                          {/* Dropdown Estudiantes */}
                          {renderMockItem('director_estudiantes', 'Estudiantes', {
                            icon: <FaUserGraduate />,
                            isDropdownHeader: true,
                            dropdownId: 'estudiantes'
                          })}
                          {openPreviewDropdowns.estudiantes && (
                            <div className="space-y-1">
                              {renderMockItem('director_estudiantes_seguimiento', 'Seguimiento de aprendizaje', { isSubitem: true })}
                              {renderMockCustomItems('director_estudiantes', true)}
                            </div>
                          )}

                          {/* Dropdown Docentes */}
                          {renderMockItem('director_docentes', 'Docentes', {
                            icon: <FaUserTie />,
                            isDropdownHeader: true,
                            dropdownId: 'docentes'
                          })}
                          {openPreviewDropdowns.docentes && (
                            <div className="space-y-1">
                              {renderMockItem('director_docentes_mediacion', 'Mediación didáctica', { isSubitem: true })}
                              {renderMockItem('director_docentes_crearUsuario', 'Crear usuario', { isSubitem: true })}
                              {renderMockItem('director_docentes_cobertura', 'Cobertura curricular', { isSubitem: true })}
                              {renderMockItem('director_docentes_reporte', 'Reporte', { isSubitem: true })}
                              {renderMockCustomItems('director_docentes', true)}
                            </div>
                          )}

                          {renderMockItem('director_autorreporte', 'Autorreporte', { icon: <LuListTodo /> })}
                          {renderMockCustomItems('director_autorreporte', true)}

                          {/* Menús de nivel superior personalizados para Director */}
                          {renderMockCustomItems(undefined, false)}
                        </>
                      )}

                      {/* === ROL DOCENTE === */}
                      {sidebarPreviewRole === 'docente' && (
                        <>
                          {renderMockItem('docente_miCuenta', 'Mi cuenta', { icon: <MdAccountCircle /> })}

                          {/* Sección Gestión */}
                          <div 
                            onClick={() => handleSelectItem('sidebar_seccionGestion')}
                            onDoubleClick={() => handleStartInlineEdit('sidebar_seccionGestion')}
                            className={`group flex items-center justify-between text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded cursor-pointer transition-all mt-2 ${
                              selectedSidebarKey === 'sidebar_seccionGestion'
                                ? 'bg-white/15 text-white ring-1 ring-white/30'
                                : 'text-white/40 hover:text-white/70 hover:bg-white/5'
                            }`}
                          >
                            <span className="truncate">{sidebarLabels.sidebar_seccionGestion || 'GESTIÓN'}</span>
                            <RiEditLine className="text-xs opacity-0 group-hover:opacity-100 shrink-0" />
                          </div>

                          {renderMockItem('docente_seguimiento', 'Seguimiento de aprendizajes', { icon: <MdAssignment /> })}
                          {renderMockCustomItems('docente_seguimiento', true)}

                          {renderMockItem('docente_estudiantes', 'Mis Estudiantes', { icon: <FaUserGraduate /> })}
                          {renderMockCustomItems('docente_estudiantes', true)}

                          {renderMockItem('docente_autorreporte', 'Autorreporte', { icon: <LuListTodo /> })}
                          {renderMockCustomItems('docente_autorreporte', true)}

                          {/* Menús de nivel superior personalizados para Docente */}
                          {renderMockCustomItems(undefined, false)}
                        </>
                      )}

                      {/* === ROL ESPECIALISTA === */}
                      {sidebarPreviewRole === 'especialista' && (
                        <>
                          {renderMockItem('especialista_miCuenta', 'Mi cuenta', { icon: <MdAccountCircle /> })}

                          {/* Sección Gestión */}
                          <div 
                            onClick={() => handleSelectItem('sidebar_seccionGestion')}
                            onDoubleClick={() => handleStartInlineEdit('sidebar_seccionGestion')}
                            className={`group flex items-center justify-between text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded cursor-pointer transition-all mt-2 ${
                              selectedSidebarKey === 'sidebar_seccionGestion'
                                ? 'bg-white/15 text-white ring-1 ring-white/30'
                                : 'text-white/40 hover:text-white/70 hover:bg-white/5'
                            }`}
                          >
                            <span className="truncate">{sidebarLabels.sidebar_seccionGestion || 'GESTIÓN'}</span>
                            <RiEditLine className="text-xs opacity-0 group-hover:opacity-100 shrink-0" />
                          </div>

                          {/* Dropdown Directivos */}
                          {renderMockItem('especialista_directivos', 'Directivos', {
                            icon: <FaUsers />,
                            isDropdownHeader: true,
                            dropdownId: 'directivos'
                          })}
                          {openPreviewDropdowns.directivos && (
                            <div className="space-y-1">
                              {renderMockItem('especialista_directivos_seguimiento', 'Seguimiento y retroalimentación', { isSubitem: true })}
                              {renderMockItem('especialista_directivos_cobertura', 'Cobertura curricular', { isSubitem: true })}
                              {renderMockItem('especialista_directivos_crear', 'Crear directivo', { isSubitem: true })}
                              {renderMockCustomItems('especialista_directivos', true)}
                            </div>
                          )}

                          {/* Dropdown Docentes */}
                          {renderMockItem('especialista_docentes', 'Docentes', {
                            icon: <FaUserTie />,
                            isDropdownHeader: true,
                            dropdownId: 'docentes'
                          })}
                          {openPreviewDropdowns.docentes && (
                            <div className="space-y-1">
                              {renderMockItem('especialista_docentes_usuarios', 'Usuarios', { isSubitem: true })}
                              {renderMockItem('especialista_autorreporte', 'Autorreporte', { isSubitem: true })}
                              {renderMockCustomItems('especialista_docentes', true)}
                            </div>
                          )}

                          {/* Dropdown Estudiantes */}
                          {renderMockItem('especialista_estudiantes', 'Estudiantes', {
                            icon: <FaUserGraduate />,
                            isDropdownHeader: true,
                            dropdownId: 'estudiantes'
                          })}
                          {openPreviewDropdowns.estudiantes && (
                            <div className="space-y-1">
                              {renderMockItem('especialista_estudiantes_seguimiento', 'Seguimiento de aprendizaje', { isSubitem: true })}
                              {renderMockCustomItems('especialista_estudiantes', true)}
                            </div>
                          )}

                          {/* Menús de nivel superior personalizados para Especialista */}
                          {renderMockCustomItems(undefined, false)}
                        </>
                      )}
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

      {/* Modal para Crear o Editar Menú / Submenú Personalizado */}
      <ModalCrearMenuPersonalizado
        isOpen={isModalCreateMenuOpen}
        onClose={() => {
          setIsModalCreateMenuOpen(false);
          setCustomItemToEdit(null);
        }}
        defaultRole={createModalRole}
        defaultParentId={createModalParentId}
        existingCustomItems={customItems}
        itemToEdit={customItemToEdit}
        onSave={async (itemData, editId) => {
          try {
            if (editId) {
              await updateCustomItem(editId, itemData);
              toast.success('¡Menú y ruta actualizados exitosamente!');
              setSelectedCustomItemId(editId);
            } else {
              const created = await addCustomItem(itemData);
              toast.success('¡Menú personalizado creado exitosamente!');
              setSelectedCustomItemId(created.id);
            }
            setSelectedSidebarKey(null);
            setCustomItemToEdit(null);
            if (itemData.role !== 'all' && itemData.role !== sidebarPreviewRole) {
              setSidebarPreviewRole(itemData.role as any);
            }
          } catch (e) {
            console.error('Error al guardar item personalizado:', e);
            toast.error('Ocurrió un error al guardar el menú personalizado');
          }
        }}
      />

    </div>
  );
};

MenuLateralConfigPage.Auth = PrivateRoutesAdmin;

export default MenuLateralConfigPage;
