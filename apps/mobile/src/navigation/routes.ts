export interface ShellRoute {
  id: string;
  /** Screen title and accessibility name. */
  label: string;
  /** Optional shorter bottom-tab label. Defaults to `label`. */
  tabLabel?: string;
}

export function tabLabelFor(route: ShellRoute): string {
  return route.tabLabel ?? route.label;
}

export const GUEST_ROUTES: ShellRoute[] = [
  { id: 'home', label: 'Home' },
  { id: 'categories', label: 'Categories' },
  { id: 'search', label: 'Search' },
  { id: 'sign-in', label: 'Sign in' },
];

export const BUYER_ROUTES: ShellRoute[] = [
  { id: 'home', label: 'Home' },
  { id: 'search', label: 'Search' },
  { id: 'cart', label: 'Cart' },
  { id: 'orders', label: 'Orders' },
  { id: 'account', label: 'Account' },
];

export const SELLER_ROUTES: ShellRoute[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'products', label: 'Products' },
  { id: 'purchase-orders', label: 'Purchase orders', tabLabel: 'Orders' },
  { id: 'account', label: 'Account' },
];

export const GUEST_FUTURE_DESTINATIONS = [
  'Location or PIN-code entry',
  'Product detail',
  'Sign-in prompt',
] as const;

export const BUYER_FUTURE_DESTINATIONS = [
  'Categories',
  'Product detail',
  'Quote and checkout',
  'Payment',
  'Shipment tracking',
  'OBD status',
  'Call request',
  'Complaints and exchange',
  'Invoices and receipts',
  'Business details',
  'Addresses',
  'Compliance details',
  'Notifications',
] as const;

export const SELLER_FUTURE_DESTINATIONS = [
  'Onboarding',
  'Verification status',
  'Document centre',
  'Seller profile',
  'Bank beneficiary',
  'Product editor',
  'Inventory adjustments',
  'Packing and dispatch',
  'Shipment tracking',
  'Payable summary',
  'Payout history',
  'Call schedule',
  'Notifications',
] as const;
