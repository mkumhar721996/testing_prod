import { describe, expect, it } from "vitest";
import { safeReturnTo, signInRedirect } from "@/lib/return-to";

describe("return-to", () => {
  it("AC9: builds the sign-in redirect", () => {
    expect(signInRedirect("/menu/m1")).toBe("/sign-in?returnTo=%2Fmenu%2Fm1");
  });
  it("AC9: accepts only same-site relative paths", () => {
    expect(safeReturnTo("/menu/m1")).toBe("/menu/m1");
    expect(safeReturnTo("//evil.example")).toBe("/");
    expect(safeReturnTo("https://evil.example")).toBe("/");
    expect(safeReturnTo("/\\evil.example")).toBe("/");
    expect(safeReturnTo(null)).toBe("/");
    expect(safeReturnTo(undefined)).toBe("/");
  });
});
