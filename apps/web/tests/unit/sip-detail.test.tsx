// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { SipDetail } from "@/components/SipDetail";
import { seedSip, stubApi } from "./stubApi";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

async function openSip(status: "Active" | "Paused" = "Active") {
  const api = stubApi({ sip: { ...seedSip(), status } });
  const user = userEvent.setup();
  render(<SipDetail />);
  await screen.findByRole("heading", { name: "SIP detail" });
  return { api, user };
}

const patches = (api: ReturnType<typeof stubApi>) => api.calls.filter((c) => c.method === "PATCH");

async function openDialog(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Edit amount" }));
  return screen.getByRole("dialog", { name: "Edit monthly amount" });
}

async function typeAmount(user: ReturnType<typeof userEvent.setup>, value: string) {
  const input = screen.getByLabelText("Monthly amount (USD)");
  await user.clear(input);
  await user.type(input, value);
}

describe("pause and resume", () => {
  it("pausing shows Paused, Resume SIP and the toast (AC 13, 14, 15)", async () => {
    const { user } = await openSip();
    expect(screen.getByText("Active")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Pause SIP" }));
    expect(await screen.findByText("Paused")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Resume SIP" })).toBeTruthy();
    expect(screen.getByText("SIP paused. No debit on Jan 5")).toBeTruthy();
  });

  it("resuming shows Active again (AC 16)", async () => {
    const { user } = await openSip("Paused");
    await user.click(screen.getByRole("button", { name: "Resume SIP" }));
    expect(await screen.findByText("Active")).toBeTruthy();
    expect(screen.getByText("SIP resumed. Next debit Jan 5")).toBeTruthy();
  });
});

describe("edit amount dialog", () => {
  it("opens with the dialog title (AC 17)", async () => {
    const { user } = await openSip();
    expect(await openDialog(user)).toBeTruthy();
  });

  it("moves focus into the dialog", async () => {
    const { user } = await openSip();
    await openDialog(user);
    expect(document.activeElement).toBe(screen.getByLabelText("Monthly amount (USD)"));
  });

  it("Cancel closes it and keeps $500 without saving (AC 18, 19)", async () => {
    const { user, api } = await openSip();
    await openDialog(user);
    await typeAmount(user, "750");
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByText("$500", { selector: ".stat-value" })).toBeTruthy();
    expect(patches(api)).toHaveLength(0);
  });

  it("Escape closes it without saving", async () => {
    const { user, api } = await openSip();
    await openDialog(user);
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(patches(api)).toHaveLength(0);
  });

  it("Save changes with 750 updates the amount and closes (AC 20, 21)", async () => {
    const { user, api } = await openSip();
    await openDialog(user);
    await typeAmount(user, "750");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText("$750")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(patches(api)[0].body).toEqual({ monthlyAmount: 750 });
  });

  it.each(["25", "30"])("saves %s (AC 22, 28)", async (amount) => {
    const { user } = await openSip();
    await openDialog(user);
    await typeAmount(user, amount);
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(await screen.findByText(`$${amount}`)).toBeTruthy();
  });

  it("24 shows the error, stays open and keeps $500 (AC 23, 24, 25)", async () => {
    const { user, api } = await openSip();
    await openDialog(user);
    await typeAmount(user, "24");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect(screen.getByRole("alert").textContent).toBe("Enter an amount of at least $25.");
    expect(screen.getByRole("dialog", { name: "Edit monthly amount" })).toBeTruthy();
    expect(screen.getByText("$500", { selector: ".stat-value" })).toBeTruthy();
    expect(patches(api)).toHaveLength(0);
  });

  it("shows the server's rejection and stays open", async () => {
    const api = stubApi({
      handler: (_url, init) =>
        init.method === "PATCH"
          ? new Response(JSON.stringify({ error: "amount_too_small", message: "Enter an amount of at least $25." }), {
              status: 400,
            })
          : undefined,
    });
    const user = userEvent.setup();
    render(<SipDetail />);
    await screen.findByRole("heading", { name: "SIP detail" });
    await openDialog(user);
    await typeAmount(user, "40");
    await user.click(screen.getByRole("button", { name: "Save changes" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Enter an amount of at least $25.");
    expect(screen.getByRole("dialog")).toBeTruthy();
    expect(api.calls.length).toBeGreaterThan(0);
  });
});

describe("navigation", () => {
  it("the Overview breadcrumb links to the dashboard (AC 26)", async () => {
    await openSip();
    expect(screen.getByRole("link", { name: "Overview" }).getAttribute("href")).toBe("/");
  });
});

describe("load failure", () => {
  it("shows an error with Try again", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    render(<SipDetail />);
    expect(await screen.findByRole("alert")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });
});
