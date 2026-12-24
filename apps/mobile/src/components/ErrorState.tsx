import { Pressable, View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

interface ErrorStateProps {
  message?: string;
  retrySafe?: boolean;
  onRetry?: () => void;
}

const SAFE_ERROR_MESSAGE = 'Something went wrong. Please try again.';

export function ErrorState({
  message = SAFE_ERROR_MESSAGE,
  retrySafe = false,
  onRetry,
}: ErrorStateProps) {
  const theme = useTheme();
  const safeMessage = sanitizeErrorMessage(message);

  return (
    <View
      accessibilityRole="alert"
      accessibilityLiveRegion="assertive"
      style={{
        padding: theme.spacing[24],
        gap: theme.spacing[12],
        backgroundColor: theme.colors.surface.default,
        borderRadius: theme.radius.card,
        borderWidth: 1,
        borderColor: theme.colors.status.danger,
      }}
    >
      <AppText accessibilityRole="header">Unable to load this screen</AppText>
      <AppText tone="secondary">{safeMessage}</AppText>
      {retrySafe && onRetry ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Retry"
          onPress={onRetry}
          style={{
            minHeight: 48,
            minWidth: 48,
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: theme.spacing[16],
            borderRadius: theme.radius.control,
            borderWidth: 1,
            borderColor: theme.colors.action[600],
          }}
        >
          <AppText>Retry</AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function sanitizeErrorMessage(message: string): string {
  if (/stack|exception|sql|trace|internal server/i.test(message)) {
    return SAFE_ERROR_MESSAGE;
  }
  return message;
}
