import { NextResponse } from "next/server";
import { isAppDeveloper } from "@/lib/app/appDevelopers";
import { myRoundMoney } from "@/lib/profile/roundMoneyServer";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { loadContentTeam, loadDeleteAccount, loadEditProfile, loadFindGolfers, loadFriends, loadMyProfileScreen, loadPublicProfile, loadSettings, loadUserFriends } from "@/lib/profile/profileScreensData";

const headers = { "Cache-Control": "private, no-store", Vary: "Authorization, Cookie" };

/**
 * The iPhone / Android app's Profile screens (project_specs.md "The Maroon as a real iPhone app"): the same data the
 * website's profile pages load, for whoever is signed in. ?view=profile (default), edit, settings, search (Find golfers),
 * friends, user&username=… (someone's profile), user-friends&username=… (their Friends list), delete (Delete account) or content-team.
 */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const view = url.searchParams.get("view") ?? "profile";
  try {
    const data = view === "settings" ? await loadSettings() : view === "edit" ? await loadEditProfile()
      : view === "search" ? await loadFindGolfers() : view === "friends" ? await loadFriends()
      : view === "user" ? await loadPublicProfile(url.searchParams.get("username") ?? "")
      : view === "user-friends" ? await loadUserFriends(url.searchParams.get("username") ?? "")
      : view === "delete" ? await loadDeleteAccount() : view === "content-team" ? await loadContentTeam()
      : await loadMyProfileScreen();
    if (view !== "profile") return NextResponse.json({ ok: true, data }, { headers });
    // My profile also says whether this login is a developer (shows Building blocks in the app).
    const { data: { user } } = await (await createSupabaseServerClient(request)).auth.getUser();
    // My game $ by round (Profile → Stats P&L): only ever for the signed-in owner.
    const gameMoney = user ? await myRoundMoney(user.id) : [];
    return NextResponse.json({ ok: true, data: { ...data, developer: isAppDeveloper(user?.email), gameMoney } }, { headers });
  } catch (error) {
    console.error("App profile data failed:", error instanceof Error ? error.message : error);
    return NextResponse.json({ ok: false, error: "Couldn't load your profile. Try again." }, { status: 503, headers });
  }
}
