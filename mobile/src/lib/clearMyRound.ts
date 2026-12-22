import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { Alert } from "react-native";
import { apiJson } from "~/lib/api.ts";
import { showToast } from "~/components/Toast.tsx";

/** The server's "one open round at a time" refusal (supabase/shared_round_one_live.sql). */
export const ALREADY_IN_ROUND = /already in a round/i;

const ask = (title: string, message: string, buttons: { text: string; style?: "cancel" | "destructive"; value: boolean }[]) =>
  new Promise<boolean>((done) => Alert.alert(title, message, buttons.map((b) => ({ text: b.text, style: b.style, onPress: () => done(b.value) })), { cancelable: true, onDismiss: () => done(false) }));

/**
 * Join hit "already in a round" (owner 2026-11-30): offer to clear my open round right here, without going back to
 * Play. Host → Delete My Round (erases it for everyone, after a second check); player → Leave My Round.
 * Resolves true when my round is gone, so the caller can try the join again.
 */
export async function clearMyRoundToJoin(): Promise<boolean> {
  const mine = await apiJson<{ id?: string | null }>("/api/rounds/shared");
  const id = mine.ok ? mine.body.id ?? null : null;
  if (!id) return true;
  const round = await apiJson<{ round?: { host?: string; setup?: { course?: { name?: string } } }; me?: string }>(`/api/rounds/shared/${encodeURIComponent(id)}`);
  const host = round.ok && round.body.round?.host === round.body.me;
  const course = courseDisplayName(round.ok ? round.body.round?.setup?.course?.name : null) || "your round";
  const action = host ? "Delete My Round" : "Leave My Round";
  const go = await ask("You're In A Round", `Finish ${course} first, or ${host ? "delete" : "leave"} it to join this one.`, [
    { text: "Cancel", style: "cancel", value: false },
    { text: action, style: "destructive", value: true },
  ]);
  if (!go) return false;
  if (host && !(await ask("Delete Round?", "", [
    { text: "Cancel", style: "cancel", value: false },
    { text: "Delete Round", style: "destructive", value: true },
  ]))) return false;
  const reply = await apiJson(`/api/rounds/shared/${encodeURIComponent(id)}`, { method: "POST", body: { action: host ? "delete" : "leave" } });
  if (!reply.ok) { showToast(`Couldn't ${host ? "delete" : "leave"} the round. ${reply.error || "Try again."}`); return false; }
  return true;
}
