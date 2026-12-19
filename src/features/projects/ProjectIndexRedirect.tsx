import { useQuery } from '@tanstack/react-query';
import { Navigate, useParams } from 'react-router-dom';
import { queryKeys } from '@/shared/api/queryKeys';
import { Card, Skeleton } from '@/shared/ui';
import { projectsApi } from './projects.api';

export function ProjectIndexRedirect() {
  const { projectId } = useParams<{ projectId: string }>();

  const projectQuery = useQuery({
    queryKey: queryKeys.project(projectId ?? ''),
    queryFn: () => projectsApi.get(projectId!),
    enabled: Boolean(projectId),
  });

  if (projectQuery.isLoading) {
    return (
      <Card>
        <Skeleton className="h-6 w-48 mb-3" />
        <Skeleton lines={3} />
      </Card>
    );
  }

  const worlds = projectQuery.data?.worlds ?? [];
  const defaultWorld = worlds.find((w) => w.type === 'UNIVERSE') ?? worlds[0];

  if (projectId && defaultWorld) {
    return <Navigate to={`/projects/${projectId}/worlds/${defaultWorld.id}/overview`} replace />;
  }

  return <Navigate to="/projects" replace />;
}
