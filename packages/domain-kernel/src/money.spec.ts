import { DomainError } from './errors';
import { Money } from './money';

describe('Money', () => {
  it('adds and subtracts integer paise without floating point', () => {
    const list = Money.inrPaise(10_000);
    const markup = Money.inrPaise(500);
    const buyer = list.add(markup);

    expect(buyer.amountMinor).toBe(10_500n);
    expect(buyer.currencyCode).toBe('INR');
    expect(buyer.subtract(markup).equals(list)).toBe(true);
  });

  it('rejects fractional, unsafe and negative amounts', () => {
    expect(() => Money.inrPaise(10.5)).toThrow(DomainError);
    expect(() => Money.inrPaise(Number.MAX_SAFE_INTEGER + 1)).toThrow(DomainError);
    expect(() => Money.inrPaise(-1)).toThrow(DomainError);
    expect(() => Money.inrPaise(100n).subtract(Money.inrPaise(101n))).toThrow(DomainError);
  });

  it('compares amounts of the same currency', () => {
    expect(Money.inrPaise(100n).compare(Money.inrPaise(200n))).toBe(-1);
    expect(Money.inrPaise(200n).compare(Money.inrPaise(200n))).toBe(0);
    expect(Money.inrPaise(300n).compare(Money.inrPaise(200n))).toBe(1);
  });
});
