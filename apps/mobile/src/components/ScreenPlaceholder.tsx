import { View } from 'react-native';

import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';
import { EmptyState } from './EmptyState';

interface ScreenPlaceholderProps {
  title: string;
  description: string;
}

export function ScreenPlaceholder({ title, description }: ScreenPlaceholderProps) {
  const theme = useTheme();
  return (
    <View style={{ padding: theme.spacing[16], gap: theme.spacing[16] }}>
      <AppText accessibilityRole="header">{title}</AppText>
      <EmptyState heading={title} description={description} />
    </View>
  );
}
