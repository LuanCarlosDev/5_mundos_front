import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Bell,
  BookOpen,
  Clock,
  Compass,
  FolderKanban,
  Globe,
  History,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Orbit,
  Search,
  Settings,
  Shield,
  Sparkles,
  Star,
  Trash2,
  User,
  Users,
  X,
} from 'lucide-react';
import { Link, NavLink, Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { authApi } from '@/features/auth/auth.api';
import { ptBR } from '@/i18n/pt-BR';
import { api } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import type {
  CommentMentionNotification,
  ProjectDetail,
  UserFavorite,
  UserRecent,
} from '@/shared/api/types';
import { canManageProject, getWorldColorVar } from '@/shared/permissions/permissions';
import {
  disconnectRealtimeSocket,
  joinProjectRoom,
  joinWorldRoom,
} from '@/shared/realtime/socketClient';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify, useUiStore } from '@/shared/stores/ui.store';
import { useWorldStore } from '@/shared/stores/world.store';
import { Avatar, Badge, BrandSeal, Button, Skeleton, ThemeToggle, Tooltip } from '@/shared/ui';

export function ProjectShellLayout() {
  const { projectId, worldId } = useParams<{ projectId: string; worldId?: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clearSession = useAuthStore((s) => s.clearSession);

  const sidebarOpen = useUiStore((s) => s.sidebarOpen);
  const setSidebarOpen = useUiStore((s) => s.setSidebarOpen);

  const onlineUsers = useWorldStore((s) => s.onlineUsers);
  const unreadMentionsCount = useWorldStore((s) => s.unreadMentionsCount);
  const setActiveContext = useWorldStore((s) => s.setActiveContext);
  const setUnreadMentionsCount = useWorldStore((s) => s.setUnreadMentionsCount);

  const [quickSearch, setQuickSearch] = useState('');

  const projectQuery = useQuery({
    queryKey: queryKeys.project(projectId ?? ''),
    queryFn: () => api.get<ProjectDetail>(`/projects/${projectId}`),
    enabled: Boolean(projectId),
  });

  const mentionsQuery = useQuery({
    queryKey: queryKeys.mentions(projectId ?? ''),
    queryFn: () => api.get<CommentMentionNotification[]>(`/projects/${projectId}/mentions`),
    enabled: Boolean(projectId),
  });

  const favoritesQuery = useQuery({
    queryKey: queryKeys.favorites(projectId ?? '', worldId),
    queryFn: () => api.get<UserFavorite[]>(`/projects/${projectId}/favorites`, { worldId }),
    enabled: Boolean(projectId),
  });

  const recentsQuery = useQuery({
    queryKey: queryKeys.recents(projectId ?? '', worldId),
    queryFn: () => api.get<UserRecent[]>(`/projects/${projectId}/recents`, { worldId }),
    enabled: Boolean(projectId),
  });

  const project = projectQuery.data;
  const worlds = project?.worlds ?? [];
  const activeWorld = worlds.find((w) => w.id === worldId) ?? worlds[0] ?? null;
  const universeWorld = worlds.find((w) => w.type === 'UNIVERSE');
  const planetWorlds = worlds.filter((w) => w.type === 'PLANET');

  useEffect(() => {
    if (!projectId) return;
    setActiveContext({
      projectId,
      worldId: activeWorld?.id ?? null,
      myRole: project?.myRole ?? null,
    });
  }, [projectId, activeWorld?.id, project?.myRole, setActiveContext]);

  useEffect(() => {
    if (mentionsQuery.data) {
      const unread = mentionsQuery.data.filter((m) => !m.readAt).length;
      setUnreadMentionsCount(unread);
    }
  }, [mentionsQuery.data, setUnreadMentionsCount]);

  useEffect(() => {
    if (!projectId) return;
    if (worldId) {
      joinWorldRoom(projectId, worldId, location.pathname);
    } else {
      joinProjectRoom(projectId, location.pathname);
    }
  }, [projectId, worldId, location.pathname]);

  const handleLogout = async () => {
    try {
      if (refreshToken) {
        await authApi.logout(refreshToken);
      }
    } catch {
      // Limpa sessão local mesmo em falha de rede
    } finally {
      disconnectRealtimeSocket();
      clearSession(false);
      notify({ variant: 'info', title: 'Sessão encerrada.' });
      navigate('/login', { replace: true });
    }
  };

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    if (!projectId || !quickSearch.trim()) return;
    const params = new URLSearchParams({ q: quickSearch.trim() });
    if (activeWorld) params.set('worldId', activeWorld.id);
    navigate(`/projects/${projectId}/search?${params.toString()}`);
  };

  const worldBase = projectId && activeWorld ? `/projects/${projectId}/worlds/${activeWorld.id}` : '';
  const worldAccent = activeWorld ? getWorldColorVar(activeWorld.orderIndex) : 'var(--accent-primary)';

  const worldNavItems = activeWorld
    ? [
        { to: `${worldBase}/overview`, label: ptBR.nav.overview, icon: LayoutDashboard },
        { to: `${worldBase}/timeline`, label: ptBR.nav.timeline, icon: History },
        { to: `${worldBase}/maps`, label: ptBR.nav.maps, icon: MapIcon },
        { to: `${worldBase}/documents`, label: ptBR.nav.documents, icon: BookOpen },
        { to: `${worldBase}/characters`, label: ptBR.nav.characters, icon: User },
        { to: `${worldBase}/entities`, label: ptBR.nav.entities, icon: Sparkles },
        { to: `${worldBase}/trash`, label: ptBR.nav.trash, icon: Trash2 },
      ]
    : [];

  return (
    <div className="min-h-screen bg-canvas text-ink-primary flex">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'w-72 translate-x-0' : 'w-0 -translate-x-full lg:w-0'
        } fixed lg:sticky top-0 left-0 z-40 h-screen bg-surface border-r-2 border-line flex flex-col transition-all overflow-hidden shrink-0`}
      >
        <div className="p-4 border-b border-line flex items-center justify-between gap-2">
          <Link to="/projects" className="flex items-center gap-2.5 min-w-0">
            <BrandSeal size={28} className="text-ink-primary shrink-0" />
            <div className="min-w-0">
              <p className="font-display font-bold text-sm truncate">
                {project?.name ?? ptBR.app.name}
              </p>
              <p className="text-[11px] uppercase tracking-[0.08em] text-ink-secondary font-semibold truncate">
                {project ? ptBR.roles[project.myRole] : ptBR.nav.projects}
              </p>
            </div>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            aria-label="Recolher barra lateral"
            className="p-1.5 text-ink-secondary hover:text-ink-primary lg:hidden"
          >
            <X className="h-4 w-4" strokeWidth={1.75} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-3 flex flex-col gap-5">
          {/* Seletor dos 6 Mundos */}
          <div>
            <p className="section-label text-[11px] px-2 mb-2">{ptBR.nav.worlds}</p>
            {projectQuery.isLoading ? (
              <div className="px-2">
                <Skeleton lines={6} />
              </div>
            ) : (
              <div className="flex flex-col gap-1">
                {universeWorld && (
                  <Link
                    to={`/projects/${projectId}/worlds/${universeWorld.id}/overview`}
                    className={`flex items-center gap-2.5 px-2.5 py-2 text-sm border transition-colors ${
                      activeWorld?.id === universeWorld.id
                        ? 'bg-elevated border-accent-primary text-ink-primary font-semibold'
                        : 'border-transparent hover:bg-[var(--bg-hover)] text-ink-secondary hover:text-ink-primary'
                    }`}
                  >
                    <Orbit
                      className="h-4 w-4 shrink-0"
                      style={{ color: getWorldColorVar(universeWorld.orderIndex) }}
                      strokeWidth={1.75}
                    />
                    <span className="truncate flex-1">{universeWorld.name}</span>
                    <span className="text-[10px] uppercase tracking-wider text-accent-primary font-semibold">
                      Global
                    </span>
                  </Link>
                )}

                <div className="my-1 border-t border-line-subtle" />

                {planetWorlds.map((planet) => {
                  const isActive = activeWorld?.id === planet.id;
                  const accent = getWorldColorVar(planet.orderIndex);
                  return (
                    <Link
                      key={planet.id}
                      to={`/projects/${projectId}/worlds/${planet.id}/overview`}
                      className={`flex items-center gap-2.5 px-2.5 py-2 text-sm border transition-colors ${
                        isActive
                          ? 'bg-elevated text-ink-primary font-semibold'
                          : 'border-transparent hover:bg-[var(--bg-hover)] text-ink-secondary hover:text-ink-primary'
                      }`}
                      style={isActive ? { borderColor: accent, borderLeftWidth: '3px' } : undefined}
                    >
                      <Globe className="h-4 w-4 shrink-0" style={{ color: accent }} strokeWidth={1.75} />
                      <span className="truncate flex-1">{planet.name}</span>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Navegação do Mundo Ativo */}
          {activeWorld && (
            <div>
              <p className="section-label text-[11px] px-2 mb-2">
                Acervo — {activeWorld.name}
              </p>
              <nav className="flex flex-col gap-0.5" aria-label="Navegação do mundo">
                {worldNavItems.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    className={({ isActive }) =>
                      `flex items-center gap-2.5 px-2.5 py-2 text-sm border transition-colors ${
                        isActive
                          ? 'bg-elevated border-line text-accent-primary font-semibold'
                          : 'border-transparent text-ink-secondary hover:text-ink-primary hover:bg-[var(--bg-hover)]'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                    <span>{label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
          )}

          {/* Navegação do Projeto */}
          <div>
            <p className="section-label text-[11px] px-2 mb-2">Projeto</p>
            <nav className="flex flex-col gap-0.5" aria-label="Navegação do projeto">
              <NavLink
                to={`/projects/${projectId}/search`}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-2.5 py-2 text-sm border ${
                    isActive
                      ? 'bg-elevated border-line text-accent-primary font-semibold'
                      : 'border-transparent text-ink-secondary hover:text-ink-primary hover:bg-[var(--bg-hover)]'
                  }`
                }
              >
                <Search className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{ptBR.nav.search}</span>
              </NavLink>
              <NavLink
                to={`/projects/${projectId}/activity`}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-2.5 py-2 text-sm border ${
                    isActive
                      ? 'bg-elevated border-line text-accent-primary font-semibold'
                      : 'border-transparent text-ink-secondary hover:text-ink-primary hover:bg-[var(--bg-hover)]'
                  }`
                }
              >
                <Activity className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{ptBR.nav.activity}</span>
              </NavLink>
              <NavLink
                to={`/projects/${projectId}/members`}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-2.5 py-2 text-sm border ${
                    isActive
                      ? 'bg-elevated border-line text-accent-primary font-semibold'
                      : 'border-transparent text-ink-secondary hover:text-ink-primary hover:bg-[var(--bg-hover)]'
                  }`
                }
              >
                <Users className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span>{ptBR.nav.members}</span>
              </NavLink>
              {canManageProject(project?.myRole) && (
                <NavLink
                  to={`/projects/${projectId}/settings`}
                  className={({ isActive }) =>
                    `flex items-center gap-2.5 px-2.5 py-2 text-sm border ${
                      isActive
                        ? 'bg-elevated border-line text-accent-primary font-semibold'
                        : 'border-transparent text-ink-secondary hover:text-ink-primary hover:bg-[var(--bg-hover)]'
                    }`
                  }
                >
                  <Settings className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                  <span>{ptBR.nav.settings}</span>
                </NavLink>
              )}
            </nav>
          </div>

          {/* Favoritos e Recentes (contagens reais da API) */}
          <div className="border-t border-line-subtle pt-3 flex flex-col gap-2 text-xs text-ink-secondary px-2">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 uppercase font-semibold tracking-wider">
                <Star className="h-3.5 w-3.5 text-accent-primary" strokeWidth={1.75} />
                {ptBR.nav.favorites}
              </span>
              <span>{favoritesQuery.data?.length ?? 0}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 uppercase font-semibold tracking-wider">
                <Clock className="h-3.5 w-3.5 text-ink-secondary" strokeWidth={1.75} />
                {ptBR.nav.recents}
              </span>
              <span>{recentsQuery.data?.length ?? 0}</span>
            </div>
          </div>
        </div>

        <div className="p-3 border-t border-line bg-elevated flex items-center justify-between gap-2">
          <Link to="/projects" className="text-xs font-semibold uppercase tracking-wider text-ink-secondary hover:text-accent-primary inline-flex items-center gap-1.5">
            <FolderKanban className="h-3.5 w-3.5" strokeWidth={1.75} />
            Trocar Projeto
          </Link>
          <Link to="/design-system" className="text-xs text-ink-secondary hover:text-accent-primary">
            UI
          </Link>
        </div>
      </aside>

      {/* Área Principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Faixa de cor do mundo ativo */}
        <div className="h-1 w-full" style={{ backgroundColor: worldAccent }} />

        <header className="sticky top-0 z-30 border-b-2 border-line bg-surface px-4 py-2.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(!sidebarOpen)}
              aria-label="Alternar barra lateral"
              className="p-2 border border-line bg-elevated hover:border-accent-primary"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} />
            </button>

            {activeWorld && (
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-3 w-3 shrink-0 border border-line"
                  style={{ backgroundColor: worldAccent }}
                  aria-hidden="true"
                />
                <span className="font-display font-bold text-sm sm:text-base truncate">
                  {activeWorld.name}
                </span>
                <Badge variant="neutral" className="hidden md:inline-flex">
                  {ptBR.worldTypes[activeWorld.type]}
                </Badge>
              </div>
            )}
          </div>

          {/* Busca global */}
          <form onSubmit={handleQuickSearch} className="hidden md:flex items-center flex-1 max-w-md mx-2">
            <div className="relative w-full">
              <Search
                className="h-4 w-4 text-ink-secondary absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                strokeWidth={1.75}
              />
              <input
                type="search"
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Buscar no projeto..."
                aria-label="Busca global no projeto"
                className="w-full h-9 pl-9 pr-3 bg-elevated text-sm text-ink-primary border border-line placeholder:text-ink-muted focus:border-accent-primary focus:outline-none"
              />
            </div>
          </form>

          {/* Presença Online + Notificações + Tema + Usuário */}
          <div className="flex items-center gap-2 shrink-0">
            {onlineUsers.length > 0 && (
              <Tooltip
                content={`${ptBR.nav.onlineNow}: ${onlineUsers.map((u) => u.name).join(', ')}`}
              >
                <div className="hidden sm:flex items-center gap-1 pr-2 border-r border-line-subtle">
                  {onlineUsers.slice(0, 4).map((online) => (
                    <Avatar
                      key={online.userId}
                      name={online.name}
                      color={online.cursorColor}
                      size="sm"
                    />
                  ))}
                  {onlineUsers.length > 4 && (
                    <Badge variant="neutral">+{onlineUsers.length - 4}</Badge>
                  )}
                </div>
              </Tooltip>
            )}

            <Link
              to={`/projects/${projectId}/activity`}
              aria-label="Notificações e menções"
              className="relative p-2 border border-line bg-elevated hover:border-accent-primary"
            >
              <Bell className="h-4 w-4" strokeWidth={1.75} />
              {unreadMentionsCount > 0 && (
                <span className="absolute -top-1 -right-1 px-1 min-w-[16px] h-4 bg-accent-secondary text-accent-secondary-fg text-[10px] font-bold flex items-center justify-center">
                  {unreadMentionsCount}
                </span>
              )}
            </Link>

            <ThemeToggle showLabel={false} />

            {user && (
              <Link to="/profile" aria-label={ptBR.nav.profile} className="flex items-center gap-2">
                <Avatar name={user.name} color={user.cursorColor} size="sm" />
              </Link>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={handleLogout}
              aria-label={ptBR.nav.logout}
              leftIcon={<LogOut className="h-4 w-4" strokeWidth={1.75} />}
              className="hidden sm:inline-flex"
            >
              {ptBR.nav.logout}
            </Button>
          </div>
        </header>

        <main className="flex-1 p-5 sm:p-6 max-w-[1600px] w-full mx-auto">
          {projectQuery.isError ? (
            <div className="p-6 border-2 border-status-danger bg-status-danger-bg text-status-danger flex flex-col gap-3 max-w-lg">
              <div className="flex items-center gap-2 font-semibold">
                <Shield className="h-5 w-5" strokeWidth={1.75} />
                <span>Não foi possível carregar o projeto.</span>
              </div>
              <p className="text-sm">
                Verifique se você possui permissão de acesso ou se o servidor está ativo.
              </p>
              <div className="flex gap-2">
                <Button variant="outline" size="sm" onClick={() => void projectQuery.refetch()}>
                  {ptBR.common.retry}
                </Button>
                <Link to="/projects">
                  <Button variant="primary" size="sm" leftIcon={<Compass className="h-4 w-4" />}>
                    Voltar para Projetos
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <Outlet />
          )}
        </main>
      </div>
    </div>
  );
}
