import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckSquare, Loader2, XOctagon } from 'lucide-react';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { Button } from '@/shared/ui';
import { authApi } from './auth.api';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState<'loading' | 'success' | 'error'>(
    token ? 'loading' : 'error',
  );
  const [message, setMessage] = useState<string>(
    token ? 'Validando token de verificação...' : 'Token de verificação ausente na URL.',
  );

  useEffect(() => {
    if (!token) return;
    let active = true;
    authApi
      .verifyEmail(token)
      .then((res) => {
        if (!active) return;
        setStatus('success');
        setMessage(res.message);
      })
      .catch((err) => {
        if (!active) return;
        setStatus('error');
        setMessage(
          err instanceof ApiError ? err.message : 'Token de verificação inválido ou expirado.',
        );
      });
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <div className="flex flex-col gap-5 text-center items-center">
      <h1 className="text-2xl">{ptBR.auth.verifyTitle}</h1>

      {status === 'loading' && (
        <div className="flex items-center gap-2 text-ink-secondary">
          <Loader2 className="h-5 w-5 animate-spin text-accent-primary" strokeWidth={1.75} />
          <span>{message}</span>
        </div>
      )}

      {status === 'success' && (
        <div className="w-full p-4 border border-status-success bg-status-success-bg text-status-success text-sm flex items-center justify-center gap-2">
          <CheckSquare className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{message}</span>
        </div>
      )}

      {status === 'error' && (
        <div className="w-full p-4 border border-status-danger bg-status-danger-bg text-status-danger text-sm flex items-center justify-center gap-2">
          <XOctagon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
          <span>{message}</span>
        </div>
      )}

      <Link to="/projects" className="w-full">
        <Button variant="primary" className="w-full">
          Continuar para a plataforma
        </Button>
      </Link>
    </div>
  );
}
