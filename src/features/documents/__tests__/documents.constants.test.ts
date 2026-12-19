import { describe, expect, it } from 'vitest';
import { extractReadableTextFromTipTap } from '../documents.constants';

describe('Documentos e Wiki-Links — Fase 7', () => {
  it('extrai texto legível incluindo nós [[wikiLink]] para comparação de versões', () => {
    const doc = {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 1 },
          content: [{ type: 'text', text: 'A Forja das Cinco Coroas' }],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Forjada por ' },
            {
              type: 'wikiLink',
              attrs: {
                targetType: 'ENTITY',
                targetId: '11111111-1111-4111-8111-111111111111',
                label: 'Tharion',
              },
            },
            { type: 'text', text: ' na Primeira Era.' },
          ],
        },
      ],
    };

    const text = extractReadableTextFromTipTap(doc);
    expect(text).toContain('A Forja das Cinco Coroas');
    expect(text).toContain('Forjada por [[Tharion]] na Primeira Era.');
  });
});
