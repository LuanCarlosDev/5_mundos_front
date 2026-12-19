import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, beforeEach } from 'vitest';
import { useUiStore } from '@/shared/stores/ui.store';
import { ComponentsShowcasePage } from '../ComponentsShowcasePage';
import { ToastViewport, TooltipProvider, VisibilityBadge } from '../index';

describe('Design System — Fase 1', () => {
  beforeEach(() => {
    window.localStorage.clear();
    useUiStore.getState().setTheme('dark');
  });

  it('renderiza a página de showcase e alterna entre os temas Masmorra e Pergaminho', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <ComponentsShowcasePage />
        <ToastViewport />
      </TooltipProvider>,
    );

    expect(screen.getByText('Sistema de Design — 5 Mundos')).toBeInTheDocument();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    const toggleBtn = screen.getByRole('button', {
      name: /Alternar para tema Pergaminho/i,
    });
    await user.click(toggleBtn);

    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    expect(window.localStorage.getItem('5mundos:theme')).toBe('light');
  });

  it('exibe os três selos de visibilidade com texto explícito', () => {
    render(
      <div>
        <VisibilityBadge visibility="PRIVATE" />
        <VisibilityBadge visibility="TEAM" />
        <VisibilityBadge visibility="REVEALED" />
      </div>,
    );

    expect(screen.getByText('Privado')).toBeInTheDocument();
    expect(screen.getByText('Equipe')).toBeInTheDocument();
    expect(screen.getByText('Revelado')).toBeInTheDocument();
  });

  it('abre o modal interativo e dispara toast de sucesso', async () => {
    const user = userEvent.setup();
    render(
      <TooltipProvider>
        <ComponentsShowcasePage />
        <ToastViewport />
      </TooltipProvider>,
    );

    await user.click(screen.getByRole('button', { name: 'Abrir Modal' }));
    expect(screen.getByText('Criar Nova Era na Timeline')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Salvar' }));
    expect(screen.getByText('Exemplo de ação confirmada')).toBeInTheDocument();
  });
});
