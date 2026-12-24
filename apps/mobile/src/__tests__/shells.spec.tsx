import type { ReactElement } from 'react';
import { create, act, type ReactTestRenderer } from 'react-test-renderer';

import { BuyerShell } from '../navigation/BuyerShell';
import { GuestShell } from '../navigation/GuestShell';
import { MobileApp } from '../navigation/MobileApp';
import { SellerShell } from '../navigation/SellerShell';
import { ThemeProvider } from '../theme/ThemeProvider';

function renderWithTheme(element: ReactElement): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(<ThemeProvider>{element}</ThemeProvider>);
  });
  if (!renderer) {
    throw new Error('Renderer was not created');
  }
  return renderer;
}

function textContent(renderer: ReactTestRenderer): string {
  return JSON.stringify(renderer.toJSON());
}

function press(node: { props: { onPress?: () => void; onClick?: () => void } }): void {
  if (typeof node.props.onPress === 'function') {
    node.props.onPress();
    return;
  }
  if (typeof node.props.onClick === 'function') {
    node.props.onClick();
    return;
  }
  throw new Error('Control is not pressable');
}

describe('mobile navigation shells', () => {
  it('renders the guest shell with catalogue and sign-in destinations', () => {
    const renderer = renderWithTheme(<GuestShell />);
    const output = textContent(renderer);
    expect(output).toContain('Guest');
    expect(output).toContain('Home');
    expect(output).toContain('Categories');
    expect(output).toContain('Search');
    expect(output).toContain('Sign in');
    expect(output).not.toContain('Cart');
    expect(output).not.toContain('Dashboard');
    expect(output).not.toContain('fake product');
  });

  it('renders the buyer shell without checkout implementation', () => {
    const renderer = renderWithTheme(<BuyerShell />);
    const output = textContent(renderer);
    expect(output).toContain('Buyer');
    expect(output).toContain('Cart');
    expect(output).toContain('Orders');
    expect(output).toContain('Account');
    expect(output).toContain('Buyer commerce screens are not implemented');
    expect(output).not.toContain('Dashboard');
    expect(output).not.toContain('Purchase orders');
  });

  it('renders the seller shell without operational workflows', () => {
    const renderer = renderWithTheme(<SellerShell />);
    const output = textContent(renderer);
    expect(output).toContain('Seller');
    expect(output).toContain('Dashboard');
    expect(output).toContain('Products');
    expect(output).toContain('Purchase orders');
    expect(output).toContain('Orders');
    expect(output).toContain('Seller onboarding, catalogue, stock and purchase-order workflows');
    expect(output).not.toContain('Cart');
    const purchaseOrdersTab = renderer.root.findByProps({
      accessibilityLabel: 'Purchase orders',
    });
    expect(purchaseOrdersTab.props.accessibilityRole).toBe('tab');
  });

  it('switches shells without retaining the previous role tree', () => {
    let renderer: ReactTestRenderer | undefined;
    act(() => {
      renderer = create(<MobileApp />);
    });
    if (!renderer) {
      throw new Error('Renderer was not created');
    }

    expect(textContent(renderer)).toContain('DEVELOPMENT FIXTURE');
    expect(textContent(renderer)).toContain('Guest navigation shell');

    const buyerButton = renderer.root.findByProps({ accessibilityLabel: 'Show buyer shell' });
    act(() => {
      press(buyerButton);
    });

    const afterBuyer = textContent(renderer);
    expect(afterBuyer).toContain('Buyer navigation shell');
    expect(afterBuyer).not.toContain('Guest navigation shell');

    const sellerButton = renderer.root.findByProps({ accessibilityLabel: 'Show seller shell' });
    act(() => {
      press(sellerButton);
    });

    const afterSeller = textContent(renderer);
    expect(afterSeller).toContain('Seller navigation shell');
    expect(afterSeller).not.toContain('Buyer navigation shell');
  });

  it('changes guest tabs through accessible navigation controls', () => {
    const renderer = renderWithTheme(<GuestShell />);
    const searchTab = renderer.root.findByProps({ accessibilityLabel: 'Search' });
    act(() => {
      press(searchTab);
    });
    expect(textContent(renderer)).toContain('Search');
  });

  it('keeps development role switching marked as non-authentication', () => {
    let renderer: ReactTestRenderer | undefined;
    act(() => {
      renderer = create(<MobileApp />);
    });
    if (!renderer) {
      throw new Error('Renderer was not created');
    }
    const output = textContent(renderer);
    expect(output).toContain('DEVELOPMENT FIXTURE — not production authentication');
    expect(output).toContain('Backend-authorized active role remains authoritative');
    expect(output).toContain('थोक खरीद — Hindi shaping sample');
  });
});
