import { BUYER_FUTURE_DESTINATIONS, BUYER_ROUTES } from './routes';
import { RoleShell } from './RoleShell';

export function BuyerShell() {
  return (
    <RoleShell
      roleLabel="Buyer"
      routes={BUYER_ROUTES}
      futureDestinations={BUYER_FUTURE_DESTINATIONS}
      placeholderDescription="Buyer commerce screens are not implemented in this milestone. Cart, checkout and orders remain unavailable until their APIs exist."
    />
  );
}
