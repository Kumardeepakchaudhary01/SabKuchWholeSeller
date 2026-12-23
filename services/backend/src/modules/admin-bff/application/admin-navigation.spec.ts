import {
  CANONICAL_ADMIN_NAVIGATION,
  DEFERRED_NAVIGATION_PERMISSIONS,
} from '../domain/admin-navigation';

describe('canonical Admin navigation', () => {
  it('uses the nine CONF-08 labels and does not invent missing permission codes', () => {
    expect(CANONICAL_ADMIN_NAVIGATION.map((item) => item.label)).toEqual([
      'Overview',
      'Buyers',
      'Sellers & Verification',
      'Products & Catalogue',
      'Orders & Fulfilment',
      'Finance',
      'Calls & Support',
      'Reports & Analytics',
      'Risk, Access & Settings',
    ]);
    expect(
      CANONICAL_ADMIN_NAVIGATION.filter((item) => item.permission === null).map((item) => item.id),
    ).toEqual(DEFERRED_NAVIGATION_PERMISSIONS.map((item) => item.navigationId));
  });
});
