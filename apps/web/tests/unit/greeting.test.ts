import { describe, expect, it } from "vitest";
import { greeting } from "@/lib/greeting";

describe("greeting", () => {
  it("greets the world by default", () => {
    expect(greeting()).toBe("Hello, world!");
  });

  it("greets a named user", () => {
    expect(greeting(" Ada ")).toBe("Hello, Ada!");
  });
});
