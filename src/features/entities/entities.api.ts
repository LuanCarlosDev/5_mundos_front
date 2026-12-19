import { api } from '@/shared/api/client';
import type {
  BacklinkItem,
  CursorPage,
  EntityRelationship,
  EntityType,
  EntityTypeSchema,
  MessageResponse,
  RelationshipType,
  SchemaFieldDefinition,
  Visibility,
  WorldEntity,
} from '@/shared/api/types';

export interface EntityDetailResponse extends WorldEntity {
  outgoingRelationships: EntityRelationship[];
  incomingRelationships: EntityRelationship[];
  backlinks: BacklinkItem[];
  timelineParticipations?: Array<{
    id: string;
    roleLabel: string | null;
    event: { id: string; title: string; startYear: number };
  }>;
}

export interface EntityGraphNode {
  id: string;
  name: string;
  entityType: EntityType;
  titles?: string[];
  birthYear?: number | null;
  deathYear?: number | null;
}

export interface EntityGraphEdge {
  id: string;
  sourceEntityId: string;
  targetEntityId: string;
  relationshipType: RelationshipType;
  customLabel: string | null;
  isBidirectional: boolean;
}

export interface EntityGraphResponse {
  rootId: string;
  depth?: number;
  familyOnly?: boolean;
  nodes: EntityGraphNode[];
  edges: EntityGraphEdge[];
}

export interface MarkerAppearanceItem {
  id: string;
  label: string | null;
  marker: {
    id: string;
    label: string;
    x: number;
    y: number;
    map: { id: string; name: string };
  };
}

export interface CreateEntityInput {
  entityType: EntityType;
  customTypeName?: string;
  name: string;
  aliases?: string[];
  titles?: string[];
  summary?: string;
  imageFileId?: string | null;
  birthYear?: number | null;
  birthMonth?: number | null;
  birthDay?: number | null;
  deathYear?: number | null;
  deathMonth?: number | null;
  deathDay?: number | null;
  attributes?: Record<string, unknown>;
  tags?: string[];
  visibility?: Visibility;
}

export interface UpdateEntityInput
  extends Partial<Omit<CreateEntityInput, 'entityType' | 'summary' | 'customTypeName'>> {
  version: number;
  summary?: string | null;
  customTypeName?: string | null;
}

export const entitiesApi = {
  list: (
    projectId: string,
    worldId: string,
    query: {
      entityType?: EntityType;
      tag?: string;
      search?: string;
      cursor?: string;
      limit?: number;
    },
  ) =>
    api.get<CursorPage<WorldEntity>>(
      `/projects/${projectId}/worlds/${worldId}/entities`,
      query,
    ),

  get: (projectId: string, worldId: string, entityId: string) =>
    api.get<EntityDetailResponse>(
      `/projects/${projectId}/worlds/${worldId}/entities/${entityId}`,
    ),

  create: (projectId: string, worldId: string, data: CreateEntityInput) =>
    api.post<WorldEntity>(`/projects/${projectId}/worlds/${worldId}/entities`, data),

  update: (projectId: string, worldId: string, entityId: string, data: UpdateEntityInput) =>
    api.patch<EntityDetailResponse>(
      `/projects/${projectId}/worlds/${worldId}/entities/${entityId}`,
      data,
    ),

  remove: (projectId: string, worldId: string, entityId: string) =>
    api.delete<MessageResponse>(
      `/projects/${projectId}/worlds/${worldId}/entities/${entityId}`,
    ),

  createRelationship: (
    projectId: string,
    worldId: string,
    entityId: string,
    data: {
      targetEntityId: string;
      relationshipType: RelationshipType;
      customLabel?: string;
      isBidirectional?: boolean;
      startYear?: number | null;
      endYear?: number | null;
      notes?: string;
      visibility?: Visibility;
    },
  ) =>
    api.post<EntityRelationship>(
      `/projects/${projectId}/worlds/${worldId}/entities/${entityId}/relationships`,
      data,
    ),

  deleteRelationship: (
    projectId: string,
    worldId: string,
    entityId: string,
    relationshipId: string,
  ) =>
    api.delete<MessageResponse>(
      `/projects/${projectId}/worlds/${worldId}/entities/${entityId}/relationships/${relationshipId}`,
    ),

  getGraph: (
    projectId: string,
    worldId: string,
    entityId: string,
    params: { familyOnly: boolean; depth: number },
  ) =>
    api.get<EntityGraphResponse>(
      `/projects/${projectId}/worlds/${worldId}/entities/${entityId}/graph`,
      params,
    ),

  getAppearances: (projectId: string, worldId: string, entityId: string) =>
    api.get<MarkerAppearanceItem[]>(
      `/projects/${projectId}/worlds/${worldId}/markers/appearances`,
      { targetType: 'ENTITY', targetId: entityId },
    ),

  listSchemas: (projectId: string, worldId: string) =>
    api.get<EntityTypeSchema[]>(`/projects/${projectId}/worlds/${worldId}/entity-schemas`),

  upsertSchema: (
    projectId: string,
    worldId: string,
    data: {
      entityType: EntityType;
      customTypeName?: string | null;
      fieldsSchema: SchemaFieldDefinition[];
    },
  ) =>
    api.put<EntityTypeSchema>(`/projects/${projectId}/worlds/${worldId}/entity-schemas`, data),

  uploadImage: (file: File, projectId: string, worldId: string) =>
    api.uploadFile({ file, category: 'ENTITY_IMAGE', projectId, worldId }),
};
