import type { TimelineEventType, TimelineLinkType } from '@/shared/api/types';

export const EVENT_TYPE_LABELS: Record<TimelineEventType, string> = {
  WAR: 'Guerra',
  FOUNDATION: 'Fundação',
  CATACLYSM: 'Cataclismo',
  TREATY: 'Tratado',
  BIRTH: 'Nascimento',
  DEATH: 'Morte',
  CORONATION: 'Coroação',
  DISCOVERY: 'Descoberta',
  MIGRATION: 'Migração',
  RELIGIOUS: 'Religioso',
  POLITICAL: 'Político',
  CUSTOM: 'Personalizado',
};

export const EVENT_TYPE_COLOR_VARS: Record<TimelineEventType, string> = {
  WAR: 'var(--event-war)',
  FOUNDATION: 'var(--event-foundation)',
  CATACLYSM: 'var(--event-cataclysm)',
  TREATY: 'var(--event-treaty)',
  BIRTH: 'var(--event-birth)',
  DEATH: 'var(--event-death)',
  CORONATION: 'var(--event-coronation)',
  DISCOVERY: 'var(--event-discovery)',
  MIGRATION: 'var(--event-migration)',
  RELIGIOUS: 'var(--event-religious)',
  POLITICAL: 'var(--event-political)',
  CUSTOM: 'var(--event-custom)',
};

export const ALL_EVENT_TYPES: TimelineEventType[] = [
  'WAR',
  'FOUNDATION',
  'CATACLYSM',
  'TREATY',
  'BIRTH',
  'DEATH',
  'CORONATION',
  'DISCOVERY',
  'MIGRATION',
  'RELIGIOUS',
  'POLITICAL',
  'CUSTOM',
];

export const LINK_TYPE_LABELS: Record<TimelineLinkType, string> = {
  COSMIC_LINK: 'Vínculo Cósmico (Universo)',
  CAUSED_BY: 'Causado por',
  FOLLOWED_BY: 'Seguido por',
  PART_OF: 'Parte de',
  RELATED: 'Relacionado',
};

export const ALL_LINK_TYPES: TimelineLinkType[] = [
  'COSMIC_LINK',
  'CAUSED_BY',
  'FOLLOWED_BY',
  'PART_OF',
  'RELATED',
];
