import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import DrepWhatsNewModal, {
  getDrepWhatsNewStorageKey,
} from '../DrepWhatsNewModal';

jest.mock('next/link', () => ({
  __esModule: true,
  default: ({ href, children, ...rest }: any) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

describe('DrepWhatsNewModal', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it('no renderiza nada para usuarios que no son DREP', () => {
    const { container } = render(
      <DrepWhatsNewModal isDrepUser={false} userDni="12345678" />
    );
    expect(container.firstChild).toBeNull();
  });

  it('muestra las novedades de Gestión Estratégica, Matriz de Resultados y Sidebar al ingresar DREP por primera vez y guarda persistencia al pulsar Entendido', () => {
    const onDismiss = jest.fn();

    render(
      <DrepWhatsNewModal
        isDrepUser={true}
        userDni="99887766"
        onDismiss={onDismiss}
      />
    );

    expect(
      screen.getByText('Nuevas funciones y mejoras en tu portal')
    ).toBeInTheDocument();
    expect(screen.getByText('GESTIÓN ESTRATÉGICA')).toBeInTheDocument();
    expect(screen.getByText('MATRIZ DE RESULTADOS')).toBeInTheDocument();
    expect(screen.getByText('PERSONALIZACIÓN DEL SIDEBAR')).toBeInTheDocument();

    const understoodBtn = screen.getByRole('button', { name: /Entendido/i });
    expect(understoodBtn).toBeInTheDocument();

    fireEvent.click(understoodBtn);

    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(
      window.localStorage.getItem(getDrepWhatsNewStorageKey('99887766'))
    ).toBe('true');
    expect(
      screen.queryByText('Nuevas funciones y mejoras en tu portal')
    ).not.toBeInTheDocument();
  });

  it('no vuelve a abrirse si el usuario DREP ya pulsó Entendido en esta versión', () => {
    window.localStorage.setItem(getDrepWhatsNewStorageKey('99887766'), 'true');

    const { container } = render(
      <DrepWhatsNewModal isDrepUser={true} userDni="99887766" />
    );

    expect(container.firstChild).toBeNull();
  });

  it('cierra y persiste confirmación ante evento cancel (Esc) del diálogo nativo', () => {
    render(<DrepWhatsNewModal isDrepUser={true} userDni="11223344" />);

    const dialog = document.querySelector('dialog') as HTMLDialogElement;
    expect(dialog).toBeInTheDocument();

    fireEvent(dialog, new Event('cancel', { bubbles: false, cancelable: true }));

    expect(
      window.localStorage.getItem(getDrepWhatsNewStorageKey('11223344'))
    ).toBe('true');
    expect(
      screen.queryByText('Nuevas funciones y mejoras en tu portal')
    ).not.toBeInTheDocument();
  });
});
