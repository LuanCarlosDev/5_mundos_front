import { useEffect, useMemo, useState, type ChangeEvent } from 'react';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  BookOpen,
  Download,
  FilePlus,
  Folder,
  FolderPlus,
  History,
  Link2,
  MessageSquare,
  Paperclip,
  RotateCcw,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { CommentsPanel } from '@/features/collaboration/CommentsPanel';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ptBR } from '@/i18n/pt-BR';
import { api, ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import type {
  DocumentCategory,
  DocumentStatus,
  DocumentVersion,
  Visibility,
} from '@/shared/api/types';
import { canWriteContent, canWriteItem } from '@/shared/permissions/permissions';
import { getRealtimeSocket } from '@/shared/realtime/socketClient';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify } from '@/shared/stores/ui.store';
import { useWorldStore } from '@/shared/stores/world.store';
import {
  Badge,
  Button,
  Card,
  ConfirmDialog,
  ConflictModal,
  Drawer,
  EmptyState,
  Input,
  Modal,
  Select,
  Skeleton,
  VisibilityBadge,
  type ConflictFieldDiff,
} from '@/shared/ui';
import { CollaborativeDocEditor } from './CollaborativeDocEditor';
import { documentsApi } from './documents.api';
import {
  ALL_DOCUMENT_CATEGORIES,
  ALL_DOCUMENT_STATUSES,
  DOCUMENT_CATEGORY_LABELS,
  DOCUMENT_STATUS_LABELS,
  extractReadableTextFromTipTap,
} from './documents.constants';

export function DocumentsPage() {
  const { projectId, worldId } = useParams<{ projectId: string; worldId: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const myRole = useWorldStore((s) => s.myRole);
  const canWrite = canWriteContent(myRole);

  // Filtros e seleção
  const [selectedFolderId, setSelectedFolderId] = useState<string>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [activeDocId, setActiveDocId] = useState<string | null>(searchParams.get('docId'));

  // Drawers laterais
  const [versionsOpen, setVersionsOpen] = useState(false);
  const [backlinksOpen, setBacklinksOpen] = useState(false);
  const [attachmentsOpen, setAttachmentsOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [compareVersion, setCompareVersion] = useState<DocumentVersion | null>(null);

  // Modais de criação
  const [folderModalOpen, setFolderModalOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [newFolderParentId, setNewFolderParentId] = useState('NONE');

  const [docModalOpen, setDocModalOpen] = useState(false);
  const [newDocTitle, setNewDocTitle] = useState('');
  const [newDocCategory, setNewDocCategory] = useState<DocumentCategory>('LORE');
  const [newDocVisibility, setNewDocVisibility] = useState<Visibility>('TEAM');

  // Metadados do documento ativo
  const [metaTitle, setMetaTitle] = useState('');
  const [metaCategory, setMetaCategory] = useState<DocumentCategory>('LORE');
  const [metaStatus, setMetaStatus] = useState<DocumentStatus>('DRAFT');
  const [metaVisibility, setMetaVisibility] = useState<Visibility>('TEAM');
  const [metaTags, setMetaTags] = useState('');

  // Exclusão, restauração e conflito
  const [deleteDocOpen, setDeleteDocOpen] = useState(false);
  const [versionToRestore, setVersionToRestore] = useState<DocumentVersion | null>(null);
  const [conflictOpen, setConflictOpen] = useState(false);
  const [conflictDiffs, setConflictDiffs] = useState<ConflictFieldDiff[]>([]);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);

  const foldersQuery = useQuery({
    queryKey: queryKeys.folders(projectId ?? '', worldId ?? ''),
    queryFn: () => documentsApi.listFolders(projectId!, worldId!),
    enabled: Boolean(projectId && worldId),
  });

  const docListFilters = useMemo(
    () => ({
      folderId: selectedFolderId === 'ALL' ? undefined : selectedFolderId,
      category:
        categoryFilter === 'ALL' ? undefined : (categoryFilter as DocumentCategory),
      status: statusFilter === 'ALL' ? undefined : (statusFilter as DocumentStatus),
    }),
    [selectedFolderId, categoryFilter, statusFilter],
  );

  const docsQuery = useInfiniteQuery({
    queryKey: queryKeys.documents(projectId ?? '', worldId ?? '', docListFilters),
    queryFn: ({ pageParam }) =>
      documentsApi.listDocuments(projectId!, worldId!, {
        ...docListFilters,
        cursor: pageParam ?? undefined,
        limit: 30,
      }),
    initialPageParam: null as string | null,
    getNextPageParam: (lastPage) => (lastPage.meta.hasMore ? lastPage.meta.nextCursor : undefined),
    enabled: Boolean(projectId && worldId),
  });

  const docDetailQuery = useQuery({
    queryKey: queryKeys.document(projectId ?? '', worldId ?? '', activeDocId ?? ''),
    queryFn: () => documentsApi.getDocument(projectId!, worldId!, activeDocId!),
    enabled: Boolean(projectId && worldId && activeDocId),
  });

  const versionsQuery = useQuery({
    queryKey: queryKeys.documentVersions(projectId ?? '', worldId ?? '', activeDocId ?? ''),
    queryFn: () => documentsApi.listVersions(projectId!, worldId!, activeDocId!),
    enabled: Boolean(projectId && worldId && activeDocId) && versionsOpen,
  });

  const activeDoc = docDetailQuery.data;

  useEffect(() => {
    if (!activeDoc) return;
    setMetaTitle(activeDoc.title);
    setMetaCategory(activeDoc.category);
    setMetaStatus(activeDoc.status);
    setMetaVisibility(activeDoc.visibility);
    setMetaTags(activeDoc.tags.join(', '));
  }, [activeDoc]);

  useEffect(() => {
    if (!projectId || !worldId || !activeDocId || !activeDoc) return;
    void api
      .post(`/projects/${projectId}/recents`, {
        worldId,
        targetType: 'DOCUMENT',
        targetId: activeDocId,
      })
      .catch(() => undefined);
  }, [projectId, worldId, activeDocId, activeDoc]);

  // Atualização em tempo real via Socket.IO
  useEffect(() => {
    const socket = getRealtimeSocket();
    if (!socket || !projectId || !worldId) return;
    const refresh = () => {
      void queryClient.invalidateQueries({
        queryKey: ['documents', projectId, worldId, 'list'],
      });
    };
    socket.on('document:created', refresh);
    socket.on('document:updated', refresh);
    socket.on('document:deleted', refresh);
    socket.on('document:restored', refresh);
    return () => {
      socket.off('document:created', refresh);
      socket.off('document:updated', refresh);
      socket.off('document:deleted', refresh);
      socket.off('document:restored', refresh);
    };
  }, [projectId, worldId, queryClient]);

  const createFolderMutation = useMutation({
    mutationFn: () =>
      documentsApi.createFolder(projectId!, worldId!, {
        name: newFolderName.trim(),
        parentId: newFolderParentId !== 'NONE' ? newFolderParentId : null,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: queryKeys.folders(projectId!, worldId!) });
      setFolderModalOpen(false);
      setNewFolderName('');
      notify({ variant: 'success', title: 'Pasta criada com sucesso.' });
    },
  });

  const createDocMutation = useMutation({
    mutationFn: () =>
      documentsApi.createDocument(projectId!, worldId!, {
        title: newDocTitle.trim(),
        folderId:
          selectedFolderId !== 'ALL' && selectedFolderId !== 'root' ? selectedFolderId : null,
        category: newDocCategory,
        visibility: newDocVisibility,
        content: { type: 'doc', content: [{ type: 'paragraph' }] },
      }),
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: ['documents', projectId, worldId, 'list'] });
      setDocModalOpen(false);
      setNewDocTitle('');
      setActiveDocId(created.id);
      setSearchParams({ docId: created.id });
      notify({ variant: 'success', title: `Documento "${created.title}" criado.` });
    },
  });

  const saveDocMutation = useMutation({
    mutationFn: (params: { content?: Record<string, unknown>; createSnapshot?: boolean }) =>
      documentsApi.updateDocument(projectId!, worldId!, activeDocId!, {
        version: activeDoc!.version,
        title: metaTitle.trim() || activeDoc!.title,
        category: metaCategory,
        status: metaStatus,
        visibility: metaVisibility,
        tags: metaTags
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        ...(params.content ? { content: params.content } : {}),
        createVersionSnapshot: params.createSnapshot,
        versionSummary: params.createSnapshot ? 'Snapshot salvo manualmente' : undefined,
      }),
    onSuccess: (_updated, variables) => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.document(projectId!, worldId!, activeDocId!),
      });
      void queryClient.invalidateQueries({ queryKey: ['documents', projectId, worldId, 'list'] });
      if (variables.createSnapshot) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.documentVersions(projectId!, worldId!, activeDocId!),
        });
      }
      notify({
        variant: 'success',
        title: variables.createSnapshot
          ? 'Snapshot de versão salvo.'
          : 'Documento sincronizado com busca e backlinks.',
      });
    },
    onError: async (err) => {
      if (err instanceof ApiError && err.isVersionConflict && activeDocId) {
        const fresh = await documentsApi.getDocument(projectId!, worldId!, activeDocId);
        setConflictDiffs([
          { label: 'Título', localValue: metaTitle, serverValue: fresh.title },
          {
            label: 'Status',
            localValue: DOCUMENT_STATUS_LABELS[metaStatus],
            serverValue: DOCUMENT_STATUS_LABELS[fresh.status],
          },
          {
            label: 'Visibilidade',
            localValue: ptBR.visibility[metaVisibility],
            serverValue: ptBR.visibility[fresh.visibility],
          },
        ]);
        setConflictOpen(true);
        return;
      }
      notify({
        variant: 'danger',
        title: 'Erro ao salvar documento',
        description: err instanceof ApiError ? err.message : 'Tente novamente.',
      });
    },
  });

  const deleteDocMutation = useMutation({
    mutationFn: () => documentsApi.deleteDocument(projectId!, worldId!, activeDocId!),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['documents', projectId, worldId, 'list'] });
      setDeleteDocOpen(false);
      setActiveDocId(null);
      setSearchParams({});
      notify({ variant: 'info', title: 'Documento movido para a lixeira.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao excluir documento',
        description: err instanceof ApiError ? err.message : 'Verifique sua conexão com a API.',
      });
    },
  });

  const restoreVersionMutation = useMutation({
    mutationFn: (versionId: string) =>
      documentsApi.restoreVersion(projectId!, worldId!, activeDocId!, versionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.document(projectId!, worldId!, activeDocId!),
      });
      void queryClient.invalidateQueries({
        queryKey: queryKeys.documentVersions(projectId!, worldId!, activeDocId!),
      });
      setVersionToRestore(null);
      setCompareVersion(null);
      notify({ variant: 'success', title: 'Versão restaurada com sucesso.' });
    },
  });

  const handleAttachmentUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeDocId) return;
    setUploadingAttachment(true);
    try {
      const uploaded = await documentsApi.uploadAttachment(file, projectId!, worldId!);
      await documentsApi.attachFile(projectId!, worldId!, activeDocId, uploaded.id);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.document(projectId!, worldId!, activeDocId),
      });
      notify({ variant: 'success', title: `Anexo "${uploaded.originalName}" vinculado.` });
    } catch (err) {
      notify({
        variant: 'danger',
        title: 'Erro ao anexar arquivo',
        description: err instanceof ApiError ? err.message : 'Aceitos: imagens e PDF até 25 MB.',
      });
    } finally {
      setUploadingAttachment(false);
      e.target.value = '';
    }
  };

  const handleDetachFile = async (fileId: string) => {
    if (!activeDocId) return;
    try {
      await documentsApi.detachFile(projectId!, worldId!, activeDocId, fileId);
      void queryClient.invalidateQueries({
        queryKey: queryKeys.document(projectId!, worldId!, activeDocId),
      });
      notify({ variant: 'info', title: 'Anexo removido.' });
    } catch {
      notify({ variant: 'danger', title: 'Não foi possível remover o anexo.' });
    }
  };

  const handleFavorite = async () => {
    if (!activeDocId) return;
    try {
      await api.post(`/projects/${projectId}/favorites`, {
        worldId,
        targetType: 'DOCUMENT',
        targetId: activeDocId,
      });
      void queryClient.invalidateQueries({ queryKey: queryKeys.favorites(projectId!, worldId) });
      notify({ variant: 'success', title: 'Documento adicionado aos favoritos.' });
    } catch {
      notify({ variant: 'danger', title: 'Erro ao favoritar.' });
    }
  };

  const docs = useMemo(
    () => docsQuery.data?.pages.flatMap((p) => p.data) ?? [],
    [docsQuery.data],
  );

  const canEditDoc =
    Boolean(activeDoc && user && myRole) &&
    canWriteItem({ role: myRole!, userId: user!.id }, activeDoc!);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Coluna Esquerda: Pastas + Lista de Documentos */}
      <div className="lg:col-span-4 xl:col-span-3 flex flex-col gap-4">
        <Card
          header={
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs">Pastas e Acervo</h3>
              {canWrite && (
                <div className="flex items-center gap-1">
                  <Button
                    variant="ghost"
                    size="sm"
                    aria-label="Nova pasta"
                    onClick={() => setFolderModalOpen(true)}
                  >
                    <FolderPlus className="h-4 w-4" strokeWidth={1.75} />
                  </Button>
                  <Button
                    variant="primary"
                    size="sm"
                    aria-label="Novo documento"
                    onClick={() => setDocModalOpen(true)}
                  >
                    <FilePlus className="h-4 w-4" strokeWidth={1.75} />
                  </Button>
                </div>
              )}
            </div>
          }
        >
          <div className="flex flex-col gap-1 text-sm mb-4">
            <button
              type="button"
              onClick={() => setSelectedFolderId('ALL')}
              className={`flex items-center gap-2 px-2 py-1.5 text-left border ${
                selectedFolderId === 'ALL'
                  ? 'bg-surface border-accent-primary text-accent-primary font-semibold'
                  : 'border-transparent hover:bg-[var(--bg-hover)] text-ink-secondary'
              }`}
            >
              <BookOpen className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>Todos os documentos</span>
            </button>
            <button
              type="button"
              onClick={() => setSelectedFolderId('root')}
              className={`flex items-center gap-2 px-2 py-1.5 text-left border ${
                selectedFolderId === 'root'
                  ? 'bg-surface border-accent-primary text-accent-primary font-semibold'
                  : 'border-transparent hover:bg-[var(--bg-hover)] text-ink-secondary'
              }`}
            >
              <Folder className="h-4 w-4 shrink-0" strokeWidth={1.75} />
              <span>Sem pasta (Raiz)</span>
            </button>
            {(foldersQuery.data ?? []).map((folder) => (
              <button
                key={folder.id}
                type="button"
                onClick={() => setSelectedFolderId(folder.id)}
                className={`flex items-center gap-2 px-2 py-1.5 text-left border ${
                  selectedFolderId === folder.id
                    ? 'bg-surface border-accent-primary text-accent-primary font-semibold'
                    : 'border-transparent hover:bg-[var(--bg-hover)] text-ink-secondary'
                }`}
                style={folder.parentId ? { paddingLeft: '1.5rem' } : undefined}
              >
                <Folder className="h-4 w-4 shrink-0" strokeWidth={1.75} />
                <span className="truncate flex-1">{folder.name}</span>
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-2 pt-3 border-t border-line-subtle mb-3">
            <Select
              value={categoryFilter}
              onValueChange={setCategoryFilter}
              options={[
                { value: 'ALL', label: 'Categoria' },
                ...ALL_DOCUMENT_CATEGORIES.map((c) => ({
                  value: c,
                  label: DOCUMENT_CATEGORY_LABELS[c],
                })),
              ]}
            />
            <Select
              value={statusFilter}
              onValueChange={setStatusFilter}
              options={[
                { value: 'ALL', label: 'Status' },
                ...ALL_DOCUMENT_STATUSES.map((s) => ({
                  value: s,
                  label: DOCUMENT_STATUS_LABELS[s],
                })),
              ]}
            />
          </div>

          {docsQuery.isLoading ? (
            <Skeleton lines={5} />
          ) : docs.length === 0 ? (
            <p className="text-xs text-ink-secondary py-4 text-center">
              Nenhum documento encontrado nesta pasta.
            </p>
          ) : (
            <div className="flex flex-col gap-1.5 max-h-[500px] overflow-y-auto">
              {docs.map((doc) => (
                <button
                  key={doc.id}
                  type="button"
                  onClick={() => {
                    setActiveDocId(doc.id);
                    setSearchParams({ docId: doc.id });
                  }}
                  className={`p-2.5 text-left border transition-colors ${
                    activeDocId === doc.id
                      ? 'bg-surface border-accent-primary'
                      : 'bg-elevated border-line-subtle hover:border-line'
                  }`}
                >
                  <p className="font-semibold text-sm text-ink-primary truncate">{doc.title}</p>
                  <div className="flex items-center justify-between gap-2 mt-1">
                    <span className="text-[11px] text-ink-secondary uppercase">
                      {DOCUMENT_CATEGORY_LABELS[doc.category]}
                    </span>
                    <Badge variant="neutral">{DOCUMENT_STATUS_LABELS[doc.status]}</Badge>
                  </div>
                </button>
              ))}

              {docsQuery.hasNextPage && (
                <Button
                  variant="outline"
                  size="sm"
                  loading={docsQuery.isFetchingNextPage}
                  onClick={() => void docsQuery.fetchNextPage()}
                >
                  Carregar mais
                </Button>
              )}
            </div>
          )}
        </Card>
      </div>

      {/* Coluna Principal: Editor Colaborativo */}
      <div className="lg:col-span-8 xl:col-span-9 flex flex-col gap-4">
        {!activeDocId ? (
          <EmptyState
            icon={<BookOpen className="h-6 w-6" strokeWidth={1.75} />}
            title="Selecione ou crie um documento"
            description="Abra uma crônica na coluna à esquerda para editar em tempo real com cursores colaborativos, [[wiki-links]], backlinks e histórico de versões."
            action={
              canWrite ? (
                <Button
                  variant="primary"
                  onClick={() => setDocModalOpen(true)}
                  leftIcon={<FilePlus className="h-4 w-4" strokeWidth={1.75} />}
                >
                  Criar Novo Documento
                </Button>
              ) : undefined
            }
          />
        ) : docDetailQuery.isLoading ? (
          <Card>
            <Skeleton className="h-8 w-1/2 mb-4" />
            <Skeleton className="h-96 w-full" />
          </Card>
        ) : activeDoc ? (
          <>
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div className="flex flex-wrap items-center gap-2">
                  <VisibilityBadge visibility={activeDoc.visibility} />
                  <Badge variant="neutral">v{activeDoc.version}</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setBacklinksOpen(true)}
                    leftIcon={<Link2 className="h-3.5 w-3.5" strokeWidth={1.75} />}
                  >
                    Backlinks ({activeDoc.backlinks.length})
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setVersionsOpen(true)}
                    leftIcon={<History className="h-3.5 w-3.5" strokeWidth={1.75} />}
                  >
                    Versões ({activeDoc._count?.versions ?? 0})
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setAttachmentsOpen(true)}
                    leftIcon={<Paperclip className="h-3.5 w-3.5" strokeWidth={1.75} />}
                  >
                    Anexos ({activeDoc.attachments.length})
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setCommentsOpen(true)}
                    leftIcon={<MessageSquare className="h-3.5 w-3.5" strokeWidth={1.75} />}
                  >
                    Comentários
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleFavorite}
                    aria-label="Favoritar documento"
                  >
                    <Star className="h-3.5 w-3.5 text-accent-primary" strokeWidth={1.75} />
                  </Button>
                  {canEditDoc && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() => setDeleteDocOpen(true)}
                      aria-label="Excluir documento"
                    >
                      <Trash2 className="h-3.5 w-3.5" strokeWidth={1.75} />
                    </Button>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-6">
                  <Input
                    label="Título"
                    value={metaTitle}
                    onChange={(e) => setMetaTitle(e.target.value)}
                    disabled={!canEditDoc}
                  />
                </div>
                <div className="md:col-span-2">
                  <Select
                    label="Categoria"
                    value={metaCategory}
                    onValueChange={(v) => setMetaCategory(v as DocumentCategory)}
                    disabled={!canEditDoc}
                    options={ALL_DOCUMENT_CATEGORIES.map((c) => ({
                      value: c,
                      label: DOCUMENT_CATEGORY_LABELS[c],
                    }))}
                  />
                </div>
                <div className="md:col-span-2">
                  <Select
                    label="Status"
                    value={metaStatus}
                    onValueChange={(v) => setMetaStatus(v as DocumentStatus)}
                    disabled={!canEditDoc}
                    options={ALL_DOCUMENT_STATUSES.map((s) => ({
                      value: s,
                      label: DOCUMENT_STATUS_LABELS[s],
                    }))}
                  />
                </div>
                <div className="md:col-span-2">
                  <Select
                    label="Visibilidade"
                    value={metaVisibility}
                    onValueChange={(v) => setMetaVisibility(v as Visibility)}
                    disabled={!canEditDoc}
                    options={[
                      { value: 'TEAM', label: ptBR.visibility.TEAM },
                      { value: 'REVEALED', label: ptBR.visibility.REVEALED },
                      { value: 'PRIVATE', label: ptBR.visibility.PRIVATE },
                    ]}
                  />
                </div>
                <div className="md:col-span-12">
                  <Input
                    label="Tags (separadas por vírgula)"
                    value={metaTags}
                    onChange={(e) => setMetaTags(e.target.value)}
                    disabled={!canEditDoc}
                    placeholder="artefatos, anões, primeira-era"
                  />
                </div>
              </div>
            </Card>

            <CollaborativeDocEditor
              key={activeDoc.id}
              projectId={projectId!}
              documentId={activeDoc.id}
              initialContent={activeDoc.content}
              canEdit={canEditDoc}
              saving={saveDocMutation.isPending}
              onSaveJson={(content, createSnapshot) =>
                saveDocMutation.mutate({ content, createSnapshot })
              }
            />
          </>
        ) : null}
      </div>

      {/* Drawer Backlinks */}
      <Drawer
        open={backlinksOpen}
        onOpenChange={setBacklinksOpen}
        title="Referenciado Por (Backlinks)"
        description="Itens que citam este documento via [[wiki-links]]."
      >
        {!activeDoc || activeDoc.backlinks.length === 0 ? (
          <p className="text-sm text-ink-secondary">Nenhuma referência recebida até o momento.</p>
        ) : (
          <ul className="divide-y divide-line-subtle">
            {activeDoc.backlinks.map((bl) => (
              <li key={bl.id} className="py-3 flex items-center justify-between gap-2">
                <div>
                  <Badge variant="neutral" className="mr-2">
                    {bl.sourceType}
                  </Badge>
                  <span className="text-sm font-semibold">
                    {bl.sourceTitle || bl.linkText || bl.sourceId}
                  </span>
                </div>
                {bl.sourceType === 'DOCUMENT' && (
                  <Link
                    to={`/projects/${projectId}/worlds/${bl.sourceWorldId}/documents?docId=${bl.sourceId}`}
                    onClick={() => setBacklinksOpen(false)}
                  >
                    <Button variant="outline" size="sm">
                      Abrir
                    </Button>
                  </Link>
                )}
              </li>
            ))}
          </ul>
        )}
      </Drawer>

      {/* Drawer Histórico de Versões + Comparação */}
      <Drawer
        open={versionsOpen}
        onOpenChange={setVersionsOpen}
        title="Histórico de Versões"
        description="Compare versões anteriores ou restaure um checkpoint."
        size="lg"
      >
        {versionsQuery.isLoading ? (
          <Skeleton lines={5} />
        ) : (versionsQuery.data?.length ?? 0) === 0 ? (
          <p className="text-sm text-ink-secondary">Nenhuma versão registrada.</p>
        ) : (
          <div className="flex flex-col gap-4">
            {compareVersion && activeDoc && (
              <div className="p-3 border-2 border-accent-primary bg-surface flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-accent-primary">
                    Comparando v{compareVersion.versionNumber} com Atual (v{activeDoc.version})
                  </span>
                  <Button variant="ghost" size="sm" onClick={() => setCompareVersion(null)}>
                    Fechar comparação
                  </Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-2.5 border border-line-subtle bg-elevated">
                    <p className="font-semibold mb-1">Versão v{compareVersion.versionNumber}</p>
                    <pre className="whitespace-pre-wrap font-sans text-ink-secondary">
                      {extractReadableTextFromTipTap(compareVersion.content) || '(vazio)'}
                    </pre>
                  </div>
                  <div className="p-2.5 border border-line-subtle bg-elevated">
                    <p className="font-semibold mb-1">Atual (v{activeDoc.version})</p>
                    <pre className="whitespace-pre-wrap font-sans text-ink-primary">
                      {extractReadableTextFromTipTap(activeDoc.content) || '(vazio)'}
                    </pre>
                  </div>
                </div>
              </div>
            )}

            <ul className="divide-y divide-line-subtle">
              {versionsQuery.data?.map((ver) => (
                <li key={ver.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">
                      v{ver.versionNumber} — {ver.title}
                    </p>
                    <p className="text-xs text-ink-secondary">
                      {new Date(ver.createdAt).toLocaleString('pt-BR')}
                      {ver.summary ? ` — ${ver.summary}` : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Button variant="outline" size="sm" onClick={() => setCompareVersion(ver)}>
                      Comparar
                    </Button>
                    {canEditDoc && (
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setVersionToRestore(ver)}
                        leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                      >
                        Restaurar
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </Drawer>

      {/* Drawer Anexos */}
      <Drawer
        open={attachmentsOpen}
        onOpenChange={setAttachmentsOpen}
        title="Anexos do Documento"
        description="Imagens e PDFs vinculados (máximo 25 MB por arquivo)."
      >
        <div className="flex flex-col gap-4">
          {canEditDoc && (
            <label className="inline-flex items-center justify-center gap-2 h-10 px-4 text-xs font-semibold uppercase tracking-wider border-2 border-accent-primary bg-elevated hover:bg-[var(--bg-hover)] cursor-pointer">
              <Upload className="h-4 w-4 text-accent-primary" strokeWidth={1.75} />
              <span>{uploadingAttachment ? 'Enviando anexo...' : 'Anexar Imagem ou PDF'}</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                className="sr-only"
                disabled={uploadingAttachment}
                onChange={handleAttachmentUpload}
              />
            </label>
          )}

          {!activeDoc || activeDoc.attachments.length === 0 ? (
            <p className="text-sm text-ink-secondary">Nenhum arquivo anexado.</p>
          ) : (
            <ul className="divide-y divide-line-subtle">
              {activeDoc.attachments.map((att) => (
                <li key={att.id} className="py-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{att.originalName}</p>
                    <p className="text-xs text-ink-secondary">
                      {(att.sizeBytes / 1024).toFixed(1)} KB — {att.mimeType}
                    </p>
                  </div>
                  <div className="flex items-center gap-1">
                    <a href={att.downloadUrl} target="_blank" rel="noreferrer">
                      <Button variant="outline" size="sm" aria-label="Baixar anexo">
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                    </a>
                    {canEditDoc && (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label="Remover anexo"
                        onClick={() => void handleDetachFile(att.fileId)}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                      </Button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Drawer>

      {/* Drawer Comentários */}
      <Drawer
        open={commentsOpen}
        onOpenChange={setCommentsOpen}
        title="Comentários do Documento"
        size="lg"
      >
        {activeDoc && projectId && worldId && (
          <CommentsPanel
            projectId={projectId}
            worldId={worldId}
            targetType="DOCUMENT"
            targetId={activeDoc.id}
          />
        )}
      </Drawer>

      {/* Modal Nova Pasta */}
      <Modal
        open={folderModalOpen}
        onOpenChange={setFolderModalOpen}
        title="Nova Pasta de Documentos"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setFolderModalOpen(false)}>
              {ptBR.common.cancel}
            </Button>
            <Button
              variant="primary"
              disabled={!newFolderName.trim()}
              loading={createFolderMutation.isPending}
              onClick={() => createFolderMutation.mutate()}
            >
              Criar Pasta
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Nome da Pasta"
            placeholder="Ex.: História Antiga"
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            required
          />
          <Select
            label="Pasta Pai (opcional)"
            value={newFolderParentId}
            onValueChange={setNewFolderParentId}
            options={[
              { value: 'NONE', label: 'Raiz do mundo' },
              ...(foldersQuery.data ?? []).map((f) => ({ value: f.id, label: f.name })),
            ]}
          />
        </div>
      </Modal>

      {/* Modal Novo Documento */}
      <Modal
        open={docModalOpen}
        onOpenChange={setDocModalOpen}
        title="Novo Documento"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDocModalOpen(false)}>
              {ptBR.common.cancel}
            </Button>
            <Button
              variant="primary"
              disabled={!newDocTitle.trim()}
              loading={createDocMutation.isPending}
              onClick={() => createDocMutation.mutate()}
            >
              Criar Documento
            </Button>
          </>
        }
      >
        <div className="flex flex-col gap-4">
          <Input
            label="Título"
            placeholder="Ex.: A Forja das Cinco Coroas"
            value={newDocTitle}
            onChange={(e) => setNewDocTitle(e.target.value)}
            required
          />
          <Select
            label="Categoria"
            value={newDocCategory}
            onValueChange={(v) => setNewDocCategory(v as DocumentCategory)}
            options={ALL_DOCUMENT_CATEGORIES.map((c) => ({
              value: c,
              label: DOCUMENT_CATEGORY_LABELS[c],
            }))}
          />
          <Select
            label="Visibilidade"
            value={newDocVisibility}
            onValueChange={(v) => setNewDocVisibility(v as Visibility)}
            options={[
              { value: 'TEAM', label: ptBR.visibility.TEAM },
              { value: 'REVEALED', label: ptBR.visibility.REVEALED },
              { value: 'PRIVATE', label: ptBR.visibility.PRIVATE },
            ]}
          />
        </div>
      </Modal>

      <ConfirmDialog
        open={deleteDocOpen}
        onOpenChange={setDeleteDocOpen}
        title={`Mover "${activeDoc?.title ?? ''}" para a lixeira?`}
        description="O documento ficará disponível para restauração na Lixeira do mundo."
        confirmLabel="Mover para Lixeira"
        loading={deleteDocMutation.isPending}
        onConfirm={() => deleteDocMutation.mutate()}
      />

      <ConfirmDialog
        open={Boolean(versionToRestore)}
        onOpenChange={(open) => !open && setVersionToRestore(null)}
        title={`Restaurar versão v${versionToRestore?.versionNumber ?? ''}?`}
        description="O conteúdo atual será substituído pela versão escolhida e uma nova entrada será registrada no histórico."
        confirmLabel="Restaurar Versão"
        destructive={false}
        loading={restoreVersionMutation.isPending}
        onConfirm={() => {
          if (versionToRestore) restoreVersionMutation.mutate(versionToRestore.id);
        }}
      />

      <ConflictModal
        open={conflictOpen}
        onOpenChange={setConflictOpen}
        resourceName="este documento"
        diffs={conflictDiffs}
        onReloadServer={() => {
          void queryClient.invalidateQueries({
            queryKey: queryKeys.document(projectId!, worldId!, activeDocId!),
          });
          setConflictOpen(false);
        }}
      />
    </div>
  );
}
