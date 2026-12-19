import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight,
  FolderPlus,
  Globe,
  Link2,
  LogOut,
  Plus,
  Users,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '@/features/auth/auth.api';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import { disconnectRealtimeSocket } from '@/shared/realtime/socketClient';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify } from '@/shared/stores/ui.store';
import {
  Avatar,
  Badge,
  BrandSeal,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Skeleton,
  Textarea,
  ThemeToggle,
} from '@/shared/ui';
import { projectsApi } from './projects.api';
import { createProjectSchema, type CreateProjectFormValues } from './projects.schemas';

export function ProjectsListPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clearSession = useAuthStore((s) => s.clearSession);

  const [createOpen, setCreateOpen] = useState(false);

  const projectsQuery = useQuery({
    queryKey: queryKeys.projects,
    queryFn: projectsApi.list,
  });

  const form = useForm<CreateProjectFormValues>({
    resolver: zodResolver(createProjectSchema),
    defaultValues: {
      name: '',
      description: '',
      universeName: 'Universo',
      planet1: 'Planeta I',
      planet2: 'Planeta II',
      planet3: 'Planeta III',
      planet4: 'Planeta IV',
      planet5: 'Planeta V',
    },
  });

  const createMutation = useMutation({
    mutationFn: (values: CreateProjectFormValues) =>
      projectsApi.create({
        name: values.name,
        description: values.description || undefined,
        universeName: values.universeName || undefined,
        planetNames: [
          values.planet1,
          values.planet2,
          values.planet3,
          values.planet4,
          values.planet5,
        ],
      }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects });
      setCreateOpen(false);
      form.reset();
      notify({
        variant: 'success',
        title: `Projeto "${created.name}" criado`,
        description: 'Os 6 mundos (Universo + 5 Planetas) foram gerados automaticamente.',
      });
      const firstWorld = created.worlds[0];
      if (firstWorld) {
        navigate(`/projects/${created.id}/worlds/${firstWorld.id}/overview`);
      } else {
        navigate(`/projects/${created.id}`);
      }
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao criar projeto',
        description: err instanceof ApiError ? err.message : 'Verifique os dados informados.',
      });
    },
  });

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
      // Limpa sessão local
    } finally {
      disconnectRealtimeSocket();
      clearSession(false);
      navigate('/login', { replace: true });
    }
  };

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex flex-col">
      <header className="border-b-2 border-line bg-surface">
        <div className="max-w-7xl mx-auto px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandSeal size={34} className="text-ink-primary" />
            <div>
              <h1 className="text-lg leading-tight">{ptBR.app.name}</h1>
              <p className="text-[11px] uppercase tracking-[0.08em] text-ink-secondary font-semibold">
                {ptBR.app.tagline}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/invites/accept">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Link2 className="h-4 w-4" strokeWidth={1.75} />}
              >
                Aceitar Convite
              </Button>
            </Link>
            <ThemeToggle showLabel={false} />
            {user && (
              <Link to="/profile" aria-label={ptBR.nav.profile}>
                <Avatar name={user.name} color={user.cursorColor} size="sm" />
              </Link>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              leftIcon={<LogOut className="h-4 w-4" strokeWidth={1.75} />}
            >
              {ptBR.nav.logout}
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl w-full mx-auto px-6 py-8 flex-1 flex flex-col gap-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
          <div>
            <p className="section-label text-xs mb-1">Mesa de Crônicas</p>
            <h2 className="text-2xl">Seus Projetos</h2>
          </div>
          <Button
            variant="primary"
            onClick={() => setCreateOpen(true)}
            leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
          >
            Novo Projeto
          </Button>
        </div>

        {projectsQuery.isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Card key={idx}>
                <Skeleton className="h-6 w-2/3 mb-3" />
                <Skeleton lines={3} />
              </Card>
            ))}
          </div>
        ) : projectsQuery.isError ? (
          <Card>
            <p className="text-sm text-status-danger mb-3">
              Não foi possível carregar sua lista de projetos.
            </p>
            <Button variant="outline" onClick={() => void projectsQuery.refetch()}>
              {ptBR.common.retry}
            </Button>
          </Card>
        ) : !projectsQuery.data || projectsQuery.data.length === 0 ? (
          <EmptyState
            icon={<FolderPlus className="h-6 w-6" strokeWidth={1.75} />}
            title="Nenhum projeto encontrado"
            description="Crie seu primeiro universo de fantasia com 1 mundo Universo e 5 planetas, ou aceite um convite de outra equipe."
            action={
              <div className="flex flex-wrap gap-2 justify-center">
                <Button
                  variant="primary"
                  onClick={() => setCreateOpen(true)}
                  leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
                >
                  Criar Primeiro Projeto
                </Button>
                <Link to="/invites/accept">
                  <Button variant="outline" leftIcon={<Link2 className="h-4 w-4" />}>
                    Entrar com Convite
                  </Button>
                </Link>
              </div>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {projectsQuery.data.map((project) => (
              <Card
                key={project.id}
                ornate
                header={
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-base truncate">
                      {project.name}
                    </span>
                    <Badge variant={project.myRole === 'OWNER' ? 'primary' : 'neutral'}>
                      {ptBR.roles[project.myRole]}
                    </Badge>
                  </div>
                }
                footer={
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-3 text-xs text-ink-secondary">
                      <span className="inline-flex items-center gap-1">
                        <Globe className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {project._count.worlds} mundos
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {project._count.members} membros
                      </span>
                    </div>
                    <Link to={`/projects/${project.id}`}>
                      <Button
                        variant="primary"
                        size="sm"
                        rightIcon={<ArrowRight className="h-3.5 w-3.5" strokeWidth={1.75} />}
                      >
                        Entrar
                      </Button>
                    </Link>
                  </div>
                }
              >
                <p className="text-sm text-ink-secondary line-clamp-3">
                  {project.description || 'Sem descrição registrada para este universo.'}
                </p>
              </Card>
            ))}
          </div>
        )}
      </main>

      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Criar Novo Projeto"
        description="Todo projeto é criado automaticamente com 6 mundos: 1 Universo global e 5 Planetas."
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              {ptBR.common.cancel}
            </Button>
            <Button
              variant="primary"
              loading={createMutation.isPending}
              onClick={form.handleSubmit((values) => createMutation.mutate(values))}
            >
              Criar Projeto
            </Button>
          </>
        }
      >
        <form
          onSubmit={form.handleSubmit((values) => createMutation.mutate(values))}
          className="flex flex-col gap-4"
          noValidate
        >
          <Input
            label="Nome do Projeto"
            placeholder="Ex.: Crônicas dos Cinco Mundos"
            error={form.formState.errors.name?.message}
            required
            {...form.register('name')}
          />
          <Textarea
            label="Descrição"
            placeholder="Resumo da ambientação, eras e temas centrais..."
            rows={2}
            error={form.formState.errors.description?.message}
            {...form.register('description')}
          />

          <div className="divider-double my-1" />
          <p className="section-label text-xs">Nomes Iniciais dos 6 Mundos</p>

          <Input
            label="Mundo Global (Universo)"
            placeholder="Universo"
            error={form.formState.errors.universeName?.message}
            {...form.register('universeName')}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Planeta I"
              error={form.formState.errors.planet1?.message}
              required
              {...form.register('planet1')}
            />
            <Input
              label="Planeta II"
              error={form.formState.errors.planet2?.message}
              required
              {...form.register('planet2')}
            />
            <Input
              label="Planeta III"
              error={form.formState.errors.planet3?.message}
              required
              {...form.register('planet3')}
            />
            <Input
              label="Planeta IV"
              error={form.formState.errors.planet4?.message}
              required
              {...form.register('planet4')}
            />
            <Input
              label="Planeta V"
              error={form.formState.errors.planet5?.message}
              required
              {...form.register('planet5')}
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
