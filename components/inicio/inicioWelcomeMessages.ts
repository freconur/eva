export type InicioWelcomeRoleKey =
  | 'admin'
  | 'especialista'
  | 'director'
  | 'docente'
  | 'regional';

export type InicioRoleKey = InicioWelcomeRoleKey;

export type WelcomeMessagesByRole = Partial<Record<InicioWelcomeRoleKey, string>>;

export const DEFAULT_WELCOME_MESSAGES_BY_ROLE: Record<InicioWelcomeRoleKey, string> = {
  especialista:
    'Bienvenido, líder de transformación territorial, a GestorLaB, un espacio del ecosistema CompetenceLaB orientado al acompañamiento pedagógico y la mejora continua en tu UGEL.',
  director:
    'Bienvenido, líder pedagógico institucional, a GestorLaB, un espacio del ecosistema CompetenceLaB para fortalecer la gestión escolar y el progreso de los aprendizajes en tu I.E.',
  docente:
    'Bienvenido, docente comprometido con el aprendizaje, a GestorLaB, un espacio del ecosistema CompetenceLaB diseñado para potenciar tu práctica pedagógica en el aula.',
  regional:
    'Bienvenido, especialista regional, a GestorLaB, un espacio del ecosistema CompetenceLaB para el seguimiento estratégico y la articulación educativa a nivel regional.',
  admin:
    'Bienvenido, Especialista DREP, a GestorLaB, un espacio del ecosistema CompetenceLaB para conducir la estrategia regional y la mejora continua de los aprendizajes.',
};

export const INICIO_WELCOME_ROLES: Array<{
  key: InicioWelcomeRoleKey;
  label: string;
  helper: string;
}> = [
  {
    key: 'especialista',
    label: 'Especialista UGEL',
    helper: 'Texto mostrado en /inicio para los especialistas de UGEL.',
  },
  {
    key: 'director',
    label: 'Director',
    helper: 'Texto mostrado en /inicio para los directores de instituciones educativas.',
  },
  {
    key: 'docente',
    label: 'Docente',
    helper: 'Texto mostrado en /inicio para los docentes de aula.',
  },
  {
    key: 'regional',
    label: 'Especialista Regional',
    helper: 'Texto mostrado en /inicio para los especialistas regionales.',
  },
  {
    key: 'admin',
    label: 'Especialista DREP',
    helper: 'Texto mostrado en /inicio para el perfil DREP / Administrador.',
  },
];

export const getDefaultWelcomeText = (roleKey: InicioWelcomeRoleKey): string =>
  DEFAULT_WELCOME_MESSAGES_BY_ROLE[roleKey];

export const resolveInicioRoleKey = (rolNum?: number): InicioWelcomeRoleKey => {
  if (rolNum === 1) return 'especialista';
  if (rolNum === 2) return 'director';
  if (rolNum === 3) return 'docente';
  if (rolNum === 5) return 'regional';
  return 'admin';
};

export const normalizeWelcomeMessages = (raw: unknown): WelcomeMessagesByRole => {
  if (!raw || typeof raw !== 'object') return {};
  const source = raw as Record<string, unknown>;
  const normalized: WelcomeMessagesByRole = {};

  for (const { key } of INICIO_WELCOME_ROLES) {
    const value = source[key];
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed !== '' && trimmed !== getDefaultWelcomeText(key)) {
        normalized[key] = trimmed;
      }
    }
  }

  return normalized;
};

export const buildEditableWelcomeDrafts = (
  saved: WelcomeMessagesByRole
): Record<InicioWelcomeRoleKey, string> => ({
  especialista: saved.especialista || DEFAULT_WELCOME_MESSAGES_BY_ROLE.especialista,
  director: saved.director || DEFAULT_WELCOME_MESSAGES_BY_ROLE.director,
  docente: saved.docente || DEFAULT_WELCOME_MESSAGES_BY_ROLE.docente,
  regional: saved.regional || DEFAULT_WELCOME_MESSAGES_BY_ROLE.regional,
  admin: saved.admin || DEFAULT_WELCOME_MESSAGES_BY_ROLE.admin,
});

export const resolveEffectiveWelcomeText = (
  roleKey: InicioWelcomeRoleKey,
  saved: WelcomeMessagesByRole
): string => {
  const custom = saved[roleKey];
  if (typeof custom === 'string' && custom.trim() !== '') {
    return custom.trim();
  }
  return getDefaultWelcomeText(roleKey);
};

export interface WelcomeTextSegment {
  text: string;
  kind: 'plain' | 'bold' | 'accent';
}

const DEFAULT_HIGHLIGHT_RE = /(GestorLaB|CompetenceLaB)/g;
const INLINE_FORMAT_RE = /(\*\*[^*\n]+\*\*|\[\[[^\]\n]+\]\])/g;

const splitDefaultHighlights = (plainChunk: string): WelcomeTextSegment[] => {
  if (!plainChunk) return [];
  return plainChunk
    .split(DEFAULT_HIGHLIGHT_RE)
    .filter(Boolean)
    .map((part) => {
      if (part === 'GestorLaB') {
        return { text: part, kind: 'accent' as const };
      }
      if (part === 'CompetenceLaB') {
        return { text: part, kind: 'bold' as const };
      }
      return { text: part, kind: 'plain' as const };
    });
};

export const parseWelcomeMessageSegments = (text: string): WelcomeTextSegment[] => {
  if (!text) return [];
  const rawParts = text.split(INLINE_FORMAT_RE);
  const segments: WelcomeTextSegment[] = [];

  for (const part of rawParts) {
    if (!part) continue;
    if (part.startsWith('**') && part.endsWith('**') && part.length > 4) {
      segments.push({ text: part.slice(2, -2), kind: 'bold' });
    } else if (part.startsWith('[[') && part.endsWith(']]') && part.length > 4) {
      segments.push({ text: part.slice(2, -2), kind: 'accent' });
    } else {
      segments.push(...splitDefaultHighlights(part));
    }
  }

  return segments;
};
