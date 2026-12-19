import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { GuestOnlyRoute, ProtectedRoute } from './guards/RouteGuards';
import { AuthLayout } from './layouts/AuthLayout';
import { ProjectShellLayout } from './layouts/ProjectShellLayout';
import { Card, Skeleton } from '@/shared/ui';

const ComponentsShowcasePage = lazy(() =>
  import('@/shared/ui/ComponentsShowcasePage').then((m) => ({ default: m.ComponentsShowcasePage })),
);
const LoginPage = lazy(() =>
  import('@/features/auth/LoginPage').then((m) => ({ default: m.LoginPage })),
);
const RegisterPage = lazy(() =>
  import('@/features/auth/RegisterPage').then((m) => ({ default: m.RegisterPage })),
);
const ForgotPasswordPage = lazy(() =>
  import('@/features/auth/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })),
);
const ResetPasswordPage = lazy(() =>
  import('@/features/auth/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage })),
);
const VerifyEmailPage = lazy(() =>
  import('@/features/auth/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage })),
);
const ProfilePage = lazy(() =>
  import('@/features/profile/ProfilePage').then((m) => ({ default: m.ProfilePage })),
);
const ProjectsListPage = lazy(() =>
  import('@/features/projects/ProjectsListPage').then((m) => ({ default: m.ProjectsListPage })),
);
const AcceptInvitePage = lazy(() =>
  import('@/features/projects/AcceptInvitePage').then((m) => ({ default: m.AcceptInvitePage })),
);
const ProjectIndexRedirect = lazy(() =>
  import('@/features/projects/ProjectIndexRedirect').then((m) => ({
    default: m.ProjectIndexRedirect,
  })),
);
const ProjectMembersPage = lazy(() =>
  import('@/features/projects/ProjectMembersPage').then((m) => ({
    default: m.ProjectMembersPage,
  })),
);
const ProjectSettingsPage = lazy(() =>
  import('@/features/projects/ProjectSettingsPage').then((m) => ({
    default: m.ProjectSettingsPage,
  })),
);
const WorldOverviewPage = lazy(() =>
  import('@/features/worlds/WorldOverviewPage').then((m) => ({
    default: m.WorldOverviewPage,
  })),
);
const EntitiesListPage = lazy(() =>
  import('@/features/entities/EntitiesListPage').then((m) => ({
    default: m.EntitiesListPage,
  })),
);
const EntityDetailPage = lazy(() =>
  import('@/features/entities/EntityDetailPage').then((m) => ({
    default: m.EntityDetailPage,
  })),
);
const TimelinePage = lazy(() =>
  import('@/features/timeline/TimelinePage').then((m) => ({
    default: m.TimelinePage,
  })),
);
const MapsPage = lazy(() =>
  import('@/features/maps/MapsPage').then((m) => ({
    default: m.MapsPage,
  })),
);
const DocumentsPage = lazy(() =>
  import('@/features/documents/DocumentsPage').then((m) => ({
    default: m.DocumentsPage,
  })),
);
const SearchPage = lazy(() =>
  import('@/features/search/SearchPage').then((m) => ({
    default: m.SearchPage,
  })),
);
const ActivityPage = lazy(() =>
  import('@/features/collaboration/ActivityPage').then((m) => ({
    default: m.ActivityPage,
  })),
);
const TrashPage = lazy(() =>
  import('@/features/collaboration/TrashPage').then((m) => ({
    default: m.TrashPage,
  })),
);

function RouteFallback() {
  return (
    <div className="min-h-screen bg-canvas p-8 flex items-center justify-center">
      <div className="w-full max-w-md">
        <Card>
          <Skeleton className="h-6 w-1/2 mb-4" />
          <Skeleton lines={3} />
        </Card>
      </div>
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/design-system" element={<ComponentsShowcasePage />} />

          {/* Rotas públicas de autenticação */}
          <Route element={<GuestOnlyRoute />}>
            <Route element={<AuthLayout />}>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
            </Route>
          </Route>

          {/* Verificação de e-mail acessível autenticado ou não */}
          <Route element={<AuthLayout />}>
            <Route path="/verify-email" element={<VerifyEmailPage />} />
          </Route>

          {/* Rotas protegidas */}
          <Route element={<ProtectedRoute />}>
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="/projects" element={<ProjectsListPage />} />
            <Route path="/invites/accept" element={<AcceptInvitePage />} />

            <Route path="/projects/:projectId" element={<ProjectShellLayout />}>
              <Route index element={<ProjectIndexRedirect />} />
              <Route path="members" element={<ProjectMembersPage />} />
              <Route path="settings" element={<ProjectSettingsPage />} />
              <Route path="search" element={<SearchPage />} />
              <Route path="activity" element={<ActivityPage />} />
              <Route path="worlds/:worldId/overview" element={<WorldOverviewPage />} />
              <Route path="worlds/:worldId/timeline" element={<TimelinePage />} />
              <Route path="worlds/:worldId/maps" element={<MapsPage />} />
              <Route path="worlds/:worldId/documents" element={<DocumentsPage />} />
              <Route
                path="worlds/:worldId/characters"
                element={<EntitiesListPage mode="characters" />}
              />
              <Route
                path="worlds/:worldId/entities"
                element={<EntitiesListPage mode="all" />}
              />
              <Route path="worlds/:worldId/entities/:entityId" element={<EntityDetailPage />} />
              <Route path="worlds/:worldId/trash" element={<TrashPage />} />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/projects" replace />} />
          <Route path="*" element={<Navigate to="/projects" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
