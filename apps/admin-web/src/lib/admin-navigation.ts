export interface AdminNavigationItem {
  id: string;
  label: string;
  permission: string | null;
  group: string;
}

/**
 * Presentation copy of the M5/LLD canonical Admin navigation.
 * Visibility is a UX aid only. Backend permission checks remain authoritative.
 */
export const CANONICAL_ADMIN_NAVIGATION: AdminNavigationItem[] = [
  { id: 'overview', label: 'Overview', permission: 'admin.dashboard.read', group: 'Operations' },
  { id: 'buyers', label: 'Buyers', permission: 'admin.buyer.manage', group: 'Directory' },
  {
    id: 'sellers-verification',
    label: 'Sellers & Verification',
    permission: 'admin.seller.review',
    group: 'Directory',
  },
  {
    id: 'products-catalogue',
    label: 'Products & Catalogue',
    permission: null,
    group: 'Catalogue',
  },
  {
    id: 'orders-fulfilment',
    label: 'Orders & Fulfilment',
    permission: 'admin.order.manage',
    group: 'Operations',
  },
  { id: 'finance', label: 'Finance', permission: 'admin.finance.read', group: 'Finance' },
  { id: 'calls-support', label: 'Calls & Support', permission: null, group: 'Support' },
  { id: 'reports-analytics', label: 'Reports & Analytics', permission: null, group: 'Insights' },
  {
    id: 'risk-access-settings',
    label: 'Risk, Access & Settings',
    permission: 'admin.access.manage',
    group: 'Control',
  },
];

export function visibleAdminNavigation(
  grantedPermissions: readonly string[],
): AdminNavigationItem[] {
  return CANONICAL_ADMIN_NAVIGATION.filter(
    (item) => item.permission !== null && grantedPermissions.includes(item.permission),
  );
}

export function deferredAdminNavigation(): AdminNavigationItem[] {
  return CANONICAL_ADMIN_NAVIGATION.filter((item) => item.permission === null);
}

export function groupAdminNavigation(items: AdminNavigationItem[]): Array<{
  group: string;
  items: AdminNavigationItem[];
}> {
  const groups: Array<{ group: string; items: AdminNavigationItem[] }> = [];
  for (const item of items) {
    const existing = groups.find((entry) => entry.group === item.group);
    if (existing) {
      existing.items.push(item);
    } else {
      groups.push({ group: item.group, items: [item] });
    }
  }
  return groups;
}
