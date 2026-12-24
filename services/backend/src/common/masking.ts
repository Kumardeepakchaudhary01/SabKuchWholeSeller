export function maskIdentifier(value: string, visibleSuffix = 4): string {
  const trimmed = value.replace(/\s+/g, '');
  if (trimmed.length <= visibleSuffix) {
    return '*'.repeat(trimmed.length);
  }
  return `${'*'.repeat(Math.max(trimmed.length - visibleSuffix, 4))}${trimmed.slice(-visibleSuffix)}`;
}

export function accountSuffix(accountNumber: string): string {
  return accountNumber.replace(/\s+/g, '').slice(-4);
}
