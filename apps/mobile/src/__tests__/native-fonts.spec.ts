import { nativeFontFamilyForText, textFromChildren } from '../theme/native-fonts';

describe('native font family selection', () => {
  it('uses Inter for Latin text and Noto Sans Devanagari for Hindi text', () => {
    expect(nativeFontFamilyForText('SabKuch', 'Inter-Regular', 'NotoSansDevanagari-Regular')).toBe(
      'Inter-Regular',
    );
    expect(nativeFontFamilyForText('थोक खरीद', 'Inter-Regular', 'NotoSansDevanagari-Regular')).toBe(
      'NotoSansDevanagari-Regular',
    );
  });

  it('reads nested text children for font selection', () => {
    expect(textFromChildren(['थोक', ' खरीद'])).toBe('थोक खरीद');
  });
});
