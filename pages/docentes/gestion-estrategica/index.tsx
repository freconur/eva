import React from 'react';
import PrivateRouteDocentes from '@/components/layouts/PrivateRoutesDocentes';
import { GestionEstrategicaView } from '@/components/gestion-estrategica/GestionEstrategicaView';
import { GestionEstrategicaAccessGate } from '@/components/gestion-estrategica/GestionEstrategicaAccessGate';

const DocenteGestionEstrategicaPage = () => {
  return (
    <GestionEstrategicaAccessGate fallbackRole={3}>
      <GestionEstrategicaView role="docente" />
    </GestionEstrategicaAccessGate>
  );
};

DocenteGestionEstrategicaPage.Auth = PrivateRouteDocentes;

export default DocenteGestionEstrategicaPage;
