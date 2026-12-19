import { api } from '@/shared/api/client';
import type {
  GeometryPoint,
  MapLayer,
  MapMarker,
  MapMarkerLink,
  MarkerKind,
  MarkerTargetType,
  MessageResponse,
  SearchHit,
  Visibility,
  WorldMap,
} from '@/shared/api/types';

export interface CreateMapInput {
  name: string;
  description?: string;
  imageFileId: string;
  parentMarkerId?: string | null;
  minZoom?: number;
  maxZoom?: number;
  defaultZoom?: number;
  visibility?: Visibility;
}

export interface CreateMarkerInput {
  layerId?: string | null;
  kind?: MarkerKind;
  label: string;
  description?: string;
  x: number;
  y: number;
  geometry?: GeometryPoint[];
  icon?: string;
  color?: string;
  strokeWidth?: number;
  fillOpacity?: number;
  visibility?: Visibility;
}

export interface UpdateMarkerInput extends Partial<Omit<CreateMarkerInput, 'description'>> {
  version: number;
  description?: string | null;
}

export const mapsApi = {
  listMaps: (projectId: string, worldId: string, parentMarkerId?: string) =>
    api.get<WorldMap[]>(`/projects/${projectId}/worlds/${worldId}/maps`, { parentMarkerId }),

  getMap: (projectId: string, worldId: string, mapId: string) =>
    api.get<WorldMap>(`/projects/${projectId}/worlds/${worldId}/maps/${mapId}`),

  createMap: (projectId: string, worldId: string, data: CreateMapInput) =>
    api.post<WorldMap>(`/projects/${projectId}/worlds/${worldId}/maps`, data),

  deleteMap: (projectId: string, worldId: string, mapId: string) =>
    api.delete<MessageResponse>(`/projects/${projectId}/worlds/${worldId}/maps/${mapId}`),

  uploadMapImage: (file: File, projectId: string, worldId: string) =>
    api.uploadFile({ file, category: 'MAP_IMAGE', projectId, worldId }),

  createLayer: (
    projectId: string,
    worldId: string,
    mapId: string,
    data: { name: string; color?: string; visibility?: Visibility },
  ) => api.post<MapLayer>(`/projects/${projectId}/worlds/${worldId}/maps/${mapId}/layers`, data),

  deleteLayer: (projectId: string, worldId: string, mapId: string, layerId: string) =>
    api.delete<MessageResponse>(
      `/projects/${projectId}/worlds/${worldId}/maps/${mapId}/layers/${layerId}`,
    ),

  listMarkers: (
    projectId: string,
    worldId: string,
    mapId: string,
    query?: { layerId?: string; kind?: MarkerKind; zoom?: number },
  ) =>
    api.get<MapMarker[]>(
      `/projects/${projectId}/worlds/${worldId}/maps/${mapId}/markers`,
      query,
    ),

  getMarker: (projectId: string, worldId: string, markerId: string) =>
    api.get<MapMarker>(`/projects/${projectId}/worlds/${worldId}/markers/${markerId}`),

  createMarker: (projectId: string, worldId: string, mapId: string, data: CreateMarkerInput) =>
    api.post<MapMarker>(`/projects/${projectId}/worlds/${worldId}/maps/${mapId}/markers`, data),

  updateMarker: (
    projectId: string,
    worldId: string,
    markerId: string,
    data: UpdateMarkerInput,
  ) =>
    api.patch<MapMarker>(`/projects/${projectId}/worlds/${worldId}/markers/${markerId}`, data),

  deleteMarker: (projectId: string, worldId: string, markerId: string) =>
    api.delete<MessageResponse>(`/projects/${projectId}/worlds/${worldId}/markers/${markerId}`),

  addMarkerLink: (
    projectId: string,
    worldId: string,
    markerId: string,
    data: {
      targetType: MarkerTargetType;
      targetId?: string | null;
      freeText?: string | null;
      label?: string;
    },
  ) =>
    api.post<MapMarkerLink>(
      `/projects/${projectId}/worlds/${worldId}/markers/${markerId}/links`,
      data,
    ),

  removeMarkerLink: (projectId: string, worldId: string, markerId: string, linkId: string) =>
    api.delete<MessageResponse>(
      `/projects/${projectId}/worlds/${worldId}/markers/${markerId}/links/${linkId}`,
    ),

  searchTargets: (projectId: string, worldId: string, q: string, types: string) =>
    api.get<{ query: string; total: number; results: SearchHit[] }>(
      `/projects/${projectId}/search`,
      { q, worldId, types, limit: 15 },
    ),
};
