import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { DirectorBannerModeSwitch } from '../DirectorBannerModeSwitch';

describe('DirectorBannerModeSwitch', () => {
  it('renderiza correctamente las opciones Simple y Ejecutivo', () => {
    render(<DirectorBannerModeSwitch mode="ejecutivo" onChange={jest.fn()} />);

    expect(screen.getByText('Simple')).toBeInTheDocument();
    expect(screen.getByText('Ejecutivo')).toBeInTheDocument();
    expect(screen.getByTitle('Modo tradicional compacto')).toBeInTheDocument();
    expect(screen.getByTitle('Modo ejecutivo con banner y métricas clave')).toBeInTheDocument();
  });

  it('marca Ejecutivo como activo cuando mode="ejecutivo"', () => {
    render(<DirectorBannerModeSwitch mode="ejecutivo" onChange={jest.fn()} />);

    const btnEjecutivo = screen.getByTitle('Modo ejecutivo con banner y métricas clave');
    const btnSimple = screen.getByTitle('Modo tradicional compacto');

    expect(btnEjecutivo).toHaveAttribute('aria-pressed', 'true');
    expect(btnSimple).toHaveAttribute('aria-pressed', 'false');
  });

  it('marca Simple como activo cuando mode="compacto"', () => {
    render(<DirectorBannerModeSwitch mode="compacto" onChange={jest.fn()} />);

    const btnEjecutivo = screen.getByTitle('Modo ejecutivo con banner y métricas clave');
    const btnSimple = screen.getByTitle('Modo tradicional compacto');

    expect(btnSimple).toHaveAttribute('aria-pressed', 'true');
    expect(btnEjecutivo).toHaveAttribute('aria-pressed', 'false');
  });

  it('llama a onChange("compacto") al hacer clic en Simple', () => {
    const handleChange = jest.fn();
    render(<DirectorBannerModeSwitch mode="ejecutivo" onChange={handleChange} />);

    fireEvent.click(screen.getByTitle('Modo tradicional compacto'));
    expect(handleChange).toHaveBeenCalledWith('compacto');
  });

  it('llama a onChange("ejecutivo") al hacer clic en Ejecutivo', () => {
    const handleChange = jest.fn();
    render(<DirectorBannerModeSwitch mode="compacto" onChange={handleChange} />);

    fireEvent.click(screen.getByTitle('Modo ejecutivo con banner y métricas clave'));
    expect(handleChange).toHaveBeenCalledWith('ejecutivo');
  });

  it('aplica las clases glass correctamente cuando variant="glass"', () => {
    const { container } = render(
      <DirectorBannerModeSwitch mode="ejecutivo" onChange={jest.fn()} variant="glass" />
    );

    const group = container.firstChild as HTMLElement;
    expect(group.className).toContain('bg-white/10');
    expect(group.className).toContain('backdrop-blur-md');
  });
});
