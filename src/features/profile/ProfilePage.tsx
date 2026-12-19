import { useEffect, useState, type ChangeEvent } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, KeyRound, LogOut, Mail, Save, Upload } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '@/features/auth/auth.api';
import {
  changePasswordSchema,
  updateProfileSchema,
  type ChangePasswordFormValues,
  type UpdateProfileFormValues,
} from '@/features/auth/auth.schemas';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import { disconnectRealtimeSocket } from '@/shared/realtime/socketClient';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify } from '@/shared/stores/ui.store';
import { Avatar, Badge, Button, Card, ConfirmDialog, Input, Skeleton, ThemeToggle } from '@/shared/ui';

export function ProfilePage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const setUser = useAuthStore((s) => s.setUser);
  const clearSession = useAuthStore((s) => s.clearSession);
  const [logoutAllOpen, setLogoutAllOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const meQuery = useQuery({
    queryKey: queryKeys.me,
    queryFn: authApi.getMe,
  });

  const avatarFileId = meQuery.data?.avatarFileId ?? null;
  const avatarFileQuery = useQuery({
    queryKey: queryKeys.file(avatarFileId ?? ''),
    queryFn: () => authApi.getFileMetadata(avatarFileId!),
    enabled: Boolean(avatarFileId),
  });

  const profileForm = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: meQuery.data?.name ?? '',
      cursorColor: meQuery.data?.cursorColor ?? '#C9A227',
    },
  });

  useEffect(() => {
    if (meQuery.data) {
      profileForm.reset({
        name: meQuery.data.name,
        cursorColor: meQuery.data.cursorColor,
      });
    }
  }, [meQuery.data, profileForm]);

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { currentPassword: '', newPassword: '', confirmPassword: '' },
  });

  const updateProfileMutation = useMutation({
    mutationFn: authApi.updateMe,
    onSuccess: (updated) => {
      setUser(updated);
      void queryClient.invalidateQueries({ queryKey: queryKeys.me });
      notify({ variant: 'success', title: 'Perfil atualizado com sucesso.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao atualizar perfil',
        description: err instanceof ApiError ? err.message : 'Tente novamente.',
      });
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: (values: ChangePasswordFormValues) =>
      authApi.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: (res) => {
      notify({ variant: 'success', title: res.message });
      disconnectRealtimeSocket();
      clearSession(false);
      navigate('/login', { replace: true });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao alterar senha',
        description: err instanceof ApiError ? err.message : 'Verifique sua senha atual.',
      });
    },
  });

  const handleAvatarChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const uploaded = await authApi.uploadAvatar(file);
      await updateProfileMutation.mutateAsync({ avatarFileId: uploaded.id });
    } catch (err) {
      notify({
        variant: 'danger',
        title: 'Falha no envio do avatar',
        description: err instanceof ApiError ? err.message : 'Envie PNG, JPEG ou WebP (máx. 5 MB).',
      });
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleResendVerification = async () => {
    try {
      const res = await authApi.resendVerification();
      notify({ variant: 'info', title: res.message });
    } catch (err) {
      notify({
        variant: 'danger',
        title: 'Não foi possível reenviar',
        description: err instanceof ApiError ? err.message : 'Tente novamente em instantes.',
      });
    }
  };

  const handleLogoutAll = async () => {
    try {
      await authApi.logoutAll();
      disconnectRealtimeSocket();
      clearSession(false);
      notify({ variant: 'info', title: 'Todas as sessões foram encerradas.' });
      navigate('/login', { replace: true });
    } catch (err) {
      notify({
        variant: 'danger',
        title: 'Erro ao encerrar sessões',
        description: err instanceof ApiError ? err.message : 'Tente novamente.',
      });
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-primary">
      <header className="border-b-2 border-line bg-surface">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link to="/projects">
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                {ptBR.nav.projects}
              </Button>
            </Link>
            <h1 className="text-xl">{ptBR.nav.profile}</h1>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-8 flex flex-col gap-6">
        {meQuery.isLoading ? (
          <Card>
            <Skeleton className="h-8 w-48 mb-4" />
            <Skeleton lines={4} />
          </Card>
        ) : meQuery.isError || !meQuery.data ? (
          <Card>
            <p className="text-sm text-status-danger mb-3">
              Não foi possível carregar os dados do perfil.
            </p>
            <Button variant="outline" onClick={() => void meQuery.refetch()}>
              {ptBR.common.retry}
            </Button>
          </Card>
        ) : (
          <>
            <Card ornate header={<h3 className="text-xs">Identidade e Aparência</h3>}>
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 mb-6">
                <Avatar
                  name={meQuery.data.name}
                  src={avatarFileQuery.data?.downloadUrl}
                  color={profileForm.watch('cursorColor')}
                  size="lg"
                />
                <div className="flex flex-col gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-display font-bold text-lg">{meQuery.data.name}</span>
                    {meQuery.data.emailVerifiedAt ? (
                      <Badge variant="success">E-mail verificado</Badge>
                    ) : (
                      <Badge variant="warning">E-mail pendente</Badge>
                    )}
                  </div>
                  <p className="text-sm text-ink-secondary">{meQuery.data.email}</p>
                  <div className="flex flex-wrap items-center gap-2 mt-1">
                    <label className="inline-flex items-center gap-2 h-8 px-3 text-xs font-semibold uppercase tracking-wider border border-line bg-elevated hover:border-accent-primary cursor-pointer">
                      <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>{uploadingAvatar ? 'Enviando...' : 'Alterar Avatar'}</span>
                      <input
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        className="sr-only"
                        disabled={uploadingAvatar}
                        onChange={handleAvatarChange}
                      />
                    </label>
                    {!meQuery.data.emailVerifiedAt && (
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Mail className="h-3.5 w-3.5" strokeWidth={1.75} />}
                        onClick={handleResendVerification}
                      >
                        Reenviar Verificação
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <form
                onSubmit={profileForm.handleSubmit((values) =>
                  updateProfileMutation.mutate(values),
                )}
                className="grid grid-cols-1 sm:grid-cols-2 gap-4"
                noValidate
              >
                <Input
                  label={ptBR.auth.name}
                  error={profileForm.formState.errors.name?.message}
                  {...profileForm.register('name')}
                />
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold uppercase tracking-[0.08em] text-ink-secondary">
                    {ptBR.auth.cursorColor}
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={profileForm.watch('cursorColor')}
                      onChange={(e) =>
                        profileForm.setValue('cursorColor', e.target.value, {
                          shouldValidate: true,
                        })
                      }
                      className="h-10 w-14 border border-line bg-elevated p-1 cursor-pointer"
                    />
                    <Input
                      error={profileForm.formState.errors.cursorColor?.message}
                      {...profileForm.register('cursorColor')}
                    />
                  </div>
                </div>
                <div className="sm:col-span-2 flex justify-end">
                  <Button
                    type="submit"
                    variant="primary"
                    loading={updateProfileMutation.isPending}
                    leftIcon={<Save className="h-4 w-4" strokeWidth={1.75} />}
                  >
                    Salvar Alterações
                  </Button>
                </div>
              </form>
            </Card>

            <Card header={<h3 className="text-xs">Segurança e Sessões</h3>}>
              <form
                onSubmit={passwordForm.handleSubmit((values) =>
                  changePasswordMutation.mutate(values),
                )}
                className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6"
                noValidate
              >
                <Input
                  label={ptBR.auth.currentPassword}
                  type="password"
                  error={passwordForm.formState.errors.currentPassword?.message}
                  {...passwordForm.register('currentPassword')}
                />
                <Input
                  label={ptBR.auth.newPassword}
                  type="password"
                  error={passwordForm.formState.errors.newPassword?.message}
                  {...passwordForm.register('newPassword')}
                />
                <Input
                  label={ptBR.auth.confirmPassword}
                  type="password"
                  error={passwordForm.formState.errors.confirmPassword?.message}
                  {...passwordForm.register('confirmPassword')}
                />
                <div className="sm:col-span-3 flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-line-subtle">
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<LogOut className="h-4 w-4" strokeWidth={1.75} />}
                    onClick={() => setLogoutAllOpen(true)}
                  >
                    Encerrar Todas as Sessões
                  </Button>
                  <Button
                    type="submit"
                    variant="secondary"
                    loading={changePasswordMutation.isPending}
                    leftIcon={<KeyRound className="h-4 w-4" strokeWidth={1.75} />}
                  >
                    Alterar Senha
                  </Button>
                </div>
              </form>
            </Card>
          </>
        )}
      </main>

      <ConfirmDialog
        open={logoutAllOpen}
        onOpenChange={setLogoutAllOpen}
        title="Encerrar todas as sessões ativas?"
        description="Todos os dispositivos conectados com esta conta serão desconectados imediatamente."
        confirmLabel="Encerrar sessões"
        onConfirm={handleLogoutAll}
      />
    </div>
  );
}
