/**
 * DEVELOPMENT FIXTURE — not production authentication.
 * This object is a local navigation aid only. It is not a Cognito session,
 * does not prove identity, and must never be treated as authorization.
 */
export const DEVELOPMENT_SESSION_FIXTURE_MARKER =
  'DEVELOPMENT FIXTURE — not production authentication';

export type MobileShellRole = 'GUEST' | 'BUYER' | 'SELLER';

export interface DevelopmentNavigationFixture {
  marker: typeof DEVELOPMENT_SESSION_FIXTURE_MARKER;
  availableShells: MobileShellRole[];
  note: string;
}

export const DEVELOPMENT_NAVIGATION_FIXTURE: DevelopmentNavigationFixture = {
  marker: DEVELOPMENT_SESSION_FIXTURE_MARKER,
  availableShells: ['GUEST', 'BUYER', 'SELLER'],
  note: 'Client-side shell selection is navigation only. Backend-authorized active role remains authoritative.',
};
