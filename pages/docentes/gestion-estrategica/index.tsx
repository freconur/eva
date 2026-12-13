import React from 'react';
import PrivateRouteDocentes from '@/components/layouts/PrivateRoutesDocentes';
import { DirectorMatrizFoda } from '@/components/gestion-estrategica/DirectorMatrizFoda';
import { GestionEstrategicaAccessGate } from '@/components/gestion-estrategica/GestionEstrategicaAccessGate';

const DocenteGestionEstrategicaPage = () => {
  return (
    <GestionEstrategicaAccessGate fallbackRole={3}>
      <DirectorMatrizFoda role="docente" />
    </GestionEstrategicaAccessGate>
  );
};

DocenteGestionEstrategicaPage.Auth = PrivateRouteDocentes;

export default DocenteGestionEstrategicaPage;
