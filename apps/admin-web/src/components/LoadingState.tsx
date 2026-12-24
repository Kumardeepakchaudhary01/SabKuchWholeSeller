interface LoadingStateProps {
  label?: string;
}

export function LoadingState({ label = 'Loading' }: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="sk-loading">
      <span className="sk-loading-indicator" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}

export function SkeletonBlock({ label = 'Loading content' }: LoadingStateProps) {
  return <div role="status" aria-label={label} className="sk-skeleton" />;
}
