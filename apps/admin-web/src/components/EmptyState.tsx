interface EmptyStateProps {
  heading: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({ heading, description, actionLabel, onAction }: EmptyStateProps) {
  return (
    <section className="sk-empty" aria-labelledby="empty-state-heading">
      <p className="sk-empty-kicker">Layout shell</p>
      <h2 id="empty-state-heading">{heading}</h2>
      <p>{description}</p>
      {actionLabel && onAction ? (
        <button type="button" onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </section>
  );
}
