import React from 'react';
import PrivateRouteDirectores from '@/components/layouts/PrivateRoutesDirectores';
import { DirectorMatrizFoda } from '@/components/gestion-estrategica/DirectorMatrizFoda';
import { GestionEstrategicaAccessGate } from '@/components/gestion-estrategica/GestionEstrategicaAccessGate';

const DirectorGestionEstrategicaPage = () => {
  return (
    <GestionEstrategicaAccessGate fallbackRole={2}>
      <DirectorMatrizFoda />
    </GestionEstrategicaAccessGate>
  );
};

DirectorGestionEstrategicaPage.Auth = PrivateRouteDirectores;

export default DirectorGestionEstrategicaPage;
