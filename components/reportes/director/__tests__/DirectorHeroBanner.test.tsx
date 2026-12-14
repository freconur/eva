import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { DirectorHeroBanner } from '../DirectorHeroBanner';
import { Evaluaciones } from '@/features/types/types';

const mockEvaluacion: Evaluaciones = {
  id: 'eval-1',
  nombre: 'Evaluación Diagnóstica 2026',
  grado: 3,
  categoria: 1,
  añoDelExamen: '2026',
  mesDelExamen: '3',
  tipoDeEvaluacion: '1',
  active: true,
  cerrada: false,
  nivelYPuntaje: [
    { nivel: 'Satisfactorio', min: 15, max: 20, color: '#10b981' },
    { nivel: 'En Proceso', min: 11, max: 14, color: '#f59e0b' },
    { nivel: 'En Inicio', min: 0, max: 10, color: '#ef4444' },
  ],
};

const mockMetricas: any = {
  secciones: [],
  totalIe: null,
  sortedPreguntas: [],
  kpis: {
    totalCritico: 2,
    totalAlto: 1,
    totalMedio: 0,
    totalBajo: 0,
    avgPrev: 25,
  },
  activeBaremo: { critico: 60, alto: 40, medio: 20 },
};

describe('DirectorHeroBanner Component', () => {
  it('renderiza el título de la evaluación siempre en MAYÚSCULAS', () => {
    render(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        monthSelected={3}
        yearSelected={2026}
        onSwitchToCompact={jest.fn()}
      />
    );

    expect(screen.getByText('EVALUACIÓN DIAGNÓSTICA 2026')).toBeInTheDocument();
  });

  it('renderiza la variante compacta por defecto con diseño horizontal y botones de variante', () => {
    render(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        metricasDirector={mockMetricas}
        monthSelected={3}
        yearSelected={2026}
        variant="compact"
        isAdmin={true}
        onVariantChange={jest.fn()}
        onSwitchToCompact={jest.fn()}
      />
    );

    const btnCompact = screen.getByTitle(/Vista Compacta: Diseño horizontal/i);
    expect(btnCompact).toBeInTheDocument();
    expect(btnCompact).toHaveAttribute('aria-pressed', 'true');
  });

  it('renderiza la variante grande (expanded) con tarjetas KPI destacadas', () => {
    render(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        metricasDirector={mockMetricas}
        monthSelected={3}
        yearSelected={2026}
        variant="expanded"
        onVariantChange={jest.fn()}
        onSwitchToCompact={jest.fn()}
      />
    );

    // Debe mostrar KPI de Alumnos, Cobertura, Preguntas y Alertas
    expect(screen.getByText(/Estudiantes participantes/i)).toBeInTheDocument();
    expect(screen.getByText(/Tasa de participación de examen/i)).toBeInTheDocument();
    expect(screen.getByTitle('Alertas críticas: 2')).toBeInTheDocument();
    expect(screen.getByText('Competencias con rezago crítico')).toBeInTheDocument();
  });

  it('permite cambiar entre variante compacta y grande a administradores', () => {
    const handleVariantChange = jest.fn();
    render(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        metricasDirector={mockMetricas}
        monthSelected={3}
        yearSelected={2026}
        variant="compact"
        isAdmin={true}
        onVariantChange={handleVariantChange}
        onSwitchToCompact={jest.fn()}
      />
    );

    const btnGrande = screen.getByRole('button', { name: /Grande/i });
    fireEvent.click(btnGrande);

    expect(handleVariantChange).toHaveBeenCalledTimes(1);
    expect(handleVariantChange).toHaveBeenCalledWith('expanded');
  });

  it('oculta el conmutador de variante compacta/grande para usuarios no administradores', () => {
    const handleVariantChange = jest.fn();
    render(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        metricasDirector={mockMetricas}
        monthSelected={3}
        yearSelected={2026}
        variant="compact"
        isAdmin={false}
        role="director"
        onVariantChange={handleVariantChange}
        onSwitchToCompact={jest.fn()}
      />
    );

    expect(screen.queryByRole('button', { name: /Grande/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Compacta/i })).not.toBeInTheDocument();
  });

  it('renderiza la imagen de fondo cuando se proporciona y muestra overlay protector', () => {
    const mockBgUrl = 'https://ejemplo.com/banner.jpg';
    const { container } = render(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        monthSelected={3}
        yearSelected={2026}
        variant="expanded"
        backgroundImage={mockBgUrl}
        backgroundImageOpacity={0.3}
        onSwitchToCompact={jest.fn()}
      />
    );

    const bgDiv = container.querySelector('[style*="banner.jpg"]');
    expect(bgDiv).toBeInTheDocument();
  });

  it('permite subir una nueva imagen de fondo y eliminarla', () => {
    const handleUpload = jest.fn().mockResolvedValue('https://ejemplo.com/nueva.jpg');
    const handleRemove = jest.fn().mockResolvedValue(undefined);

    const { rerender } = render(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        monthSelected={3}
        yearSelected={2026}
        variant="expanded"
        backgroundImage={null}
        onUploadBackgroundImage={handleUpload}
        onRemoveBackgroundImage={handleRemove}
        onSwitchToCompact={jest.fn()}
      />
    );

    const btnFondo = screen.getByRole('button', { name: /Fondo/i });
    expect(btnFondo).toBeInTheDocument();

    const fileInput = screen.getByTestId('banner-file-input') as HTMLInputElement;
    const file = new File(['dummy content'], 'banner.png', { type: 'image/png' });
    fireEvent.change(fileInput, { target: { files: [file] } });

    expect(handleUpload).toHaveBeenCalledTimes(1);
    expect(handleUpload).toHaveBeenCalledWith(file);

    rerender(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        monthSelected={3}
        yearSelected={2026}
        variant="expanded"
        backgroundImage="https://ejemplo.com/fondo.jpg"
        onUploadBackgroundImage={handleUpload}
        onRemoveBackgroundImage={handleRemove}
        onSwitchToCompact={jest.fn()}
      />
    );

    const btnDelete = screen.getByRole('button', { name: /Eliminar imagen de fondo/i });
    expect(btnDelete).toBeInTheDocument();
    fireEvent.click(btnDelete);

    expect(handleRemove).toHaveBeenCalledTimes(1);
  });

  it('oculta completamente los controles de configuración cuando canConfigureBanner es false', () => {
    render(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        monthSelected={3}
        yearSelected={2026}
        variant="compact"
        onVariantChange={jest.fn()}
        onUploadBackgroundImage={jest.fn()}
        canConfigureBanner={false}
        onSwitchToCompact={jest.fn()}
      />
    );

    expect(screen.queryByTitle(/Vista Compacta: Diseño horizontal/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Grande/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Fondo/i })).not.toBeInTheDocument();
  });

  it('oculta los controles de configuración cuando no se proporcionan onVariantChange ni onUploadBackgroundImage', () => {
    render(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        monthSelected={3}
        yearSelected={2026}
        variant="compact"
        onSwitchToCompact={jest.fn()}
      />
    );

    expect(screen.queryByTitle(/Vista Compacta: Diseño horizontal/i)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Grande/i })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Fondo/i })).not.toBeInTheDocument();
  });

  it('muestra el conmutador de modo Simple y Ejecutivo tanto para directores como para cualquier rol', () => {
    const handleToggleBannerMode = jest.fn();
    render(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        monthSelected={3}
        yearSelected={2026}
        variant="compact"
        isAdmin={false}
        role="director"
        bannerMode="ejecutivo"
        onToggleBannerMode={handleToggleBannerMode}
      />
    );

    // Debe mostrar ambos botones de modo
    const btnSimple = screen.getByTitle('Modo tradicional compacto');
    const btnEjecutivo = screen.getByTitle('Modo ejecutivo con banner y métricas clave');

    expect(btnSimple).toBeInTheDocument();
    expect(btnEjecutivo).toBeInTheDocument();
    expect(btnEjecutivo).toHaveAttribute('aria-pressed', 'true');
    expect(btnSimple).toHaveAttribute('aria-pressed', 'false');

    // Al hacer clic en Simple, debe llamar a onToggleBannerMode con 'compacto'
    fireEvent.click(btnSimple);
    expect(handleToggleBannerMode).toHaveBeenCalledWith('compacto');
  });

  it('el contenedor principal no tiene overflow-hidden para no cortar el dropdown de exportar', () => {
    const { container } = render(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        monthSelected={3}
        yearSelected={2026}
        variant="compact"
        onSwitchToCompact={jest.fn()}
      />
    );

    const rootBanner = container.firstChild as HTMLElement;
    expect(rootBanner.className).not.toContain('overflow-hidden');
    expect(rootBanner.className).toContain('z-[310]');
  });

  it('aplica la paleta de 11 tonalidades y permite cambiarla para Especialistas, Director y Docentes', () => {
    const mockRolePaletteChange = jest.fn();
    const { container } = render(
      <DirectorHeroBanner
        evaluacion={mockEvaluacion}
        monthSelected={3}
        yearSelected={2026}
        variant="compact"
        isAdmin={true}
        paletteId="emerald"
        rolePalettes={{
          especialistas: 'emerald',
          directores: 'violet',
          docentes: 'rose',
        }}
        onRolePaletteChange={mockRolePaletteChange}
      />
    );

    const rootBanner = container.firstChild as HTMLElement;
    expect(rootBanner).toHaveAttribute('data-palette', 'emerald');
    expect(rootBanner.style.getPropertyValue('--eva-600')).toBe('#059669');
    expect(rootBanner.style.getPropertyValue('--eva-950')).toBe('#022c22');

    fireEvent.click(
      screen.getByRole('button', { name: /Cambiar paleta cromática/i })
    );

    expect(screen.getByTestId('palette-role-tab-especialistas')).toBeInTheDocument();
    expect(screen.getByTestId('palette-role-tab-directores')).toBeInTheDocument();
    expect(screen.getByTestId('palette-role-tab-docentes')).toBeInTheDocument();

    fireEvent.click(screen.getByTestId('palette-role-tab-directores'));
    fireEvent.click(screen.getByTestId('palette-option-indigo'));
    expect(mockRolePaletteChange).toHaveBeenCalledWith('directores', 'indigo');
  });

  it('hidrata sin advertencias ni errores SSR en modo compacto y expandido con paleta activa', async () => {
    const { TextEncoder, TextDecoder } = require('util');
    if (typeof globalThis.TextEncoder === 'undefined') {
      (globalThis as any).TextEncoder = TextEncoder;
      (globalThis as any).TextDecoder = TextDecoder;
    }
    const ReactDOMServer = require('react-dom/server');
    const { hydrateRoot } = require('react-dom/client');
    const { act } = require('@testing-library/react');
    const { getEvaluacionesColorTheme } = require('@/components/evaluaciones/evaluacionesColorThemes');

    const consoleErrorSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
    const activeTheme = getEvaluacionesColorTheme('emerald');
    const rootStyle = {
      ...activeTheme.cssVars,
      background:
        'linear-gradient(180deg, rgba(var(--eva-100-rgb), 0.34) 0%, rgba(var(--eva-50-rgb), 0.24) 260px, #f8fafc 100%)',
    };

    try {
      for (const variant of ['compact', 'expanded'] as const) {
        const element = (
          <div data-palette={activeTheme.id} style={rootStyle}>
            <DirectorHeroBanner
              evaluacion={mockEvaluacion}
              metricasDirector={mockMetricas}
              monthSelected={3}
              yearSelected={2026}
              variant={variant}
              isAdmin={true}
              paletteId="emerald"
              rolePalettes={{
                especialistas: 'emerald',
                directores: 'violet',
                docentes: 'rose',
              }}
              onVariantChange={jest.fn()}
              onSwitchToCompact={jest.fn()}
              onRolePaletteChange={jest.fn()}
            />
          </div>
        );

        const ssrHtml = ReactDOMServer.renderToString(element);
        const container = document.createElement('div');
        container.innerHTML = ssrHtml;
        document.body.appendChild(container);

        let root: any;
        await act(async () => {
          root = hydrateRoot(container, element, {
            onRecoverableError: (err: any) => {
              console.error('Recoverable hydration error:', err);
            },
          });
        });

        await act(async () => {
          root.unmount();
        });
        container.remove();
      }

      const hydrationWarnings = consoleErrorSpy.mock.calls.filter((args) =>
        args.some((arg) => String(arg).toLowerCase().includes('hydrat'))
      );
      expect(hydrationWarnings).toEqual([]);
    } finally {
      consoleErrorSpy.mockRestore();
    }
  });
});

