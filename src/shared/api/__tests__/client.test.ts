import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { api } from '../client';
import { useAuthStore } from '@/shared/stores/auth.store';

describe('API client — refresh automático em fila', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    window.localStorage.clear();
    useAuthStore.getState().setSession({
      accessToken: 'expired-access',
      refreshToken: 'valid-refresh',
      expiresInSeconds: 900,
      user: {
        id: 'u-1',
        email: 'mestre@5mundos.local',
        name: 'Mestre',
        cursorColor: '#C9A227',
        emailVerifiedAt: null,
      },
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    vi.restoreAllMocks();
  });

  it('dispara apenas um POST /auth/refresh para múltiplas requisições 401 simultâneas', async () => {
    let refreshCalls = 0;

    globalThis.fetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      if (url.endsWith('/auth/refresh')) {
        refreshCalls += 1;
        await new Promise((r) => setTimeout(r, 25));
        return new Response(
          JSON.stringify({
            accessToken: 'fresh-access',
            refreshToken: 'fresh-refresh',
            expiresInSeconds: 900,
            user: useAuthStore.getState().user,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } },
        );
      }

      const authHeader = (init?.headers as Record<string, string> | undefined)?.Authorization;
      if (authHeader === 'Bearer expired-access') {
        return new Response(
          JSON.stringify({ statusCode: 401, error: 'Unauthorized', message: 'Token expirado' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } },
        );
      }

      if (authHeader === 'Bearer fresh-access') {
        return new Response(JSON.stringify({ ok: true, url }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(JSON.stringify({ statusCode: 401 }), { status: 401 });
    }) as typeof fetch;

    const results = await Promise.all([
      api.get<{ ok: boolean }>('/projects'),
      api.get<{ ok: boolean }>('/users/me'),
      api.get<{ ok: boolean }>('/projects/123'),
    ]);

    expect(refreshCalls).toBe(1);
    expect(results.every((r) => r.ok)).toBe(true);
    expect(useAuthStore.getState().accessToken).toBe('fresh-access');
    expect(useAuthStore.getState().refreshToken).toBe('fresh-refresh');
  });

  it('encerra a sessão e marca sessionExpired quando o refresh falha', async () => {
    globalThis.fetch = vi.fn(async () => {
      return new Response(
        JSON.stringify({ statusCode: 401, error: 'Unauthorized', message: 'Revogado' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } },
      );
    }) as typeof fetch;

    await expect(api.get('/projects')).rejects.toThrow();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().sessionExpired).toBe(true);
  });
});
