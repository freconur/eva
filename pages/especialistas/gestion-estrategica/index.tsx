import React from 'react';
import PrivateRouteEspecialista from '@/components/layouts/PrivateRoutesEspecialista';
import { DirectorMatrizFoda } from '@/components/gestion-estrategica/DirectorMatrizFoda';
import { GestionEstrategicaAccessGate } from '@/components/gestion-estrategica/GestionEstrategicaAccessGate';

const EspecialistaGestionEstrategicaPage = () => {
  return (
    <GestionEstrategicaAccessGate fallbackRole={1}>
      <DirectorMatrizFoda role="especialista" />
    </GestionEstrategicaAccessGate>
  );
};

EspecialistaGestionEstrategicaPage.Auth = PrivateRouteEspecialista;

export default EspecialistaGestionEstrategicaPage;
