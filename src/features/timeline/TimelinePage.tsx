import { useEffect, useMemo, useState } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Calendar,
  Edit3,
  History,
  Layers,
  Link2,
  List,
  Orbit,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { entitiesApi } from '@/features/entities/entities.api';
import { projectsApi } from '@/features/projects/projects.api';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import type {
  TimelineEra,
  TimelineEvent,
  TimelineEventType,
  TimelineLinkType,
  Visibility,
} from '@/shared/api/types';
import { canWriteContent, canWriteItem } from '@/shared/permissions/permissions';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify } from '@/shared/stores/ui.store';
import { useWorldStore } from '@/shared/stores/world.store';
import { formatWorldDate, formatWorldYear } from '@/shared/utils/calendar';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ConflictModal,
  Drawer,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
  Table,
  Textarea,
  VisibilityBadge,
  type ConflictFieldDiff,
  type TableColumn,
} from '@/shared/ui';
import { timelineApi } from './timeline.api';
import {
  ALL_EVENT_TYPES,
  ALL_LINK_TYPES,
  EVENT_TYPE_LABELS,
  LINK_TYPE_LABELS,
} from './timeline.constants';
import { TimelineCanvas } from './TimelineCanvas';

export function TimelinePage() {
  const { projectId, worldId } = useParams<{ projectId: string; worldId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const myRole = useWorldStore((s) => s.myRole);
  const canWrite = canWriteContent(myRole);

  // Filtros
  const [fromYear, setFromYear] = useState('');
  const [toYear, setToYear] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState('ALL');
  const [eraFilter, setEraFilter] = useState('ALL');
  const [entityFilter, setEntityFilter] = useState('ALL');
  const [tagFilter, setTagFilter] = useState('');
  const [includeUniverse, setIncludeUniverse] = useState(true);
  const [viewMode, setViewMode] = useState<'canvas' | 'list'>('canvas');

  // Seleção e modais
  const [selectedEventId, setSelectedEventId] = useState<string | null>(
    searchParams.get('eventId'),
  );
  const [selectedEventWorldId, setSelectedEventWorldId] = useState<string | null>(null);
  const [eraModalOpen, setEraModalOpen] = useState(false);
  const [editingEra, setEditingEra] = useState<TimelineEra | null>(null);
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<TimelineEvent | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{
    kind: 'era' | 'event';
    id: string;
    name: string;
  } | null>(null);

  // Formulário de Era
  const [eraName, setEraName] = useState('');
  const [eraDescription, setEraDescription] = useState('');
  const [eraStartYear, setEraStartYear] = useState('-1000');
  const [eraEndYear, setEraEndYear] = useState('');
  const [eraColor, setEraColor] = useState('#C9A227');
  const [eraVisibility, setEraVisibility] = useState<Visibility>('TEAM');

  // Formulário de Evento
  const [evTitle, setEvTitle] = useState('');
  const [evSummary, setEvSummary] = useState('');
  const [evType, setEvType] = useState<TimelineEventType>('CUSTOM');
  const [evEraId, setEvEraId] = useState('NONE');
  const [evImportance, setEvImportance] = useState('3');
  const [evStartYear, setEvStartYear] = useState('0');
  const [evStartMonth, setEvStartMonth] = useState('');
  const [evStartDay, setEvStartDay] = useState('');
  const [evEndYear, setEvEndYear] = useState('');
  const [evTrack, setEvTrack] = useState('main');
  const [evTags, setEvTags] = useState('');
  const [evVisibility, setEvVisibility] = useState<Visibility>('TEAM');

  // Vínculo com outro evento (mesmo mundo ou Universo)
  const [linkTargetId, setLinkTargetId] = useState('');
  const [linkType, setLinkType] = useState<TimelineLinkType>('COSMIC_LINK');

  // Conflito 409
  const [conflictOpen, setConflictOpen] = useState(false);
  const [conflictDiffs, setConflictDiffs] = useState<ConflictFieldDiff[]>([]);

  const projectQuery = useQuery({
    queryKey: queryKeys.project(projectId ?? ''),
    queryFn: () => projectsApi.get(projectId!),
    enabled: Boolean(projectId),
  });

  const world = projectQuery.data?.worlds.find((w) => w.id === worldId);
  const universeWorld = projectQuery.data?.worlds.find((w) => w.type === 'UNIVERSE');
  const isPlanet = world?.type === 'PLANET';
  const calendar = world?.calendarConfig;

  const erasQuery = useQuery({
    queryKey: queryKeys.eras(projectId ?? '', worldId ?? ''),
    queryFn: () => timelineApi.listEras(projectId!, worldId!),
    enabled: Boolean(projectId && worldId),
  });

  const entitiesQuery = useQuery({
    queryKey: queryKeys.entities(projectId ?? '', worldId ?? '', { limit: 50 }),
    queryFn: () => entitiesApi.list(projectId!, worldId!, { limit: 50 }),
    enabled: Boolean(projectId && worldId),
  });

  const queryFilters = useMemo(
    () => ({
      fromYear: fromYear.trim() !== '' ? Number(fromYear) : undefined,
      toYear: toYear.trim() !== '' ? Number(toYear) : undefined,
      eventType:
        eventTypeFilter !== 'ALL' ? (eventTypeFilter as TimelineEventType) : undefined,
      eraId: eraFilter !== 'ALL' ? eraFilter : undefined,
      entityId: entityFilter !== 'ALL' ? entityFilter : undefined,
      tag: tagFilter.trim() || undefined,
      includeUniverseEvents: isPlanet && includeUniverse,
    }),
    [fromYear, toYear, eventTypeFilter, eraFilter, entityFilter, tagFilter, isPlanet, includeUniverse],
  );

  const eventsQuery = useInfiniteQuery({
    queryKey: queryKeys.events(projectId ?? '', worldId ?? '', queryFilters),
    queryFn: ({ pageParam }) =>
      timelineApi.queryEvents(projectId!, worldId!, {
        ...queryFilters,
        cursor: pageParam ?? undefined,
        limit: 50,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => (lastPage.meta.hasMore ? lastPage.meta.nextCursor : undefined),
    enabled: Boolean(projectId && worldId),
  });

  const detailWorldId = selectedEventWorldId || worldId || '';
  const eventDetailQuery = useQuery({
    queryKey: queryKeys.event(projectId ?? '', detailWorldId, selectedEventId ?? ''),
    queryFn: () => timelineApi.getEvent(projectId!, detailWorldId, selectedEventId!),
    enabled: Boolean(projectId && detailWorldId && selectedEventId),
  });

  useEffect(() => {
    const paramId = searchParams.get('eventId');
    if (paramId && paramId !== selectedEventId) {
      setSelectedEventId(paramId);
      setSelectedEventWorldId(worldId ?? null);
    }
  }, [searchParams, selectedEventId, worldId]);

  const events = useMemo(
    () => eventsQuery.data?.pages.flatMap((p) => p.data) ?? [],
    [eventsQuery.data],
  );
  const universeEvents = useMemo(
    () => eventsQuery.data?.pages[0]?.universeEvents ?? [],
    [eventsQuery.data],
  );

  const openCreateEra = () => {
    setEditingEra(null);
    setEraName('');
    setEraDescription('');
    setEraStartYear('-1000');
    setEraEndYear('');
    setEraColor('#C9A227');
    setEraVisibility('TEAM');
    setEraModalOpen(true);
  };

  const openEditEra = (era: TimelineEra) => {
    setEditingEra(era);
    setEraName(era.name);
    setEraDescription(era.description ?? '');
    setEraStartYear(String(era.startYear));
    setEraEndYear(era.endYear !== null ? String(era.endYear) : '');
    setEraColor(era.color);
    setEraVisibility(era.visibility);
    setEraModalOpen(true);
  };

  const openCreateEvent = () => {
    setEditingEvent(null);
    setEvTitle('');
    setEvSummary('');
    setEvType('CUSTOM');
    setEvEraId('NONE');
    setEvImportance('3');
    setEvStartYear('0');
    setEvStartMonth('');
    setEvStartDay('');
    setEvEndYear('');
    setEvTrack('main');
    setEvTags('');
    setEvVisibility('TEAM');
    setEventModalOpen(true);
  };

  const openEditEvent = (ev: TimelineEvent) => {
    setEditingEvent(ev);
    setEvTitle(ev.title);
    setEvSummary(ev.summary ?? '');
    setEvType(ev.eventType);
    setEvEraId(ev.eraId ?? 'NONE');
    setEvImportance(String(ev.importance));
    setEvStartYear(String(ev.startYear));
    setEvStartMonth(ev.startMonth !== null ? String(ev.startMonth) : '');
    setEvStartDay(ev.startDay !== null ? String(ev.startDay) : '');
    setEvEndYear(ev.endYear !== null ? String(ev.endYear) : '');
    setEvTrack(ev.track || 'main');
    setEvTags(ev.tags.join(', '));
    setEvVisibility(ev.visibility);
    setEventModalOpen(true);
  };

  const saveEraMutation = useMutation({
    mutationFn: () => {
      const payload = {
        name: eraName.trim(),
        description: eraDescription.trim() || undefined,
        startYear: Number(eraStartYear),
        endYear: eraEndYear.trim() !== '' ? Number(eraEndYear) : null,
        color: eraColor,
        visibility: eraVisibility,
      };
      if (editingEra) {
        return timelineApi.updateEra(projectId!, worldId!, editingEra.id, {
          ...payload,
          version: editingEra.version,
        });
      }
      return timelineApi.createEra(projectId!, worldId!, payload);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.eras(projectId!, worldId!) });
      setEraModalOpen(false);
      notify({ variant: 'success', title: editingEra ? 'Era atualizada.' : 'Era criada.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao salvar era',
        description: err instanceof ApiError ? err.message : 'Verifique os anos informados.',
      });
    },
  });

  const saveEventMutation = useMutation({
    mutationFn: () => {
      const payload = {
        title: evTitle.trim(),
        summary: evSummary.trim() || undefined,
        eraId: evEraId !== 'NONE' ? evEraId : null,
        eventType: evType,
        importance: Number(evImportance),
        startYear: Number(evStartYear),
        startMonth: evStartMonth.trim() !== '' ? Number(evStartMonth) : null,
        startDay: evStartDay.trim() !== '' ? Number(evStartDay) : null,
        endYear: evEndYear.trim() !== '' ? Number(evEndYear) : null,
        track: evTrack.trim() || 'main',
        tags: evTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        visibility: evVisibility,
      };
      if (editingEvent) {
        return timelineApi.updateEvent(projectId!, worldId!, editingEvent.id, {
          ...payload,
          version: editingEvent.version,
        });
      }
      return timelineApi.createEvent(projectId!, worldId!, payload);
    },
    onSuccess: (saved) => {
      void queryClient.invalidateQueries({ queryKey: ['timeline', projectId, worldId, 'events'] });
      setEventModalOpen(false);
      setSelectedEventId(saved.id);
      setSelectedEventWorldId(worldId ?? null);
      notify({ variant: 'success', title: editingEvent ? 'Evento atualizado.' : 'Evento criado.' });
    },
    onError: async (err) => {
      if (err instanceof ApiError && err.isVersionConflict && editingEvent) {
        const fresh = await timelineApi.getEvent(projectId!, worldId!, editingEvent.id);
        setConflictDiffs([
          { label: 'Título', localValue: evTitle, serverValue: fresh.title },
          {
            label: 'Ano Inicial',
            localValue: evStartYear,
            serverValue: String(fresh.startYear),
          },
          { label: 'Resumo', localValue: evSummary, serverValue: fresh.summary ?? '' },
        ]);
        setConflictOpen(true);
        return;
      }
      notify({
        variant: 'danger',
        title: 'Erro ao salvar evento',
        description: err instanceof ApiError ? err.message : 'Verifique as datas no calendário.',
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => {
      if (!deleteTarget) throw new Error('Alvo inválido');
      if (deleteTarget.kind === 'era') {
        return timelineApi.deleteEra(projectId!, worldId!, deleteTarget.id);
      }
      return timelineApi.deleteEvent(projectId!, worldId!, deleteTarget.id);
    },
    onSuccess: () => {
      if (deleteTarget?.kind === 'era') {
        void queryClient.invalidateQueries({ queryKey: queryKeys.eras(projectId!, worldId!) });
      } else {
        void queryClient.invalidateQueries({
          queryKey: ['timeline', projectId, worldId, 'events'],
        });
        setSelectedEventId(null);
      }
      setDeleteTarget(null);
      notify({ variant: 'info', title: 'Registro movido para a lixeira.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao excluir registro',
        description: err instanceof ApiError ? err.message : 'Verifique sua conexão com a API.',
      });
    },
  });

  const addLinkMutation = useMutation({
    mutationFn: () =>
      timelineApi.addEventLink(projectId!, worldId!, selectedEventId!, {
        targetEventId: linkTargetId,
        linkType,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.event(projectId!, detailWorldId, selectedEventId!),
      });
      void queryClient.invalidateQueries({ queryKey: ['timeline', projectId, worldId, 'events'] });
      setLinkTargetId('');
      notify({ variant: 'success', title: 'Vínculo cronológico criado.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao vincular eventos',
        description: err instanceof ApiError ? err.message : 'Verifique o evento selecionado.',
      });
    },
  });

  const removeLinkMutation = useMutation({
    mutationFn: (linkId: string) =>
      timelineApi.removeEventLink(projectId!, worldId!, selectedEventId!, linkId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.event(projectId!, detailWorldId, selectedEventId!),
      });
      notify({ variant: 'info', title: 'Vínculo removido.' });
    },
  });

  const listColumns: TableColumn<TimelineEvent>[] = [
    {
      key: 'date',
      header: 'Data',
      width: '180px',
      render: (ev) => (
        <span className="font-semibold text-accent-primary">
          {formatWorldDate(calendar, ev.startYear, ev.startMonth, ev.startDay)}
          {ev.endYear !== null ? ` — ${formatWorldYear(calendar, ev.endYear)}` : ''}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Evento',
      render: (ev) => (
        <div>
          <p className="font-semibold text-ink-primary">{ev.title}</p>
          {ev.summary && <p className="text-xs text-ink-secondary line-clamp-1">{ev.summary}</p>}
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Tipo',
      render: (ev) => <Badge variant="neutral">{EVENT_TYPE_LABELS[ev.eventType]}</Badge>,
    },
    {
      key: 'track',
      header: 'Trilha',
      render: (ev) => <span className="text-xs text-ink-secondary">{ev.track}</span>,
    },
    {
      key: 'visibility',
      header: 'Visibilidade',
      render: (ev) => <VisibilityBadge visibility={ev.visibility} />,
    },
  ];

  const detailEvent = eventDetailQuery.data;
  const canEditDetail =
    Boolean(detailEvent && user && myRole && detailEvent.worldId === worldId) &&
    canWriteItem({ role: myRole!, userId: user!.id }, detailEvent!);

  const linkableEvents = [...universeEvents, ...events].filter((e) => e.id !== selectedEventId);

  return (
    <div className="flex flex-col gap-6">
      {/* Cabeçalho */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="section-label text-xs mb-1">Cronologia do Mundo</p>
          <h1 className="text-2xl">{ptBR.nav.timeline}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant={viewMode === 'canvas' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('canvas')}
            leftIcon={<History className="h-4 w-4" strokeWidth={1.75} />}
          >
            Linha Horizontal
          </Button>
          <Button
            variant={viewMode === 'list' ? 'primary' : 'outline'}
            size="sm"
            onClick={() => setViewMode('list')}
            leftIcon={<List className="h-4 w-4" strokeWidth={1.75} />}
          >
            Lista
          </Button>
          {canWrite && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={openCreateEra}
                leftIcon={<Layers className="h-4 w-4" strokeWidth={1.75} />}
              >
                Nova Era
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={openCreateEvent}
                leftIcon={<Plus className="h-4 w-4" strokeWidth={1.75} />}
              >
                Novo Evento
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Filtros */}
      <Card>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <Input
            label="Ano Inicial"
            type="number"
            placeholder="Ex.: -2000"
            value={fromYear}
            onChange={(e) => setFromYear(e.target.value)}
          />
          <Input
            label="Ano Final"
            type="number"
            placeholder="Ex.: 1500"
            value={toYear}
            onChange={(e) => setToYear(e.target.value)}
          />
          <Select
            label="Tipo de Evento"
            value={eventTypeFilter}
            onValueChange={setEventTypeFilter}
            options={[
              { value: 'ALL', label: 'Todos os tipos' },
              ...ALL_EVENT_TYPES.map((t) => ({ value: t, label: EVENT_TYPE_LABELS[t] })),
            ]}
          />
          <Select
            label="Era"
            value={eraFilter}
            onValueChange={setEraFilter}
            options={[
              { value: 'ALL', label: 'Todas as eras' },
              ...(erasQuery.data ?? []).map((era) => ({ value: era.id, label: era.name })),
            ]}
          />
          <Select
            label="Participante"
            value={entityFilter}
            onValueChange={setEntityFilter}
            options={[
              { value: 'ALL', label: 'Qualquer entidade' },
              ...(entitiesQuery.data?.data ?? []).map((en) => ({ value: en.id, label: en.name })),
            ]}
          />
          <Input
            label="Tag"
            placeholder="ex.: guerra"
            value={tagFilter}
            onChange={(e) => setTagFilter(e.target.value)}
          />
        </div>

        {isPlanet && universeWorld && (
          <div className="mt-3 pt-3 border-t border-line-subtle flex items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-sm text-ink-primary cursor-pointer select-none">
              <input
                type="checkbox"
                checked={includeUniverse}
                onChange={(e) => setIncludeUniverse(e.target.checked)}
                className="h-4 w-4 accent-[var(--accent-primary)]"
              />
              <Orbit className="h-4 w-4 text-accent-primary" strokeWidth={1.75} />
              <span>
                Sobrepor eventos do mundo <strong>{universeWorld.name}</strong> no mesmo intervalo
              </span>
            </label>
          </div>
        )}
      </Card>

      {/* Gestão de Eras Criadas */}
      {erasQuery.data && erasQuery.data.length > 0 && (
        <Card header={<h3 className="text-xs">Eras Cadastradas ({erasQuery.data.length})</h3>}>
          <div className="flex flex-wrap gap-2">
            {erasQuery.data.map((era) => {
              const canEditEra =
                Boolean(user && myRole) && canWriteItem({ role: myRole!, userId: user!.id }, era);
              return (
                <div
                  key={era.id}
                  className="inline-flex items-center gap-2 px-3 py-1.5 border border-line bg-surface text-xs"
                  style={{ borderLeftWidth: '4px', borderLeftColor: era.color }}
                >
                  <span className="font-semibold text-ink-primary">{era.name}</span>
                  <span className="text-ink-secondary">
                    ({formatWorldYear(calendar, era.startYear)} —{' '}
                    {era.endYear !== null ? formatWorldYear(calendar, era.endYear) : 'Atual'})
                  </span>
                  {canEditEra && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditEra(era)}
                        aria-label={`Editar era ${era.name}`}
                        className="p-1 text-ink-secondary hover:text-accent-primary"
                      >
                        <Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ kind: 'era', id: era.id, name: era.name })}
                        aria-label={`Excluir era ${era.name}`}
                        className="p-1 text-ink-secondary hover:text-status-danger"
                      >
                        <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                      </button>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </Card>
      )}

      {/* Conteúdo Principal */}
      {eventsQuery.isLoading || erasQuery.isLoading ? (
        <Card>
          <Skeleton className="h-64 w-full" />
        </Card>
      ) : eventsQuery.isError ? (
        <Card>
          <p className="text-sm text-status-danger mb-3">
            Não foi possível carregar os eventos da timeline.
          </p>
          <Button variant="outline" onClick={() => void eventsQuery.refetch()}>
            {ptBR.common.retry}
          </Button>
        </Card>
      ) : events.length === 0 && (erasQuery.data?.length ?? 0) === 0 ? (
        <EmptyState
          icon={<Calendar className="h-6 w-6" strokeWidth={1.75} />}
          title="Linha do tempo vazia"
          description="Comece criando uma Era histórica ou registrando o primeiro evento no calendário deste mundo."
          action={
            canWrite ? (
              <div className="flex gap-2">
                <Button variant="outline" onClick={openCreateEra}>
                  Criar Era
                </Button>
                <Button variant="primary" onClick={openCreateEvent}>
                  Criar Primeiro Evento
                </Button>
              </div>
            ) : undefined
          }
        />
      ) : viewMode === 'canvas' ? (
        <TimelineCanvas
          eras={erasQuery.data ?? []}
          events={events}
          universeEvents={universeEvents}
          calendar={calendar}
          selectedEventId={selectedEventId}
          onSelectEvent={(ev) => {
            setSelectedEventId(ev.id);
            setSelectedEventWorldId(ev.worldId);
            setSearchParams({ eventId: ev.id });
          }}
        />
      ) : (
        <Table
          columns={listColumns}
          data={events}
          rowKey={(e) => e.id}
          onRowClick={(ev) => {
            setSelectedEventId(ev.id);
            setSelectedEventWorldId(ev.worldId);
            setSearchParams({ eventId: ev.id });
          }}
        />
      )}

      {eventsQuery.hasNextPage && (
        <div className="flex justify-center">
          <Button
            variant="outline"
            loading={eventsQuery.isFetchingNextPage}
            onClick={() => void eventsQuery.fetchNextPage()}
          >
            Carregar Mais Eventos
          </Button>
        </div>
      )}

      {/* Drawer de Detalhes do Evento */}
      <Drawer
        open={Boolean(selectedEventId)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedEventId(null);
            setSelectedEventWorldId(null);
            setSearchParams({});
          }
        }}
        title={detailEvent?.title ?? 'Detalhes do Evento'}
        description={
          detailEvent
            ? formatWorldDate(
                calendar,
                detailEvent.startYear,
                detailEvent.startMonth,
                detailEvent.startDay,
              )
            : undefined
        }
        size="lg"
        footer={
          detailEvent && canEditDetail ? (
            <>
              <Button
                variant="danger"
                size="sm"
                onClick={() =>
                  setDeleteTarget({ kind: 'event', id: detailEvent.id, name: detailEvent.title })
                }
                leftIcon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
              >
                Excluir
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => openEditEvent(detailEvent)}
                leftIcon={<Edit3 className="h-3.5 w-3.5" strokeWidth={1.75} />}
              >
                Editar Evento
              </Button>
            </>
          ) : undefined
        }
      >
        {eventDetailQuery.isLoading ? (
          <Skeleton lines={5} />
        ) : detailEvent ? (
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{EVENT_TYPE_LABELS[detailEvent.eventType]}</Badge>
              <VisibilityBadge visibility={detailEvent.visibility} />
              <Badge variant="neutral">Importância {detailEvent.importance}/5</Badge>
              <Badge variant="neutral">Trilha: {detailEvent.track}</Badge>
              {detailEvent.worldId !== worldId && (
                <Badge variant="warning" icon={<Orbit className="h-3 w-3" />}>
                  Evento do Universo
                </Badge>
              )}
            </div>

            {detailEvent.era && (
              <p className="text-xs text-ink-secondary">
                <strong>Era:</strong> {detailEvent.era.name}
              </p>
            )}

            <p className="text-sm text-ink-primary whitespace-pre-wrap">
              {detailEvent.summary || 'Sem resumo registrado.'}
            </p>

            {detailEvent.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {detailEvent.tags.map((t) => (
                  <Badge key={t} variant="neutral">
                    {t}
                  </Badge>
                ))}
              </div>
            )}

            {/* Participantes */}
            {detailEvent.participants && detailEvent.participants.length > 0 && (
              <div className="border-t border-line-subtle pt-4">
                <p className="section-label text-xs mb-2">Participantes</p>
                <ul className="flex flex-col gap-1.5">
                  {detailEvent.participants.map((p) => (
                    <li key={p.id} className="text-sm flex items-center justify-between">
                      <Link
                        to={`/projects/${projectId}/worlds/${detailEvent.worldId}/entities/${p.entity.id}`}
                        className="text-accent-primary font-semibold hover:underline"
                      >
                        {p.entity.name}
                      </Link>
                      {p.roleLabel && (
                        <span className="text-xs text-ink-secondary">{p.roleLabel}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Vínculos (incluindo Universo) */}
            <div className="border-t border-line-subtle pt-4 flex flex-col gap-3">
              <p className="section-label text-xs inline-flex items-center gap-1.5">
                <Link2 className="h-3.5 w-3.5 text-accent-primary" strokeWidth={1.75} />
                Vínculos Cronológicos (Planeta e Universo)
              </p>

              {(detailEvent.outgoingLinks?.length ?? 0) === 0 &&
              (detailEvent.incomingLinks?.length ?? 0) === 0 ? (
                <p className="text-xs text-ink-secondary">Nenhum vínculo registrado.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {detailEvent.outgoingLinks?.map((lnk) => (
                    <li
                      key={lnk.id}
                      className="p-2.5 border border-line-subtle bg-surface flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <Badge variant="neutral" className="mr-2">
                          {LINK_TYPE_LABELS[lnk.linkType]}
                        </Badge>
                        <span className="font-semibold text-ink-primary">
                          {lnk.targetEvent.title}
                        </span>{' '}
                        <span className="text-ink-secondary">
                          ({formatWorldYear(calendar, lnk.targetEvent.startYear)})
                        </span>
                      </div>
                      {canEditDetail && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeLinkMutation.mutate(lnk.id)}
                          aria-label="Remover vínculo"
                        >
                          <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                        </Button>
                      )}
                    </li>
                  ))}
                  {detailEvent.incomingLinks?.map((lnk) => (
                    <li
                      key={lnk.id}
                      className="p-2.5 border border-line-subtle bg-surface text-xs"
                    >
                      <Badge variant="neutral" className="mr-2">
                        {LINK_TYPE_LABELS[lnk.linkType]}
                      </Badge>
                      <span className="font-semibold text-ink-primary">
                        {lnk.sourceEvent.title}
                      </span>{' '}
                      <span className="text-ink-secondary">
                        ({formatWorldYear(calendar, lnk.sourceEvent.startYear)})
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {canEditDetail && linkableEvents.length > 0 && (
                <div className="p-3 border border-line bg-surface flex flex-col gap-2.5 mt-1">
                  <Select
                    label="Vincular a outro evento"
                    placeholder="Selecione um evento (deste mundo ou do Universo)"
                    value={linkTargetId}
                    onValueChange={setLinkTargetId}
                    options={linkableEvents.map((e) => ({
                      value: e.id,
                      label: `${e.worldId !== worldId ? '[Universo] ' : ''}${e.title} (${formatWorldYear(
                        calendar,
                        e.startYear,
                      )})`,
                    }))}
                  />
                  <div className="flex items-end gap-2">
                    <div className="flex-1">
                      <Select
                        label="Tipo de Vínculo"
                        value={linkType}
                        onValueChange={(v) => setLinkType(v as TimelineLinkType)}
                        options={ALL_LINK_TYPES.map((lt) => ({
                          value: lt,
                          label: LINK_TYPE_LABELS[lt],
                        }))}
                      />
                    </div>
                    <Button
                      variant="primary"
                      size="md"
                      disabled={!linkTargetId}
                      loading={addLinkMutation.isPending}
                      onClick={() => addLinkMutation.mutate()}
                    >
                      Vincular
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Drawer>

      {/* Modal Criar / Editar Era */}
      <Modal
        open={eraModalOpen}
        onOpenChange={setEraModalOpen}
        title={editingEra ? 'Editar Era' : 'Nova Era Histórica'}
        footer={
          <>
            <Button variant="outline" onClick={() => setEraModalOpen(false)}>
              {ptBR.common.cancel}
            </Button>
            <Button
              variant="primary"
              disabled={!eraName.trim()}
              loading={saveEraMutation.isPending}
              onClick={() => saveEraMutation.mutate()}
              leftIcon={<Save className="h-4 w-4" strokeWidth={1.75} />}
            >
              Salvar Era
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Nome da Era"
            placeholder="Ex.: Era dos Dragões Antigos"
            value={eraName}
            onChange={(e) => setEraName(e.target.value)}
            required
          />
          <Textarea
            label="Descrição"
            rows={2}
            value={eraDescription}
            onChange={(e) => setEraDescription(e.target.value)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Ano Inicial (aceita negativos)"
              type="number"
              value={eraStartYear}
              onChange={(e) => setEraStartYear(e.target.value)}
              required
            />
            <Input
              label="Ano Final (opcional)"
              type="number"
              value={eraEndYear}
              onChange={(e) => setEraEndYear(e.target.value)}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Cor da Faixa
              </label>
              <input
                type="color"
                value={eraColor}
                onChange={(e) => setEraColor(e.target.value)}
                className="h-10 w-full border border-line bg-elevated p-1"
              />
            </div>
            <Select
              label="Visibilidade"
              value={eraVisibility}
              onValueChange={(v) => setEraVisibility(v as Visibility)}
              options={[
                { value: 'TEAM', label: ptBR.visibility.TEAM },
                { value: 'REVEALED', label: ptBR.visibility.REVEALED },
                { value: 'PRIVATE', label: ptBR.visibility.PRIVATE },
              ]}
            />
          </div>
        </div>
      </Modal>

      {/* Modal Criar / Editar Evento */}
      <Modal
        open={eventModalOpen}
        onOpenChange={setEventModalOpen}
        title={editingEvent ? 'Editar Evento' : 'Novo Evento na Timeline'}
        size="lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setEventModalOpen(false)}>
              {ptBR.common.cancel}
            </Button>
            <Button
              variant="primary"
              disabled={!evTitle.trim()}
              loading={saveEventMutation.isPending}
              onClick={() => saveEventMutation.mutate()}
              leftIcon={<Save className="h-4 w-4" strokeWidth={1.75} />}
            >
              Salvar Evento
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Título do Evento"
            placeholder="Ex.: A Queda de Val-Karoth"
            value={evTitle}
            onChange={(e) => setEvTitle(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Tipo"
              value={evType}
              onValueChange={(v) => setEvType(v as TimelineEventType)}
              options={ALL_EVENT_TYPES.map((t) => ({ value: t, label: EVENT_TYPE_LABELS[t] }))}
            />
            <Select
              label="Era"
              value={evEraId}
              onValueChange={setEvEraId}
              options={[
                { value: 'NONE', label: 'Sem era vinculada' },
                ...(erasQuery.data ?? []).map((e) => ({ value: e.id, label: e.name })),
              ]}
            />
            <Select
              label="Visibilidade"
              value={evVisibility}
              onValueChange={(v) => setEvVisibility(v as Visibility)}
              options={[
                { value: 'TEAM', label: ptBR.visibility.TEAM },
                { value: 'REVEALED', label: ptBR.visibility.REVEALED },
                { value: 'PRIVATE', label: ptBR.visibility.PRIVATE },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Input
              label="Ano Início"
              type="number"
              value={evStartYear}
              onChange={(e) => setEvStartYear(e.target.value)}
              required
            />
            <Input
              label={`Mês (1..${calendar?.months.length ?? 12})`}
              type="number"
              min={1}
              max={calendar?.months.length ?? 36}
              value={evStartMonth}
              onChange={(e) => setEvStartMonth(e.target.value)}
            />
            <Input
              label="Dia"
              type="number"
              min={1}
              max={1000}
              value={evStartDay}
              onChange={(e) => setEvStartDay(e.target.value)}
            />
            <Input
              label="Ano Fim (intervalo)"
              type="number"
              value={evEndYear}
              onChange={(e) => setEvEndYear(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input
              label="Trilha Paralela"
              placeholder="main"
              value={evTrack}
              onChange={(e) => setEvTrack(e.target.value)}
            />
            <Select
              label="Importância"
              value={evImportance}
              onValueChange={setEvImportance}
              options={[
                { value: '1', label: '1 — Menor' },
                { value: '2', label: '2 — Secundário' },
                { value: '3', label: '3 — Relevante' },
                { value: '4', label: '4 — Maior' },
                { value: '5', label: '5 — Marco Histórico' },
              ]}
            />
            <Input
              label="Tags (vírgula)"
              placeholder="guerra, dragões"
              value={evTags}
              onChange={(e) => setEvTags(e.target.value)}
            />
          </div>

          <Textarea
            label="Resumo"
            rows={3}
            value={evSummary}
            onChange={(e) => setEvSummary(e.target.value)}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Mover "${deleteTarget?.name ?? ''}" para a lixeira?`}
        description="O item poderá ser restaurado posteriormente pela Lixeira do mundo."
        confirmLabel="Mover para Lixeira"
        loading={deleteMutation.isPending}
        onConfirm={() => deleteMutation.mutate()}
      />

      <ConflictModal
        open={conflictOpen}
        onOpenChange={setConflictOpen}
        resourceName="este evento"
        diffs={conflictDiffs}
        onReloadServer={() => {
          void queryClient.invalidateQueries({
            queryKey: ['timeline', projectId, worldId, 'events'],
          });
          setConflictOpen(false);
          setEventModalOpen(false);
        }}
      />
    </div>
  );
}
