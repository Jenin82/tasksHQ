"use client";

import { useEffect, useId, useState } from "react";
import { getEmailNotificationsAction, setEmailNotificationsAction } from "@/app/account-actions";
import { Button } from "@/components/ui/button";
import { Shimmer } from "@/components/ui/shimmer";

type Setting = Awaited<ReturnType<typeof getEmailNotificationsAction>>;

/** Loads when Account settings opens, and saves as soon as the switch moves. */
export function EmailNotificationsSetting() {
  const id = useId();
  const [setting, setSetting] = useState<Setting | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    let current = true;
    setLoadFailed(false);
    getEmailNotificationsAction().then(
      (loaded) => { if (current) setSetting(loaded); },
      () => { if (current) setLoadFailed(true); },
    );
    return () => { current = false; };
  }, [attempt]);

  async function toggle() {
    if (!setting || saving) return;
    const enabled = !setting.enabled;
    setSetting({ ...setting, enabled });
    setSaving(true);
    setNotice("");
    setError("");
    try {
      await setEmailNotificationsAction(enabled);
      setNotice(enabled ? "Email notifications are on." : "Email notifications are off.");
    } catch {
      setSetting(setting);
      setError("Couldn’t save your email setting. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="mt-6 border-t border-border pt-5 text-sm" aria-labelledby={`${id}-label`}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 id={`${id}-label`} className="font-medium">Email notifications</h3>
          <p id={`${id}-description`} className="mt-1 text-foreground/70">
            {setting && !setting.available
              ? "This TasksHQ deployment doesn’t send email."
              : "Get emails about assignments, mentions, and updates to work items you report or lead. Invitations and sign-in codes are always sent."}
          </p>
        </div>
        {!setting && !loadFailed && (
          <span className="flex h-11 shrink-0 items-center"><Shimmer className="h-6 w-11 rounded-full" /></span>
        )}
        {setting?.available && (
          // Not disabled while saving, which would drop keyboard focus.
          <button
            type="button"
            role="switch"
            aria-checked={setting.enabled}
            aria-labelledby={`${id}-label`}
            aria-describedby={`${id}-description`}
            aria-busy={saving}
            onClick={() => void toggle()}
            className="group relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span aria-hidden className="relative inline-flex h-6 w-11 items-center rounded-full border border-border bg-input transition-colors group-aria-checked:bg-primary motion-reduce:transition-none">
              <span className="absolute left-0.5 size-4 rounded-full bg-foreground transition-transform group-aria-checked:translate-x-5 group-aria-checked:bg-white motion-reduce:transition-none" />
            </span>
          </button>
        )}
      </div>
      {loadFailed && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p role="alert" className="text-destructive">Couldn’t load your email setting.</p>
          <Button type="button" variant="outline" size="sm" onClick={() => setAttempt((count) => count + 1)}>Try again</Button>
        </div>
      )}
      {error && <p role="alert" className="mt-2 text-destructive">{error}</p>}
      <p role="status" className={saving || notice ? "mt-2" : "sr-only"}>{saving ? "Saving…" : notice}</p>
    </section>
  );
}
