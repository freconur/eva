import React from 'react';
import { useGlobalContext } from '@/features/context/GlolbalContext';
import { getUserInstitutionLevels } from '@/features/hooks/useMatrizAccesoConfig';
import {
  useGestionEstrategicaConfig,
  canUserAccessGestionEstrategica,
} from '@/features/hooks/useGestionEstrategicaConfig';
import { RiLockLine } from 'react-icons/ri';

interface Props {
  fallbackRole: number;
  children: React.ReactNode;
}

export const GestionEstrategicaAccessGate: React.FC<Props> = ({
  fallbackRole,
  children,
}) => {
  const { currentUserData } = useGlobalContext();
  const { accesoConfig, loading } = useGestionEstrategicaConfig();

  const userRol = currentUserData?.rol ?? currentUserData?.perfil?.rol ?? fallbackRole;
  const userNiveles = getUserInstitutionLevels(currentUserData);
  const allowed = canUserAccessGestionEstrategica(userRol, accesoConfig, userNiveles);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!allowed) {
    return (
      <div className="p-6 max-w-xl mx-auto mt-12">
        <div className="bg-white p-8 rounded-3xl border border-slate-200 shadow-sm text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-500 flex items-center justify-center mx-auto">
            <RiLockLine className="text-2xl" />
          </div>
          <h1 className="text-lg font-bold text-slate-800">
            Módulo no habilitado
          </h1>
          <p className="text-sm text-slate-500">
            El Administrador no ha habilitado el acceso a <strong>Gestión Estratégica</strong> para tu rol o nivel educativo en este momento.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
