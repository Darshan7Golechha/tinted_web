import { describe, it, expect } from "vitest";
import { Email } from "./email";
import { ValidationError } from "../errors";

describe("Email Value Object", () => {
  describe("Valid Email Formats", () => {
    it("should accept standard valid email addresses", () => {
      const validEmails = [
        "user@example.com",
        "john.doe@company.co.in",
        "artisan+gifts@tinted.app",
        "customer_123@domain.org",
        "  Trimmed.User@Domain.Com  ",
      ];

      for (const emailStr of validEmails) {
        const email = Email.create(emailStr);
        expect(email.value).toBe(emailStr.trim().toLowerCase());
      }
    });

    it("should normalize email to lowercase and trimmed string", () => {
      const email = Email.create("  TEST.USER@EXAMPLE.COM  ");
      expect(email.value).toBe("test.user@example.com");
      expect(email.toString()).toBe("test.user@example.com");
    });

    it("should check equality between Email instances", () => {
      const email1 = Email.create("buyer@tinted.in");
      const email2 = Email.create("BUYER@TINTED.IN");
      const email3 = Email.create("seller@tinted.in");

      expect(email1.equals(email2)).toBe(true);
      expect(email1.equals(email3)).toBe(false);
    });
  });

  describe("Invalid Email Formats", () => {
    it("should throw ValidationError for invalid email strings", () => {
      const invalidEmails = [
        "",
        "plainaddress",
        "@domain.com",
        "user@",
        "user@.com",
        "user@domain..com",
        "user name@domain.com",
        "a".repeat(250) + "@domain.com", // Exceeding max length
      ];

      for (const invalidStr of invalidEmails) {
        expect(() => Email.create(invalidStr)).toThrow(ValidationError);
      }
    });
  });
});
