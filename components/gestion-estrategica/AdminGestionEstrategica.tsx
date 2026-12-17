import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '@/firebase/firebase.config';
import { getEtapasFromConfig } from '@/components/modals/ConfigurarMatrizModal';
import {
  GestionEstrategicaRolKey,
  IndicadoresCampana,
  IndicadoresRol,
  useGestionEstrategicaConfig,
} from '@/features/hooks/useGestionEstrategicaConfig';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { categoriaTransform } from '@/fuctions/categorias';
import {
  DirectorMatrizFoda,
  DirectorMatrizFodaTourContext,
} from '@/components/gestion-estrategica/DirectorMatrizFoda';
import {
  DREP_CONTINUO_CONFIG_START_STEP_ID,
  GestionEstrategicaSpotlightTour,
  getGestionEstrategicaTourStorageKey,
} from '@/components/gestion-estrategica/GestionEstrategicaSpotlightTour';
import {
  buildHitoColumnsWithVirtualMonths,
  filterEffectiveGradosEntries,
  getMesOrderIndex,
  HitoColumnBase,
  MESES_PROYECCION_CATALOGO,
  normalizeEvalMonthToIndex,
  resolveHitoDisplayMeta,
} from '@/components/gestion-estrategica/ugelGovernanceUtils';
import { MdHelpOutline } from 'react-icons/md';
import {
  RiCompass3Line,
  RiLoader4Line,
  RiInformationLine,
  RiArrowRightLine,
  RiSave2Line,
  RiListCheck2,
  RiSearchLine,
  RiArrowDownSLine,
  RiCalendarLine,
  RiCheckLine,
  RiSettings3Line,
  RiTableLine,
  RiCloseLine,
  RiEyeLine,
  RiEyeOffLine,
  RiFileCopyLine,
  RiLockLine,
  RiStackLine,
} from 'react-icons/ri';
import { toast } from 'react-toastify';

type IndicadorRoleKey = 'director' | 'docente' | 'especialista';

const INDICADOR_ROLES: Array<{
  key: IndicadorRoleKey;
  label: string;
  shortLabel: string;
  dotClass: string;
  badgeClass: string;
  focusClass: string;
}> = [
  {
    key: 'director',
    label: 'Director',
    shortLabel: 'Dir',
    dotClass: 'bg-blue-500',
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200',
    focusClass: 'focus:ring-blue-500',
  },
  {
    key: 'docente',
    label: 'Docente',
    shortLabel: 'Doc',
    dotClass: 'bg-indigo-500',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    focusClass: 'focus:ring-indigo-500',
  },
  {
    key: 'especialista',
    label: 'Especialista',
    shortLabel: 'Esp',
    dotClass: 'bg-emerald-500',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    focusClass: 'focus:ring-emerald-500',
  },
];

const VISIBILIDAD_ROLES_CONFIG: Array<{
  key: GestionEstrategicaRolKey;
  label: string;
  switchBgClass: string;
  ringClass: string;
  pillActiveClass: string;
}> = [
  {
    key: 'director',
    label: 'Director',
    switchBgClass: 'bg-teal-600',
    ringClass: 'peer-focus-visible:ring-teal-500',
    pillActiveClass: 'bg-teal-50 text-teal-700 border-teal-200',
  },
  {
    key: 'especialista',
    label: 'Especialista',
    switchBgClass: 'bg-emerald-600',
    ringClass: 'peer-focus-visible:ring-emerald-500',
    pillActiveClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    key: 'docente',
    label: 'Docente',
    switchBgClass: 'bg-indigo-600',
    ringClass: 'peer-focus-visible:ring-indigo-500',
    pillActiveClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
];

const EMPTY_INDICADORES_ROL: Required<IndicadoresRol> = {
  director: '',
  docente: '',
  especialista: '',
};

const EMPTY_INDICADORES_CAMPANA: IndicadoresCampana = {
  director: '',
  docente: '',
  especialista: '',
  porCategoria: {},
  porGradoCategoria: {},
};

const formatCampanaFecha = (rawDate?: string): string => {
  if (!rawDate) return '';
  const parsed = new Date(rawDate);
  if (Number.isNaN(parsed.getTime())) return '';
  return parsed.toLocaleDateString('es-PE', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const AdminGestionEstrategica: React.FC = () => {
  const { categorias: contextCategorias } = useGlobalContext();
  const {
    campanas,
    campanasVisiblesDirector,
    campanasVisiblesEspecialista,
    campanasVisiblesDocente,
    indicadoresPorCampana,
    mesesVirtualesPorCampana = {},
    accionUnificadaDirectorPorCampana = {},
    loading,
    isSaving,
    toggleCampanaDirector,
    setCampanasVisiblesDirectorBulk,
    toggleCampanaRol,
    setCampanasVisiblesRolBulk,
    saveIndicadoresCampana,
    saveMesesVirtualesCampana,
    saveAccionUnificadaDirectorCampana,
  } = useGestionEstrategicaConfig();

  const [activeAdminTab, setActiveAdminTab] = useState<'matriz' | 'configuracion'>('matriz');
  const [isDrepTourOpen, setIsDrepTourOpen] = useState<boolean>(false);
  const [drepTourInitialStepId, setDrepTourInitialStepId] = useState<string | undefined>(
    undefined
  );
  const [matrizTourContext, setMatrizTourContext] = useState<DirectorMatrizFodaTourContext>({
    canEditHeroTitle: true,
    hasSaveControls: false,
    hasHistorialBtn: false,
  });
  const drepContinuoStorageKey = getGestionEstrategicaTourStorageKey('admin', 'continuo');

  const handleOpenDrepTour = useCallback((startSection: 'matriz' | 'configuracion') => {
    setDrepTourInitialStepId(
      startSection === 'configuracion'
        ? DREP_CONTINUO_CONFIG_START_STEP_ID
        : undefined
    );
    setIsDrepTourOpen(true);
  }, []);

  const handleMatrizTourContextChange = useCallback(
    (nextCtx: DirectorMatrizFodaTourContext) => {
      if (isDrepTourOpen) return;
      setMatrizTourContext((prev) =>
        prev.canEditHeroTitle === nextCtx.canEditHeroTitle &&
        prev.hasSaveControls === nextCtx.hasSaveControls &&
        prev.hasHistorialBtn === nextCtx.hasHistorialBtn
          ? prev
          : nextCtx
      );
    },
    [isDrepTourOpen]
  );
  const [draftIndicadores, setDraftIndicadores] = useState<
    Record<string, IndicadoresCampana>
  >({});
  const [searchCampanaVisible, setSearchCampanaVisible] = useState<string>('');
  const [filterRoleVisibilidad, setFilterRoleVisibilidad] =
    useState<GestionEstrategicaRolKey>('director');
  const [filterVisibilidad, setFilterVisibilidad] = useState<'todas' | 'visibles' | 'ocultas'>('todas');
  const [savingSwitchKey, setSavingSwitchKey] = useState<string | null>(null);
  const [searchIndicador, setSearchIndicador] = useState<string>('');
  const [filterEstado, setFilterEstado] = useState<'todas' | 'configuradas' | 'pendientes'>('todas');
  const [expandedCampanas, setExpandedCampanas] = useState<Record<string, boolean>>({});
  const [expandedMesesCampanas, setExpandedMesesCampanas] = useState<Record<string, boolean>>({});
  const [loadingCampMonths, setLoadingCampMonths] = useState<Record<string, boolean>>({});
  const [campRealStagesCache, setCampRealStagesCache] = useState<
    Record<string, HitoColumnBase[]>
  >({});
  const evalMonthCacheRef = useRef<Map<string, number | null>>(new Map());
  const [campanaAreaFilter, setCampanaAreaFilter] = useState<Record<string, string>>({});
  const [campanaRoleView, setCampanaRoleView] = useState<
    Record<string, 'todos' | IndicadorRoleKey>
  >({});
  const [duplicatePairByCampana, setDuplicatePairByCampana] = useState<
    Record<string, { source: IndicadorRoleKey; target: IndicadorRoleKey | 'otros' }>
  >({});
  const [bulkPanels, setBulkPanels] = useState<
    Record<
      string,
      {
        open: boolean;
        texto: string;
        catFilter: string;
        roles: Record<IndicadorRoleKey, boolean>;
      }
    >
  >({});

  useEffect(() => {
    setDraftIndicadores(indicadoresPorCampana);
  }, [indicadoresPorCampana]);

  useEffect(() => {
    if (activeAdminTab !== 'configuracion' || loading || typeof window === 'undefined') return;
    try {
      const seen = window.localStorage.getItem(drepContinuoStorageKey);
      if (!seen && !isDrepTourOpen) {
        const timer = setTimeout(() => {
          handleOpenDrepTour('configuracion');
        }, 500);
        return () => clearTimeout(timer);
      }
    } catch {
      // Ignorar error de acceso a localStorage
    }
  }, [activeAdminTab, loading, drepContinuoStorageKey, isDrepTourOpen, handleOpenDrepTour]);

  const toggleExpandCampana = (campId: string) => {
    setExpandedCampanas((prev) => ({ ...prev, [campId]: !prev[campId] }));
  };

  const handleToggleMesesPanel = useCallback(
    async (camp: (typeof campanas)[number]) => {
      const nextOpen = !expandedMesesCampanas[camp.id];
      setExpandedMesesCampanas((prev) => ({ ...prev, [camp.id]: nextOpen }));
      if (!nextOpen || campRealStagesCache[camp.id]) return;

      setLoadingCampMonths((prev) => ({ ...prev, [camp.id]: true }));
      try {
        const entries = filterEffectiveGradosEntries(camp.grados as Record<string, any>);
        const stageEvalIdsByIdx = new Map<number, { nombre: string; codigo: string; evalIds: string[] }>();

        entries.forEach(([, asgn]) => {
          const etapas = getEtapasFromConfig(asgn as any);
          etapas.forEach((etapa, originalIdx) => {
            const evalId = (etapa.evaluacionId || '').trim();
            if (!evalId) return;
            const prevStage = stageEvalIdsByIdx.get(originalIdx) || {
              nombre: etapa.nombre || `Hito ${originalIdx + 1}`,
              codigo: etapa.codigo || '',
              evalIds: [],
            };
            if (!prevStage.evalIds.includes(evalId)) {
              prevStage.evalIds.push(evalId);
            }
            stageEvalIdsByIdx.set(originalIdx, prevStage);
          });
        });

        const uniqueEvalIds = Array.from(
          new Set(
            Array.from(stageEvalIdsByIdx.values()).flatMap((s) => s.evalIds)
          )
        );

        await Promise.all(
          uniqueEvalIds.map(async (evalId) => {
            if (evalMonthCacheRef.current.has(evalId)) return;
            try {
              const snap = await getDoc(doc(db, 'evaluaciones', evalId));
              const data = snap.exists() ? (snap.data() as Record<string, any>) : null;
              const mesIdx = data ? normalizeEvalMonthToIndex(data.mesDelExamen) : null;
              evalMonthCacheRef.current.set(evalId, mesIdx);
            } catch {
              evalMonthCacheRef.current.set(evalId, null);
            }
          })
        );

        const resolvedStages: HitoColumnBase[] = Array.from(stageEvalIdsByIdx.entries())
          .sort(([a], [b]) => a - b)
          .map(([idx, info]) => {
            let resolvedMesLabel = '';
            for (const eid of info.evalIds) {
              const mIdx = evalMonthCacheRef.current.get(eid);
              if (mIdx !== null && mIdx !== undefined && MESES_PROYECCION_CATALOGO[mIdx]) {
                resolvedMesLabel = MESES_PROYECCION_CATALOGO[mIdx].corto;
                break;
              }
            }
            return {
              index: idx,
              nombre: info.nombre,
              codigo: info.codigo,
              mesLabel: resolvedMesLabel,
            };
          });

        setCampRealStagesCache((prev) => ({
          ...prev,
          [camp.id]: resolvedStages,
        }));
      } finally {
        setLoadingCampMonths((prev) => ({ ...prev, [camp.id]: false }));
      }
    },
    [campRealStagesCache, expandedMesesCampanas]
  );

  const handleToggleVirtualMonthForCampana = useCallback(
    async (campanaId: string, mesIndex: number) => {
      if (typeof saveMesesVirtualesCampana !== 'function') return;
      const current = mesesVirtualesPorCampana[campanaId] || [];
      const exists = current.includes(mesIndex);
      const next = exists
        ? current.filter((m) => m !== mesIndex)
        : [...current, mesIndex];
      await saveMesesVirtualesCampana(campanaId, next);
    },
    [mesesVirtualesPorCampana, saveMesesVirtualesCampana]
  );

  const resolveCategoryName = useCallback(
    (catId: string): string => {
      const transformed = categoriaTransform(catId, contextCategorias);
      if (transformed && !transformed.toLowerCase().includes('no encontrado')) {
        return transformed.toUpperCase();
      }
      return catId.toUpperCase();
    },
    [contextCategorias]
  );

  const getCampaignGradoCategorias = useCallback(
    (
      grados: Record<string, any> | undefined
    ): Array<{ key: string; gradoNum: number; gradoLabel: string; catId: string; catNombre: string }> => {
      if (!grados) return [];
      const list: Array<{
        key: string;
        gradoNum: number;
        gradoLabel: string;
        catId: string;
        catNombre: string;
      }> = [];
      filterEffectiveGradosEntries(grados).forEach(([gradoCatKey]) => {
        const parts = gradoCatKey.split('_');
        const gradoPart = parts[0] || '';
        const catId = parts.length > 1 ? parts.slice(1).join('_') : '';
        const gradoNum = Number(gradoPart);
        const gradoLabel =
          !Number.isNaN(gradoNum) && gradoNum > 0 ? `${gradoNum}°` : gradoPart || '-';
        const catNombre = catId ? resolveCategoryName(catId) : 'GENERAL';
        list.push({
          key: gradoCatKey,
          gradoNum: Number.isFinite(gradoNum) ? gradoNum : 999,
          gradoLabel,
          catId,
          catNombre,
        });
      });
      return list.sort((a, b) => {
        if (a.gradoNum !== b.gradoNum) return a.gradoNum - b.gradoNum;
        return a.catNombre.localeCompare(b.catNombre, 'es');
      });
    },
    [resolveCategoryName]
  );

  const resolveAreaIndicadoresRol = useCallback(
    (
      campData: IndicadoresCampana,
      catId: string,
      gradoCats: Array<{ key: string; catId: string }>
    ): IndicadoresRol => {
      if (
        campData.porCategoria &&
        Object.prototype.hasOwnProperty.call(campData.porCategoria, catId)
      ) {
        return {
          ...EMPTY_INDICADORES_ROL,
          ...(campData.porCategoria[catId] || {}),
        };
      }
      const legacyGc = gradoCats.find((gc) => {
        if ((gc.catId || 'general') !== catId) return false;
        const entry = campData.porGradoCategoria?.[gc.key];
        return Boolean(
          entry?.director?.trim() ||
            entry?.docente?.trim() ||
            entry?.especialista?.trim()
        );
      });
      if (legacyGc) {
        return {
          ...EMPTY_INDICADORES_ROL,
          ...(campData.porGradoCategoria?.[legacyGc.key] || {}),
        };
      }
      return { ...EMPTY_INDICADORES_ROL };
    },
    []
  );

  const handleDraftChange = (
    campanaId: string,
    field: IndicadorRoleKey,
    value: string,
    catId?: string,
    gradoCats: Array<{ key: string; catId: string }> = []
  ) => {
    setDraftIndicadores((prev) => {
      const currentCamp = prev[campanaId] || EMPTY_INDICADORES_CAMPANA;
      if (catId) {
        const currentCat = resolveAreaIndicadoresRol(currentCamp, catId, gradoCats);
        return {
          ...prev,
          [campanaId]: {
            ...currentCamp,
            porCategoria: {
              ...(currentCamp.porCategoria || {}),
              [catId]: {
                ...currentCat,
                [field]: value,
              },
            },
          },
        };
      }
      return {
        ...prev,
        [campanaId]: {
          ...currentCamp,
          [field]: value,
        },
      };
    });
  };

  const getBulkPanelState = (campId: string) =>
    bulkPanels[campId] || {
      open: false,
      texto: '',
      catFilter: 'all',
      roles: { director: true, docente: true, especialista: true },
    };

  const updateBulkPanelState = (
    campId: string,
    patch: Partial<{
      open: boolean;
      texto: string;
      catFilter: string;
      roles: Record<IndicadorRoleKey, boolean>;
    }>
  ) => {
    setBulkPanels((prev) => {
      const current = prev[campId] || {
        open: false,
        texto: '',
        catFilter: 'all',
        roles: { director: true, docente: true, especialista: true },
      };
      return {
        ...prev,
        [campId]: {
          ...current,
          ...patch,
        },
      };
    });
  };

  const handleCopyRowToOtherRole = (
    campanaId: string,
    sourceField: IndicadorRoleKey,
    targetField: IndicadorRoleKey,
    catId?: string,
    gradoCats: Array<{ key: string; catId: string }> = []
  ) => {
    setDraftIndicadores((prev) => {
      const currentCamp = prev[campanaId] || EMPTY_INDICADORES_CAMPANA;
      if (catId) {
        const currentCat = resolveAreaIndicadoresRol(currentCamp, catId, gradoCats);
        const sourceVal = currentCat[sourceField] || '';
        if (!sourceVal.trim()) return prev;
        return {
          ...prev,
          [campanaId]: {
            ...currentCamp,
            porCategoria: {
              ...(currentCamp.porCategoria || {}),
              [catId]: {
                ...currentCat,
                [targetField]: sourceVal,
              },
            },
          },
        };
      }
      const sourceVal = currentCamp[sourceField] || '';
      if (!sourceVal.trim()) return prev;
      return {
        ...prev,
        [campanaId]: {
          ...currentCamp,
          [targetField]: sourceVal,
        },
      };
    });
  };

  const handleDuplicateRolesAcrossRows = (
    campanaId: string,
    targetCats: Array<{ id: string }>,
    gradoCats: Array<{ key: string; catId: string }>,
    sourceField: IndicadorRoleKey,
    targetSpec: IndicadorRoleKey | 'otros',
    hasAreas: boolean
  ) => {
    const targetFields: IndicadorRoleKey[] =
      targetSpec === 'otros'
        ? INDICADOR_ROLES.map((r) => r.key).filter((k) => k !== sourceField)
        : targetSpec === sourceField
          ? []
          : [targetSpec];

    if (targetFields.length === 0) return;

    let copiedCount = 0;
    setDraftIndicadores((prev) => {
      const currentCamp = prev[campanaId] || EMPTY_INDICADORES_CAMPANA;

      if (!hasAreas) {
        const val = currentCamp[sourceField] || '';
        if (!val.trim()) return prev;
        copiedCount = 1;
        const patch: Partial<IndicadoresCampana> = {};
        targetFields.forEach((tf) => {
          patch[tf] = val;
        });
        return {
          ...prev,
          [campanaId]: {
            ...currentCamp,
            ...patch,
          },
        };
      }

      const nextPorCat = { ...(currentCamp.porCategoria || {}) };
      targetCats.forEach((cat) => {
        const currentCat = resolveAreaIndicadoresRol(currentCamp, cat.id, gradoCats);
        const sourceVal = currentCat[sourceField] || '';
        if (sourceVal.trim()) {
          const updatedCat = { ...currentCat };
          targetFields.forEach((tf) => {
            updatedCat[tf] = sourceVal;
          });
          nextPorCat[cat.id] = updatedCat;
          copiedCount++;
        }
      });

      if (copiedCount === 0) return prev;
      return {
        ...prev,
        [campanaId]: {
          ...currentCamp,
          porCategoria: nextPorCat,
        },
      };
    });

    const sourceLabel = INDICADOR_ROLES.find((r) => r.key === sourceField)?.label || sourceField;
    const targetLabel =
      targetSpec === 'otros'
        ? 'los demás roles'
        : INDICADOR_ROLES.find((r) => r.key === targetSpec)?.label || targetSpec;

    if (copiedCount > 0) {
      toast.info(
        `Se duplicaron ${copiedCount} ${
          copiedCount === 1 ? 'indicador' : 'indicadores'
        } (${sourceLabel} → ${targetLabel}). Recuerda guardar los cambios.`
      );
    } else {
      toast.warning(`No hay indicadores escritos en ${sourceLabel} para duplicar.`);
    }
  };

  const handleApplyBulkIndicador = (
    campanaId: string,
    uniqueCats: Array<{ id: string }>,
    gradoCats: Array<{ key: string; catId: string }>
  ) => {
    const panel = getBulkPanelState(campanaId);
    const cleanText = panel.texto.trim();
    const selectedRoles = INDICADOR_ROLES.map((r) => r.key).filter((k) => panel.roles[k]);
    if (!cleanText || uniqueCats.length === 0 || selectedRoles.length === 0) return;

    const targetRows = uniqueCats.filter(
      (cat) => panel.catFilter === 'all' || cat.id === panel.catFilter
    );
    if (targetRows.length === 0) return;

    setDraftIndicadores((prev) => {
      const currentCamp = prev[campanaId] || EMPTY_INDICADORES_CAMPANA;
      const nextPorCat = { ...(currentCamp.porCategoria || {}) };

      targetRows.forEach((cat) => {
        const currentCat = resolveAreaIndicadoresRol(currentCamp, cat.id, gradoCats);
        selectedRoles.forEach((rk) => {
          currentCat[rk] = panel.texto;
        });
        nextPorCat[cat.id] = currentCat;
      });

      return {
        ...prev,
        [campanaId]: {
          ...currentCamp,
          porCategoria: nextPorCat,
        },
      };
    });

    const rolesLabel = selectedRoles
      .map((rk) => INDICADOR_ROLES.find((r) => r.key === rk)?.label || rk)
      .join(', ');
    toast.info(
      `Indicador aplicado a ${targetRows.length} ${
        targetRows.length === 1 ? 'área' : 'áreas'
      } (${rolesLabel}). Recuerda guardar los cambios.`
    );
  };

  const handleResetCampanaDraft = (campanaId: string) => {
    setDraftIndicadores((prev) => ({
      ...prev,
      [campanaId]: indicadoresPorCampana[campanaId] || EMPTY_INDICADORES_CAMPANA,
    }));
  };

  const visibleListsByRole = useMemo<Record<GestionEstrategicaRolKey, string[]>>(
    () => ({
      director: campanasVisiblesDirector,
      especialista: campanasVisiblesEspecialista ?? campanasVisiblesDirector,
      docente: campanasVisiblesDocente ?? campanasVisiblesDirector,
    }),
    [campanasVisiblesDirector, campanasVisiblesEspecialista, campanasVisiblesDocente]
  );

  const visibleSetsByRole = useMemo<Record<GestionEstrategicaRolKey, Set<string>>>(
    () => ({
      director: new Set(visibleListsByRole.director),
      especialista: new Set(visibleListsByRole.especialista),
      docente: new Set(visibleListsByRole.docente),
    }),
    [visibleListsByRole]
  );

  const activeSet = visibleSetsByRole[filterRoleVisibilidad];
  const activeCount = campanas.filter((c) => activeSet.has(c.id)).length;
  const hiddenCount = Math.max(0, campanas.length - activeCount);
  const selectedRoleLabel =
    VISIBILIDAD_ROLES_CONFIG.find((r) => r.key === filterRoleVisibilidad)?.label || 'Director';

  const campanasVisiblesMeta = useMemo(() => {
    const mapped = campanas.map((camp, index) => {
      const enabledByRole: Record<GestionEstrategicaRolKey, boolean> = {
        director: visibleSetsByRole.director.has(camp.id),
        especialista: visibleSetsByRole.especialista.has(camp.id),
        docente: visibleSetsByRole.docente.has(camp.id),
      };
      const isEnabled = enabledByRole[filterRoleVisibilidad];
      const gradoCats = getCampaignGradoCategorias(camp.grados);
      const uniqueAreas = Array.from(
        new Set(gradoCats.map((gc) => gc.catNombre).filter(Boolean))
      );
      const dateLabel = formatCampanaFecha(camp.updatedAt || camp.createdAt);
      return {
        camp,
        index,
        isEnabled,
        enabledByRole,
        gradoCats,
        gradosCount: gradoCats.length,
        uniqueAreas,
        dateLabel,
      };
    });

    // Mantener la Campaña Principal arriba y preservar orden estable para evitar saltos al alternar switches
    return mapped.sort((a, b) => {
      if (a.camp.isDefault && !b.camp.isDefault) return -1;
      if (!a.camp.isDefault && b.camp.isDefault) return 1;
      return a.index - b.index;
    });
  }, [campanas, visibleSetsByRole, filterRoleVisibilidad, getCampaignGradoCategorias]);

  const filteredCampanasVisibles = useMemo(() => {
    const q = searchCampanaVisible.trim().toLowerCase();
    return campanasVisiblesMeta.filter((item) => {
      if (filterVisibilidad === 'visibles' && !item.isEnabled) return false;
      if (filterVisibilidad === 'ocultas' && item.isEnabled) return false;
      if (!q) return true;
      if (item.camp.nombre.toLowerCase().includes(q)) return true;
      return item.gradoCats.some(
        (gc) =>
          gc.catNombre.toLowerCase().includes(q) ||
          gc.gradoLabel.toLowerCase().includes(q)
      );
    });
  }, [campanasVisiblesMeta, filterVisibilidad, searchCampanaVisible]);

  const hiddenInFiltered = useMemo(
    () => filteredCampanasVisibles.filter((item) => !item.isEnabled),
    [filteredCampanasVisibles]
  );
  const visibleInFiltered = useMemo(
    () => filteredCampanasVisibles.filter((item) => item.isEnabled),
    [filteredCampanasVisibles]
  );

  const handleToggleCampanaRole = async (
    rolKey: GestionEstrategicaRolKey,
    campId: string,
    enabled: boolean
  ) => {
    const key = `${rolKey}:${campId}`;
    setSavingSwitchKey(key);
    try {
      if (typeof toggleCampanaRol === 'function') {
        await toggleCampanaRol(rolKey, campId, enabled);
      } else if (rolKey === 'director') {
        await toggleCampanaDirector(campId, enabled);
      }
    } finally {
      setSavingSwitchKey(null);
    }
  };

  const handleToggleAccionUnificadaDirector = async (
    campId: string,
    enabled: boolean
  ) => {
    if (typeof saveAccionUnificadaDirectorCampana !== 'function') return;
    const key = `accion-unificada:${campId}`;
    setSavingSwitchKey(key);
    try {
      await saveAccionUnificadaDirectorCampana(campId, enabled);
    } finally {
      setSavingSwitchKey(null);
    }
  };

  const applyBulkVisibility = async (nextIds: string[], msg: string) => {
    if (typeof setCampanasVisiblesRolBulk === 'function') {
      await setCampanasVisiblesRolBulk(filterRoleVisibilidad, nextIds, msg);
    } else if (filterRoleVisibilidad === 'director') {
      await setCampanasVisiblesDirectorBulk(nextIds, msg);
    }
  };

  const handleEnableFiltered = async () => {
    if (hiddenInFiltered.length === 0 || isSaving) return;
    const nextIds = new Set(visibleListsByRole[filterRoleVisibilidad]);
    hiddenInFiltered.forEach((item) => nextIds.add(item.camp.id));
    await applyBulkVisibility(
      Array.from(nextIds),
      `${hiddenInFiltered.length} ${
        hiddenInFiltered.length === 1 ? 'campaña habilitada' : 'campañas habilitadas'
      } para ${selectedRoleLabel}`
    );
  };

  const handleHideFiltered = async () => {
    if (visibleInFiltered.length === 0 || isSaving) return;
    const toRemove = new Set(visibleInFiltered.map((item) => item.camp.id));
    const nextIds = visibleListsByRole[filterRoleVisibilidad].filter(
      (id) => !toRemove.has(id)
    );
    await applyBulkVisibility(
      nextIds,
      `${visibleInFiltered.length} ${
        visibleInFiltered.length === 1 ? 'campaña ocultada' : 'campañas ocultadas'
      } para ${selectedRoleLabel}`
    );
  };

  const campanasIndicadoresMeta = useMemo(() => {
    return campanas.map((camp) => {
      const saved: IndicadoresCampana = {
        ...EMPTY_INDICADORES_CAMPANA,
        ...(indicadoresPorCampana[camp.id] || {}),
      };
      const draft: IndicadoresCampana = {
        ...EMPTY_INDICADORES_CAMPANA,
        ...(draftIndicadores[camp.id] || {}),
      };
      const gradoCats = getCampaignGradoCategorias(camp.grados);
      const uniqueCats = Array.from(
        new Map(gradoCats.map((gc) => [gc.catId || 'general', gc.catNombre])).entries()
      ).map(([id, nombre]) => ({ id, nombre }));

      const hasAnyRoleText = (entry?: IndicadoresRol) =>
        Boolean(
          entry?.director?.trim() ||
            entry?.docente?.trim() ||
            entry?.especialista?.trim()
        );

      const configuredCount =
        uniqueCats.length > 0
          ? uniqueCats.filter((cat) =>
              hasAnyRoleText(resolveAreaIndicadoresRol(saved, cat.id, gradoCats))
            ).length
          : hasAnyRoleText(saved)
            ? 1
            : 0;
      const totalCount = uniqueCats.length > 0 ? uniqueCats.length : 1;
      const isConfigured = configuredCount > 0;
      const isDirty =
        uniqueCats.length > 0
          ? uniqueCats.some((cat) => {
              const sCat = resolveAreaIndicadoresRol(saved, cat.id, gradoCats);
              const dCat = resolveAreaIndicadoresRol(draft, cat.id, gradoCats);
              return INDICADOR_ROLES.some(
                (r) => (dCat[r.key] || '').trim() !== (sCat[r.key] || '').trim()
              );
            })
          : INDICADOR_ROLES.some(
              (r) => (draft[r.key] || '').trim() !== (saved[r.key] || '').trim()
            );

      return {
        camp,
        saved,
        draft,
        gradoCats,
        uniqueCats,
        configuredCount,
        totalCount,
        isConfigured,
        isDirty,
      };
    });
  }, [
    campanas,
    indicadoresPorCampana,
    draftIndicadores,
    getCampaignGradoCategorias,
    resolveAreaIndicadoresRol,
  ]);

  const indTotalCount = campanasIndicadoresMeta.length;
  const indConfiguredTotal = campanasIndicadoresMeta.filter((i) => i.isConfigured).length;
  const indPendingTotal = Math.max(0, indTotalCount - indConfiguredTotal);

  const filteredCampanasIndicadores = useMemo(() => {
    const q = searchIndicador.trim().toLowerCase();
    return campanasIndicadoresMeta.filter((item) => {
      if (filterEstado === 'configuradas' && !item.isConfigured) return false;
      if (filterEstado === 'pendientes' && item.isConfigured) return false;
      if (!q) return true;
      const matchNombre = item.camp.nombre.toLowerCase().includes(q);
      const matchGradoCat = item.gradoCats.some(
        (gc) =>
          gc.catNombre.toLowerCase().includes(q) ||
          gc.gradoLabel.toLowerCase().includes(q)
      );
      return matchNombre || matchGradoCat;
    });
  }, [campanasIndicadoresMeta, searchIndicador, filterEstado]);

  return (
    <>
      <Head>
        <title>Gestión Estratégica Regional (DREP) | EVA</title>
      </Head>

      <div className="bg-slate-50/60 min-h-screen">
        {/* Barra superior de navegación DREP/Admin: Matriz Regional vs Configuración */}
        <div className="px-4 sm:px-6 pt-4 max-w-[1600px] mx-auto flex flex-wrap items-center justify-between gap-2.5">
          <div
            role="tablist"
            data-tour="tour-ge-admin-switcher"
            aria-label="Vistas de Gestión Estratégica DREP"
            className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl bg-white border border-slate-200/90 shadow-xs"
          >
            <button
              type="button"
              role="tab"
              data-tour="tour-ge-admin-tab-matriz"
              aria-selected={activeAdminTab === 'matriz'}
              onClick={() => setActiveAdminTab('matriz')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeAdminTab === 'matriz'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              <RiTableLine className="text-base" />
              <span>Matriz Estratégica Regional (DREP)</span>
            </button>
            <button
              type="button"
              role="tab"
              data-tour="tour-ge-admin-tab-config"
              aria-selected={activeAdminTab === 'configuracion'}
              onClick={() => setActiveAdminTab('configuracion')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all ${
                activeAdminTab === 'configuracion'
                  ? 'bg-teal-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
              }`}
            >
              <RiSettings3Line className="text-base" />
              <span>Configuración de Campañas e Indicadores</span>
            </button>
          </div>

          {activeAdminTab === 'configuracion' && (
            <button
              type="button"
              data-tour="tour-ge-cfg-guia-btn"
              onClick={() => handleOpenDrepTour('configuracion')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-teal-200 bg-teal-50 text-teal-700 text-xs font-bold hover:bg-teal-100 transition-colors cursor-pointer shrink-0"
              title="Ver guía interactiva de Configuración de Campañas e Indicadores"
            >
              <MdHelpOutline className="text-base" />
              <span>Guía</span>
            </button>
          )}
        </div>

        {activeAdminTab === 'matriz' ? (
          <DirectorMatrizFoda
            role="admin"
            disableInternalTour={true}
            tourStorageKey={drepContinuoStorageKey}
            onOpenTour={() => handleOpenDrepTour('matriz')}
            onTourContextChange={handleMatrizTourContextChange}
          />
        ) : (
          <div className="space-y-8 pt-6">
            {/* Herramienta de Gestión: Campañas visibles en Matriz FODA (Rol Director) */}
            <section
              aria-label="Configuración de campañas para Matriz FODA"
              className="px-4 sm:px-6 max-w-7xl mx-auto pb-12"
            >
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div
              data-tour="tour-ge-cfg-campanas-header"
              className="p-5 sm:p-6 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                  <RiCompass3Line className="text-2xl" />
                </div>
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <h2 className="text-lg font-extrabold text-slate-800">
                      Campañas Visibles en Matriz FODA (Director, Especialista y Docente)
                    </h2>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {VISIBILIDAD_ROLES_CONFIG.map((roleOpt) => {
                        const count = campanas.filter((c) =>
                          visibleSetsByRole[roleOpt.key].has(c.id)
                        ).length;
                        return (
                          <span
                            key={`badge-count-${roleOpt.key}`}
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
                              count > 0
                                ? roleOpt.pillActiveClass
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            <span>{roleOpt.label}:</span>
                            <span>
                              {count}/{campanas.length}
                            </span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Habilita qué campañas pueden consultar los Directores, Especialistas y Docentes en su Matriz FODA de forma independiente.
                  </p>
                </div>
              </div>

              <Link
                prefetch={false}
                href="/admin/matriz-resultados"
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 bg-teal-50 hover:bg-teal-100 px-3.5 py-2 rounded-xl border border-teal-200/80 transition-colors inline-flex items-center gap-1.5 shrink-0"
              >
                Administrar Campañas en Matriz <RiArrowRightLine />
              </Link>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              <div className="p-3.5 rounded-2xl bg-teal-50/60 border border-teal-200/70 flex items-start gap-2.5 text-xs text-teal-900">
                <RiInformationLine className="text-base text-teal-600 shrink-0 mt-0.5" />
                <p className="leading-relaxed">
                  Los cambios se guardan inmediatamente. Activa o desactiva cada rol independientemente para controlar qué campañas aparecen en{' '}
                  <code>/directores/gestion-estrategica</code>, <code>/especialistas/gestion-estrategica</code> y <code>/docentes/gestion-estrategica</code>.
                </p>
              </div>

              {/* Barra de controles: buscador, filtros por estado y acciones rápidas */}
              {!loading && campanas.length > 0 && (
                <div
                  data-tour="tour-ge-cfg-campanas-lote"
                  className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
                    <div className="relative flex-1 sm:max-w-xs">
                      <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none" />
                      <input
                        type="text"
                        value={searchCampanaVisible}
                        onChange={(e) => setSearchCampanaVisible(e.target.value)}
                        placeholder="Buscar campaña, área o grado..."
                        aria-label="Buscar campaña visible por nombre, área o grado"
                        className="w-full min-h-[40px] pl-9 pr-8 py-2 rounded-xl border border-slate-200 bg-white text-xs sm:text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500"
                      />
                      {searchCampanaVisible && (
                        <button
                          type="button"
                          onClick={() => setSearchCampanaVisible('')}
                          aria-label="Limpiar búsqueda de campañas"
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 focus-visible:ring-2 focus-visible:ring-teal-500"
                        >
                          <RiCloseLine className="text-sm" />
                        </button>
                      )}
                    </div>

                    <div
                      role="group"
                      aria-label="Seleccionar rol para filtrar o aplicar en lote"
                      className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-100/80 p-1 text-xs font-semibold"
                    >
                      {VISIBILIDAD_ROLES_CONFIG.map((roleOpt) => (
                        <button
                          key={`filter-role-${roleOpt.key}`}
                          type="button"
                          onClick={() => setFilterRoleVisibilidad(roleOpt.key)}
                          className={`min-h-[32px] px-2.5 py-1 rounded-lg transition-all focus-visible:ring-2 focus-visible:ring-teal-500 ${
                            filterRoleVisibilidad === roleOpt.key
                              ? 'bg-white text-slate-900 shadow-xs font-bold'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {roleOpt.label}
                        </button>
                      ))}
                    </div>

                    <div
                      role="group"
                      aria-label="Filtrar campañas por visibilidad"
                      className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-100/80 p-1 text-xs font-semibold"
                    >
                      {(
                        [
                          { key: 'todas', label: `Todas (${campanas.length})` },
                          { key: 'visibles', label: `Visibles (${activeCount})` },
                          { key: 'ocultas', label: `Ocultas (${hiddenCount})` },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.key}
                          type="button"
                          onClick={() => setFilterVisibilidad(tab.key)}
                          className={`min-h-[32px] px-3 py-1 rounded-lg transition-all focus-visible:ring-2 focus-visible:ring-teal-500 ${
                            filterVisibilidad === tab.key
                              ? 'bg-white text-teal-700 shadow-xs'
                              : 'text-slate-600 hover:text-slate-900'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {filteredCampanasVisibles.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2">
                      {hiddenInFiltered.length > 0 && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={handleEnableFiltered}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 text-teal-700 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-teal-500"
                        >
                          <RiEyeLine className="text-sm" />
                          <span>Habilitar filtradas ({hiddenInFiltered.length})</span>
                        </button>
                      )}
                      {visibleInFiltered.length > 0 && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={handleHideFiltered}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:ring-2 focus-visible:ring-teal-500"
                        >
                          <RiEyeOffLine className="text-sm" />
                          <span>Ocultar filtradas ({visibleInFiltered.length})</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}

              {loading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-slate-500 text-sm">
                  <RiLoader4Line className="animate-spin text-lg text-teal-600" />
                  <span>Cargando campañas configuradas...</span>
                </div>
              ) : campanas.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  No hay campañas registradas en Matriz de Resultados.
                </div>
              ) : filteredCampanasVisibles.length === 0 ? (
                <div className="py-8 px-4 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
                  <p className="text-sm font-semibold text-slate-700">
                    No se encontraron campañas con ese criterio
                  </p>
                  <p className="text-xs text-slate-500">
                    Ajusta el texto de búsqueda o cambia el filtro de visibilidad.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchCampanaVisible('');
                      setFilterVisibilidad('todas');
                    }}
                    className="mt-1 inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-teal-700 hover:bg-teal-50 transition-colors"
                  >
                    Restablecer filtros
                  </button>
                </div>
              ) : (
                <div
                  data-tour="tour-ge-cfg-campanas-switches"
                  className="border border-slate-200 rounded-2xl overflow-hidden bg-white"
                >
                  {/* Cabecera tabular para desktop */}
                  <div className="hidden md:grid md:grid-cols-12 gap-3 px-4 py-2.5 bg-slate-50 border-b border-slate-200 text-xs font-bold uppercase tracking-wider text-slate-500">
                    <div className="col-span-4">Campaña</div>
                    <div className="col-span-3">Cobertura configurada</div>
                    <div className="col-span-5 grid grid-cols-3 text-center">
                      {VISIBILIDAD_ROLES_CONFIG.map((r) => (
                        <span key={`th-vis-${r.key}`}>{r.label}</span>
                      ))}
                    </div>
                  </div>

                  {/* Listado compacto con scroll controlado para soportar decenas de campañas */}
                  <div className="divide-y divide-slate-200 max-h-[430px] overflow-y-auto">
                    {filteredCampanasVisibles.map(
                      ({ camp, enabledByRole, gradosCount, uniqueAreas, dateLabel }) => {
                        const anyEnabled =
                          enabledByRole.director ||
                          enabledByRole.especialista ||
                          enabledByRole.docente;
                        const displayedAreas = uniqueAreas.slice(0, 2);
                        const extraAreasCount = Math.max(
                          0,
                          uniqueAreas.length - displayedAreas.length
                        );

                        const virtualMonths = mesesVirtualesPorCampana[camp.id] || [];
                        const isMesesExpanded = Boolean(expandedMesesCampanas[camp.id]);
                        const isLoadingCampMonths = Boolean(loadingCampMonths[camp.id]);
                        const cachedRealStages = campRealStagesCache[camp.id] || [];
                        const occupiedMesMap = new Map<number, string>();
                        cachedRealStages.forEach((st, idx) => {
                          const mIdx = getMesOrderIndex(st.mesLabel);
                          if (mIdx !== null) {
                            const meta = resolveHitoDisplayMeta(st, cachedRealStages, idx);
                            occupiedMesMap.set(mIdx, meta.acronym);
                          }
                        });
                        const previewColumns = buildHitoColumnsWithVirtualMonths(
                          cachedRealStages,
                          virtualMonths
                        );

                        return (
                          <div
                            key={camp.id}
                            className={`px-4 py-3 transition-colors ${
                              anyEnabled
                                ? 'bg-teal-50/25 hover:bg-teal-50/45'
                                : 'bg-white hover:bg-slate-50/80'
                            }`}
                          >
                            <div className="flex flex-col md:grid md:grid-cols-12 md:items-center gap-3">
                            {/* Nombre y metadatos */}
                            <div className="md:col-span-4 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-sm font-bold text-slate-800 truncate">
                                  {camp.nombre}
                                </span>
                                {camp.isDefault && (
                                  <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 shrink-0">
                                    Principal
                                  </span>
                                )}
                              </div>
                              <div className="flex flex-wrap items-center gap-2 mt-1">
                                {dateLabel && (
                                  <span className="text-xs text-slate-400">
                                    Actualizada: {dateLabel}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  aria-expanded={isMesesExpanded}
                                  onClick={() => handleToggleMesesPanel(camp)}
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 ${
                                    virtualMonths.length > 0 || isMesesExpanded
                                      ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100/80'
                                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-800'
                                  }`}
                                >
                                  <RiCalendarLine aria-hidden="true" className="text-xs shrink-0" />
                                  <span>
                                    {virtualMonths.length > 0
                                      ? `Meses extra (${virtualMonths.length}): ${virtualMonths
                                          .map((m) => MESES_PROYECCION_CATALOGO[m]?.corto)
                                          .filter(Boolean)
                                          .join(', ')}`
                                      : 'Meses extra proyección'}
                                  </span>
                                </button>
                                {(() => {
                                  const isAccionUnificada = Boolean(
                                    accionUnificadaDirectorPorCampana?.[camp.id]
                                  );
                                  const isSavingAccionUnificada =
                                    savingSwitchKey === `accion-unificada:${camp.id}`;
                                  return (
                                    <button
                                      type="button"
                                      role="switch"
                                      aria-checked={isAccionUnificada}
                                      title={`Activa para que el Director gestione una sola Acción estratégica, Actividades operativas y Cronograma / Responsable por nivel educativo y área en ${camp.nombre}.`}
                                      disabled={isSaving}
                                      onClick={() =>
                                        handleToggleAccionUnificadaDirector(
                                          camp.id,
                                          !isAccionUnificada
                                        )
                                      }
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
                                        isAccionUnificada
                                          ? 'bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100/80'
                                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-800'
                                      }`}
                                    >
                                      {isSavingAccionUnificada ? (
                                        <RiLoader4Line className="animate-spin text-xs shrink-0" />
                                      ) : (
                                        <RiStackLine aria-hidden="true" className="text-xs shrink-0" />
                                      )}
                                      <span>
                                        {isAccionUnificada
                                          ? 'Acción/Actividades/Cronograma: Por nivel y área (Director)'
                                          : 'Acción/Actividades/Cronograma: Por grado'}
                                      </span>
                                    </button>
                                  );
                                })()}
                              </div>
                            </div>

                            {/* Cobertura: grados y áreas */}
                            <div className="md:col-span-3 flex flex-wrap items-center gap-1.5">
                              {gradosCount === 0 ? (
                                <span className="px-2 py-0.5 rounded-md text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                                  Sin grados configurados
                                </span>
                              ) : (
                                <>
                                  <span className="px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                                    {gradosCount}{' '}
                                    {gradosCount === 1 ? 'grado/área' : 'grados/áreas'}
                                  </span>
                                  {displayedAreas.map((areaName) => (
                                    <span
                                      key={`${camp.id}-area-${areaName}`}
                                      className="px-2 py-0.5 rounded-md text-xs font-medium bg-white text-slate-600 border border-slate-200 truncate max-w-[140px]"
                                      title={areaName}
                                    >
                                      {areaName}
                                    </span>
                                  ))}
                                  {extraAreasCount > 0 && (
                                    <span
                                      className="px-2 py-0.5 rounded-md text-xs font-semibold bg-slate-100 text-slate-600 border border-slate-200"
                                      title={uniqueAreas.slice(2).join(', ')}
                                    >
                                      +{extraAreasCount}
                                    </span>
                                  )}
                                </>
                              )}
                            </div>

                            {/* Switches independientes por rol (Director, Especialista y Docente) */}
                            <div className="md:col-span-5 grid grid-cols-3 gap-2 pt-2 border-t border-slate-100 md:border-t-0 md:pt-0">
                              {VISIBILIDAD_ROLES_CONFIG.map((roleOpt) => {
                                const roleEnabled = enabledByRole[roleOpt.key];
                                const isSwitchSaving =
                                  savingSwitchKey === `${roleOpt.key}:${camp.id}`;
                                return (
                                  <div
                                    key={`${camp.id}-switch-${roleOpt.key}`}
                                    className="flex flex-col items-center justify-center gap-1"
                                  >
                                    <span className="md:hidden text-[11px] font-bold text-slate-600">
                                      {roleOpt.label}
                                    </span>
                                    <div className="flex items-center justify-center gap-1.5">
                                      {isSwitchSaving && (
                                        <RiLoader4Line className="animate-spin text-teal-600 text-sm shrink-0" />
                                      )}
                                      <label className="relative inline-flex items-center min-h-[40px] md:min-h-0 cursor-pointer">
                                        <input
                                          type="checkbox"
                                          role="switch"
                                          aria-checked={roleEnabled}
                                          aria-label={`Visibilidad de ${camp.nombre} para ${roleOpt.label}`}
                                          disabled={isSaving}
                                          checked={roleEnabled}
                                          onChange={(e) =>
                                            handleToggleCampanaRole(
                                              roleOpt.key,
                                              camp.id,
                                              e.target.checked
                                            )
                                          }
                                          className="sr-only peer"
                                        />
                                        <span
                                          aria-hidden="true"
                                          className={`w-11 h-6 rounded-full ${roleOpt.ringClass} peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 transition-colors duration-150 ${
                                            roleEnabled
                                              ? roleOpt.switchBgClass
                                              : 'bg-slate-300'
                                          }`}
                                        />
                                        <span
                                          aria-hidden="true"
                                          className={`absolute left-0.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-white shadow-xs transition-transform duration-150 ${
                                            roleEnabled
                                              ? 'translate-x-5'
                                              : 'translate-x-0'
                                          }`}
                                        />
                                      </label>
                                    </div>
                                    <span
                                      className={`text-[10px] font-bold ${
                                        roleEnabled
                                          ? 'text-emerald-700'
                                          : 'text-slate-400'
                                      }`}
                                    >
                                      {roleEnabled ? 'Visible' : 'Oculta'}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                            </div>

                            {/* Panel desplegable de Meses Extra de Proyección */}
                            {isMesesExpanded && (
                              <div className="mt-3 pt-3 border-t border-slate-200/80 bg-slate-50/70 rounded-2xl p-3.5 space-y-3">
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div>
                                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-800">
                                      Columnas adicionales de proyección — {camp.nombre}
                                    </h3>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                      Activa meses adicionales para proyectar metas aunque no exista evaluación. Los meses que ya tienen evaluación en la campaña permanecen bloqueados.
                                    </p>
                                  </div>
                                  {isLoadingCampMonths && (
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700">
                                      <RiLoader4Line className="animate-spin" />
                                      <span>Verificando evaluaciones...</span>
                                    </span>
                                  )}
                                </div>

                                <div
                                  role="group"
                                  aria-label={`Meses adicionales de proyección para ${camp.nombre}`}
                                  className="grid grid-cols-3 xsm:grid-cols-4 sm:grid-cols-6 lg:grid-cols-12 gap-2"
                                >
                                  {MESES_PROYECCION_CATALOGO.map((mes) => {
                                    const occupiedAcronym = occupiedMesMap.get(mes.mesIndex);
                                    const isOccupied = Boolean(occupiedAcronym);
                                    const isSelected = virtualMonths.includes(mes.mesIndex);

                                    return (
                                      <button
                                        key={`${camp.id}-mes-${mes.mesIndex}`}
                                        type="button"
                                        disabled={isOccupied || isSaving || isLoadingCampMonths}
                                        aria-pressed={!isOccupied ? isSelected : undefined}
                                        aria-label={
                                          isOccupied
                                            ? `${mes.largo} bloqueado (ya tiene evaluación ${occupiedAcronym} en esta campaña)`
                                            : `${isSelected ? 'Quitar' : 'Agregar'} mes ${mes.largo} a ${camp.nombre}`
                                        }
                                        title={
                                          isOccupied
                                            ? `${mes.largo} ya tiene evaluación (${occupiedAcronym}) en esta campaña`
                                            : isSelected
                                              ? `Quitar columna ${mes.largo}`
                                              : `Agregar columna ${mes.largo}`
                                        }
                                        onClick={() =>
                                          handleToggleVirtualMonthForCampana(camp.id, mes.mesIndex)
                                        }
                                        className={`min-h-[44px] px-2 py-1.5 rounded-xl border text-xs font-bold flex flex-col items-center justify-center gap-0.5 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-1 ${
                                          isOccupied
                                            ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                            : isSelected
                                              ? 'bg-teal-600 text-white border-teal-700 shadow-xs cursor-pointer hover:bg-teal-700'
                                              : 'bg-white text-slate-700 border-slate-200 hover:bg-teal-50 hover:border-teal-300 cursor-pointer'
                                        } disabled:opacity-75`}
                                      >
                                        <span>{mes.corto}</span>
                                        {isOccupied ? (
                                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-slate-400">
                                            <RiLockLine aria-hidden="true" className="w-2.5 h-2.5" />
                                            <span>{occupiedAcronym}</span>
                                          </span>
                                        ) : isSelected ? (
                                          <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-teal-50">
                                            <RiCheckLine aria-hidden="true" className="w-2.5 h-2.5" />
                                            <span>Activo</span>
                                          </span>
                                        ) : (
                                          <span className="text-[10px] font-medium text-slate-400">
                                            Libre
                                          </span>
                                        )}
                                      </button>
                                    );
                                  })}
                                </div>

                                {previewColumns.length > 0 && (
                                  <div className="pt-2 border-t border-slate-200/70 flex flex-wrap items-center gap-1.5 text-xs">
                                    <span className="font-bold text-slate-600 mr-1">
                                      Secuencia en matrices:
                                    </span>
                                    {previewColumns.map((col, idx) => {
                                      const meta = resolveHitoDisplayMeta(
                                        col,
                                        previewColumns,
                                        idx
                                      );
                                      return (
                                        <React.Fragment key={`prev-${camp.id}-${col.index}`}>
                                          {idx > 0 && (
                                            <span aria-hidden="true" className="text-slate-400">
                                              →
                                            </span>
                                          )}
                                          <span
                                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border font-bold ${
                                              col.isVirtual
                                                ? 'bg-teal-50 text-teal-800 border-teal-200'
                                                : 'bg-white text-slate-700 border-slate-200'
                                            }`}
                                          >
                                            <span>{meta.acronym}</span>
                                            {col.mesLabel && (
                                              <span className="text-[10px] font-semibold opacity-75">
                                                ({col.mesLabel})
                                              </span>
                                            )}
                                          </span>
                                        </React.Fragment>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      }
                    )}
                  </div>

                  {/* Pie informativo */}
                  <div className="px-4 py-2.5 bg-slate-50/80 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                    <span>
                      Mostrando <strong>{filteredCampanasVisibles.length}</strong> de{' '}
                      <strong>{campanas.length}</strong>{' '}
                      {campanas.length === 1 ? 'campaña' : 'campañas'} ·{' '}
                      <strong className="text-teal-700">{activeCount}</strong>{' '}
                      {activeCount === 1 ? 'visible' : 'visibles'} para {selectedRoleLabel}
                    </span>
                    {(searchCampanaVisible || filterVisibilidad !== 'todas') && (
                      <button
                        type="button"
                        onClick={() => {
                          setSearchCampanaVisible('');
                          setFilterVisibilidad('todas');
                        }}
                        className="font-semibold text-teal-700 hover:underline"
                      >
                        Ver todas
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* Configuración de Indicadores por Campaña (Director, Docente y Especialista) */}
        <section
          aria-label="Configuración de indicadores por campaña"
          className="px-4 sm:px-6 max-w-7xl mx-auto pb-12"
        >
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden">
            <div
              data-tour="tour-ge-cfg-indicadores"
              className="p-5 sm:p-6 border-b border-slate-100 bg-slate-50/70 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
            >
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
                  <RiListCheck2 className="text-2xl" />
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-800">
                    Indicadores por Campaña (Director, Docente y Especialista)
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Expande una campaña y filtra por área o rol para configurar y duplicar indicadores más rápido.
                  </p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                <div className="relative">
                  <RiSearchLine className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none" />
                  <input
                    type="text"
                    value={searchIndicador}
                    onChange={(e) => setSearchIndicador(e.target.value)}
                    placeholder="Buscar campaña, grado o categoría..."
                    aria-label="Buscar campaña, grado o categoría"
                    className="w-full sm:w-64 min-h-[38px] pl-9 pr-8 py-1.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  {searchIndicador && (
                    <button
                      type="button"
                      onClick={() => setSearchIndicador('')}
                      aria-label="Limpiar búsqueda de indicadores"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 rounded-lg text-slate-400 hover:text-slate-600"
                    >
                      <RiCloseLine className="text-sm" />
                    </button>
                  )}
                </div>
                <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100/80 p-1 text-xs font-semibold">
                  {(
                    [
                      { key: 'todas', label: `Todas (${indTotalCount})` },
                      { key: 'configuradas', label: `Configuradas (${indConfiguredTotal})` },
                      { key: 'pendientes', label: `Pendientes (${indPendingTotal})` },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setFilterEstado(tab.key)}
                      className={`px-2.5 py-1 rounded-lg transition-all ${
                        filterEstado === tab.key
                          ? 'bg-white text-indigo-700 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 sm:p-5 space-y-2.5">
              {loading ? (
                <div className="py-10 flex items-center justify-center gap-2 text-slate-500 text-sm">
                  <RiLoader4Line className="animate-spin text-lg text-indigo-600" />
                  <span>Cargando campañas configuradas...</span>
                </div>
              ) : filteredCampanasIndicadores.length === 0 ? (
                <div className="py-8 text-center text-sm text-slate-500 bg-slate-50 rounded-2xl border border-dashed border-slate-200">
                  {campanas.length === 0
                    ? 'No hay campañas registradas en Matriz de Resultados.'
                    : 'No se encontraron campañas con ese filtro.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-200 border border-slate-200 rounded-2xl overflow-hidden">
                  {filteredCampanasIndicadores.map(
                    ({
                      camp,
                      saved,
                      draft,
                      gradoCats,
                      uniqueCats,
                      configuredCount,
                      totalCount,
                      isDirty,
                    }) => {
                      const isExpanded = Boolean(expandedCampanas[camp.id]);

                      return (
                        <div key={`ind-${camp.id}`} className="bg-white">
                          <button
                            type="button"
                            aria-expanded={isExpanded}
                            onClick={() => toggleExpandCampana(camp.id)}
                            className="w-full px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-left hover:bg-slate-50/80 transition-colors"
                          >
                            <div className="flex items-center gap-2.5 min-w-0 flex-wrap">
                              <span className="text-sm font-bold text-slate-800">
                                {camp.nombre}
                              </span>
                              {camp.isDefault && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                  Principal
                                </span>
                              )}
                              {uniqueCats.map((cat) => {
                                const hasCat = Boolean(
                                  (() => {
                                    const sCat = resolveAreaIndicadoresRol(
                                      saved,
                                      cat.id,
                                      gradoCats
                                    );
                                    return (
                                      (sCat.director || '').trim() ||
                                      (sCat.docente || '').trim() ||
                                      (sCat.especialista || '').trim()
                                    );
                                  })()
                                );
                                return (
                                  <span
                                    key={`pill-${camp.id}-${cat.id}`}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold border ${
                                      hasCat
                                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                        : 'bg-slate-100 text-slate-500 border-slate-200'
                                    }`}
                                  >
                                    {hasCat && <RiCheckLine className="text-xs" />}
                                    {cat.nombre}
                                  </span>
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              {isDirty && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  Sin guardar
                                </span>
                              )}
                              <span
                                className={`px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
                                  configuredCount === totalCount
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : configuredCount > 0
                                      ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                      : 'bg-slate-100 text-slate-500 border-slate-200'
                                }`}
                              >
                                {configuredCount}/{totalCount} conf.
                              </span>
                              <RiArrowDownSLine
                                className={`text-lg text-slate-400 transition-transform duration-150 ${
                                  isExpanded ? 'rotate-180 text-indigo-600' : ''
                                }`}
                              />
                            </div>
                          </button>

                          {isExpanded && (() => {
                            const bulkPanel = getBulkPanelState(camp.id);
                            const selectedArea = campanaAreaFilter[camp.id] || 'all';
                            const selectedRoleView = campanaRoleView[camp.id] || 'todos';
                            const visibleAreas =
                              selectedArea === 'all'
                                ? uniqueCats
                                : uniqueCats.filter((cat) => cat.id === selectedArea);
                            const rolesToRender =
                              selectedRoleView === 'todos'
                                ? INDICADOR_ROLES
                                : INDICADOR_ROLES.filter((r) => r.key === selectedRoleView);

                            const dupPair = duplicatePairByCampana[camp.id] || {
                              source: 'director' as IndicadorRoleKey,
                              target: 'otros' as IndicadorRoleKey | 'otros',
                            };

                            const hasSourceTextInScope =
                              uniqueCats.length > 0
                                ? visibleAreas.some((cat) =>
                                    Boolean(
                                      (
                                        resolveAreaIndicadoresRol(
                                          draft,
                                          cat.id,
                                          gradoCats
                                        )[dupPair.source] || ''
                                      ).trim()
                                    )
                                  )
                                : Boolean((draft[dupPair.source] || '').trim());

                            const bulkTargetCount = uniqueCats.filter(
                              (cat) =>
                                bulkPanel.catFilter === 'all' ||
                                cat.id === bulkPanel.catFilter
                            ).length;
                            const bulkSelectedRolesCount = INDICADOR_ROLES.filter(
                              (r) => bulkPanel.roles[r.key]
                            ).length;

                            return (
                            <div className="px-4 pb-4 pt-3 bg-slate-50/70 border-t border-slate-100 space-y-3">
                              {/* Barra 1: Organización interna por Área y Rol */}
                              <div className="p-3 rounded-xl border border-slate-200/80 bg-white flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
                                {uniqueCats.length > 1 ? (
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="text-xs font-bold text-slate-500 mr-1">
                                      Área:
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setCampanaAreaFilter((prev) => ({
                                          ...prev,
                                          [camp.id]: 'all',
                                        }))
                                      }
                                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                                        selectedArea === 'all'
                                          ? 'bg-indigo-600 text-white shadow-xs'
                                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                                      }`}
                                    >
                                      Todas ({uniqueCats.length})
                                    </button>
                                    {uniqueCats.map((cat) => (
                                      <button
                                        key={`area-tab-${camp.id}-${cat.id}`}
                                        type="button"
                                        onClick={() =>
                                          setCampanaAreaFilter((prev) => ({
                                            ...prev,
                                            [camp.id]: cat.id,
                                          }))
                                        }
                                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-all ${
                                          selectedArea === cat.id
                                            ? 'bg-indigo-600 text-white shadow-xs'
                                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                                        }`}
                                      >
                                        {cat.nombre}
                                      </button>
                                    ))}
                                  </div>
                                ) : (
                                  <span className="text-xs font-semibold text-slate-500">
                                    Vista de edición por rol
                                  </span>
                                )}

                                <div
                                  role="group"
                                  aria-label={`Filtrar roles visibles en ${camp.nombre}`}
                                  className="inline-flex flex-wrap rounded-xl border border-slate-200 bg-slate-100/80 p-1 text-xs font-semibold"
                                >
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCampanaRoleView((prev) => ({
                                        ...prev,
                                        [camp.id]: 'todos',
                                      }))
                                    }
                                    className={`px-2.5 py-1 rounded-lg transition-all ${
                                      selectedRoleView === 'todos'
                                        ? 'bg-white text-slate-900 shadow-xs'
                                        : 'text-slate-600 hover:text-slate-900'
                                    }`}
                                  >
                                    Todos los roles (3)
                                  </button>
                                  {INDICADOR_ROLES.map((r) => (
                                    <button
                                      key={`role-tab-${camp.id}-${r.key}`}
                                      type="button"
                                      onClick={() =>
                                        setCampanaRoleView((prev) => ({
                                          ...prev,
                                          [camp.id]: r.key,
                                        }))
                                      }
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg transition-all ${
                                        selectedRoleView === r.key
                                          ? 'bg-white text-slate-900 shadow-xs'
                                          : 'text-slate-600 hover:text-slate-900'
                                      }`}
                                    >
                                      <span className={`w-2 h-2 rounded-full ${r.dotClass}`} />
                                      <span>Solo {r.label}</span>
                                    </button>
                                  ))}
                                </div>
                              </div>

                              {/* Barra 2: Duplicación entre roles + Aplicación masiva */}
                              <div className="p-3 rounded-xl border border-indigo-200/80 bg-white space-y-3">
                                <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-2.5">
                                  <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-bold text-slate-700">
                                      Duplicar indicadores:
                                    </span>
                                    <select
                                      aria-label={`Rol origen para duplicar en ${camp.nombre}`}
                                      value={dupPair.source}
                                      onChange={(e) => {
                                        const nextSource = e.target.value as IndicadorRoleKey;
                                        setDuplicatePairByCampana((prev) => ({
                                          ...prev,
                                          [camp.id]: {
                                            source: nextSource,
                                            target:
                                              dupPair.target === nextSource
                                                ? 'otros'
                                                : dupPair.target,
                                          },
                                        }));
                                      }}
                                      className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                      {INDICADOR_ROLES.map((r) => (
                                        <option key={`src-${r.key}`} value={r.key}>
                                          Desde {r.label}
                                        </option>
                                      ))}
                                    </select>
                                    <span className="text-xs text-slate-400 font-bold">→</span>
                                    <select
                                      aria-label={`Rol destino para duplicar en ${camp.nombre}`}
                                      value={dupPair.target}
                                      onChange={(e) =>
                                        setDuplicatePairByCampana((prev) => ({
                                          ...prev,
                                          [camp.id]: {
                                            source: dupPair.source,
                                            target: e.target.value as IndicadorRoleKey | 'otros',
                                          },
                                        }))
                                      }
                                      className="min-h-[34px] px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                    >
                                      <option value="otros">Hacia los otros 2 roles</option>
                                      {INDICADOR_ROLES.filter((r) => r.key !== dupPair.source).map(
                                        (r) => (
                                          <option key={`dst-${r.key}`} value={r.key}>
                                            Hacia {r.label}
                                          </option>
                                        )
                                      )}
                                    </select>
                                    <button
                                      type="button"
                                      disabled={!hasSourceTextInScope || isSaving}
                                      onClick={() =>
                                        handleDuplicateRolesAcrossRows(
                                          camp.id,
                                          visibleAreas,
                                          gradoCats,
                                          dupPair.source,
                                          dupPair.target,
                                          uniqueCats.length > 0
                                        )
                                      }
                                      className="min-h-[34px] px-3 py-1 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 disabled:opacity-45 disabled:cursor-not-allowed"
                                    >
                                      <RiFileCopyLine className="text-sm" />
                                      <span>Duplicar en vista</span>
                                    </button>
                                  </div>

                                  {uniqueCats.length > 1 && (
                                    <button
                                      type="button"
                                      aria-expanded={bulkPanel.open}
                                      onClick={() =>
                                        updateBulkPanelState(camp.id, {
                                          open: !bulkPanel.open,
                                          catFilter:
                                            selectedArea !== 'all' ? selectedArea : bulkPanel.catFilter,
                                        })
                                      }
                                      className={`min-h-[34px] px-3 py-1 rounded-lg border text-xs font-semibold transition-colors inline-flex items-center gap-1.5 self-start xl:self-auto ${
                                        bulkPanel.open
                                          ? 'border-indigo-600 bg-indigo-600 text-white'
                                          : 'border-slate-300 bg-white hover:bg-slate-50 text-slate-700'
                                      }`}
                                    >
                                      <RiStackLine className="text-sm" />
                                      <span>Aplicar mismo indicador a varias áreas</span>
                                    </button>
                                  )}
                                </div>

                                {uniqueCats.length > 1 && bulkPanel.open && (
                                  <div className="pt-3 border-t border-slate-100 space-y-3">
                                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                                      <div>
                                        <label
                                          htmlFor={`bulk-cat-${camp.id}`}
                                          className="block text-xs font-bold text-slate-600 mb-1"
                                        >
                                          Áreas destino:
                                        </label>
                                        <select
                                          id={`bulk-cat-${camp.id}`}
                                          value={bulkPanel.catFilter}
                                          onChange={(e) =>
                                            updateBulkPanelState(camp.id, {
                                              catFilter: e.target.value,
                                            })
                                          }
                                          className="w-full min-h-[38px] px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs text-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                                        >
                                          <option value="all">
                                            Todas las áreas ({uniqueCats.length})
                                          </option>
                                          {uniqueCats.map((cat) => (
                                            <option key={cat.id} value={cat.id}>
                                              {cat.nombre}
                                            </option>
                                          ))}
                                        </select>
                                      </div>

                                      <div>
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                          <span className="block text-xs font-bold text-slate-600">
                                            Roles a aplicar:
                                          </span>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              updateBulkPanelState(camp.id, {
                                                roles: {
                                                  director: true,
                                                  docente: true,
                                                  especialista: true,
                                                },
                                              })
                                            }
                                            className="text-xs font-semibold text-indigo-600 hover:underline"
                                          >
                                            Marcar los 3 roles
                                          </button>
                                        </div>
                                        <div
                                          role="group"
                                          aria-label={`Roles para aplicación masiva en ${camp.nombre}`}
                                          className="flex flex-wrap gap-2"
                                        >
                                          {INDICADOR_ROLES.map((r) => {
                                            const checked = Boolean(bulkPanel.roles[r.key]);
                                            return (
                                              <label
                                                key={`bulk-role-${camp.id}-${r.key}`}
                                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition-colors ${
                                                  checked
                                                    ? r.badgeClass
                                                    : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100'
                                                }`}
                                              >
                                                <input
                                                  type="checkbox"
                                                  checked={checked}
                                                  onChange={(e) =>
                                                    updateBulkPanelState(camp.id, {
                                                      roles: {
                                                        ...bulkPanel.roles,
                                                        [r.key]: e.target.checked,
                                                      },
                                                    })
                                                  }
                                                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                                />
                                                <span>{r.label}</span>
                                              </label>
                                            );
                                          })}
                                        </div>
                                      </div>
                                    </div>

                                    <div>
                                      <label
                                        htmlFor={`bulk-text-${camp.id}`}
                                        className="block text-xs font-bold text-slate-600 mb-1"
                                      >
                                        Texto del indicador común:
                                      </label>
                                      <textarea
                                        id={`bulk-text-${camp.id}`}
                                        rows={2}
                                        value={bulkPanel.texto}
                                        onChange={(e) =>
                                          updateBulkPanelState(camp.id, {
                                            texto: e.target.value,
                                          })
                                        }
                                        placeholder="Escribe el indicador que se repetirá en los grados y roles seleccionados..."
                                        className="w-full p-2.5 rounded-lg border border-slate-200 bg-slate-50/40 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:bg-white resize-y"
                                      />
                                    </div>

                                    <div className="flex flex-wrap items-center justify-end gap-2">
                                      <button
                                        type="button"
                                        onClick={() =>
                                          updateBulkPanelState(camp.id, { open: false })
                                        }
                                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                                      >
                                        Cerrar
                                      </button>
                                      <button
                                        type="button"
                                        disabled={
                                          !bulkPanel.texto.trim() ||
                                          bulkTargetCount === 0 ||
                                          bulkSelectedRolesCount === 0
                                        }
                                        onClick={() =>
                                          handleApplyBulkIndicador(camp.id, uniqueCats, gradoCats)
                                        }
                                        className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold inline-flex items-center gap-1.5"
                                      >
                                        <RiStackLine className="text-sm" />
                                        <span>
                                          Aplicar a {bulkTargetCount}{' '}
                                          {bulkTargetCount === 1 ? 'área' : 'áreas'}
                                        </span>
                                      </button>
                                    </div>
                                  </div>
                                )}
                              </div>

                              {/* Matriz tabular de áreas x roles (1 indicador por área) */}
                              {uniqueCats.length > 0 ? (
                                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                                  <div className="overflow-auto max-h-[560px]">
                                    <table
                                      className={`w-full border-collapse text-left ${
                                        rolesToRender.length === 1 ? 'min-w-full' : 'min-w-[920px]'
                                      }`}
                                    >
                                      <thead className="sticky top-0 z-20 border-b border-slate-200 shadow-[0_1px_0_0_#e2e8f0]">
                                        <tr>
                                          <th
                                            scope="col"
                                            className="sticky left-0 z-30 bg-slate-100 w-[195px] min-w-[195px] px-3.5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-slate-600 border-r border-slate-200"
                                          >
                                            Área
                                          </th>
                                          {rolesToRender.map((roleCfg) => {
                                            const headerBg =
                                              roleCfg.key === 'director'
                                                ? 'bg-blue-50 text-blue-800'
                                                : roleCfg.key === 'docente'
                                                  ? 'bg-indigo-50 text-indigo-800'
                                                  : 'bg-emerald-50 text-emerald-800';
                                            return (
                                              <th
                                                key={`th-role-${camp.id}-${roleCfg.key}`}
                                                scope="col"
                                                className={`px-3 py-2.5 text-xs font-extrabold uppercase tracking-wider border-r last:border-r-0 border-slate-200 ${headerBg} ${
                                                  rolesToRender.length === 1
                                                    ? ''
                                                    : 'w-1/3 min-w-[240px]'
                                                }`}
                                              >
                                                <span className="inline-flex items-center gap-1.5">
                                                  <span
                                                    className={`w-2 h-2 rounded-full ${roleCfg.dotClass}`}
                                                  />
                                                  <span>{roleCfg.label}</span>
                                                </span>
                                              </th>
                                            );
                                          })}
                                        </tr>
                                      </thead>
                                      <tbody className="divide-y divide-slate-200 text-xs">
                                        {visibleAreas.map((cat) => {
                                          const catDraft = resolveAreaIndicadoresRol(
                                            draft,
                                            cat.id,
                                            gradoCats
                                          );
                                          const gradosInArea = Array.from(
                                            new Set(
                                              gradoCats
                                                .filter((gc) => (gc.catId || 'general') === cat.id)
                                                .map((gc) => gc.gradoLabel)
                                            )
                                          );
                                          const rowCopySource =
                                            (catDraft.director || '').trim() ||
                                            (catDraft.especialista || '').trim() ||
                                            (catDraft.docente || '').trim();

                                          return (
                                            <tr
                                              key={`ind-cat-${camp.id}-${cat.id}`}
                                              className="align-top hover:bg-slate-50/40"
                                            >
                                              <td className="sticky left-0 z-10 bg-white align-top p-3 border-r border-slate-200 w-[195px] min-w-[195px] shadow-[inset_-1px_0_0_0_#e2e8f0]">
                                                <div className="flex flex-col items-start gap-1.5">
                                                  <span className="text-xs font-extrabold uppercase tracking-wide text-slate-900 leading-snug">
                                                    {cat.nombre}
                                                  </span>
                                                  {gradosInArea.length > 0 && (
                                                    <span className="text-[11px] font-medium text-slate-500">
                                                      Grados: {gradosInArea.join(', ')}
                                                    </span>
                                                  )}
                                                  {uniqueCats.length > 1 && rowCopySource && (
                                                    <button
                                                      type="button"
                                                      onClick={() =>
                                                        updateBulkPanelState(camp.id, {
                                                          open: true,
                                                          texto: rowCopySource,
                                                          catFilter: cat.id,
                                                        })
                                                      }
                                                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 hover:underline mt-0.5"
                                                      title="Usar este indicador para replicarlo a otras áreas"
                                                    >
                                                      <RiStackLine className="text-xs" />
                                                      <span>Replicar a otras áreas</span>
                                                    </button>
                                                  )}
                                                </div>
                                              </td>

                                              {rolesToRender.map((roleCfg) => {
                                                const fieldVal = catDraft[roleCfg.key] || '';
                                                const copyCandidate = INDICADOR_ROLES.find(
                                                  (other) =>
                                                    other.key !== roleCfg.key &&
                                                    (catDraft[other.key] || '').trim() !== '' &&
                                                    (catDraft[other.key] || '') !== fieldVal
                                                );
                                                return (
                                                  <td
                                                    key={`field-${camp.id}-${cat.id}-${roleCfg.key}`}
                                                    className="p-2.5 align-top border-r last:border-r-0 border-slate-200 bg-white focus-within:bg-slate-50/50"
                                                  >
                                                    <textarea
                                                      id={`ind-${roleCfg.key}-${camp.id}-${cat.id}`}
                                                      aria-label={`${roleCfg.label} (${cat.nombre})`}
                                                      rows={rolesToRender.length === 1 ? 3 : 4}
                                                      value={fieldVal}
                                                      onChange={(e) =>
                                                        handleDraftChange(
                                                          camp.id,
                                                          roleCfg.key,
                                                          e.target.value,
                                                          cat.id,
                                                          gradoCats
                                                        )
                                                      }
                                                      placeholder={`Indicador ${roleCfg.label} (${cat.nombre})...`}
                                                      className={`w-full min-h-[96px] p-2 rounded-lg border border-slate-200/90 bg-slate-50/30 text-xs text-slate-700 leading-relaxed placeholder-slate-400 focus:outline-none focus:ring-2 ${roleCfg.focusClass} focus:bg-white resize-y`}
                                                    />
                                                    {copyCandidate && (
                                                      <div className="mt-1.5 flex justify-end">
                                                        <button
                                                          type="button"
                                                          onClick={() =>
                                                            handleCopyRowToOtherRole(
                                                              camp.id,
                                                              copyCandidate.key,
                                                              roleCfg.key,
                                                              cat.id,
                                                              gradoCats
                                                            )
                                                          }
                                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 text-slate-600 text-xs font-semibold transition-colors"
                                                        >
                                                          <RiFileCopyLine className="text-xs" />
                                                          <span>Copiar de {copyCandidate.label}</span>
                                                        </button>
                                                      </div>
                                                    )}
                                                  </td>
                                                );
                                              })}
                                            </tr>
                                          );
                                        })}
                                      </tbody>
                                    </table>
                                  </div>
                                </div>
                              ) : (
                                <div
                                  className={`p-3 rounded-xl border border-slate-200/80 bg-white grid grid-cols-1 gap-3 ${
                                    rolesToRender.length === 1 ? '' : 'lg:grid-cols-3'
                                  }`}
                                >
                                  {rolesToRender.map((roleCfg) => {
                                    const fieldVal = draft[roleCfg.key] || '';
                                    const copyCandidate = INDICADOR_ROLES.find(
                                      (other) =>
                                        other.key !== roleCfg.key &&
                                        (draft[other.key] || '').trim() !== '' &&
                                        (draft[other.key] || '') !== fieldVal
                                    );
                                    return (
                                      <div key={`field-gen-${camp.id}-${roleCfg.key}`}>
                                        <div className="flex items-center justify-between gap-2 mb-1">
                                          <label
                                            htmlFor={`ind-${roleCfg.key}-${camp.id}`}
                                            className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700"
                                          >
                                            <span
                                              className={`w-2 h-2 rounded-full ${roleCfg.dotClass}`}
                                            />
                                            <span>Indicador para {roleCfg.label}</span>
                                          </label>
                                          {copyCandidate && (
                                            <button
                                              type="button"
                                              onClick={() =>
                                                handleCopyRowToOtherRole(
                                                  camp.id,
                                                  copyCandidate.key,
                                                  roleCfg.key
                                                )
                                              }
                                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-200 bg-slate-50 hover:bg-indigo-50 hover:border-indigo-200 hover:text-indigo-700 text-slate-600 text-xs font-semibold transition-colors shrink-0"
                                            >
                                              <RiFileCopyLine className="text-xs" />
                                              <span>Copiar de {copyCandidate.label}</span>
                                            </button>
                                          )}
                                        </div>
                                        <textarea
                                          id={`ind-${roleCfg.key}-${camp.id}`}
                                          rows={2}
                                          value={fieldVal}
                                          onChange={(e) =>
                                            handleDraftChange(
                                              camp.id,
                                              roleCfg.key,
                                              e.target.value
                                            )
                                          }
                                          placeholder={`Indicador para ${roleCfg.label}...`}
                                          className={`w-full p-2 rounded-lg border border-slate-200 bg-slate-50/40 text-xs text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 ${roleCfg.focusClass} focus:bg-white resize-y`}
                                        />
                                      </div>
                                    );
                                  })}
                                </div>
                              )}

                              {/* Barra inferior de guardado y descarte */}
                              <div className="pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3">
                                <span className="text-xs text-slate-500">
                                  {isDirty ? (
                                    <strong className="text-amber-700">
                                      Hay cambios pendientes por guardar en esta campaña.
                                    </strong>
                                  ) : (
                                    'Todos los cambios de esta campaña están guardados.'
                                  )}
                                </span>
                                <div className="flex flex-wrap items-center gap-2">
                                  {isDirty && (
                                    <button
                                      type="button"
                                      disabled={isSaving}
                                      onClick={() => handleResetCampanaDraft(camp.id)}
                                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors disabled:opacity-50"
                                    >
                                      Descartar cambios
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={!isDirty || isSaving}
                                    onClick={() => saveIndicadoresCampana(camp.id, draft)}
                                    className="min-h-[38px] px-4 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition-all inline-flex items-center gap-1.5 shadow-xs"
                                  >
                                    {isSaving ? (
                                      <RiLoader4Line className="animate-spin text-sm" />
                                    ) : (
                                      <RiSave2Line className="text-sm" />
                                    )}
                                    <span>Guardar Indicadores</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                            );
                          })()}
                        </div>
                      );
                    }
                  )}
                </div>
              )}
            </div>
          </div>
        </section>
          </div>
        )}
      </div>

      <GestionEstrategicaSpotlightTour
        isOpen={isDrepTourOpen}
        onClose={() => setIsDrepTourOpen(false)}
        role="admin"
        mode="continuo"
        initialStepId={drepTourInitialStepId}
        onTabChange={setActiveAdminTab}
        canEditHeroTitle={matrizTourContext.canEditHeroTitle}
        hasSaveControls={matrizTourContext.hasSaveControls}
        hasHistorialBtn={matrizTourContext.hasHistorialBtn}
      />
    </>
  );
};
