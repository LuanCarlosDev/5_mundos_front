import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { SearchPage } from '../SearchPage';

describe('SearchPage — Fase 8', () => {
  it('renderiza estado inicial e filtros de tipo de conteúdo sem dados falsos', () => {
    const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });

    render(
      <QueryClientProvider client={qc}>
        <MemoryRouter initialEntries={['/projects/p-1/search']}>
          <Routes>
            <Route path="/projects/:projectId/search" element={<SearchPage />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>,
    );

    expect(screen.getByText('Digite um termo para pesquisar')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Documento' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Entidade' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Evento' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mapa' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Marcador' })).toBeInTheDocument();
  });
});
