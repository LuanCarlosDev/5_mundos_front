import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft,
  Check,
  Compass,
  Layers,
  Link2,
  Map as MapIcon,
  MapPin,
  Pentagon,
  Plus,
  Route as RouteIcon,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import type {
  GeometryPoint,
  MapMarker,
  MarkerKind,
  MarkerTargetType,
  Visibility,
} from '@/shared/api/types';
import { canWriteContent, canWriteItem } from '@/shared/permissions/permissions';
import { getRealtimeSocket } from '@/shared/realtime/socketClient';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify } from '@/shared/stores/ui.store';
import { useWorldStore } from '@/shared/stores/world.store';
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
  Textarea,
  VisibilityBadge,
  type ConflictFieldDiff,
} from '@/shared/ui';
import { LeafletMapViewer } from './LeafletMapViewer';
import { mapsApi } from './maps.api';
import {
  MARKER_KIND_LABELS,
  MARKER_SHAPE_OPTIONS,
  MARKER_TARGET_LABELS,
  TILES_STATUS_LABELS,
} from './maps.utils';

export function MapsPage() {
  const { projectId, worldId } = useParams<{ projectId: string; worldId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const myRole = useWorldStore((s) => s.myRole);
  const canWrite = canWriteContent(myRole);

  const [activeMapId, setActiveMapId] = useState<string | null>(searchParams.get('mapId'));
  const [selectedMarkerId, setSelectedMarkerId] = useState<string | null>(
    searchParams.get('markerId'),
  );
  const [visibleLayerIds, setVisibleLayerIds] = useState<Set<string>>(new Set());

  // Modo desenho no mapa
  const [drawMode, setDrawMode] = useState<MarkerKind | null>(null);
  const [draftPoints, setDraftPoints] = useState<GeometryPoint[]>([]);
  const [createMarkerModalOpen, setCreateMarkerModalOpen] = useState(false);

  // Formulário novo mapa
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [mapFile, setMapFile] = useState<File | null>(null);
  const [newMapName, setNewMapName] = useState('');
  const [newMapDesc, setNewMapDesc] = useState('');
  const [newMapVisibility, setNewMapVisibility] = useState<Visibility>('TEAM');
  const [newMapParentMarkerId, setNewMapParentMarkerId] = useState<string | null>(null);

  // Formulário nova camada
  const [layerModalOpen, setLayerModalOpen] = useState(false);
  const [newLayerName, setNewLayerName] = useState('');
  const [newLayerColor, setNewLayerColor] = useState('#3C5A78');

  // Formulário novo marcador
  const [mkLabel, setMkLabel] = useState('');
  const [mkDesc, setMkDesc] = useState('');
  const [mkLayerId, setMkLayerId] = useState('NONE');
  const [mkShape, setMkShape] = useState('square');
  const [mkColor, setMkColor] = useState('#C9A227');
  const [mkVisibility, setMkVisibility] = useState<Visibility>('TEAM');
  const [mkCoord, setMkCoord] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  // Novo vínculo polimórfico no marcador selecionado
  const [linkTargetType, setLinkTargetType] = useState<MarkerTargetType>('ENTITY');
  const [linkSearch, setLinkSearch] = useState('');
  const [linkTargetId, setLinkTargetId] = useState('');
  const [linkFreeText, setLinkFreeText] = useState('');
  const [linkLabel, setLinkLabel] = useState('');

  // Exclusão e conflito
  const [deleteMapTarget, setDeleteMapTarget] = useState<{ id: string; name: string } | null>(null);
  const [deleteMarkerTarget, setDeleteMarkerTarget] = useState<MapMarker | null>(null);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [conflictDiffs, setConflictDiffs] = useState<ConflictFieldDiff[]>([]);

  const mapsQuery = useQuery({
    queryKey: queryKeys.maps(projectId ?? '', worldId ?? ''),
    queryFn: () => mapsApi.listMaps(projectId!, worldId!),
    enabled: Boolean(projectId && worldId),
  });

  const activeMapQuery = useQuery({
    queryKey: queryKeys.map(projectId ?? '', worldId ?? '', activeMapId ?? ''),
    queryFn: () => mapsApi.getMap(projectId!, worldId!, activeMapId!),
    enabled: Boolean(projectId && worldId && activeMapId),
    // Polling controlado enquanto o backend processa thumbnail/tiles assíncronos (Lacuna 2)
    refetchInterval: (query) => {
      const status = query.state.data?.tilesStatus;
      return status === 'PENDING' || status === 'PROCESSING' ? 3000 : false;
    },
  });

  const markersQuery = useQuery({
    queryKey: queryKeys.mapMarkers(projectId ?? '', worldId ?? '', activeMapId ?? ''),
    queryFn: () => mapsApi.listMarkers(projectId!, worldId!, activeMapId!),
    enabled: Boolean(projectId && worldId && activeMapId),
  });

  const markerDetailQuery = useQuery({
    queryKey: ['markers', projectId, worldId, 'detail', selectedMarkerId],
    queryFn: () => mapsApi.getMarker(projectId!, worldId!, selectedMarkerId!),
    enabled: Boolean(projectId && worldId && selectedMarkerId),
  });

  const linkSearchQuery = useQuery({
    queryKey: ['maps', 'link-search', projectId, worldId, linkTargetType, linkSearch],
    queryFn: () => mapsApi.searchTargets(projectId!, worldId!, linkSearch.trim(), linkTargetType),
    enabled:
      Boolean(projectId && worldId && selectedMarkerId) &&
      linkTargetType !== 'FREE_TEXT' &&
      linkSearch.trim().length >= 2,
  });

  // Inicializa camadas visíveis apenas quando troca o mapa ativo
  const [initializedLayersMapId, setInitializedLayersMapId] = useState<string | null>(null);
  useEffect(() => {
    const mapData = activeMapQuery.data;
    if (!mapData?.layers) return;
    if (initializedLayersMapId !== mapData.id) {
      setVisibleLayerIds(new Set(mapData.layers.filter((l) => l.isDefaultVisible).map((l) => l.id)));
      setInitializedLayersMapId(mapData.id);
    }
  }, [activeMapQuery.data, initializedLayersMapId]);

  // Sincronização em tempo real de marcadores via Socket.IO
  useEffect(() => {
    const socket = getRealtimeSocket();
    if (!socket || !projectId || !worldId || !activeMapId) return;

    const handleMarkerEvent = (payload: { mapId?: string }) => {
      if (payload.mapId && payload.mapId !== activeMapId) return;
      void queryClient.invalidateQueries({
        queryKey: queryKeys.mapMarkers(projectId, worldId, activeMapId),
      });
      if (selectedMarkerId) {
        void queryClient.invalidateQueries({
          queryKey: ['markers', projectId, worldId, 'detail', selectedMarkerId],
        });
      }
    };

    socket.on('marker:created', handleMarkerEvent);
    socket.on('marker:updated', handleMarkerEvent);
    socket.on('marker:deleted', handleMarkerEvent);
    socket.on('marker:link_added', handleMarkerEvent);
    socket.on('marker:link_removed', handleMarkerEvent);

    return () => {
      socket.off('marker:created', handleMarkerEvent);
      socket.off('marker:updated', handleMarkerEvent);
      socket.off('marker:deleted', handleMarkerEvent);
      socket.off('marker:link_added', handleMarkerEvent);
      socket.off('marker:link_removed', handleMarkerEvent);
    };
  }, [projectId, worldId, activeMapId, selectedMarkerId, queryClient]);

  const createMapMutation = useMutation({
    mutationFn: async () => {
      if (!mapFile) throw new Error('Selecione uma imagem de mapa.');
      const uploaded = await mapsApi.uploadMapImage(mapFile, projectId!, worldId!);
      return mapsApi.createMap(projectId!, worldId!, {
        name: newMapName.trim(),
        description: newMapDesc.trim() || undefined,
        imageFileId: uploaded.id,
        parentMarkerId: newMapParentMarkerId,
        visibility: newMapVisibility,
      });
    },
    onSuccess: (created) => {
      const parentMarkerIdUsed = newMapParentMarkerId;
      void queryClient.invalidateQueries({ queryKey: queryKeys.maps(projectId!, worldId!) });
      if (parentMarkerIdUsed) {
        void queryClient.invalidateQueries({
          queryKey: ['markers', projectId, worldId, 'detail', parentMarkerIdUsed],
        });
      }
      setUploadModalOpen(false);
      setMapFile(null);
      setNewMapName('');
      setNewMapDesc('');
      setNewMapParentMarkerId(null);
      setSelectedMarkerId(null);
      setDrawMode(null);
      setDraftPoints([]);
      setActiveMapId(created.id);
      setSearchParams({ mapId: created.id });
      notify({
        variant: 'success',
        title: `Mapa "${created.name}" enviado`,
        description: 'Geração de thumbnail e tiles iniciada em segundo plano.',
      });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao criar mapa',
        description: err instanceof ApiError ? err.message : 'Verifique a imagem (PNG/JPEG/WebP, máx. 50 MB).',
      });
    },
  });

  const createLayerMutation = useMutation({
    mutationFn: () =>
      mapsApi.createLayer(projectId!, worldId!, activeMapId!, {
        name: newLayerName.trim(),
        color: newLayerColor,
      }),
    onSuccess: (layer) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.map(projectId!, worldId!, activeMapId!),
      });
      setVisibleLayerIds((prev) => new Set([...prev, layer.id]));
      setLayerModalOpen(false);
      setNewLayerName('');
      notify({ variant: 'success', title: `Camada "${layer.name}" criada.` });
    },
  });

  const createMarkerMutation = useMutation({
    mutationFn: () => {
      const kind: MarkerKind = drawMode ?? 'PIN';
      const geometry = kind === 'PIN' ? undefined : draftPoints;
      const anchor = kind === 'PIN' ? mkCoord : (draftPoints[0] ?? mkCoord);
      return mapsApi.createMarker(projectId!, worldId!, activeMapId!, {
        layerId: mkLayerId !== 'NONE' ? mkLayerId : null,
        kind,
        label: mkLabel.trim(),
        description: mkDesc.trim() || undefined,
        x: anchor.x,
        y: anchor.y,
        geometry,
        icon: mkShape,
        color: mkColor,
        visibility: mkVisibility,
      });
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.mapMarkers(projectId!, worldId!, activeMapId!),
      });
      setCreateMarkerModalOpen(false);
      setDrawMode(null);
      setDraftPoints([]);
      setMkLabel('');
      setMkDesc('');
      setSelectedMarkerId(created.id);
      notify({ variant: 'success', title: `Marcador "${created.label}" adicionado.` });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao criar marcador',
        description: err instanceof ApiError ? err.message : 'Verifique os dados informados.',
      });
    },
  });

  const dragMarkerMutation = useMutation({
    mutationFn: ({ marker, next }: { marker: MapMarker; next: { x: number; y: number } }) =>
      mapsApi.updateMarker(projectId!, worldId!, marker.id, {
        version: marker.version,
        x: next.x,
        y: next.y,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.mapMarkers(projectId!, worldId!, activeMapId!),
      });
    },
    onError: (err, { marker, next }) => {
      if (err instanceof ApiError && err.isVersionConflict) {
        setConflictDiffs([
          {
            label: 'Posição X/Y',
            localValue: `${next.x}%, ${next.y}%`,
            serverValue: 'Atualizado por outro colaborador',
          },
        ]);
        setConflictOpen(true);
      } else {
        notify({
          variant: 'danger',
          title: `Não foi possível mover "${marker.label}"`,
          description: err instanceof ApiError ? err.message : 'Tente novamente.',
        });
      }
      void queryClient.invalidateQueries({
        queryKey: queryKeys.mapMarkers(projectId!, worldId!, activeMapId!),
      });
    },
  });

  const deleteMapMutation = useMutation({
    mutationFn: (mapId: string) => mapsApi.deleteMap(projectId!, worldId!, mapId),
    onSuccess: (_res, deletedId) => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.maps(projectId!, worldId!) });
      setDeleteMapTarget(null);
      if (activeMapId === deletedId) {
        setActiveMapId(null);
        setSelectedMarkerId(null);
        setSearchParams({});
      }
      notify({ variant: 'info', title: 'Mapa movido para a lixeira.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao excluir mapa',
        description: err instanceof ApiError ? err.message : 'Verifique sua conexão com a API.',
      });
    },
  });

  const deleteMarkerMutation = useMutation({
    mutationFn: (markerId: string) => mapsApi.deleteMarker(projectId!, worldId!, markerId),
    onSuccess: (_res, markerId) => {
      setDeleteMarkerTarget(null);
      setSelectedMarkerId(null);
      queryClient.removeQueries({
        queryKey: ['markers', projectId, worldId, 'detail', markerId],
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.mapMarkers(projectId!, worldId!, activeMapId!),
      });
      notify({ variant: 'info', title: 'Marcador movido para a lixeira.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao excluir marcador',
        description: err instanceof ApiError ? err.message : 'Verifique sua conexão com a API.',
      });
    },
  });

  const addLinkMutation = useMutation({
    mutationFn: () =>
      mapsApi.addMarkerLink(projectId!, worldId!, selectedMarkerId!, {
        targetType: linkTargetType,
        targetId: linkTargetType === 'FREE_TEXT' ? null : linkTargetId,
        freeText: linkTargetType === 'FREE_TEXT' ? linkFreeText.trim() : null,
        label: linkLabel.trim() || undefined,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['markers', projectId, worldId, 'detail', selectedMarkerId],
      });
      setLinkTargetId('');
      setLinkFreeText('');
      setLinkLabel('');
      notify({ variant: 'success', title: 'Vínculo adicionado ao marcador.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao adicionar vínculo',
        description: err instanceof ApiError ? err.message : 'Verifique o alvo selecionado.',
      });
    },
  });

  const removeLinkMutation = useMutation({
    mutationFn: (linkId: string) =>
      mapsApi.removeMarkerLink(projectId!, worldId!, selectedMarkerId!, linkId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: ['markers', projectId, worldId, 'detail', selectedMarkerId],
      });
      notify({ variant: 'info', title: 'Vínculo removido.' });
    },
  });

  const handleMapClick = (point: { x: number; y: number }) => {
    if (!canWrite || !drawMode) return;
    if (drawMode === 'PIN') {
      setMkCoord(point);
      setCreateMarkerModalOpen(true);
      return;
    }
    setDraftPoints((prev) => [...prev, point]);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setMapFile(file);
    if (file && !newMapName) {
      setNewMapName(file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const toggleLayer = (layerId: string) => {
    setVisibleLayerIds((prev) => {
      const next = new Set(prev);
      if (next.has(layerId)) next.delete(layerId);
      else next.add(layerId);
      return next;
    });
  };

  const activeMap = activeMapQuery.data;
  const detailMarker = markerDetailQuery.data;
  const canEditSelectedMarker =
    Boolean(detailMarker && user && myRole) &&
    canWriteItem({ role: myRole!, userId: user!.id }, detailMarker!);

  const linkTargetRoute = (type: MarkerTargetType, targetId: string | null): string | null => {
    if (!targetId || !projectId || !worldId) return null;
    const base = `/projects/${projectId}/worlds/${worldId}`;
    switch (type) {
      case 'DOCUMENT':
        return `${base}/documents?docId=${targetId}`;
      case 'ENTITY':
        return `${base}/entities/${targetId}`;
      case 'TIMELINE_EVENT':
        return `${base}/timeline?eventId=${targetId}`;
      case 'MAP':
        return `${base}/maps?mapId=${targetId}`;
      default:
        return null;
    }
  };

  const searchOptions = useMemo(
    () =>
      (linkSearchQuery.data?.results ?? []).map((hit) => ({
        value: hit.id,
        label: `${hit.title}${hit.subtitle ? ` (${hit.subtitle})` : ''}`,
      })),
    [linkSearchQuery.data],
  );

  const uploadMapModal = (
    <Modal
      open={uploadModalOpen}
      onOpenChange={(open) => {
        setUploadModalOpen(open);
        if (!open) {
          setNewMapParentMarkerId(null);
        }
      }}
      title={newMapParentMarkerId ? 'Enviar Submapa Filho' : 'Enviar Novo Mapa'}
      description="Formatos aceitos: PNG, JPEG ou WebP (até 50 MB). O backend gerará thumbnail e tiles automaticamente."
      footer={
        <>
          <Button
            variant="outline"
            onClick={() => {
              setUploadModalOpen(false);
              setNewMapParentMarkerId(null);
            }}
          >
            {ptBR.common.cancel}
          </Button>
          <Button
            variant="primary"
            disabled={!mapFile || !newMapName.trim()}
            loading={createMapMutation.isPending}
            onClick={() => createMapMutation.mutate()}
            leftIcon={<Upload className="h-4 w-4" strokeWidth={1.75} />}
          >
            Enviar e Criar Mapa
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
            Arquivo de Imagem *
          </label>
          <input
            type="file"
            accept=".png,.jpg,.jpeg,.webp,image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            className="w-full p-2 border border-line bg-elevated text-sm"
          />
        </div>
        <Input
          label="Nome do Mapa"
          placeholder="Ex.: Continente de Aethelgard"
          value={newMapName}
          onChange={(e) => setNewMapName(e.target.value)}
          required
        />
        <Textarea
          label="Descrição"
          rows={2}
          value={newMapDesc}
          onChange={(e) => setNewMapDesc(e.target.value)}
        />
        <Select
          label="Visibilidade"
          value={newMapVisibility}
          onValueChange={(v) => setNewMapVisibility(v as Visibility)}
          options={[
            { value: 'TEAM', label: ptBR.visibility.TEAM },
            { value: 'REVEALED', label: ptBR.visibility.REVEALED },
            { value: 'PRIVATE', label: ptBR.visibility.PRIVATE },
          ]}
        />
      </div>
    </Modal>
  );

  // Visualização do Mapa Ativo
  if (activeMapId) {
    return (
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex flex-wrap items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setActiveMapId(null);
                setSelectedMarkerId(null);
                setDrawMode(null);
                setDraftPoints([]);
                setSearchParams({});
              }}
              leftIcon={<ArrowLeft className="h-4 w-4" strokeWidth={1.75} />}
            >
              Todos os Mapas
            </Button>
            {activeMap?.parentMarker && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setActiveMapId(activeMap.parentMarker!.mapId);
                  setSearchParams({ mapId: activeMap.parentMarker!.mapId });
                }}
              >
                Subir para mapa pai ({activeMap.parentMarker.label})
              </Button>
            )}
            {activeMap && (
              <div className="flex items-center gap-2">
                <h1 className="text-xl">{activeMap.name}</h1>
                <VisibilityBadge visibility={activeMap.visibility} />
                <Badge
                  variant={
                    activeMap.tilesStatus === 'READY'
                      ? 'success'
                      : activeMap.tilesStatus === 'FAILED'
                        ? 'warning'
                        : 'info'
                  }
                >
                  {TILES_STATUS_LABELS[activeMap.tilesStatus]}
                </Badge>
              </div>
            )}
          </div>

          {canWrite && (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant={drawMode === 'PIN' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => {
                  setDrawMode(drawMode === 'PIN' ? null : 'PIN');
                  setDraftPoints([]);
                }}
                leftIcon={<MapPin className="h-4 w-4" strokeWidth={1.75} />}
              >
                Novo Pin
              </Button>
              <Button
                variant={drawMode === 'POLYGON' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => {
                  setDrawMode(drawMode === 'POLYGON' ? null : 'POLYGON');
                  setDraftPoints([]);
                }}
                leftIcon={<Pentagon className="h-4 w-4" strokeWidth={1.75} />}
              >
                Polígono
              </Button>
              <Button
                variant={drawMode === 'POLYLINE' ? 'primary' : 'outline'}
                size="sm"
                onClick={() => {
                  setDrawMode(drawMode === 'POLYLINE' ? null : 'POLYLINE');
                  setDraftPoints([]);
                }}
                leftIcon={<RouteIcon className="h-4 w-4" strokeWidth={1.75} />}
              >
                Linha
              </Button>
              {activeMap && canWrite && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={() => setDeleteMapTarget({ id: activeMap.id, name: activeMap.name })}
                  leftIcon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                >
                  Excluir Mapa
                </Button>
              )}
              {drawMode && drawMode !== 'PIN' && (
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={
                    (drawMode === 'POLYGON' && draftPoints.length < 3) ||
                    (drawMode === 'POLYLINE' && draftPoints.length < 2)
                  }
                  onClick={() => setCreateMarkerModalOpen(true)}
                  leftIcon={<Check className="h-4 w-4" strokeWidth={1.75} />}
                >
                  Finalizar ({draftPoints.length} pontos)
                </Button>
              )}
            </div>
          )}
        </div>

        {drawMode && (
          <div className="p-2.5 border border-accent-primary bg-surface text-xs text-ink-primary">
            {drawMode === 'PIN'
              ? 'Clique em qualquer ponto do mapa para posicionar o novo marcador.'
              : `Clique no mapa para adicionar vértices (${
                  drawMode === 'POLYGON' ? 'mínimo 3' : 'mínimo 2'
                }) e depois clique em "Finalizar".`}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Painel de Camadas */}
          <div className="lg:col-span-3 flex flex-col gap-4">
            <Card
              header={
                <div className="flex items-center justify-between">
                  <span className="section-label text-xs inline-flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-accent-primary" strokeWidth={1.75} />
                    Camadas
                  </span>
                  {canWrite && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setLayerModalOpen(true)}
                      aria-label="Nova camada"
                    >
                      <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Button>
                  )}
                </div>
              }
            >
              <div className="flex flex-col gap-2">
                {(activeMap?.layers ?? []).map((layer) => (
                  <label
                    key={layer.id}
                    className="flex items-center gap-2.5 text-sm cursor-pointer select-none py-1"
                  >
                    <input
                      type="checkbox"
                      checked={visibleLayerIds.has(layer.id)}
                      onChange={() => toggleLayer(layer.id)}
                      className="h-4 w-4 accent-[var(--accent-primary)]"
                    />
                    <span
                      className="h-3 w-3 border border-line shrink-0"
                      style={{ backgroundColor: layer.color }}
                    />
                    <span className="truncate flex-1">{layer.name}</span>
                  </label>
                ))}
              </div>
            </Card>

            <Card header={<h3 className="text-xs">Marcadores ({markersQuery.data?.length ?? 0})</h3>}>
              <div className="flex flex-col gap-1 max-h-64 overflow-y-auto">
                {(markersQuery.data ?? []).map((mk) => (
                  <button
                    key={mk.id}
                    type="button"
                    onClick={() => setSelectedMarkerId(mk.id)}
                    className={`flex items-center gap-2 px-2 py-1.5 text-left text-xs border transition-colors ${
                      selectedMarkerId === mk.id
                        ? 'bg-surface border-accent-primary text-accent-primary font-semibold'
                        : 'border-transparent hover:bg-[var(--bg-hover)] text-ink-primary'
                    }`}
                  >
                    <span
                      className="h-2.5 w-2.5 shrink-0"
                      style={{ backgroundColor: mk.color }}
                    />
                    <span className="truncate flex-1">{mk.label}</span>
                  </button>
                ))}
              </div>
            </Card>
          </div>

          {/* Visualizador Leaflet */}
          <div className="lg:col-span-9 flex flex-col gap-3">
            {activeMapQuery.isLoading ? (
              <Skeleton className="h-[560px] w-full" />
            ) : activeMap ? (
              <LeafletMapViewer
                map={activeMap}
                markers={markersQuery.data ?? []}
                visibleLayerIds={visibleLayerIds}
                selectedMarkerId={selectedMarkerId}
                canEdit={canWrite}
                drawMode={drawMode}
                draftPoints={draftPoints}
                onMapClick={handleMapClick}
                onSelectMarker={(mk) => setSelectedMarkerId(mk.id)}
                onDragMarkerEnd={(marker, next) => dragMarkerMutation.mutate({ marker, next })}
              />
            ) : null}
          </div>
        </div>

        {/* Drawer de Detalhes do Marcador */}
        <Drawer
          open={Boolean(selectedMarkerId)}
          onOpenChange={(open) => !open && setSelectedMarkerId(null)}
          title={detailMarker?.label ?? 'Detalhes do Marcador'}
          description={
            detailMarker
              ? `${MARKER_KIND_LABELS[detailMarker.kind]} — X: ${detailMarker.x}%, Y: ${detailMarker.y}%`
              : undefined
          }
          size="lg"
          footer={
            detailMarker && canEditSelectedMarker ? (
              <Button
                variant="danger"
                size="sm"
                onClick={() => setDeleteMarkerTarget(detailMarker)}
                leftIcon={<Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
              >
                Excluir Marcador
              </Button>
            ) : undefined
          }
        >
          {markerDetailQuery.isLoading ? (
            <Skeleton lines={5} />
          ) : detailMarker ? (
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap gap-2">
                <VisibilityBadge visibility={detailMarker.visibility} />
                <Badge variant="neutral">v{detailMarker.version}</Badge>
              </div>

              <p className="text-sm text-ink-primary whitespace-pre-wrap">
                {detailMarker.description || 'Sem descrição registrada.'}
              </p>

              {/* Submapas filhos */}
              <div className="border-t border-line-subtle pt-4 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <p className="section-label text-xs">Mapas Filhos (Hierarquia)</p>
                  {canWrite && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setNewMapParentMarkerId(detailMarker.id);
                        setUploadModalOpen(true);
                      }}
                      leftIcon={<Plus className="h-3.5 w-3.5" />}
                    >
                      Anexar Submapa
                    </Button>
                  )}
                </div>
                {(detailMarker.childMaps?.length ?? 0) === 0 ? (
                  <p className="text-xs text-ink-secondary">Nenhum submapa vinculado a este local.</p>
                ) : (
                  <div className="flex flex-col gap-2">
                    {detailMarker.childMaps?.map((cm) => (
                      <Button
                        key={cm.id}
                        variant="outline"
                        size="sm"
                        className="justify-start"
                        leftIcon={<Compass className="h-4 w-4 text-accent-primary" />}
                        onClick={() => {
                          setSelectedMarkerId(null);
                          setActiveMapId(cm.id);
                          setSearchParams({ mapId: cm.id });
                        }}
                      >
                        Abrir submapa: {cm.name}
                      </Button>
                    ))}
                  </div>
                )}
              </div>

              {/* Vínculos Polimórficos */}
              <div className="border-t border-line-subtle pt-4 flex flex-col gap-3">
                <p className="section-label text-xs inline-flex items-center gap-1.5">
                  <Link2 className="h-3.5 w-3.5 text-accent-primary" strokeWidth={1.75} />
                  Vínculos do Marcador ({detailMarker.links?.length ?? 0})
                </p>

                {(detailMarker.links?.length ?? 0) === 0 ? (
                  <p className="text-xs text-ink-secondary">Nenhum conteúdo vinculado.</p>
                ) : (
                  <ul className="flex flex-col gap-2">
                    {detailMarker.links?.map((lnk) => {
                      const route = linkTargetRoute(lnk.targetType, lnk.targetId);
                      return (
                        <li
                          key={lnk.id}
                          className="p-2.5 border border-line-subtle bg-surface flex items-start justify-between gap-2 text-xs"
                        >
                          <div className="flex flex-col gap-1">
                            <div className="flex items-center gap-2">
                              <Badge variant="neutral">{MARKER_TARGET_LABELS[lnk.targetType]}</Badge>
                              {lnk.label && <span className="font-semibold">{lnk.label}</span>}
                            </div>
                            {lnk.freeText && (
                              <p className="text-ink-secondary whitespace-pre-wrap">{lnk.freeText}</p>
                            )}
                            {route && (
                              <Link
                                to={route}
                                className="text-accent-primary font-semibold hover:underline"
                              >
                                Abrir item vinculado
                              </Link>
                            )}
                          </div>
                          {canEditSelectedMarker && (
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label="Remover vínculo"
                              onClick={() => removeLinkMutation.mutate(lnk.id)}
                            >
                              <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                            </Button>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}

                {canEditSelectedMarker && (
                  <div className="p-3 border border-line bg-surface flex flex-col gap-3">
                    <Select
                      label="Tipo de Vínculo"
                      value={linkTargetType}
                      onValueChange={(v) => {
                        setLinkTargetType(v as MarkerTargetType);
                        setLinkTargetId('');
                        setLinkSearch('');
                      }}
                      options={(Object.keys(MARKER_TARGET_LABELS) as MarkerTargetType[]).map((k) => ({
                        value: k,
                        label: MARKER_TARGET_LABELS[k],
                      }))}
                    />

                    {linkTargetType === 'FREE_TEXT' ? (
                      <Textarea
                        label="Texto Livre"
                        rows={3}
                        placeholder="Anotação geográfica ou segredo do local..."
                        value={linkFreeText}
                        onChange={(e) => setLinkFreeText(e.target.value)}
                      />
                    ) : (
                      <>
                        <Input
                          label="Buscar Item no Mundo"
                          placeholder="Digite pelo menos 2 letras..."
                          value={linkSearch}
                          onChange={(e) => setLinkSearch(e.target.value)}
                        />
                        {searchOptions.length > 0 && (
                          <Select
                            label="Resultado Encontrado"
                            placeholder="Selecione o destino..."
                            value={linkTargetId}
                            onValueChange={setLinkTargetId}
                            options={searchOptions}
                          />
                        )}
                      </>
                    )}

                    <Input
                      label="Rótulo do Vínculo (opcional)"
                      placeholder="Ex.: Capital do Reino"
                      value={linkLabel}
                      onChange={(e) => setLinkLabel(e.target.value)}
                    />

                    <Button
                      variant="primary"
                      size="sm"
                      disabled={
                        linkTargetType === 'FREE_TEXT' ? !linkFreeText.trim() : !linkTargetId
                      }
                      loading={addLinkMutation.isPending}
                      onClick={() => addLinkMutation.mutate()}
                    >
                      Adicionar Vínculo
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ) : null}
        </Drawer>

        {/* Modal Criar Marcador */}
        <Modal
          open={createMarkerModalOpen}
          onOpenChange={setCreateMarkerModalOpen}
          title={`Novo ${MARKER_KIND_LABELS[drawMode ?? 'PIN']}`}
          footer={
            <>
              <Button variant="outline" onClick={() => setCreateMarkerModalOpen(false)}>
                {ptBR.common.cancel}
              </Button>
              <Button
                variant="primary"
                disabled={!mkLabel.trim()}
                loading={createMarkerMutation.isPending}
                onClick={() => createMarkerMutation.mutate()}
                leftIcon={<Save className="h-4 w-4" />}
              >
                Salvar Marcador
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-4">
            <Input
              label="Nome / Rótulo"
              placeholder="Ex.: Cidadela de Val-Karoth"
              value={mkLabel}
              onChange={(e) => setMkLabel(e.target.value)}
              required
            />
            <div className="grid grid-cols-2 gap-3">
              <Select
                label="Camada"
                value={mkLayerId}
                onValueChange={setMkLayerId}
                options={[
                  { value: 'NONE', label: 'Sem camada específica' },
                  ...(activeMap?.layers ?? []).map((l) => ({ value: l.id, label: l.name })),
                ]}
              />
              <Select
                label="Visibilidade"
                value={mkVisibility}
                onValueChange={(v) => setMkVisibility(v as Visibility)}
                options={[
                  { value: 'TEAM', label: ptBR.visibility.TEAM },
                  { value: 'REVEALED', label: ptBR.visibility.REVEALED },
                  { value: 'PRIVATE', label: ptBR.visibility.PRIVATE },
                ]}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              {(!drawMode || drawMode === 'PIN') && (
                <Select
                  label="Forma Angular"
                  value={mkShape}
                  onValueChange={setMkShape}
                  options={MARKER_SHAPE_OPTIONS.map((o) => ({ value: o.value, label: o.label }))}
                />
              )}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                  Cor
                </label>
                <input
                  type="color"
                  value={mkColor}
                  onChange={(e) => setMkColor(e.target.value)}
                  className="h-10 w-full border border-line bg-elevated p-1"
                />
              </div>
            </div>
            <Textarea
              label="Descrição"
              rows={2}
              value={mkDesc}
              onChange={(e) => setMkDesc(e.target.value)}
            />
          </div>
        </Modal>

        {/* Modal Nova Camada */}
        <Modal
          open={layerModalOpen}
          onOpenChange={setLayerModalOpen}
          title="Nova Camada do Mapa"
          size="sm"
          footer={
            <>
              <Button variant="outline" onClick={() => setLayerModalOpen(false)}>
                {ptBR.common.cancel}
              </Button>
              <Button
                variant="primary"
                disabled={!newLayerName.trim()}
                loading={createLayerMutation.isPending}
                onClick={() => createLayerMutation.mutate()}
              >
                Criar Camada
              </Button>
            </>
          }
        >
          <div className="flex flex-col gap-4">
            <Input
              label="Nome da Camada"
              placeholder="Ex.: Rotas Comerciais, Fronteiras, Ruínas"
              value={newLayerName}
              onChange={(e) => setNewLayerName(e.target.value)}
              required
            />
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-ink-secondary">
                Cor da Camada
              </label>
              <input
                type="color"
                value={newLayerColor}
                onChange={(e) => setNewLayerColor(e.target.value)}
                className="h-10 w-full border border-line bg-elevated p-1"
              />
            </div>
          </div>
        </Modal>

        <ConfirmDialog
          open={Boolean(deleteMapTarget)}
          onOpenChange={(open) => !open && setDeleteMapTarget(null)}
          title={`Mover o mapa "${deleteMapTarget?.name ?? ''}" para a lixeira?`}
          description="O mapa poderá ser restaurado posteriormente pela Lixeira do mundo."
          confirmLabel="Excluir Mapa"
          loading={deleteMapMutation.isPending}
          onConfirm={() => {
            if (deleteMapTarget) deleteMapMutation.mutate(deleteMapTarget.id);
          }}
        />

        <ConfirmDialog
          open={Boolean(deleteMarkerTarget)}
          onOpenChange={(open) => !open && setDeleteMarkerTarget(null)}
          title={`Mover "${deleteMarkerTarget?.label ?? ''}" para a lixeira?`}
          description="O marcador será removido do mapa para todos os usuários conectados em tempo real."
          confirmLabel="Excluir Marcador"
          loading={deleteMarkerMutation.isPending}
          onConfirm={() => {
            if (deleteMarkerTarget) deleteMarkerMutation.mutate(deleteMarkerTarget.id);
          }}
        />

        <ConflictModal
          open={conflictOpen}
          onOpenChange={setConflictOpen}
          resourceName="este marcador"
          diffs={conflictDiffs}
          onReloadServer={() => {
            void queryClient.invalidateQueries({
              queryKey: queryKeys.mapMarkers(projectId!, worldId!, activeMapId),
            });
            setConflictOpen(false);
          }}
        />

        {uploadMapModal}
      </div>
    );
  }

  // Lista de Mapas do Mundo
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="section-label text-xs mb-1">Cartografia do Mundo</p>
          <h1 className="text-2xl">{ptBR.nav.maps}</h1>
        </div>
        {canWrite && (
          <Button
            variant="primary"
            onClick={() => {
              setNewMapParentMarkerId(null);
              setUploadModalOpen(true);
            }}
            leftIcon={<Upload className="h-4 w-4" strokeWidth={1.75} />}
          >
            Enviar Novo Mapa
          </Button>
        )}
      </div>

      {mapsQuery.isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <Skeleton className="h-40 w-full mb-3" />
              <Skeleton lines={2} />
            </Card>
          ))}
        </div>
      ) : mapsQuery.isError ? (
        <Card>
          <p className="text-sm text-status-danger mb-3">
            Não foi possível carregar os mapas deste mundo.
          </p>
          <Button variant="outline" onClick={() => void mapsQuery.refetch()}>
            {ptBR.common.retry}
          </Button>
        </Card>
      ) : !mapsQuery.data || mapsQuery.data.length === 0 ? (
        <EmptyState
          icon={<MapIcon className="h-6 w-6" strokeWidth={1.75} />}
          title="Nenhum mapa enviado neste mundo"
          description="Envie a imagem cartográfica do continente, reino ou cidade para começar a criar camadas e marcadores interativos."
          action={
            canWrite ? (
              <Button
                variant="primary"
                onClick={() => setUploadModalOpen(true)}
                leftIcon={<Upload className="h-4 w-4" strokeWidth={1.75} />}
              >
                Enviar Primeiro Mapa
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {mapsQuery.data.map((m) => (
            <Card
              key={m.id}
              ornate
              footer={
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-ink-secondary">
                    {m._count?.markers ?? 0} marcadores — {m.width}x{m.height}px
                  </span>
                  <div className="flex items-center gap-1.5">
                    {canWrite && (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Excluir mapa ${m.name}`}
                        onClick={() => setDeleteMapTarget({ id: m.id, name: m.name })}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-status-danger" strokeWidth={1.75} />
                      </Button>
                    )}
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => {
                        setActiveMapId(m.id);
                        setSearchParams({ mapId: m.id });
                      }}
                    >
                      Abrir Atlas
                    </Button>
                  </div>
                </div>
              }
            >
              <div className="h-44 border border-line bg-surface mb-3 overflow-hidden flex items-center justify-center">
                <img
                  src={m.thumbnailUrl || m.imageUrl}
                  alt={m.name}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <h2 className="text-lg truncate">{m.name}</h2>
                <VisibilityBadge visibility={m.visibility} />
              </div>
              <p className="text-xs text-ink-secondary line-clamp-2 mb-2">
                {m.description || 'Sem descrição cartográfica.'}
              </p>
              <Badge variant={m.tilesStatus === 'READY' ? 'success' : 'info'}>
                {TILES_STATUS_LABELS[m.tilesStatus]}
              </Badge>
            </Card>
          ))}
        </div>
      )}

      {/* Modal Enviar Novo Mapa */}
      {uploadMapModal}
      <ConfirmDialog
        open={Boolean(deleteMapTarget)}
        onOpenChange={(open) => !open && setDeleteMapTarget(null)}
        title={`Mover o mapa "${deleteMapTarget?.name ?? ''}" para a lixeira?`}
        description="O mapa poderá ser restaurado posteriormente pela Lixeira do mundo."
        confirmLabel="Excluir Mapa"
        loading={deleteMapMutation.isPending}
        onConfirm={() => {
          if (deleteMapTarget) deleteMapMutation.mutate(deleteMapTarget.id);
        }}
      />
    </div>
  );
}
