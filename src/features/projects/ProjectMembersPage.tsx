import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Copy, Link2, LogOut, Mail, Plus, Trash2, UserMinus, Users } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import type { ProjectInvite, ProjectMember, ProjectRole } from '@/shared/api/types';
import { canManageProject, isOwner } from '@/shared/permissions/permissions';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify } from '@/shared/stores/ui.store';
import { useWorldStore } from '@/shared/stores/world.store';
import {
  Avatar,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
  Table,
  type TableColumn,
} from '@/shared/ui';
import { projectsApi } from './projects.api';
import { createInviteSchema, type CreateInviteFormValues } from './projects.schemas';

const ROLE_OPTIONS_FOR_ADMIN: Array<{ value: ProjectRole; label: string }> = [
  { value: 'ADMIN', label: ptBR.roles.ADMIN },
  { value: 'EDITOR', label: ptBR.roles.EDITOR },
  { value: 'VIEWER', label: ptBR.roles.VIEWER },
  { value: 'PLAYER', label: ptBR.roles.PLAYER },
];

const ROLE_OPTIONS_FOR_OWNER: Array<{ value: ProjectRole; label: string }> = [
  { value: 'OWNER', label: ptBR.roles.OWNER },
  ...ROLE_OPTIONS_FOR_ADMIN,
];

export function ProjectMembersPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const currentUser = useAuthStore((s) => s.user);
  const myRole = useWorldStore((s) => s.myRole);

  const canManage = canManageProject(myRole);
  const amOwner = isOwner(myRole);

  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [generatedInvite, setGeneratedInvite] = useState<ProjectInvite | null>(null);
  const [memberToRemove, setMemberToRemove] = useState<ProjectMember | null>(null);
  const [inviteToRevoke, setInviteToRevoke] = useState<ProjectInvite | null>(null);

  const membersQuery = useQuery({
    queryKey: queryKeys.projectMembers(projectId ?? ''),
    queryFn: () => projectsApi.listMembers(projectId!),
    enabled: Boolean(projectId),
  });

  const invitesQuery = useQuery({
    queryKey: queryKeys.projectInvites(projectId ?? ''),
    queryFn: () => projectsApi.listInvites(projectId!),
    enabled: Boolean(projectId) && canManage,
  });

  const inviteForm = useForm<CreateInviteFormValues>({
    resolver: zodResolver(createInviteSchema),
    defaultValues: {
      email: '',
      role: 'EDITOR',
      maxUses: 1,
      expiresInHours: 72,
    },
  });

  const updateRoleMutation = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: ProjectRole }) =>
      projectsApi.updateMemberRole(projectId!, userId, role),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.projectMembers(projectId!) });
      notify({ variant: 'success', title: 'Papel do membro atualizado.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Não foi possível alterar o papel',
        description: err instanceof ApiError ? err.message : 'Tente novamente.',
      });
    },
  });

  const removeMemberMutation = useMutation({
    mutationFn: (userId: string) => projectsApi.removeMember(projectId!, userId),
    onSuccess: (_res, removedUserId) => {
      setMemberToRemove(null);
      if (removedUserId === currentUser?.id) {
        void queryClient.invalidateQueries({ queryKey: queryKeys.projects });
        notify({ variant: 'info', title: 'Você saiu do projeto.' });
        navigate('/projects', { replace: true });
        return;
      }
      void queryClient.invalidateQueries({ queryKey: queryKeys.projectMembers(projectId!) });
      notify({ variant: 'success', title: 'Membro removido do projeto.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao remover membro',
        description: err instanceof ApiError ? err.message : 'Tente novamente.',
      });
    },
  });

  const createInviteMutation = useMutation({
    mutationFn: (values: CreateInviteFormValues) =>
      projectsApi.createInvite(projectId!, {
        email: values.email.trim() ? values.email.trim() : undefined,
        role: values.role,
        maxUses: values.maxUses,
        expiresInHours: values.expiresInHours,
      }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.projectInvites(projectId!) });
      setGeneratedInvite(created);
      inviteForm.reset();
      notify({ variant: 'success', title: 'Convite criado com sucesso.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao criar convite',
        description: err instanceof ApiError ? err.message : 'Verifique os dados informados.',
      });
    },
  });

  const revokeInviteMutation = useMutation({
    mutationFn: (inviteId: string) => projectsApi.revokeInvite(projectId!, inviteId),
    onSuccess: () => {
      setInviteToRevoke(null);
      void queryClient.invalidateQueries({ queryKey: queryKeys.projectInvites(projectId!) });
      notify({ variant: 'info', title: 'Convite revogado.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao revogar convite',
        description: err instanceof ApiError ? err.message : 'Tente novamente.',
      });
    },
  });

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify({ variant: 'success', title: `${label} copiado.` });
    } catch {
      notify({ variant: 'warning', title: 'Não foi possível copiar automaticamente.' });
    }
  };

  const memberColumns: TableColumn<ProjectMember>[] = [
    {
      key: 'member',
      header: 'Membro',
      render: (m) => (
        <div className="flex items-center gap-3">
          <Avatar name={m.user.name} color={m.user.cursorColor} size="sm" />
          <div>
            <p className="font-semibold text-ink-primary">
              {m.user.name}{' '}
              {m.userId === currentUser?.id && (
                <span className="text-xs text-accent-primary">(você)</span>
              )}
            </p>
            <p className="text-xs text-ink-secondary">{m.user.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Papel',
      width: '210px',
      render: (m) => {
        const canEditTarget = canManage && (amOwner || m.role !== 'OWNER');
        if (!canEditTarget) {
          return (
            <Badge variant={m.role === 'OWNER' ? 'primary' : 'neutral'}>
              {ptBR.roles[m.role]}
            </Badge>
          );
        }
        return (
          <Select
            value={m.role}
            onValueChange={(nextRole) =>
              updateRoleMutation.mutate({ userId: m.userId, role: nextRole as ProjectRole })
            }
            options={amOwner ? ROLE_OPTIONS_FOR_OWNER : ROLE_OPTIONS_FOR_ADMIN}
          />
        );
      },
    },
    {
      key: 'joinedAt',
      header: 'Entrada',
      render: (m) => (
        <span className="text-xs text-ink-secondary">
          {new Date(m.joinedAt).toLocaleDateString('pt-BR')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Ações',
      align: 'right',
      width: '130px',
      render: (m) => {
        const isSelf = m.userId === currentUser?.id;
        const canRemove = isSelf || (canManage && (amOwner || m.role !== 'OWNER'));
        if (!canRemove) return null;
        return (
          <Button
            variant={isSelf ? 'outline' : 'ghost'}
            size="sm"
            onClick={() => setMemberToRemove(m)}
            leftIcon={
              isSelf ? (
                <LogOut className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <UserMinus className="h-3.5 w-3.5 text-status-danger" strokeWidth={1.75} />
              )
            }
          >
            {isSelf ? 'Sair' : 'Remover'}
          </Button>
        );
      },
    },
  ];

  const inviteColumns: TableColumn<ProjectInvite>[] = [
    {
      key: 'target',
      header: 'Destino',
      render: (inv) =>
        inv.email ? (
          <span className="inline-flex items-center gap-1.5 text-sm">
            <Mail className="h-3.5 w-3.5 text-ink-secondary" strokeWidth={1.75} />
            {inv.email}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-sm text-ink-secondary">
            <Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />
            Link compartilhável
          </span>
        ),
    },
    {
      key: 'role',
      header: 'Papel',
      render: (inv) => <Badge variant="neutral">{ptBR.roles[inv.role]}</Badge>,
    },
    {
      key: 'uses',
      header: 'Usos',
      render: (inv) => (
        <span className="text-sm">
          {inv.usedCount} / {inv.maxUses}
        </span>
      ),
    },
    {
      key: 'expiresAt',
      header: 'Expira em',
      render: (inv) => (
        <span className="text-xs text-ink-secondary">
          {new Date(inv.expiresAt).toLocaleString('pt-BR')}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Ações',
      align: 'right',
      render: (inv) => (
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setInviteToRevoke(inv)}
          leftIcon={<Trash2 className="h-3.5 w-3.5 text-status-danger" strokeWidth={1.75} />}
        >
          Revogar
        </Button>
      ),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="section-label text-xs mb-1">Equipe e Permissões</p>
          <h1 className="text-2xl">{ptBR.nav.members}</h1>
        </div>
        {canManage && (
          <Button
            variant="primary"
            onClick={() => {
              setGeneratedInvite(null);
              setInviteModalOpen(true);
            }}
            leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
          >
            Gerar Convite
          </Button>
        )}
      </div>

      {/* Membros */}
      <section className="flex flex-col gap-3">
        <h3 className="text-xs">Membros Ativos ({membersQuery.data?.length ?? 0})</h3>
        {membersQuery.isLoading ? (
          <Card>
            <Skeleton lines={4} />
          </Card>
        ) : membersQuery.isError ? (
          <Card>
            <p className="text-sm text-status-danger mb-3">
              Não foi possível carregar os membros do projeto.
            </p>
            <Button variant="outline" size="sm" onClick={() => void membersQuery.refetch()}>
              {ptBR.common.retry}
            </Button>
          </Card>
        ) : (
          <Table
            columns={memberColumns}
            data={membersQuery.data ?? []}
            rowKey={(m) => m.id}
            emptyMessage="Nenhum membro encontrado."
          />
        )}
      </section>

      {/* Convites (ADMIN / OWNER) */}
      {canManage && (
        <section className="flex flex-col gap-3">
          <h3 className="text-xs">Convites Ativos ({invitesQuery.data?.length ?? 0})</h3>
          {invitesQuery.isLoading ? (
            <Card>
              <Skeleton lines={3} />
            </Card>
          ) : !invitesQuery.data || invitesQuery.data.length === 0 ? (
            <EmptyState
              icon={<Users className="h-6 w-6" strokeWidth={1.75} />}
              title="Nenhum convite ativo"
              description="Gere um convite por e-mail ou link compartilhável para adicionar colaboradores e jogadores ao projeto."
            />
          ) : (
            <Table
              columns={inviteColumns}
              data={invitesQuery.data}
              rowKey={(inv) => inv.id}
            />
          )}
        </section>
      )}

      {/* Modal Criar Convite */}
      <Modal
        open={inviteModalOpen}
        onOpenChange={setInviteModalOpen}
        title="Gerar Convite de Projeto"
        description="Envie diretamente para um e-mail ou deixe o e-mail em branco para criar um link compartilhável."
        footer={
          generatedInvite ? (
            <Button variant="primary" onClick={() => setInviteModalOpen(false)}>
              Concluir
            </Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => setInviteModalOpen(false)}>
                {ptBR.common.cancel}
              </Button>
              <Button
                variant="primary"
                loading={createInviteMutation.isPending}
                onClick={inviteForm.handleSubmit((v) => createInviteMutation.mutate(v))}
              >
                Criar Convite
              </Button>
            </>
          )
        }
      >
        {generatedInvite ? (
          <div className="flex flex-col gap-4">
            <div className="p-3 border border-status-success bg-status-success-bg text-status-success text-sm">
              Convite criado para o papel <strong>{ptBR.roles[generatedInvite.role]}</strong>. Copie
              o link abaixo agora, pois o token bruto não é exibido novamente depois de fechar este
              painel.
            </div>
            {generatedInvite.inviteUrl && (
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                  Link do Convite
                </span>
                <div className="flex gap-2">
                  <Input readOnly value={generatedInvite.inviteUrl} />
                  <Button
                    variant="primary"
                    onClick={() => copyToClipboard(generatedInvite.inviteUrl!, 'Link')}
                    leftIcon={<Copy className="h-4 w-4" strokeWidth={1.75} />}
                  >
                    Copiar
                  </Button>
                </div>
              </div>
            )}
          </div>
        ) : (
          <form
            onSubmit={inviteForm.handleSubmit((v) => createInviteMutation.mutate(v))}
            className="flex flex-col gap-4"
            noValidate
          >
            <Input
              label="E-mail (opcional)"
              type="email"
              placeholder="Deixe vazio para gerar link compartilhável"
              error={inviteForm.formState.errors.email?.message}
              {...inviteForm.register('email')}
            />
            <Select
              label="Papel do Convidado"
              value={inviteForm.watch('role')}
              onValueChange={(v) =>
                inviteForm.setValue('role', v as CreateInviteFormValues['role'])
              }
              options={ROLE_OPTIONS_FOR_ADMIN}
            />
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Máximo de Usos"
                type="number"
                min={1}
                max={100}
                error={inviteForm.formState.errors.maxUses?.message}
                {...inviteForm.register('maxUses')}
              />
              <Input
                label="Validade (horas)"
                type="number"
                min={1}
                max={720}
                error={inviteForm.formState.errors.expiresInHours?.message}
                {...inviteForm.register('expiresInHours')}
              />
            </div>
          </form>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onOpenChange={(open) => !open && setMemberToRemove(null)}
        title={
          memberToRemove?.userId === currentUser?.id
            ? 'Sair deste projeto?'
            : `Remover ${memberToRemove?.user.name ?? ''}?`
        }
        description={
          memberToRemove?.userId === currentUser?.id
            ? 'Você perderá o acesso aos 6 mundos deste projeto até receber um novo convite.'
            : 'O membro perderá acesso imediato a todos os mundos deste projeto.'
        }
        confirmLabel={memberToRemove?.userId === currentUser?.id ? 'Sair do Projeto' : 'Remover'}
        loading={removeMemberMutation.isPending}
        onConfirm={() => {
          if (memberToRemove) {
            removeMemberMutation.mutate(memberToRemove.userId);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(inviteToRevoke)}
        onOpenChange={(open) => !open && setInviteToRevoke(null)}
        title="Revogar convite?"
        description="Este link/token deixará de funcionar imediatamente para novos acessos."
        confirmLabel="Revogar"
        loading={revokeInviteMutation.isPending}
        onConfirm={() => {
          if (inviteToRevoke) {
            revokeInviteMutation.mutate(inviteToRevoke.id);
          }
        }}
      />
    </div>
  );
}
