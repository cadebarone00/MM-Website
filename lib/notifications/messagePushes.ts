import "server-only";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { previewText } from "@/lib/platform/directMessages";
import { sendPush } from "./pushServer.ts";
import { inBackground } from "./background.ts";

/**
 * Messages (project_specs.md "Feature: Messages", 2026-12-01): the person messaged gets a phone notification, but only
 * when the chat is in their Messages. A Message Request never buzzes a phone. Fired without waiting; a failure never
 * changes what the sender sees.
 */
export function pushDirectMessage(senderId: string, recipientId: string, text: string) {
  inBackground(async () => {
    const db = createSupabaseServiceRoleClient();
    const [a, b] = [senderId.toLowerCase(), recipientId.toLowerCase()].sort();
    const { data: chat } = await db.from("dm_threads").select("id").eq("profile_a", a).eq("profile_b", b).maybeSingle();
    const threadId = (chat as { id?: string } | null)?.id;
    if (!threadId) return;
    const { data: member } = await db.from("dm_members").select("state").eq("thread_id", threadId).eq("profile_id", recipientId).maybeSingle();
    if ((member as { state?: string } | null)?.state !== "inbox") return;
    const { data: who } = await db.from("profiles").select("display_name").eq("id", senderId).maybeSingle();
    const player = (who as { display_name?: string | null } | null)?.display_name?.trim() || "Someone";
    await sendPush({ to: [recipientId], kind: "directMessage", values: { Player: player, Message: previewText(text), "Profile ID": senderId }, groupId: senderId });
  });
}
