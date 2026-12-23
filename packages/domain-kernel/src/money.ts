import { DomainError } from './errors';

export const LAUNCH_CURRENCY = 'INR' as const;
export type CurrencyCode = typeof LAUNCH_CURRENCY;

export class Money {
  readonly amountMinor: bigint;
  readonly currencyCode: CurrencyCode;

  private constructor(amountMinor: bigint, currencyCode: CurrencyCode) {
    this.amountMinor = amountMinor;
    this.currencyCode = currencyCode;
  }

  static inrPaise(amountMinor: bigint | number): Money {
    if (typeof amountMinor === 'number') {
      if (!Number.isInteger(amountMinor) || !Number.isSafeInteger(amountMinor)) {
        throw new DomainError(
          'MONEY.INVALID_AMOUNT',
          'Money must be an integer number of paise within the safe integer range.',
          { errorClass: 'VALIDATION' },
        );
      }
      return Money.inrPaise(BigInt(amountMinor));
    }

    if (amountMinor < 0n) {
      throw new DomainError('MONEY.NEGATIVE_AMOUNT', 'Money amount cannot be negative.', {
        errorClass: 'VALIDATION',
      });
    }

    return new Money(amountMinor, LAUNCH_CURRENCY);
  }

  add(other: Money): Money {
    this.assertSameCurrency(other);
    return Money.inrPaise(this.amountMinor + other.amountMinor);
  }

  subtract(other: Money): Money {
    this.assertSameCurrency(other);
    if (other.amountMinor > this.amountMinor) {
      throw new DomainError('MONEY.INSUFFICIENT_AMOUNT', 'Money subtraction cannot be negative.', {
        errorClass: 'BUSINESS_RULE',
      });
    }
    return Money.inrPaise(this.amountMinor - other.amountMinor);
  }

  compare(other: Money): -1 | 0 | 1 {
    this.assertSameCurrency(other);
    if (this.amountMinor === other.amountMinor) {
      return 0;
    }
    return this.amountMinor < other.amountMinor ? -1 : 1;
  }

  equals(other: Money): boolean {
    return this.currencyCode === other.currencyCode && this.amountMinor === other.amountMinor;
  }

  private assertSameCurrency(other: Money): void {
    if (this.currencyCode !== other.currencyCode) {
      throw new DomainError(
        'MONEY.CURRENCY_MISMATCH',
        'Money operations require the same currency.',
        {
          errorClass: 'VALIDATION',
        },
      );
    }
  }
}
