"use server";

import { getEmailNotifications, setEmailNotifications } from "@tasks/core/domain";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/session";
import { emailEnabled } from "@/lib/smtp";

async function accountContext() {
  return { db, actorUserId: (await requireUser()).id, source: "web" as const };
}

/** `available` is false when the deployment has no SMTP, so there is nothing to turn on. */
export async function getEmailNotificationsAction() {
  return { available: emailEnabled, enabled: await getEmailNotifications(await accountContext()) };
}

/** Actions take input from any client, so anything but a boolean is refused. */
export async function setEmailNotificationsAction(enabled: boolean) {
  const ctx = await accountContext();
  if (typeof enabled !== "boolean") throw new TypeError("enabled must be a boolean");
  await setEmailNotifications(ctx, { enabled });
}
