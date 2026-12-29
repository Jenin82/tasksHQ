import { env } from "cloudflare:test";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";
import { beforeEach, expect, it, vi } from "vitest";
import { user } from "@tasks/core/schema";

const session = vi.hoisted(() => ({ id: "account-actions-user", signedIn: true }));
const smtp = vi.hoisted(() => ({ emailEnabled: true }));
vi.mock("@/lib/smtp", () => smtp);
vi.mock("@/lib/session", () => ({
  requireUser: async () => {
    if (!session.signedIn) throw new Error("NEXT_REDIRECT");
    return { id: session.id, name: "Account", email: "account@actions.test" };
  },
}));

const { getEmailNotificationsAction, setEmailNotificationsAction } = await import("@/app/account-actions");
const db = drizzle(env.DB);
await db.insert(user).values({ id: session.id, name: "Account", email: "account@actions.test", emailVerified: true });
const stored = async () => (await db.select({ on: user.emailNotifications }).from(user).where(eq(user.id, session.id)))[0].on;

beforeEach(() => { session.signedIn = true; smtp.emailEnabled = true; });

it("starts on, and saves the signed-in user's choice", async () => {
  expect(await getEmailNotificationsAction()).toEqual({ available: true, enabled: true });
  await setEmailNotificationsAction(false);
  expect(await getEmailNotificationsAction()).toEqual({ available: true, enabled: false });
  await setEmailNotificationsAction(true);
  expect(await stored()).toBe(true);
});

it("refuses signed-out callers and values that are not booleans", async () => {
  await expect(setEmailNotificationsAction("false" as unknown as boolean)).rejects.toThrow(TypeError);
  session.signedIn = false;
  await expect(setEmailNotificationsAction(false)).rejects.toThrow("NEXT_REDIRECT");
  await expect(getEmailNotificationsAction()).rejects.toThrow("NEXT_REDIRECT");
  expect(await stored()).toBe(true);
});

it("reports email as unavailable without SMTP", async () => {
  smtp.emailEnabled = false;
  expect(await getEmailNotificationsAction()).toMatchObject({ available: false });
});
