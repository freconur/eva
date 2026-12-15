import {
  InicioRoleKey,
  resolveInicioRoleKey,
} from '@/components/inicio/inicioWelcomeMessages';

export type MiCuentaRoleKey = InicioRoleKey;

export type ProfileSubtitlesByRole = Partial<Record<MiCuentaRoleKey, string>>;

export const DEFAULT_PROFILE_SUBTITLE = 'Mi perfil institucional';

export const DEFAULT_PROFILE_SUBTITLES_BY_ROLE: Record<MiCuentaRoleKey, string> = {
  especialista: DEFAULT_PROFILE_SUBTITLE,
  director: DEFAULT_PROFILE_SUBTITLE,
  docente: DEFAULT_PROFILE_SUBTITLE,
  regional: DEFAULT_PROFILE_SUBTITLE,
  admin: DEFAULT_PROFILE_SUBTITLE,
};

export const MI_CUENTA_PROFILE_ROLES: Array<{
  key: MiCuentaRoleKey;
  label: string;
  helper: string;
}> = [
  {
    key: 'especialista',
    label: 'Especialista UGEL',
    helper: 'Texto mostrado sobre el nombre en /mi-cuenta para los especialistas de UGEL.',
  },
  {
    key: 'director',
    label: 'Director',
    helper: 'Texto mostrado sobre el nombre en /mi-cuenta para los directores de I.E.',
  },
  {
    key: 'docente',
    label: 'Docente',
    helper: 'Texto mostrado sobre el nombre en /mi-cuenta para los docentes de aula.',
  },
  {
    key: 'regional',
    label: 'Especialista Regional',
    helper: 'Texto mostrado sobre el nombre en /mi-cuenta para los especialistas regionales.',
  },
  {
    key: 'admin',
    label: 'Especialista DREP',
    helper: 'Texto mostrado sobre el nombre en /mi-cuenta para el perfil DREP / Administrador.',
  },
];

export const resolveMiCuentaRoleKey = (rolNum?: number): MiCuentaRoleKey =>
  resolveInicioRoleKey(rolNum);

export const getDefaultProfileSubtitle = (roleKey: MiCuentaRoleKey): string =>
  DEFAULT_PROFILE_SUBTITLES_BY_ROLE[roleKey];

export const normalizeProfileSubtitles = (raw: unknown): ProfileSubtitlesByRole => {
  if (!raw || typeof raw !== 'object') return {};
  const source = raw as Record<string, unknown>;
  const normalized: ProfileSubtitlesByRole = {};

  for (const { key } of MI_CUENTA_PROFILE_ROLES) {
    const value = source[key];
    if (typeof value === 'string') {
      const trimmed = value.trim();
      if (trimmed !== '' && trimmed !== getDefaultProfileSubtitle(key)) {
        normalized[key] = trimmed;
      }
    }
  }

  return normalized;
};

export const buildEditableProfileSubtitleDrafts = (
  saved: ProfileSubtitlesByRole
): Record<MiCuentaRoleKey, string> => ({
  especialista: saved.especialista || DEFAULT_PROFILE_SUBTITLES_BY_ROLE.especialista,
  director: saved.director || DEFAULT_PROFILE_SUBTITLES_BY_ROLE.director,
  docente: saved.docente || DEFAULT_PROFILE_SUBTITLES_BY_ROLE.docente,
  regional: saved.regional || DEFAULT_PROFILE_SUBTITLES_BY_ROLE.regional,
  admin: saved.admin || DEFAULT_PROFILE_SUBTITLES_BY_ROLE.admin,
});

export const resolveEffectiveProfileSubtitle = (
  roleKey: MiCuentaRoleKey,
  saved: ProfileSubtitlesByRole
): string => {
  const custom = saved[roleKey];
  if (typeof custom === 'string' && custom.trim() !== '') {
    return custom.trim();
  }
  return getDefaultProfileSubtitle(roleKey);
};

export const serializeProfileSubtitles = (
  subtitles: ProfileSubtitlesByRole
): Record<MiCuentaRoleKey, string> => ({
  admin: subtitles.admin ?? '',
  especialista: subtitles.especialista ?? '',
  director: subtitles.director ?? '',
  docente: subtitles.docente ?? '',
  regional: subtitles.regional ?? '',
});
