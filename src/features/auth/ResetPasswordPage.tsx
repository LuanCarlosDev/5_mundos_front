import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { KeyRound } from 'lucide-react';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { notify } from '@/shared/stores/ui.store';
import { Button, Input } from '@/shared/ui';
import { authApi } from './auth.api';
import { resetPasswordSchema, type ResetPasswordFormValues } from './auth.schemas';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const tokenFromUrl = searchParams.get('token') ?? '';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      token: tokenFromUrl,
      newPassword: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: ResetPasswordFormValues) => {
    setServerError(null);
    try {
      const res = await authApi.resetPassword({
        token: values.token,
        newPassword: values.newPassword,
      });
      notify({ variant: 'success', title: res.message });
      navigate('/login', { replace: true });
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : 'Não foi possível redefinir a senha.',
      );
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl">{ptBR.auth.resetTitle}</h1>
        <p className="text-sm text-ink-secondary mt-1">{ptBR.auth.resetSubtitle}</p>
      </div>

      {serverError && (
        <div
          role="alert"
          className="p-3 border border-status-danger bg-status-danger-bg text-status-danger text-sm"
        >
          {serverError}
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
        {!tokenFromUrl && (
          <Input
            label="Token de Recuperação"
            placeholder="Cole o token recebido por e-mail"
            error={errors.token?.message}
            required
            {...register('token')}
          />
        )}
        <Input
          label={ptBR.auth.newPassword}
          type="password"
          autoComplete="new-password"
          error={errors.newPassword?.message}
          required
          {...register('newPassword')}
        />
        <Input
          label={ptBR.auth.confirmPassword}
          type="password"
          autoComplete="new-password"
          error={errors.confirmPassword?.message}
          required
          {...register('confirmPassword')}
        />

        <Button
          type="submit"
          variant="primary"
          loading={isSubmitting}
          leftIcon={<KeyRound className="h-4 w-4" strokeWidth={1.75} />}
          className="w-full"
        >
          {ptBR.auth.submitReset}
        </Button>
      </form>

      <div className="divider-double" />

      <p className="text-sm text-center">
        <Link to="/login" className="text-accent-primary font-semibold hover:underline">
          {ptBR.auth.backToLogin}
        </Link>
      </p>
    </div>
  );
}
