import { expect, it } from "vitest";
import { formatPence } from "@/lib/money";

it("formats pence as pounds", () => {
  expect(formatPence(1250)).toBe("£12.50");
  expect(formatPence(5)).toBe("£0.05");
});
