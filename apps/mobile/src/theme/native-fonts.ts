const DEVANAGARI_PATTERN = /[\u0900-\u097F]/;

export function nativeFontFamilyForText(
  text: string,
  latinFamily: string,
  devanagariFamily: string,
): string {
  return DEVANAGARI_PATTERN.test(text) ? devanagariFamily : latinFamily;
}

export function textFromChildren(children: unknown): string {
  if (typeof children === 'string' || typeof children === 'number') {
    return String(children);
  }
  if (Array.isArray(children)) {
    return children.map((child) => textFromChildren(child)).join('');
  }
  return '';
}
