import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it } from 'vitest';
import { useAuthStore } from '@/shared/stores/auth.store';
import { LoginPage } from '../LoginPage';

describe('LoginPage', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession(false);
  });

  it('valida campos obrigatórios conforme regras do backend', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByText('Informe um e-mail válido.')).toBeInTheDocument();
    expect(await screen.findByText('Informe sua senha.')).toBeInTheDocument();
  });

  it('exibe aviso quando a sessão expirou', () => {
    useAuthStore.getState().clearSession(true);
    render(
      <MemoryRouter>
        <LoginPage />
      </MemoryRouter>,
    );

    expect(
      screen.getByText('Sua sessão expirou. Faça login novamente para continuar.'),
    ).toBeInTheDocument();
  });
});
