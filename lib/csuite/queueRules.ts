/**
 * What each button in the approval queue does (design section 7). Pure, so the rules are tested without Supabase.
 * Only waiting items change. Send back needs a note (the agent reads it next run). Edit keeps it waiting.
 * Claim is "I've got it": anyone can take over a claim, and the history records it.
 */
export type QueueStatus = "waiting" | "approved" | "sent_back";
export type QueueAction = { type: "claim" | "approve" | "send_back" | "edit"; actor: string; note?: string; body?: string };
export type QueueEventAction = "claimed" | "approved" | "sent_back" | "edited";
type Next = { status: QueueStatus; claimedBy: string | null; body?: string };

export function applyQueueAction(
  item: { status: QueueStatus; claimedBy: string | null },
  action: QueueAction,
): { ok: true; next: Next; event: { action: QueueEventAction; note: string | null } } | { ok: false; reason: string } {
  if (item.status !== "waiting") return { ok: false, reason: "This item was already decided." };
  const note = action.note?.trim() || null;
  switch (action.type) {
    case "claim":
      return { ok: true, next: { status: "waiting", claimedBy: action.actor }, event: { action: "claimed", note } };
    case "approve":
      return { ok: true, next: { status: "approved", claimedBy: item.claimedBy ?? action.actor }, event: { action: "approved", note } };
    case "send_back":
      if (!note) return { ok: false, reason: "Add a note saying what to change." };
      return { ok: true, next: { status: "sent_back", claimedBy: item.claimedBy ?? action.actor }, event: { action: "sent_back", note } };
    case "edit": {
      const body = action.body?.trim();
      if (!body) return { ok: false, reason: "The edited words can't be empty." };
      return { ok: true, next: { status: "waiting", claimedBy: item.claimedBy, body }, event: { action: "edited", note } };
    }
  }
}

/** Final review #3: refuse a decision on an item that changed (edit, claim) since the person loaded it. */
export function staleReason(currentUpdatedAt: string, seenUpdatedAt: string | undefined): string | null {
  if (!seenUpdatedAt || new Date(currentUpdatedAt).getTime() !== new Date(seenUpdatedAt).getTime()) return "This item changed since you opened it. Refresh to see the latest words.";
  return null;
}
