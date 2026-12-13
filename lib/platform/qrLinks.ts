/**
 * QR Invites links (docs/superpowers/specs/2026-12-08-qr-invites-design.md). Every QR code holds a website link; the
 * phone opens the app straight to the matching screen (Universal / App Links), and without the app the website page
 * shows instead. Pure and shared: the website, the server and the app all use this, so they agree. No URL class on
 * purpose (React Native's is incomplete).
 */
export type QrKind = "trip" | "league" | "tourney" | "round" | "friend";
export type EventQrKind = Exclude<QrKind, "friend">;

/** One row in the Join card (GET /api/app/qr/events; supabase/qr_invites.sql my_invitable_events). */
export interface InvitableEvent { kind: EventQrKind; id: string; name: string; canInvite: boolean; reason: string | null }

export const QR_LINK_ORIGIN = "https://www.balatagolfapp.com";
const HOSTS = new Set(["www.balatagolfapp.com", "balatagolfapp.com", "www.themaroon.site", "themaroon.site"]);

/** The link that goes in the QR code. */
export function qrWebUrl(kind: QrKind, value: string, origin: string = QR_LINK_ORIGIN): string {
  const v = encodeURIComponent(value);
  const path = kind === "trip" ? `/golf-trips/join/${v}`
    : kind === "friend" ? `/f/${v}`
    : `/${kind === "league" ? "leagues" : kind === "tourney" ? "tourneys" : "rounds"}/join?code=${v}`;
  return `${origin.replace(/\/$/, "")}${path}`;
}

/** The app screen for a scanned / opened link (ours only: our website, themaroon://, or a bare path), else null. */
export function appPathFromQrUrl(url: string): string | null {
  const raw = url.trim();
  let rest: string;
  const web = /^https?:\/\/([^/?#]+)(.*)$/i.exec(raw);
  if (web) {
    if (!HOSTS.has(web[1].toLowerCase())) return null;
    rest = web[2];
  } else if (/^themaroon:\/\//i.test(raw)) {
    rest = "/" + raw.replace(/^themaroon:\/\/\/?/i, "");
  } else if (raw.startsWith("/")) {
    rest = raw;
  } else return null;

  const [pathPart, query = ""] = rest.split("#")[0].split("?");
  const path = pathPart.replace(/\/+$/, "");
  const code = /(?:^|&)code=([^&]*)/.exec(query)?.[1];
  const segment = (prefix: string) => path.startsWith(prefix) && path.length > prefix.length && !path.slice(prefix.length).includes("/") ? path.slice(prefix.length) : null;

  const trip = segment("/golf-trips/join/");
  if (trip) return `/trips/join?code=${trip}`;
  const friend = segment("/f/");
  if (friend) return `/friend-qr/${friend}`;
  if (!code) return null;
  if (path === "/leagues/join") return `/leagues/join?code=${code}`;
  if (path === "/tourneys/join") return `/tourneys?code=${code}`;
  if (path === "/rounds/join") return `/rounds/join?code=${code}`;
  return null;
}
