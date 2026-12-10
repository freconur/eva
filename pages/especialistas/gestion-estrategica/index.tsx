import React from 'react';
import PrivateRouteEspecialista from '@/components/layouts/PrivateRoutesEspecialista';
import { GestionEstrategicaView } from '@/components/gestion-estrategica/GestionEstrategicaView';
import { GestionEstrategicaAccessGate } from '@/components/gestion-estrategica/GestionEstrategicaAccessGate';

const EspecialistaGestionEstrategicaPage = () => {
  return (
    <GestionEstrategicaAccessGate fallbackRole={1}>
      <GestionEstrategicaView role="especialista" />
    </GestionEstrategicaAccessGate>
  );
};

EspecialistaGestionEstrategicaPage.Auth = PrivateRouteEspecialista;

export default EspecialistaGestionEstrategicaPage;
