import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ConfigurarMatrizAccesoModal from '@/modals/ConfigurarMatrizAcceso';
import { DEFAULT_MATRIZ_ACCESO_ROLES } from '@/features/hooks/useMatrizAccesoConfig';

jest.mock('@/firebase/firebase.config', () => ({
  db: {},
}));

describe('ConfigurarMatrizAccesoModal', () => {
  it('no renderiza nada cuando showModal es false', () => {
    const { container } = render(
      <ConfigurarMatrizAccesoModal
        showModal={false}
        handleClose={jest.fn()}
        accesoRoles={DEFAULT_MATRIZ_ACCESO_ROLES}
        onToggleAccesoRol={jest.fn()}
        onToggleAccesoNivelRol={jest.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renderiza los roles y llama a onToggleAccesoRol al cambiar un switch', () => {
    const mockToggle = jest.fn();
    render(
      <ConfigurarMatrizAccesoModal
        showModal={true}
        handleClose={jest.fn()}
        accesoRoles={DEFAULT_MATRIZ_ACCESO_ROLES}
        onToggleAccesoRol={mockToggle}
        onToggleAccesoNivelRol={jest.fn()}
      />
    );

    expect(screen.getByText('Acceso a Matriz de Resultados')).toBeInTheDocument();

    const ugelSwitch = screen.getByRole('switch', {
      name: /Habilitar Matriz de Resultados para Especialista UGEL \(Rol 1\)/i,
    });
    const regionalSwitch = screen.getByRole('switch', {
      name: /Habilitar Matriz de Resultados para Especialista Regional \(Rol 5\)/i,
    });

    expect(ugelSwitch).toHaveAttribute('aria-checked', 'false');
    expect(regionalSwitch).toHaveAttribute('aria-checked', 'true');

    fireEvent.click(ugelSwitch);
    expect(mockToggle).toHaveBeenCalledWith('especialistaUgel', true);

    fireEvent.click(regionalSwitch);
    expect(mockToggle).toHaveBeenCalledWith('especialistaRegional', false);
  });

  it('permite activar y desactivar niveles educativos por rol y los deshabilita si el rol está apagado', () => {
    const mockToggleNivel = jest.fn();
    render(
      <ConfigurarMatrizAccesoModal
        showModal={true}
        handleClose={jest.fn()}
        accesoRoles={{
          especialistaUgel: true,
          especialistaRegional: false,
          nivelesEspecialistaUgel: { 0: false, 1: true, 2: false },
          nivelesEspecialistaRegional: { 0: true, 1: true, 2: true },
        }}
        onToggleAccesoRol={jest.fn()}
        onToggleAccesoNivelRol={mockToggleNivel}
      />
    );

    const ugelPrimariaSwitch = screen.getByRole('switch', {
      name: /Habilitar nivel Primaria para Especialista UGEL \(Rol 1\)/i,
    });
    const ugelInicialSwitch = screen.getByRole('switch', {
      name: /Habilitar nivel Inicial para Especialista UGEL \(Rol 1\)/i,
    });
    const regionalPrimariaSwitch = screen.getByRole('switch', {
      name: /Habilitar nivel Primaria para Especialista Regional \(Rol 5\)/i,
    });

    expect(ugelPrimariaSwitch).toHaveAttribute('aria-checked', 'true');
    expect(ugelPrimariaSwitch).not.toBeDisabled();
    expect(ugelInicialSwitch).toHaveAttribute('aria-checked', 'false');
    expect(regionalPrimariaSwitch).toBeDisabled();

    fireEvent.click(ugelPrimariaSwitch);
    expect(mockToggleNivel).toHaveBeenCalledWith('especialistaUgel', 1, false);

    fireEvent.click(ugelInicialSwitch);
    expect(mockToggleNivel).toHaveBeenCalledWith('especialistaUgel', 0, true);
  });

  it('cierra el modal al presionar Escape', () => {
    const mockClose = jest.fn();
    render(
      <ConfigurarMatrizAccesoModal
        showModal={true}
        handleClose={mockClose}
        accesoRoles={{
          ...DEFAULT_MATRIZ_ACCESO_ROLES,
          especialistaUgel: true,
          especialistaRegional: true,
        }}
        onToggleAccesoRol={jest.fn()}
        onToggleAccesoNivelRol={jest.fn()}
      />
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(mockClose).toHaveBeenCalledTimes(1);
  });
});
