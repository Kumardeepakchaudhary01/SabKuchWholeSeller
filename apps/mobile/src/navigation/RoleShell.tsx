import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '../components/AppText';
import { BottomNav } from '../components/BottomNav';
import { ScreenPlaceholder } from '../components/ScreenPlaceholder';
import { useTheme } from '../theme/ThemeProvider';
import type { ShellRoute } from './routes';

interface RoleShellProps {
  roleLabel: string;
  routes: ShellRoute[];
  futureDestinations: readonly string[];
  placeholderDescription: string;
}

export function RoleShell({
  roleLabel,
  routes,
  futureDestinations,
  placeholderDescription,
}: RoleShellProps) {
  const theme = useTheme();
  const initialRoute = routes[0];
  const [activeRouteId, setActiveRouteId] = useState(initialRoute?.id ?? '');
  const activeRoute = routes.find((route) => route.id === activeRouteId) ?? initialRoute;

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.colors.surface.canvas }}
      edges={['left', 'right', 'bottom']}
      accessibilityLabel={`${roleLabel} navigation shell`}
    >
      <View
        style={{
          backgroundColor: theme.colors.brand[950],
          paddingHorizontal: theme.spacing[16],
          paddingVertical: theme.spacing[12],
        }}
      >
        <AppText tone="inverse">SabKuch Wholesaler</AppText>
        <AppText tone="inverse">{roleLabel}</AppText>
      </View>
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: theme.spacing[24] }}>
        <ScreenPlaceholder
          title={activeRoute?.label ?? roleLabel}
          description={placeholderDescription}
        />
        <View style={{ paddingHorizontal: theme.spacing[16], gap: theme.spacing[8] }}>
          <AppText tone="secondary">Later journeys, not implemented in this milestone:</AppText>
          {futureDestinations.map((destination) => (
            <AppText key={destination} tone="muted">
              {destination}
            </AppText>
          ))}
        </View>
      </ScrollView>
      <BottomNav
        routes={routes}
        activeRouteId={activeRoute?.id ?? ''}
        onSelect={setActiveRouteId}
      />
    </SafeAreaView>
  );
}
