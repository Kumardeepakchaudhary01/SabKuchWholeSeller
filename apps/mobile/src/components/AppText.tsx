import type { ReactNode } from 'react';
import { Text, type TextProps } from 'react-native';

import { nativeFontFamilyForText, textFromChildren } from '../theme/native-fonts';
import { useTheme } from '../theme/ThemeProvider';

interface AppTextProps extends TextProps {
  children?: ReactNode;
  tone?: 'primary' | 'secondary' | 'muted' | 'inverse';
  numeric?: boolean;
}

export function AppText({
  tone = 'primary',
  numeric = false,
  style,
  children,
  ...rest
}: AppTextProps) {
  const theme = useTheme();
  const color =
    tone === 'inverse'
      ? theme.colors.surface.default
      : tone === 'secondary'
        ? theme.colors.text.secondary
        : tone === 'muted'
          ? theme.colors.text.muted
          : theme.colors.text.primary;
  const fontFamily = nativeFontFamilyForText(
    textFromChildren(children),
    theme.typography.fontFamily,
    theme.typography.devanagariFontFamily,
  );

  return (
    <Text
      allowFontScaling
      {...rest}
      style={[
        {
          color,
          fontFamily,
          fontSize: theme.typography.bodySize,
        },
        numeric ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}
