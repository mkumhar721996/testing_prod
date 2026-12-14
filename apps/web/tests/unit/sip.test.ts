import { describe, expect, it } from "vitest";
import { MIN_AMOUNT, formatMoney, validateAmount } from "@/lib/sip";

describe("validateAmount", () => {
  it("rejects 24 (AC 23)", () => {
    expect(validateAmount(24)).toBe(false);
  });

  it("accepts the 25 boundary (AC 22)", () => {
    expect(validateAmount(25)).toBe(true);
  });

  it("accepts 30, there is no step rule (AC 28)", () => {
    expect(validateAmount(30)).toBe(true);
  });

  it("rejects NaN", () => {
    expect(validateAmount(Number.NaN)).toBe(false);
  });

  it("exposes the minimum", () => {
    expect(MIN_AMOUNT).toBe(25);
  });
});

describe("formatMoney", () => {
  it("prefixes a dollar sign with separators", () => {
    expect(formatMoney(500)).toBe("$500");
    expect(formatMoney(6250)).toBe("$6,250");
  });
});
