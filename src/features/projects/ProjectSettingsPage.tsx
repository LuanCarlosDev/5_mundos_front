import { useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Calendar, Globe, Orbit, Plus, Save, ShieldAlert, Trash2 } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import type { World } from '@/shared/api/types';
import { canManageProject, getWorldColorVar, isOwner } from '@/shared/permissions/permissions';
import { notify } from '@/shared/stores/ui.store';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ConflictModal,
  EmptyState,
  Input,
  Skeleton,
  Textarea,
  type ConflictFieldDiff,
} from '@/shared/ui';
import { projectsApi } from './projects.api';
import { ImportExportSection } from '@/features/collaboration/ImportExportSection';
import {
  updateProjectSchema,
  updateWorldSchema,
  type UpdateProjectFormValues,
  type UpdateWorldFormValues,
} from './projects.schemas';

export function ProjectSettingsPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedWorldId, setSelectedWorldId] = useState<string | null>(null);
  const [deleteProjectOpen, setDeleteProjectOpen] = useState(false);

  const [conflictState, setConflictState] = useState<{
    open: boolean;
    resourceName: string;
    diffs: ConflictFieldDiff[];
    onReload: () => void;
  }>({ open: false, resourceName: '', diffs: [], onReload: () => undefined });

  const projectQuery = useQuery({
    queryKey: queryKeys.project(projectId ?? ''),
    queryFn: () => projectsApi.get(projectId!),
    enabled: Boolean(projectId),
  });

  const project = projectQuery.data;
  const worlds = project?.worlds ?? [];
  const activeWorld: World | undefined =
    worlds.find((w) => w.id === selectedWorldId) ?? worlds[0];

  const projectForm = useForm<UpdateProjectFormValues>({
    resolver: zodResolver(updateProjectSchema),
    defaultValues: { name: '', description: '' },
  });

  const worldForm = useForm<UpdateWorldFormValues>({
    resolver: zodResolver(updateWorldSchema),
    defaultValues: {
      name: '',
      description: '',
      calendarConfig: {
        yearZeroLabel: 'Ano Zero',
        beforeZeroSuffix: 'A.C.',
        afterZeroSuffix: 'D.C.',
        months: [{ name: 'Alvorada', days: 30 }],
      },
    },
  });

  const monthsFieldArray = useFieldArray({
    control: worldForm.control,
    name: 'calendarConfig.months',
  });

  useEffect(() => {
    if (project) {
      projectForm.reset({
        name: project.name,
        description: project.description ?? '',
      });
      if (!selectedWorldId && project.worlds[0]) {
        setSelectedWorldId(project.worlds[0].id);
      }
    }
  }, [project, projectForm, selectedWorldId]);

  useEffect(() => {
    if (activeWorld) {
      worldForm.reset({
        name: activeWorld.name,
        description: activeWorld.description ?? '',
        calendarConfig: activeWorld.calendarConfig,
      });
    }
  }, [activeWorld, worldForm]);

  const updateProjectMutation = useMutation({
    mutationFn: (values: UpdateProjectFormValues) =>
      projectsApi.update(projectId!, {
        version: project!.version,
        name: values.name,
        description: values.description || null,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.project(projectId!) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects });
      notify({ variant: 'success', title: 'Configurações do projeto salvas.' });
    },
    onError: async (err, variables) => {
      if (err instanceof ApiError && err.isVersionConflict) {
        const fresh = await projectsApi.get(projectId!);
        setConflictState({
          open: true,
          resourceName: `o projeto "${fresh.name}"`,
          diffs: [
            { label: 'Nome', localValue: variables.name, serverValue: fresh.name },
            {
              label: 'Descrição',
              localValue: variables.description ?? '',
              serverValue: fresh.description ?? '',
            },
          ],
          onReload: () => {
            void queryClient.invalidateQueries({ queryKey: queryKeys.project(projectId!) });
            projectForm.reset({ name: fresh.name, description: fresh.description ?? '' });
            setConflictState((prev) => ({ ...prev, open: false }));
          },
        });
        return;
      }
      notify({
        variant: 'danger',
        title: 'Erro ao salvar projeto',
        description: err instanceof ApiError ? err.message : 'Tente novamente.',
      });
    },
  });

  const updateWorldMutation = useMutation({
    mutationFn: (values: UpdateWorldFormValues) =>
      projectsApi.updateWorld(projectId!, activeWorld!.id, {
        version: activeWorld!.version,
        name: values.name,
        description: values.description || null,
        calendarConfig: values.calendarConfig,
      }),
    onSuccess: (updated) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.project(projectId!) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.world(projectId!, updated.id) });
      notify({ variant: 'success', title: `Mundo "${updated.name}" atualizado.` });
    },
    onError: async (err, variables) => {
      if (err instanceof ApiError && err.isVersionConflict && activeWorld) {
        const fresh = await projectsApi.getWorld(projectId!, activeWorld.id);
        setConflictState({
          open: true,
          resourceName: `o mundo "${fresh.name}"`,
          diffs: [
            { label: 'Nome', localValue: variables.name, serverValue: fresh.name },
            {
              label: 'Descrição',
              localValue: variables.description ?? '',
              serverValue: fresh.description ?? '',
            },
            {
              label: 'Meses no Calendário',
              localValue: `${variables.calendarConfig.months.length} meses`,
              serverValue: `${fresh.calendarConfig.months.length} meses`,
            },
          ],
          onReload: () => {
            void queryClient.invalidateQueries({ queryKey: queryKeys.project(projectId!) });
            worldForm.reset({
              name: fresh.name,
              description: fresh.description ?? '',
              calendarConfig: fresh.calendarConfig,
            });
            setConflictState((prev) => ({ ...prev, open: false }));
          },
        });
        return;
      }
      notify({
        variant: 'danger',
        title: 'Erro ao atualizar mundo',
        description: err instanceof ApiError ? err.message : 'Verifique o calendário informado.',
      });
    },
  });

  const deleteProjectMutation = useMutation({
    mutationFn: () => projectsApi.remove(projectId!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.projects });
      notify({ variant: 'info', title: 'Projeto movido para a lixeira.' });
      navigate('/projects', { replace: true });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao excluir projeto',
        description: err instanceof ApiError ? err.message : 'Apenas o OWNER pode excluir.',
      });
    },
  });

  if (projectQuery.isLoading) {
    return (
      <Card>
        <Skeleton className="h-7 w-64 mb-4" />
        <Skeleton lines={5} />
      </Card>
    );
  }

  if (!project) return null;

  if (!canManageProject(project.myRole)) {
    return (
      <EmptyState
        icon={<ShieldAlert className="h-6 w-6" strokeWidth={1.75} />}
        title="Acesso restrito"
        description="Apenas Administradores e Proprietários podem alterar as configurações do projeto e dos mundos."
      />
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="border-b border-line pb-4">
        <p className="section-label text-xs mb-1">Administração</p>
        <h1 className="text-2xl">{ptBR.nav.settings}</h1>
      </div>

      {/* Dados do Projeto */}
      <Card header={<h3 className="text-xs">Dados Gerais do Projeto (v{project.version})</h3>}>
        <form
          onSubmit={projectForm.handleSubmit((v) => updateProjectMutation.mutate(v))}
          className="flex flex-col gap-4"
          noValidate
        >
          <Input
            label="Nome do Projeto"
            error={projectForm.formState.errors.name?.message}
            required
            {...projectForm.register('name')}
          />
          <Textarea
            label="Descrição"
            rows={3}
            error={projectForm.formState.errors.description?.message}
            {...projectForm.register('description')}
          />
          <div className="flex justify-end">
            <Button
              type="submit"
              variant="primary"
              loading={updateProjectMutation.isPending}
              leftIcon={<Save className="h-4 w-4" strokeWidth={1.75} />}
            >
              Salvar Projeto
            </Button>
          </div>
        </form>
      </Card>

      {/* Editor dos 6 Mundos e Calendário */}
      <Card
        ornate
        header={
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-accent-primary" strokeWidth={1.75} />
            <h3 className="text-xs">Os 6 Mundos e Calendários Customizados</h3>
          </div>
        }
      >
        <div className="flex flex-wrap gap-2 mb-6">
          {worlds.map((w) => {
            const selected = activeWorld?.id === w.id;
            const color = getWorldColorVar(w.orderIndex);
            return (
              <button
                key={w.id}
                type="button"
                onClick={() => setSelectedWorldId(w.id)}
                className={`inline-flex items-center gap-2 px-3 py-2 text-sm border transition-colors ${
                  selected
                    ? 'bg-surface border-2 text-ink-primary font-semibold'
                    : 'bg-elevated border-line text-ink-secondary hover:text-ink-primary'
                }`}
                style={selected ? { borderColor: color } : undefined}
              >
                {w.type === 'UNIVERSE' ? (
                  <Orbit className="h-4 w-4" style={{ color }} strokeWidth={1.75} />
                ) : (
                  <Globe className="h-4 w-4" style={{ color }} strokeWidth={1.75} />
                )}
                <span>{w.name}</span>
              </button>
            );
          })}
        </div>

        {activeWorld && (
          <form
            onSubmit={worldForm.handleSubmit((v) => updateWorldMutation.mutate(v))}
            className="flex flex-col gap-5"
            noValidate
          >
            <div className="flex items-center justify-between gap-2">
              <Badge variant="neutral">
                {ptBR.worldTypes[activeWorld.type]} — Versão {activeWorld.version}
              </Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Input
                label="Nome do Mundo"
                error={worldForm.formState.errors.name?.message}
                required
                {...worldForm.register('name')}
              />
              <Input
                label="Rótulo do Ano Zero"
                error={worldForm.formState.errors.calendarConfig?.yearZeroLabel?.message}
                required
                {...worldForm.register('calendarConfig.yearZeroLabel')}
              />
            </div>

            <Textarea
              label="Descrição do Mundo"
              rows={2}
              error={worldForm.formState.errors.description?.message}
              {...worldForm.register('description')}
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Sufixo Antes do Ano Zero"
                placeholder="A.C."
                error={worldForm.formState.errors.calendarConfig?.beforeZeroSuffix?.message}
                required
                {...worldForm.register('calendarConfig.beforeZeroSuffix')}
              />
              <Input
                label="Sufixo Depois do Ano Zero"
                placeholder="D.C."
                error={worldForm.formState.errors.calendarConfig?.afterZeroSuffix?.message}
                required
                {...worldForm.register('calendarConfig.afterZeroSuffix')}
              />
            </div>

            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <p className="section-label text-xs">
                  Meses do Calendário ({monthsFieldArray.fields.length} / 36)
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={monthsFieldArray.fields.length >= 36}
                  onClick={() => monthsFieldArray.append({ name: 'Novo Mês', days: 30 })}
                  leftIcon={<Plus className="h-3.5 w-3.5" strokeWidth={1.75} />}
                >
                  Adicionar Mês
                </Button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {monthsFieldArray.fields.map((field, index) => (
                  <div
                    key={field.id}
                    className="flex items-start gap-2 p-2.5 border border-line-subtle bg-surface"
                  >
                    <span className="text-xs font-semibold text-ink-secondary pt-2.5 w-6 shrink-0">
                      {index + 1}.
                    </span>
                    <Input
                      placeholder="Nome do mês"
                      error={
                        worldForm.formState.errors.calendarConfig?.months?.[index]?.name?.message
                      }
                      {...worldForm.register(`calendarConfig.months.${index}.name`)}
                    />
                    <div className="w-24 shrink-0">
                      <Input
                        type="number"
                        min={1}
                        max={1000}
                        placeholder="Dias"
                        error={
                          worldForm.formState.errors.calendarConfig?.months?.[index]?.days?.message
                        }
                        {...worldForm.register(`calendarConfig.months.${index}.days`)}
                      />
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={monthsFieldArray.fields.length <= 1}
                      aria-label={`Remover mês ${index + 1}`}
                      onClick={() => monthsFieldArray.remove(index)}
                      className="mt-1"
                    >
                      <Trash2 className="h-4 w-4 text-status-danger" strokeWidth={1.75} />
                    </Button>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-line-subtle">
              <Button
                type="submit"
                variant="primary"
                loading={updateWorldMutation.isPending}
                leftIcon={<Save className="h-4 w-4" strokeWidth={1.75} />}
              >
                Salvar Mundo e Calendário
              </Button>
            </div>
          </form>
        )}
      </Card>

      {/* Importação e Exportação */}
      <ImportExportSection projectId={project.id} worlds={worlds} />

      {/* Zona de Perigo (apenas OWNER) */}
      {isOwner(project.myRole) && (
        <Card
          header={
            <h3 className="text-xs text-status-danger">Zona de Perigo (Apenas Proprietário)</h3>
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-semibold text-sm">Excluir projeto</p>
              <p className="text-xs text-ink-secondary mt-0.5">
                Move o projeto e seus 6 mundos para a lixeira (soft delete).
              </p>
            </div>
            <Button
              variant="danger"
              onClick={() => setDeleteProjectOpen(true)}
              leftIcon={<Trash2 className="h-4 w-4" strokeWidth={1.75} />}
            >
              Excluir Projeto
            </Button>
          </div>
        </Card>
      )}

      <ConfirmDialog
        open={deleteProjectOpen}
        onOpenChange={setDeleteProjectOpen}
        title={`Excluir o projeto "${project.name}"?`}
        description="Todos os membros perderão o acesso imediato a este projeto e aos 6 mundos vinculados."
        confirmLabel="Excluir Projeto"
        loading={deleteProjectMutation.isPending}
        onConfirm={() => deleteProjectMutation.mutate()}
      />

      <ConflictModal
        open={conflictState.open}
        onOpenChange={(open) => setConflictState((prev) => ({ ...prev, open }))}
        resourceName={conflictState.resourceName}
        diffs={conflictState.diffs}
        onReloadServer={conflictState.onReload}
      />
    </div>
  );
}
