import { mergeAttributes, Node } from '@tiptap/core';
import type { ContentTargetType } from '@/shared/api/types';

export interface WikiLinkAttrs {
  targetType: ContentTargetType;
  targetId: string;
  label: string;
}

declare module '@tiptap/core' {
  interface Commands<ReturnType> {
    wikiLink: {
      insertWikiLink: (attrs: WikiLinkAttrs) => ReturnType;
    };
  }
}

/**
 * Nó TipTap inline `wikiLink` compatível com `extractWikiLinksFromTipTap` no backend.
 */
export const WikiLinkExtension = Node.create({
  name: 'wikiLink',
  group: 'inline',
  inline: true,
  atom: true,

  addAttributes() {
    return {
      targetType: { default: 'DOCUMENT' },
      targetId: { default: '' },
      label: { default: '' },
    };
  },

  parseHTML() {
    return [{ tag: 'span[data-wiki-link]' }];
  },

  renderHTML({ HTMLAttributes }) {
    const label = String(HTMLAttributes.label ?? '');
    return [
      'span',
      mergeAttributes(HTMLAttributes, {
        'data-wiki-link': 'true',
        class:
          'inline-flex items-center px-1.5 py-0.5 mx-0.5 bg-surface border border-accent-primary text-accent-primary text-sm font-semibold cursor-pointer',
      }),
      `[[${label}]]`,
    ];
  },

  addCommands() {
    return {
      insertWikiLink:
        (attrs: WikiLinkAttrs) =>
        ({ commands }) => {
          return commands.insertContent({
            type: this.name,
            attrs,
          });
        },
    };
  },
});
