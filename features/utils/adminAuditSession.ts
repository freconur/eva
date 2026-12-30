/**
 * Verifica si existe una sesión activa de auditoría iniciada por un Administrador (rol 4).
 *
 * - Si existe `real_admin_user`, valida que sea JSON válido con `rol === 4`.
 * - Si solo existe `audited_user` (flujos heredados / pruebas), valida que no sea vacío ni `'false'` / `'null'`.
 */
export const isAdminAuditSession = (): boolean => {
  if (typeof window === 'undefined') return false;

  try {
    const realAdminStr = sessionStorage.getItem('real_admin_user');
    if (realAdminStr) {
      const realAdmin = JSON.parse(realAdminStr);
      const rol = Number(realAdmin?.rol ?? realAdmin?.perfil?.rol);
      return rol === 4;
    }

    const auditedStr = sessionStorage.getItem('audited_user');
    if (!auditedStr) return false;
    const normalized = auditedStr.trim().toLowerCase();
    return normalized !== '' && normalized !== 'false' && normalized !== 'null';
  } catch {
    return false;
  }
};
