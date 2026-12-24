import { Text } from 'react-native';
import { create, act, type ReactTestRenderer } from 'react-test-renderer';

import { MobileApp } from '../navigation/MobileApp';

/**
 * These assertions inspect mocked React Native host props.
 * They are not evidence of native layout, TalkBack, font rendering or safe-area behavior.
 */

interface HostNode {
  type?: string;
  props?: Record<string, unknown>;
  children?: unknown;
}

function flattenStyle(style: unknown): Record<string, unknown> {
  if (!style) {
    return {};
  }
  if (Array.isArray(style)) {
    return style.reduce<Record<string, unknown>>(
      (merged, entry) => ({ ...merged, ...flattenStyle(entry) }),
      {},
    );
  }
  if (typeof style === 'object') {
    return style as Record<string, unknown>;
  }
  return {};
}

function textFromHostChildren(children: unknown): string {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.map((child) => textFromHostChildren(child)).join('');
  }
  return '';
}

function collectHostNodes(node: unknown, type: string, acc: HostNode[] = []): HostNode[] {
  if (!node) {
    return acc;
  }
  if (Array.isArray(node)) {
    for (const child of node) {
      collectHostNodes(child, type, acc);
    }
    return acc;
  }
  if (typeof node !== 'object') {
    return acc;
  }
  const host = node as HostNode;
  if (host.type === type) {
    acc.push(host);
  }
  collectHostNodes(host.children, type, acc);
  return acc;
}

function renderApp(): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(<MobileApp />);
  });
  if (!renderer) {
    throw new Error('Renderer was not created');
  }
  return renderer;
}

describe('mobile layout contracts', () => {
  it('keeps role-switch and tab targets at the 48dp Android minimum in source styles', () => {
    const renderer = renderApp();
    const roleButton = renderer.root.findByProps({ accessibilityLabel: 'Show guest shell' });
    const homeTab = renderer.root.findByProps({ accessibilityLabel: 'Home' });
    const roleStyle = flattenStyle(roleButton.props.style);
    const tabStyle = flattenStyle(homeTab.props.style);

    expect(roleStyle.minHeight).toBe(48);
    expect(roleStyle.minWidth).toBe(48);
    expect(tabStyle.minHeight).toBe(48);
    expect(tabStyle.minWidth).toBe(48);
  });

  it('lets the bottom tab bar wrap instead of clipping labels', () => {
    const renderer = renderApp();
    const tablist = renderer.root.findByProps({ accessibilityRole: 'tablist' });
    expect(flattenStyle(tablist.props.style).flexWrap).toBe('wrap');
  });

  it('keeps bottom-tab labels on one line so large fonts do not split words', () => {
    const renderer = renderApp();
    const homeTab = renderer.root.findByProps({ accessibilityLabel: 'Home' });
    const tabText = homeTab.findByType(Text);
    expect(tabText.props.numberOfLines).toBe(1);
    expect(flattenStyle(homeTab.props.style).minHeight).toBe(48);
    expect(flattenStyle(homeTab.props.style).minWidth).toBe(48);
  });

  it('keeps the Seller purchase-orders tab accessible while using a short tab label', () => {
    const renderer = renderApp();
    const sellerButton = renderer.root.findByProps({ accessibilityLabel: 'Show seller shell' });
    act(() => {
      sellerButton.props.onPress();
    });
    const purchaseOrdersTab = renderer.root.findByProps({
      accessibilityLabel: 'Purchase orders',
    });
    expect(purchaseOrdersTab.props.accessibilityRole).toBe('tab');
    expect(JSON.stringify(renderer.toJSON())).toContain('Orders');
  });

  it('keeps dynamic font scaling enabled on shell text', () => {
    const renderer = renderApp();
    const textNodes = collectHostNodes(renderer.toJSON(), 'Text');
    expect(textNodes.length).toBeGreaterThan(0);
    for (const node of textNodes) {
      expect(node.props?.allowFontScaling).toBe(true);
    }
  });

  it('selects the bundled Devanagari family for the Hindi sample', () => {
    const renderer = renderApp();
    const hindi = collectHostNodes(renderer.toJSON(), 'Text').filter(
      (node) =>
        textFromHostChildren(node.children ?? node.props?.children) ===
        'थोक खरीद — Hindi shaping sample',
    );
    expect(hindi).toHaveLength(1);
    expect(flattenStyle(hindi[0]?.props?.style).fontFamily).toBe('NotoSansDevanagari-Regular');
  });

  it('wraps the native host in safe-area primitives and a scrollable shell body', () => {
    const tree = renderApp().toJSON();
    expect(collectHostNodes(tree, 'SafeAreaProvider').length).toBeGreaterThan(0);
    expect(collectHostNodes(tree, 'SafeAreaView').length).toBeGreaterThanOrEqual(2);
    expect(collectHostNodes(tree, 'ScrollView').length).toBeGreaterThan(0);
  });
});
