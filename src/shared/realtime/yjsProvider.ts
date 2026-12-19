import * as Y from 'yjs';
import { WebsocketProvider } from 'y-websocket';
import { env } from '@/shared/api/env';
import { useAuthStore } from '@/shared/stores/auth.store';

export interface YjsDocumentSession {
  ydoc: Y.Doc;
  provider: WebsocketProvider;
  destroy: () => void;
}

/**
 * Cria uma sessão colaborativa Yjs conectada exatamente ao endpoint do backend:
 * ws(s)://<host>/yjs/:documentId?token=<accessToken>
 */
export function createYjsDocumentSession(documentId: string): YjsDocumentSession {
  const ydoc = new Y.Doc();
  const token = useAuthStore.getState().accessToken ?? '';
  const wsBase = env.wsUrl.replace(/^http/i, 'ws');

  const provider = new WebsocketProvider(`${wsBase}/yjs`, documentId, ydoc, {
    params: { token },
  });

  return {
    ydoc,
    provider,
    destroy: () => {
      provider.disconnect();
      provider.destroy();
      ydoc.destroy();
    },
  };
}
