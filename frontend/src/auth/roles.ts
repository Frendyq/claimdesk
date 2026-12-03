import keycloak from '../keycloak';
import {
  extractRoles,
  getAuthorizedHomePathForRoles,
  hasRole,
  isClientSession,
  isStaffRoles,
} from './role-utils.js';

export {
  STAFF_ROLES,
  normalizeRole,
  extractRoles,
  hasRole,
  isStaffRoles,
  isClientSession,
  getAuthorizedHomePathForRoles,
} from './role-utils.js';

export function getUserRoles(): string[] {
  return extractRoles((keycloak.tokenParsed as unknown) ?? {});
}

export function hasUserRole(role: string): boolean {
  return hasRole(getUserRoles(), role);
}

export function isStaffUser(): boolean {
  return isStaffRoles(getUserRoles());
}

export function isChiefUser(): boolean {
  return hasUserRole('chief');
}

export function isClientUser(): boolean {
  return isClientSession(Boolean(keycloak.authenticated), getUserRoles());
}

export function getAuthorizedHomePath(): string {
  return getAuthorizedHomePathForRoles(getUserRoles());
}
