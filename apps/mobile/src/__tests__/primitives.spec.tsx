import type { ReactElement } from 'react';
import { create, act, type ReactTestRenderer } from 'react-test-renderer';

import { EmptyState } from '../components/EmptyState';
import { ErrorState, sanitizeErrorMessage } from '../components/ErrorState';
import { LoadingState, SkeletonBlock } from '../components/LoadingState';
import { ThemeProvider } from '../theme/ThemeProvider';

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

function render(element: ReactElement): ReactTestRenderer {
  let renderer: ReactTestRenderer | undefined;
  act(() => {
    renderer = create(<ThemeProvider>{element}</ThemeProvider>);
  });
  if (!renderer) {
    throw new Error('Renderer was not created');
  }
  return renderer;
}

describe('mobile UI primitives', () => {
  it('exposes an accessible loading label', () => {
    const renderer = render(<LoadingState label="Loading catalogue" />);
    expect(renderer.root.findByProps({ accessibilityLabel: 'Loading catalogue' })).toBeTruthy();
    expect(
      render(<SkeletonBlock />).root.findByProps({ accessibilityLabel: 'Loading content' }),
    ).toBeTruthy();
  });

  it('renders an empty state with one next action', () => {
    const onAction = jest.fn();
    const renderer = render(
      <EmptyState
        heading="No saved searches"
        description="Search will be available after catalogue discovery is connected."
        actionLabel="Go to search"
        onAction={onAction}
      />,
    );
    const action = renderer.root.findByProps({ accessibilityLabel: 'Go to search' });
    act(() => {
      press(action);
    });
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('hides retry when retry is unsafe and sanitizes internal details', () => {
    const unsafe = render(
      <ErrorState
        message="Internal Server Error stack trace"
        retrySafe={false}
        onRetry={jest.fn()}
      />,
    );
    expect(JSON.stringify(unsafe.toJSON())).toContain('Something went wrong. Please try again.');
    expect(JSON.stringify(unsafe.toJSON())).not.toContain('Retry');
    expect(sanitizeErrorMessage('SQL exception')).toBe('Something went wrong. Please try again.');
  });

  it('shows retry only when retry is safe', () => {
    const onRetry = jest.fn();
    const renderer = render(<ErrorState retrySafe onRetry={onRetry} />);
    const retry = renderer.root.findByProps({ accessibilityLabel: 'Retry' });
    act(() => {
      press(retry);
    });
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
