import React from 'react';
import PrivateRoutesAdmin from '@/components/layouts/PrivateRoutesAdmin';
import { InicioBienvenida } from '@/components/inicio/InicioBienvenida';

const InicioPage = () => {
  return <InicioBienvenida />;
};

InicioPage.Auth = PrivateRoutesAdmin;

export default InicioPage;
