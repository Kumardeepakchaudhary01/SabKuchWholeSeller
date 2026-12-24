import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { AppText } from '../components/AppText';
import { ThemeProvider, useTheme } from '../theme/ThemeProvider';
import { BuyerShell } from './BuyerShell';
import {
  DEVELOPMENT_NAVIGATION_FIXTURE,
  DEVELOPMENT_SESSION_FIXTURE_MARKER,
  type MobileShellRole,
} from './dev-session-fixture';
import { GuestShell } from './GuestShell';
import { SellerShell } from './SellerShell';

export function MobileApp() {
  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <MobileAppInner />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

const showDevelopmentNavigationFixture = typeof __DEV__ === 'boolean' ? __DEV__ : false;

function MobileAppInner() {
  const theme = useTheme();
  const [shellRole, setShellRole] = useState<MobileShellRole>('GUEST');

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.colors.surface.canvas }}
      edges={['top', 'left', 'right']}
    >
      {showDevelopmentNavigationFixture ? (
        <View
          style={{
            padding: theme.spacing[12],
            gap: theme.spacing[8],
            backgroundColor: theme.colors.surface.subtle,
            borderBottomWidth: 1,
            borderBottomColor: theme.colors.border.default,
          }}
        >
          <AppText tone="secondary">{DEVELOPMENT_SESSION_FIXTURE_MARKER}</AppText>
          <AppText tone="muted">{DEVELOPMENT_NAVIGATION_FIXTURE.note}</AppText>
          <AppText>थोक खरीद — Hindi shaping sample</AppText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing[8] }}>
            {DEVELOPMENT_NAVIGATION_FIXTURE.availableShells.map((role) => (
              <Pressable
                key={role}
                accessibilityRole="button"
                accessibilityLabel={`Show ${role.toLowerCase()} shell`}
                accessibilityState={{ selected: shellRole === role }}
                onPress={() => setShellRole(role)}
                style={{
                  minHeight: 48,
                  minWidth: 48,
                  paddingHorizontal: theme.spacing[12],
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderRadius: theme.radius.control,
                  borderWidth: 1,
                  borderColor:
                    shellRole === role ? theme.colors.border.focus : theme.colors.border.default,
                  backgroundColor: theme.colors.surface.default,
                }}
              >
                <AppText>{role}</AppText>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      {shellRole === 'GUEST' ? <GuestShell key="guest-shell" /> : null}
      {shellRole === 'BUYER' ? <BuyerShell key="buyer-shell" /> : null}
      {shellRole === 'SELLER' ? <SellerShell key="seller-shell" /> : null}
    </SafeAreaView>
  );
}
