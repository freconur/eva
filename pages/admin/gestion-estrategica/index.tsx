import React from 'react';
import PrivateRoutesAdmin from '@/components/layouts/PrivateRoutesAdmin';
import { AdminGestionEstrategica } from '@/components/gestion-estrategica/AdminGestionEstrategica';

const AdminGestionEstrategicaPage = () => {
  return <AdminGestionEstrategica />;
};

AdminGestionEstrategicaPage.Auth = PrivateRoutesAdmin;

export default AdminGestionEstrategicaPage;
