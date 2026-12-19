import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, Search } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ALL_ENTITY_TYPES, ENTITY_TYPE_LABELS } from '@/features/entities/entities.constants';
import { projectsApi } from '@/features/projects/projects.api';
import { ptBR } from '@/i18n/pt-BR';
import { api } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import type { ContentTargetType, EntityType, SearchHit } from '@/shared/api/types';
import { Badge, Button, Card, EmptyState, Input, Select, Skeleton } from '@/shared/ui';

const TARGET_TYPE_LABELS: Record<ContentTargetType, string> = {
  DOCUMENT: 'Documento',
  ENTITY: 'Entidade',
  TIMELINE_EVENT: 'Evento',
  MAP: 'Mapa',
  MARKER: 'Marcador',
};

const ALL_TYPES: ContentTargetType[] = ['DOCUMENT', 'ENTITY', 'TIMELINE_EVENT', 'MAP', 'MARKER'];

export function SearchPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();

  const [queryInput, setQueryInput] = useState(searchParams.get('q') ?? '');
  const [debouncedQ, setDebouncedQ] = useState(searchParams.get('q') ?? '');
  const [worldFilter, setWorldFilter] = useState(searchParams.get('worldId') ?? 'ALL');
  const [selectedTypes, setSelectedTypes] = useState<Set<ContentTargetType>>(new Set(ALL_TYPES));
  const [entityTypeFilter, setEntityTypeFilter] = useState<string>('ALL');
  const [tagFilter, setTagFilter] = useState('');

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null && qParam !== queryInput) {
      setQueryInput(qParam);
      setDebouncedQ(qParam);
    }
  }, [searchParams]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const trimmed = queryInput.trim();
      setDebouncedQ(trimmed);
      if (trimmed) {
        const next = new URLSearchParams();
        next.set('q', trimmed);
        if (worldFilter !== 'ALL') next.set('worldId', worldFilter);
        setSearchParams(next, { replace: true });
      }
    }, 300);
    return () => window.clearTimeout(timer);
  }, [queryInput, worldFilter, setSearchParams]);

  const projectQuery = useQuery({
    queryKey: queryKeys.project(projectId ?? ''),
    queryFn: () => projectsApi.get(projectId!),
    enabled: Boolean(projectId),
  });

  const typesCsv = Array.from(selectedTypes).join(',');

  const searchQuery = useQuery({
    queryKey: queryKeys.search(projectId ?? '', {
      q: debouncedQ,
      worldId: worldFilter === 'ALL' ? undefined : worldFilter,
      types: typesCsv,
      entityType: entityTypeFilter === 'ALL' ? undefined : entityTypeFilter,
      tag: tagFilter.trim() || undefined,
    }),
    queryFn: () =>
      api.get<{ query: string; total: number; results: SearchHit[] }>(
        `/projects/${projectId}/search`,
        {
          q: debouncedQ,
          worldId: worldFilter === 'ALL' ? undefined : worldFilter,
          types: typesCsv || undefined,
          entityType:
            entityTypeFilter === 'ALL' ? undefined : (entityTypeFilter as EntityType),
          tag: tagFilter.trim() || undefined,
          limit: 50,
        },
      ),
    enabled: Boolean(projectId && debouncedQ.length >= 1),
  });

  const toggleType = (type: ContentTargetType) => {
    setSelectedTypes((prev) => {
      const next = new Set(prev);
      if (next.has(type)) {
        if (next.size > 1) next.delete(type);
      } else {
        next.add(type);
      }
      return next;
    });
  };

  const resolveHitRoute = (hit: SearchHit): string => {
    const base = `/projects/${projectId}/worlds/${hit.worldId}`;
    switch (hit.type) {
      case 'DOCUMENT':
        return `${base}/documents?docId=${hit.id}`;
      case 'ENTITY':
        return `${base}/entities/${hit.id}`;
      case 'TIMELINE_EVENT':
        return `${base}/timeline?eventId=${hit.id}`;
      case 'MAP':
        return `${base}/maps?mapId=${hit.id}`;
      case 'MARKER':
        return `${base}/maps?markerId=${hit.id}`;
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="border-b border-line pb-4">
        <p className="section-label text-xs mb-1">Índice Full-Text do Projeto</p>
        <h1 className="text-2xl">{ptBR.nav.search}</h1>
      </div>

      <Card>
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-5">
            <Input
              label="Termo de Busca"
              placeholder="Pesquisar em todos os mundos..."
              value={queryInput}
              onChange={(e) => setQueryInput(e.target.value)}
              leftAddon={<Search className="h-4 w-4" strokeWidth={1.75} />}
            />
          </div>
          <div className="md:col-span-3">
            <Select
              label="Mundo"
              value={worldFilter}
              onValueChange={setWorldFilter}
              options={[
                { value: 'ALL', label: 'Todos os 6 mundos' },
                ...(projectQuery.data?.worlds ?? []).map((w) => ({ value: w.id, label: w.name })),
              ]}
            />
          </div>
          <div className="md:col-span-2">
            <Select
              label="Tipo de Entidade"
              value={entityTypeFilter}
              onValueChange={setEntityTypeFilter}
              options={[
                { value: 'ALL', label: 'Qualquer' },
                ...ALL_ENTITY_TYPES.map((t) => ({ value: t, label: ENTITY_TYPE_LABELS[t] })),
              ]}
            />
          </div>
          <div className="md:col-span-2">
            <Input
              label="Tag"
              placeholder="ex.: dragões"
              value={tagFilter}
              onChange={(e) => setTagFilter(e.target.value)}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2 mt-4 pt-3 border-t border-line-subtle">
          {ALL_TYPES.map((t) => {
            const active = selectedTypes.has(t);
            return (
              <Button
                key={t}
                variant={active ? 'primary' : 'outline'}
                size="sm"
                onClick={() => toggleType(t)}
              >
                {TARGET_TYPE_LABELS[t]}
              </Button>
            );
          })}
        </div>
      </Card>

      {!debouncedQ ? (
        <EmptyState
          icon={<Search className="h-6 w-6" strokeWidth={1.75} />}
          title="Digite um termo para pesquisar"
          description="A busca varre documentos, personagens, entidades, eventos, mapas e marcadores respeitando estritamente seu papel e visibilidade."
        />
      ) : searchQuery.isLoading ? (
        <Card>
          <Skeleton lines={5} />
        </Card>
      ) : searchQuery.isError ? (
        <Card>
          <p className="text-sm text-status-danger mb-3">Erro ao executar a busca.</p>
          <Button variant="outline" onClick={() => void searchQuery.refetch()}>
            {ptBR.common.retry}
          </Button>
        </Card>
      ) : (searchQuery.data?.results.length ?? 0) === 0 ? (
        <EmptyState
          icon={<Search className="h-6 w-6" strokeWidth={1.75} />}
          title="Nenhum resultado encontrado"
          description={`Não encontramos registros visíveis para "${debouncedQ}" com os filtros selecionados.`}
        />
      ) : (
        <div className="flex flex-col gap-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
            {searchQuery.data!.total} resultado(s) para "{searchQuery.data!.query}"
          </p>
          {searchQuery.data!.results.map((hit) => (
            <Link key={`${hit.type}-${hit.id}`} to={resolveHitRoute(hit)} className="group">
              <Card className="hover:border-accent-primary transition-colors">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <Badge variant="primary">{TARGET_TYPE_LABELS[hit.type]}</Badge>
                      <Badge variant="neutral">{hit.worldName}</Badge>
                      {hit.subtitle && (
                        <span className="text-xs text-ink-secondary">{hit.subtitle}</span>
                      )}
                    </div>
                    <h2 className="text-lg group-hover:text-accent-primary transition-colors">
                      {hit.title}
                    </h2>
                    {hit.snippet && (
                      <p className="text-sm text-ink-secondary mt-1 line-clamp-2">
                        {hit.snippet.replace(/<\/?b>/g, '')}
                      </p>
                    )}
                  </div>
                  <ArrowRight
                    className="h-4 w-4 text-ink-muted group-hover:text-accent-primary shrink-0 mt-1"
                    strokeWidth={1.75}
                  />
                </div>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
