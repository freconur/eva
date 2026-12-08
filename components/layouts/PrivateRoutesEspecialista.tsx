import React from 'react';
import ProtectedRoute from './ProtectedRoute';

interface Props {
  children: JSX.Element | JSX.Element[];
}

const PrivateRouteEspecialista = ({ children }: Props) => {
  return <ProtectedRoute allowedRoles={[1, 4, 5, 0]}>{children}</ProtectedRoute>;
};

export default PrivateRouteEspecialista;
