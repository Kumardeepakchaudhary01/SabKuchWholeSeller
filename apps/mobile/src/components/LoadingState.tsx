import { ActivityIndicator, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

export function LoadingState({ label = 'Loading' }: { label?: string }) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityLiveRegion="polite"
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        padding: theme.spacing[24],
        gap: theme.spacing[12],
      }}
    >
      <ActivityIndicator color={theme.colors.action[600]} />
      <AppText tone="secondary">{label}</AppText>
    </View>
  );
}

export function SkeletonBlock({ label = 'Loading content' }: { label?: string }) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      style={{
        height: theme.spacing[48],
        borderRadius: theme.radius.control,
        backgroundColor: theme.colors.surface.subtle,
        borderWidth: 1,
        borderColor: theme.colors.border.default,
      }}
    />
  );
}
