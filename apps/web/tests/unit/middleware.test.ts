import { NextRequest } from "next/server";
import { expect, it } from "vitest";
import { middleware } from "@/middleware";

it("AC8: signed-out /cart redirects to sign-in with returnTo", () => {
  const res = middleware(new NextRequest("http://localhost/cart"));
  expect(res.headers.get("location")).toContain("/sign-in?returnTo=%2Fcart");
});

it("lets a signed-in request through", () => {
  const res = middleware(new NextRequest("http://localhost/cart", { headers: { cookie: "session=abc" } }));
  expect(res.headers.get("location")).toBeNull();
});
