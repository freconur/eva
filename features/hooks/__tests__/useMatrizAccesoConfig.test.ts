import {
  DEFAULT_MATRIZ_ACCESO_ROLES,
  MatrizAccesoRolesConfig,
  canRoleAccessMatriz,
  canUserAccessMatriz,
  getAllowedMatrizGradoIds,
  getAllowedMatrizNiveles,
  getMatrizScopeUgelId,
  getUserInstitutionLevels,
  isAdminMatrizRole,
} from '../useMatrizAccesoConfig';

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

const makeConfig = (
  overrides: Partial<MatrizAccesoRolesConfig> = {}
): MatrizAccesoRolesConfig => ({
  ...DEFAULT_MATRIZ_ACCESO_ROLES,
  nivelesEspecialistaUgel: { ...DEFAULT_MATRIZ_ACCESO_ROLES.nivelesEspecialistaUgel },
  nivelesEspecialistaRegional: { ...DEFAULT_MATRIZ_ACCESO_ROLES.nivelesEspecialistaRegional },
  ...overrides,
});

describe('useMatrizAccesoConfig helpers', () => {
  describe('isAdminMatrizRole', () => {
    it('retorna true únicamente para rol 4 (Admin)', () => {
      expect(isAdminMatrizRole(4)).toBe(true);
      expect(isAdminMatrizRole('4')).toBe(true);
      expect(isAdminMatrizRole(5)).toBe(false);
      expect(isAdminMatrizRole(1)).toBe(false);
      expect(isAdminMatrizRole(2)).toBe(false);
      expect(isAdminMatrizRole(3)).toBe(false);
      expect(isAdminMatrizRole(undefined)).toBe(false);
    });
  });

  describe('canRoleAccessMatriz', () => {
    it('siempre permite acceso al rol 4 aunque los switches estén desactivados', () => {
      const noneEnabled = makeConfig({
        especialistaUgel: false,
        especialistaRegional: false,
        nivelesEspecialistaUgel: { 0: false, 1: false, 2: false },
        nivelesEspecialistaRegional: { 0: false, 1: false, 2: false },
      });
      expect(canRoleAccessMatriz(4, noneEnabled)).toBe(true);
    });

    it('controla el acceso del rol 1 (Especialista UGEL) según especialistaUgel y niveles activos', () => {
      expect(canRoleAccessMatriz(1, DEFAULT_MATRIZ_ACCESO_ROLES)).toBe(false);
      expect(
        canRoleAccessMatriz(1, makeConfig({ especialistaUgel: true, especialistaRegional: false }))
      ).toBe(true);
      expect(
        canRoleAccessMatriz(
          1,
          makeConfig({
            especialistaUgel: true,
            nivelesEspecialistaUgel: { 0: false, 1: false, 2: false },
          })
        )
      ).toBe(false);
    });

    it('controla el acceso del rol 5 (Especialista Regional) según especialistaRegional y niveles activos', () => {
      expect(canRoleAccessMatriz(5, DEFAULT_MATRIZ_ACCESO_ROLES)).toBe(true);
      expect(
        canRoleAccessMatriz(5, makeConfig({ especialistaUgel: true, especialistaRegional: false }))
      ).toBe(false);
      expect(
        canRoleAccessMatriz(
          5,
          makeConfig({
            especialistaRegional: true,
            nivelesEspecialistaRegional: { 0: false, 1: false, 2: false },
          })
        )
      ).toBe(false);
    });

    it('deniega acceso a directores (rol 2), docentes (rol 3) y roles indefinidos', () => {
      const allEnabled = makeConfig({ especialistaUgel: true, especialistaRegional: true });
      expect(canRoleAccessMatriz(2, allEnabled)).toBe(false);
      expect(canRoleAccessMatriz(3, allEnabled)).toBe(false);
      expect(canRoleAccessMatriz(undefined, allEnabled)).toBe(false);
      expect(canRoleAccessMatriz(null, allEnabled)).toBe(false);
    });
  });

  describe('getUserInstitutionLevels', () => {
    it('lee nivelDeInstitucion para Especialista UGEL (rol 1)', () => {
      expect(getUserInstitutionLevels({ rol: 1, nivelDeInstitucion: [1, 2] })).toEqual([1, 2]);
      expect(getUserInstitutionLevels({ perfil: { rol: 1 }, nivelDeInstitucion: [0] })).toEqual([0]);
    });

    it('lee nivelesInstitucion para Especialista Regional (rol 5)', () => {
      expect(getUserInstitutionLevels({ rol: 5, nivelesInstitucion: [2] })).toEqual([2]);
      expect(getUserInstitutionLevels({ perfil: { rol: 5 }, nivelesInstitucion: [1, 2] })).toEqual([
        1, 2,
      ]);
    });

    it('retorna null cuando no hay niveles definidos o están vacíos', () => {
      expect(getUserInstitutionLevels({ rol: 1 })).toBeNull();
      expect(getUserInstitutionLevels({ rol: 5, nivelesInstitucion: [] })).toBeNull();
      expect(getUserInstitutionLevels(null)).toBeNull();
    });
  });

  describe('getAllowedMatrizNiveles, getAllowedMatrizGradoIds y canUserAccessMatriz', () => {
    it('retorna null (sin restricción de grados) para Admin rol 4', () => {
      const cfg = makeConfig({
        nivelesEspecialistaUgel: { 0: false, 1: false, 2: false },
      });
      expect(getAllowedMatrizNiveles(4, cfg, [1])).toBeNull();
      expect(getAllowedMatrizGradoIds(4, cfg, [1])).toBeNull();
      expect(canUserAccessMatriz(4, cfg, [1])).toBe(true);
    });

    it('intersecta niveles habilitados en configuración con la jurisdicción del Especialista UGEL', () => {
      const cfgSoloPrimaria = makeConfig({
        especialistaUgel: true,
        nivelesEspecialistaUgel: { 0: false, 1: true, 2: false },
      });

      // Especialista de Secundaria (2) queda bloqueado si solo Primaria (1) está habilitada
      expect(getAllowedMatrizNiveles(1, cfgSoloPrimaria, [2])).toEqual([]);
      expect(getAllowedMatrizGradoIds(1, cfgSoloPrimaria, [2])).toEqual([]);
      expect(canUserAccessMatriz(1, cfgSoloPrimaria, [2])).toBe(false);

      // Especialista con Primaria y Secundaria ([1, 2]) accede únicamente a grados de Primaria (1..6)
      expect(getAllowedMatrizNiveles(1, cfgSoloPrimaria, [1, 2])).toEqual([1]);
      expect(getAllowedMatrizGradoIds(1, cfgSoloPrimaria, [1, 2])).toEqual([1, 2, 3, 4, 5, 6]);
      expect(canUserAccessMatriz(1, cfgSoloPrimaria, [1, 2])).toBe(true);
    });

    it('filtra correctamente grados de Inicial (12) y Secundaria (7..11) para Especialista Regional', () => {
      const cfgInicialYSec = makeConfig({
        especialistaRegional: true,
        nivelesEspecialistaRegional: { 0: true, 1: false, 2: true },
      });

      expect(getAllowedMatrizGradoIds(5, cfgInicialYSec, [0])).toEqual([12]);
      expect(getAllowedMatrizGradoIds(5, cfgInicialYSec, [2])).toEqual([7, 8, 9, 10, 11]);
      expect(getAllowedMatrizGradoIds(5, cfgInicialYSec, [1])).toEqual([]);
      expect(canUserAccessMatriz(5, cfgInicialYSec, [1])).toBe(false);

      // Si el usuario no tiene niveles explícitos en su perfil, usa los habilitados en config
      expect(getAllowedMatrizGradoIds(5, cfgInicialYSec, null)).toEqual([12, 7, 8, 9, 10, 11]);
    });
  });

  describe('getMatrizScopeUgelId', () => {
    it('retorna la UGEL numérica para Especialista UGEL (rol 1)', () => {
      expect(getMatrizScopeUgelId(1, 2)).toBe(2);
      expect(getMatrizScopeUgelId('1', '14')).toBe(14);
    });

    it('retorna -1 para Especialista UGEL (rol 1) si no tiene región válida', () => {
      expect(getMatrizScopeUgelId(1, undefined)).toBe(-1);
      expect(getMatrizScopeUgelId(1, null)).toBe(-1);
      expect(getMatrizScopeUgelId(1, '')).toBe(-1);
      expect(getMatrizScopeUgelId(1, 'abc')).toBe(-1);
    });

    it('retorna null (todas las UGELs) para Admin (rol 4) y Especialista Regional (rol 5)', () => {
      expect(getMatrizScopeUgelId(4, 2)).toBeNull();
      expect(getMatrizScopeUgelId(5, 2)).toBeNull();
      expect(getMatrizScopeUgelId(5, undefined)).toBeNull();
    });
  });
});
