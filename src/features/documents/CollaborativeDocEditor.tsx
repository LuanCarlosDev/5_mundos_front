import { useEffect, useMemo, useState } from 'react';
import Collaboration from '@tiptap/extension-collaboration';
import CollaborationCursor from '@tiptap/extension-collaboration-cursor';
import Placeholder from '@tiptap/extension-placeholder';
import StarterKit from '@tiptap/starter-kit';
import { EditorContent, useEditor } from '@tiptap/react';
import { useQuery } from '@tanstack/react-query';
import {
  Bold,
  Code,
  Heading1,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Quote,
  Save,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { createYjsDocumentSession } from '@/shared/realtime/yjsProvider';
import { useAuthStore } from '@/shared/stores/auth.store';
import { Badge, Button, Input, Modal } from '@/shared/ui';
import { documentsApi } from './documents.api';
import { WikiLinkExtension } from './wikiLinkExtension';

interface CollaborativeDocEditorProps {
  projectId: string;
  documentId: string;
  initialContent: Record<string, unknown>;
  canEdit: boolean;
  saving: boolean;
  onSaveJson: (json: Record<string, unknown>, createSnapshot?: boolean) => void;
}

export function CollaborativeDocEditor({
  projectId,
  documentId,
  initialContent,
  canEdit,
  saving,
  onSaveJson,
}: CollaborativeDocEditorProps) {
  const user = useAuthStore((s) => s.user);
  const [wsStatus, setWsStatus] = useState<'connecting' | 'connected' | 'disconnected'>(
    'connecting',
  );
  const [peers, setPeers] = useState<Array<{ name: string; color: string }>>([]);
  const [wikiModalOpen, setWikiModalOpen] = useState(false);
  const [wikiQuery, setWikiQuery] = useState('');

  const session = useMemo(() => createYjsDocumentSession(documentId), [documentId]);

  useEffect(() => {
    const onStatus = (event: { status: 'connecting' | 'connected' | 'disconnected' }) => {
      setWsStatus(event.status);
    };
    const updatePeers = () => {
      const states = Array.from(session.provider.awareness.getStates().values());
      const list = states
        .map((st) => st.user as { name?: string; color?: string } | undefined)
        .filter((u): u is { name: string; color: string } => Boolean(u?.name));
      setPeers(list);
    };

    session.provider.on('status', onStatus);
    session.provider.awareness.on('change', updatePeers);
    updatePeers();

    return () => {
      session.provider.off('status', onStatus);
      session.provider.awareness.off('change', updatePeers);
      session.destroy();
    };
  }, [session]);

  const editor = useEditor(
    {
      editable: canEdit,
      extensions: [
        StarterKit.configure({
          history: false, // O histórico é gerenciado pelo CRDT Yjs
        }),
        Placeholder.configure({
          placeholder:
            'Escreva a crônica aqui... Use o botão [[Wiki-Link]] para referenciar personagens, mapas ou outros documentos.',
        }),
        WikiLinkExtension,
        Collaboration.configure({
          document: session.ydoc,
        }),
        CollaborationCursor.configure({
          provider: session.provider,
          user: {
            name: user?.name ?? 'Cronista',
            color: user?.cursorColor ?? '#C9A227',
          },
        }),
      ],
    },
    [session, canEdit, user?.name, user?.cursorColor],
  );

  // Semeia conteúdo JSON inicial imediatamente caso o editor esteja vazio
  // (evita documentos em branco quando o WebSocket Yjs não está conectado ou ainda não sincronizou)
  useEffect(() => {
    if (!editor) return;

    const hasValidInitialContent =
      Boolean(initialContent) &&
      typeof initialContent === 'object' &&
      Array.isArray((initialContent as { content?: unknown[] }).content) &&
      (initialContent as { content: unknown[] }).content.length > 0;

    if (!hasValidInitialContent) return;

    if (editor.isEmpty) {
      editor.commands.setContent(initialContent, false);
    }

    const handleSync = (synced: boolean) => {
      if (!synced) return;
      if (editor.isEmpty) {
        editor.commands.setContent(initialContent, false);
      }
    };
    session.provider.on('sync', handleSync);
    return () => {
      session.provider.off('sync', handleSync);
    };
  }, [editor, session, initialContent]);

  const wikiSearchQuery = useQuery({
    queryKey: ['documents', 'wiki-search', projectId, wikiQuery],
    queryFn: () => documentsApi.searchWikiTargets(projectId, wikiQuery.trim()),
    enabled: wikiModalOpen && wikiQuery.trim().length >= 2,
  });

  if (!editor) return null;

  const toolbarButtons = [
    {
      label: 'Título 1',
      icon: Heading1,
      active: editor.isActive('heading', { level: 1 }),
      onClick: () => editor.chain().focus().toggleHeading({ level: 1 }).run(),
    },
    {
      label: 'Título 2',
      icon: Heading2,
      active: editor.isActive('heading', { level: 2 }),
      onClick: () => editor.chain().focus().toggleHeading({ level: 2 }).run(),
    },
    {
      label: 'Negrito',
      icon: Bold,
      active: editor.isActive('bold'),
      onClick: () => editor.chain().focus().toggleBold().run(),
    },
    {
      label: 'Itálico',
      icon: Italic,
      active: editor.isActive('italic'),
      onClick: () => editor.chain().focus().toggleItalic().run(),
    },
    {
      label: 'Lista',
      icon: List,
      active: editor.isActive('bulletList'),
      onClick: () => editor.chain().focus().toggleBulletList().run(),
    },
    {
      label: 'Lista Numerada',
      icon: ListOrdered,
      active: editor.isActive('orderedList'),
      onClick: () => editor.chain().focus().toggleOrderedList().run(),
    },
    {
      label: 'Citação de Lore',
      icon: Quote,
      active: editor.isActive('blockquote'),
      onClick: () => editor.chain().focus().toggleBlockquote().run(),
    },
    {
      label: 'Bloco de Código',
      icon: Code,
      active: editor.isActive('codeBlock'),
      onClick: () => editor.chain().focus().toggleCodeBlock().run(),
    },
  ];

  return (
    <div className="border-2 border-line bg-elevated flex flex-col">
      {/* Barra de Colaboração e Formatação */}
      <div className="px-3 py-2 border-b border-line bg-surface flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {canEdit &&
            toolbarButtons.map(({ label, icon: Icon, active, onClick }) => (
              <button
                key={label}
                type="button"
                onClick={onClick}
                aria-label={label}
                title={label}
                className={`p-1.5 border text-xs transition-colors ${
                  active
                    ? 'bg-accent-primary text-accent-primary-fg border-accent-primary'
                    : 'bg-elevated text-ink-primary border-line-subtle hover:border-accent-primary'
                }`}
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} />
              </button>
            ))}

          {canEdit && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setWikiQuery('');
                setWikiModalOpen(true);
              }}
              leftIcon={<Link2 className="h-3.5 w-3.5 text-accent-primary" strokeWidth={1.75} />}
            >
              [[Wiki-Link]]
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Badge
            variant={wsStatus === 'connected' ? 'success' : 'warning'}
            icon={
              wsStatus === 'connected' ? (
                <Wifi className="h-3 w-3" strokeWidth={1.75} />
              ) : (
                <WifiOff className="h-3 w-3" strokeWidth={1.75} />
              )
            }
          >
            {wsStatus === 'connected' ? `Yjs (${peers.length})` : 'Reconectando'}
          </Badge>

          {canEdit && (
            <>
              <Button
                variant="outline"
                size="sm"
                loading={saving}
                onClick={() =>
                  onSaveJson(editor.getJSON() as unknown as Record<string, unknown>, true)
                }
              >
                Salvar Versão
              </Button>
              <Button
                variant="primary"
                size="sm"
                loading={saving}
                onClick={() =>
                  onSaveJson(editor.getJSON() as unknown as Record<string, unknown>, false)
                }
                leftIcon={<Save className="h-3.5 w-3.5" strokeWidth={1.75} />}
              >
                Sincronizar
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Área do Editor */}
      <div className="p-5 tiptap-editor">
        <EditorContent editor={editor} />
      </div>

      {/* Modal Autocomplete de [[Wiki-Link]] */}
      <Modal
        open={wikiModalOpen}
        onOpenChange={setWikiModalOpen}
        title="Inserir [[Wiki-Link]]"
        description="Busque qualquer documento, personagem, entidade, evento ou mapa do projeto para criar referência e backlink automático."
        size="md"
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Buscar Destino"
            placeholder="Digite pelo menos 2 caracteres..."
            value={wikiQuery}
            onChange={(e) => setWikiQuery(e.target.value)}
            autoFocus
          />

          <div className="max-h-72 overflow-y-auto border border-line-subtle divide-y divide-line-subtle">
            {wikiQuery.trim().length < 2 ? (
              <p className="p-4 text-xs text-ink-secondary">
                Digite o nome do item que deseja referenciar.
              </p>
            ) : wikiSearchQuery.isLoading ? (
              <p className="p-4 text-xs text-ink-secondary">Buscando no projeto...</p>
            ) : (wikiSearchQuery.data?.results.length ?? 0) === 0 ? (
              <p className="p-4 text-xs text-ink-secondary">Nenhum resultado encontrado.</p>
            ) : (
              wikiSearchQuery.data!.results.map((hit) => (
                <button
                  key={`${hit.type}-${hit.id}`}
                  type="button"
                  onClick={() => {
                    editor
                      .chain()
                      .focus()
                      .insertWikiLink({
                        targetType: hit.type,
                        targetId: hit.id,
                        label: hit.title,
                      })
                      .insertContent(' ')
                      .run();
                    setWikiModalOpen(false);
                  }}
                  className="w-full p-3 text-left hover:bg-[var(--bg-hover)] flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink-primary truncate">{hit.title}</p>
                    <p className="text-xs text-ink-secondary truncate">
                      {hit.worldName} {hit.subtitle ? `— ${hit.subtitle}` : ''}
                    </p>
                  </div>
                  <Badge variant="neutral">{hit.type}</Badge>
                </button>
              ))
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
