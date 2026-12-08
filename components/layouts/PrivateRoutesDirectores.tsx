import React from 'react';
import ProtectedRoute from './ProtectedRoute';

interface Props {
  children: JSX.Element | JSX.Element[];
}

const PrivateRouteDirectores = ({ children }: Props) => {
  return <ProtectedRoute allowedRoles={[2, 4, 5, 0]}>{children}</ProtectedRoute>;
};

export default PrivateRouteDirectores;
