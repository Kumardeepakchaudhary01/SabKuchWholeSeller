const SENSITIVE_KEY_PATTERN =
  /(otp|password|passwd|secret|token|authorization|cookie|pan|cvv|card|bank|accountnumber|account_number|ifsc|kyc|aadhaar|address|refresh)/i;

const REDACTED = '[REDACTED]';

export function redactValue(key: string, value: unknown): unknown {
  if (SENSITIVE_KEY_PATTERN.test(key)) {
    return REDACTED;
  }

  if (Array.isArray(value)) {
    return value.map((item, index) => redactValue(String(index), item));
  }

  if (value !== null && typeof value === 'object') {
    return redactRecord(value as Record<string, unknown>);
  }

  return value;
}

export function redactRecord(input: Record<string, unknown>): Record<string, unknown> {
  const output: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(input)) {
    output[key] = redactValue(key, value);
  }
  return output;
}
