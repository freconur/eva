import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import ConfigurarEvolucionEstudiantesModal from '@/modals/ConfigurarEvolucionEstudiantes';

describe('ConfigurarEvolucionEstudiantesModal', () => {
  it('no renderiza nada cuando showModal es false', () => {
    const { container } = render(
      <ConfigurarEvolucionEstudiantesModal
        showModal={false}
        handleClose={jest.fn()}
        evolucionExportByRole={{ docente: true, director: true, especialista: true }}
        onToggleExportRole={jest.fn()}
      />
    );
    expect(container.firstChild).toBeNull();
  });

  it('renderiza matrices de permisos y niveles por rol (visibilidad y descarga PDF) y dispara los handlers correspondientes', () => {
    const mockToggleVisibilityRole = jest.fn();
    const mockToggleNivelRole = jest.fn();
    const mockToggleExport = jest.fn();
    const mockToggleExportNivelRole = jest.fn();
    const mockToggleQr = jest.fn();
    const mockTogglePhotos = jest.fn();
    const mockToggleCategoriasRingRole = jest.fn();
    const mockToggleCategoriasRingNivelRole = jest.fn();
    render(
      <ConfigurarEvolucionEstudiantesModal
        showModal={true}
        handleClose={jest.fn()}
        evolucionVisibilityByRole={{ docente: true, director: true, especialista: true }}
        evolucionNivelesByRole={{
          docente: { 0: true, 1: false, 2: true },
          director: { 0: true, 1: true, 2: false },
          especialista: { 0: false, 1: true, 2: false },
        }}
        evolucionExportByRole={{ docente: true, director: true, especialista: true }}
        evolucionExportNivelesByRole={{
          docente: { 0: true, 1: true, 2: false },
          director: { 0: false, 1: true, 2: true },
          especialista: { 0: true, 1: false, 2: true },
        }}
        evolucionQrByRole={{ docente: false, director: true, especialista: true }}
        evolucionPhotosByRole={{ docente: true, director: false, especialista: false }}
        evolucionCategoriasRingByRole={{ docente: true, director: true, especialista: true }}
        evolucionCategoriasRingNivelesByRole={{
          docente: { 0: true, 1: false, 2: true },
          director: { 0: true, 1: true, 2: false },
          especialista: { 0: false, 1: true, 2: true },
        }}
        onToggleVisibilityRole={mockToggleVisibilityRole}
        onToggleNivelRole={mockToggleNivelRole}
        onToggleExportRole={mockToggleExport}
        onToggleExportNivelRole={mockToggleExportNivelRole}
        onToggleQrRole={mockToggleQr}
        onTogglePhotosRole={mockTogglePhotos}
        onToggleCategoriasRingRole={mockToggleCategoriasRingRole}
        onToggleCategoriasRingNivelRole={mockToggleCategoriasRingNivelRole}
      />
    );

    expect(screen.getByText('Permisos de Evolución de Estudiantes')).toBeInTheDocument();
    expect(
      screen.getByText('Niveles de institución para ver la pestaña (por rol)')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Niveles de institución para Descargar PDF e Imprimir (por rol)')
    ).toBeInTheDocument();
    expect(
      screen.getByText('Niveles de institución para Anillo exterior de categorías (por rol)')
    ).toBeInTheDocument();

    const docentePrimariaSwitch = screen.getByRole('switch', {
      name: /Habilitar Evolución de Estudiantes para Docentes en Primaria/i,
    });
    const directorSecundariaSwitch = screen.getByRole('switch', {
      name: /Habilitar Evolución de Estudiantes para Directores en Secundaria/i,
    });
    const especialistaInicialSwitch = screen.getByRole('switch', {
      name: /Habilitar Evolución de Estudiantes para Especialistas en Inicial/i,
    });

    expect(docentePrimariaSwitch).toHaveAttribute('aria-checked', 'false');
    expect(directorSecundariaSwitch).toHaveAttribute('aria-checked', 'false');
    expect(especialistaInicialSwitch).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(docentePrimariaSwitch);
    expect(mockToggleNivelRole).toHaveBeenCalledWith('docente', 1, true);

    fireEvent.click(directorSecundariaSwitch);
    expect(mockToggleNivelRole).toHaveBeenCalledWith('director', 2, true);

    fireEvent.click(especialistaInicialSwitch);
    expect(mockToggleNivelRole).toHaveBeenCalledWith('especialista', 0, true);

    // Switches de nivel para Descargar PDF e Imprimir
    const docentePdfSecSwitch = screen.getByRole('switch', {
      name: /Habilitar descarga PDF e impresión para Docentes en Secundaria/i,
    });
    const directorPdfIniSwitch = screen.getByRole('switch', {
      name: /Habilitar descarga PDF e impresión para Directores en Inicial/i,
    });
    const especialistaPdfPrimSwitch = screen.getByRole('switch', {
      name: /Habilitar descarga PDF e impresión para Especialistas en Primaria/i,
    });

    expect(docentePdfSecSwitch).toHaveAttribute('aria-checked', 'false');
    expect(directorPdfIniSwitch).toHaveAttribute('aria-checked', 'false');
    expect(especialistaPdfPrimSwitch).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(docentePdfSecSwitch);
    expect(mockToggleExportNivelRole).toHaveBeenCalledWith('docente', 2, true);

    fireEvent.click(directorPdfIniSwitch);
    expect(mockToggleExportNivelRole).toHaveBeenCalledWith('director', 0, true);

    fireEvent.click(especialistaPdfPrimSwitch);
    expect(mockToggleExportNivelRole).toHaveBeenCalledWith('especialista', 1, true);

    const directorVisibilitySwitch = screen.getByRole('switch', {
      name: /Ver pestaña Evolución de Estudiantes para Directores/i,
    });
    const docenteExportSwitch = screen.getByRole('switch', {
      name: /Descargar PDF e Imprimir Ficha para Docentes/i,
    });
    const docenteQrSwitch = screen.getByRole('switch', {
      name: /Código QR en PDF para Docentes/i,
    });
    const directorPhotosSwitch = screen.getByRole('switch', {
      name: /Fotos \(Docente y Estudiante\) en PDF para Directores/i,
    });

    fireEvent.click(directorVisibilitySwitch);
    expect(mockToggleVisibilityRole).toHaveBeenCalledWith('director', false);

    fireEvent.click(docenteExportSwitch);
    expect(mockToggleExport).toHaveBeenCalledWith('docente', false);

    fireEvent.click(docenteQrSwitch);
    expect(mockToggleQr).toHaveBeenCalledWith('docente', true);

    fireEvent.click(directorPhotosSwitch);
    expect(mockTogglePhotos).toHaveBeenCalledWith('director', true);

    const directorRingRoleSwitch = screen.getByRole('switch', {
      name: /Anillo exterior de categorías en radar para Directores/i,
    });
    const docenteRingPrimariaSwitch = screen.getByRole('switch', {
      name: /Habilitar anillo exterior de categorías para Docentes en Primaria/i,
    });
    expect(docenteRingPrimariaSwitch).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(directorRingRoleSwitch);
    expect(mockToggleCategoriasRingRole).toHaveBeenCalledWith('director', false);

    fireEvent.click(docenteRingPrimariaSwitch);
    expect(mockToggleCategoriasRingNivelRole).toHaveBeenCalledWith('docente', 1, true);
  });

  it('cierra el modal al presionar Escape', () => {
    const mockClose = jest.fn();
    render(
      <ConfigurarEvolucionEstudiantesModal
        showModal={true}
        handleClose={mockClose}
        evolucionExportByRole={{ docente: true, director: true, especialista: true }}
        onToggleExportRole={jest.fn()}
      />
    );

    fireEvent.keyDown(window, { key: 'Escape' });
    expect(mockClose).toHaveBeenCalledTimes(1);
  });

  it('deshabilita los switches de nivel según el permiso padre de cada rol (visibilidad, descarga PDF o anillo)', () => {
    render(
      <ConfigurarEvolucionEstudiantesModal
        showModal={true}
        handleClose={jest.fn()}
        evolucionVisibilityByRole={{ docente: true, director: false, especialista: false }}
        evolucionExportByRole={{ docente: false, director: true, especialista: false }}
        evolucionCategoriasRingByRole={{ docente: false, director: true, especialista: false }}
        onToggleExportRole={jest.fn()}
      />
    );

    expect(
      screen.getByRole('switch', {
        name: /Habilitar Evolución de Estudiantes para Docentes en Primaria/i,
      })
    ).not.toBeDisabled();
    expect(
      screen.getByRole('switch', {
        name: /Habilitar Evolución de Estudiantes para Directores en Primaria/i,
      })
    ).toBeDisabled();
    expect(
      screen.getByRole('switch', {
        name: /Habilitar descarga PDF e impresión para Docentes en Primaria/i,
      })
    ).toBeDisabled();
    expect(
      screen.getByRole('switch', {
        name: /Habilitar descarga PDF e impresión para Directores en Primaria/i,
      })
    ).not.toBeDisabled();
    expect(
      screen.getByRole('switch', {
        name: /Habilitar descarga PDF e impresión para Especialistas en Primaria/i,
      })
    ).toBeDisabled();
    expect(
      screen.getByRole('switch', {
        name: /Habilitar anillo exterior de categorías para Docentes en Primaria/i,
      })
    ).toBeDisabled();
    expect(
      screen.getByRole('switch', {
        name: /Habilitar anillo exterior de categorías para Directores en Primaria/i,
      })
    ).not.toBeDisabled();
  });

  it('permite habilitar o revocar Evolución de Estudiantes de manera individual para cada Especialista Regional', () => {
    const mockToggleRegional = jest.fn();
    render(
      <ConfigurarEvolucionEstudiantesModal
        showModal={true}
        handleClose={jest.fn()}
        evolucionExportByRole={{ docente: true, director: true, especialista: true }}
        onToggleExportRole={jest.fn()}
        especialistasRegionales={[
          { dni: '12345678', nombres: 'Ana', apellidos: 'Quispe', rol: 5, permisoEvolucionEstudiantes: true },
          { dni: '87654321', nombres: 'Luis', apellidos: 'Mamani', rol: 5, permisoEvolucionEstudiantes: false },
        ]}
        onToggleEspecialistaRegionalEvolucion={mockToggleRegional}
      />
    );

    expect(
      screen.getByText('Acceso individual — Especialistas Regionales')
    ).toBeInTheDocument();
    expect(screen.getByText('1/2 habilitados')).toBeInTheDocument();

    const anaSwitch = screen.getByRole('switch', {
      name: /Habilitar Evolución de Estudiantes para Especialista Regional Ana Quispe/i,
    });
    const luisSwitch = screen.getByRole('switch', {
      name: /Habilitar Evolución de Estudiantes para Especialista Regional Luis Mamani/i,
    });

    expect(anaSwitch).toHaveAttribute('aria-checked', 'true');
    expect(luisSwitch).toHaveAttribute('aria-checked', 'false');

    fireEvent.click(luisSwitch);
    expect(mockToggleRegional).toHaveBeenCalledWith('87654321', true);

    fireEvent.click(anaSwitch);
    expect(mockToggleRegional).toHaveBeenCalledWith('12345678', false);
  });
});
