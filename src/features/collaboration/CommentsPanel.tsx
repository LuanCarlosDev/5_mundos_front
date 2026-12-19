import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AtSign, CheckSquare, MessageSquare, Send, Trash2 } from 'lucide-react';
import { projectsApi } from '@/features/projects/projects.api';
import { ptBR } from '@/i18n/pt-BR';
import { ApiError } from '@/shared/api/client';
import { queryKeys } from '@/shared/api/queryKeys';
import type { ContentTargetType, Visibility } from '@/shared/api/types';
import { canManageProject, canWriteContent, isPlayer } from '@/shared/permissions/permissions';
import { getRealtimeSocket } from '@/shared/realtime/socketClient';
import { useAuthStore } from '@/shared/stores/auth.store';
import { notify } from '@/shared/stores/ui.store';
import { useWorldStore } from '@/shared/stores/world.store';
import {
  Avatar,
  Badge,
  Button,
  Select,
  Skeleton,
  Textarea,
  VisibilityBadge,
} from '@/shared/ui';
import { collaborationApi } from './collaboration.api';

interface CommentsPanelProps {
  projectId: string;
  worldId: string;
  targetType: ContentTargetType;
  targetId: string;
}

export function CommentsPanel({ projectId, worldId, targetType, targetId }: CommentsPanelProps) {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const myRole = useWorldStore((s) => s.myRole);
  const playerOnly = isPlayer(myRole);

  const [content, setContent] = useState('');
  const [visibility, setVisibility] = useState<Visibility>(playerOnly ? 'REVEALED' : 'TEAM');
  const [mentionedIds, setMentionedIds] = useState<string[]>([]);
  const [replyingToId, setReplyingToId] = useState<string | null>(null);

  const commentsQuery = useQuery({
    queryKey: queryKeys.comments(projectId, worldId, targetType, targetId),
    queryFn: () => collaborationApi.listComments(projectId, worldId, targetType, targetId),
  });

  const membersQuery = useQuery({
    queryKey: queryKeys.projectMembers(projectId),
    queryFn: () => projectsApi.listMembers(projectId),
  });

  useEffect(() => {
    const socket = getRealtimeSocket();
    if (!socket) return;
    const onComment = (payload: { targetType?: string; targetId?: string }) => {
      if (payload.targetType === targetType && payload.targetId === targetId) {
        void queryClient.invalidateQueries({
          queryKey: queryKeys.comments(projectId, worldId, targetType, targetId),
        });
      }
    };
    socket.on('comment:created', onComment);
    return () => {
      socket.off('comment:created', onComment);
    };
  }, [projectId, worldId, targetType, targetId, queryClient]);

  const createMutation = useMutation({
    mutationFn: () =>
      collaborationApi.createComment(projectId, worldId, {
        targetType,
        targetId,
        parentCommentId: replyingToId,
        content: content.trim(),
        mentionedUserIds: mentionedIds,
        visibility,
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.comments(projectId, worldId, targetType, targetId),
      });
      setContent('');
      setMentionedIds([]);
      setReplyingToId(null);
      notify({ variant: 'success', title: 'Comentário publicado.' });
    },
    onError: (err) => {
      notify({
        variant: 'danger',
        title: 'Erro ao comentar',
        description: err instanceof ApiError ? err.message : 'Tente novamente.',
      });
    },
  });

  const resolveMutation = useMutation({
    mutationFn: ({ commentId, resolved }: { commentId: string; resolved: boolean }) =>
      collaborationApi.updateComment(projectId, worldId, commentId, { resolved }),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.comments(projectId, worldId, targetType, targetId),
      });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (commentId: string) =>
      collaborationApi.deleteComment(projectId, worldId, commentId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: queryKeys.comments(projectId, worldId, targetType, targetId),
      });
      notify({ variant: 'info', title: 'Comentário removido.' });
    },
  });

  const addMention = (memberId: string, email: string) => {
    if (!mentionedIds.includes(memberId)) {
      setMentionedIds((prev) => [...prev, memberId]);
    }
    setContent((prev) => `${prev}${prev.endsWith(' ') || !prev ? '' : ' '}@${email} `);
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Formulário */}
      <div className="p-4 border border-line bg-surface flex flex-col gap-3">
        {replyingToId && (
          <div className="flex items-center justify-between text-xs text-accent-primary">
            <span>Respondendo a uma thread existente</span>
            <Button variant="ghost" size="sm" onClick={() => setReplyingToId(null)}>
              Cancelar resposta
            </Button>
          </div>
        )}
        <Textarea
          label="Novo Comentário"
          rows={3}
          placeholder="Escreva uma observação ou mencione um membro com @email..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
        />
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="w-40">
              <Select
                label="Visibilidade"
                value={visibility}
                onValueChange={(v) => setVisibility(v as Visibility)}
                options={
                  playerOnly
                    ? [
                        { value: 'REVEALED', label: ptBR.visibility.REVEALED },
                        { value: 'PRIVATE', label: ptBR.visibility.PRIVATE },
                      ]
                    : [
                        { value: 'TEAM', label: ptBR.visibility.TEAM },
                        { value: 'REVEALED', label: ptBR.visibility.REVEALED },
                        { value: 'PRIVATE', label: ptBR.visibility.PRIVATE },
                      ]
                }
              />
            </div>

            {membersQuery.data && membersQuery.data.length > 0 && (
              <div className="w-52">
                <Select
                  label="Mencionar Membro"
                  placeholder="@ Selecionar..."
                  value=""
                  onValueChange={(uid) => {
                    const member = membersQuery.data?.find((m) => m.userId === uid);
                    if (member) addMention(member.userId, member.user.email);
                  }}
                  options={membersQuery.data
                    .filter((m) => m.userId !== user?.id)
                    .map((m) => ({ value: m.userId, label: m.user.name }))}
                />
              </div>
            )}
          </div>

          <Button
            variant="primary"
            size="sm"
            disabled={!content.trim()}
            loading={createMutation.isPending}
            onClick={() => createMutation.mutate()}
            leftIcon={<Send className="h-3.5 w-3.5" strokeWidth={1.75} />}
          >
            Publicar
          </Button>
        </div>
      </div>

      {/* Threads */}
      {commentsQuery.isLoading ? (
        <Skeleton lines={4} />
      ) : (commentsQuery.data?.length ?? 0) === 0 ? (
        <p className="text-sm text-ink-secondary flex items-center gap-2">
          <MessageSquare className="h-4 w-4" strokeWidth={1.75} />
          Nenhum comentário neste item ainda.
        </p>
      ) : (
        <div className="flex flex-col gap-3">
          {commentsQuery.data!.map((thread) => {
            const isAuthor = thread.authorId === user?.id;
            const canResolve = isAuthor || canWriteContent(myRole);
            const canDel = isAuthor || canManageProject(myRole);
            return (
              <div
                key={thread.id}
                className={`p-4 border bg-elevated flex flex-col gap-3 ${
                  thread.resolvedAt ? 'border-line-subtle opacity-75' : 'border-line'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <Avatar
                      name={thread.author.name}
                      color={thread.author.cursorColor}
                      size="sm"
                    />
                    <div>
                      <p className="text-sm font-semibold">{thread.author.name}</p>
                      <p className="text-[11px] text-ink-secondary">
                        {new Date(thread.createdAt).toLocaleString('pt-BR')}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <VisibilityBadge visibility={thread.visibility} />
                    {thread.resolvedAt && <Badge variant="success">Resolvido</Badge>}
                  </div>
                </div>

                <p className="text-sm text-ink-primary whitespace-pre-wrap">{thread.content}</p>

                {thread.mentions && thread.mentions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {thread.mentions.map((m) => (
                      <Badge
                        key={m.id}
                        variant="info"
                        icon={<AtSign className="h-3 w-3" strokeWidth={1.75} />}
                      >
                        {m.mentionedUser.name}
                      </Badge>
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-line-subtle">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setReplyingToId(thread.id)}
                  >
                    Responder
                  </Button>
                  {canResolve && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        resolveMutation.mutate({
                          commentId: thread.id,
                          resolved: !thread.resolvedAt,
                        })
                      }
                      leftIcon={<CheckSquare className="h-3.5 w-3.5" />}
                    >
                      {thread.resolvedAt ? 'Reabrir' : 'Resolver'}
                    </Button>
                  )}
                  {canDel && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteMutation.mutate(thread.id)}
                      aria-label="Excluir comentário"
                    >
                      <Trash2 className="h-3.5 w-3.5 text-status-danger" />
                    </Button>
                  )}
                </div>

                {/* Respostas da thread */}
                {thread.replies && thread.replies.length > 0 && (
                  <div className="pl-4 border-l-2 border-line-subtle flex flex-col gap-2.5 mt-1">
                    {thread.replies.map((reply) => (
                      <div key={reply.id} className="p-2.5 bg-surface border border-line-subtle">
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span className="text-xs font-semibold">{reply.author.name}</span>
                          <span className="text-[11px] text-ink-secondary">
                            {new Date(reply.createdAt).toLocaleString('pt-BR')}
                          </span>
                        </div>
                        <p className="text-sm text-ink-primary whitespace-pre-wrap">
                          {reply.content}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
