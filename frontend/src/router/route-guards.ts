export type StaffRouteDecision =
  | { type: 'login'; redirectUri: string }
  | { type: 'redirect'; to: string }
  | { type: 'allow' };

interface ResolveStaffRouteDecisionInput {
  authenticated: boolean;
  isStaff: boolean;
  allowClient?: boolean;
  currentUrl: string;
  homePath: string;
}

interface ResolvePostLoginPathInput {
  authenticated: boolean;
  homePath: string;
}

export function resolveStaffRouteDecision({
  authenticated,
  isStaff,
  allowClient = false,
  currentUrl,
  homePath,
}: ResolveStaffRouteDecisionInput): StaffRouteDecision {
  if (!authenticated) {
    return {
      type: 'login',
      redirectUri: currentUrl,
    };
  }

  if (!allowClient && !isStaff) {
    return {
      type: 'redirect',
      to: homePath,
    };
  }

  return { type: 'allow' };
}

export function resolvePostLoginPath({ authenticated, homePath }: ResolvePostLoginPathInput): string {
  return authenticated ? homePath : '/';
}
