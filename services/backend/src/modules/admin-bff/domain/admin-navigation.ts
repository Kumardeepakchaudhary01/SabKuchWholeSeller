export interface AdminNavigationItem {
  id: string;
  label: string;
  permission: string | null;
}

export const CANONICAL_ADMIN_NAVIGATION: AdminNavigationItem[] = [
  { id: 'overview', label: 'Overview', permission: 'admin.dashboard.read' },
  { id: 'buyers', label: 'Buyers', permission: 'admin.buyer.manage' },
  {
    id: 'sellers-verification',
    label: 'Sellers & Verification',
    permission: 'admin.seller.review',
  },
  { id: 'products-catalogue', label: 'Products & Catalogue', permission: null },
  { id: 'orders-fulfilment', label: 'Orders & Fulfilment', permission: 'admin.order.manage' },
  { id: 'finance', label: 'Finance', permission: 'admin.finance.read' },
  { id: 'calls-support', label: 'Calls & Support', permission: null },
  { id: 'reports-analytics', label: 'Reports & Analytics', permission: null },
  {
    id: 'risk-access-settings',
    label: 'Risk, Access & Settings',
    permission: 'admin.access.manage',
  },
];

export const DEFERRED_NAVIGATION_PERMISSIONS = [
  {
    navigationId: 'products-catalogue',
    reason: 'LLD §4.8 catalogue permission codes are not yet in the M4 permission catalogue.',
  },
  {
    navigationId: 'calls-support',
    reason: 'LLD §4.8 call/support permission codes are not yet in the M4 permission catalogue.',
  },
  {
    navigationId: 'reports-analytics',
    reason: 'LLD §4.8 report/export permission codes are not yet in the M4 permission catalogue.',
  },
] as const;
