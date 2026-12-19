import { create } from 'zustand';
import type { PresenceEntry, ProjectRole } from '@/shared/api/types';

interface WorldContextState {
  activeProjectId: string | null;
  activeWorldId: string | null;
  myRole: ProjectRole | null;
  onlineUsers: PresenceEntry[];
  unreadMentionsCount: number;
  setActiveContext: (params: {
    projectId: string | null;
    worldId: string | null;
    myRole?: ProjectRole | null;
  }) => void;
  setOnlineUsers: (users: PresenceEntry[]) => void;
  setUnreadMentionsCount: (count: number) => void;
  incrementUnreadMentions: () => void;
}

export const useWorldStore = create<WorldContextState>((set) => ({
  activeProjectId: null,
  activeWorldId: null,
  myRole: null,
  onlineUsers: [],
  unreadMentionsCount: 0,

  setActiveContext: ({ projectId, worldId, myRole }) =>
    set((state) => ({
      activeProjectId: projectId,
      activeWorldId: worldId,
      myRole: myRole !== undefined ? myRole : state.myRole,
    })),

  setOnlineUsers: (onlineUsers) => set({ onlineUsers }),

  setUnreadMentionsCount: (unreadMentionsCount) => set({ unreadMentionsCount }),

  incrementUnreadMentions: () =>
    set((state) => ({ unreadMentionsCount: state.unreadMentionsCount + 1 })),
}));
