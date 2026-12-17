"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";

/** "Add to email list" on /admin/launch-interest: sends every not-yet-added "yes" to Resend (owner 2026-12-17). */
export function EmailListSyncButton({ pending }: { pending: number }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function sync() {
    setBusy(true); setMessage("");
    try {
      const res = await fetch("/api/admin/email-list", { method: "POST" });
      const body = await res.json().catch(() => ({})) as { ok?: boolean; synced?: number; failed?: number; left?: number; error?: string };
      if (!res.ok || !body.ok) setMessage(body.error ?? "Something went wrong. Try again.");
      else if (body.failed) setMessage(`Added ${body.synced}. ${body.failed} couldn't be added: check that the Resend key has Full access, then try again.`);
      else setMessage(`Added ${body.synced} to the email list.${body.left ? ` ${body.left} left: press again.` : ""}`);
      router.refresh();
    } catch {
      setMessage("Something went wrong. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return <div className="flex flex-wrap items-center gap-3">
    <button type="button" onClick={sync} disabled={busy || pending === 0} className="rounded-full bg-maroon-900 px-5 py-2 text-sm font-semibold text-white disabled:opacity-50">
      {busy ? "Adding…" : `Add ${pending} to email list`}
    </button>
    {message && <p role="status" className="text-sm text-ink-600">{message}</p>}
  </div>;
}
