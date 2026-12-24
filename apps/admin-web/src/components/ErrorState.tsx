interface ErrorStateProps {
  message?: string;
  retrySafe?: boolean;
  onRetry?: () => void;
}

const SAFE_ERROR_MESSAGE = 'Something went wrong. Please try again.';

export function sanitizeErrorMessage(message: string): string {
  if (/stack|exception|sql|trace|internal server/i.test(message)) {
    return SAFE_ERROR_MESSAGE;
  }
  return message;
}

export function ErrorState({
  message = SAFE_ERROR_MESSAGE,
  retrySafe = false,
  onRetry,
}: ErrorStateProps) {
  return (
    <section className="sk-error" role="alert" aria-labelledby="error-state-heading">
      <h2 id="error-state-heading">Unable to load this page</h2>
      <p>{sanitizeErrorMessage(message)}</p>
      {retrySafe && onRetry ? (
        <button type="button" onClick={onRetry}>
          Retry
        </button>
      ) : null}
    </section>
  );
}
