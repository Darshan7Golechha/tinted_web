import { ValidationError } from "../errors";

/**
 * Value Object: Money
 * Represents an amount in Indian Rupees (INR).
 * Immutable, validated on creation.
 */
export class Money {
  private constructor(private readonly _amountInPaise: number) {}

  /**
   * Create Money from INR amount.
   * @param amount — must be >= 0, max 2 decimal places, max ₹9,99,999
   */
  static fromINR(amount: number): Money {
    if (amount < 0) {
      throw new ValidationError("Amount cannot be negative.", { amount: ["Must be >= 0"] });
    }
    if (amount > 999999) {
      throw new ValidationError("Amount exceeds maximum of ₹9,99,999.", {
        amount: ["Must be <= 999999"],
      });
    }
    // Check max 2 decimal places with floating point tolerance
    if (Math.abs(Math.round(amount * 100) - amount * 100) > 1e-6) {
      throw new ValidationError("Amount cannot have more than 2 decimal places.", {
        amount: ["Max 2 decimal places"],
      });
    }
    return new Money(Math.round(amount * 100));
  }

  /** Create Money from paise (integer). */
  static fromPaise(paise: number): Money {
    if (!Number.isInteger(paise) || paise < 0) {
      throw new ValidationError("Paise must be a non-negative integer.", {
        paise: ["Must be non-negative integer"],
      });
    }
    return new Money(paise);
  }

  /** Amount in INR (e.g. 560.50). */
  get inr(): number {
    return this._amountInPaise / 100;
  }

  /** Amount in paise (e.g. 56050). */
  get paise(): number {
    return this._amountInPaise;
  }

  /** Add two Money values. */
  add(other: Money): Money {
    return new Money(this._amountInPaise + other._amountInPaise);
  }

  /** Subtract. Throws if result would be negative. */
  subtract(other: Money): Money {
    if (this._amountInPaise < other._amountInPaise) {
      throw new ValidationError("Subtraction would result in negative amount.", {});
    }
    return new Money(this._amountInPaise - other._amountInPaise);
  }

  /** Multiply by a factor (e.g. quantity). */
  multiply(factor: number): Money {
    return new Money(Math.round(this._amountInPaise * factor));
  }

  /** Compute platform fee (1%). */
  platformFee(): Money {
    return new Money(Math.round(this._amountInPaise * 0.01));
  }

  /** Check equality. */
  equals(other: Money): boolean {
    return this._amountInPaise === other._amountInPaise;
  }

  /** Format for display: ₹1,234.56 */
  format(): string {
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(this.inr);
  }

  toString(): string {
    return this.format();
  }
}
