import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertTriangle, LogIn } from 'lucide-react';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify } from '@/shared/stores/ui.store';
import { Button, Input } from '@/shared/ui';
import { authApi } from './auth.api';
import { loginSchema, type LoginFormValues } from './auth.schemas';

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const setSession = useAuthStore((s) => s.setSession);
  const sessionExpired = useAuthStore((s) => s.sessionExpired);
  const resetSessionExpired = useAuthStore((s) => s.resetSessionExpired);
  const [serverError, setServerError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from || '/projects';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    resetSessionExpired();
    try {
      const response = await authApi.login(values);
      setSession(response);
      notify({
        variant: 'success',
        title: `Bem-vindo, ${response.user.name}`,
      });
      navigate(from, { replace: true });
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : 'Não foi possível conectar ao servidor.',
      );
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl">{ptBR.auth.loginTitle}</h1>
        <p className="text-sm text-ink-secondary mt-1">{ptBR.auth.loginSubtitle}</p>
      </div>

      {sessionExpired && (
        <div
          role="alert"
          className="flex items-start gap-2.5 p-3 border border-status-warning bg-status-warning-bg text-status-warning text-sm"
        >
          <AlertTriangle className="h-4 w-4 mt-0.5 shrink-0" strokeWidth={1.75} />
          <span>{ptBR.auth.sessionExpiredBanner}</span>
        </div>
      )}

      {serverError && (
        <div
          role="alert"
          className="p-3 border border-status-danger bg-status-danger-bg text-status-danger text-sm"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        <Input
          label={ptBR.auth.email}
          type="email"
          autoComplete="email"
          placeholder="cronista@5mundos.com"
          error={errors.email?.message}
          required
          {...register('email')}
        />
        <Input
          label={ptBR.auth.password}
          type="password"
          autoComplete="current-password"
          placeholder="Sua senha"
          error={errors.password?.message}
          required
          {...register('password')}
        />

        <div className="flex justify-end">
          <Link
            to="/forgot-password"
            className="text-xs font-semibold uppercase tracking-[0.06em] text-accent-primary hover:underline"
          >
            {ptBR.auth.forgotLink}
          </Link>
        </div>

        <Button
          type="submit"
          variant="primary"
          loading={isSubmitting}
          leftIcon={<LogIn className="h-4 w-4" strokeWidth={1.75} />}
          className="w-full"
        >
          {ptBR.auth.submitLogin}
        </Button>
      </form>

      <div className="divider-double" />

      <p className="text-sm text-center text-ink-secondary">
        {ptBR.auth.noAccount}{' '}
        <Link to="/register" className="text-accent-primary font-semibold hover:underline">
          {ptBR.auth.createAccountLink}
        </Link>
      </p>
    </div>
  );
}
