import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import CambiarEstadoUsuarioModal from '@/modals/CambiarEstadoUsuarioModal';

describe('CambiarEstadoUsuarioModal', () => {
  it('permite dar de baja sin especificar motivo (motivo opcional)', async () => {
    const onConfirm = jest.fn().mockResolvedValue(undefined);
    const onClose = jest.fn();

    render(
      <CambiarEstadoUsuarioModal
        isOpen={true}
        user={{
          dni: '12345678',
          nombres: 'Juan',
          apellidos: 'Perez',
          rol: 3,
          activo: true,
        }}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByText('Dar de baja cuenta de usuario')).toBeInTheDocument();
    expect(screen.getByText(/JUAN PEREZ · DNI 12345678/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sí, dar de baja/i }));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith('12345678', false, '');
      expect(onClose).toHaveBeenCalled();
    });
  });

  it('envía el motivo opcional cuando el usuario selecciona un chip', async () => {
    const onConfirm = jest.fn().mockResolvedValue(undefined);
    const onClose = jest.fn();

    render(
      <CambiarEstadoUsuarioModal
        isOpen={true}
        user={{
          dni: '87654321',
          nombres: 'Maria',
          apellidos: 'Quispe',
          rol: 2,
          activo: true,
        }}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Jubilación' }));
    fireEvent.click(screen.getByRole('button', { name: /Sí, dar de baja/i }));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith('87654321', false, 'Jubilación');
    });
  });

  it('permite reactivar una cuenta inactiva mostrando el motivo previo si existe', async () => {
    const onConfirm = jest.fn().mockResolvedValue(undefined);
    const onClose = jest.fn();

    render(
      <CambiarEstadoUsuarioModal
        isOpen={true}
        user={{
          dni: '11223344',
          nombres: 'Carlos',
          apellidos: 'Mamani',
          rol: 3,
          activo: false,
          motivoBaja: 'Jubilación',
        }}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    );

    expect(screen.getByText('Reactivar cuenta de usuario')).toBeInTheDocument();
    expect(screen.getByText(/Jubilación/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Sí, reactivar cuenta/i }));

    await waitFor(() => {
      expect(onConfirm).toHaveBeenCalledWith('11223344', true, '');
      expect(onClose).toHaveBeenCalled();
    });
  });
});
