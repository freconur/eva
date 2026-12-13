import React from 'react';
import { render, screen, fireEvent, act } from '@testing-library/react';
import {
  DREP_CONTINUO_CONFIG_START_STEP_ID,
  GestionEstrategicaSpotlightTour,
  getGestionEstrategicaTourStorageKey,
} from '../GestionEstrategicaSpotlightTour';

const buildRect = (top: number, left: number, width = 180, height = 38): DOMRect =>
  ({
    top,
    left,
    right: left + width,
    bottom: top + height,
    width,
    height,
    x: left,
    y: top,
    toJSON: () => {},
  } as DOMRect);

describe('GestionEstrategicaSpotlightTour', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    Element.prototype.scrollIntoView = jest.fn();
  });

  afterEach(() => {
    jest.useRealTimers();
    window.localStorage.clear();
  });

  it('genera claves de almacenamiento independientes por rol y modo', () => {
    expect(getGestionEstrategicaTourStorageKey('admin', 'matriz')).toBe(
      'eva_onboarding_gestion_estrategica_v1_admin_matriz'
    );
    expect(getGestionEstrategicaTourStorageKey('admin', 'configuracion')).toBe(
      'eva_onboarding_gestion_estrategica_v1_admin_configuracion'
    );
    expect(getGestionEstrategicaTourStorageKey('admin', 'continuo')).toBe(
      'eva_onboarding_gestion_estrategica_v1_admin_continuo'
    );
    expect(getGestionEstrategicaTourStorageKey('especialista', 'matriz')).toBe(
      'eva_onboarding_gestion_estrategica_v1_especialista_matriz'
    );
    expect(getGestionEstrategicaTourStorageKey('director', 'matriz')).toBe(
      'eva_onboarding_gestion_estrategica_v1_director_matriz'
    );
    expect(getGestionEstrategicaTourStorageKey('docente', 'matriz')).toBe(
      'eva_onboarding_gestion_estrategica_v1_docente_matriz'
    );
  });

  it('recorre el tour de Configuración de Campañas con manito animada y persiste al cerrar', () => {
    const onClose = jest.fn();

    render(
      <div>
        <div
          data-tour="tour-ge-admin-switcher"
          ref={(el) => {
            if (el) el.getBoundingClientRect = () => buildRect(60, 40, 260, 42);
          }}
        >
          Switcher
        </div>
        <GestionEstrategicaSpotlightTour
          isOpen={true}
          onClose={onClose}
          role="admin"
          mode="configuracion"
        />
      </div>
    );

    expect(
      screen.getByText('Configuración de Campañas e Indicadores')
    ).toBeInTheDocument();
    expect(screen.getByText('CONFIGURACIÓN DREP')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    act(() => {
      jest.advanceTimersByTime(250);
    });

    expect(
      screen.getByText('Alternar entre Matriz DREP y Configuración')
    ).toBeInTheDocument();
    expect(screen.getByTestId('tour-animated-cursor')).toBeInTheDocument();
    expect(screen.getByText('Cambia de pestaña aquí')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cerrar guía/i }));

    expect(onClose).toHaveBeenCalledTimes(1);
    expect(
      window.localStorage.getItem(
        getGestionEstrategicaTourStorageKey('admin', 'configuracion')
      )
    ).toBe('true');
  });

  it('muestra pasos específicos del rol Admin en Matriz y respeta banderas opcionales', () => {
    const onClose = jest.fn();

    render(
      <div>
        <div
          data-tour="tour-ge-admin-switcher"
          ref={(el) => {
            if (el) el.getBoundingClientRect = () => buildRect(50, 30, 220, 40);
          }}
        />
        <div
          data-tour="tour-ge-hero-title"
          ref={(el) => {
            if (el) el.getBoundingClientRect = () => buildRect(110, 30, 320, 46);
          }}
        />
        <GestionEstrategicaSpotlightTour
          isOpen={true}
          onClose={onClose}
          role="admin"
          mode="matriz"
          canEditHeroTitle={true}
          hasHistorialBtn={true}
          hasSaveControls={true}
        />
      </div>
    );

    expect(screen.getByText('Matriz Estratégica Regional (DREP)')).toBeInTheDocument();
    expect(screen.getByText('GUÍA DREP / ADMIN')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(
      screen.getByText('Matriz Regional vs Configuración de Campañas')
    ).toBeInTheDocument();
    expect(screen.getByText('Cambia de vista aquí')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    act(() => {
      jest.advanceTimersByTime(250);
    });
    expect(
      screen.getByText('Título Editable y Paleta Institucional')
    ).toBeInTheDocument();
    expect(screen.getByText('Edita el título aquí')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cerrar guía/i }));
    expect(
      window.localStorage.getItem(getGestionEstrategicaTourStorageKey('admin', 'matriz'))
    ).toBe('true');
  });

  it.each([
    {
      role: 'especialista' as const,
      title: 'Gestión Estratégica Territorial (UGEL)',
      badge: 'GUÍA ESPECIALISTA',
      secondTitle: 'Filtros de Campaña, Área, Característica y Distrito',
      pointerText: 'Filtra tu UGEL aquí',
    },
    {
      role: 'director' as const,
      title: 'Gestión Estratégica de tu Institución',
      badge: 'GUÍA DIRECTOR',
      secondTitle: 'Campaña Habilitada, Año y Área',
      pointerText: 'Elige campaña y área',
    },
    {
      role: 'docente' as const,
      title: 'Gestión Estratégica de Aula (Docente)',
      badge: 'GUÍA DOCENTE',
      secondTitle: 'Campaña Asignada, Año y Área',
      pointerText: 'Filtra tus aulas aquí',
    },
  ])(
    'renderiza el onboarding adaptado para el rol $role en modo matriz',
    ({ role, title, badge, secondTitle, pointerText }) => {
      const onClose = jest.fn();

      render(
        <div>
          <div
            data-tour="tour-ge-filtros"
            ref={(el) => {
              if (el) el.getBoundingClientRect = () => buildRect(220, 40, 600, 64);
            }}
          />
          <GestionEstrategicaSpotlightTour
            isOpen={true}
            onClose={onClose}
            role={role}
            mode="matriz"
            canEditHeroTitle={true}
            hasSaveControls={true}
          />
        </div>
      );

      expect(screen.getByText(title)).toBeInTheDocument();
      expect(screen.getByText(badge)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
      act(() => {
        jest.advanceTimersByTime(250);
      });

      expect(
        screen.queryByText('Título del Tablero Estratégico')
      ).not.toBeInTheDocument();
      expect(
        screen.queryByText('Título Editable y Paleta Institucional')
      ).not.toBeInTheDocument();
      expect(screen.getByText(secondTitle)).toBeInTheDocument();
      expect(screen.getByTestId('tour-animated-cursor')).toBeInTheDocument();
      expect(screen.getByText(pointerText)).toBeInTheDocument();

      fireEvent.click(screen.getByRole('button', { name: /Cerrar guía/i }));

      expect(onClose).toHaveBeenCalledTimes(1);
      expect(
        window.localStorage.getItem(getGestionEstrategicaTourStorageKey(role, 'matriz'))
      ).toBe('true');
    }
  );

  it('ejecuta el onboarding continuo DREP desde Matriz hacia Configuración y soporta retroceso e inicio directo en Configuración', () => {
    const onClose = jest.fn();
    const onTabChange = jest.fn();

    render(
      <div>
        <div
          data-tour="tour-ge-admin-switcher"
          ref={(el) => {
            if (el) el.getBoundingClientRect = () => buildRect(40, 20, 420, 44);
          }}
        />
        <div
          data-tour="tour-ge-admin-tab-config"
          ref={(el) => {
            if (el) el.getBoundingClientRect = () => buildRect(42, 240, 200, 40);
          }}
        />
        <div
          data-tour="tour-ge-revisiones-btn"
          ref={(el) => {
            if (el) el.getBoundingClientRect = () => buildRect(100, 500, 140, 38);
          }}
        />
        <div
          data-tour="tour-ge-filtros"
          ref={(el) => {
            if (el) el.getBoundingClientRect = () => buildRect(180, 40, 620, 64);
          }}
        />
        <div
          data-tour="tour-ge-tabs-nav"
          ref={(el) => {
            if (el) el.getBoundingClientRect = () => buildRect(270, 40, 540, 42);
          }}
        />
        <div
          data-tour="tour-ge-cfg-campanas-header"
          ref={(el) => {
            if (el) el.getBoundingClientRect = () => buildRect(120, 40, 700, 72);
          }}
        />
        <GestionEstrategicaSpotlightTour
          isOpen={true}
          onClose={onClose}
          role="admin"
          mode="continuo"
          onTabChange={onTabChange}
          canEditHeroTitle={false}
          hasHistorialBtn={false}
          hasSaveControls={false}
        />
      </div>
    );

    // Paso 1: Bienvenida en Matriz
    expect(screen.getByText('Matriz Estratégica Regional (DREP)')).toBeInTheDocument();
    expect(onTabChange).toHaveBeenCalledWith('matriz');

    // Avanzar hasta el paso puente hacia Configuración (5 clics: switcher -> revisiones -> filtros -> tabs -> puente)
    for (let i = 0; i < 5; i += 1) {
      fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
      act(() => {
        jest.advanceTimersByTime(250);
      });
    }

    expect(
      screen.getByText('Continuar a Configuración de Campañas')
    ).toBeInTheDocument();
    expect(screen.getByText('Pasemos a Configuración')).toBeInTheDocument();

    // Al pulsar Siguiente cambia automáticamente a la pestaña de Configuración y continúa el mismo tour
    onTabChange.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Siguiente/i }));
    act(() => {
      jest.advanceTimersByTime(250);
    });

    expect(onTabChange).toHaveBeenCalledWith('configuracion');
    expect(
      screen.getByText('Resumen de Campañas Activas por Rol')
    ).toBeInTheDocument();
    expect(screen.getByText('Revisa activos por rol')).toBeInTheDocument();

    // Retroceder regresa automáticamente a la pestaña de Matriz en el paso puente
    onTabChange.mockClear();
    fireEvent.click(screen.getByRole('button', { name: /Atrás/i }));
    act(() => {
      jest.advanceTimersByTime(250);
    });

    expect(onTabChange).toHaveBeenCalledWith('matriz');
    expect(
      screen.getByText('Continuar a Configuración de Campañas')
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Cerrar guía/i }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(
      window.localStorage.getItem(getGestionEstrategicaTourStorageKey('admin', 'continuo'))
    ).toBe('true');
  });

  it('permite iniciar el onboarding continuo DREP directamente en Configuración manteniendo continuidad hacia Atrás', () => {
    const onClose = jest.fn();
    const onTabChange = jest.fn();

    render(
      <GestionEstrategicaSpotlightTour
        isOpen={true}
        onClose={onClose}
        role="admin"
        mode="continuo"
        initialStepId={DREP_CONTINUO_CONFIG_START_STEP_ID}
        onTabChange={onTabChange}
      />
    );

    expect(
      screen.getByText('Resumen de Campañas Activas por Rol')
    ).toBeInTheDocument();
    expect(onTabChange).toHaveBeenCalledWith('configuracion');

    // Al retroceder desde Configuración vuelve al paso puente de Matriz
    fireEvent.click(screen.getByRole('button', { name: /Atrás/i }));
    act(() => {
      jest.advanceTimersByTime(250);
    });

    expect(onTabChange).toHaveBeenCalledWith('matriz');
    expect(
      screen.getByText('Continuar a Configuración de Campañas')
    ).toBeInTheDocument();
  });
});
