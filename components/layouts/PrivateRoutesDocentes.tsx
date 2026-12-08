import React from 'react';
import ProtectedRoute from './ProtectedRoute';

interface Props {
  children: JSX.Element | JSX.Element[];
}

const PrivateRouteDocentes = ({ children }: Props) => {
  return <ProtectedRoute allowedRoles={[3]}>{children}</ProtectedRoute>;
};

export default PrivateRouteDocentes;
