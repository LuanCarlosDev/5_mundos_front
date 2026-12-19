import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import { CheckSquare, Mail } from 'lucide-react';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { Button, Input } from '@/shared/ui';
import { authApi } from './auth.api';
import { forgotPasswordSchema, type ForgotPasswordFormValues } from './auth.schemas';

export function ForgotPasswordPage() {
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    setServerError(null);
    try {
      const res = await authApi.forgotPassword(values.email);
      setSubmittedMessage(res.message);
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : 'Não foi possível enviar a solicitação.',
      );
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl">{ptBR.auth.forgotTitle}</h1>
        <p className="text-sm text-ink-secondary mt-1">{ptBR.auth.forgotSubtitle}</p>
      </div>

      {submittedMessage ? (
        <div className="p-4 border border-status-success bg-status-success-bg text-status-success text-sm flex items-start gap-2.5">
          <CheckSquare className="h-4 w-4 mt-0.5 shrink-0" strokeWidth={1.75} />
          <span>{submittedMessage}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4" noValidate>
          {serverError && (
            <div
              role="alert"
              className="p-3 border border-status-danger bg-status-danger-bg text-status-danger text-sm"
            >
              {serverError}
            </div>
          )}

          <Input
            label={ptBR.auth.email}
            type="email"
            placeholder="cronista@5mundos.com"
            error={errors.email?.message}
            required
            {...register('email')}
          />

          <Button
            type="submit"
            variant="primary"
            loading={isSubmitting}
            leftIcon={<Mail className="h-4 w-4" strokeWidth={1.75} />}
            className="w-full"
          >
            {ptBR.auth.submitForgot}
          </Button>
        </form>
      )}

      <div className="divider-double" />

      <p className="text-sm text-center">
        <Link to="/login" className="text-accent-primary font-semibold hover:underline">
          {ptBR.auth.backToLogin}
        </Link>
      </p>
    </div>
  );
}
