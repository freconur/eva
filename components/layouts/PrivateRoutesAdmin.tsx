import React from 'react';
import ProtectedRoute from './ProtectedRoute';

interface Props {
  children: JSX.Element | JSX.Element[];
}

const PrivateRoute = ({ children }: Props) => {
  return <ProtectedRoute>{children}</ProtectedRoute>;
};

export default PrivateRoute;
