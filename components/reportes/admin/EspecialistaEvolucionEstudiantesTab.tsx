import React, { useMemo, useState, useEffect, useRef } from 'react';
import {
  MdArrowBack,
  MdArrowDownward,
  MdArrowUpward,
  MdCheck,
  MdClose,
  MdFilterList,
  MdPerson,
  MdSchool,
  MdSearch,
  MdSwapVert,
  MdTimeline,
  MdVisibility,
  MdRestartAlt,
} from 'react-icons/md';
import { RiBuilding4Line, RiLoader4Line } from 'react-icons/ri';
import { Evaluaciones, PreguntasRespuestas } from '@/features/types/types';
import { converSeccion, nivelInstitucion, regiones, regionTexto } from '@/fuctions/regiones';
import { DirectorEvolucionEstudiantesTab } from '@/components/reportes/director/DirectorEvolucionEstudiantesTab';
import styles from './EspecialistaEvolucionEstudiantesTab.module.css';

export interface DirectorParticipanteItem {
  dniDirector: string;
  nombres: string;
  apellidos: string;
  institucion: string;
  region?: string | number;
  distrito?: string;
  nivelDeInstitucion?: number[] | number | string;
  totalEstudiantes: number;
  promedioGlobal?: number;
  participo?: boolean;
  niveles?: Array<{
    id?: number;
    nivel?: string;
    cantidadDeEstudiantes?: number;
  }>;
}

export interface DocenteParticipanteItem {
  dniDocente?: string;
  dni?: string;
  dniDirector?: string;
  nombres?: string;
  apellidos?: string;
  institucion?: string;
  region?: string | number;
  seccion?: number | string;
  secciones?: Array<number | string>;
  totalEstudiantes?: number;
  promedioGlobal?: number;
  participo?: boolean;
}

export interface EspecialistaEvolucionEstudiantesTabProps {
  evaluacion: Evaluaciones;
  matrizConfigGrados?: Record<string, any>;
  evaluacionesDb?: any[];
  directoresData: DirectorParticipanteItem[];
  docentesData?: DocenteParticipanteItem[];
  loadingDocentes?: boolean;
  loadingDirectores?: boolean;
  isRealtimePendiente?: boolean;
  onLoadRealtimeDetalle?: () => void;
  yearSelected: number | string;
  monthSelected: number;
  preguntasRespuestas?: PreguntasRespuestas[];
  docentesMap?: Map<string, string>;
  canChangeRegion?: boolean;
  userRegion?: string | number;
  allowExportAndPrint?: boolean;
  includeQrInPdf?: boolean;
  includePhotosInPdf?: boolean;
  showCategoriasOuterRing?: boolean;
  totalEstudiantesRegion?: number;
}

interface NivelLogroInfo {
  key: string;
  label: string;
  cssColor: string;
  textColor: string;
}

const DEFAULT_NIVEL_LOGRO_OPTIONS: Array<{ key: string; label: string }> = [
  { key: 'satisfactorio', label: 'Satisfactorio' },
  { key: 'en proceso', label: 'En proceso' },
  { key: 'en inicio', label: 'En inicio' },
  { key: 'previo al inicio', label: 'Previo al inicio' },
];

const normalizeTextKey = (value?: string | number | null): string => {
  if (value === undefined || value === null) return '';
  return String(value)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
};

const normalizeNivelLogroKey = (raw?: string | null): string => {
  const normalized = normalizeTextKey(raw);
  if (!normalized) return '';
  if (normalized.includes('previo')) return 'previo al inicio';
  if (normalized.includes('inicio')) return 'en inicio';
  if (normalized.includes('proceso')) return 'en proceso';
  if (normalized.includes('satisfactorio')) return 'satisfactorio';
  return normalized;
};

const formatNivelLogroLabel = (key: string, original?: string): string => {
  if (key === 'satisfactorio') return 'Satisfactorio';
  if (key === 'en proceso') return 'En proceso';
  if (key === 'en inicio') return 'En inicio';
  if (key === 'previo al inicio') return 'Previo al inicio';
  const clean = (original || key).trim();
  return clean ? clean.charAt(0).toUpperCase() + clean.slice(1) : '-';
};

// Colores oficiales establecidos en styles/variables.css:
// --satisfactorio: #9bbb58 | --en-proceso: #f89646 | --inicio: #a64e4d | --previo-al-inicio: #a5a5a5
const getNivelLogroColors = (key: string): { cssColor: string; textColor: string } => {
  switch (key) {
    case 'satisfactorio':
      return {
        cssColor: 'var(--satisfactorio, #9bbb58)',
        textColor: '#4a621c',
      };
    case 'en proceso':
      return {
        cssColor: 'var(--en-proceso, #f89646)',
        textColor: '#9a4708',
      };
    case 'en inicio':
      return {
        cssColor: 'var(--inicio, #a64e4d)',
        textColor: '#7f2f2e',
      };
    case 'previo al inicio':
      return {
        cssColor: 'var(--previo-al-inicio, #a5a5a5)',
        textColor: '#4b5563',
      };
    default:
      return {
        cssColor: '#6b7280',
        textColor: '#374151',
      };
  }
};

const resolveNivelLogroFromPromedio = (
  promedio?: number,
  nivelYPuntaje?: any[]
): NivelLogroInfo | null => {
  if (promedio === undefined || promedio === null) return null;
  const score = Number(promedio);
  if (Number.isNaN(score) || score <= 0) return null;

  if (Array.isArray(nivelYPuntaje) && nivelYPuntaje.length > 0) {
    const validRanges = nivelYPuntaje
      .map((np: any) => ({
        rawName: String(np?.nivel || np?.nombre || '').trim(),
        min: Number(np?.min ?? 0),
        max: Number(np?.max ?? Number.MAX_SAFE_INTEGER),
      }))
      .filter((r) => Boolean(r.rawName) && !Number.isNaN(r.min) && !Number.isNaN(r.max))
      .sort((a, b) => a.min - b.min);

    if (validRanges.length > 0) {
      let matched = validRanges.find((r) => score >= r.min && score <= r.max);
      if (!matched) {
        const rounded = Math.round(score);
        matched = validRanges.find((r) => rounded >= r.min && rounded <= r.max);
      }
      if (!matched) {
        if (score < validRanges[0].min) {
          matched = validRanges[0];
        } else if (score > validRanges[validRanges.length - 1].max) {
          matched = validRanges[validRanges.length - 1];
        } else {
          matched = validRanges.reduce((best, curr) => {
            const bestDist = Math.min(Math.abs(score - best.min), Math.abs(score - best.max));
            const currDist = Math.min(Math.abs(score - curr.min), Math.abs(score - curr.max));
            return currDist < bestDist ? curr : best;
          }, validRanges[0]);
        }
      }

      const key = normalizeNivelLogroKey(matched.rawName);
      return {
        key,
        label: formatNivelLogroLabel(key, matched.rawName),
        ...getNivelLogroColors(key),
      };
    }
  }

  let key: string;
  if (score > 100) {
    if (score >= 550) key = 'satisfactorio';
    else if (score >= 480) key = 'en proceso';
    else if (score >= 400) key = 'en inicio';
    else key = 'previo al inicio';
  } else {
    if (score >= 14) key = 'satisfactorio';
    else if (score >= 11) key = 'en proceso';
    else if (score >= 6) key = 'en inicio';
    else key = 'previo al inicio';
  }

  return {
    key,
    label: formatNivelLogroLabel(key),
    ...getNivelLogroColors(key),
  };
};

const formatDocenteNombre = (docente: DocenteParticipanteItem): string => {
  const nombres = String(docente.nombres || '').trim();
  const rawApellidos = String(docente.apellidos || '').trim();
  const apellidos = rawApellidos.toLowerCase() === 'n/a' ? '' : rawApellidos;
  const full = `${nombres} ${apellidos}`.trim();
  if (full && full.toLowerCase() !== 'docente') return full;
  return String(docente.dniDocente || docente.dni || 'Docente');
};

const formatDocenteSecciones = (docente: DocenteParticipanteItem): string => {
  const rawList: Array<number | string> = [];
  if (Array.isArray(docente.secciones)) {
    rawList.push(...docente.secciones);
  }
  if (docente.seccion !== undefined && docente.seccion !== null && docente.seccion !== '') {
    rawList.push(docente.seccion);
  }
  if (rawList.length === 0) return '';

  const formatted: string[] = [];
  const seen = new Set<string>();
  for (const item of rawList) {
    const str = String(item).trim();
    if (!str) continue;
    const num = Number(str);
    const label =
      !Number.isNaN(num) && num > 0
        ? (converSeccion(num) || str).toUpperCase()
        : str.toUpperCase();
    if (!seen.has(label)) {
      seen.add(label);
      formatted.push(label);
    }
  }

  formatted.sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  return formatted.join(', ');
};

const normalizeInstitucionKey = (inst?: string | null): string => {
  const key = normalizeTextKey(inst);
  if (!key || key === 'n/a' || key === '-' || key === 'institucion educativa') return '';
  return key;
};

const getNivelTexto = (nivel: any): string => {
  if (Array.isArray(nivel)) {
    const list = nivel
      .map((n) => nivelInstitucion.find((item) => item.id === Number(n))?.name)
      .filter(Boolean);
    return list.map((s) => s!.charAt(0).toUpperCase() + s!.slice(1)).join(', ') || '-';
  }
  if (nivel !== undefined && nivel !== null && nivel !== '') {
    const item = nivelInstitucion.find((i) => i.id === Number(nivel));
    return item ? item.name.charAt(0).toUpperCase() + item.name.slice(1) : String(nivel);
  }
  return '-';
};

const buildNormalizedIndexMap = (text: string) => {
  let norm = '';
  const map: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const stripped = text[i]
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
    for (let j = 0; j < stripped.length; j++) {
      norm += stripped[j];
      map.push(i);
    }
  }
  return { norm, map };
};

const getSearchTokens = (term: string): string[] => {
  const normalized = normalizeTextKey(term);
  return normalized ? normalized.split(' ').filter(Boolean) : [];
};

const matchesAllTokens = (text: string, tokens: string[]): boolean => {
  if (tokens.length === 0) return true;
  const normalized = normalizeTextKey(text);
  return tokens.every((token) => normalized.includes(token));
};

const getDocenteSearchHaystack = (docItem: DocenteParticipanteItem): string => {
  const nombres = String(docItem.nombres || '').trim();
  const rawApellidos = String(docItem.apellidos || '').trim();
  const apellidos = rawApellidos.toLowerCase() === 'n/a' ? '' : rawApellidos;
  const dni = String(docItem.dniDocente || docItem.dni || '').trim();
  return `${nombres} ${apellidos} ${dni}`.trim();
};

export const EspecialistaEvolucionEstudiantesTab: React.FC<
  EspecialistaEvolucionEstudiantesTabProps
> = ({
  evaluacion,
  matrizConfigGrados = {},
  evaluacionesDb = [],
  directoresData = [],
  docentesData = [],
  loadingDocentes = false,
  loadingDirectores = false,
  isRealtimePendiente = false,
  onLoadRealtimeDetalle,
  yearSelected,
  monthSelected,
  preguntasRespuestas = [],
  docentesMap = new Map(),
  canChangeRegion = true,
  userRegion,
  allowExportAndPrint = true,
  includeQrInPdf = true,
  includePhotosInPdf = true,
  showCategoriasOuterRing = true,
  totalEstudiantesRegion,
}) => {
  const [selectedDirectorDni, setSelectedDirectorDni] = useState<string | null>(null);
  const [selectedUgelConsolidado, setSelectedUgelConsolidado] = useState<string | null>(null);
  const [listScope, setListScope] = useState<'ugel' | 'ie'>('ugel');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [regionFilter, setRegionFilter] = useState<string>(() =>
    !canChangeRegion && userRegion ? String(userRegion) : 'all'
  );
  const [nivelFilter, setNivelFilter] = useState<string>('all');
  const [nivelLogroFilter, setNivelLogroFilter] = useState<string>('all');
  const [isNivelLogroMenuOpen, setIsNivelLogroMenuOpen] = useState<boolean>(false);
  const nivelLogroMenuRef = useRef<HTMLDivElement | null>(null);
  const [promedioSort, setPromedioSort] = useState<'none' | 'desc' | 'asc'>('none');
  const [isPromedioSortMenuOpen, setIsPromedioSortMenuOpen] = useState<boolean>(false);
  const promedioSortMenuRef = useRef<HTMLDivElement | null>(null);
  const [ugelNivelLogroFilter, setUgelNivelLogroFilter] = useState<string>('all');
  const [ugelPromedioSort, setUgelPromedioSort] = useState<'none' | 'desc' | 'asc'>('none');
  const [expandedDocentesDnis, setExpandedDocentesDnis] = useState<Record<string, boolean>>({});
  const [pageSize, setPageSize] = useState<number | 'all'>(15);
  const [currentPage, setCurrentPage] = useState<number>(0);

  // Cerrar popovers del thead al hacer clic fuera o presionar Escape
  useEffect(() => {
    if (!isNivelLogroMenuOpen && !isPromedioSortMenuOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        isNivelLogroMenuOpen &&
        nivelLogroMenuRef.current &&
        !nivelLogroMenuRef.current.contains(target)
      ) {
        setIsNivelLogroMenuOpen(false);
      }
      if (
        isPromedioSortMenuOpen &&
        promedioSortMenuRef.current &&
        !promedioSortMenuRef.current.contains(target)
      ) {
        setIsPromedioSortMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsNivelLogroMenuOpen(false);
        setIsPromedioSortMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isNivelLogroMenuOpen, isPromedioSortMenuOpen]);

  // Sincronizar filtro de región si el usuario es especialista UGEL
  useEffect(() => {
    if (!canChangeRegion && userRegion) {
      setRegionFilter(String(userRegion));
    }
  }, [canChangeRegion, userRegion]);

  // Resetear selección al cambiar de evaluación
  useEffect(() => {
    setSelectedDirectorDni(null);
    setSelectedUgelConsolidado(null);
    setNivelLogroFilter('all');
    setPromedioSort('none');
    setUgelNivelLogroFilter('all');
    setUgelPromedioSort('none');
    setIsNivelLogroMenuOpen(false);
    setIsPromedioSortMenuOpen(false);
    setExpandedDocentesDnis({});
    setCurrentPage(0);
  }, [evaluacion?.id]);

  // Cerrar menús flotantes del thead al cambiar entre Por UGEL y Por Institución
  useEffect(() => {
    setIsNivelLogroMenuOpen(false);
    setIsPromedioSortMenuOpen(false);
  }, [listScope]);

  // Opciones del filtro de Nivel de Logro en el thead
  const nivelLogroOptions = useMemo(() => {
    const map = new Map<string, string>();
    DEFAULT_NIVEL_LOGRO_OPTIONS.forEach((opt) => map.set(opt.key, opt.label));

    const configured = (evaluacion as any)?.nivelYPuntaje;
    if (Array.isArray(configured)) {
      configured.forEach((np: any) => {
        const raw = String(np?.nivel || np?.nombre || '').trim();
        if (!raw) return;
        const key = normalizeNivelLogroKey(raw);
        if (key && !map.has(key)) {
          map.set(key, formatNivelLogroLabel(key, raw));
        }
      });
    }

    return Array.from(map.entries()).map(([key, label]) => ({ key, label }));
  }, [evaluacion]);

  // Indexar docentes que evaluaron para asociarlos a cada institución/director
  const docentesIndex = useMemo(() => {
    const byDniDirector = new Map<string, DocenteParticipanteItem[]>();
    const byInstitucionRegion = new Map<string, DocenteParticipanteItem[]>();
    const byInstitucionOnly = new Map<string, DocenteParticipanteItem[]>();

    for (const docItem of docentesData || []) {
      const totalEst =
        docItem.totalEstudiantes !== undefined ? Number(docItem.totalEstudiantes) : undefined;
      if (totalEst !== undefined && totalEst <= 0) continue;
      if (totalEst === undefined && docItem.participo === false) continue;

      const dniDir = String(docItem.dniDirector || '').trim();
      if (dniDir) {
        const list = byDniDirector.get(dniDir) || [];
        list.push(docItem);
        byDniDirector.set(dniDir, list);
        continue;
      }

      const instKey = normalizeInstitucionKey(docItem.institucion);
      if (instKey) {
        const regKey =
          docItem.region !== undefined &&
          docItem.region !== null &&
          String(docItem.region).trim() !== '' &&
          String(docItem.region).trim().toLowerCase() !== 'n/a'
            ? String(docItem.region).trim()
            : '';
        if (regKey) {
          const composite = `${instKey}__${regKey}`;
          const list = byInstitucionRegion.get(composite) || [];
          list.push(docItem);
          byInstitucionRegion.set(composite, list);
        } else {
          const list = byInstitucionOnly.get(instKey) || [];
          list.push(docItem);
          byInstitucionOnly.set(instKey, list);
        }
      }
    }

    return { byDniDirector, byInstitucionRegion, byInstitucionOnly };
  }, [docentesData]);

  // Solo colegios/directores reales que hayan participado en la evaluación
  const participatingDirectores = useMemo(() => {
    return (directoresData || [])
      .filter(
        (d) =>
          Boolean(d?.dniDirector) &&
          (Boolean(d.participo) || (Number(d.totalEstudiantes) || 0) > 0)
      )
      .slice()
      .sort((a, b) =>
        (a.institucion || '').localeCompare(b.institucion || '', 'es', { sensitivity: 'base' })
      );
  }, [directoresData]);

  // Mapa rápido de docentes que evaluaron por cada director participante
  const docentesByDirectorDni = useMemo(() => {
    const result = new Map<string, DocenteParticipanteItem[]>();

    for (const dir of participatingDirectores) {
      const dirDni = String(dir.dniDirector || '').trim();
      const instKey = normalizeInstitucionKey(dir.institucion);
      const regKey =
        dir.region !== undefined && dir.region !== null ? String(dir.region).trim() : '';

      const candidates: DocenteParticipanteItem[] = [];
      const exact = docentesIndex.byDniDirector.get(dirDni);
      if (exact) candidates.push(...exact);

      if (instKey) {
        if (regKey) {
          const byInstReg = docentesIndex.byInstitucionRegion.get(`${instKey}__${regKey}`);
          if (byInstReg) candidates.push(...byInstReg);
        }
        const byInst = docentesIndex.byInstitucionOnly.get(instKey);
        if (byInst) candidates.push(...byInst);
      }

      const seen = new Set<string>();
      const unique: DocenteParticipanteItem[] = [];
      for (const item of candidates) {
        const dedupeKey =
          String(item.dniDocente || item.dni || '').trim() ||
          normalizeTextKey(formatDocenteNombre(item));
        if (!dedupeKey || seen.has(dedupeKey)) continue;
        seen.add(dedupeKey);
        unique.push(item);
      }

      unique.sort((a, b) =>
        formatDocenteNombre(a).localeCompare(formatDocenteNombre(b), 'es', { sensitivity: 'base' })
      );

      result.set(dirDni, unique);
    }

    return result;
  }, [participatingDirectores, docentesIndex]);

  // Mapa de Nivel de Logro por director
  const nivelLogroByDirectorDni = useMemo(() => {
    const result = new Map<string, NivelLogroInfo | null>();
    const nivelYPuntaje = (evaluacion as any)?.nivelYPuntaje;
    for (const dir of participatingDirectores) {
      const dirDni = String(dir.dniDirector || '').trim();
      result.set(dirDni, resolveNivelLogroFromPromedio(dir.promedioGlobal, nivelYPuntaje));
    }
    return result;
  }, [participatingDirectores, evaluacion]);

  const searchTokens = useMemo(() => getSearchTokens(searchTerm), [searchTerm]);

  // Base filtrada por UGEL, nivel educativo y búsqueda (sin filtro de nivel de logro) para conteos del popover
  const baseFilteredDirectores = useMemo(() => {
    if (!canChangeRegion && !userRegion) {
      return [];
    }

    let list = participatingDirectores;

    const effectiveRegion = !canChangeRegion ? String(userRegion) : regionFilter;
    if (effectiveRegion !== 'all') {
      list = list.filter((d) => String(d.region ?? '') === effectiveRegion);
    }

    if (nivelFilter !== 'all') {
      list = list.filter((d) => {
        if (Array.isArray(d.nivelDeInstitucion)) {
          return d.nivelDeInstitucion.some((n) => String(n) === nivelFilter);
        }
        return String(d.nivelDeInstitucion ?? '') === nivelFilter;
      });
    }

    if (searchTokens.length > 0) {
      list = list.filter((d) => {
        const dirHaystack = `${d.institucion || ''} ${d.nombres || ''} ${d.apellidos || ''} ${
          d.dniDirector || ''
        } ${d.distrito || ''}`;
        if (matchesAllTokens(dirHaystack, searchTokens)) return true;

        const docentesList = docentesByDirectorDni.get(String(d.dniDirector || '').trim()) || [];
        return docentesList.some((docItem) =>
          matchesAllTokens(getDocenteSearchHaystack(docItem), searchTokens)
        );
      });
    }

    return list;
  }, [
    participatingDirectores,
    regionFilter,
    nivelFilter,
    docentesByDirectorDni,
    searchTokens,
    canChangeRegion,
    userRegion,
  ]);

  // Conteo de instituciones por Nivel de Logro para el menú del thead
  const nivelLogroCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const dir of baseFilteredDirectores) {
      const logro = nivelLogroByDirectorDni.get(String(dir.dniDirector || '').trim());
      if (logro?.key) {
        counts.set(logro.key, (counts.get(logro.key) || 0) + 1);
      }
    }
    return counts;
  }, [baseFilteredDirectores, nivelLogroByDirectorDni]);

  // Aplicar filtro de Nivel de Logro y ordenamiento por Promedio sobre la base filtrada
  const filteredDirectores = useMemo(() => {
    const filtered =
      nivelLogroFilter === 'all'
        ? baseFilteredDirectores
        : baseFilteredDirectores.filter((d) => {
            const logro = nivelLogroByDirectorDni.get(String(d.dniDirector || '').trim());
            return logro?.key === nivelLogroFilter;
          });

    if (promedioSort === 'none') {
      return filtered;
    }

    return [...filtered].sort((a, b) => {
      const aVal = Number(a.promedioGlobal);
      const bVal = Number(b.promedioGlobal);
      const aValid = !Number.isNaN(aVal) && aVal > 0;
      const bValid = !Number.isNaN(bVal) && bVal > 0;

      if (aValid && !bValid) return -1;
      if (!aValid && bValid) return 1;
      if (!aValid && !bValid) {
        return (a.institucion || '').localeCompare(b.institucion || '', 'es', {
          sensitivity: 'base',
        });
      }

      const diff = promedioSort === 'desc' ? bVal - aVal : aVal - bVal;
      if (diff !== 0) return diff;
      return (a.institucion || '').localeCompare(b.institucion || '', 'es', {
        sensitivity: 'base',
      });
    });
  }, [baseFilteredDirectores, nivelLogroFilter, nivelLogroByDirectorDni, promedioSort]);

  useEffect(() => {
    setCurrentPage(0);
  }, [searchTerm, regionFilter, nivelFilter, nivelLogroFilter, promedioSort, pageSize]);

  const totalPages = useMemo(() => {
    if (pageSize === 'all') return 1;
    return Math.max(1, Math.ceil(filteredDirectores.length / Number(pageSize)));
  }, [filteredDirectores.length, pageSize]);

  const paginatedDirectores = useMemo(() => {
    if (pageSize === 'all') return filteredDirectores;
    const size = Number(pageSize);
    return filteredDirectores.slice(currentPage * size, (currentPage + 1) * size);
  }, [filteredDirectores, currentPage, pageSize]);

  const totalEstudiantesParticipantes = useMemo(() => {
    return filteredDirectores.reduce((acc, d) => acc + (Number(d.totalEstudiantes) || 0), 0);
  }, [filteredDirectores]);

  const selectedDirector = useMemo(() => {
    if (!selectedDirectorDni) return null;
    return (
      participatingDirectores.find((d) => String(d.dniDirector) === String(selectedDirectorDni)) ||
      null
    );
  }, [participatingDirectores, selectedDirectorDni]);

  const highlightText = (text: string, term: string) => {
    const tokens = getSearchTokens(term);
    if (tokens.length === 0 || !text) return text;

    const str = String(text);
    const { norm, map } = buildNormalizedIndexMap(str);
    if (!norm) return str;

    const ranges: Array<[number, number]> = [];
    for (const token of tokens) {
      let startIdx = 0;
      while (startIdx <= norm.length - token.length) {
        const found = norm.indexOf(token, startIdx);
        if (found === -1) break;
        const origStart = map[found];
        const origEnd = map[found + token.length - 1] + 1;
        ranges.push([origStart, origEnd]);
        startIdx = found + token.length;
      }
    }

    if (ranges.length === 0) return str;

    ranges.sort((a, b) => a[0] - b[0] || b[1] - a[1]);
    const merged: Array<[number, number]> = [ranges[0]];
    for (let i = 1; i < ranges.length; i++) {
      const prev = merged[merged.length - 1];
      const curr = ranges[i];
      if (curr[0] <= prev[1]) {
        prev[1] = Math.max(prev[1], curr[1]);
      } else {
        merged.push(curr);
      }
    }

    const nodes: React.ReactNode[] = [];
    let cursor = 0;
    merged.forEach(([start, end], idx) => {
      if (start > cursor) {
        nodes.push(str.slice(cursor, start));
      }
      nodes.push(
        <mark
          key={`${start}-${end}-${idx}`}
          className="bg-amber-200/75 text-slate-950 font-semibold px-1 rounded-sm ring-1 ring-amber-400/50"
        >
          {str.slice(start, end)}
        </mark>
      );
      cursor = end;
    });
    if (cursor < str.length) {
      nodes.push(str.slice(cursor));
    }

    return <>{nodes}</>;
  };

  const activeUgelRegion = useMemo(() => {
    if (!canChangeRegion) {
      return userRegion ? String(userRegion) : null;
    }
    return regionFilter !== 'all' ? regionFilter : null;
  }, [canChangeRegion, userRegion, regionFilter]);

  const activeUgelLabel = activeUgelRegion
    ? `UGEL ${regionTexto(activeUgelRegion) || activeUgelRegion}`
    : null;

  const baseUgelRows = useMemo(() => {
    const groups = new Map<
      string,
      {
        region: string;
        ugelName: string;
        totalIes: number;
        totalEstudiantes: number;
        weightedSum: number;
        weightedCount: number;
        simpleSum: number;
        simpleCount: number;
      }
    >();

    for (const d of participatingDirectores) {
      const reg = String(d.region ?? '').trim();
      if (!reg) continue;
      if (!canChangeRegion && (!userRegion || reg !== String(userRegion))) continue;

      let g = groups.get(reg);
      if (!g) {
        g = {
          region: reg,
          ugelName: `UGEL ${regionTexto(reg) || reg}`,
          totalIes: 0,
          totalEstudiantes: 0,
          weightedSum: 0,
          weightedCount: 0,
          simpleSum: 0,
          simpleCount: 0,
        };
        groups.set(reg, g);
      }

      const est = Number(d.totalEstudiantes) || 0;
      const prom = Number(d.promedioGlobal ?? (d as any).promedio ?? (d as any).promedioScore);
      g.totalIes += 1;
      g.totalEstudiantes += est;
      if (!Number.isNaN(prom) && prom > 0) {
        if (est > 0) {
          g.weightedSum += prom * est;
          g.weightedCount += est;
        }
        g.simpleSum += prom;
        g.simpleCount += 1;
      }
    }

    const nivelYPuntaje = (evaluacion as any)?.nivelYPuntaje;
    return Array.from(groups.values())
      .map((g) => {
        const promedio =
          g.weightedCount > 0
            ? g.weightedSum / g.weightedCount
            : g.simpleCount > 0
              ? g.simpleSum / g.simpleCount
              : null;
        return {
          region: g.region,
          ugelName: g.ugelName,
          totalIes: g.totalIes,
          totalEstudiantes: g.totalEstudiantes,
          promedio,
          nivelLogro: resolveNivelLogroFromPromedio(promedio ?? undefined, nivelYPuntaje),
        };
      })
      .filter((r) => matchesAllTokens(r.ugelName, searchTokens))
      .sort((a, b) => a.ugelName.localeCompare(b.ugelName, 'es', { sensitivity: 'base' }));
  }, [participatingDirectores, canChangeRegion, userRegion, searchTokens, evaluacion]);

  const ugelNivelLogroCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const row of baseUgelRows) {
      if (row.nivelLogro?.key) {
        counts.set(row.nivelLogro.key, (counts.get(row.nivelLogro.key) || 0) + 1);
      }
    }
    return counts;
  }, [baseUgelRows]);

  const ugelRows = useMemo(() => {
    const filtered =
      ugelNivelLogroFilter === 'all'
        ? baseUgelRows
        : baseUgelRows.filter((r) => r.nivelLogro?.key === ugelNivelLogroFilter);

    if (ugelPromedioSort === 'none') {
      return filtered;
    }

    return [...filtered].sort((a, b) => {
      const aValid = a.promedio !== null && !Number.isNaN(a.promedio) && a.promedio > 0;
      const bValid = b.promedio !== null && !Number.isNaN(b.promedio) && b.promedio > 0;

      if (aValid && !bValid) return -1;
      if (!aValid && bValid) return 1;
      if (!aValid && !bValid) {
        return a.ugelName.localeCompare(b.ugelName, 'es', { sensitivity: 'base' });
      }

      const diff =
        ugelPromedioSort === 'desc'
          ? (b.promedio as number) - (a.promedio as number)
          : (a.promedio as number) - (b.promedio as number);
      if (diff !== 0) return diff;
      return a.ugelName.localeCompare(b.ugelName, 'es', { sensitivity: 'base' });
    });
  }, [baseUgelRows, ugelNivelLogroFilter, ugelPromedioSort]);

  // Vista consolidada a nivel UGEL o Regional completo (Admin)
  if (selectedUgelConsolidado) {
    const isAllRegional = selectedUgelConsolidado === '__ALL__';
    const ugelTitle = isAllRegional
      ? 'Toda la Región (Todas las UGELs)'
      : `UGEL ${regionTexto(selectedUgelConsolidado) || selectedUgelConsolidado}`;
    const ugelSummary = isAllRegional
      ? {
          totalIes: participatingDirectores.length,
          totalEstudiantes:
            typeof totalEstudiantesRegion === 'number' && totalEstudiantesRegion > 0
              ? totalEstudiantesRegion
              : totalEstudiantesParticipantes,
        }
      : ugelRows.find((r) => r.region === selectedUgelConsolidado);
    return (
      <div className="space-y-5">
        <div className="bg-slate-50/90 border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedUgelConsolidado(null)}
              className="
                inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px]
                rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-300
                hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200
                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2
                transition-colors duration-150 shrink-0 cursor-pointer shadow-2xs
              "
            >
              <MdArrowBack className="w-4 h-4" />
              <span>Volver al listado</span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  Consolidado General — {ugelTitle}
                </h3>
                {ugelSummary && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/80">
                    {ugelSummary.totalIes} I.E. · {ugelSummary.totalEstudiantes.toLocaleString('es-PE')} est.
                  </span>
                )}
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 truncate">
                Promedio y evolución consolidada de estudiantes de toda la UGEL
              </p>
            </div>
          </div>
        </div>

        <DirectorEvolucionEstudiantesTab
          key={`ugel-${selectedUgelConsolidado}`}
          evaluacion={evaluacion}
          matrizConfigGrados={matrizConfigGrados}
          evaluacionesDb={evaluacionesDb}
          dniDirector=""
          regionUgel={selectedUgelConsolidado}
          nombreDirector="Consolidado UGEL"
          nombreColegio={ugelTitle}
          currentEstudiantes={[]}
          yearSelected={yearSelected}
          monthSelected={monthSelected}
          docentesMap={docentesMap}
          preguntasRespuestas={preguntasRespuestas}
          allowExportAndPrint={allowExportAndPrint}
          includeQrInPdf={includeQrInPdf}
          includePhotosInPdf={includePhotosInPdf}
          showCategoriasOuterRing={showCategoriasOuterRing}
          canRefreshUgel={canChangeRegion}
        />
      </div>
    );
  }

  // Vista de detalle evolutivo para el colegio/director seleccionado
  if (selectedDirector) {
    const directorFullName =
      `${selectedDirector.nombres || ''} ${selectedDirector.apellidos || ''}`.trim() ||
      'Director(a)';
    const nombreColegio = selectedDirector.institucion || 'Institución Educativa';
    const ugelLabel = selectedDirector.region
      ? `UGEL ${regionTexto(selectedDirector.region) || selectedDirector.region}`
      : 'UGEL';

    return (
      <div className="space-y-5">
        {/* Barra superior de contexto y retorno al listado */}
        <div className="bg-slate-50/90 border border-slate-200/90 rounded-2xl p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSelectedDirectorDni(null)}
              className="
                inline-flex items-center justify-center gap-2 px-3.5 py-2 min-h-[40px]
                rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-300
                hover:bg-slate-100 hover:text-slate-900 active:bg-slate-200
                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2
                transition-colors duration-150 shrink-0 cursor-pointer shadow-2xs
              "
            >
              <MdArrowBack className="w-4 h-4" />
              <span>Volver al listado</span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                  {nombreColegio}
                </h3>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/80">
                  {ugelLabel}
                </span>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  {selectedDirector.totalEstudiantes} est.
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1">
                  <MdPerson className="w-4 h-4 text-slate-400" />
                  <strong>Director(a):</strong> {directorFullName}
                </span>
                <span className="text-slate-300">•</span>
                <span>DNI: {selectedDirector.dniDirector}</span>
                {selectedDirector.nivelDeInstitucion !== undefined && (
                  <>
                    <span className="text-slate-300">•</span>
                    <span>Nivel: {getNivelTexto(selectedDirector.nivelDeInstitucion)}</span>
                  </>
                )}
              </p>
            </div>
          </div>

          {/* Selector rápido para cambiar de institución sin salir del detalle */}
          {filteredDirectores.length > 1 && (
            <div className="flex items-center gap-2 shrink-0">
              <label
                htmlFor="quick-switch-ie-select"
                className="text-xs font-semibold text-slate-600 whitespace-nowrap"
              >
                Cambiar I.E.:
              </label>
              <select
                id="quick-switch-ie-select"
                value={selectedDirector.dniDirector}
                onChange={(e) => setSelectedDirectorDni(e.target.value)}
                className="
                  min-h-[40px] max-w-[260px] px-3 py-1.5 text-sm text-slate-800 bg-white
                  border border-slate-300 rounded-xl shadow-2xs
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1
                "
              >
                {filteredDirectores.map((dir) => (
                  <option key={dir.dniDirector} value={dir.dniDirector}>
                    {dir.institucion || dir.dniDirector} — {dir.nombres} {dir.apellidos}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        <DirectorEvolucionEstudiantesTab
          key={selectedDirector.dniDirector}
          evaluacion={evaluacion}
          matrizConfigGrados={matrizConfigGrados}
          evaluacionesDb={evaluacionesDb}
          dniDirector={selectedDirector.dniDirector}
          nombreDirector={directorFullName}
          nombreColegio={nombreColegio}
          currentEstudiantes={[]}
          yearSelected={yearSelected}
          monthSelected={monthSelected}
          docentesMap={docentesMap}
          preguntasRespuestas={preguntasRespuestas}
          allowExportAndPrint={allowExportAndPrint}
          includeQrInPdf={includeQrInPdf}
          includePhotosInPdf={includePhotosInPdf}
          showCategoriasOuterRing={showCategoriasOuterRing}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Cabecera descriptiva y métricas de participación */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-200/80 flex items-center justify-center shrink-0">
            <MdTimeline className="w-5 h-5 text-violet-600" />
          </div>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              {!canChangeRegion && listScope === 'ugel'
                ? `Evolución de Estudiantes — ${activeUgelLabel || 'Mi UGEL'}`
                : 'Evolución de Estudiantes por Institución Educativa'}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              {!canChangeRegion && listScope === 'ugel'
                ? 'Consolidado general longitudinal de los estudiantes pertenecientes a tu UGEL.'
                : 'Selecciona una institución educativa o director(a) participante para consultar la trayectoria longitudinal de sus estudiantes.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap shrink-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-violet-50 text-violet-700 border border-violet-200/70">
            <RiBuilding4Line className="w-3.5 h-3.5" />
            {filteredDirectores.length} I.E. participantes
          </span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
            <MdSchool className="w-3.5 h-3.5" />
            {(!canChangeRegion &&
            listScope === 'ugel' &&
            typeof totalEstudiantesRegion === 'number' &&
            totalEstudiantesRegion > 0
              ? totalEstudiantesRegion
              : totalEstudiantesParticipantes
            ).toLocaleString('es-PE')}{' '}
            estudiantes
          </span>
          <div className="inline-flex items-center rounded-xl bg-slate-100 p-1 border border-slate-200/80">
            <button
              type="button"
              onClick={() => setListScope('ugel')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                listScope === 'ugel'
                  ? 'bg-white text-violet-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {canChangeRegion ? 'Por UGEL' : 'Mi UGEL'}
            </button>
            <button
              type="button"
              onClick={() => setListScope('ie')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                listScope === 'ie'
                  ? 'bg-white text-violet-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Por Institución
            </button>
          </div>
          {canChangeRegion && (
            <button
              type="button"
              onClick={() => setSelectedUgelConsolidado('__ALL__')}
              className="
                inline-flex items-center gap-1.5 px-3.5 py-1.5 min-h-[36px] rounded-xl text-xs font-semibold
                text-white bg-violet-600 hover:bg-violet-700 active:bg-violet-800
                focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-2
                transition-colors cursor-pointer shadow-2xs
              "
              title="Ver consolidado global de toda la región (todas las UGELs)"
            >
              <MdTimeline className="w-4 h-4" />
              <span>Consolidado Regional</span>
            </button>
          )}
        </div>
      </div>

      {/* Estado de carga o detalle realtime pendiente */}
      {loadingDirectores ? (
        <div className="flex flex-col items-center justify-center py-14 px-4 bg-slate-50/70 rounded-2xl border border-slate-200/80">
          <RiLoader4Line className="w-8 h-8 text-blue-600 animate-spin mb-2" />
          <p className="text-sm font-medium text-slate-600">
            Cargando instituciones educativas y directores participantes...
          </p>
        </div>
      ) : isRealtimePendiente ? (
        <div className="flex flex-col items-center justify-center py-12 px-6 bg-slate-50 rounded-2xl border border-dashed border-slate-300 text-center gap-3">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-full">
            <RiBuilding4Line className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-base font-semibold text-slate-800">
              Detalle de instituciones pendiente de carga
            </h4>
            <p className="text-sm text-slate-600 max-w-md mt-1">
              Carga el padrón detallado de directores participantes para explorar la evolución de
              estudiantes por colegio.
            </p>
          </div>
          {onLoadRealtimeDetalle && (
            <button
              type="button"
              onClick={onLoadRealtimeDetalle}
              className="
                inline-flex items-center justify-center gap-2 px-4 py-2.5 min-h-[40px]
                rounded-xl text-sm font-semibold text-white bg-blue-600
                hover:bg-blue-700 active:bg-blue-800
                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2
                transition-colors cursor-pointer shadow-xs
              "
            >
              Cargar Instituciones Participantes
            </button>
          )}
        </div>
      ) : participatingDirectores.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-14 px-6 bg-slate-50/70 rounded-2xl border border-slate-200 text-center">
          <div className="p-3 bg-blue-50 text-blue-600 rounded-full mb-3">
            <RiBuilding4Line className="w-6 h-6" />
          </div>
          <h4 className="text-base font-semibold text-slate-800">
            No hay colegios participantes registrados
          </h4>
          <p className="text-sm text-slate-600 max-w-md mt-1">
            Aún no se registran directores ni instituciones educativas con estudiantes evaluados para
            este periodo.
          </p>
        </div>
      ) : !canChangeRegion && listScope === 'ugel' ? (
        activeUgelRegion ? (
          <DirectorEvolucionEstudiantesTab
            key={`especialista-ugel-${activeUgelRegion}`}
            evaluacion={evaluacion}
            matrizConfigGrados={matrizConfigGrados}
            evaluacionesDb={evaluacionesDb}
            dniDirector=""
            regionUgel={activeUgelRegion}
            nombreDirector="Consolidado UGEL"
            nombreColegio={activeUgelLabel || 'UGEL'}
            currentEstudiantes={[]}
            yearSelected={yearSelected}
            monthSelected={monthSelected}
            docentesMap={docentesMap}
            preguntasRespuestas={preguntasRespuestas}
            allowExportAndPrint={allowExportAndPrint}
            includeQrInPdf={includeQrInPdf}
            includePhotosInPdf={includePhotosInPdf}
            showCategoriasOuterRing={showCategoriasOuterRing}
            canRefreshUgel={canChangeRegion}
          />
        ) : (
          <div className="flex flex-col items-center justify-center py-14 px-6 bg-slate-50/70 rounded-2xl border border-slate-200 text-center">
            <p className="text-sm font-medium text-slate-600">
              No se encontró una UGEL asignada para tu perfil.
            </p>
          </div>
        )
      ) : (
        <>
          {/* Barra de búsqueda y filtros */}
          <div className="bg-slate-50/80 border border-slate-200/90 rounded-2xl p-3.5 sm:p-4 flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="relative flex-1 min-w-0">
              <MdSearch
                className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Buscar por institución, director(a), docente (nombres/apellidos) o DNI..."
                aria-label="Buscar por institución educativa, director, docente o DNI"
                className="
                  w-full min-h-[42px] pl-10 pr-24 py-2 text-sm text-slate-800 bg-white
                  border border-slate-300 rounded-xl
                  placeholder:text-slate-400
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:border-blue-500
                "
              />
              {searchTerm && (
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  {listScope === 'ie' && (
                    <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/80">
                      {filteredDirectores.length}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setSearchTerm('')}
                    aria-label="Limpiar búsqueda"
                    title="Limpiar búsqueda"
                    className="
                      p-1.5 rounded-lg text-slate-400
                      hover:text-slate-700 hover:bg-slate-100
                      focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer
                    "
                  >
                    <MdClose className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Filtro UGEL */}
              {canChangeRegion ? (
                <select
                  value={regionFilter}
                  onChange={(e) => setRegionFilter(e.target.value)}
                  aria-label="Filtrar por UGEL"
                  className="
                    min-h-[42px] px-3 py-2 text-sm text-slate-700 bg-white border border-slate-300 rounded-xl
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                  "
                >
                  <option value="all">Todas las UGEL</option>
                  {regiones.map((reg) => (
                    <option key={reg.id} value={String(reg.id)}>
                      UGEL {reg.region}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="inline-flex items-center min-h-[42px] px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl">
                  UGEL {regionTexto(userRegion) || userRegion || 'Asignada'}
                </span>
              )}

              {/* Filtro Nivel */}
              <select
                value={nivelFilter}
                onChange={(e) => setNivelFilter(e.target.value)}
                aria-label="Filtrar por nivel educativo"
                className="
                  min-h-[42px] px-3 py-2 text-sm text-slate-700 bg-white border border-slate-300 rounded-xl
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                "
              >
                <option value="all">Todos los niveles</option>
                {nivelInstitucion.map((n) => (
                  <option key={n.id} value={String(n.id)}>
                    {n.name.charAt(0).toUpperCase() + n.name.slice(1)}
                  </option>
                ))}
              </select>

              {/* Tamaño de página */}
              <select
                value={pageSize}
                onChange={(e) =>
                  setPageSize(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                aria-label="Cantidad de filas por página"
                className="
                  min-h-[42px] px-3 py-2 text-sm text-slate-700 bg-white border border-slate-300 rounded-xl
                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                "
              >
                <option value={15}>15 por pág.</option>
                <option value={25}>25 por pág.</option>
                <option value={50}>50 por pág.</option>
                <option value="all">Mostrar todos</option>
              </select>

              {(searchTerm ||
                nivelFilter !== 'all' ||
                nivelLogroFilter !== 'all' ||
                promedioSort !== 'none' ||
                ugelNivelLogroFilter !== 'all' ||
                ugelPromedioSort !== 'none' ||
                (canChangeRegion && regionFilter !== 'all')) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm('');
                    setNivelFilter('all');
                    setNivelLogroFilter('all');
                    setPromedioSort('none');
                    setUgelNivelLogroFilter('all');
                    setUgelPromedioSort('none');
                    if (canChangeRegion) setRegionFilter('all');
                  }}
                  className="
                    inline-flex items-center gap-1.5 min-h-[42px] px-3 py-2 rounded-xl text-xs font-semibold
                    text-rose-600 bg-white border border-rose-200 hover:bg-rose-50
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-rose-500 cursor-pointer
                  "
                >
                  <MdRestartAlt className="w-4 h-4" />
                  <span>Limpiar</span>
                </button>
              )}
            </div>
          </div>

          {/* Tabla responsiva de colegios/directores participantes */}
          {listScope === 'ugel' ? (
            <div
              tabIndex={0}
              role="region"
              aria-label="Consolidado de participación y promedio por UGEL"
              className={`${styles.tableWrapper} ${
                isNivelLogroMenuOpen || isPromedioSortMenuOpen ? 'min-h-[290px]' : ''
              } focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500`}
            >
              <table className={styles.responsiveTable}>
                <thead>
                  <tr>
                    <th
                      scope="col"
                      className={`${styles.stickyCorner} px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-left`}
                    >
                      UGEL
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right"
                    >
                      I.E. Participantes
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right"
                    >
                      Estudiantes
                    </th>
                    <th
                      scope="col"
                      className="relative px-3 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right whitespace-nowrap"
                    >
                      <div
                        ref={promedioSortMenuRef}
                        className="relative inline-flex items-center justify-end gap-1"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setIsNivelLogroMenuOpen(false);
                            setIsPromedioSortMenuOpen((prev) => !prev);
                          }}
                          aria-haspopup="listbox"
                          aria-expanded={isPromedioSortMenuOpen}
                          aria-label="Ordenar por promedio UGEL"
                          title={
                            ugelPromedioSort === 'desc'
                              ? 'Ordenado: Mayor a menor'
                              : ugelPromedioSort === 'asc'
                                ? 'Ordenado: Menor a mayor'
                                : 'Ordenar por promedio UGEL'
                          }
                          className={`
                            group inline-flex items-center gap-1 px-1.5 py-1 -mx-1.5 -my-1 rounded-lg
                            text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer
                            focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                            ${
                              ugelPromedioSort !== 'none' || isPromedioSortMenuOpen
                                ? 'bg-blue-50/90 text-blue-700'
                                : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900'
                            }
                          `}
                        >
                          <span>Promedio UGEL</span>
                          {ugelPromedioSort === 'desc' ? (
                            <MdArrowDownward
                              className="w-3.5 h-3.5 text-blue-600 shrink-0"
                              aria-hidden="true"
                            />
                          ) : ugelPromedioSort === 'asc' ? (
                            <MdArrowUpward
                              className="w-3.5 h-3.5 text-blue-600 shrink-0"
                              aria-hidden="true"
                            />
                          ) : (
                            <MdSwapVert
                              className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0"
                              aria-hidden="true"
                            />
                          )}
                        </button>

                        {ugelPromedioSort !== 'none' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setUgelPromedioSort('none');
                              setIsPromedioSortMenuOpen(false);
                            }}
                            aria-label="Quitar orden de promedio UGEL"
                            title="Quitar orden"
                            className="
                              p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/70
                              focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer
                            "
                          >
                            <MdClose className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {isPromedioSortMenuOpen && (
                          <div
                            role="listbox"
                            aria-label="Opciones de ordenamiento de promedio UGEL"
                            className="
                              absolute right-0 top-full mt-2 z-40 w-56 rounded-xl bg-white
                              border border-slate-200/90 shadow-lg ring-1 ring-slate-900/5
                              p-1.5 normal-case tracking-normal font-normal text-left
                            "
                          >
                            <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-100 mb-1">
                              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                Ordenar puntaje
                              </span>
                              {ugelPromedioSort !== 'none' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUgelPromedioSort('none');
                                    setIsPromedioSortMenuOpen(false);
                                  }}
                                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                                >
                                  Restablecer
                                </button>
                              )}
                            </div>

                            <button
                              type="button"
                              role="option"
                              aria-selected={ugelPromedioSort === 'none'}
                              onClick={() => {
                                setUgelPromedioSort('none');
                                setIsPromedioSortMenuOpen(false);
                              }}
                              className={`
                                w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs
                                transition-colors cursor-pointer
                                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                                ${
                                  ugelPromedioSort === 'none'
                                    ? 'bg-slate-100 text-slate-900 font-semibold'
                                    : 'text-slate-700 hover:bg-slate-50 font-medium'
                                }
                              `}
                            >
                              <span>Predeterminado (A–Z)</span>
                              {ugelPromedioSort === 'none' && (
                                <MdCheck className="w-4 h-4 text-blue-600 shrink-0" />
                              )}
                            </button>

                            <div className="my-1 border-t border-slate-100" />

                            <button
                              type="button"
                              role="option"
                              aria-selected={ugelPromedioSort === 'desc'}
                              onClick={() => {
                                setUgelPromedioSort('desc');
                                setIsPromedioSortMenuOpen(false);
                              }}
                              className={`
                                w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs
                                transition-colors cursor-pointer
                                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                                ${
                                  ugelPromedioSort === 'desc'
                                    ? 'bg-blue-50/80 text-blue-800 font-semibold'
                                    : 'text-slate-700 hover:bg-slate-50 font-medium'
                                }
                              `}
                            >
                              <span className="inline-flex items-center gap-2">
                                <MdArrowDownward
                                  className="w-4 h-4 text-emerald-600 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>Mayor a menor</span>
                              </span>
                              {ugelPromedioSort === 'desc' && (
                                <MdCheck className="w-4 h-4 text-blue-600 shrink-0" />
                              )}
                            </button>

                            <button
                              type="button"
                              role="option"
                              aria-selected={ugelPromedioSort === 'asc'}
                              onClick={() => {
                                setUgelPromedioSort('asc');
                                setIsPromedioSortMenuOpen(false);
                              }}
                              className={`
                                w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs
                                transition-colors cursor-pointer
                                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                                ${
                                  ugelPromedioSort === 'asc'
                                    ? 'bg-blue-50/80 text-blue-800 font-semibold'
                                    : 'text-slate-700 hover:bg-slate-50 font-medium'
                                }
                              `}
                            >
                              <span className="inline-flex items-center gap-2">
                                <MdArrowUpward
                                  className="w-4 h-4 text-amber-600 shrink-0"
                                  aria-hidden="true"
                                />
                                <span>Menor a mayor</span>
                              </span>
                              {ugelPromedioSort === 'asc' && (
                                <MdCheck className="w-4 h-4 text-blue-600 shrink-0" />
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </th>
                    <th
                      scope="col"
                      className="relative px-3 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-center whitespace-nowrap"
                    >
                      <div
                        ref={nivelLogroMenuRef}
                        className="relative inline-flex items-center justify-center gap-1"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setIsPromedioSortMenuOpen(false);
                            setIsNivelLogroMenuOpen((prev) => !prev);
                          }}
                          aria-haspopup="listbox"
                          aria-expanded={isNivelLogroMenuOpen}
                          aria-label="Filtrar UGEL por nivel de logro"
                          title={
                            ugelNivelLogroFilter !== 'all'
                              ? `Filtrado por: ${
                                  nivelLogroOptions.find((o) => o.key === ugelNivelLogroFilter)
                                    ?.label || ugelNivelLogroFilter
                                }`
                              : 'Filtrar UGEL por nivel de logro'
                          }
                          style={
                            ugelNivelLogroFilter !== 'all'
                              ? {
                                  backgroundColor: `color-mix(in srgb, ${getNivelLogroColors(ugelNivelLogroFilter).cssColor} 22%, white)`,
                                  color: getNivelLogroColors(ugelNivelLogroFilter).textColor,
                                }
                              : undefined
                          }
                          className={`
                            group inline-flex items-center gap-1 px-1.5 py-1 -mx-1.5 -my-1 rounded-lg
                            text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer
                            focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                            ${
                              ugelNivelLogroFilter !== 'all'
                                ? ''
                                : isNivelLogroMenuOpen
                                  ? 'bg-slate-200/70 text-slate-900'
                                  : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900'
                            }
                          `}
                        >
                          <span>Nivel</span>
                          <MdFilterList
                            className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                              ugelNivelLogroFilter !== 'all'
                                ? 'opacity-90'
                                : 'text-slate-400 group-hover:text-slate-700'
                            }`}
                            aria-hidden="true"
                          />
                        </button>

                        {ugelNivelLogroFilter !== 'all' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setUgelNivelLogroFilter('all');
                              setIsNivelLogroMenuOpen(false);
                            }}
                            aria-label="Quitar filtro de nivel de logro UGEL"
                            title="Quitar filtro"
                            className="
                              p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/70
                              focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer
                            "
                          >
                            <MdClose className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {isNivelLogroMenuOpen && (
                          <div
                            role="listbox"
                            aria-label="Opciones de nivel de logro UGEL"
                            className="
                              absolute right-0 top-full mt-2 z-40 w-56 rounded-xl bg-white
                              border border-slate-200/90 shadow-lg ring-1 ring-slate-900/5
                              p-1.5 normal-case tracking-normal font-normal text-left
                            "
                          >
                            <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-100 mb-1">
                              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                Filtrar nivel
                              </span>
                              {ugelNivelLogroFilter !== 'all' && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setUgelNivelLogroFilter('all');
                                    setIsNivelLogroMenuOpen(false);
                                  }}
                                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                                >
                                  Ver todos
                                </button>
                              )}
                            </div>

                            <button
                              type="button"
                              role="option"
                              aria-selected={ugelNivelLogroFilter === 'all'}
                              onClick={() => {
                                setUgelNivelLogroFilter('all');
                                setIsNivelLogroMenuOpen(false);
                              }}
                              className={`
                                w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs
                                transition-colors cursor-pointer
                                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                                ${
                                  ugelNivelLogroFilter === 'all'
                                    ? 'bg-slate-100 text-slate-900 font-semibold'
                                    : 'text-slate-700 hover:bg-slate-50 font-medium'
                                }
                              `}
                            >
                              <span className="flex items-center gap-2">
                                <span>Todos los niveles</span>
                                <span className="text-slate-400 font-medium">
                                  ({baseUgelRows.length})
                                </span>
                              </span>
                              {ugelNivelLogroFilter === 'all' && (
                                <MdCheck className="w-4 h-4 text-blue-600 shrink-0" />
                              )}
                            </button>

                            <div className="my-1 border-t border-slate-100" />

                            {nivelLogroOptions.map((opt) => {
                              const colors = getNivelLogroColors(opt.key);
                              const isSelected = ugelNivelLogroFilter === opt.key;
                              const count = ugelNivelLogroCounts.get(opt.key) || 0;

                              return (
                                <button
                                  key={opt.key}
                                  type="button"
                                  role="option"
                                  aria-selected={isSelected}
                                  onClick={() => {
                                    setUgelNivelLogroFilter(opt.key);
                                    setIsNivelLogroMenuOpen(false);
                                  }}
                                  className={`
                                    w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs
                                    transition-colors cursor-pointer
                                    focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                                    ${
                                      isSelected
                                        ? 'bg-slate-100/90 font-semibold'
                                        : 'hover:bg-slate-50 font-medium'
                                    }
                                  `}
                                >
                                  <span className="flex items-center gap-2 min-w-0">
                                    <span
                                      style={{
                                        backgroundColor: `color-mix(in srgb, ${colors.cssColor} 24%, white)`,
                                        color: colors.textColor,
                                      }}
                                      className="inline-flex items-center px-2 py-0.5 rounded-md font-semibold truncate"
                                    >
                                      {opt.label}
                                    </span>
                                    <span className="text-slate-400 font-medium shrink-0">
                                      ({count})
                                    </span>
                                  </span>
                                  {isSelected && (
                                    <MdCheck className="w-4 h-4 text-blue-600 shrink-0" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </th>
                    <th
                      scope="col"
                      className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right"
                    >
                      Acción
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ugelRows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-12 text-center">
                        <p className="text-sm font-medium text-slate-600">
                          No hay UGELs participantes para los filtros actuales.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    ugelRows.map((row) => (
                      <tr
                        key={row.region}
                        tabIndex={0}
                        onClick={() => setSelectedUgelConsolidado(row.region)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedUgelConsolidado(row.region);
                          }
                        }}
                        className="cursor-pointer hover:bg-violet-50/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-violet-500 transition-colors group"
                        title={`Clic para ver consolidado global de ${row.ugelName}`}
                      >
                        <th
                          scope="row"
                          data-label="UGEL"
                          className={`${styles.rowHeader} px-4 py-3.5 text-sm font-semibold text-slate-900 border-b border-slate-100 group-hover:text-violet-700 transition-colors`}
                        >
                          <div className="flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full bg-violet-500 shrink-0" />
                            <span>{highlightText(row.ugelName, searchTerm)}</span>
                          </div>
                        </th>
                        <td
                          data-label="I.E. Participantes"
                          className="px-4 py-3.5 text-sm font-medium text-slate-700 border-b border-slate-100 text-right whitespace-nowrap"
                        >
                          {row.totalIes.toLocaleString('es-PE')}
                        </td>
                        <td
                          data-label="Estudiantes"
                          className="px-4 py-3.5 text-sm text-slate-800 font-semibold border-b border-slate-100 text-right whitespace-nowrap"
                        >
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
                            {row.totalEstudiantes.toLocaleString('es-PE')}
                          </span>
                        </td>
                        <td
                          data-label="Promedio UGEL"
                          className="px-4 py-3.5 text-sm font-bold text-slate-800 border-b border-slate-100 text-right whitespace-nowrap"
                        >
                          {row.promedio !== null ? row.promedio.toFixed(1) : '-'}
                        </td>
                        <td
                          data-label="Nivel"
                          className="px-4 py-3.5 text-sm border-b border-slate-100 text-center whitespace-nowrap"
                        >
                          {row.nivelLogro ? (
                            <span
                              data-ugel-nivel-logro={row.nivelLogro.key}
                              style={{
                                backgroundColor: `color-mix(in srgb, ${row.nivelLogro.cssColor} 22%, white)`,
                                borderColor: `color-mix(in srgb, ${row.nivelLogro.cssColor} 55%, transparent)`,
                                color: row.nivelLogro.textColor,
                              }}
                              className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border"
                            >
                              {row.nivelLogro.label}
                            </span>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td
                          data-label="Acción"
                          className="px-4 py-3.5 text-sm border-b border-slate-100 text-right whitespace-nowrap"
                        >
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setRegionFilter(row.region);
                              setListScope('ie');
                            }}
                            className="
                              inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[38px]
                              rounded-lg text-xs sm:text-sm font-semibold text-slate-700 bg-white
                              border border-slate-300 hover:bg-slate-100 hover:text-slate-900
                              focus:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 focus-visible:ring-offset-1
                              transition-colors cursor-pointer shadow-2xs
                            "
                          >
                            <RiBuilding4Line className="w-4 h-4 text-slate-500" />
                            <span>Ver Instituciones</span>
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="space-y-3">
              {/* Filtro rápido de Nivel de Logro solo en pantallas muy estrechas donde se oculta el thead */}
              <div className="sm:hidden flex items-center justify-between gap-2 bg-slate-50/80 border border-slate-200/90 rounded-xl px-3 py-2">
                <label
                  htmlFor="mobile-nivel-logro-filter"
                  className="text-xs font-semibold text-slate-600 whitespace-nowrap"
                >
                  Nivel de Logro:
                </label>
                <select
                  id="mobile-nivel-logro-filter"
                  value={nivelLogroFilter}
                  onChange={(e) => setNivelLogroFilter(e.target.value)}
                  className="
                    flex-1 min-h-[38px] px-2.5 py-1 text-xs font-semibold text-slate-700 bg-white
                    border border-slate-300 rounded-lg
                    focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                  "
                >
                  <option value="all">Todos los niveles</option>
                  {nivelLogroOptions.map((opt) => (
                    <option key={opt.key} value={opt.key}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div
                tabIndex={0}
                role="region"
                aria-labelledby="especialista-evolucion-table-caption"
                className={`${styles.tableWrapper} ${
                  isNivelLogroMenuOpen || isPromedioSortMenuOpen ? 'min-h-[290px]' : ''
                } focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500`}
              >
                <table className={styles.responsiveTable}>
                  <caption id="especialista-evolucion-table-caption" className="sr-only">
                    Listado de instituciones educativas y directores participantes para consultar
                    evolución de estudiantes
                  </caption>
                  <thead>
                    <tr>
                      <th
                        scope="col"
                        className={`${styles.stickyCorner} px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600`}
                      >
                        Institución Educativa
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600"
                      >
                        Director(a)
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600"
                      >
                        DNI
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600"
                      >
                        UGEL
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600"
                      >
                        Nivel
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600"
                      >
                        Docentes
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right"
                      >
                        Estudiantes
                      </th>
                      <th
                        scope="col"
                        className="relative px-3 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right whitespace-nowrap"
                      >
                        <div
                          ref={promedioSortMenuRef}
                          className="relative inline-flex items-center justify-end gap-1"
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setIsNivelLogroMenuOpen(false);
                              setIsPromedioSortMenuOpen((prev) => !prev);
                            }}
                            aria-haspopup="listbox"
                            aria-expanded={isPromedioSortMenuOpen}
                            aria-label="Ordenar por promedio"
                            title={
                              promedioSort === 'desc'
                                ? 'Ordenado: Mayor a menor'
                                : promedioSort === 'asc'
                                  ? 'Ordenado: Menor a mayor'
                                  : 'Ordenar por promedio'
                            }
                            className={`
                              group inline-flex items-center gap-1 px-1.5 py-1 -mx-1.5 -my-1 rounded-lg
                              text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer
                              focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                              ${
                                promedioSort !== 'none' || isPromedioSortMenuOpen
                                  ? 'bg-blue-50/90 text-blue-700'
                                  : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900'
                              }
                            `}
                          >
                            <span>Promedio</span>
                            {promedioSort === 'desc' ? (
                              <MdArrowDownward
                                className="w-3.5 h-3.5 text-blue-600 shrink-0"
                                aria-hidden="true"
                              />
                            ) : promedioSort === 'asc' ? (
                              <MdArrowUpward
                                className="w-3.5 h-3.5 text-blue-600 shrink-0"
                                aria-hidden="true"
                              />
                            ) : (
                              <MdSwapVert
                                className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700 transition-colors shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </button>

                          {promedioSort !== 'none' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPromedioSort('none');
                                setIsPromedioSortMenuOpen(false);
                              }}
                              aria-label="Quitar orden de promedio"
                              title="Quitar orden"
                              className="
                                p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/70
                                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer
                              "
                            >
                              <MdClose className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {isPromedioSortMenuOpen && (
                            <div
                              role="listbox"
                              aria-label="Opciones de ordenamiento de promedio"
                              className="
                                absolute right-0 top-full mt-2 z-40 w-56 rounded-xl bg-white
                                border border-slate-200/90 shadow-lg ring-1 ring-slate-900/5
                                p-1.5 normal-case tracking-normal font-normal text-left
                              "
                            >
                              <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-100 mb-1">
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                  Ordenar puntaje
                                </span>
                                {promedioSort !== 'none' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setPromedioSort('none');
                                      setIsPromedioSortMenuOpen(false);
                                    }}
                                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                                  >
                                    Restablecer
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                role="option"
                                aria-selected={promedioSort === 'none'}
                                onClick={() => {
                                  setPromedioSort('none');
                                  setIsPromedioSortMenuOpen(false);
                                }}
                                className={`
                                  w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs
                                  transition-colors cursor-pointer
                                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                                  ${
                                    promedioSort === 'none'
                                      ? 'bg-slate-100 text-slate-900 font-semibold'
                                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                                  }
                                `}
                              >
                                <span>Predeterminado (A–Z)</span>
                                {promedioSort === 'none' && (
                                  <MdCheck className="w-4 h-4 text-blue-600 shrink-0" />
                                )}
                              </button>

                              <div className="my-1 border-t border-slate-100" />

                              <button
                                type="button"
                                role="option"
                                aria-selected={promedioSort === 'desc'}
                                onClick={() => {
                                  setPromedioSort('desc');
                                  setIsPromedioSortMenuOpen(false);
                                }}
                                className={`
                                  w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs
                                  transition-colors cursor-pointer
                                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                                  ${
                                    promedioSort === 'desc'
                                      ? 'bg-blue-50/80 text-blue-800 font-semibold'
                                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                                  }
                                `}
                              >
                                <span className="inline-flex items-center gap-2">
                                  <MdArrowDownward
                                    className="w-4 h-4 text-emerald-600 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>Mayor a menor</span>
                                </span>
                                {promedioSort === 'desc' && (
                                  <MdCheck className="w-4 h-4 text-blue-600 shrink-0" />
                                )}
                              </button>

                              <button
                                type="button"
                                role="option"
                                aria-selected={promedioSort === 'asc'}
                                onClick={() => {
                                  setPromedioSort('asc');
                                  setIsPromedioSortMenuOpen(false);
                                }}
                                className={`
                                  w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs
                                  transition-colors cursor-pointer
                                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                                  ${
                                    promedioSort === 'asc'
                                      ? 'bg-blue-50/80 text-blue-800 font-semibold'
                                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                                  }
                                `}
                              >
                                <span className="inline-flex items-center gap-2">
                                  <MdArrowUpward
                                    className="w-4 h-4 text-amber-600 shrink-0"
                                    aria-hidden="true"
                                  />
                                  <span>Menor a mayor</span>
                                </span>
                                {promedioSort === 'asc' && (
                                  <MdCheck className="w-4 h-4 text-blue-600 shrink-0" />
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      </th>
                      <th
                        scope="col"
                        className="relative px-3 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-center whitespace-nowrap"
                      >
                        <div ref={nivelLogroMenuRef} className="relative inline-flex items-center justify-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setIsPromedioSortMenuOpen(false);
                              setIsNivelLogroMenuOpen((prev) => !prev);
                            }}
                            aria-haspopup="listbox"
                            aria-expanded={isNivelLogroMenuOpen}
                            aria-label="Filtrar por nivel de logro"
                            title={
                              nivelLogroFilter !== 'all'
                                ? `Filtrado por: ${
                                    nivelLogroOptions.find((o) => o.key === nivelLogroFilter)
                                      ?.label || nivelLogroFilter
                                  }`
                                : 'Filtrar por nivel de logro'
                            }
                            style={
                              nivelLogroFilter !== 'all'
                                ? {
                                    backgroundColor: `color-mix(in srgb, ${getNivelLogroColors(nivelLogroFilter).cssColor} 22%, white)`,
                                    color: getNivelLogroColors(nivelLogroFilter).textColor,
                                  }
                                : undefined
                            }
                            className={`
                              group inline-flex items-center gap-1 px-1.5 py-1 -mx-1.5 -my-1 rounded-lg
                              text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer
                              focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                              ${
                                nivelLogroFilter !== 'all'
                                  ? ''
                                  : isNivelLogroMenuOpen
                                    ? 'bg-slate-200/70 text-slate-900'
                                    : 'text-slate-600 hover:bg-slate-200/50 hover:text-slate-900'
                              }
                            `}
                          >
                            <span>Nivel</span>
                            <MdFilterList
                              className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                                nivelLogroFilter !== 'all'
                                  ? 'opacity-90'
                                  : 'text-slate-400 group-hover:text-slate-700'
                              }`}
                              aria-hidden="true"
                            />
                          </button>

                          {nivelLogroFilter !== 'all' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setNivelLogroFilter('all');
                                setIsNivelLogroMenuOpen(false);
                              }}
                              aria-label="Quitar filtro de nivel de logro"
                              title="Quitar filtro"
                              className="
                                p-0.5 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-200/70
                                focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer
                              "
                            >
                              <MdClose className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {isNivelLogroMenuOpen && (
                            <div
                              role="listbox"
                              aria-label="Opciones de nivel de logro"
                              className="
                                absolute right-0 top-full mt-2 z-40 w-56 rounded-xl bg-white
                                border border-slate-200/90 shadow-lg ring-1 ring-slate-900/5
                                p-1.5 normal-case tracking-normal font-normal
                              "
                            >
                              <div className="flex items-center justify-between px-2.5 py-1.5 border-b border-slate-100 mb-1">
                                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                                  Filtrar nivel
                                </span>
                                {nivelLogroFilter !== 'all' && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setNivelLogroFilter('all');
                                      setIsNivelLogroMenuOpen(false);
                                    }}
                                    className="text-xs font-semibold text-blue-600 hover:text-blue-800 cursor-pointer"
                                  >
                                    Ver todos
                                  </button>
                                )}
                              </div>

                              <button
                                type="button"
                                role="option"
                                aria-selected={nivelLogroFilter === 'all'}
                                onClick={() => {
                                  setNivelLogroFilter('all');
                                  setIsNivelLogroMenuOpen(false);
                                }}
                                className={`
                                  w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs
                                  transition-colors cursor-pointer
                                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                                  ${
                                    nivelLogroFilter === 'all'
                                      ? 'bg-slate-100 text-slate-900 font-semibold'
                                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                                  }
                                `}
                              >
                                <span className="flex items-center gap-2">
                                  <span>Todos los niveles</span>
                                  <span className="text-slate-400 font-medium">
                                    ({baseFilteredDirectores.length})
                                  </span>
                                </span>
                                {nivelLogroFilter === 'all' && (
                                  <MdCheck className="w-4 h-4 text-blue-600 shrink-0" />
                                )}
                              </button>

                              <div className="my-1 border-t border-slate-100" />

                              {nivelLogroOptions.map((opt) => {
                                const colors = getNivelLogroColors(opt.key);
                                const isSelected = nivelLogroFilter === opt.key;
                                const count = nivelLogroCounts.get(opt.key) || 0;

                                return (
                                  <button
                                    key={opt.key}
                                    type="button"
                                    role="option"
                                    aria-selected={isSelected}
                                    onClick={() => {
                                      setNivelLogroFilter(opt.key);
                                      setIsNivelLogroMenuOpen(false);
                                    }}
                                    className={`
                                      w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs
                                      transition-colors cursor-pointer
                                      focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500
                                      ${
                                        isSelected
                                          ? 'bg-slate-100/90 font-semibold'
                                          : 'hover:bg-slate-50 font-medium'
                                      }
                                    `}
                                  >
                                    <span className="flex items-center gap-2 min-w-0">
                                      <span
                                        style={{
                                          backgroundColor: `color-mix(in srgb, ${colors.cssColor} 24%, white)`,
                                          color: colors.textColor,
                                        }}
                                        className="inline-flex items-center px-2 py-0.5 rounded-md font-semibold truncate"
                                      >
                                        {opt.label}
                                      </span>
                                      <span className="text-slate-400 font-medium shrink-0">
                                        ({count})
                                      </span>
                                    </span>
                                    {isSelected && (
                                      <MdCheck className="w-4 h-4 text-blue-600 shrink-0" />
                                    )}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      </th>
                      <th
                        scope="col"
                        className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 text-right"
                      >
                        Acción
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredDirectores.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="px-6 py-12 text-center">
                          <div className="flex flex-col items-center justify-center gap-2">
                            <div className="p-3 bg-slate-100 text-slate-500 rounded-full">
                              <MdSearch className="w-6 h-6" />
                            </div>
                            <h4 className="text-base font-semibold text-slate-800">
                              Sin coincidencias para los filtros actuales
                            </h4>
                            <p className="text-sm text-slate-600">
                              Prueba con otro término de búsqueda o restablece los filtros de UGEL,
                              nivel educativo y nivel de logro.
                            </p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      paginatedDirectores.map((dir) => {
                        const dirDni = String(dir.dniDirector || '').trim();
                        const fullName =
                          `${dir.nombres || ''} ${dir.apellidos || ''}`.trim() || 'Director(a)';
                        const institucion = dir.institucion || 'Institución Educativa';
                        const ugelName = dir.region ? regionTexto(dir.region) || dir.region : '-';
                        const docentesList = docentesByDirectorDni.get(dirDni) || [];
                        const isExpandedDocentes = Boolean(expandedDocentesDnis[dirDni]);
                        const orderedDocentes =
                          searchTokens.length > 0
                            ? [
                                ...docentesList.filter((docItem) =>
                                  matchesAllTokens(getDocenteSearchHaystack(docItem), searchTokens)
                                ),
                                ...docentesList.filter(
                                  (docItem) =>
                                    !matchesAllTokens(
                                      getDocenteSearchHaystack(docItem),
                                      searchTokens
                                    )
                                ),
                              ]
                            : docentesList;
                        const matchingDocentesCount =
                          searchTokens.length > 0
                            ? orderedDocentes.filter((docItem) =>
                                matchesAllTokens(getDocenteSearchHaystack(docItem), searchTokens)
                              ).length
                            : 0;
                        const defaultVisibleCount = Math.max(2, matchingDocentesCount);
                        const visibleDocentes = isExpandedDocentes
                          ? orderedDocentes
                          : orderedDocentes.slice(0, defaultVisibleCount);
                        const hiddenDocentesCount = Math.max(
                          0,
                          orderedDocentes.length - visibleDocentes.length
                        );
                        const nivelLogro = nivelLogroByDirectorDni.get(dirDni) || null;

                        return (
                          <tr key={dir.dniDirector} className="transition-colors">
                            <th
                              scope="row"
                              className={`${styles.rowHeader} px-4 py-3.5 text-sm text-slate-900 border-b border-slate-100`}
                            >
                              <div className="flex flex-col">
                                <span className="font-semibold text-slate-900 leading-snug">
                                  {highlightText(institucion, searchTerm)}
                                </span>
                                {dir.distrito && (
                                  <span className="text-xs font-normal text-slate-500 mt-0.5">
                                    {highlightText(dir.distrito, searchTerm)}
                                  </span>
                                )}
                              </div>
                            </th>
                            <td
                              data-label="Director(a)"
                              className="px-4 py-3.5 text-sm text-slate-700 border-b border-slate-100 uppercase"
                            >
                              {highlightText(fullName, searchTerm)}
                            </td>
                            <td
                              data-label="DNI"
                              className="px-4 py-3.5 text-sm font-medium text-slate-600 border-b border-slate-100 whitespace-nowrap"
                            >
                              {highlightText(dir.dniDirector, searchTerm)}
                            </td>
                            <td
                              data-label="UGEL"
                              className="px-4 py-3.5 text-sm text-slate-700 border-b border-slate-100 whitespace-nowrap"
                            >
                              {ugelName !== '-' ? `UGEL ${ugelName}` : '-'}
                            </td>
                            <td
                              data-label="Nivel"
                              className="px-4 py-3.5 text-sm text-slate-600 border-b border-slate-100"
                            >
                              {getNivelTexto(dir.nivelDeInstitucion)}
                            </td>
                            <td
                              data-label="Docentes"
                              className="px-4 py-3.5 text-sm text-slate-700 border-b border-slate-100 min-w-[220px] max-w-[300px]"
                            >
                              {loadingDocentes && docentesList.length === 0 ? (
                                <span className="text-xs text-slate-400 italic">Cargando...</span>
                              ) : docentesList.length === 0 ? (
                                <span className="text-slate-400">-</span>
                              ) : (
                                <div className="flex flex-col gap-1.5 items-start">
                                  {visibleDocentes.map((docItem, idx) => {
                                    const docNombre = formatDocenteNombre(docItem);
                                    const docDni = String(
                                      docItem.dniDocente || docItem.dni || ''
                                    ).trim();
                                    const docEst = Number(docItem.totalEstudiantes) || 0;
                                    const seccionesTexto = formatDocenteSecciones(docItem);
                                    const isDocenteMatch =
                                      searchTokens.length > 0 &&
                                      matchesAllTokens(
                                        getDocenteSearchHaystack(docItem),
                                        searchTokens
                                      );

                                    return (
                                      <div
                                        key={docDni || `${docNombre}-${idx}`}
                                        data-docente-match={isDocenteMatch ? 'true' : undefined}
                                        className={`flex flex-col gap-0.5 px-2.5 py-1.5 rounded-lg border w-full transition-colors ${
                                          isDocenteMatch
                                            ? 'bg-amber-50/50 border-amber-300/90 ring-1 ring-amber-200/70'
                                            : 'bg-slate-50/90 border-slate-200/80'
                                        }`}
                                      >
                                        <div className="flex items-center justify-between gap-1.5">
                                          <span
                                            title={docNombre.toUpperCase()}
                                            className="text-xs font-semibold text-slate-800 uppercase truncate"
                                          >
                                            {highlightText(docNombre, searchTerm)}
                                          </span>
                                          {docEst > 0 && (
                                            <span
                                              title={`${docEst} estudiantes evaluados`}
                                              className="text-xs font-semibold text-blue-700 shrink-0"
                                            >
                                              ({docEst})
                                            </span>
                                          )}
                                        </div>
                                        {(docDni || seccionesTexto) && (
                                          <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 text-xs text-slate-500">
                                            {docDni && (
                                              <span className="font-medium whitespace-nowrap">
                                                DNI:{' '}
                                                <span className="text-slate-700">
                                                  {highlightText(docDni, searchTerm)}
                                                </span>
                                              </span>
                                            )}
                                            {seccionesTexto && (
                                              <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-violet-50 text-violet-700 border border-violet-200/70 font-semibold leading-none whitespace-nowrap">
                                                Sec. {seccionesTexto}
                                              </span>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                  {orderedDocentes.length > defaultVisibleCount && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedDocentesDnis((prev) => ({
                                          ...prev,
                                          [dirDni]: !prev[dirDni],
                                        }))
                                      }
                                      className="
                                        text-xs font-semibold text-blue-600 hover:text-blue-800
                                        hover:underline focus:outline-none focus-visible:ring-2
                                        focus-visible:ring-blue-500 rounded px-1 cursor-pointer
                                      "
                                    >
                                      {isExpandedDocentes
                                        ? 'Ver menos'
                                        : `+${hiddenDocentesCount} más`}
                                    </button>
                                  )}
                                </div>
                              )}
                            </td>
                            <td
                              data-label="Estudiantes"
                              className="px-4 py-3.5 text-sm text-slate-800 font-semibold border-b border-slate-100 text-right whitespace-nowrap"
                            >
                              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200/70">
                                {(Number(dir.totalEstudiantes) || 0).toLocaleString('es-PE')}
                              </span>
                            </td>
                            <td
                              data-label="Promedio"
                              className="px-4 py-3.5 text-sm font-semibold text-slate-700 border-b border-slate-100 text-right whitespace-nowrap"
                            >
                              {dir.promedioGlobal && dir.promedioGlobal > 0
                                ? Number(dir.promedioGlobal).toFixed(1)
                                : '-'}
                            </td>
                            <td
                              data-label="Nivel de Logro"
                              className="px-4 py-3.5 text-sm border-b border-slate-100 text-center whitespace-nowrap"
                            >
                              {nivelLogro ? (
                                <span
                                  data-nivel-logro={nivelLogro.key}
                                  style={{
                                    backgroundColor: `color-mix(in srgb, ${nivelLogro.cssColor} 22%, white)`,
                                    borderColor: `color-mix(in srgb, ${nivelLogro.cssColor} 55%, transparent)`,
                                    color: nivelLogro.textColor,
                                  }}
                                  className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border"
                                >
                                  {nivelLogro.label}
                                </span>
                              ) : (
                                <span className="text-slate-400">-</span>
                              )}
                            </td>
                            <td
                              data-label="Acción"
                              className="px-4 py-3.5 text-sm border-b border-slate-100 text-right whitespace-nowrap"
                            >
                              <button
                                type="button"
                                onClick={() => setSelectedDirectorDni(dir.dniDirector)}
                                className="
                                  inline-flex items-center justify-center gap-1.5 px-3.5 py-2 min-h-[40px]
                                  rounded-lg text-xs sm:text-sm font-semibold text-white bg-blue-600
                                  hover:bg-blue-700 active:bg-blue-800
                                  focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2
                                  transition-colors cursor-pointer shadow-2xs
                                "
                              >
                                <MdVisibility className="w-4 h-4" />
                                <span>Ver evolución</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Paginación */}
              {pageSize !== 'all' && totalPages > 1 && (
                <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                  <span className="text-xs sm:text-sm text-slate-600 font-medium">
                    Mostrando {currentPage * Number(pageSize) + 1} a{' '}
                    {Math.min((currentPage + 1) * Number(pageSize), filteredDirectores.length)} de{' '}
                    {filteredDirectores.length} instituciones participantes
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
                      disabled={currentPage === 0}
                      className="
                        px-3 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold
                        border border-slate-300 bg-white text-slate-700
                        hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed
                        focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer
                      "
                    >
                      ← Anterior
                    </button>
                    <span className="text-xs sm:text-sm font-semibold text-slate-700 px-2">
                      Página {currentPage + 1} de {totalPages}
                    </span>
                    <button
                      type="button"
                      onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
                      disabled={currentPage >= totalPages - 1}
                      className="
                        px-3 py-2 min-h-[40px] rounded-xl text-xs sm:text-sm font-semibold
                        border border-slate-300 bg-white text-slate-700
                        hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed
                        focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 cursor-pointer
                      "
                    >
                      Siguiente →
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default EspecialistaEvolucionEstudiantesTab;
