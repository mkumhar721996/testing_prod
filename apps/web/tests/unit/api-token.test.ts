import { afterEach, describe, expect, it, vi } from "vitest";

const cookieValue = vi.fn<() => string | undefined>();
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookieValue() === undefined ? undefined : { value: cookieValue() }) }),
}));

async function bearerSent(): Promise<string> {
  const fetchMock = vi.fn(async () => new Response("[]"));
  vi.stubGlobal("fetch", fetchMock);
  const { listDepartments } = await import("@/lib/api");
  await listDepartments();
  const init = (fetchMock.mock.calls[0] as unknown as [string, RequestInit])[1];
  return (init.headers as Record<string, string>).authorization;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe("API bearer token", () => {
  it("uses the session cookie when present", async () => {
    cookieValue.mockReturnValue("user-jwt");
    vi.stubEnv("API_TOKEN", "shared-token");
    vi.stubEnv("NODE_ENV", "production");
    expect(await bearerSent()).toBe("Bearer user-jwt");
  });

  it("never falls back to the shared API_TOKEN in production", async () => {
    cookieValue.mockReturnValue(undefined);
    vi.stubEnv("API_TOKEN", "shared-token");
    vi.stubEnv("NODE_ENV", "production");
    expect(await bearerSent()).toBe("Bearer ");
  });

  it("allows the shared API_TOKEN outside production", async () => {
    cookieValue.mockReturnValue(undefined);
    vi.stubEnv("API_TOKEN", "shared-token");
    vi.stubEnv("NODE_ENV", "development");
    expect(await bearerSent()).toBe("Bearer shared-token");
  });
});
