import React from 'react';
import { render, screen, act } from '@testing-library/react';
import { toast } from 'react-toastify';
import { AppToastContainer } from '../AppToastContainer';

describe('AppToastContainer', () => {
  it('renderiza notificaciones personalizadas con botón de cierre accesible', async () => {
    render(<AppToastContainer />);

    act(() => {
      toast.success('Paleta de colores de inicio actualizada.');
    });

    expect(
      await screen.findByText('Paleta de colores de inicio actualizada.')
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: /cerrar notificación/i })
    ).toBeInTheDocument();
  });
});
