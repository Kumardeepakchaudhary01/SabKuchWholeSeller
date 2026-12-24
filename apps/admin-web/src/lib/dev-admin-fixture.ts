/**
 * DEVELOPMENT FIXTURE — not production authentication.
 * This fixture only drives shell presentation. It is not an Admin session,
 * does not store tokens, and is not authorization.
 */
export const DEVELOPMENT_ADMIN_FIXTURE_MARKER =
  'DEVELOPMENT FIXTURE — not production authentication';

export const DEVELOPMENT_ADMIN_NAV_FIXTURE = {
  marker: DEVELOPMENT_ADMIN_FIXTURE_MARKER,
  displayName: 'Development Admin',
  grantedPermissions: [
    'admin.dashboard.read',
    'admin.buyer.manage',
    'admin.seller.review',
    'admin.order.manage',
    'admin.finance.read',
    'admin.access.manage',
  ],
  note: 'Navigation visibility is not authorization. Backend permission checks remain authoritative.',
} as const;
