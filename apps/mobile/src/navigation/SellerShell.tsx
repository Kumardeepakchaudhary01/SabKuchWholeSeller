import { SELLER_FUTURE_DESTINATIONS, SELLER_ROUTES } from './routes';
import { RoleShell } from './RoleShell';

export function SellerShell() {
  return (
    <RoleShell
      roleLabel="Seller"
      routes={SELLER_ROUTES}
      futureDestinations={SELLER_FUTURE_DESTINATIONS}
      placeholderDescription="Seller onboarding, catalogue, stock and purchase-order workflows are not implemented in this milestone."
    />
  );
}
