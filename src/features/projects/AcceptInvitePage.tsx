import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CheckSquare, Link2 } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import { notify } from '@/shared/stores/ui.store';
import { BrandSeal, Button, Card, Input, ThemeToggle } from '@/shared/ui';
import { projectsApi } from './projects.api';

export function AcceptInvitePage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const initialToken = searchParams.get('token') ?? '';
  const [token, setToken] = useState(initialToken);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const acceptMutation = useMutation({
    mutationFn: (rawToken: string) => projectsApi.acceptInvite(rawToken.trim()),
    onSuccess: (membership) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects });
      notify({
        variant: 'success',
        title: `Convite aceito: ${membership.project.name}`,
        description: `Você entrou como ${ptBR.roles[membership.role]}.`,
      });
      navigate(`/projects/${membership.projectId}`, { replace: true });
    },
    onError: (err) => {
      setErrorMessage(
        err instanceof ApiError ? err.message : 'Não foi possível aceitar o convite.',
      );
    },
  });

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    if (token.trim().length < 16) {
      setErrorMessage('Informe um token de convite válido (mínimo 16 caracteres).');
      return;
    }
    acceptMutation.mutate(token);
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex flex-col">
      <header className="border-b border-line bg-surface">
        <div className="max-w-4xl mx-auto px-6 py-3.5 flex items-center justify-between">
          <Link to="/projects" className="flex items-center gap-2.5">
            <BrandSeal size={28} />
            <span className="font-display font-bold text-base">{ptBR.app.name}</span>
          </Link>
          <ThemeToggle showLabel={false} />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <Card
            ornate
            header={
              <div className="flex items-center gap-2">
                <Link2 className="h-4 w-4 text-accent-primary" strokeWidth={1.75} />
                <h3 className="text-xs">Aceitar Convite de Projeto</h3>
              </div>
            }
          >
            <form onSubmit={handleSubmit} className="flex flex-col gap-4">
              <p className="text-sm text-ink-secondary">
                {initialToken
                  ? 'Um token de convite foi detectado no link. Confirme abaixo para entrar no projeto.'
                  : 'Cole o token recebido por e-mail ou link compartilhado para entrar em um projeto.'}
              </p>

              {errorMessage && (
                <div
                  role="alert"
                  className="p-3 border border-status-danger bg-status-danger-bg text-status-danger text-sm"
                >
                  {errorMessage}
                </div>
              )}

              <Input
                label="Token do Convite"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Cole o token aqui..."
                required
              />

              <div className="flex items-center justify-between gap-2 pt-2">
                <Link to="/projects">
                  <Button variant="outline" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                    Voltar
                  </Button>
                </Link>
                <Button
                  type="submit"
                  variant="primary"
                  loading={acceptMutation.isPending}
                  leftIcon={<CheckSquare className="h-4 w-4" strokeWidth={1.75} />}
                >
                  Aceitar Convite
                </Button>
              </div>
            </form>
          </Card>
        </div>
      </main>
    </div>
  );
}
