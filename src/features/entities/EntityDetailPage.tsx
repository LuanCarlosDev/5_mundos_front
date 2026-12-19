import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  BookOpen,
  Edit3,
  GitFork,
  Link2,
  MapPin,
  MessageSquare,
  Plus,
  Save,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { CommentsPanel } from '@/features/collaboration/CommentsPanel';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { projectsApi } from '@/features/projects/projects.api';
import { ptBR } from '@/i18n/pt-BR';
import { api, ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import type { RelationshipType, Visibility } from '@/shared/api/types';
import { canWriteItem } from '@/shared/permissions/permissions';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify } from '@/shared/stores/ui.store';
import { useWorldStore } from '@/shared/stores/world.store';
import { formatWorldDate } from '@/shared/utils/calendar';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ConflictModal,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
  Tabs,
  Textarea,
  VisibilityBadge,
  type ConflictFieldDiff,
} from '@/shared/ui';
import { entitiesApi } from './entities.api';
import {
  ALL_RELATIONSHIP_TYPES,
  ENTITY_TYPE_LABELS,
  RELATIONSHIP_TYPE_LABELS,
} from './entities.constants';
import { EntityGraphView } from './EntityGraphView';

export function EntityDetailPage() {
  const { projectId, worldId, entityId } = useParams<{
    projectId: string;
    worldId: string;
    entityId: string;
  }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const myRole = useWorldStore((s) => s.myRole);

  const [editOpen, setEditOpen] = useState(false);
  const [relModalOpen, setRelModalOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [familyOnly, setFamilyOnly] = useState(false);
  const [graphDepth, setGraphDepth] = useState(2);
  const [uploadingImage, setUploadingImage] = useState(false);

  // Estado de edição
  const [editName, setEditName] = useState('');
  const [editSummary, setEditSummary] = useState('');
  const [editTitles, setEditTitles] = useState('');
  const [editAliases, setEditAliases] = useState('');
  const [editTags, setEditTags] = useState('');
  const [editBirthYear, setEditBirthYear] = useState('');
  const [editDeathYear, setEditDeathYear] = useState('');
  const [editVisibility, setEditVisibility] = useState<Visibility>('TEAM');
  const [editAttributes, setEditAttributes] = useState<Record<string, unknown>>({});

  // Novo relacionamento
  const [relTargetSearch, setRelTargetSearch] = useState('');
  const [relTargetId, setRelTargetId] = useState('');
  const [relType, setRelType] = useState<RelationshipType>('ALLY');
  const [relCustomLabel, setRelCustomLabel] = useState('');
  const [relNotes, setRelNotes] = useState('');

  // Conflito 409
  const [conflictOpen, setConflictOpen] = useState(false);
  const [conflictDiffs, setConflictDiffs] = useState<ConflictFieldDiff[]>([]);

  const worldQuery = useQuery({
    queryKey: queryKeys.world(projectId ?? '', worldId ?? ''),
    queryFn: () => projectsApi.getWorld(projectId!, worldId!),
    enabled: Boolean(projectId && worldId),
  });

  const entityQuery = useQuery({
    queryKey: queryKeys.entity(projectId ?? '', worldId ?? '', entityId ?? ''),
    queryFn: () => entitiesApi.get(projectId!, worldId!, entityId!),
    enabled: Boolean(projectId && worldId && entityId),
  });

  const schemasQuery = useQuery({
    queryKey: queryKeys.entitySchemas(projectId ?? '', worldId ?? ''),
    queryFn: () => entitiesApi.listSchemas(projectId!, worldId!),
    enabled: Boolean(projectId && worldId),
  });

  const appearancesQuery = useQuery({
    queryKey: ['markers', 'appearances', projectId, worldId, 'ENTITY', entityId],
    queryFn: () => entitiesApi.getAppearances(projectId!, worldId!, entityId!),
    enabled: Boolean(projectId && worldId && entityId),
  });

  const graphQuery = useQuery({
    queryKey: queryKeys.entityGraph(
      projectId ?? '',
      worldId ?? '',
      entityId ?? '',
      familyOnly,
      graphDepth,
    ),
    queryFn: () =>
      entitiesApi.getGraph(projectId!, worldId!, entityId!, {
        familyOnly,
        depth: graphDepth,
      }),
    enabled: Boolean(projectId && worldId && entityId),
  });

  const candidateEntitiesQuery = useQuery({
    queryKey: queryKeys.entities(projectId ?? '', worldId ?? '', {
      search: relTargetSearch,
      limit: 20,
    }),
    queryFn: () =>
      entitiesApi.list(projectId!, worldId!, {
        search: relTargetSearch.trim() || undefined,
        limit: 20,
      }),
    enabled: relModalOpen && Boolean(projectId && worldId),
  });

  // Registra acesso recente
  useEffect(() => {
    if (!projectId || !worldId || !entityId || !entityQuery.data) return;
    void api
      .post(`/projects/${projectId}/recents`, {
        worldId,
        targetType: 'ENTITY',
        targetId: entityId,
      })
      .catch(() => undefined);
  }, [projectId, worldId, entityId, entityQuery.data]);

  const entity = entityQuery.data;
  const calendar = worldQuery.data?.calendarConfig;
  const schema = useMemo(
    () => (schemasQuery.data ?? []).find((s) => s.entityType === entity?.entityType),
    [schemasQuery.data, entity?.entityType],
  );

  const canEdit =
    Boolean(entity && user && myRole) &&
    canWriteItem({ role: myRole!, userId: user!.id }, entity!);

  const openEditModal = () => {
    if (!entity) return;
    setEditName(entity.name);
    setEditSummary(entity.summary ?? '');
    setEditTitles(entity.titles.join(', '));
    setEditAliases(entity.aliases.join(', '));
    setEditTags(entity.tags.join(', '));
    setEditBirthYear(entity.birthYear !== null ? String(entity.birthYear) : '');
    setEditDeathYear(entity.deathYear !== null ? String(entity.deathYear) : '');
    setEditVisibility(entity.visibility);
    setEditAttributes({ ...(entity.attributes ?? {}) });
    setEditOpen(true);
  };

  const updateMutation = useMutation({
    mutationFn: () =>
      entitiesApi.update(projectId!, worldId!, entityId!, {
        version: entity!.version,
        name: editName.trim(),
        summary: editSummary.trim() || null,
        titles: editTitles
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        aliases: editAliases
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        tags: editTags
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        birthYear: editBirthYear.trim() !== '' ? Number(editBirthYear) : null,
        deathYear: editDeathYear.trim() !== '' ? Number(editDeathYear) : null,
        visibility: editVisibility,
        attributes: editAttributes,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.entity(projectId!, worldId!, entityId!),
      });
      setEditOpen(false);
      notify({ variant: 'success', title: 'Ficha atualizada com sucesso.' });
    },
    onError: async (err) => {
      if (err instanceof ApiError && err.isVersionConflict) {
        const fresh = await entitiesApi.get(projectId!, worldId!, entityId!);
        setConflictDiffs([
          { label: 'Nome', localValue: editName, serverValue: fresh.name },
          { label: 'Resumo', localValue: editSummary, serverValue: fresh.summary ?? '' },
          {
            label: 'Visibilidade',
            localValue: ptBR.visibility[editVisibility],
            serverValue: ptBR.visibility[fresh.visibility],
          },
        ]);
        setConflictOpen(true);
        return;
      }
      notify({
        variant: 'danger',
        title: 'Erro ao salvar ficha',
        description: err instanceof ApiError ? err.message : 'Verifique os dados informados.',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => entitiesApi.remove(projectId!, worldId!, entityId!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['entities', projectId, worldId, 'list'] });
      notify({ variant: 'info', title: 'Entidade movida para a lixeira.' });
      navigate(
        entity?.entityType === 'CHARACTER'
          ? `/projects/${projectId}/worlds/${worldId}/characters`
          : `/projects/${projectId}/worlds/${worldId}/entities`,
        { replace: true },
      );
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao excluir entidade',
        description: err instanceof ApiError ? err.message : 'Verifique sua conexão com a API.',
      });
    },
  });

  const createRelMutation = useMutation({
    mutationFn: () =>
      entitiesApi.createRelationship(projectId!, worldId!, entityId!, {
        targetEntityId: relTargetId,
        relationshipType: relType,
        customLabel: relCustomLabel.trim() || undefined,
        notes: relNotes.trim() || undefined,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.entity(projectId!, worldId!, entityId!),
      });
      void queryClient.invalidateQueries({
        queryKey: ['entities', projectId, worldId, entityId, 'graph'],
      });
      setRelModalOpen(false);
      setRelTargetId('');
      setRelCustomLabel('');
      setRelNotes('');
      notify({ variant: 'success', title: 'Relacionamento adicionado.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao criar relacionamento',
        description: err instanceof ApiError ? err.message : 'Selecione uma entidade válida.',
      });
    },
  });

  const deleteRelMutation = useMutation({
    mutationFn: (relId: string) =>
      entitiesApi.deleteRelationship(projectId!, worldId!, entityId!, relId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.entity(projectId!, worldId!, entityId!),
      });
      void queryClient.invalidateQueries({
        queryKey: ['entities', projectId, worldId, entityId, 'graph'],
      });
      notify({ variant: 'info', title: 'Relacionamento removido.' });
    },
  });

  const handleImageUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !entity) return;
    setUploadingImage(true);
    try {
      const uploaded = await entitiesApi.uploadImage(file, projectId!, worldId!);
      await entitiesApi.update(projectId!, worldId!, entity.id, {
        version: entity.version,
        imageFileId: uploaded.id,
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.entity(projectId!, worldId!, entityId!),
      });
      notify({ variant: 'success', title: 'Imagem atualizada.' });
    } catch (err) {
      notify({
        variant: 'danger',
        title: 'Falha no envio da imagem',
        description: err instanceof ApiError ? err.message : 'Envie PNG, JPEG ou WebP (máx. 10 MB).',
      });
    } finally {
      setUploadingImage(false);
      e.target.value = '';
    }
  };

  const handleFavorite = async () => {
    try {
      await api.post(`/projects/${projectId}/favorites`, {
        worldId,
        targetType: 'ENTITY',
        targetId: entityId,
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.favorites(projectId!, worldId) });
      notify({ variant: 'success', title: 'Adicionado aos favoritos.' });
    } catch {
      notify({ variant: 'danger', title: 'Não foi possível favoritar.' });
    }
  };

  if (entityQuery.isLoading) {
    return (
      <Card>
        <Skeleton className="h-8 w-1/3 mb-4" />
        <Skeleton lines={5} />
      </Card>
    );
  }

  if (entityQuery.isError || !entity) {
    return (
      <Card>
        <p className="text-sm text-status-danger mb-3">
          Entidade não encontrada ou sem permissão de visualização.
        </p>
        <Link to={`/projects/${projectId}/worlds/${worldId}/entities`}>
          <Button variant="outline">Voltar para Entidades</Button>
        </Link>
      </Card>
    );
  }

  const backRoute =
    entity.entityType === 'CHARACTER'
      ? `/projects/${projectId}/worlds/${worldId}/characters`
      : `/projects/${projectId}/worlds/${worldId}/entities`;

  const allRelationships = [
    ...entity.outgoingRelationships.map((r) => ({
      id: r.id,
      direction: 'out' as const,
      label: r.customLabel || RELATIONSHIP_TYPE_LABELS[r.relationshipType],
      other: r.targetEntity,
      notes: r.notes,
    })),
    ...entity.incomingRelationships.map((r) => ({
      id: r.id,
      direction: 'in' as const,
      label: r.customLabel || RELATIONSHIP_TYPE_LABELS[r.relationshipType],
      other: r.sourceEntity,
      notes: r.notes,
    })),
  ];

  const candidateOptions = (candidateEntitiesQuery.data?.data ?? [])
    .filter((c) => c.id !== entity.id)
    .map((c) => ({
      value: c.id,
      label: `${c.name} (${ENTITY_TYPE_LABELS[c.entityType]})`,
    }));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to={backRoute}>
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Voltar
          </Button>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleFavorite}
            leftIcon={<Star className="h-3.5 w-3.5 text-accent-primary" strokeWidth={1.75} />}
          >
            Favoritar
          </Button>
          {canEdit && (
            <>
              <Button
                variant="primary"
                size="sm"
                onClick={openEditModal}
                leftIcon={<Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} />}
              >
                Editar Ficha
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={() => setDeleteOpen(true)}
                leftIcon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
              >
                Excluir
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Cabeçalho da Ficha */}
      <Card ornate>
        <div className="flex flex-col sm:flex-row gap-6">
          <div className="flex flex-col gap-2 shrink-0">
            <div className="w-36 h-36 border-2 border-line bg-surface flex items-center justify-center overflow-hidden">
              {entity.imageUrl ? (
                <img
                  src={entity.imageUrl}
                  alt={entity.name}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display text-3xl font-bold text-ink-secondary">
                  {entity.name.slice(0, 2).toUpperCase()}
                </span>
              )}
            </div>
            {canEdit && (
              <label className="inline-flex items-center justify-center gap-1.5 h-8 px-2 text-xs font-semibold uppercase tracking-wider border border-line bg-elevated hover:border-accent-primary cursor-pointer">
                <Upload className="h-3.5 w-3.5" strokeWidth={1.75} />
                <span>{uploadingImage ? 'Enviando...' : 'Imagem'}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  className="sr-only"
                  disabled={uploadingImage}
                  onChange={handleImageUpload}
                />
              </label>
            )}
          </div>

          <div className="flex-1 flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">
                {entity.customTypeName || ENTITY_TYPE_LABELS[entity.entityType]}
              </Badge>
              <VisibilityBadge visibility={entity.visibility} />
              <Badge variant="neutral">v{entity.version}</Badge>
            </div>

            <h1 className="text-3xl">{entity.name}</h1>

            {entity.titles.length > 0 && (
              <p className="text-sm font-semibold text-accent-primary">
                {entity.titles.join(' — ')}
              </p>
            )}

            {entity.aliases.length > 0 && (
              <p className="text-xs text-ink-secondary">
                Também conhecido como: {entity.aliases.join(', ')}
              </p>
            )}

            <p className="text-base text-ink-secondary mt-1">
              {entity.summary || 'Sem resumo registrado.'}
            </p>

            <div className="flex flex-wrap gap-6 text-xs text-ink-secondary pt-2 border-t border-line-subtle mt-2">
              <span>
                <strong>Nascimento / Fundação:</strong>{' '}
                {formatWorldDate(calendar, entity.birthYear, entity.birthMonth, entity.birthDay)}
              </span>
              <span>
                <strong>Morte / Queda:</strong>{' '}
                {formatWorldDate(calendar, entity.deathYear, entity.deathMonth, entity.deathDay)}
              </span>
            </div>

            {entity.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                {entity.tags.map((tag) => (
                  <Badge key={tag} variant="neutral">
                    {tag}
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Abas da Ficha */}
      <Tabs
        items={[
          {
            value: 'attributes',
            label: 'Atributos e Ficha',
            icon: <BookOpen className="h-4 w-4" strokeWidth={1.75} />,
            content: (
              <Card>
                {Object.keys(entity.attributes ?? {}).length === 0 &&
                (!schema || schema.fieldsSchema.length === 0) ? (
                  <p className="text-sm text-ink-secondary">
                    Nenhum atributo customizado preenchido para esta entidade.
                  </p>
                ) : (
                  <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {(schema?.fieldsSchema ?? []).map((f) => {
                      const val = entity.attributes?.[f.key];
                      return (
                        <div key={f.key} className="p-3 border border-line-subtle bg-surface">
                          <dt className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                            {f.label}
                          </dt>
                          <dd className="text-sm text-ink-primary mt-1">
                            {val === true
                              ? 'Sim'
                              : val === false
                                ? 'Não'
                                : val !== undefined && val !== null && val !== ''
                                  ? String(val)
                                  : '—'}
                          </dd>
                        </div>
                      );
                    })}
                    {Object.entries(entity.attributes ?? {})
                      .filter(
                        ([key]) => !(schema?.fieldsSchema ?? []).some((f) => f.key === key),
                      )
                      .map(([key, val]) => (
                        <div key={key} className="p-3 border border-line-subtle bg-surface">
                          <dt className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                            {key}
                          </dt>
                          <dd className="text-sm text-ink-primary mt-1">{String(val)}</dd>
                        </div>
                      ))}
                  </dl>
                )}
              </Card>
            ),
          },
          {
            value: 'relationships',
            label: `Relacionamentos (${allRelationships.length})`,
            icon: <Link2 className="h-4 w-4" strokeWidth={1.75} />,
            content: (
              <Card
                header={
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs">Conexões desta Entidade</h3>
                    {canEdit && (
                      <Button
                        variant="primary"
                        size="sm"
                        onClick={() => setRelModalOpen(true)}
                        leftIcon={<Plus className="h-3.5 w-3.5" strokeWidth={1.75} />}
                      >
                        Adicionar Relacionamento
                      </Button>
                    )}
                  </div>
                }
              >
                {allRelationships.length === 0 ? (
                  <p className="text-sm text-ink-secondary">
                    Nenhum relacionamento cadastrado para esta entidade.
                  </p>
                ) : (
                  <ul className="divide-y divide-line-subtle">
                    {allRelationships.map((rel) => (
                      <li
                        key={rel.id}
                        className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <Badge variant="neutral">{rel.label}</Badge>
                            {rel.other && (
                              <Link
                                to={`/projects/${projectId}/worlds/${worldId}/entities/${rel.other.id}`}
                                className="font-semibold text-sm text-accent-primary hover:underline"
                              >
                                {rel.other.name}
                              </Link>
                            )}
                          </div>
                          {rel.notes && (
                            <p className="text-xs text-ink-secondary mt-1">{rel.notes}</p>
                          )}
                        </div>
                        {canEdit && (
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Remover relacionamento"
                            onClick={() => deleteRelMutation.mutate(rel.id)}
                          >
                            <Trash2 className="h-4 w-4 text-status-danger" strokeWidth={1.75} />
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            ),
          },
          {
            value: 'graph',
            label: 'Grafo e Genealogia',
            icon: <GitFork className="h-4 w-4" strokeWidth={1.75} />,
            content: (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <Button
                      variant={!familyOnly ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => setFamilyOnly(false)}
                    >
                      Grafo Completo
                    </Button>
                    <Button
                      variant={familyOnly ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => setFamilyOnly(true)}
                    >
                      Árvore Genealógica
                    </Button>
                  </div>
                  <div className="w-44">
                    <Select
                      value={String(graphDepth)}
                      onValueChange={(v) => setGraphDepth(Number(v))}
                      options={[
                        { value: '1', label: 'Profundidade 1' },
                        { value: '2', label: 'Profundidade 2' },
                        { value: '3', label: 'Profundidade 3' },
                      ]}
                    />
                  </div>
                </div>
                {graphQuery.isLoading ? (
                  <Card>
                    <Skeleton className="h-64 w-full" />
                  </Card>
                ) : graphQuery.data ? (
                  <EntityGraphView
                    graph={graphQuery.data}
                    onSelectNode={(targetId) =>
                      navigate(`/projects/${projectId}/worlds/${worldId}/entities/${targetId}`)
                    }
                  />
                ) : null}
              </div>
            ),
          },
          {
            value: 'maps',
            label: `Onde Aparece nos Mapas (${appearancesQuery.data?.length ?? 0})`,
            icon: <MapPin className="h-4 w-4" strokeWidth={1.75} />,
            content: (
              <Card>
                {!appearancesQuery.data || appearancesQuery.data.length === 0 ? (
                  <EmptyState
                    icon={<MapPin className="h-5 w-5" strokeWidth={1.75} />}
                    title="Sem marcadores vinculados"
                    description="Quando um marcador em qualquer mapa deste mundo apontar para esta entidade, ele aparecerá listado aqui."
                  />
                ) : (
                  <ul className="divide-y divide-line-subtle">
                    {appearancesQuery.data.map((ap) => (
                      <li key={ap.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold text-sm">{ap.marker.label}</p>
                          <p className="text-xs text-ink-secondary">
                            Mapa: {ap.marker.map.name} ({ap.marker.x.toFixed(1)}%,{' '}
                            {ap.marker.y.toFixed(1)}%)
                          </p>
                        </div>
                        <Link
                          to={`/projects/${projectId}/worlds/${worldId}/maps?mapId=${ap.marker.map.id}&markerId=${ap.marker.id}`}
                        >
                          <Button variant="outline" size="sm">
                            Abrir no Mapa
                          </Button>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            ),
          },
          {
            value: 'backlinks',
            label: `Referenciado Por (${entity.backlinks?.length ?? 0})`,
            icon: <BookOpen className="h-4 w-4" strokeWidth={1.75} />,
            content: (
              <Card>
                {!entity.backlinks || entity.backlinks.length === 0 ? (
                  <p className="text-sm text-ink-secondary">
                    Nenhum documento ou entidade referencia este registro via [[wiki-links]].
                  </p>
                ) : (
                  <ul className="divide-y divide-line-subtle">
                    {entity.backlinks.map((bl) => (
                      <li key={bl.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                        <div>
                          <Badge variant="neutral" className="mr-2">
                            {bl.sourceType}
                          </Badge>
                          <span className="text-sm font-semibold">
                            {bl.sourceTitle || bl.linkText || bl.sourceId}
                          </span>
                        </div>
                        {bl.sourceType === 'DOCUMENT' && (
                          <Link
                            to={`/projects/${projectId}/worlds/${bl.sourceWorldId}/documents?docId=${bl.sourceId}`}
                          >
                            <Button variant="outline" size="sm">
                              Abrir Documento
                            </Button>
                          </Link>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            ),
          },
          {
            value: 'comments',
            label: 'Comentários',
            icon: <MessageSquare className="h-4 w-4" strokeWidth={1.75} />,
            content: (
              <CommentsPanel
                projectId={projectId!}
                worldId={worldId!}
                targetType="ENTITY"
                targetId={entity.id}
              />
            ),
          },
        ]}
      />

      {/* Modal Editar Ficha */}
      <Modal
        open={editOpen}
        onOpenChange={setEditOpen}
        title={`Editar — ${entity.name}`}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEditOpen(false)}>
              {ptBR.common.cancel}
            </Button>
            <Button
              variant="primary"
              loading={updateMutation.isPending}
              onClick={() => updateMutation.mutate()}
              leftIcon={<Save className="h-4 w-4" strokeWidth={1.75} />}
            >
              Salvar Alterações
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Nome"
              value={editName}
              onChange={(e) => setEditName(e.target.value)}
              required
            />
            <Select
              label="Visibilidade"
              value={editVisibility}
              onValueChange={(v) => setEditVisibility(v as Visibility)}
              options={[
                { value: 'TEAM', label: ptBR.visibility.TEAM },
                { value: 'REVEALED', label: ptBR.visibility.REVEALED },
                { value: 'PRIVATE', label: ptBR.visibility.PRIVATE },
              ]}
            />
          </div>
          <Textarea
            label="Resumo"
            rows={3}
            value={editSummary}
            onChange={(e) => setEditSummary(e.target.value)}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Títulos (separados por vírgula)"
              value={editTitles}
              onChange={(e) => setEditTitles(e.target.value)}
            />
            <Input
              label="Pseudônimos (separados por vírgula)"
              value={editAliases}
              onChange={(e) => setEditAliases(e.target.value)}
            />
            <Input
              label="Ano de Nascimento / Fundação"
              type="number"
              value={editBirthYear}
              onChange={(e) => setEditBirthYear(e.target.value)}
            />
            <Input
              label="Ano de Morte / Queda"
              type="number"
              value={editDeathYear}
              onChange={(e) => setEditDeathYear(e.target.value)}
            />
          </div>
          <Input
            label="Tags (separadas por vírgula)"
            value={editTags}
            onChange={(e) => setEditTags(e.target.value)}
          />

          {schema && schema.fieldsSchema.length > 0 && (
            <div className="border-t border-line-subtle pt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {schema.fieldsSchema.map((f) => (
                <Input
                  key={f.key}
                  label={f.label}
                  type={f.type === 'number' ? 'number' : 'text'}
                  value={
                    editAttributes[f.key] !== undefined && editAttributes[f.key] !== null
                      ? String(editAttributes[f.key])
                      : ''
                  }
                  onChange={(e) =>
                    setEditAttributes((prev) => ({
                      ...prev,
                      [f.key]:
                        f.type === 'number'
                          ? e.target.value === ''
                            ? null
                            : Number(e.target.value)
                          : e.target.value,
                    }))
                  }
                />
              ))}
            </div>
          )}
        </div>
      </Modal>

      {/* Modal Adicionar Relacionamento */}
      <Modal
        open={relModalOpen}
        onOpenChange={setRelModalOpen}
        title="Adicionar Relacionamento"
        footer={
          <>
            <Button variant="outline" onClick={() => setRelModalOpen(false)}>
              {ptBR.common.cancel}
            </Button>
            <Button
              variant="primary"
              disabled={!relTargetId}
              loading={createRelMutation.isPending}
              onClick={() => createRelMutation.mutate()}
            >
              Vincular
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Filtrar Entidade Destino"
            placeholder="Buscar por nome..."
            value={relTargetSearch}
            onChange={(e) => setRelTargetSearch(e.target.value)}
          />
          <Select
            label="Entidade Destino"
            placeholder="Selecione a entidade..."
            value={relTargetId}
            onValueChange={setRelTargetId}
            options={candidateOptions}
          />
          <Select
            label="Tipo de Relação"
            value={relType}
            onValueChange={(v) => setRelType(v as RelationshipType)}
            options={ALL_RELATIONSHIP_TYPES.map((r) => ({
              value: r,
              label: RELATIONSHIP_TYPE_LABELS[r],
            }))}
          />
          <Input
            label="Rótulo Personalizado (opcional)"
            placeholder="Ex.: Pai adotivo, Jurado de sangue"
            value={relCustomLabel}
            onChange={(e) => setRelCustomLabel(e.target.value)}
          />
          <Textarea
            label="Notas (opcional)"
            rows={2}
            value={relNotes}
            onChange={(e) => setRelNotes(e.target.value)}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Mover "${entity.name}" para a lixeira?`}
        description="Você poderá restaurar este registro posteriormente pela Lixeira do mundo."
        confirmLabel="Mover para Lixeira"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />

      <ConflictModal
        open={conflictOpen}
        onOpenChange={setConflictOpen}
        resourceName={`a ficha "${entity.name}"`}
        diffs={conflictDiffs}
        onReloadServer={() => {
          void queryClient.invalidateQueries({
            queryKey: queryKeys.entity(projectId!, worldId!, entityId!),
          });
          setConflictOpen(false);
          setEditOpen(false);
        }}
      />
    </div>
  );
}
