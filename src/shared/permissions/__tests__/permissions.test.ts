import { describe, expect, it } from 'vitest';
import {
  canManageProject,
  canReadItem,
  canWriteContent,
  canWriteItem,
  hasMinRole,
} from '../permissions';

describe('Permissions — espelho do AccessControlService', () => {
  it('respeita hierarquia de papéis', () => {
    expect(hasMinRole('OWNER', 'ADMIN')).toBe(true);
    expect(hasMinRole('ADMIN', 'EDITOR')).toBe(true);
    expect(hasMinRole('EDITOR', 'ADMIN')).toBe(false);
    expect(canWriteContent('VIEWER')).toBe(false);
    expect(canWriteContent('EDITOR')).toBe(true);
    expect(canManageProject('EDITOR')).toBe(false);
    expect(canManageProject('ADMIN')).toBe(true);
  });

  it('restringe PLAYER estritamente a REVEALED e PRIVATE próprio', () => {
    const playerCtx = { role: 'PLAYER' as const, userId: 'player-1' };
    expect(canReadItem(playerCtx, { visibility: 'REVEALED', createdById: 'gm-1' })).toBe(true);
    expect(canReadItem(playerCtx, { visibility: 'TEAM', createdById: 'gm-1' })).toBe(false);
    expect(canReadItem(playerCtx, { visibility: 'PRIVATE', createdById: 'gm-1' })).toBe(false);
    expect(canReadItem(playerCtx, { visibility: 'PRIVATE', createdById: 'player-1' })).toBe(true);
  });

  it('impede edição de item PRIVATE de outro usuário mesmo para OWNER', () => {
    const ownerCtx = { role: 'OWNER' as const, userId: 'owner-1' };
    expect(canReadItem(ownerCtx, { visibility: 'PRIVATE', createdById: 'editor-2' })).toBe(false);
    expect(canWriteItem(ownerCtx, { visibility: 'PRIVATE', createdById: 'editor-2' })).toBe(false);
    expect(canWriteItem(ownerCtx, { visibility: 'TEAM', createdById: 'editor-2' })).toBe(true);
  });
});
