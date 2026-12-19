// ============================================================================
// ENUMS (derivados diretamente de 5_mundos/prisma/schema.prisma)
// ============================================================================

export type ProjectRole = 'OWNER' | 'ADMIN' | 'EDITOR' | 'VIEWER' | 'PLAYER';

export type Visibility = 'PRIVATE' | 'TEAM' | 'REVEALED';

export type WorldType = 'PLANET' | 'UNIVERSE';

export type FileCategory =
  | 'AVATAR'
  | 'COVER'
  | 'MAP_IMAGE'
  | 'MAP_TILE'
  | 'ATTACHMENT'
  | 'ENTITY_IMAGE';

export type TimelineEventType =
  | 'WAR'
  | 'FOUNDATION'
  | 'CATACLYSM'
  | 'TREATY'
  | 'BIRTH'
  | 'DEATH'
  | 'CORONATION'
  | 'DISCOVERY'
  | 'MIGRATION'
  | 'RELIGIOUS'
  | 'POLITICAL'
  | 'CUSTOM';

export type TimelineLinkType = 'COSMIC_LINK' | 'CAUSED_BY' | 'FOLLOWED_BY' | 'PART_OF' | 'RELATED';

export type TilesStatus = 'PENDING' | 'PROCESSING' | 'READY' | 'FAILED';

export type MarkerKind = 'PIN' | 'POLYGON' | 'POLYLINE';

export type MarkerTargetType = 'DOCUMENT' | 'ENTITY' | 'TIMELINE_EVENT' | 'MAP' | 'FREE_TEXT';

export type DocumentCategory =
  | 'LORE'
  | 'HISTORY'
  | 'GEOGRAPHY'
  | 'RELIGION'
  | 'MAGIC'
  | 'CULTURE'
  | 'RULES'
  | 'GM_NOTE'
  | 'OTHER';

export type DocumentStatus = 'DRAFT' | 'IN_REVIEW' | 'FINAL';

export type ContentSourceType = 'DOCUMENT' | 'ENTITY' | 'TIMELINE_EVENT';

export type ContentTargetType = 'DOCUMENT' | 'ENTITY' | 'TIMELINE_EVENT' | 'MAP' | 'MARKER';

export type EntityType =
  | 'CHARACTER'
  | 'HOUSE'
  | 'FACTION'
  | 'RACE'
  | 'CREATURE'
  | 'LOCATION'
  | 'ITEM'
  | 'RELIGION'
  | 'DEITY'
  | 'CUSTOM';

export type RelationshipType =
  | 'PARENT'
  | 'CHILD'
  | 'SPOUSE'
  | 'SIBLING'
  | 'ALLY'
  | 'ENEMY'
  | 'MENTOR'
  | 'APPRENTICE'
  | 'MEMBER_OF'
  | 'LEADER_OF'
  | 'VASSAL_OF'
  | 'CREATOR_OF'
  | 'OWNER_OF'
  | 'WORSHIPS'
  | 'CUSTOM';

export type ActivityAction =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'RESTORE'
  | 'INVITE'
  | 'ROLE_CHANGE'
  | 'EXPORT'
  | 'IMPORT';

export type RestorableItemType =
  | 'DOCUMENT'
  | 'FOLDER'
  | 'ENTITY'
  | 'TIMELINE_EVENT'
  | 'TIMELINE_ERA'
  | 'MAP'
  | 'MARKER';

// ============================================================================
// INFRAESTRUTURA DE API
// ============================================================================

export interface ApiErrorPayload {
  statusCode: number;
  error: string;
  message: string | string[];
  code?: string;
  timestamp?: string;
  path?: string;
}

export interface CursorPage<T> {
  data: T[];
  meta: {
    nextCursor: string | null;
    hasMore: boolean;
  };
}

export interface MessageResponse {
  message: string;
}

// ============================================================================
// AUTH E USUÁRIOS
// ============================================================================

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  cursorColor: string;
  emailVerifiedAt: string | null;
  avatarFileId?: string | null;
}

export interface UserProfile extends AuthUser {
  avatarFileId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: AuthUser;
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

// ============================================================================
// ARQUIVOS
// ============================================================================

export interface FileMetadata {
  id: string;
  projectId: string | null;
  worldId: string | null;
  uploadedById: string;
  category: FileCategory;
  originalName: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  width: number | null;
  height: number | null;
  sha256: string;
  createdAt: string;
  downloadUrl: string;
}

// ============================================================================
// PROJETOS, MEMBROS, CONVITES E MUNDOS
// ============================================================================

export interface CalendarMonth {
  name: string;
  days: number;
}

export interface CalendarConfig {
  yearZeroLabel: string;
  beforeZeroSuffix: string;
  afterZeroSuffix: string;
  months: CalendarMonth[];
}

export interface World {
  id: string;
  projectId: string;
  type: WorldType;
  orderIndex: number;
  name: string;
  slug: string;
  description: string | null;
  coverFileId: string | null;
  calendarConfig: CalendarConfig;
  settings: Record<string, unknown>;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectSummary {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  coverFileId: string | null;
  settings: Record<string, unknown>;
  createdById: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  myRole: ProjectRole;
  _count: {
    members: number;
    worlds: number;
  };
}

export interface ProjectDetail {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  coverFileId: string | null;
  settings: Record<string, unknown>;
  createdById: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  myRole: ProjectRole;
  worlds: World[];
  _count?: {
    members: number;
  };
}

export interface ProjectMember {
  id: string;
  projectId: string;
  userId: string;
  role: ProjectRole;
  joinedAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    email: string;
    cursorColor: string;
    avatarFileId: string | null;
  };
}

export interface ProjectInvite {
  id: string;
  projectId: string;
  email: string | null;
  role: ProjectRole;
  maxUses: number;
  usedCount: number;
  expiresAt: string;
  createdAt?: string;
  createdBy?: {
    id: string;
    name: string;
    email: string;
  };
  token?: string;
  inviteUrl?: string;
}

export interface WorldOverview {
  world: World;
  counts: {
    eras: number;
    timelineEvents: number;
    maps: number;
    documents: number;
    characters: number;
    otherEntities: number;
  };
  recent: {
    documents: Array<{
      id: string;
      title: string;
      category: DocumentCategory;
      status: DocumentStatus;
      updatedAt: string;
    }>;
    timelineEvents: Array<{
      id: string;
      title: string;
      startYear: number;
      eventType: TimelineEventType;
      updatedAt: string;
    }>;
  };
}

// ============================================================================
// TIMELINE
// ============================================================================

export interface TimelineEra {
  id: string;
  worldId: string;
  name: string;
  description: string | null;
  startYear: number;
  endYear: number | null;
  color: string;
  sortOrder: number;
  visibility: Visibility;
  createdById: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface TimelineEvent {
  id: string;
  worldId: string;
  eraId: string | null;
  title: string;
  summary: string | null;
  description: Record<string, unknown> | null;
  plainText: string;
  eventType: TimelineEventType;
  importance: number;
  startYear: number;
  startMonth: number | null;
  startDay: number | null;
  endYear: number | null;
  endMonth: number | null;
  endDay: number | null;
  track: string;
  tags: string[];
  visibility: Visibility;
  createdById: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  era?: { id: string; name: string; color: string } | null;
  participants?: Array<{
    id: string;
    entityId: string;
    roleLabel: string | null;
    entity: { id: string; name: string; entityType: EntityType };
  }>;
  locations?: Array<{
    id: string;
    mapId: string;
    markerId: string | null;
  }>;
  outgoingLinks?: Array<{
    id: string;
    linkType: TimelineLinkType;
    targetEvent: { id: string; worldId: string; title: string; startYear: number };
  }>;
  incomingLinks?: Array<{
    id: string;
    linkType: TimelineLinkType;
    sourceEvent: { id: string; worldId: string; title: string; startYear: number };
  }>;
}

// ============================================================================
// MAPAS E MARCADORES
// ============================================================================

export interface MapLayer {
  id: string;
  mapId: string;
  name: string;
  description: string | null;
  color: string;
  isDefaultVisible: boolean;
  sortOrder: number;
  visibility: Visibility;
  createdById: string;
  version: number;
}

export interface WorldMap {
  id: string;
  worldId: string;
  parentMarkerId: string | null;
  name: string;
  description: string | null;
  imageFileId: string;
  thumbnailFileId: string | null;
  width: number;
  height: number;
  tilesStatus: TilesStatus;
  tilesBasePath: string | null;
  minZoom: number;
  maxZoom: number;
  defaultZoom: number;
  visibility: Visibility;
  createdById: string;
  version: number;
  createdAt: string;
  updatedAt: string;
  imageUrl: string;
  thumbnailUrl: string | null;
  parentMarker?: { id: string; label: string; mapId: string } | null;
  layers?: MapLayer[];
  _count?: { markers: number; layers?: number };
}

export interface GeometryPoint {
  x: number;
  y: number;
}

export interface MapMarkerLink {
  id: string;
  worldId: string;
  markerId: string;
  targetType: MarkerTargetType;
  targetId: string | null;
  freeText: string | null;
  label: string | null;
  sortOrder: number;
}

export interface MapMarker {
  id: string;
  worldId: string;
  mapId: string;
  layerId: string | null;
  kind: MarkerKind;
  label: string;
  description: string | null;
  x: number;
  y: number;
  geometry: GeometryPoint[] | null;
  icon: string | null;
  color: string;
  strokeWidth: number | null;
  fillOpacity: number | null;
  minZoom: number | null;
  maxZoom: number | null;
  visibility: Visibility;
  createdById: string;
  version: number;
  layer?: { id: string; name: string; color: string } | null;
  links?: MapMarkerLink[];
  childMaps?: Array<{ id: string; name: string; visibility: Visibility }>;
}

// ============================================================================
// DOCUMENTOS E PASTAS
// ============================================================================

export interface DocumentFolder {
  id: string;
  worldId: string;
  parentId: string | null;
  name: string;
  sortOrder: number;
  visibility: Visibility;
  createdById: string;
  version: number;
}

export interface DocumentSummary {
  id: string;
  worldId: string;
  folderId: string | null;
  title: string;
  slug: string;
  category: DocumentCategory;
  status: DocumentStatus;
  tags: string[];
  visibility: Visibility;
  version: number;
  createdById: string;
  lastEditedById: string | null;
  createdAt: string;
  updatedAt: string;
  folder: { id: string; name: string } | null;
}

export interface BacklinkItem {
  id: string;
  sourceType: ContentSourceType;
  sourceId: string;
  sourceWorldId: string;
  sourceTitle?: string;
  linkText: string | null;
  createdAt: string;
}

export interface DocumentAttachmentItem {
  id: string;
  fileId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  downloadUrl: string;
}

export interface DocumentDetail extends DocumentSummary {
  content: Record<string, unknown>;
  plainText: string;
  attachments: DocumentAttachmentItem[];
  backlinks: BacklinkItem[];
  _count?: { versions: number };
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  versionNumber: number;
  title: string;
  content: Record<string, unknown>;
  summary: string | null;
  createdById: string;
  createdAt: string;
  createdBy?: { id: string; name: string };
}

// ============================================================================
// ENTIDADES E RELACIONAMENTOS
// ============================================================================

export interface SchemaFieldDefinition {
  key: string;
  label: string;
  type: 'string' | 'number' | 'boolean' | 'select' | 'text';
  required?: boolean;
  options?: string[];
}

export interface EntityTypeSchema {
  id: string;
  projectId: string;
  worldId: string | null;
  entityType: EntityType;
  customTypeName: string | null;
  fieldsSchema: SchemaFieldDefinition[];
}

export interface WorldEntity {
  id: string;
  worldId: string;
  entityType: EntityType;
  customTypeName: string | null;
  name: string;
  aliases: string[];
  titles: string[];
  summary: string | null;
  description: Record<string, unknown> | null;
  plainText: string;
  imageFileId: string | null;
  imageUrl?: string | null;
  birthYear: number | null;
  birthMonth: number | null;
  birthDay: number | null;
  deathYear: number | null;
  deathMonth: number | null;
  deathDay: number | null;
  attributes: Record<string, unknown>;
  tags: string[];
  visibility: Visibility;
  createdById: string;
  version: number;
  createdAt: string;
  updatedAt: string;
}

export interface EntityRelationship {
  id: string;
  worldId: string;
  sourceEntityId: string;
  targetEntityId: string;
  relationshipType: RelationshipType;
  customLabel: string | null;
  isBidirectional: boolean;
  startYear: number | null;
  endYear: number | null;
  notes: string | null;
  visibility: Visibility;
  sourceEntity?: { id: string; name: string; entityType: EntityType };
  targetEntity?: { id: string; name: string; entityType: EntityType };
}

// ============================================================================
// BUSCA, COMENTÁRIOS, ATIVIDADE, LIXEIRA, FAVORITOS E PRESENÇA
// ============================================================================

export interface SearchHit {
  type: ContentTargetType;
  id: string;
  worldId: string;
  worldName: string;
  title: string;
  subtitle: string | null;
  snippet: string | null;
  rank: number;
  updatedAt: string;
}

export interface CommentAuthor {
  id: string;
  name: string;
  cursorColor: string;
  avatarFileId?: string | null;
}

export interface CommentItem {
  id: string;
  projectId: string;
  worldId: string;
  targetType: ContentTargetType;
  targetId: string;
  parentCommentId: string | null;
  authorId: string;
  content: string;
  visibility: Visibility;
  resolvedAt: string | null;
  createdAt: string;
  updatedAt: string;
  author: CommentAuthor;
  mentions?: Array<{
    id: string;
    mentionedUserId: string;
    mentionedUser: { id: string; name: string; email: string };
  }>;
  replies?: CommentItem[];
}

export interface CommentMentionNotification {
  id: string;
  commentId: string;
  mentionedUserId: string;
  readAt: string | null;
  createdAt: string;
  comment: {
    id: string;
    worldId: string;
    targetType: ContentTargetType;
    targetId: string;
    content: string;
    createdAt: string;
    author: { id: string; name: string };
  };
}

export interface ActivityLog {
  id: string;
  projectId: string;
  worldId: string | null;
  actorId: string;
  action: ActivityAction;
  targetType: string;
  targetId: string;
  targetTitle: string | null;
  diff: Record<string, unknown> | null;
  createdAt: string;
  actor: { id: string; name: string; email: string; cursorColor: string };
  world: { id: string; name: string; type: WorldType } | null;
}

export interface TrashItem {
  itemType: RestorableItemType;
  id: string;
  title: string;
  deletedAt: string | null;
  deletedById: string | null;
  expiresAt: string | null;
}

export interface UserFavorite {
  id: string;
  userId: string;
  projectId: string;
  worldId: string;
  targetType: ContentTargetType;
  targetId: string;
  createdAt: string;
}

export interface UserRecent {
  id: string;
  userId: string;
  projectId: string;
  worldId: string;
  targetType: ContentTargetType;
  targetId: string;
  accessedAt: string;
}

export interface PresenceEntry {
  userId: string;
  name: string;
  cursorColor: string;
  projectId: string;
  worldId: string | null;
  screen: string;
  updatedAt: string;
}
