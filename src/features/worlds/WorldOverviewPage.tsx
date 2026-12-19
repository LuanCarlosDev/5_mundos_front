import { useQuery } from '@tanstack/react-query';
import {
  ArrowRight,
  BookOpen,
  Calendar,
  Clock,
  Globe,
  History,
  Layers,
  Map as MapIcon,
  Orbit,
  Sparkles,
  User,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { ptBR } from '@/i18n/pt-BR';
import { queryKeys } from '@/shared/api/queryKeys';
import { canWriteContent, getWorldColorVar } from '@/shared/permissions/permissions';
import { useWorldStore } from '@/shared/stores/world.store';
import { formatWorldYear } from '@/shared/utils/calendar';
import { Badge, Button, Card, EmptyState, Skeleton } from '@/shared/ui';
import { worldsApi } from './worlds.api';

export function WorldOverviewPage() {
  const { projectId, worldId } = useParams<{ projectId: string; worldId: string }>();
  const myRole = useWorldStore((s) => s.myRole);
  const canWrite = canWriteContent(myRole);

  const overviewQuery = useQuery({
    queryKey: queryKeys.worldOverview(projectId ?? '', worldId ?? ''),
    queryFn: () => worldsApi.getOverview(projectId!, worldId!),
    enabled: Boolean(projectId && worldId),
  });

  if (overviewQuery.isLoading) {
    return (
      <div className="flex flex-col gap-6">
        <Card>
          <Skeleton className="h-8 w-1/3 mb-3" />
          <Skeleton lines={2} />
        </Card>
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <Card key={idx}>
              <Skeleton className="h-5 w-1/2 mb-3" />
              <Skeleton className="h-9 w-16" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (overviewQuery.isError || !overviewQuery.data) {
    return (
      <Card>
        <p className="text-sm text-status-danger mb-3">
          Não foi possível carregar a visão geral deste mundo.
        </p>
        <Button variant="outline" onClick={() => void overviewQuery.refetch()}>
          {ptBR.common.retry}
        </Button>
      </Card>
    );
  }

  const { world, counts, recent } = overviewQuery.data;
  const accent = getWorldColorVar(world.orderIndex);
  const base = `/projects/${projectId}/worlds/${world.id}`;

  const statCards = [
    {
      label: 'Documentos',
      count: counts.documents,
      to: `${base}/documents`,
      icon: BookOpen,
    },
    {
      label: 'Personagens',
      count: counts.characters,
      to: `${base}/characters`,
      icon: User,
    },
    {
      label: 'Outras Entidades',
      count: counts.otherEntities,
      to: `${base}/entities`,
      icon: Sparkles,
    },
    {
      label: 'Mapas',
      count: counts.maps,
      to: `${base}/maps`,
      icon: MapIcon,
    },
    {
      label: 'Eventos na Timeline',
      count: counts.timelineEvents,
      to: `${base}/timeline`,
      icon: History,
    },
    {
      label: 'Eras Históricas',
      count: counts.eras,
      to: `${base}/timeline`,
      icon: Layers,
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      {/* Cabeçalho do Mundo */}
      <Card ornate accentColor={accent}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-col gap-2 max-w-3xl">
            <div className="flex items-center gap-2">
              {world.type === 'UNIVERSE' ? (
                <Orbit className="h-5 w-5" style={{ color: accent }} strokeWidth={1.75} />
              ) : (
                <Globe className="h-5 w-5" style={{ color: accent }} strokeWidth={1.75} />
              )}
              <Badge variant="primary">{ptBR.worldTypes[world.type]}</Badge>
              <span className="inline-flex items-center gap-1.5 text-xs text-ink-secondary">
                <Calendar className="h-3.5 w-3.5" strokeWidth={1.75} />
                {world.calendarConfig.months.length} meses — Marco zero:{' '}
                {world.calendarConfig.yearZeroLabel}
              </span>
            </div>
            <h1 className="text-3xl">{world.name}</h1>
            <p className="text-base text-ink-secondary">
              {world.description || 'Nenhuma descrição registrada para este mundo.'}
            </p>
          </div>

          {canWrite && (
            <div className="flex flex-wrap gap-2">
              <Link to={`${base}/documents`}>
                <Button variant="primary" size="sm">
                  Abrir Documentos
                </Button>
              </Link>
              <Link to={`${base}/characters`}>
                <Button variant="outline" size="sm">
                  Gerenciar Personagens
                </Button>
              </Link>
              <Link to={`${base}/timeline`}>
                <Button variant="outline" size="sm">
                  Explorar Timeline
                </Button>
              </Link>
            </div>
          )}
        </div>
      </Card>

      {/* Contagens / Atalhos */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map(({ label, count, to, icon: Icon }) => (
          <Link key={label} to={to} className="group">
            <Card className="h-full hover:border-accent-primary transition-colors">
              <div className="flex items-center justify-between gap-2 mb-3">
                <Icon className="h-4 w-4 text-accent-primary" strokeWidth={1.75} />
                <ArrowRight
                  className="h-3.5 w-3.5 text-ink-muted group-hover:text-accent-primary transition-colors"
                  strokeWidth={1.75}
                />
              </div>
              <p className="font-display text-2xl font-bold text-ink-primary">{count}</p>
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-ink-secondary mt-1">
                {label}
              </p>
            </Card>
          </Link>
        ))}
      </section>

      {/* Itens Recentes */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card
          header={
            <div className="flex items-center justify-between">
              <h3 className="text-xs">Documentos Recentes</h3>
              <Link
                to={`${base}/documents`}
                className="text-xs font-semibold uppercase tracking-wider text-accent-primary hover:underline"
              >
                Ver todos
              </Link>
            </div>
          }
        >
          {recent.documents.length === 0 ? (
            <EmptyState
              icon={<BookOpen className="h-5 w-5" strokeWidth={1.75} />}
              title="Nenhum documento recente"
              description="Crie o primeiro documento de lore, história ou regras neste mundo."
            />
          ) : (
            <ul className="divide-y divide-line-subtle">
              {recent.documents.map((doc) => (
                <li key={doc.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`${base}/documents?docId=${doc.id}`}
                      className="font-semibold text-sm text-ink-primary hover:text-accent-primary truncate block"
                    >
                      {doc.title}
                    </Link>
                    <p className="text-xs text-ink-secondary inline-flex items-center gap-1.5 mt-0.5">
                      <Clock className="h-3 w-3" strokeWidth={1.75} />
                      {new Date(doc.updatedAt).toLocaleString('pt-BR')}
                    </p>
                  </div>
                  <Badge variant="neutral">{doc.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card
          header={
            <div className="flex items-center justify-between">
              <h3 className="text-xs">Eventos Recentes na Timeline</h3>
              <Link
                to={`${base}/timeline`}
                className="text-xs font-semibold uppercase tracking-wider text-accent-primary hover:underline"
              >
                Abrir timeline
              </Link>
            </div>
          }
        >
          {recent.timelineEvents.length === 0 ? (
            <EmptyState
              icon={<History className="h-5 w-5" strokeWidth={1.75} />}
              title="Nenhum evento registrado"
              description="Adicione marcos históricos na timeline para construir a cronologia do mundo."
            />
          ) : (
            <ul className="divide-y divide-line-subtle">
              {recent.timelineEvents.map((ev) => (
                <li key={ev.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <Link
                      to={`${base}/timeline?eventId=${ev.id}`}
                      className="font-semibold text-sm text-ink-primary hover:text-accent-primary truncate block"
                    >
                      {ev.title}
                    </Link>
                    <p className="text-xs text-ink-secondary mt-0.5">
                      {formatWorldYear(world.calendarConfig, ev.startYear)}
                    </p>
                  </div>
                  <Badge variant="neutral">{ev.eventType}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </section>
    </div>
  );
}
