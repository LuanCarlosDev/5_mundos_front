import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus } from 'lucide-react';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify } from '@/shared/stores/ui.store';
import { Button, Input } from '@/shared/ui';
import { authApi } from './auth.api';
import { registerSchema, type RegisterFormValues } from './auth.schemas';

const CURSOR_PALETTE = ['#C9A227', '#8B1E2D', '#2F5D3A', '#3C5A78', '#B87333', '#7A548F'];

export function RegisterPage() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      name: '',
      email: '',
      password: '',
      cursorColor: '#C9A227',
    },
  });

  const selectedColor = watch('cursorColor');

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      const response = await authApi.register(values);
      setSession(response);
      notify({
        variant: 'success',
        title: 'Conta criada com sucesso',
        description: 'Verifique sua caixa de entrada para confirmar o e-mail.',
      });
      navigate('/projects', { replace: true });
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : 'Não foi possível concluir o cadastro.',
      );
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-2xl">{ptBR.auth.registerTitle}</h1>
        <p className="text-sm text-ink-secondary mt-1">{ptBR.auth.registerSubtitle}</p>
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
        <Input
          label={ptBR.auth.name}
          autoComplete="name"
          placeholder="Ex.: Elara, a Cronista"
          error={errors.name?.message}
          required
          {...register('name')}
        />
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
          autoComplete="new-password"
          placeholder="Mínimo de 8 caracteres"
          error={errors.password?.message}
          required
          {...register('password')}
        />

        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-secondary">
            {ptBR.auth.cursorColor}
          </span>
          <div className="flex items-center gap-2">
            {CURSOR_PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => setValue('cursorColor', hex, { shouldValidate: true })}
                aria-label={`Selecionar cor ${hex}`}
                className={`h-8 w-8 border-2 ${
                  selectedColor.toUpperCase() === hex
                    ? 'border-ink-primary scale-105'
                    : 'border-line'
                }`}
                style={{ backgroundColor: hex }}
              />
            ))}
            <input
              type="color"
              aria-label="Cor personalizada do cursor"
              value={selectedColor}
              onChange={(e) => setValue('cursorColor', e.target.value, { shouldValidate: true })}
              className="h-8 w-10 bg-elevated border border-line p-0.5 cursor-pointer"
            />
          </div>
          {errors.cursorColor && (
            <p className="text-xs text-status-danger">{errors.cursorColor.message}</p>
          )}
        </div>

        <Button
          type="submit"
          variant="primary"
          loading={isSubmitting}
          leftIcon={<UserPlus className="h-4 w-4" strokeWidth={1.75} />}
          className="w-full mt-2"
        >
          {ptBR.auth.submitRegister}
        </Button>
      </form>

      <div className="divider-double" />

      <p className="text-sm text-center text-ink-secondary">
        {ptBR.auth.hasAccount}{' '}
        <Link to="/login" className="text-accent-primary font-semibold hover:underline">
          {ptBR.auth.backToLogin}
        </Link>
      </p>
    </div>
  );
}
