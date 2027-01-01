/**
 * Where a tapped phone notification opens in the app (pure, unit-tested; project_specs.md "Expo app Step 6"). The
 * server's links are website paths from the notification master list (lib/notifications/catalog.ts); each maps to the
 * matching app screen, anything unknown opens Play.
 */
export type PushRoute =
  | { pathname: "/trips/[id]"; params: { id: string; start?: "1"; round?: "1"; pins?: "1"; predict?: string; outcome?: string } }
  | { pathname: "/trips/invite"; params: { token: string } }
  | { pathname: "/leagues/[id]"; params: { id: string } }
  | { pathname: "/messages/[id]"; params: { id: string } }
  | { pathname: "/profile/search"; params: { tab: "search" } }
  | { pathname: "/profile/friends"; params: { tab: "friends" | "playing" } }
  | { pathname: "/live-round/[profileId]"; params: { profileId: string; mine?: "1" } }
  | { pathname: "/profile/[username]"; params: { username: string; live?: "1" } }
  | { pathname: "/rounds/[id]"; params: { id: string } }
  | { pathname: "/rounds/new"; params: { lobbyId: string } }
  | { pathname: "/tourneys"; params: { open: string } }
  | { pathname: "/golf-trips" | "/profile" | "/tourneys" | "/leagues" | "/invites" | "/messages" | "/rounds/new" | "/live" | "/" };

const ID = /^[A-Za-z0-9_-]{1,80}$/;

export function pushRoute(link: unknown): PushRoute {
  if (typeof link !== "string" || !link.startsWith("/") || link.startsWith("//")) return { pathname: "/" };
  const path = link.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  const parts = path.split("/").filter(Boolean);
  // A trip invite opens its Accept / Decline screen (/golf-trips/invite/<token>, website golfTripInvitePath).
  if (parts[0] === "golf-trips" && parts[1] === "invite") return parts[2] && /^[A-Za-z0-9_-]{8,200}$/.test(parts[2]) ? { pathname: "/trips/invite", params: { token: parts[2] } } : { pathname: "/golf-trips" };
  // Start round notification (spec "Start round"): the trip, with its Start round screen open.
  if (parts[0] === "golf-trips" && parts[2] === "start" && parts[1] && ID.test(parts[1])) return { pathname: "/trips/[id]", params: { id: parts[1], start: "1" } };
  // A tapped Live Activity (spec "Live Activity S4b"): the trip, opened to my round (scorecard, or Start round).
  if (parts[0] === "golf-trips" && parts[2] === "round" && parts[1] && ID.test(parts[1])) return { pathname: "/trips/[id]", params: { id: parts[1], round: "1" } };
  // A Predict notification (owner 2026-12-08): the trip's Predict, on that bet (its key encoded, then the side).
  if (parts[0] === "golf-trips" && parts[2] === "predict" && parts[1] && ID.test(parts[1]))
    return { pathname: "/trips/[id]", params: { id: parts[1], ...(parts[3] && /^[A-Za-z0-9_-]{1,600}$/.test(parts[3]) ? { predict: parts[3], outcome: /^\d{1,2}$/.test(parts[4] ?? "") ? parts[4] : "0" } : {}) } };
  // "No pin setters picked" (owner 2026-12-30): the trip, with the list of players to pick from.
  if (parts[0] === "golf-trips" && parts.length === 2 && ID.test(parts[1]) && link.endsWith("#pin-setters")) return { pathname: "/trips/[id]", params: { id: parts[1], pins: "1" } };
  if (parts[0] === "golf-trips") return parts[1] && ID.test(parts[1]) ? { pathname: "/trips/[id]", params: { id: parts[1] } } : { pathname: "/golf-trips" };
  if (parts[0] === "leagues") return parts[1] && ID.test(parts[1]) && parts[1] !== "join" && parts[1] !== "new" ? { pathname: "/leagues/[id]", params: { id: parts[1] } } : { pathname: "/leagues" };
  // My Friends page (requests on top, spec 2026-12-06 friends live rounds); search stays search.
  if (parts[0] === "profile") return parts[1] === "friends" ? { pathname: "/profile/friends", params: { tab: "friends" } } : parts[1] === "search" ? { pathname: "/profile/search", params: { tab: "search" } }
    // Friend request accepted: the new friend's profile (/profile/<username>). A friend teed off / finished: their
    // profile with the live round slid up (/profile/<username>/live, owner 2026-12-07).
    : parts[1] && /^[A-Za-z0-9_.]{1,40}$/.test(parts[1]) && parts.length === 2 ? { pathname: "/profile/[username]", params: { username: parts[1] } }
    : parts[1] && /^[A-Za-z0-9_.]{1,40}$/.test(parts[1]) && parts.length === 3 && parts[2] === "live" ? { pathname: "/profile/[username]", params: { username: parts[1], live: "1" } }
    : { pathname: "/profile" };
  // Play invite accepted: the host's round.
  if (parts[0] === "rounds") {
    if (parts.length === 2 && parts[1] === "new") {
      const query = link.split("?")[1]?.split("#")[0] ?? "";
      const lobbyId = new URLSearchParams(query).get("lobbyId");
      return lobbyId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(lobbyId) ? { pathname: "/rounds/new", params: { lobbyId } } : { pathname: "/rounds/new" };
    }
    return parts[1] && ID.test(parts[1]) && !["new", "join", "import"].includes(parts[1]) ? { pathname: "/rounds/[id]", params: { id: parts[1] } } : { pathname: "/" };
  }
  // A friend started a round / eagle / finished: their live round page.
  // My own round's reactions & comments summary (/live-round/<me>/mine): my live round sheet, no hand-off to a profile.
  if (parts[0] === "live-round" && parts[2] === "mine" && parts[1] && ID.test(parts[1])) return { pathname: "/live-round/[profileId]", params: { profileId: parts[1], mine: "1" } };
  if (parts[0] === "live-round") return parts[1] && ID.test(parts[1]) ? { pathname: "/live-round/[profileId]", params: { profileId: parts[1] } } : { pathname: "/profile/friends", params: { tab: "playing" } };
  // Tourney invite accepted: that tourney (/tourneys/<id> → the Tourneys tab with it open).
  if (parts[0] === "tourneys" && parts[1] && ID.test(parts[1])) return { pathname: "/tourneys", params: { open: parts[1] } };
  if (parts[0] === "tournaments" || parts[0] === "tourneys") return { pathname: "/tourneys" };
  // A friend's Tourney / League invite (spec "Invite friends …"): the Invites page, with Accept / Decline.
  // A Play round invite (owner 2026-11-30): the Invites page (Join / Decline).
  if (parts[0] === "invites") return { pathname: "/invites" };
  // A Balata Live follow push (owner 2026-12-22): the app's Balata Live list. Website watch links (/balata-live/<code>,
  // /tap-in/<code>, /watch/<code>) open the same list until the app has its own watch screen.
  if (parts[0] === "live" || parts[0] === "balata-live" || parts[0] === "tap-in" || parts[0] === "watch") return { pathname: "/live" };
  // A direct message (spec "Feature: Messages"): that chat (/messages/<other person's profile id>).
  if (parts[0] === "messages") return parts[1] && ID.test(parts[1]) ? { pathname: "/messages/[id]", params: { id: parts[1] } } : { pathname: "/messages" };
  return { pathname: "/" };
}

/**
 * A link from outside the app (a tapped Live Activity: themaroon://golf-trips/<id>/round) → the app screen's path, for
 * mobile/src/app/+native-intent.tsx. Only the Live Activity link is changed; every other link is left as it came.
 */
export function islandLinkPath(path: string): string {
  const match = /^(?:[a-z][a-z0-9+.-]*:\/\/)?\/?(golf-trips\/[^/?#]+\/round)\/?$/i.exec(path);
  if (!match) return path;
  const route = pushRoute(`/${match[1]}`);
  return route.pathname === "/trips/[id]" && "round" in route.params && route.params.round ? `/trips/${route.params.id}?round=1` : path;
}
