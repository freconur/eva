import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { BannerPaletteControl } from '../BannerPaletteControl';
import {
  buildCustomEvaluacionesColorTheme,
  getEvaluacionesColorTheme,
} from '@/components/evaluaciones/evaluacionesColorThemes';

describe('BannerPaletteControl con color personalizado y por rol', () => {
  const roleOptions = [
    { key: 'admin', label: 'Admin' },
    { key: 'especialista', label: 'Especialistas' },
    { key: 'director', label: 'Director' },
    { key: 'docente', label: 'Docentes' },
  ];

  it('genera escala completa de 11 tonalidades (50-950) para un color personalizado válido', () => {
    const theme = buildCustomEvaluacionesColorTheme('#e11d48');
    expect(theme.id).toBe('custom');
    expect(theme.customColorHex).toBe('#e11d48');
    expect(Object.keys(theme.shades)).toEqual([
      '50',
      '100',
      '200',
      '300',
      '400',
      '500',
      '600',
      '700',
      '800',
      '900',
      '950',
    ]);
    expect(theme.cssVars['--eva-600']).toBe(theme.shades['600']);
    expect(getEvaluacionesColorTheme('custom', '#059669').customColorHex).toBe('#059669');
  });

  it('permite elegir temas por rol, previsualizar en vivo y aplicar color hexadecimal manual', async () => {
    const onRolePaletteChange = jest.fn().mockResolvedValue(undefined);
    const onRoleCustomColorChange = jest.fn().mockResolvedValue(undefined);
    const onLivePreviewColorChange = jest.fn();

    render(
      <BannerPaletteControl
        triggerVariant="hero-pill"
        paletteId="teal"
        roleOptions={roleOptions}
        defaultRoleKey="admin"
        rolePalettes={{
          admin: 'teal',
          especialista: 'blue',
          director: 'emerald',
          docente: 'indigo',
        }}
        onRolePaletteChange={onRolePaletteChange}
        enableCustomColor={true}
        customColor="#0d9488"
        roleCustomColors={{
          admin: '#0d9488',
          director: '#10b981',
        }}
        onRoleCustomColorChange={onRoleCustomColorChange}
        onLivePreviewColorChange={onLivePreviewColorChange}
      />
    );

    const trigger = screen.getByRole('button', { name: /Cambiar paleta cromática/i });
    fireEvent.click(trigger);

    expect(screen.getByText('Paleta Cromática')).toBeInTheDocument();
    expect(screen.getByText('11 tonos')).toBeInTheDocument();

    // Cambiar de rol a Director
    fireEvent.click(screen.getByTestId('palette-role-tab-director'));
    expect(
      screen.getByText(/Configurando vista de Director/i)
    ).toBeInTheDocument();

    // Seleccionar tema predefinido
    fireEvent.click(screen.getByTestId('palette-option-violet'));
    expect(onRolePaletteChange).toHaveBeenCalledWith('director', 'violet');

    // Ingresar color hex personalizado y validar vista previa en vivo + Aplicar
    const hexInput = screen.getByLabelText(/Código hexadecimal personalizado/i);
    fireEvent.change(hexInput, { target: { value: '#2563EB' } });
    expect(onLivePreviewColorChange).toHaveBeenCalledWith({
      roleKey: 'director',
      hexColor: '#2563eb',
    });

    fireEvent.click(screen.getByTestId('palette-apply-custom-color-btn'));
    await waitFor(() => {
      expect(onRoleCustomColorChange).toHaveBeenCalledWith('director', '#2563eb');
    });

    // Cerrar con Escape limpia la vista previa
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onLivePreviewColorChange).toHaveBeenLastCalledWith(null);
  });
});
