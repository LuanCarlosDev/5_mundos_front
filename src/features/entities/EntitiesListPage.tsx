import { useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Plus, Search, SlidersHorizontal, Sparkles, User } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import type { EntityType, Visibility } from '@/shared/api/types';
import { canManageProject, canWriteContent } from '@/shared/permissions/permissions';
import { getRealtimeSocket } from '@/shared/realtime/socketClient';
import { notify } from '@/shared/stores/ui.store';
import { useWorldStore } from '@/shared/stores/world.store';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
  Textarea,
  VisibilityBadge,
} from '@/shared/ui';
import { entitiesApi } from './entities.api';
import { ALL_ENTITY_TYPES, ENTITY_TYPE_LABELS } from './entities.constants';
import { EntitySchemasModal } from './EntitySchemasModal';

interface EntitiesListPageProps {
  mode: 'characters' | 'all';
}

export function EntitiesListPage({ mode }: EntitiesListPageProps) {
  const { projectId, worldId } = useParams<{ projectId: string; worldId: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const myRole = useWorldStore((s) => s.myRole);
  const canWrite = canWriteContent(myRole);
  const canAdmin = canManageProject(myRole);

  const [typeFilter, setTypeFilter] = useState<string>(mode === 'characters' ? 'CHARACTER' : 'ALL');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [tagFilter, setTagFilter] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [schemasOpen, setSchemasOpen] = useState(false);

  // Estado do formulário de criação dirigido pelo schema
  const [newType, setNewType] = useState<EntityType>(mode === 'characters' ? 'CHARACTER' : 'HOUSE');
  const [newCustomTypeName, setNewCustomTypeName] = useState('');
  const [newName, setNewName] = useState('');
  const [newSummary, setNewSummary] = useState('');
  const [newTags, setNewTags] = useState('');
  const [newVisibility, setNewVisibility] = useState<Visibility>('TEAM');
  const [newAttributes, setNewAttributes] = useState<Record<string, unknown>>({});

  useEffect(() => {
    setTypeFilter(mode === 'characters' ? 'CHARACTER' : 'ALL');
    setNewType(mode === 'characters' ? 'CHARACTER' : 'HOUSE');
  }, [mode]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(searchInput.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const effectiveType: EntityType | undefined =
    mode === 'characters'
      ? 'CHARACTER'
      : typeFilter === 'ALL'
        ? undefined
        : (typeFilter as EntityType);

  const schemasQuery = useQuery({
    queryKey: queryKeys.entitySchemas(projectId ?? '', worldId ?? ''),
    queryFn: () => entitiesApi.listSchemas(projectId!, worldId!),
    enabled: Boolean(projectId && worldId),
  });

  const activeSchema = useMemo(
    () => (schemasQuery.data ?? []).find((s) => s.entityType === newType),
    [schemasQuery.data, newType],
  );

  const entitiesQuery = useInfiniteQuery({
    queryKey: queryKeys.entities(projectId ?? '', worldId ?? '', {
      entityType: effectiveType,
      search: debouncedSearch,
      tag: tagFilter.trim(),
    }),
    queryFn: ({ pageParam }) =>
      entitiesApi.list(projectId!, worldId!, {
        entityType: effectiveType,
        search: debouncedSearch || undefined,
        tag: tagFilter.trim() || undefined,
        cursor: pageParam ?? undefined,
        limit: 24,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => (lastPage.meta.hasMore ? lastPage.meta.nextCursor : undefined),
    enabled: Boolean(projectId && worldId),
  });

  // Invalidação em tempo real via Socket.IO
  useEffect(() => {
    const socket = getRealtimeSocket();
    if (!socket || !projectId || !worldId) return;
    const invalidate = () => {
      void queryClient.invalidateQueries({
        queryKey: ['entities', projectId, worldId, 'list'],
      });
    };
    socket.on('entity:created', invalidate);
    socket.on('entity:updated', invalidate);
    socket.on('entity:deleted', invalidate);
    return () => {
      socket.off('entity:created', invalidate);
      socket.off('entity:updated', invalidate);
      socket.off('entity:deleted', invalidate);
    };
  }, [projectId, worldId, queryClient]);

  const createMutation = useMutation({
    mutationFn: () =>
      entitiesApi.create(projectId!, worldId!, {
        entityType: newType,
        customTypeName: newType === 'CUSTOM' ? newCustomTypeName.trim() || undefined : undefined,
        name: newName.trim(),
        summary: newSummary.trim() || undefined,
        tags: newTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        visibility: newVisibility,
        attributes: newAttributes,
      }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({
        queryKey: ['entities', projectId, worldId, 'list'],
      });
      setCreateOpen(false);
      setNewName('');
      setNewSummary('');
      setNewTags('');
      setNewAttributes({});
      notify({ variant: 'success', title: `"${created.name}" criado com sucesso.` });
      navigate(`/projects/${projectId}/worlds/${worldId}/entities/${created.id}`);
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao criar registro',
        description: err instanceof ApiError ? err.message : 'Verifique os campos obrigatórios.',
      });
    },
  });

  const items = useMemo(
    () => entitiesQuery.data?.pages.flatMap((p) => p.data) ?? [],
    [entitiesQuery.data],
  );

  const pageTitle = mode === 'characters' ? ptBR.nav.characters : ptBR.nav.entities;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="section-label text-xs mb-1">
            {mode === 'characters' ? 'Elenco e Biografias' : 'Enciclopédia do Mundo'}
          </p>
          <h1 className="text-2xl">{pageTitle}</h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {canAdmin && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSchemasOpen(true)}
              leftIcon={<SlidersHorizontal className="h-4 w-4" strokeWidth={1.75} />}
            >
              Templates de Campos
            </Button>
          )}
          {canWrite && (
            <Button
              variant="primary"
              onClick={() => setCreateOpen(true)}
              leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
            >
              {mode === 'characters' ? 'Novo Personagem' : 'Nova Entidade'}
            </Button>
          )}
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Buscar por Nome"
            placeholder="Digite o nome..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            leftAddon={<Search className="h-4 w-4" strokeWidth={1.75} />}
          />
          {mode === 'all' && (
            <Select
              label="Tipo de Entidade"
              value={typeFilter}
              onValueChange={setTypeFilter}
              options={[
                { value: 'ALL', label: 'Todos os tipos' },
                ...ALL_ENTITY_TYPES.map((t) => ({ value: t, label: ENTITY_TYPE_LABELS[t] })),
              ]}
            />
          )}
          <Input
            label="Filtrar por Tag"
            placeholder="ex.: nobreza, dragões"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
          />
        </div>
      </Card>

      {/* Listagem */}
      {entitiesQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Card key={idx}>
              <Skeleton className="h-6 w-2/3 mb-3" />
              <Skeleton lines={3} />
            </Card>
          ))}
        </div>
      ) : entitiesQuery.isError ? (
        <Card>
          <p className="text-sm text-status-danger mb-3">
            Não foi possível carregar a lista de entidades.
          </p>
          <Button variant="outline" onClick={() => void entitiesQuery.refetch()}>
            {ptBR.common.retry}
          </Button>
        </Card>
      ) : items.length === 0 ? (
        <EmptyState
          icon={
            mode === 'characters' ? (
              <User className="h-6 w-6" strokeWidth={1.75} />
            ) : (
              <Sparkles className="h-6 w-6" strokeWidth={1.75} />
            )
          }
          title={
            mode === 'characters'
              ? 'Nenhum personagem encontrado'
              : 'Nenhuma entidade encontrada'
          }
          description="Ajuste os filtros aplicados ou cadastre o primeiro registro para começar a conectar relacionamentos e mapas."
          action={
            canWrite ? (
              <Button
                variant="primary"
                onClick={() => setCreateOpen(true)}
                leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
              >
                {mode === 'characters' ? 'Criar Personagem' : 'Criar Entidade'}
              </Button>
            ) : undefined
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((item) => (
              <Link
                key={item.id}
                to={`/projects/${projectId}/worlds/${worldId}/entities/${item.id}`}
                className="group"
              >
                <Card className="h-full hover:border-accent-primary transition-colors">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <Badge variant="neutral">
                      {item.customTypeName || ENTITY_TYPE_LABELS[item.entityType]}
                    </Badge>
                    <VisibilityBadge visibility={item.visibility} />
                  </div>
                  <h2 className="text-lg group-hover:text-accent-primary transition-colors">
                    {item.name}
                  </h2>
                  {item.titles.length > 0 && (
                    <p className="text-xs text-accent-primary font-semibold mt-0.5 truncate">
                      {item.titles.join(' — ')}
                    </p>
                  )}
                  <p className="text-sm text-ink-secondary mt-2 line-clamp-2">
                    {item.summary || 'Sem resumo cadastrado.'}
                  </p>
                  {item.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mt-3">
                      {item.tags.slice(0, 4).map((tag) => (
                        <span
                          key={tag}
                          className="text-[11px] px-1.5 py-0.5 bg-surface border border-line-subtle text-ink-secondary"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </Card>
              </Link>
            ))}
          </div>

          {entitiesQuery.hasNextPage && (
            <div className="flex justify-center pt-2">
              <Button
                variant="outline"
                loading={entitiesQuery.isFetchingNextPage}
                onClick={() => void entitiesQuery.fetchNextPage()}
              >
                Carregar Mais
              </Button>
            </div>
          )}
        </>
      )}

      {/* Modal Criar Entidade */}
      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title={mode === 'characters' ? 'Novo Personagem' : 'Nova Entidade'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>
              {ptBR.common.cancel}
            </Button>
            <Button
              variant="primary"
              loading={createMutation.isPending}
              disabled={!newName.trim()}
              onClick={() => createMutation.mutate()}
            >
              Criar Registro
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {mode === 'all' && (
              <Select
                label="Tipo"
                value={newType}
                onValueChange={(v) => {
                  setNewType(v as EntityType);
                  setNewAttributes({});
                }}
                options={ALL_ENTITY_TYPES.map((t) => ({ value: t, label: ENTITY_TYPE_LABELS[t] }))}
              />
            )}
            <Select
              label="Visibilidade"
              value={newVisibility}
              onValueChange={(v) => setNewVisibility(v as Visibility)}
              options={[
                { value: 'TEAM', label: ptBR.visibility.TEAM },
                { value: 'REVEALED', label: ptBR.visibility.REVEALED },
                { value: 'PRIVATE', label: ptBR.visibility.PRIVATE },
              ]}
            />
          </div>

          {newType === 'CUSTOM' && (
            <Input
              label="Nome do Tipo Personalizado"
              placeholder="Ex.: Ordem Arcana"
              value={newCustomTypeName}
              onChange={(e) => setNewCustomTypeName(e.target.value)}
            />
          )}

          <Input
            label="Nome"
            placeholder="Ex.: Tharion, o Quebra-Coroas"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
          />

          <Textarea
            label="Resumo"
            rows={3}
            placeholder="Breve descrição exibida nos cards e buscas..."
            value={newSummary}
            onChange={(e) => setNewSummary(e.target.value)}
          />

          <Input
            label="Tags (separadas por vírgula)"
            placeholder="nobreza, dragões, norte"
            value={newTags}
            onChange={(e) => setNewTags(e.target.value)}
          />

          {/* Campos dinâmicos dirigidos pelo EntityTypeSchema */}
          {activeSchema && activeSchema.fieldsSchema.length > 0 && (
            <div className="border-t border-line-subtle pt-4 flex flex-col gap-3">
              <p className="section-label text-xs">
                Atributos do Template ({ENTITY_TYPE_LABELS[newType]})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeSchema.fieldsSchema.map((field) => {
                  const val = newAttributes[field.key];
                  if (field.type === 'select' && field.options?.length) {
                    return (
                      <Select
                        key={field.key}
                        label={field.label}
                        required={field.required}
                        value={typeof val === 'string' ? val : ''}
                        onValueChange={(v) =>
                          setNewAttributes((prev) => ({ ...prev, [field.key]: v }))
                        }
                        options={field.options.map((o) => ({ value: o, label: o }))}
                      />
                    );
                  }
                  if (field.type === 'boolean') {
                    return (
                      <Select
                        key={field.key}
                        label={field.label}
                        value={val === true ? 'true' : val === false ? 'false' : ''}
                        onValueChange={(v) =>
                          setNewAttributes((prev) => ({ ...prev, [field.key]: v === 'true' }))
                        }
                        options={[
                          { value: 'true', label: 'Sim' },
                          { value: 'false', label: 'Não' },
                        ]}
                      />
                    );
                  }
                  if (field.type === 'text') {
                    return (
                      <div key={field.key} className="sm:col-span-2">
                        <Textarea
                          label={field.label}
                          rows={2}
                          required={field.required}
                          value={typeof val === 'string' ? val : ''}
                          onChange={(e) =>
                            setNewAttributes((prev) => ({ ...prev, [field.key]: e.target.value }))
                          }
                        />
                      </div>
                    );
                  }
                  return (
                    <Input
                      key={field.key}
                      label={field.label}
                      type={field.type === 'number' ? 'number' : 'text'}
                      required={field.required}
                      value={val !== undefined && val !== null ? String(val) : ''}
                      onChange={(e) =>
                        setNewAttributes((prev) => ({
                          ...prev,
                          [field.key]:
                            field.type === 'number'
                              ? e.target.value === ''
                                ? null
                                : Number(e.target.value)
                              : e.target.value,
                        }))
                      }
                    />
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </Modal>

      {projectId && worldId && (
        <EntitySchemasModal
          open={schemasOpen}
          onOpenChange={setSchemasOpen}
          projectId={projectId}
          worldId={worldId}
          schemas={schemasQuery.data ?? []}
          defaultType={effectiveType ?? 'CHARACTER'}
        />
      )}
    </div>
  );
}
