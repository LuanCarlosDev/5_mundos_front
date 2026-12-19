import { api } from '@/shared/api/client';
import type {
  BacklinkItem,
  CursorPage,
  DocumentCategory,
  DocumentDetail,
  DocumentFolder,
  DocumentStatus,
  DocumentSummary,
  DocumentVersion,
  MessageResponse,
  SearchHit,
  Visibility,
} from '@/shared/api/types';

export interface CreateDocumentInput {
  title: string;
  folderId?: string | null;
  category?: DocumentCategory;
  status?: DocumentStatus;
  content?: Record<string, unknown>;
  tags?: string[];
  visibility?: Visibility;
}

export interface UpdateDocumentInput extends Partial<CreateDocumentInput> {
  version: number;
  createVersionSnapshot?: boolean;
  versionSummary?: string;
}

export const documentsApi = {
  listFolders: (projectId: string, worldId: string) =>
    api.get<DocumentFolder[]>(`/projects/${projectId}/worlds/${worldId}/folders`),

  createFolder: (
    projectId: string,
    worldId: string,
    data: { name: string; parentId?: string | null; visibility?: Visibility },
  ) => api.post<DocumentFolder>(`/projects/${projectId}/worlds/${worldId}/folders`, data),

  deleteFolder: (projectId: string, worldId: string, folderId: string) =>
    api.delete<MessageResponse>(`/projects/${projectId}/worlds/${worldId}/folders/${folderId}`),

  listDocuments: (
    projectId: string,
    worldId: string,
    query: {
      cursor?: string;
      limit?: number;
      folderId?: string;
      category?: DocumentCategory;
      status?: DocumentStatus;
      tag?: string;
    },
  ) =>
    api.get<CursorPage<DocumentSummary>>(
      `/projects/${projectId}/worlds/${worldId}/documents`,
      query,
    ),

  getDocument: (projectId: string, worldId: string, documentId: string) =>
    api.get<DocumentDetail>(`/projects/${projectId}/worlds/${worldId}/documents/${documentId}`),

  createDocument: (projectId: string, worldId: string, data: CreateDocumentInput) =>
    api.post<DocumentDetail>(`/projects/${projectId}/worlds/${worldId}/documents`, data),

  updateDocument: (
    projectId: string,
    worldId: string,
    documentId: string,
    data: UpdateDocumentInput,
  ) =>
    api.patch<DocumentDetail>(
      `/projects/${projectId}/worlds/${worldId}/documents/${documentId}`,
      data,
    ),

  deleteDocument: (projectId: string, worldId: string, documentId: string) =>
    api.delete<MessageResponse>(
      `/projects/${projectId}/worlds/${worldId}/documents/${documentId}`,
    ),

  listVersions: (projectId: string, worldId: string, documentId: string) =>
    api.get<DocumentVersion[]>(
      `/projects/${projectId}/worlds/${worldId}/documents/${documentId}/versions`,
    ),

  createVersion: (projectId: string, worldId: string, documentId: string, summary?: string) =>
    api.post<DocumentVersion>(
      `/projects/${projectId}/worlds/${worldId}/documents/${documentId}/versions`,
      { summary },
    ),

  restoreVersion: (projectId: string, worldId: string, documentId: string, versionId: string) =>
    api.post<DocumentDetail>(
      `/projects/${projectId}/worlds/${worldId}/documents/${documentId}/versions/${versionId}/restore`,
    ),

  uploadAttachment: (file: File, projectId: string, worldId: string) =>
    api.uploadFile({ file, category: 'ATTACHMENT', projectId, worldId }),

  attachFile: (projectId: string, worldId: string, documentId: string, fileId: string) =>
    api.post(`/projects/${projectId}/worlds/${worldId}/documents/${documentId}/attachments`, {
      fileId,
    }),

  detachFile: (projectId: string, worldId: string, documentId: string, fileId: string) =>
    api.delete<MessageResponse>(
      `/projects/${projectId}/worlds/${worldId}/documents/${documentId}/attachments/${fileId}`,
    ),

  getBacklinks: (projectId: string, worldId: string, documentId: string) =>
    api.get<BacklinkItem[]>(
      `/projects/${projectId}/worlds/${worldId}/documents/${documentId}/backlinks`,
    ),

  searchWikiTargets: (projectId: string, q: string) =>
    api.get<{ query: string; total: number; results: SearchHit[] }>(
      `/projects/${projectId}/search`,
      { q, limit: 12 },
    ),
};
