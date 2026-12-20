import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { contactBody, allTopicsOn, EMAIL_TOPICS, matchTopics, topicBody } from "./emailList";

// Adds people who said yes to the Balata email list in Resend (contacts + topics). Uses RESEND_API_KEY, which needs
// "Full access" (a sending-only key can't add contacts). Our launch_interest table is the record of proof; this only syncs.

const API = "https://api.resend.com";
let topicIds: string[] | null = null; // found or created once per server instance

export async function resend(path: string, init: { method: string; body?: unknown }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error("RESEND_API_KEY missing");
  return fetch(`${API}${path}`, {
    method: init.method,
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
  });
}

/** Our 4 topic IDs in Resend, creating any that don't exist yet. */
async function ensureTopics(): Promise<string[]> {
  if (topicIds) return topicIds;
  const list = await resend("/topics?limit=100", { method: "GET" });
  if (!list.ok) throw new Error(`Resend topics ${list.status}`);
  const { ids, missing } = matchTopics(await list.json());
  for (const name of missing) {
    const topic = EMAIL_TOPICS.find(entry => entry.name === name)!;
    const made = await resend("/topics", { method: "POST", body: topicBody(topic) });
    if (!made.ok) throw new Error(`Resend create topic ${made.status}`);
    const json = await made.json() as { id?: unknown };
    if (typeof json.id !== "string") throw new Error("Resend create topic: no id");
    ids[name] = json.id;
  }
  topicIds = EMAIL_TOPICS.map(topic => ids[topic.name]);
  return topicIds;
}

/**
 * Puts one email on the list with every topic on. A new contact is created; if Resend already has them, their topics
 * are switched on instead. Returns false (never throws) when Resend can't be reached or says no.
 */
export async function addToEmailList(email: string): Promise<boolean> {
  try {
    const ids = await ensureTopics();
    const created = await resend("/contacts", { method: "POST", body: contactBody(email, ids) });
    if (created.ok) return true;
    if (created.status === 401 || created.status === 403) { console.error("email list: Resend refused the key", created.status); return false; }
    // Most likely the contact already exists (maybe unsubscribed before and now said yes again): subscribe them and
    // switch their topics on (the topics REST body is the bare array).
    const path = `/contacts/${encodeURIComponent(email)}`;
    const resubscribed = await resend(path, { method: "PATCH", body: { unsubscribed: false } });
    const updated = await resend(`${path}/topics`, { method: "PATCH", body: allTopicsOn(ids) });
    if (resubscribed.ok && updated.ok) return true;
    console.error("email list: Resend said no", created.status, updated.status);
  } catch (error) {
    console.error("email list: Resend unavailable", error instanceof Error ? error.message : error);
  }
  return false;
}

/** Marks a row as synced. A missing column (SQL not run yet) is ignored. */
export async function markSynced(email: string) {
  const { error } = await createSupabaseServiceRoleClient().from("launch_interest").update({ email_list_synced_at: new Date().toISOString() }).eq("email", email);
  if (error) console.error("email list: couldn't mark synced", error.code);
}

/** Admin button: every yes that isn't in Resend yet, at most `max` per press. */
export async function syncPending(max = 200): Promise<{ synced: number; failed: number; left: number }> {
  const db = createSupabaseServiceRoleClient();
  const pending = () => db.from("launch_interest").select("email").eq("email_list_opt_in", true).is("email_list_synced_at", null);
  let { data, error } = await pending().is("unsubscribed_at", null).order("created_at").limit(max + 1); // never re-add someone who unsubscribed
  if (error?.code === "42703") ({ data, error } = await pending().order("created_at").limit(max + 1)); // welcome series SQL not run yet
  if (error) throw new Error(`launch_interest ${error.code}`);
  const batch = (data ?? []).slice(0, max);
  let synced = 0, failed = 0;
  for (const { email } of batch) {
    if (await addToEmailList(email)) { await markSynced(email); synced++; } else failed++;
    if (failed >= 5 && synced === 0) break; // Resend is clearly refusing: stop early, don't hammer it
  }
  return { synced, failed, left: Math.max(0, (data?.length ?? 0) - synced) };
}
