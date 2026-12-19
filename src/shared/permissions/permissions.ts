import type { ProjectRole, Visibility } from '@/shared/api/types';

export const ROLE_RANK: Record<ProjectRole, number> = {
  PLAYER: 10,
  VIEWER: 20,
  EDITOR: 30,
  ADMIN: 40,
  OWNER: 50,
};

export interface PermissionContext {
  role: ProjectRole;
  userId: string;
}

export interface VisibilityOwnedItem {
  visibility: Visibility;
  createdById: string;
}

export function hasMinRole(role: ProjectRole | null | undefined, minRole: ProjectRole): boolean {
  if (!role) return false;
  return ROLE_RANK[role] >= ROLE_RANK[minRole];
}

export function canWriteContent(role: ProjectRole | null | undefined): boolean {
  return hasMinRole(role, 'EDITOR');
}

export function canManageProject(role: ProjectRole | null | undefined): boolean {
  return hasMinRole(role, 'ADMIN');
}

export function isOwner(role: ProjectRole | null | undefined): boolean {
  return role === 'OWNER';
}

export function isPlayer(role: ProjectRole | null | undefined): boolean {
  return role === 'PLAYER';
}

/**
 * Espelho exato de AccessControlService.canReadItem no backend.
 */
export function canReadItem(ctx: PermissionContext, item: VisibilityOwnedItem): boolean {
  if (item.visibility === 'PRIVATE') {
    return item.createdById === ctx.userId;
  }
  if (item.visibility === 'TEAM') {
    return hasMinRole(ctx.role, 'VIEWER');
  }
  return true;
}

/**
 * Espelho exato de AccessControlService.canWriteItem no backend.
 */
export function canWriteItem(ctx: PermissionContext, item: VisibilityOwnedItem): boolean {
  if (!canWriteContent(ctx.role)) {
    return false;
  }
  if (item.visibility === 'PRIVATE') {
    return item.createdById === ctx.userId;
  }
  return true;
}

/**
 * Retorna a cor de destaque CSS associada a cada um dos 6 mundos (0 = Universo, 1..5 = Planetas).
 */
export function getWorldColorVar(orderIndex: number): string {
  const safeIndex = Math.max(0, Math.min(5, orderIndex));
  return `var(--world-${safeIndex})`;
}
