import type { EntityType, RelationshipType } from '@/shared/api/types';

export const ENTITY_TYPE_LABELS: Record<EntityType, string> = {
  CHARACTER: 'Personagem',
  HOUSE: 'Casa Nobre',
  FACTION: 'Facção',
  RACE: 'Raça',
  CREATURE: 'Criatura',
  LOCATION: 'Local',
  ITEM: 'Item',
  RELIGION: 'Religião',
  DEITY: 'Divindade',
  CUSTOM: 'Personalizado',
};

export const ALL_ENTITY_TYPES: EntityType[] = [
  'CHARACTER',
  'HOUSE',
  'FACTION',
  'RACE',
  'CREATURE',
  'LOCATION',
  'ITEM',
  'RELIGION',
  'DEITY',
  'CUSTOM',
];

export const RELATIONSHIP_TYPE_LABELS: Record<RelationshipType, string> = {
  PARENT: 'Pai / Mãe de',
  CHILD: 'Filho(a) de',
  SPOUSE: 'Cônjuge de',
  SIBLING: 'Irmão / Irmã de',
  ALLY: 'Aliado de',
  ENEMY: 'Inimigo de',
  MENTOR: 'Mentor de',
  APPRENTICE: 'Aprendiz de',
  MEMBER_OF: 'Membro de',
  LEADER_OF: 'Líder de',
  VASSAL_OF: 'Vassalo de',
  CREATOR_OF: 'Criador de',
  OWNER_OF: 'Portador de',
  WORSHIPS: 'Venera',
  CUSTOM: 'Relação Personalizada',
};

export const ALL_RELATIONSHIP_TYPES: RelationshipType[] = [
  'PARENT',
  'CHILD',
  'SPOUSE',
  'SIBLING',
  'ALLY',
  'ENEMY',
  'MENTOR',
  'APPRENTICE',
  'MEMBER_OF',
  'LEADER_OF',
  'VASSAL_OF',
  'CREATOR_OF',
  'OWNER_OF',
  'WORSHIPS',
  'CUSTOM',
];
