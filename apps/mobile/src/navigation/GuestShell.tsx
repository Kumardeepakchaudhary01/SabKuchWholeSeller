import { GUEST_FUTURE_DESTINATIONS, GUEST_ROUTES } from './routes';
import { RoleShell } from './RoleShell';

export function GuestShell() {
  return (
    <RoleShell
      roleLabel="Guest"
      routes={GUEST_ROUTES}
      futureDestinations={GUEST_FUTURE_DESTINATIONS}
      placeholderDescription="Catalogue discovery and authentication journeys will be connected after their backend contracts exist. This shell does not load products or create a session."
    />
  );
}
