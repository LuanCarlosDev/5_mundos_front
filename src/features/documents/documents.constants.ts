import type { DocumentCategory, DocumentStatus } from '@/shared/api/types';

export const DOCUMENT_CATEGORY_LABELS: Record<DocumentCategory, string> = {
  LORE: 'Lore',
  HISTORY: 'História',
  GEOGRAPHY: 'Geografia',
  RELIGION: 'Religião',
  MAGIC: 'Magia',
  CULTURE: 'Cultura',
  RULES: 'Regras',
  GM_NOTE: 'Nota do Mestre',
  OTHER: 'Outro',
};

export const ALL_DOCUMENT_CATEGORIES: DocumentCategory[] = [
  'LORE',
  'HISTORY',
  'GEOGRAPHY',
  'RELIGION',
  'MAGIC',
  'CULTURE',
  'RULES',
  'GM_NOTE',
  'OTHER',
];

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  DRAFT: 'Rascunho',
  IN_REVIEW: 'Em Revisão',
  FINAL: 'Finalizado',
};

export const ALL_DOCUMENT_STATUSES: DocumentStatus[] = ['DRAFT', 'IN_REVIEW', 'FINAL'];

interface TipTapNode {
  type?: string;
  text?: string;
  attrs?: Record<string, unknown>;
  content?: TipTapNode[];
}

/**
 * Extrai texto legível de um JSON TipTap para visualização de diff entre versões.
 */
export function extractReadableTextFromTipTap(doc: unknown): string {
  if (!doc || typeof doc !== 'object') return '';
  const chunks: string[] = [];

  const walk = (node: TipTapNode) => {
    if (node.type === 'wikiLink' && node.attrs) {
      chunks.push(`[[${String(node.attrs.label ?? node.attrs.targetId ?? '')}]]`);
      return;
    }
    if (typeof node.text === 'string') {
      chunks.push(node.text);
    }
    if (Array.isArray(node.content)) {
      for (const child of node.content) {
        if (child && typeof child === 'object') walk(child);
      }
      if (
        node.type === 'paragraph' ||
        node.type === 'heading' ||
        node.type === 'listItem' ||
        node.type === 'blockquote'
      ) {
        chunks.push('\n');
      }
    }
  };

  walk(doc as TipTapNode);
  return chunks
    .join('')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}
