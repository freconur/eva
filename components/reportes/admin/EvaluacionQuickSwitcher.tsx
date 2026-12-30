import React, { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { useRouter } from 'next/router';
import {
  RiSearchLine,
  RiArrowLeftSLine,
  RiArrowRightSLine,
  RiCloseLine,
  RiCheckLine,
  RiCalendarLine,
  RiSwapLine,
  RiLoader4Line,
  RiFilterOffLine,
  RiGlobalLine,
  RiMapPin2Line,
  RiBarChartBoxLine,
  RiTableLine,
} from 'react-icons/ri';
import { Evaluaciones } from '@/features/types/types';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { useAgregarEvaluaciones } from '@/features/hooks/useAgregarEvaluaciones';
import {
  readEvaluacionesCache,
  readSharedEvaluacionesFilters,
  writeSharedEvaluacionesFilters,
} from '@/features/utils/evaluacionesCache';
import {
  matchesEvaluationSearch,
  calculateEvaluationRelevance,
  normalizeSearchText,
} from '@/features/utils/searchEvaluaciones';
import { getGradoTexto, regionTexto, tieneAccesoPorUgel } from '@/fuctions/regiones';
import { categoriaTransform, getNivelFromGrado } from '@/fuctions/categorias';
import { getMonthName } from '@/fuctions/dates';
import { isAdminAuditSession } from '@/features/utils/adminAuditSession';

export interface EvaluacionQuickSwitcherProps {
  currentEvaluacion?: Evaluaciones;
  variant?: 'glass' | 'light';
  /** Si true, escucha el atajo global Ctrl+K / Cmd+K y renderiza el modal */
  enableGlobalShortcut?: boolean;
  /** Estado controlado externo opcional para compartir un solo modal entre Banner y Header */
  isOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Variables CSS de la paleta monocromática activa para el portal en document.body */
  paletteCssVars?: React.CSSProperties;
}

const getNivelLabel = (gradoNum?: number): string => {
  const nivel = getNivelFromGrado(gradoNum ?? 1);
  if (nivel === 0) return 'Inicial';
  if (nivel === 1) return 'Primaria';
  if (nivel === 2) return 'Secundaria';
  return 'Otro';
};

const HighlightedEvalName: React.FC<{ text: string; query: string }> = ({ text, query }) => {
  if (!query.trim()) return <>{text}</>;
  const tokens = normalizeSearchText(query).split(/\s+/).filter((t) => t.length >= 2);
  if (tokens.length === 0) return <>{text}</>;

  const normText = normalizeSearchText(text);
  const ranges: Array<[number, number]> = [];

  for (const token of tokens) {
    let idx = normText.indexOf(token);
    while (idx !== -1) {
      ranges.push([idx, idx + token.length]);
      idx = normText.indexOf(token, idx + token.length);
    }
  }

  if (ranges.length === 0) return <>{text}</>;

  ranges.sort((a, b) => a[0] - b[0]);
  const merged: Array<[number, number]> = [];
  for (const [start, end] of ranges) {
    if (merged.length === 0 || start > merged[merged.length - 1][1]) {
      merged.push([start, end]);
    } else {
      merged[merged.length - 1][1] = Math.max(merged[merged.length - 1][1], end);
    }
  }

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  merged.forEach(([start, end], i) => {
    if (start > cursor) {
      parts.push(<React.Fragment key={`t-${i}`}>{text.slice(cursor, start)}</React.Fragment>);
    }
    parts.push(
      <mark
        key={`m-${i}`}
        className="bg-[var(--eva-100,#dbeafe)] text-[var(--eva-900,#1e3a8a)] font-bold rounded-[3px] px-0.5 border-b-2 border-[var(--eva-600,#2563eb)]"
      >
        {text.slice(start, end)}
      </mark>
    );
    cursor = end;
  });
  if (cursor < text.length) {
    parts.push(<React.Fragment key="t-end">{text.slice(cursor)}</React.Fragment>);
  }

  return <>{parts}</>;
};

const EvaluacionQuickSwitcher: React.FC<EvaluacionQuickSwitcherProps> = ({
  currentEvaluacion,
  variant = 'glass',
  enableGlobalShortcut = true,
  isOpen: controlledOpen,
  onOpenChange,
  paletteCssVars,
}) => {
  const router = useRouter();
  const {
    evaluaciones: contextEvaluaciones = [],
    currentUserData,
    categorias = [],
  } = useGlobalContext();
  const { getEvaluacionesWithSentinel, getCategories } = useAgregarEvaluaciones();

  const [internalOpen, setInternalOpen] = useState(false);
  const isModalOpen = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setModalOpen = useCallback(
    (next: boolean) => {
      if (onOpenChange) {
        onOpenChange(next);
      } else {
        setInternalOpen(next);
      }
    },
    [onOpenChange]
  );

  const [cachedEvaluaciones, setCachedEvaluaciones] = useState<Evaluaciones[]>([]);
  const [loadingList, setLoadingList] = useState(false);
  const [filtersHydrated, setFiltersHydrated] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState<string>('all');
  const [selectedNivel, setSelectedNivel] = useState<string>('all');
  const [selectedGrado, setSelectedGrado] = useState<string>('all');
  const [selectedCategoria, setSelectedCategoria] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');
  const [highlightedIndex, setHighlightedIndex] = useState<number>(0);
  const [mounted, setMounted] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const fetchedOnceRef = useRef(false);

  useEffect(() => {
    setMounted(true);
    const saved = readSharedEvaluacionesFilters();
    if (saved) {
      setSelectedYear(saved.year);
      setSelectedNivel(saved.nivel);
      setSelectedGrado(saved.grado);
      setSelectedCategoria(saved.categoria);
      setSelectedMonth(saved.month);
      setSearchQuery(saved.search);
    } else if (currentEvaluacion?.añoDelExamen) {
      setSelectedYear(String(currentEvaluacion.añoDelExamen));
    }
    setFiltersHydrated(true);
  }, []);

  // Persistir cambios de filtros del modal en localStorage compartido
  useEffect(() => {
    if (!filtersHydrated) return;
    writeSharedEvaluacionesFilters({
      year: selectedYear,
      nivel: selectedNivel,
      grado: selectedGrado,
      categoria: selectedCategoria,
      month: selectedMonth,
      search: searchQuery,
    });
  }, [
    filtersHydrated,
    selectedYear,
    selectedNivel,
    selectedGrado,
    selectedCategoria,
    selectedMonth,
    searchQuery,
  ]);

  // 1. Leer caché local instantánea si el contexto todavía está vacío
  useEffect(() => {
    if (contextEvaluaciones.length > 0) return;
    const { evaluaciones: localCached } = readEvaluacionesCache();
    if (localCached && localCached.length > 0) {
      setCachedEvaluaciones(localCached);
    }
  }, [contextEvaluaciones.length]);

  const rawEvaluaciones = useMemo(() => {
    return contextEvaluaciones.length > 0 ? contextEvaluaciones : cachedEvaluaciones;
  }, [contextEvaluaciones, cachedEvaluaciones]);

  // 2. Carga diferida solo si no hay evaluaciones en contexto ni en localStorage
  const ensureEvaluacionesLoaded = useCallback(async () => {
    if (rawEvaluaciones.length > 0 || fetchedOnceRef.current) return;
    fetchedOnceRef.current = true;
    setLoadingList(true);
    try {
      await Promise.all([
        getEvaluacionesWithSentinel(),
        categorias.length === 0 ? getCategories() : Promise.resolve(),
      ]);
    } catch (err) {
      console.error('Error cargando evaluaciones para selector rápido:', err);
    } finally {
      setLoadingList(false);
    }
  }, [rawEvaluaciones.length, getEvaluacionesWithSentinel, categorias.length, getCategories]);

  useEffect(() => {
    if (!isModalOpen) return;
    if (rawEvaluaciones.length === 0) {
      ensureEvaluacionesLoaded();
    } else if (categorias.length === 0) {
      getCategories();
    }
  }, [isModalOpen, rawEvaluaciones.length, categorias.length, ensureEvaluacionesLoaded, getCategories]);

  // 3. Filtrar evaluaciones estrictamente por permisos del rol actual
  const accessibleEvaluaciones = useMemo(() => {
    const rol = Number(currentUserData?.rol ?? (currentUserData as any)?.perfil?.rol);
    const dni = String(currentUserData?.dni || '');
    const isAuditing = isAdminAuditSession();
    const isAdmin = isAuditing || rol === 4;

    let allowedNiveles: number[] | null = null;
    if (!isAdmin && (rol === 1 || rol === 5)) {
      const rawNiveles = currentUserData?.nivelDeInstitucion;
      if (rawNiveles !== null && rawNiveles !== undefined) {
        const arr = Array.isArray(rawNiveles) ? rawNiveles : [rawNiveles];
        const parsed = arr.map((n) => Number(n)).filter((n) => !isNaN(n));
        if (parsed.length > 0) {
          allowedNiveles = parsed;
        }
      }
    }

    return rawEvaluaciones.filter((eva) => {
      if (!eva?.id) return false;
      if (eva.tipoDeEvaluacion && String(eva.tipoDeEvaluacion) !== '1') return false;

      if (isAdmin) return true;

      if (allowedNiveles && eva.grado !== undefined) {
        const nivel = getNivelFromGrado(Number(eva.grado));
        if (!allowedNiveles.includes(nivel)) return false;
      }

      if (rol === 5) {
        return Boolean(eva.usuariosConPermisos?.includes(dni));
      }

      if (rol === 1) {
        if (!tieneAccesoPorUgel(eva, currentUserData?.region)) return false;
        return Boolean(eva.usuariosConPermisosUgel?.includes(dni));
      }

      return false;
    });
  }, [rawEvaluaciones, currentUserData]);

  // Orden base consistente: Año desc, Nivel asc, Grado asc, Mes asc, Nombre asc
  const sortedAccessibleEvaluaciones = useMemo(() => {
    return [...accessibleEvaluaciones].sort((a, b) => {
      const yearA = Number(a.añoDelExamen || 0);
      const yearB = Number(b.añoDelExamen || 0);
      if (yearA !== yearB) return yearB - yearA;

      const nivelA = getNivelFromGrado(Number(a.grado ?? 1));
      const nivelB = getNivelFromGrado(Number(b.grado ?? 1));
      if (nivelA !== nivelB) return nivelA - nivelB;

      const gradoA = Number(a.grado ?? 0);
      const gradoB = Number(b.grado ?? 0);
      if (gradoA !== gradoB) return gradoA - gradoB;

      const mesA = Number(a.mesDelExamen ?? 0);
      const mesB = Number(b.mesDelExamen ?? 0);
      if (mesA !== mesB) return mesA - mesB;

      return (a.nombre || '').localeCompare(b.nombre || '', 'es');
    });
  }, [accessibleEvaluaciones]);

  // 4. Secuencia inteligente para botones Anterior / Siguiente
  const { prevEvaluacion, nextEvaluacion, sequencePosition, sequenceTotal } = useMemo(() => {
    if (!currentEvaluacion?.id || sortedAccessibleEvaluaciones.length <= 1) {
      return {
        prevEvaluacion: null as Evaluaciones | null,
        nextEvaluacion: null as Evaluaciones | null,
        sequencePosition: 0,
        sequenceTotal: 0,
      };
    }

    const currentYearVal = currentEvaluacion.añoDelExamen;
    const currentCatVal = currentEvaluacion.categoria;

    let pool = sortedAccessibleEvaluaciones.filter((e) => {
      const sameYear = !currentYearVal || e.añoDelExamen === currentYearVal;
      const sameCat =
        currentCatVal === undefined ||
        currentCatVal === null ||
        Number(e.categoria) === Number(currentCatVal);
      return sameYear && sameCat;
    });

    if (pool.length <= 1 && currentYearVal) {
      pool = sortedAccessibleEvaluaciones.filter((e) => e.añoDelExamen === currentYearVal);
    }

    if (pool.length <= 1) {
      pool = sortedAccessibleEvaluaciones;
    }

    const idx = pool.findIndex((e) => e.id === currentEvaluacion.id);
    if (idx === -1) {
      return {
        prevEvaluacion: null,
        nextEvaluacion: null,
        sequencePosition: 0,
        sequenceTotal: pool.length,
      };
    }

    return {
      prevEvaluacion: idx > 0 ? pool[idx - 1] : null,
      nextEvaluacion: idx < pool.length - 1 ? pool[idx + 1] : null,
      sequencePosition: idx + 1,
      sequenceTotal: pool.length,
    };
  }, [currentEvaluacion, sortedAccessibleEvaluaciones]);

  // 5. Opciones dinámicas de filtros dentro del modal (estilo /admin/evaluaciones)
  const availableYears = useMemo(() => {
    const set = new Set<string>();
    sortedAccessibleEvaluaciones.forEach((e) => {
      if (e.añoDelExamen) set.add(String(e.añoDelExamen));
    });
    return Array.from(set).sort((a, b) => Number(b) - Number(a));
  }, [sortedAccessibleEvaluaciones]);

  const availableGrados = useMemo(() => {
    const map = new Map<number, string>();
    sortedAccessibleEvaluaciones.forEach((e) => {
      if (e.grado === undefined || e.grado === null) return;
      const g = Number(e.grado);
      if (selectedNivel !== 'all' && String(getNivelFromGrado(g)) !== selectedNivel) return;
      if (!map.has(g)) {
        map.set(g, getGradoTexto(g) || `Grado ${g}`);
      }
    });
    return Array.from(map.entries())
      .sort((a, b) => {
        const na = getNivelFromGrado(a[0]);
        const nb = getNivelFromGrado(b[0]);
        if (na !== nb) return na - nb;
        return a[0] - b[0];
      })
      .map(([id, label]) => ({ id: String(id), label }));
  }, [sortedAccessibleEvaluaciones, selectedNivel]);

  const availableCategories = useMemo(() => {
    const map = new Map<string, string>();
    sortedAccessibleEvaluaciones.forEach((e) => {
      if (e.categoria !== undefined && e.categoria !== null && String(e.categoria).trim() !== '') {
        const id = String(e.categoria);
        if (!map.has(id)) {
          const label = categoriaTransform(Number(e.categoria), categorias);
          map.set(id, label !== '-' ? label : `Categoría ${id}`);
        }
      }
    });
    return Array.from(map.entries()).map(([id, label]) => ({ id, label }));
  }, [sortedAccessibleEvaluaciones, categorias]);

  const availableMonths = useMemo(() => {
    const set = new Set<number>();
    sortedAccessibleEvaluaciones.forEach((e) => {
      if (
        e.mesDelExamen !== undefined &&
        e.mesDelExamen !== null &&
        String(e.mesDelExamen).trim() !== ''
      ) {
        const m = Number(e.mesDelExamen);
        if (!isNaN(m) && m >= 0 && m <= 11) set.add(m);
      }
    });
    return Array.from(set)
      .sort((a, b) => a - b)
      .map((m) => ({ id: String(m), label: getMonthName(m) }));
  }, [sortedAccessibleEvaluaciones]);

  // Si cambia el nivel y el grado seleccionado ya no pertenece a ese nivel, resetear grado
  // (solo cuando ya hay evaluaciones cargadas para no borrar el filtro restaurado antes de cargar)
  useEffect(() => {
    if (sortedAccessibleEvaluaciones.length === 0) return;
    if (selectedGrado !== 'all' && !availableGrados.some((g) => g.id === selectedGrado)) {
      setSelectedGrado('all');
    }
  }, [selectedNivel, availableGrados, selectedGrado, sortedAccessibleEvaluaciones.length]);

  // 6. Lista filtrada y ordenada para la tabla
  const filteredEvaluaciones = useMemo(() => {
    const q = searchQuery.trim();
    const list = sortedAccessibleEvaluaciones.filter((eva) => {
      if (selectedYear !== 'all' && String(eva.añoDelExamen || '') !== selectedYear) {
        return false;
      }
      if (selectedNivel !== 'all') {
        const nivel = String(getNivelFromGrado(Number(eva.grado ?? 1)));
        if (nivel !== selectedNivel) return false;
      }
      if (selectedGrado !== 'all' && String(eva.grado ?? '') !== selectedGrado) {
        return false;
      }
      if (selectedCategoria !== 'all' && String(eva.categoria ?? '') !== selectedCategoria) {
        return false;
      }
      if (selectedMonth !== 'all' && String(eva.mesDelExamen ?? '') !== selectedMonth) {
        return false;
      }
      if (!q) return true;

      if (matchesEvaluationSearch(eva, q)) return true;

      const gradoText = eva.grado ? getGradoTexto(Number(eva.grado)) : '';
      const nivelText = getNivelLabel(eva.grado);
      const catText =
        eva.categoria !== undefined ? categoriaTransform(Number(eva.categoria), categorias) : '';
      const mesText =
        eva.mesDelExamen !== undefined ? getMonthName(Number(eva.mesDelExamen)) : '';
      const ugelsText = Array.isArray((eva as any).ugels)
        ? (eva as any).ugels.map((u: any) => regionTexto(u) || '').join(' ')
        : 'todas las ugels';
      const extraText = normalizeSearchText(
        `${gradoText} ${nivelText} ${catText} ${mesText} ${eva.añoDelExamen || ''} ${ugelsText}`
      );
      const tokens = normalizeSearchText(q).split(/\s+/).filter(Boolean);
      const fullHaystack = `${normalizeSearchText(eva.nombre || '')} ${extraText}`;
      return tokens.every((t) => fullHaystack.includes(t));
    });

    if (!q) return list;

    return [...list].sort(
      (a, b) => calculateEvaluationRelevance(b, q) - calculateEvaluationRelevance(a, q)
    );
  }, [
    sortedAccessibleEvaluaciones,
    selectedYear,
    selectedNivel,
    selectedGrado,
    selectedCategoria,
    selectedMonth,
    searchQuery,
    categorias,
  ]);

  useEffect(() => {
    setHighlightedIndex(0);
  }, [searchQuery, selectedYear, selectedNivel, selectedGrado, selectedCategoria, selectedMonth, isModalOpen]);

  // Al abrir el modal, conservar los filtros recordados y enfocar el buscador
  useEffect(() => {
    if (isModalOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 30);
    }
  }, [isModalOpen]);

  const handleSelectEvaluacion = useCallback(
    (eva: Evaluaciones) => {
      if (!eva?.id) return;
      setModalOpen(false);
      if (eva.id === currentEvaluacion?.id) return;
      router.push({
        pathname: '/admin/evaluaciones/evaluacion/reporte',
        query: { idEvaluacion: eva.id },
      });
    },
    [currentEvaluacion?.id, router, setModalOpen]
  );

  // Atajo global Ctrl+K / Cmd+K
  useEffect(() => {
    if (!enableGlobalShortcut) return;
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setModalOpen(!isModalOpen);
      }
    };
    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [enableGlobalShortcut, isModalOpen, setModalOpen]);

  // Navegación por teclado dentro del modal (Escape, ↑/↓, Enter)
  useEffect(() => {
    if (!isModalOpen) return;
    const handleModalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setModalOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setHighlightedIndex((prev) =>
          filteredEvaluaciones.length > 0 ? (prev + 1) % filteredEvaluaciones.length : 0
        );
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setHighlightedIndex((prev) =>
          filteredEvaluaciones.length > 0
            ? (prev - 1 + filteredEvaluaciones.length) % filteredEvaluaciones.length
            : 0
        );
      } else if (e.key === 'Enter') {
        const activeTag = (document.activeElement?.tagName || '').toUpperCase();
        if (activeTag === 'SELECT') return;
        const target = filteredEvaluaciones[highlightedIndex];
        if (target) {
          e.preventDefault();
          handleSelectEvaluacion(target);
        }
      }
    };
    window.addEventListener('keydown', handleModalKeyDown);
    return () => window.removeEventListener('keydown', handleModalKeyDown);
  }, [isModalOpen, filteredEvaluaciones, highlightedIndex, handleSelectEvaluacion, setModalOpen]);

  useEffect(() => {
    if (!isModalOpen || !tableContainerRef.current) return;
    const activeRow = tableContainerRef.current.querySelector<HTMLElement>(
      `[data-eval-row-index="${highlightedIndex}"]`
    );
    if (activeRow) {
      activeRow.scrollIntoView({ block: 'nearest' });
    }
  }, [highlightedIndex, isModalOpen]);

  const hasActiveFilters =
    searchQuery.trim() !== '' ||
    selectedYear !== 'all' ||
    selectedNivel !== 'all' ||
    selectedGrado !== 'all' ||
    selectedCategoria !== 'all' ||
    selectedMonth !== 'all';

  const handleResetFilters = () => {
    setSearchQuery('');
    setSelectedYear('all');
    setSelectedNivel('all');
    setSelectedGrado('all');
    setSelectedCategoria('all');
    setSelectedMonth('all');
    inputRef.current?.focus();
  };

  // --- Estilos de controles disparadores ---
  const isGlass = variant === 'glass';

  const containerClasses = isGlass
    ? 'inline-flex items-center rounded-xl bg-white/10 backdrop-blur-md border border-white/20 p-0.5 shadow-xs'
    : 'inline-flex items-center rounded-lg bg-white border border-slate-300 p-0.5 shadow-2xs h-[38px]';

  const arrowBtnClasses = (disabled: boolean) =>
    isGlass
      ? `inline-flex items-center justify-center w-7 h-7 rounded-lg transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70 ${
          disabled
            ? 'text-white/30 cursor-not-allowed'
            : 'text-white/85 hover:text-white hover:bg-white/15 active:bg-white/20 cursor-pointer'
        }`
      : `inline-flex items-center justify-center w-7 h-7 rounded-md transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eva-500,#3b82f6)] ${
          disabled
            ? 'text-slate-300 cursor-not-allowed'
            : 'text-slate-600 hover:text-[var(--eva-700,#1d4ed8)] hover:bg-[var(--eva-50,#eff6ff)] cursor-pointer'
        }`;

  const mainBtnClasses = isGlass
    ? 'inline-flex items-center gap-1.5 px-2.5 h-7 rounded-lg text-xs font-semibold text-white hover:bg-white/15 active:bg-white/20 transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70'
    : 'inline-flex items-center gap-1.5 px-2.5 h-7 rounded-md text-xs font-semibold text-slate-700 hover:text-[var(--eva-700,#1d4ed8)] hover:bg-[var(--eva-50,#eff6ff)] transition-all duration-150 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eva-500,#3b82f6)]';

  const kbdClasses = isGlass
    ? 'hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-white/15 border border-white/20 text-[10px] font-bold tracking-wide text-white/90 leading-none'
    : 'hidden sm:inline-flex items-center px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-[10px] font-bold tracking-wide text-slate-500 leading-none';

  return (
    <>
      <div
        className={containerClasses}
        role="group"
        aria-label="Navegación rápida entre evaluaciones"
      >
        <button
          type="button"
          onClick={() => prevEvaluacion && handleSelectEvaluacion(prevEvaluacion)}
          disabled={!prevEvaluacion}
          className={arrowBtnClasses(!prevEvaluacion)}
          title={
            prevEvaluacion
              ? `Evaluación anterior: ${prevEvaluacion.nombre}${
                  prevEvaluacion.grado ? ` (${getGradoTexto(Number(prevEvaluacion.grado))})` : ''
                }`
              : 'No hay evaluación anterior en esta serie'
          }
          aria-label="Ir a la evaluación anterior"
        >
          <RiArrowLeftSLine className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={() => setModalOpen(true)}
          className={mainBtnClasses}
          title="Explorar tabla de evaluaciones (Ctrl + K)"
          aria-label="Abrir tabla de evaluaciones"
          aria-haspopup="dialog"
          aria-expanded={isModalOpen}
        >
          <RiSwapLine className="w-3.5 h-3.5 shrink-0" />
          <span className="whitespace-nowrap">Evaluaciones</span>
          {sequenceTotal > 1 && sequencePosition > 0 && (
            <span
              className={`hidden md:inline-flex text-[10px] font-bold px-1.5 py-0.5 rounded-full leading-none ${
                isGlass
                  ? 'bg-white/15 text-white/90'
                  : 'bg-[var(--eva-50,#eff6ff)] text-[var(--eva-700,#1d4ed8)]'
              }`}
            >
              {sequencePosition}/{sequenceTotal}
            </span>
          )}
          <kbd className={kbdClasses}>Ctrl K</kbd>
        </button>

        <button
          type="button"
          onClick={() => nextEvaluacion && handleSelectEvaluacion(nextEvaluacion)}
          disabled={!nextEvaluacion}
          className={arrowBtnClasses(!nextEvaluacion)}
          title={
            nextEvaluacion
              ? `Siguiente evaluación: ${nextEvaluacion.nombre}${
                  nextEvaluacion.grado ? ` (${getGradoTexto(Number(nextEvaluacion.grado))})` : ''
                }`
              : 'No hay evaluación siguiente en esta serie'
          }
          aria-label="Ir a la siguiente evaluación"
        >
          <RiArrowRightSLine className="w-4 h-4" />
        </button>
      </div>

      {/* Modal Amplio con Tabla de Evaluaciones (estilo /admin/evaluaciones) */}
      {enableGlobalShortcut &&
        mounted &&
        isModalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center p-3 sm:p-5 bg-slate-900/55 backdrop-blur-xs"
            style={paletteCssVars}
            onClick={() => setModalOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="quick-switcher-table-title"
          >
            <div
              className="w-full max-w-6xl bg-white rounded-2xl shadow-2xl border border-slate-200/90 overflow-hidden flex flex-col max-h-[88vh]"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Cabecera del Modal */}
              <div className="px-5 py-4 border-b border-slate-200/80 bg-gradient-to-r from-[var(--eva-50,#eff6ff)]/85 via-white to-white flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-[var(--eva-600,#2563eb)] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <RiTableLine className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2
                        id="quick-switcher-table-title"
                        className="text-base sm:text-lg font-extrabold text-slate-900 leading-tight"
                      >
                        Evaluaciones
                      </h2>
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--eva-100,#dbeafe)] text-[var(--eva-800,#1e40af)] border border-[var(--eva-200,#bfdbfe)]">
                        {filteredEvaluaciones.length}{' '}
                        {filteredEvaluaciones.length === 1 ? 'evaluación' : 'evaluaciones'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">
                      Selecciona cualquier evaluación para abrir su reporte al instante sin perder tu pestaña actual
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-9 h-9 rounded-xl inline-flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eva-500,#3b82f6)] shrink-0"
                  aria-label="Cerrar tabla de evaluaciones"
                  title="Cerrar (Esc)"
                >
                  <RiCloseLine className="w-5 h-5" />
                </button>
              </div>

              {/* Barra de Filtros y Buscador (estilo /admin/evaluaciones) */}
              <div className="px-5 py-3.5 bg-slate-50/70 border-b border-slate-200/80 flex flex-col lg:flex-row lg:items-center gap-3">
                {/* Buscador principal */}
                <div className="relative flex-1 min-w-[220px]">
                  <RiSearchLine
                    className="w-4 h-4 text-[var(--eva-600,#2563eb)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    ref={inputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Buscar por nombre, grado, categoría, UGEL o mes..."
                    className="w-full pl-10 pr-9 h-9 text-sm text-slate-800 placeholder:text-slate-400 bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-[var(--eva-500,#3b82f6)] focus:ring-2 focus:ring-[var(--eva-500,#3b82f6)]/20 transition-all"
                    aria-label="Buscar evaluación"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        inputRef.current?.focus();
                      }}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
                      aria-label="Limpiar búsqueda"
                    >
                      <RiCloseLine className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {/* Filtros en línea */}
                <div className="flex flex-wrap items-center gap-2">
                  {availableYears.length > 0 && (
                    <select
                      value={selectedYear}
                      onChange={(e) => setSelectedYear(e.target.value)}
                      className="h-9 px-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 focus:outline-none focus:border-[var(--eva-500,#3b82f6)] cursor-pointer"
                      aria-label="Filtrar por año"
                    >
                      <option value="all">Año: Todos</option>
                      {availableYears.map((yr) => (
                        <option key={yr} value={yr}>
                          Año {yr}
                        </option>
                      ))}
                    </select>
                  )}

                  <select
                    value={selectedNivel}
                    onChange={(e) => setSelectedNivel(e.target.value)}
                    className="h-9 px-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 focus:outline-none focus:border-[var(--eva-500,#3b82f6)] cursor-pointer"
                    aria-label="Filtrar por nivel educativo"
                  >
                    <option value="all">Nivel: Todos</option>
                    <option value="0">Inicial</option>
                    <option value="1">Primaria</option>
                    <option value="2">Secundaria</option>
                  </select>

                  {availableGrados.length > 0 && (
                    <select
                      value={selectedGrado}
                      onChange={(e) => setSelectedGrado(e.target.value)}
                      className="h-9 px-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 focus:outline-none focus:border-[var(--eva-500,#3b82f6)] cursor-pointer max-w-[170px] truncate"
                      aria-label="Filtrar por grado"
                    >
                      <option value="all">Grado: Todos</option>
                      {availableGrados.map((g) => (
                        <option key={g.id} value={g.id}>
                          {g.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {availableCategories.length > 0 && (
                    <select
                      value={selectedCategoria}
                      onChange={(e) => setSelectedCategoria(e.target.value)}
                      className="h-9 px-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 focus:outline-none focus:border-[var(--eva-500,#3b82f6)] cursor-pointer max-w-[180px] truncate"
                      aria-label="Filtrar por categoría"
                    >
                      <option value="all">Categoría: Todas</option>
                      {availableCategories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {availableMonths.length > 0 && (
                    <select
                      value={selectedMonth}
                      onChange={(e) => setSelectedMonth(e.target.value)}
                      className="h-9 px-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 focus:outline-none focus:border-[var(--eva-500,#3b82f6)] cursor-pointer"
                      aria-label="Filtrar por mes"
                    >
                      <option value="all">Mes: Todos</option>
                      {availableMonths.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.label}
                        </option>
                      ))}
                    </select>
                  )}

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={handleResetFilters}
                      className="inline-flex items-center gap-1 h-9 px-3 rounded-xl text-xs font-semibold text-rose-600 bg-rose-50 hover:bg-rose-100 border border-rose-200/80 transition-colors cursor-pointer"
                    >
                      <RiFilterOffLine className="w-3.5 h-3.5" />
                      <span>Limpiar</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Tabla de Evaluaciones */}
              <div
                ref={tableContainerRef}
                className="overflow-auto flex-1 bg-white"
              >
                {loadingList ? (
                  <div className="flex flex-col items-center justify-center py-16 gap-3 text-slate-500">
                    <RiLoader4Line className="w-8 h-8 animate-spin text-[var(--eva-600,#2563eb)]" />
                    <p className="text-sm font-medium">Cargando tabla de evaluaciones...</p>
                  </div>
                ) : filteredEvaluaciones.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-16 px-4 text-center">
                    <div className="w-12 h-12 rounded-2xl bg-[var(--eva-50,#eff6ff)] text-[var(--eva-600,#2563eb)] flex items-center justify-center mb-3">
                      <RiSearchLine className="w-6 h-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-800">
                      No se encontraron evaluaciones
                    </p>
                    <p className="text-xs text-slate-500 mt-1 max-w-sm">
                      Ajusta el texto de búsqueda o restablece los filtros para ver todas las evaluaciones disponibles.
                    </p>
                    {hasActiveFilters && (
                      <button
                        type="button"
                        onClick={handleResetFilters}
                        className="mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-white bg-[var(--eva-600,#2563eb)] hover:bg-[var(--eva-700,#1d4ed8)] transition-colors cursor-pointer"
                      >
                        Ver todas las evaluaciones
                      </button>
                    )}
                  </div>
                ) : (
                  <table className="w-full border-collapse text-left">
                    <thead className="sticky top-0 z-10 bg-[var(--eva-50,#eff6ff)] border-b border-[var(--eva-200,#bfdbfe)]/80">
                      <tr>
                        <th className="py-3 pl-5 pr-2 text-xs font-bold uppercase tracking-wider text-slate-600 w-10">
                          #
                        </th>
                        <th className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-600 min-w-[240px]">
                          Evaluación
                        </th>
                        <th className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-600 whitespace-nowrap">
                          Grado
                        </th>
                        <th className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-600 whitespace-nowrap">
                          Categoría
                        </th>
                        <th className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-600 whitespace-nowrap">
                          Alcance
                        </th>
                        <th className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-600 whitespace-nowrap">
                          Fecha
                        </th>
                        <th className="py-3 px-3 text-xs font-bold uppercase tracking-wider text-slate-600 whitespace-nowrap">
                          Estado
                        </th>
                        <th className="py-3 pl-3 pr-5 text-xs font-bold uppercase tracking-wider text-slate-600 text-right whitespace-nowrap">
                          Reporte
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredEvaluaciones.map((eva, index) => {
                        const isCurrent = eva.id === currentEvaluacion?.id;
                        const isHighlighted = index === highlightedIndex;
                        const gradoLabel = eva.grado ? getGradoTexto(Number(eva.grado)) : '-';
                        const nivelLabel = getNivelLabel(eva.grado);
                        const catLabel =
                          eva.categoria !== undefined && String(eva.categoria).trim() !== ''
                            ? categoriaTransform(Number(eva.categoria), categorias)
                            : '';
                        const mesLabel =
                          eva.mesDelExamen !== undefined && String(eva.mesDelExamen).trim() !== ''
                            ? getMonthName(Number(eva.mesDelExamen))
                            : '';
                        const ugelsArr: any[] = Array.isArray((eva as any).ugels)
                          ? (eva as any).ugels
                          : [];

                        const isActiva = Boolean(eva.active && !(eva as any).cerrada);
                        const isCerrada = Boolean(eva.active && (eva as any).cerrada);

                        return (
                          <tr
                            key={eva.id}
                            data-eval-row-index={index}
                            onMouseEnter={() => setHighlightedIndex(index)}
                            onClick={() => handleSelectEvaluacion(eva)}
                            className={`transition-colors duration-100 cursor-pointer ${
                              isCurrent
                                ? 'bg-[var(--eva-50,#eff6ff)]/90'
                                : isHighlighted
                                ? 'bg-slate-50/90'
                                : 'bg-white hover:bg-slate-50/70'
                            }`}
                          >
                            {/* # */}
                            <td className="py-3 pl-5 pr-2 text-xs font-semibold text-slate-400 tabular-nums">
                              {index + 1}
                            </td>

                            {/* Evaluación */}
                            <td className="py-3 px-3">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span
                                  className={`text-sm font-bold leading-snug ${
                                    isCurrent
                                      ? 'text-[var(--eva-900,#1e3a8a)]'
                                      : 'text-slate-800'
                                  }`}
                                >
                                  <HighlightedEvalName
                                    text={eva.nombre?.toUpperCase() || 'SIN NOMBRE'}
                                    query={searchQuery}
                                  />
                                </span>
                                {isCurrent && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[var(--eva-600,#2563eb)] text-white shrink-0">
                                    <RiCheckLine className="w-3 h-3" />
                                    Actual
                                  </span>
                                )}
                              </div>
                            </td>

                            {/* Grado */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              <div className="flex flex-col">
                                <span className="text-xs font-bold text-slate-800">
                                  {gradoLabel}
                                </span>
                                <span className="text-xs text-slate-500">{nivelLabel}</span>
                              </div>
                            </td>

                            {/* Categoría */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              {catLabel && catLabel !== '-' ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-[var(--eva-50,#eff6ff)] text-[var(--eva-700,#1d4ed8)] border border-[var(--eva-200,#bfdbfe)]/80">
                                  {catLabel.toUpperCase()}
                                </span>
                              ) : (
                                <span className="text-xs text-slate-400">Sin área</span>
                              )}
                            </td>

                            {/* Alcance */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              {ugelsArr.length === 0 ? (
                                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200/80">
                                  <RiGlobalLine className="w-3.5 h-3.5 text-[var(--eva-600,#2563eb)]" />
                                  Todas las UGELs
                                </span>
                              ) : ugelsArr.length <= 2 ? (
                                <div className="flex flex-wrap gap-1">
                                  {ugelsArr.map((u) => (
                                    <span
                                      key={String(u)}
                                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80"
                                    >
                                      <RiMapPin2Line className="w-3 h-3" />
                                      {(regionTexto(u) || `UGEL ${u}`).toUpperCase()}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80"
                                  title={ugelsArr
                                    .map((u) => (regionTexto(u) || `UGEL ${u}`).toUpperCase())
                                    .join(', ')}
                                >
                                  <RiMapPin2Line className="w-3 h-3" />
                                  {ugelsArr.length} UGELs
                                </span>
                              )}
                            </td>

                            {/* Fecha */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600">
                                <RiCalendarLine className="w-3.5 h-3.5 text-slate-400" />
                                {[mesLabel, eva.añoDelExamen].filter(Boolean).join(' ') || '-'}
                              </span>
                            </td>

                            {/* Estado */}
                            <td className="py-3 px-3 whitespace-nowrap">
                              {isActiva ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                                  Activa
                                </span>
                              ) : isCerrada ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200/80">
                                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                  Cerrada
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400" />
                                  Inactiva
                                </span>
                              )}
                            </td>

                            {/* Acción Reporte */}
                            <td className="py-3 pl-3 pr-5 text-right whitespace-nowrap">
                              {isCurrent ? (
                                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold bg-[var(--eva-100,#dbeafe)] text-[var(--eva-800,#1e40af)] border border-[var(--eva-200,#bfdbfe)]">
                                  <RiCheckLine className="w-3.5 h-3.5" />
                                  En vista
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelectEvaluacion(eva);
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-white bg-[var(--eva-600,#2563eb)] hover:bg-[var(--eva-700,#1d4ed8)] active:bg-[var(--eva-800,#1e40af)] shadow-2xs transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--eva-500,#3b82f6)] focus-visible:ring-offset-1"
                                >
                                  <RiBarChartBoxLine className="w-3.5 h-3.5" />
                                  <span>Ver reporte</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Pie informativo */}
              <div className="px-5 py-2.5 bg-slate-50 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="inline-flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-bold text-slate-600">
                      ↑↓
                    </kbd>
                    Mover selección
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-bold text-slate-600">
                      Enter
                    </kbd>
                    Abrir reporte
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <kbd className="px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[11px] font-bold text-slate-600">
                      Esc
                    </kbd>
                    Cerrar
                  </span>
                </div>
                <span className="text-slate-400 font-medium hidden sm:inline">
                  Atajo rápido desde el reporte: Ctrl + K
                </span>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
};

export default EvaluacionQuickSwitcher;
