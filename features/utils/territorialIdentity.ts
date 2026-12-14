import { regionTexto, rolTexto } from '@/fuctions/regiones';

export interface TerritorialIdentity {
  rolNum?: number;
  isDrep: boolean;
  isRegionalOrDrep: boolean;
  roleLabel: string;
  topLine: string;
  bottomLine: string;
  displayLabel: string;
  jurisdictionLabel: string;
  contextFieldLabel: string;
  contextFieldValue: string | null;
}

const toTitleCase = (str?: string): string => {
  if (!str) return '';
  return str
    .toLowerCase()
    .split(' ')
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
};

export const resolveTerritorialIdentity = (
  userData: any,
  ugelPrefix = 'ugel'
): TerritorialIdentity => {
  const rolRaw =
    userData?.perfil?.rol !== undefined ? userData.perfil.rol : userData?.rol;
  const rolNum =
    rolRaw !== undefined && rolRaw !== null && !Number.isNaN(Number(rolRaw))
      ? Number(rolRaw)
      : undefined;

  const isDrep = rolNum === 4;
  const isRegionalOrDrep = rolNum === 4 || rolNum === 5;

  const regionName =
    userData?.region !== undefined && userData?.region !== null
      ? regionTexto(userData.region)
      : undefined;

  let roleLabel = 'Usuario';
  if (isDrep) {
    roleLabel = 'DREP';
  } else if (rolNum === 5) {
    roleLabel = 'Especialista Regional';
  } else if (rolNum !== undefined) {
    roleLabel =
      rolTexto(rolNum) ||
      (userData?.perfil?.nombre ? toTitleCase(String(userData.perfil.nombre)) : '') ||
      'Usuario';
  } else if (userData?.perfil?.nombre) {
    roleLabel = toTitleCase(String(userData.perfil.nombre));
  }

  // El rol DREP representa la Dirección Regional de Educación de Puno (no una UGEL específica)
  if (isDrep) {
    return {
      rolNum,
      isDrep: true,
      isRegionalOrDrep: true,
      roleLabel,
      topLine: 'Dirección Regional',
      bottomLine: 'de Educación de Puno',
      displayLabel: 'Dirección Regional de Educación de Puno',
      jurisdictionLabel: 'Dirección Regional de Educación de Puno',
      contextFieldLabel: 'Jurisdicción',
      contextFieldValue: 'Dirección Regional de Educación de Puno',
    };
  }

  if (regionName) {
    const cleanRegion = regionName.replace(/^UGEL\s*/i, '');
    const prefixUpper = (ugelPrefix.trim() || 'ugel').toUpperCase();
    return {
      rolNum,
      isDrep: false,
      isRegionalOrDrep,
      roleLabel,
      topLine: prefixUpper,
      bottomLine: regionName,
      displayLabel: `${prefixUpper} ${regionName}`,
      jurisdictionLabel: `UGEL ${cleanRegion}`,
      contextFieldLabel: 'UGEL',
      contextFieldValue: `UGEL ${cleanRegion}`,
    };
  }

  if (rolNum === 5) {
    return {
      rolNum,
      isDrep: false,
      isRegionalOrDrep: true,
      roleLabel,
      topLine: 'Dirección Regional',
      bottomLine: 'de Educación de Puno',
      displayLabel: 'Dirección Regional de Educación de Puno',
      jurisdictionLabel: 'Dirección Regional de Educación de Puno',
      contextFieldLabel: 'Jurisdicción',
      contextFieldValue: 'Dirección Regional de Educación de Puno',
    };
  }

  return {
    rolNum,
    isDrep: false,
    isRegionalOrDrep: false,
    roleLabel,
    topLine: 'ÁMBITO',
    bottomLine: 'Educativo',
    displayLabel: 'Ámbito Educativo Regional',
    jurisdictionLabel: 'Ámbito Educativo Regional',
    contextFieldLabel: 'Ámbito',
    contextFieldValue: null,
  };
};
