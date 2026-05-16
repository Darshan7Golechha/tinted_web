import { z } from "zod";
import { ValidationError } from "../errors";

/**
 * Value Object: Email
 * Validated email address. Immutable.
 */
export class Email {
  private constructor(private readonly _value: string) {}

  static readonly schema = z.string().email().max(254);

  static create(value: string): Email {
    const result = Email.schema.safeParse(value.trim().toLowerCase());
    if (!result.success) {
      throw new ValidationError("Invalid email address.", {
        email: result.error.errors.map((e) => e.message),
      });
    }
    return new Email(result.data);
  }

  get value(): string {
    return this._value;
  }

  equals(other: Email): boolean {
    return this._value === other._value;
  }

  toString(): string {
    return this._value;
  }
}
