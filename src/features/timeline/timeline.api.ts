import { api } from '@/shared/api/client';
import type {
  CursorPage,
  MessageResponse,
  TimelineEra,
  TimelineEvent,
  TimelineEventType,
  TimelineLinkType,
  Visibility,
} from '@/shared/api/types';

export interface QueryEventsParams {
  cursor?: string;
  limit?: number;
  fromYear?: number;
  toYear?: number;
  eventType?: TimelineEventType;
  eraId?: string;
  tag?: string;
  entityId?: string;
  track?: string;
  minImportance?: number;
  includeUniverseEvents?: boolean;
}

export interface QueryEventsResponse extends CursorPage<TimelineEvent> {
  universeEvents?: TimelineEvent[];
}

export interface CreateEraInput {
  name: string;
  description?: string;
  startYear: number;
  endYear?: number | null;
  color?: string;
  sortOrder?: number;
  visibility?: Visibility;
}

export interface UpdateEraInput extends Partial<Omit<CreateEraInput, 'description'>> {
  version: number;
  description?: string | null;
}

export interface CreateEventInput {
  title: string;
  summary?: string;
  eraId?: string | null;
  eventType?: TimelineEventType;
  importance?: number;
  startYear: number;
  startMonth?: number | null;
  startDay?: number | null;
  endYear?: number | null;
  endMonth?: number | null;
  endDay?: number | null;
  track?: string;
  tags?: string[];
  visibility?: Visibility;
  participants?: Array<{ entityId: string; roleLabel?: string }>;
}

export interface UpdateEventInput extends Partial<Omit<CreateEventInput, 'summary'>> {
  version: number;
  summary?: string | null;
}

export const timelineApi = {
  listEras: (projectId: string, worldId: string) =>
    api.get<TimelineEra[]>(`/projects/${projectId}/worlds/${worldId}/timeline/eras`),

  createEra: (projectId: string, worldId: string, data: CreateEraInput) =>
    api.post<TimelineEra>(`/projects/${projectId}/worlds/${worldId}/timeline/eras`, data),

  updateEra: (projectId: string, worldId: string, eraId: string, data: UpdateEraInput) =>
    api.patch<TimelineEra>(
      `/projects/${projectId}/worlds/${worldId}/timeline/eras/${eraId}`,
      data,
    ),

  deleteEra: (projectId: string, worldId: string, eraId: string) =>
    api.delete<MessageResponse>(
      `/projects/${projectId}/worlds/${worldId}/timeline/eras/${eraId}`,
    ),

  queryEvents: (projectId: string, worldId: string, params: QueryEventsParams) =>
    api.get<QueryEventsResponse>(
      `/projects/${projectId}/worlds/${worldId}/timeline/events`,
      params as Record<string, string | number | boolean | undefined>,
    ),

  getEvent: (projectId: string, worldId: string, eventId: string) =>
    api.get<TimelineEvent>(
      `/projects/${projectId}/worlds/${worldId}/timeline/events/${eventId}`,
    ),

  createEvent: (projectId: string, worldId: string, data: CreateEventInput) =>
    api.post<TimelineEvent>(`/projects/${projectId}/worlds/${worldId}/timeline/events`, data),

  updateEvent: (projectId: string, worldId: string, eventId: string, data: UpdateEventInput) =>
    api.patch<TimelineEvent>(
      `/projects/${projectId}/worlds/${worldId}/timeline/events/${eventId}`,
      data,
    ),

  deleteEvent: (projectId: string, worldId: string, eventId: string) =>
    api.delete<MessageResponse>(
      `/projects/${projectId}/worlds/${worldId}/timeline/events/${eventId}`,
    ),

  addEventLink: (
    projectId: string,
    worldId: string,
    eventId: string,
    data: { targetEventId: string; linkType?: TimelineLinkType },
  ) =>
    api.post(
      `/projects/${projectId}/worlds/${worldId}/timeline/events/${eventId}/links`,
      data,
    ),

  removeEventLink: (projectId: string, worldId: string, eventId: string, linkId: string) =>
    api.delete<MessageResponse>(
      `/projects/${projectId}/worlds/${worldId}/timeline/events/${eventId}/links/${linkId}`,
    ),
};
