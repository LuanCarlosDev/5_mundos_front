import { api } from '@/shared/api/client';
import type {
  ActivityLog,
  CommentItem,
  CommentMentionNotification,
  ContentTargetType,
  CursorPage,
  MessageResponse,
  RestorableItemType,
  TrashItem,
  Visibility,
} from '@/shared/api/types';

export const collaborationApi = {
  listComments: (
    projectId: string,
    worldId: string,
    targetType: ContentTargetType,
    targetId: string,
  ) =>
    api.get<CommentItem[]>(`/projects/${projectId}/worlds/${worldId}/comments`, {
      targetType,
      targetId,
    }),

  createComment: (
    projectId: string,
    worldId: string,
    data: {
      targetType: ContentTargetType;
      targetId: string;
      parentCommentId?: string | null;
      content: string;
      mentionedUserIds?: string[];
      visibility?: Visibility;
    },
  ) => api.post<CommentItem>(`/projects/${projectId}/worlds/${worldId}/comments`, data),

  updateComment: (
    projectId: string,
    worldId: string,
    commentId: string,
    data: { content?: string; resolved?: boolean },
  ) =>
    api.patch<CommentItem>(
      `/projects/${projectId}/worlds/${worldId}/comments/${commentId}`,
      data,
    ),

  deleteComment: (projectId: string, worldId: string, commentId: string) =>
    api.delete<MessageResponse>(`/projects/${projectId}/worlds/${worldId}/comments/${commentId}`),

  listMentions: (projectId: string) =>
    api.get<CommentMentionNotification[]>(`/projects/${projectId}/mentions`),

  markMentionRead: (projectId: string, mentionId: string) =>
    api.patch<MessageResponse>(`/projects/${projectId}/mentions/${mentionId}/read`),

  listActivity: (
    projectId: string,
    query: { worldId?: string; cursor?: string; limit?: number },
  ) => api.get<CursorPage<ActivityLog>>(`/projects/${projectId}/activity`, query),

  getAuditReportText: (projectId: string, worldId?: string) =>
    api.get<{ format: 'text'; generatedAt: string; total: number; report: string }>(
      `/projects/${projectId}/activity/report`,
      { worldId, limit: 200, format: 'text' },
    ),

  listTrash: (projectId: string, worldId: string) =>
    api.get<{ retentionDays: number; items: TrashItem[] }>(
      `/projects/${projectId}/worlds/${worldId}/trash`,
    ),

  restoreTrash: (
    projectId: string,
    worldId: string,
    data: { itemType: RestorableItemType; itemId: string },
  ) =>
    api.post<{ message: string; itemType: RestorableItemType; itemId: string }>(
      `/projects/${projectId}/worlds/${worldId}/trash/restore`,
      data,
    ),

  purgeTrash: (
    projectId: string,
    worldId: string,
    data: { itemType: RestorableItemType; itemId: string },
  ) =>
    api.delete<{ message: string; itemType: RestorableItemType; itemId: string }>(
      `/projects/${projectId}/worlds/${worldId}/trash/${data.itemType}/${data.itemId}`,
    ),

  exportData: (projectId: string, params: { worldId?: string; format: 'json' | 'markdown' }) =>
    api.get<Record<string, unknown>>(`/projects/${projectId}/export`, params),

  importIntoWorld: (projectId: string, worldId: string, payload: Record<string, unknown>) =>
    api.post<Record<string, unknown>>(
      `/projects/${projectId}/worlds/${worldId}/import`,
      payload,
    ),
};
