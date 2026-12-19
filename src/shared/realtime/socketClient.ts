import { io, type Socket } from 'socket.io-client';
import { env } from '@/shared/api/env';
import type { PresenceEntry } from '@/shared/api/types';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify } from '@/shared/stores/ui.store';
import { useWorldStore } from '@/shared/stores/world.store';

let socketInstance: Socket | null = null;

export function getRealtimeSocket(): Socket | null {
  return socketInstance;
}

export function connectRealtimeSocket(): Socket | null {
  const token = useAuthStore.getState().accessToken;
  if (!token) return null;

  if (socketInstance?.connected) {
    return socketInstance;
  }

  if (socketInstance) {
    socketInstance.auth = { token };
    socketInstance.connect();
    return socketInstance;
  }

  socketInstance = io(`${env.wsUrl}/realtime`, {
    auth: { token },
    transports: ['websocket', 'polling'],
    autoConnect: true,
    reconnection: true,
    reconnectionAttempts: 10,
    reconnectionDelay: 1500,
  });

  socketInstance.on('presence:updated', (payload: { projectId: string; users: PresenceEntry[] }) => {
    const activeProjectId = useWorldStore.getState().activeProjectId;
    if (activeProjectId === payload.projectId) {
      useWorldStore.getState().setOnlineUsers(payload.users);
    }
  });

  socketInstance.on(
    'mention:created',
    (payload: { authorName: string; preview: string; projectId: string }) => {
      useWorldStore.getState().incrementUnreadMentions();
      notify({
        variant: 'info',
        title: `${payload.authorName} mencionou você`,
        description: payload.preview,
      });
    },
  );

  return socketInstance;
}

export function disconnectRealtimeSocket(): void {
  if (socketInstance) {
    socketInstance.removeAllListeners();
    socketInstance.disconnect();
    socketInstance = null;
  }
  useWorldStore.getState().setOnlineUsers([]);
}

export function joinProjectRoom(projectId: string, screen = 'project'): void {
  const socket = connectRealtimeSocket();
  socket?.emit('project:join', { projectId, screen });
}

export function joinWorldRoom(projectId: string, worldId: string, screen = 'world'): void {
  const socket = connectRealtimeSocket();
  socket?.emit('world:join', { projectId, worldId, screen });
}

export function emitPresenceScreen(projectId: string, worldId: string | null, screen: string): void {
  socketInstance?.emit('presence:update', { projectId, worldId, screen });
}
