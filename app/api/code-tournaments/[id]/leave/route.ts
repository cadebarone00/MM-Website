import { createSupabaseServerClient } from "@/lib/supabase/server";
import { leaveCodeTournament } from "@/lib/platform/codeTournamentsServer";
import { reply, signedOut } from "@/lib/platform/codeTournamentsRequest";

/** POST: I leave this tournament (Tourney Settings → Leave Tourney). Off my list; everyone else sees no change. Not the organizer. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { data: { user } } = await (await createSupabaseServerClient()).auth.getUser();
  if (!user) return signedOut();
  return reply(await leaveCodeTournament(user.id, id), () => ({}));
}
