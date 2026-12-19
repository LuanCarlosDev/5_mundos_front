import { api } from '@/shared/api/client';
import type {
  CalendarConfig,
  MessageResponse,
  ProjectDetail,
  ProjectInvite,
  ProjectMember,
  ProjectRole,
  ProjectSummary,
  World,
} from '@/shared/api/types';

export interface CreateProjectInput {
  name: string;
  description?: string;
  universeName?: string;
  planetNames?: [string, string, string, string, string];
}

export interface UpdateProjectInput {
  version: number;
  name?: string;
  description?: string | null;
  coverFileId?: string | null;
  settings?: Record<string, unknown>;
}

export interface CreateInviteInput {
  email?: string;
  role: Exclude<ProjectRole, 'OWNER'>;
  maxUses?: number;
  expiresInHours?: number;
}

export interface UpdateWorldInput {
  version: number;
  name?: string;
  description?: string | null;
  coverFileId?: string | null;
  calendarConfig?: CalendarConfig;
  settings?: Record<string, unknown>;
}

export const projectsApi = {
  list: () => api.get<ProjectSummary[]>('/projects'),

  get: (projectId: string) => api.get<ProjectDetail>(`/projects/${projectId}`),

  create: (data: CreateProjectInput) => api.post<ProjectDetail>('/projects', data),

  update: (projectId: string, data: UpdateProjectInput) =>
    api.patch<ProjectDetail>(`/projects/${projectId}`, data),

  remove: (projectId: string) => api.delete<MessageResponse>(`/projects/${projectId}`),

  listMembers: (projectId: string) =>
    api.get<ProjectMember[]>(`/projects/${projectId}/members`),

  updateMemberRole: (projectId: string, userId: string, role: ProjectRole) =>
    api.patch<ProjectMember>(`/projects/${projectId}/members/${userId}`, { role }),

  removeMember: (projectId: string, userId: string) =>
    api.delete<MessageResponse>(`/projects/${projectId}/members/${userId}`),

  listInvites: (projectId: string) =>
    api.get<ProjectInvite[]>(`/projects/${projectId}/invites`),

  createInvite: (projectId: string, data: CreateInviteInput) =>
    api.post<ProjectInvite>(`/projects/${projectId}/invites`, data),

  revokeInvite: (projectId: string, inviteId: string) =>
    api.delete<MessageResponse>(`/projects/${projectId}/invites/${inviteId}`),

  acceptInvite: (token: string) =>
    api.post<ProjectMember & { project: { id: string; name: string; slug: string } }>(
      '/projects/invites/accept',
      { token },
    ),

  listWorlds: (projectId: string) => api.get<World[]>(`/projects/${projectId}/worlds`),

  getWorld: (projectId: string, worldId: string) =>
    api.get<World>(`/projects/${projectId}/worlds/${worldId}`),

  updateWorld: (projectId: string, worldId: string, data: UpdateWorldInput) =>
    api.patch<World>(`/projects/${projectId}/worlds/${worldId}`, data),
};
