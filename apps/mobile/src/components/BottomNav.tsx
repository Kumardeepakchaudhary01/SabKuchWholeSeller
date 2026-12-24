import { useRef, useState } from 'react';
import { Pressable, View, type LayoutChangeEvent } from 'react-native';

import { tabLabelFor, type ShellRoute } from '../navigation/routes';
import { useTheme } from '../theme/ThemeProvider';
import { AppText } from './AppText';

interface BottomNavProps {
  routes: ShellRoute[];
  activeRouteId: string;
  onSelect: (routeId: string) => void;
}

export function BottomNav({ routes, activeRouteId, onSelect }: BottomNavProps) {
  const theme = useTheme();
  const tabTops = useRef<Record<string, number>>({});
  const barWidth = useRef(0);
  const [balanceWrap, setBalanceWrap] = useState(false);
  const balancedMinWidthPercent = `${100 / Math.ceil(routes.length / 2)}%`;

  function handleBarLayout(event: LayoutChangeEvent) {
    const nextWidth = event.nativeEvent.layout.width;
    if (barWidth.current !== 0 && Math.abs(barWidth.current - nextWidth) > 1) {
      tabTops.current = {};
      setBalanceWrap(false);
    }
    barWidth.current = nextWidth;
  }

  function handleTabLayout(routeId: string, event: LayoutChangeEvent) {
    tabTops.current[routeId] = event.nativeEvent.layout.y;
    if (Object.keys(tabTops.current).length < routes.length) {
      return;
    }

    const tops = routes.map((route) => tabTops.current[route.id] ?? 0);
    const firstTop = tops[0] ?? 0;
    const wrappedTabs = tops.filter((top) => top > firstTop + 1);
    const orphanLastRow = wrappedTabs.length === 1 && routes.length > 2;
    if (orphanLastRow && !balanceWrap) {
      setBalanceWrap(true);
    }
  }

  return (
    <View
      accessibilityRole="tablist"
      onLayout={handleBarLayout}
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap',
        borderTopWidth: 1,
        borderTopColor: theme.colors.border.default,
        backgroundColor: theme.colors.surface.default,
      }}
    >
      {routes.map((route) => {
        const selected = route.id === activeRouteId;
        const tabLabel = tabLabelFor(route);
        return (
          <Pressable
            key={route.id}
            accessibilityRole="tab"
            accessibilityLabel={route.label}
            accessibilityState={{ selected }}
            onLayout={(event) => handleTabLayout(route.id, event)}
            onPress={() => onSelect(route.id)}
            style={{
              flexGrow: 1,
              flexShrink: 0,
              minHeight: 48,
              minWidth: balanceWrap ? balancedMinWidthPercent : 48,
              alignItems: 'center',
              justifyContent: 'center',
              paddingHorizontal: theme.spacing[8],
              paddingVertical: theme.spacing[8],
              backgroundColor: selected
                ? theme.colors.surface.subtle
                : theme.colors.surface.default,
            }}
          >
            <AppText
              tone={selected ? 'primary' : 'secondary'}
              numberOfLines={1}
              style={{ textAlign: 'center' }}
            >
              {tabLabel}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}
