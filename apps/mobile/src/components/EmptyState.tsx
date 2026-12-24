import { Pressable, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

interface EmptyStateProps {
  heading: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ heading, description, actionLabel, onAction }: EmptyStateProps) {
  const theme = useTheme();
  return (
    <View
      accessibilityRole="summary"
      style={{
        padding: theme.spacing[24],
        gap: theme.spacing[12],
        backgroundColor: theme.colors.surface.default,
        borderRadius: theme.radius.card,
        borderWidth: 1,
        borderColor: theme.colors.border.default,
      }}
    >
      <AppText accessibilityRole="header">{heading}</AppText>
      <AppText tone="secondary">{description}</AppText>
      {actionLabel && onAction ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={actionLabel}
          onPress={onAction}
          style={{
            minHeight: 48,
            minWidth: 48,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: theme.spacing[16],
            borderRadius: theme.radius.control,
            backgroundColor: theme.colors.action[600],
          }}
        >
          <AppText tone="inverse">{actionLabel}</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}
