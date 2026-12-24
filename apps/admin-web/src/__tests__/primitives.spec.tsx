import '@testing-library/jest-dom';
import { fireEvent, render, screen } from '@testing-library/react';

import { EmptyState } from '../components/EmptyState';
import { ErrorState, sanitizeErrorMessage } from '../components/ErrorState';
import { LoadingState, SkeletonBlock } from '../components/LoadingState';

describe('admin UI primitives', () => {
  it('exposes accessible loading labels', () => {
    render(<LoadingState label="Loading overview" />);
    expect(screen.getByRole('status', { name: 'Loading overview' })).toBeInTheDocument();
    render(<SkeletonBlock />);
    expect(screen.getByRole('status', { name: 'Loading content' })).toBeInTheDocument();
  });

  it('renders an empty state with one next action', () => {
    const onAction = jest.fn();
    render(
      <EmptyState
        heading="No queue items"
        description="Operational queues will appear after their backend contracts exist."
        actionLabel="Refresh later"
        onAction={onAction}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Refresh later' }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it('sanitizes internal errors and shows retry only when safe', () => {
    const onRetry = jest.fn();
    const { rerender } = render(
      <ErrorState message="Internal Server Error stack" retrySafe={false} onRetry={onRetry} />,
    );
    expect(screen.getByText('Something went wrong. Please try again.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Retry' })).not.toBeInTheDocument();
    expect(sanitizeErrorMessage('SQL exception')).toBe('Something went wrong. Please try again.');

    rerender(<ErrorState retrySafe onRetry={onRetry} />);
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
