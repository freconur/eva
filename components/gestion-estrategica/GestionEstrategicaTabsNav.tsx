import React, { useEffect, useRef, useState } from 'react';
import {
  RiLayoutGridLine,
  RiBarChartBoxLine,
  RiCompass3Line,
  RiGitBranchLine,
  RiFocus3Line,
  RiLinksLine,
  RiLineChartLine,
  RiLoader4Line,
  RiSearchLine,
} from 'react-icons/ri';
import { MdEdit, MdCheck, MdClose } from 'react-icons/md';
import styles from '@/components/reportes/director/DirectorTabsNav.module.css';
import animStyles from '@/components/gestion-estrategica/GestionEstrategicaTabs.module.css';
import {
  GestionEstrategicaTabKey,
  GESTION_ESTRATEGICA_TAB_ORDER,
  DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS,
} from '@/features/hooks/useGestionEstrategicaTabsConfig';

export type { GestionEstrategicaTabKey };
export { GESTION_ESTRATEGICA_TAB_ORDER, DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS };

export interface GestionEstrategicaTabsNavProps {
  activeTab: GestionEstrategicaTabKey;
  onChangeTab: (tab: GestionEstrategicaTabKey) => void;
  visibleTabs?: GestionEstrategicaTabKey[];
  tabLabels?: Record<GestionEstrategicaTabKey, string>;
  onSaveTabLabel?: (tabKey: GestionEstrategicaTabKey, newLabel: string) => Promise<boolean>;
  isSavingTabLabel?: boolean;
  totalRows?: number;
  effectiveYear?: number;
  totalHitos?: number;
}

interface TabItemConfig {
  id: GestionEstrategicaTabKey;
  defaultLabel: string;
  icon: React.ReactNode;
  badge?: string;
}

export const GestionEstrategicaTabsNav: React.FC<GestionEstrategicaTabsNavProps> = ({
  activeTab,
  onChangeTab,
  visibleTabs = GESTION_ESTRATEGICA_TAB_ORDER,
  tabLabels = DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS,
  onSaveTabLabel,
  isSavingTabLabel = false,
  totalRows,
  effectiveYear,
  totalHitos,
}) => {
  const tabRefs = useRef<Partial<Record<GestionEstrategicaTabKey, HTMLButtonElement | null>>>({});
  const editInputRef = useRef<HTMLInputElement>(null);

  const [editingTabId, setEditingTabId] = useState<GestionEstrategicaTabKey | null>(null);
  const [editingText, setEditingText] = useState<string>('');

  useEffect(() => {
    const activeEl = tabRefs.current[activeTab];
    activeEl?.scrollIntoView?.({
      block: 'nearest',
      inline: 'nearest',
      behavior: 'smooth',
    });
  }, [activeTab]);

  useEffect(() => {
    if (editingTabId && editInputRef.current) {
      editInputRef.current.focus();
      editInputRef.current.select();
    }
  }, [editingTabId]);

  const allTabs: TabItemConfig[] = [
    {
      id: 'general',
      defaultLabel: DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS.general,
      icon: <RiLayoutGridLine className={`${styles.tabIcon} text-blue-600`} />,
      badge:
        totalRows !== undefined && totalRows > 0
          ? `${totalRows} ${totalRows === 1 ? 'fila' : 'filas'}`
          : undefined,
    },
    {
      id: 'evaluacion-cierre',
      defaultLabel: DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS['evaluacion-cierre'],
      icon: <RiBarChartBoxLine className={`${styles.tabIcon} text-slate-600`} />,
      badge: effectiveYear ? `${effectiveYear}` : undefined,
    },
    {
      id: 'foda',
      defaultLabel: DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS.foda,
      icon: <RiCompass3Line className={`${styles.tabIcon} text-emerald-600`} />,
    },
    {
      id: 'arbol-problemas',
      defaultLabel: DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS['arbol-problemas'],
      icon: <RiGitBranchLine className={`${styles.tabIcon} text-rose-600`} />,
    },
    {
      id: 'arbol-objetivos',
      defaultLabel: DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS['arbol-objetivos'],
      icon: <RiFocus3Line className={`${styles.tabIcon} text-indigo-600`} />,
    },
    {
      id: 'matriz-came',
      defaultLabel: DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS['matriz-came'],
      icon: <RiLinksLine className={`${styles.tabIcon} text-amber-600`} />,
    },
    {
      id: 'proyeccion',
      defaultLabel: DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS.proyeccion,
      icon: <RiLineChartLine className={`${styles.tabIcon} text-teal-600`} />,
      badge:
        totalHitos !== undefined && totalHitos > 0
          ? `${totalHitos} ${totalHitos === 1 ? 'hito' : 'hitos'}`
          : undefined,
    },
    {
      id: 'busqueda',
      defaultLabel: DEFAULT_GESTION_ESTRATEGICA_TAB_LABELS.busqueda,
      icon: <RiSearchLine className={`${styles.tabIcon} text-sky-600`} />,
    },
  ];
  const tabs: TabItemConfig[] = allTabs.filter((t) => visibleTabs.includes(t.id));

  const handleStartEdit = (
    e: React.MouseEvent | React.KeyboardEvent,
    tabId: GestionEstrategicaTabKey,
    currentLabel: string
  ) => {
    e.stopPropagation();
    e.preventDefault();
    setEditingTabId(tabId);
    setEditingText(currentLabel);
  };

  const handleCancelEdit = (e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e) {
      e.stopPropagation();
      e.preventDefault();
    }
    setEditingTabId(null);
    setEditingText('');
  };

  const handleSaveEdit = async (
    e: React.MouseEvent | React.KeyboardEvent,
    tabId: GestionEstrategicaTabKey
  ) => {
    e.stopPropagation();
    e.preventDefault();
    if (!editingText.trim() || isSavingTabLabel) return;
    if (!onSaveTabLabel) {
      setEditingTabId(null);
      return;
    }

    const success = await onSaveTabLabel(tabId, editingText);
    if (success) {
      setEditingTabId(null);
      setEditingText('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    if (editingTabId) return;
    let nextIndex: number | null = null;
    if (e.key === 'ArrowRight') {
      nextIndex = (currentIndex + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      nextIndex = 0;
    } else if (e.key === 'End') {
      nextIndex = tabs.length - 1;
    }

    if (nextIndex !== null) {
      e.preventDefault();
      const targetTab = tabs[nextIndex].id;
      onChangeTab(targetTab);
      tabRefs.current[targetTab]?.focus();
    }
  };

  return (
    <div
      className={styles.tabsBar}
      role="tablist"
      aria-label="Pestañas de Gestión Estratégica"
    >
      {tabs.map((tab, index) => {
        const isActive = activeTab === tab.id;
        const currentLabel = tabLabels[tab.id] || tab.defaultLabel;
        const isEditingThisTab = editingTabId === tab.id;

        if (isEditingThisTab) {
          return (
            <div
              key={tab.id}
              role="tab"
              id={`ge-tab-${tab.id}`}
              aria-selected={isActive}
              className={`${styles.tabBtn} ${
                isActive ? `${styles.tabBtnActive} ${animStyles.tabAnchoredActive}` : ''
              }`}
              onClick={(e) => e.stopPropagation()}
            >
              {tab.icon}
              <div className="inline-flex items-center gap-1.5 z-40">
                <input
                  ref={editInputRef}
                  type="text"
                  value={editingText}
                  disabled={isSavingTabLabel}
                  onChange={(e) => setEditingText(e.target.value)}
                  onKeyDown={(e) => {
                    e.stopPropagation();
                    if (e.key === 'Enter') {
                      handleSaveEdit(e, tab.id);
                    } else if (e.key === 'Escape') {
                      handleCancelEdit(e);
                    }
                  }}
                  aria-label={`Editar nombre de ${currentLabel}`}
                  className="px-2 py-0.5 text-xs font-semibold text-slate-900 bg-white border border-blue-500 rounded-md shadow-xs outline-none focus:ring-2 focus:ring-blue-500 min-w-[120px] max-w-[200px]"
                  placeholder="Nombre de pestaña..."
                />
                <button
                  type="button"
                  disabled={isSavingTabLabel || !editingText.trim()}
                  onClick={(e) => handleSaveEdit(e, tab.id)}
                  className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-blue-600 hover:bg-blue-700 text-white transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                  title="Guardar nombre (Enter)"
                  aria-label="Guardar nombre"
                >
                  {isSavingTabLabel ? (
                    <RiLoader4Line className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <MdCheck className="w-3.5 h-3.5" />
                  )}
                </button>
                <button
                  type="button"
                  disabled={isSavingTabLabel}
                  onClick={(e) => handleCancelEdit(e)}
                  className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-slate-200 hover:bg-slate-300 text-slate-700 transition-colors cursor-pointer"
                  title="Cancelar edición (Escape)"
                  aria-label="Cancelar edición"
                >
                  <MdClose className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        }

        return (
          <button
            key={tab.id}
            ref={(el) => {
              tabRefs.current[tab.id] = el;
            }}
            type="button"
            role="tab"
            id={`ge-tab-${tab.id}`}
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            className={`${styles.tabBtn} ${
              isActive ? `${styles.tabBtnActive} ${animStyles.tabAnchoredActive}` : ''
            }`}
            onClick={() => onChangeTab(tab.id)}
            onKeyDown={(e) => handleKeyDown(e, index)}
          >
            {tab.icon}
            <span className="inline-flex items-center gap-1">
              <span className={styles.tabLabel}>{currentLabel}</span>
              {onSaveTabLabel && (
                <span
                  role="button"
                  tabIndex={0}
                  onClick={(e) => handleStartEdit(e, tab.id, currentLabel)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      handleStartEdit(e, tab.id, currentLabel);
                    }
                  }}
                  className="inline-flex items-center justify-center w-5 h-5 ml-0.5 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50/80 transition-all cursor-pointer opacity-75 hover:opacity-100"
                  title={`Editar nombre de pestaña "${currentLabel}"`}
                  aria-label={`Editar nombre de pestaña "${currentLabel}"`}
                >
                  <MdEdit className="w-3.5 h-3.5" />
                </span>
              )}
            </span>
            {tab.badge && <span className={styles.tabBadge}>{tab.badge}</span>}
          </button>
        );
      })}
    </div>
  );
};

export default GestionEstrategicaTabsNav;
