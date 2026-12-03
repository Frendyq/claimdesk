export const STAFF_ROLES = ['chief', 'lawyer', 'consultant', 'admin'] as const;

type TokenShape = {
  realm_access?: {
    roles?: unknown[];
  };
  resource_access?: Record<string, { roles?: unknown[] }>;
};

export function normalizeRole(role: unknown): string | null {
  if (typeof role !== 'string') {
    return null;
  }

  const normalized = role.trim().toLowerCase();
  return normalized || null;
}

export function extractRoles(parsed: unknown): string[] {
  const token = (parsed ?? {}) as TokenShape;
  const seen = new Set<string>();
  const roles: string[] = [];

  const pushRole = (role: unknown) => {
    const normalized = normalizeRole(role);
    if (!normalized || seen.has(normalized)) {
      return;
    }

    seen.add(normalized);
    roles.push(normalized);
  };

  for (const role of token.realm_access?.roles ?? []) {
    pushRole(role);
  }

  for (const resource of Object.values(token.resource_access ?? {})) {
    for (const role of resource?.roles ?? []) {
      pushRole(role);
    }
  }

  return roles;
}

export function hasRole(roles: readonly string[], role: string): boolean {
  const normalized = normalizeRole(role);
  if (!normalized) {
    return false;
  }

  return roles.some((currentRole) => normalizeRole(currentRole) === normalized);
}

export function isStaffRoles(roles: readonly string[]): boolean {
  return roles.some((role) => {
    const normalized = normalizeRole(role);
    return normalized ? STAFF_ROLES.includes(normalized as (typeof STAFF_ROLES)[number]) : false;
  });
}

export function isClientSession(authenticated: boolean, roles: readonly string[]): boolean {
  return Boolean(authenticated) && !isStaffRoles(roles);
}

export function getAuthorizedHomePathForRoles(roles: readonly string[]): string {
  return isStaffRoles(roles) ? '/staff/dashboard' : '/client/cabinet';
}
