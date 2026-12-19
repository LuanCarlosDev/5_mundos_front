export const queryKeys = {
  me: ['users', 'me'] as const,
  file: (fileId: string) => ['files', fileId] as const,
  projects: ['projects'] as const,
  project: (projectId: string) => ['projects', projectId] as const,
  projectMembers: (projectId: string) => ['projects', projectId, 'members'] as const,
  projectInvites: (projectId: string) => ['projects', projectId, 'invites'] as const,
  worlds: (projectId: string) => ['projects', projectId, 'worlds'] as const,
  world: (projectId: string, worldId: string) => ['projects', projectId, 'worlds', worldId] as const,
  worldOverview: (projectId: string, worldId: string) =>
    ['projects', projectId, 'worlds', worldId, 'overview'] as const,
  eras: (projectId: string, worldId: string) => ['timeline', projectId, worldId, 'eras'] as const,
  events: (projectId: string, worldId: string, filters?: Record<string, unknown>) =>
    ['timeline', projectId, worldId, 'events', filters ?? {}] as const,
  event: (projectId: string, worldId: string, eventId: string) =>
    ['timeline', projectId, worldId, 'events', eventId] as const,
  maps: (projectId: string, worldId: string, parentMarkerId?: string) =>
    ['maps', projectId, worldId, parentMarkerId ?? 'all'] as const,
  map: (projectId: string, worldId: string, mapId: string) =>
    ['maps', projectId, worldId, mapId] as const,
  mapMarkers: (projectId: string, worldId: string, mapId: string, filters?: Record<string, unknown>) =>
    ['markers', projectId, worldId, mapId, filters ?? {}] as const,
  folders: (projectId: string, worldId: string) => ['documents', projectId, worldId, 'folders'] as const,
  documents: (projectId: string, worldId: string, filters?: Record<string, unknown>) =>
    ['documents', projectId, worldId, 'list', filters ?? {}] as const,
  document: (projectId: string, worldId: string, documentId: string) =>
    ['documents', projectId, worldId, documentId] as const,
  documentVersions: (projectId: string, worldId: string, documentId: string) =>
    ['documents', projectId, worldId, documentId, 'versions'] as const,
  entities: (projectId: string, worldId: string, filters?: Record<string, unknown>) =>
    ['entities', projectId, worldId, 'list', filters ?? {}] as const,
  entity: (projectId: string, worldId: string, entityId: string) =>
    ['entities', projectId, worldId, entityId] as const,
  entitySchemas: (projectId: string, worldId: string) =>
    ['entities', projectId, worldId, 'schemas'] as const,
  entityGraph: (projectId: string, worldId: string, entityId: string, familyOnly: boolean, depth: number) =>
    ['entities', projectId, worldId, entityId, 'graph', { familyOnly, depth }] as const,
  search: (projectId: string, params: Record<string, unknown>) => ['search', projectId, params] as const,
  comments: (projectId: string, worldId: string, targetType: string, targetId: string) =>
    ['comments', projectId, worldId, targetType, targetId] as const,
  mentions: (projectId: string) => ['mentions', projectId] as const,
  activity: (projectId: string, worldId?: string) => ['activity', projectId, worldId ?? 'all'] as const,
  trash: (projectId: string, worldId: string) => ['trash', projectId, worldId] as const,
  favorites: (projectId: string, worldId?: string) => ['favorites', projectId, worldId ?? 'all'] as const,
  recents: (projectId: string, worldId?: string) => ['recents', projectId, worldId ?? 'all'] as const,
};
