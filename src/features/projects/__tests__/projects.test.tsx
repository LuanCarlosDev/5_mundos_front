import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AcceptInvitePage } from '../AcceptInvitePage';
import { calendarConfigSchema, createInviteSchema, createProjectSchema } from '../projects.schemas';

describe('Projetos, Convites e Calendário — Fase 3', () => {
  it('valida regras do schema de criação de projeto com 5 planetas', () => {
    const valid = createProjectSchema.safeParse({
      name: 'Crônicas dos Cinco Mundos',
      description: 'Ambientação medieval',
      universeName: 'O Cosmos',
      planet1: 'Aethelgard',
      planet2: 'Khaz-Vorr',
      planet3: 'Sylvaria',
      planet4: 'Thalassor',
      planet5: 'Umbrael',
    });
    expect(valid.success).toBe(true);

    const invalid = createProjectSchema.safeParse({
      name: 'A',
      planet1: 'P1',
      planet2: 'P2',
      planet3: 'P3',
      planet4: 'P4',
      planet5: '',
    });
    expect(invalid.success).toBe(false);
  });

  it('impede convite com papel OWNER e valida limites de uso/expiração', () => {
    const ownerInvite = createInviteSchema.safeParse({
      email: '',
      role: 'OWNER',
      maxUses: 1,
      expiresInHours: 72,
    });
    expect(ownerInvite.success).toBe(false);

    const validLinkInvite = createInviteSchema.safeParse({
      email: '',
      role: 'EDITOR',
      maxUses: 5,
      expiresInHours: 48,
    });
    expect(validLinkInvite.success).toBe(true);
  });

  it('valida calendário customizado (1..36 meses, 1..1000 dias)', () => {
    const emptyMonths = calendarConfigSchema.safeParse({
      yearZeroLabel: 'Ano Zero',
      beforeZeroSuffix: 'A.C.',
      afterZeroSuffix: 'D.C.',
      months: [],
    });
    expect(emptyMonths.success).toBe(false);

    const validCalendar = calendarConfigSchema.safeParse({
      yearZeroLabel: 'Ano da Convergência',
      beforeZeroSuffix: 'A.C.',
      afterZeroSuffix: 'D.C.',
      months: [
        { name: 'Alvorada', days: 30 },
        { name: 'Véspera', days: 35 },
      ],
    });
    expect(validCalendar.success).toBe(true);
  });

  it('detecta token na URL na página de aceite de convite e valida tamanho mínimo', async () => {
    const user = userEvent.setup();
    const qc = new QueryClient();

    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/invites/accept?token=curto']}>
          <AcceptInvitePage />
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByDisplayValue('curto')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Aceitar Convite' }));
    expect(
      await screen.findByText('Informe um token de convite válido (mínimo 16 caracteres).'),
    ).toBeInTheDocument();
  });
});
