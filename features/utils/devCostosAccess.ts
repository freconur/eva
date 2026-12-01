export const DEVELOPER_COSTOS_DNI = '47163626';

/**
 * Verifica estrictamente que el usuario autenticado tenga rol 4 (Administrador)
 * y pertenezca al desarrollador autorizado (DNI: 47163626).
 */
export function isDeveloperCostosUser(currentUserData: any): boolean {
  if (!currentUserData || Object.keys(currentUserData).length === 0) {
    return false;
  }

  const userRol = currentUserData?.rol ?? currentUserData?.perfil?.rol;
  const isAdmin = Number(userRol) === 4;
  if (!isAdmin) return false;

  const dni = String(currentUserData?.dni || '').trim();
  const id = String(currentUserData?.id || '').trim();
  const docNum = String(currentUserData?.documento || '').trim();
  const email = String(currentUserData?.email || '').trim();

  return (
    dni === DEVELOPER_COSTOS_DNI ||
    id === DEVELOPER_COSTOS_DNI ||
    docNum === DEVELOPER_COSTOS_DNI ||
    email.includes(DEVELOPER_COSTOS_DNI)
  );
}
