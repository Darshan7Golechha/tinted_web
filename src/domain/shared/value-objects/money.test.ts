import { describe, it, expect } from "vitest";
import { Money } from "./money";
import { ValidationError } from "../errors";

describe("Money Value Object", () => {
  describe("Creation and Round-Trip Conversions", () => {
    it("should create Money from valid INR amount and read inr & paise getters", () => {
      const m = Money.fromINR(499.5);
      expect(m.inr).toBe(499.5);
      expect(m.paise).toBe(49950);
    });

    it("should create Money from valid Paise amount", () => {
      const m = Money.fromPaise(49950);
      expect(m.inr).toBe(499.5);
      expect(m.paise).toBe(49950);
    });

    it("should correctly round-trip fromINR -> fromPaise -> fromINR", () => {
      const originalINR = 1250.75;
      const moneyFromINR = Money.fromINR(originalINR);
      const moneyFromPaise = Money.fromPaise(moneyFromINR.paise);

      expect(moneyFromPaise.inr).toBe(originalINR);
      expect(moneyFromPaise.equals(moneyFromINR)).toBe(true);
    });

    it("should correctly round-trip fromPaise -> fromINR -> fromPaise", () => {
      const originalPaise = 987654;
      const moneyFromPaise = Money.fromPaise(originalPaise);
      const moneyFromINR = Money.fromINR(moneyFromPaise.inr);

      expect(moneyFromINR.paise).toBe(originalPaise);
      expect(moneyFromINR.equals(moneyFromPaise)).toBe(true);
    });

    it("should throw ValidationError for negative INR", () => {
      expect(() => Money.fromINR(-10)).toThrow(ValidationError);
    });

    it("should throw ValidationError for INR exceeding maximum ₹9,99,999 limit", () => {
      expect(() => Money.fromINR(1000000)).toThrow(ValidationError);
    });

    it("should throw ValidationError for INR with more than 2 decimal places", () => {
      expect(() => Money.fromINR(10.555)).toThrow(ValidationError);
    });

    it("should throw ValidationError for negative or non-integer paise", () => {
      expect(() => Money.fromPaise(-100)).toThrow(ValidationError);
      expect(() => Money.fromPaise(100.5)).toThrow(ValidationError);
    });
  });

  describe("Arithmetic Operations", () => {
    it("should add two Money objects correctly", () => {
      const m1 = Money.fromINR(150.5);
      const m2 = Money.fromINR(49.5);
      const sum = m1.add(m2);

      expect(sum.inr).toBe(200);
      expect(sum.paise).toBe(20000);
    });

    it("should subtract two Money objects correctly", () => {
      const m1 = Money.fromINR(500);
      const m2 = Money.fromINR(125.25);
      const diff = m1.subtract(m2);

      expect(diff.inr).toBe(374.75);
      expect(diff.paise).toBe(37475);
    });

    it("should throw ValidationError when subtraction results in negative amount", () => {
      const m1 = Money.fromINR(100);
      const m2 = Money.fromINR(150);

      expect(() => m1.subtract(m2)).toThrow(ValidationError);
    });

    it("should multiply Money by a scalar factor and round to nearest paisa", () => {
      const m = Money.fromINR(299.99);
      const multiplied = m.multiply(3);

      expect(multiplied.paise).toBe(89997);
      expect(multiplied.inr).toBe(899.97);
    });

    it("should calculate 1% platform commission correctly across several real order amounts", () => {
      const orderAmounts = [
        { totalINR: 499, expectedCommissionPaise: 499, expectedCommissionINR: 4.99 },
        { totalINR: 1250.5, expectedCommissionPaise: 1251, expectedCommissionINR: 12.51 },
        { totalINR: 10000, expectedCommissionPaise: 10000, expectedCommissionINR: 100 },
        { totalINR: 99999, expectedCommissionPaise: 99999, expectedCommissionINR: 999.99 },
        { totalINR: 349.99, expectedCommissionPaise: 350, expectedCommissionINR: 3.5 },
      ];

      for (const order of orderAmounts) {
        const money = Money.fromINR(order.totalINR);
        const commission = money.platformFee();

        expect(commission.paise).toBe(order.expectedCommissionPaise);
        expect(commission.inr).toBe(order.expectedCommissionINR);
      }
    });
  });

  describe("Indian Currency Formatting (Money.format)", () => {
    it("should produce correct Indian digit grouping across various amounts (<1000, lakhs, crores)", () => {
      // Under 1000
      const under1000 = Money.fromINR(499);
      expect(under1000.format()).toMatch(/₹\s?499/);

      // Thousands
      const thousands = Money.fromINR(5432.5);
      expect(thousands.format()).toMatch(/₹\s?5,432\.50?/);

      // 1 Lakh (₹1,00,000)
      const oneLakh = Money.fromINR(100000);
      expect(oneLakh.format()).toMatch(/₹\s?1,00,000/);

      // 5.5 Lakhs (₹5,50,000)
      const fiveLakhs = Money.fromINR(550000);
      expect(fiveLakhs.format()).toMatch(/₹\s?5,50,000/);

      // 1 Crore constructed via fromPaise (₹1,00,00,000)
      const oneCrore = Money.fromPaise(1000000000);
      expect(oneCrore.format()).toMatch(/₹\s?1,00,00,000/);

      // 5 Crores constructed via fromPaise (₹5,00,00,000)
      const fiveCrores = Money.fromPaise(5000000000);
      expect(fiveCrores.format()).toMatch(/₹\s?5,00,00,000/);
    });

    it("should convert toString to format output", () => {
      const money = Money.fromINR(1000);
      expect(money.toString()).toBe(money.format());
    });
  });

  describe("Rounding & Floating-Point Drift Edge Cases", () => {
    it("should handle floating-point drift amounts like 19.99 and 59.99 with exact paisa accuracy", () => {
      const m19 = Money.fromINR(19.99);
      expect(m19.paise).toBe(1999);
      expect(m19.inr).toBe(19.99);

      const m59 = Money.fromINR(59.99);
      expect(m59.paise).toBe(5999);
      expect(m59.inr).toBe(59.99);
    });

    it("should handle division and scalar multiplication rounding to exact paisa", () => {
      const m = Money.fromINR(100);
      // 100 / 3 = 33.333333... -> 33.33 (3333 paise)
      const third = m.multiply(1 / 3);
      expect(third.paise).toBe(3333);
      expect(third.inr).toBe(33.33);

      // 33.33 * 3 = 99.99 (9999 paise)
      const timesThree = third.multiply(3);
      expect(timesThree.paise).toBe(9999);
      expect(timesThree.inr).toBe(99.99);
    });

    it("should maintain equality checks correctly", () => {
      const a = Money.fromINR(49.99);
      const b = Money.fromPaise(4999);
      const c = Money.fromINR(50.0);

      expect(a.equals(b)).toBe(true);
      expect(a.equals(c)).toBe(false);
    });
  });
});
