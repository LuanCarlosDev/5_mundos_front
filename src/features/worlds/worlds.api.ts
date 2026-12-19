import { api } from '@/shared/api/client';
import type { WorldOverview } from '@/shared/api/types';

export const worldsApi = {
  getOverview: (projectId: string, worldId: string) =>
    api.get<WorldOverview>(`/projects/${projectId}/worlds/${worldId}/overview`),
};
