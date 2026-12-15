import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { HeroTitlesByRoleModal } from '../HeroTitlesByRoleModal';

describe('HeroTitlesByRoleModal', () => {
  const baseTitles = {
    admin: 'Título Admin DREP',
    especialista: 'Título Especialista',
    director: 'Título Director',
    docente: 'Título Docente',
  };

  it('no renderiza cuando isOpen es false y muestra los 4 roles al abrir', () => {
    const { rerender } = render(
      <HeroTitlesByRoleModal
        isOpen={false}
        onClose={jest.fn()}
        heroTitles={baseTitles}
        isSaving={false}
        onSave={jest.fn()}
      />
    );

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    rerender(
      <HeroTitlesByRoleModal
        isOpen={true}
        onClose={jest.fn()}
        heroTitles={baseTitles}
        isSaving={false}
        onSave={jest.fn()}
      />
    );

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByLabelText(/Administrador \/ DREP/i)).toHaveValue('Título Admin DREP');
    expect(screen.getByLabelText(/Especialista UGEL/i)).toHaveValue('Título Especialista');
    expect(screen.getByLabelText(/Director/i)).toHaveValue('Título Director');
    expect(screen.getByLabelText(/Docente/i)).toHaveValue('Título Docente');
  });

  it('valida campos vacíos, permite copiar el título DREP a todos y guarda al enviar', async () => {
    const onSave = jest.fn().mockResolvedValue(true);
    const onClose = jest.fn();

    render(
      <HeroTitlesByRoleModal
        isOpen={true}
        onClose={onClose}
        heroTitles={baseTitles}
        isSaving={false}
        onSave={onSave}
      />
    );

    const docenteInput = screen.getByLabelText(/Docente/i);
    fireEvent.change(docenteInput, { target: { value: '   ' } });
    fireEvent.blur(docenteInput);

    expect(
      screen.getByText(/El título para Docente no puede estar vacío/i)
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Guardar títulos/i })).toBeDisabled();

    fireEvent.click(
      screen.getByRole('button', { name: /Aplicar título DREP a todos/i })
    );
    expect(docenteInput).toHaveValue('Título Admin DREP');
    expect(screen.getByRole('button', { name: /Guardar títulos/i })).toBeEnabled();

    fireEvent.change(docenteInput, { target: { value: '  Nuevo Título Docente  ' } });
    fireEvent.click(screen.getByRole('button', { name: /Guardar títulos/i }));

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith({
        admin: 'Título Admin DREP',
        especialista: 'Título Admin DREP',
        director: 'Título Admin DREP',
        docente: 'Nuevo Título Docente',
      });
    });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('cierra con Escape cuando no está guardando y bloquea acciones mientras guarda', () => {
    const onClose = jest.fn();
    const { rerender } = render(
      <HeroTitlesByRoleModal
        isOpen={true}
        onClose={onClose}
        heroTitles={baseTitles}
        isSaving={false}
        onSave={jest.fn()}
      />
    );

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);

    rerender(
      <HeroTitlesByRoleModal
        isOpen={true}
        onClose={onClose}
        heroTitles={baseTitles}
        isSaving={true}
        onSave={jest.fn()}
      />
    );

    expect(screen.getByRole('button', { name: /Guardando\.\.\./i })).toBeDisabled();
    expect(screen.getByRole('button', { name: /Cancelar/i })).toBeDisabled();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
