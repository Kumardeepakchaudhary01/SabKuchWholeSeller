/* eslint-disable @typescript-eslint/no-require-imports */
const React = require('react');

function createHost(name) {
  return function HostComponent(props) {
    const { children, ...rest } = props;
    return React.createElement(name, rest, children);
  };
}

const Pressable = function Pressable(props) {
  const { children, onPress, disabled, accessibilityRole, accessibilityLabel, accessibilityState } =
    props;
  return React.createElement(
    'Pressable',
    {
      ...props,
      accessibilityRole: accessibilityRole ?? 'button',
      accessibilityLabel,
      accessibilityState: { ...(accessibilityState ?? {}), disabled: Boolean(disabled) },
      onClick: disabled ? undefined : onPress,
    },
    typeof children === 'function' ? children({ pressed: false }) : children,
  );
};

module.exports = {
  View: createHost('View'),
  Text: createHost('Text'),
  ScrollView: createHost('ScrollView'),
  SafeAreaView: createHost('SafeAreaView'),
  Pressable,
  ActivityIndicator: createHost('ActivityIndicator'),
  StyleSheet: {
    create: (styles) => styles,
    flatten: (style) => style,
    hairlineWidth: 1,
  },
  Platform: {
    OS: 'android',
    select: (specifics) => specifics.android ?? specifics.default,
  },
  useWindowDimensions: () => ({ width: 360, height: 740, scale: 2, fontScale: 1 }),
  AccessibilityInfo: {
    isReduceMotionEnabled: async () => false,
  },
};
