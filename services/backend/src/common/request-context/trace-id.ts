const TRACEPARENT_PATTERN = /^[\da-f]{2}-([\da-f]{32})-[\da-f]{16}-[\da-f]{2}$/i;

export function resolveTraceId(traceparent: string | undefined, fallback: string): string {
  if (!traceparent) {
    return fallback;
  }
  const match = TRACEPARENT_PATTERN.exec(traceparent.trim());
  if (!match?.[1] || match[1] === '0'.repeat(32)) {
    return fallback;
  }
  return match[1].toLowerCase();
}
