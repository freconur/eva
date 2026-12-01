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

  it('renderiza la matriz de permisos y niveles por rol (Docentes, Directores y Especialistas) y dispara los handlers correspondientes', () => {
    const mockToggleVisibilityRole = jest.fn();
    const mockToggleNivelRole = jest.fn();
    const mockToggleExport = jest.fn();
    const mockToggleQr = jest.fn();
    const mockTogglePhotos = jest.fn();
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
        evolucionExportByRole={{ docente: true, director: false, especialista: false }}
        evolucionQrByRole={{ docente: false, director: true, especialista: true }}
        evolucionPhotosByRole={{ docente: true, director: false, especialista: false }}
        onToggleVisibilityRole={mockToggleVisibilityRole}
        onToggleNivelRole={mockToggleNivelRole}
        onToggleExportRole={mockToggleExport}
        onToggleQrRole={mockToggleQr}
        onTogglePhotosRole={mockTogglePhotos}
      />
    );

    expect(screen.getByText('Permisos de Evolución de Estudiantes')).toBeInTheDocument();
    expect(screen.queryByText('Visibilidad global de la pestaña')).not.toBeInTheDocument();
    expect(screen.getByText('Ver pestaña Evolución de Estudiantes')).toBeInTheDocument();
    expect(screen.getByText('Niveles de institución habilitados por rol')).toBeInTheDocument();
    expect(screen.getByText('Descargar PDF e Imprimir Ficha')).toBeInTheDocument();
    expect(screen.getByText('Código QR en PDF')).toBeInTheDocument();
    expect(screen.getByText('Fotos (Docente y Estudiante) en PDF')).toBeInTheDocument();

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

    const directorVisibilitySwitch = screen.getByRole('switch', {
      name: /Ver pestaña Evolución de Estudiantes para Directores/i,
    });
    const docenteExportSwitch = screen.getByRole('switch', {
      name: /Descargar PDF e Imprimir Ficha para Docentes/i,
    });
    const especialistaExportSwitch = screen.getByRole('switch', {
      name: /Descargar PDF e Imprimir Ficha para Especialistas/i,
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

    fireEvent.click(especialistaExportSwitch);
    expect(mockToggleExport).toHaveBeenCalledWith('especialista', true);

    fireEvent.click(docenteQrSwitch);
    expect(mockToggleQr).toHaveBeenCalledWith('docente', true);

    fireEvent.click(directorPhotosSwitch);
    expect(mockTogglePhotos).toHaveBeenCalledWith('director', true);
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

  it('deshabilita los switches de nivel únicamente del rol cuya visibilidad esté apagada', () => {
    render(
      <ConfigurarEvolucionEstudiantesModal
        showModal={true}
        handleClose={jest.fn()}
        evolucionVisibilityByRole={{ docente: true, director: false, especialista: false }}
        evolucionNivelesByRole={{
          docente: { 0: true, 1: true, 2: true },
          director: { 0: true, 1: true, 2: true },
          especialista: { 0: true, 1: true, 2: true },
        }}
        evolucionExportByRole={{ docente: true, director: true, especialista: true }}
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
        name: /Habilitar Evolución de Estudiantes para Especialistas en Primaria/i,
      })
    ).toBeDisabled();
  });
});
