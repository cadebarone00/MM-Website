/**
 * Announcements: scheduled full-screen messages in the app (project_specs.md "Feature: Announcements", 2026-11-28).
 * Pure, unit-tested: what an admin may save, which announcements are showing, and who should see one (again).
 * The server is lib/announcements/announcementsServer.ts; the app shows them with FullScreenMoment.
 */

/** "notifications" = turn on phone notifications (asks, or opens iPhone Settings if they were turned off; owner 2026-12-21). */
export type AnnouncementAction = "close" | "link" | "screen" | "notifications";
export type AnnouncementButton = { label: string; action: AnnouncementAction; target: string | null };
export interface Announcement {
  id: string; eyebrow: string; title: string; body: string; icon: string | null; imageUrl: string | null;
  buttons: AnnouncementButton[]; startsAt: string; endsAt: string; repeatDays: number | null;
  push: boolean; pushTitle: string | null; pushBody: string | null; pushedAt: string | null; archivedAt: string | null;
}
/** What the app gets: only what it shows. */
export type AppAnnouncement = Pick<Announcement, "id" | "eyebrow" | "title" | "body" | "icon" | "imageUrl" | "buttons">;
export type AnnouncementInput = Omit<Announcement, "id" | "pushedAt" | "archivedAt">;

export const LIMITS = { eyebrow: 40, title: 80, body: 300, button: 24, pushTitle: 80, pushBody: 180 } as const;
const ICON = /^[a-z0-9.]{1,60}$/;
/** App screens a button may open (website paths, mapped in the app like notification taps). */
const SCREEN = /^\/(?!\/)[A-Za-z0-9/_\-?=&#.]{0,200}$/;

const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max + 1) : "");
const time = (v: unknown) => (typeof v === "string" && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : null);

/** An admin's form → a saveable announcement, or the first problem in plain words. */
export function announcementFromBody(body: unknown): { ok: true; value: AnnouncementInput } | { ok: false; error: string } {
  const r = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const eyebrow = text(r.eyebrow, LIMITS.eyebrow), title = text(r.title, LIMITS.title), message = text(r.body, LIMITS.body);
  if (!title) return { ok: false, error: "Add a title." };
  if (eyebrow.length > LIMITS.eyebrow) return { ok: false, error: `The small label can be ${LIMITS.eyebrow} characters at most.` };
  if (title.length > LIMITS.title) return { ok: false, error: `The title can be ${LIMITS.title} characters at most.` };
  if (message.length > LIMITS.body) return { ok: false, error: `The message can be ${LIMITS.body} characters at most.` };
  const icon = typeof r.icon === "string" && r.icon.trim() ? r.icon.trim() : null;
  if (icon && !ICON.test(icon)) return { ok: false, error: "The icon must be an SF Symbol name like gift.fill." };
  const imageUrl = typeof r.imageUrl === "string" && r.imageUrl.trim() ? r.imageUrl.trim() : null;
  if (imageUrl && !/^https:\/\/\S+$/.test(imageUrl)) return { ok: false, error: "The image must be an https:// link." };
  const startsAt = time(r.startsAt), endsAt = time(r.endsAt);
  if (!startsAt || !endsAt) return { ok: false, error: "Pick when it starts and ends." };
  if (Date.parse(endsAt) <= Date.parse(startsAt)) return { ok: false, error: "It has to end after it starts." };
  const rawButtons = Array.isArray(r.buttons) ? r.buttons : [];
  if (rawButtons.length > 3) return { ok: false, error: "Up to 3 buttons." };
  const buttons: AnnouncementButton[] = [];
  for (const raw of rawButtons) {
    const b = raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
    const label = text(b.label, LIMITS.button);
    if (!label) return { ok: false, error: "Every button needs words." };
    if (label.length > LIMITS.button) return { ok: false, error: `Button words can be ${LIMITS.button} characters at most.` };
    const action: AnnouncementAction = b.action === "link" || b.action === "screen" || b.action === "notifications" ? b.action : "close";
    const target = typeof b.target === "string" ? b.target.trim() : "";
    if (action === "link" && !/^https:\/\/\S+$/.test(target)) return { ok: false, error: `"${label}" needs an https:// link.` };
    if (action === "screen" && !SCREEN.test(target)) return { ok: false, error: `"${label}" needs an app page like /golf-trips.` };
    buttons.push({ label, action, target: action === "close" || action === "notifications" ? null : target });
  }
  if (!buttons.length) buttons.push({ label: "Got it", action: "close", target: null });
  const repeatDays = r.repeatDays === null || r.repeatDays === undefined || r.repeatDays === "" ? null : Number(r.repeatDays);
  if (repeatDays !== null && !(Number.isInteger(repeatDays) && repeatDays >= 1 && repeatDays <= 365)) return { ok: false, error: "Show again after 1–365 days, or leave it blank for once." };
  const push = r.push === true;
  const pushTitle = push ? text(r.pushTitle, LIMITS.pushTitle) || title.slice(0, LIMITS.pushTitle) : null;
  const pushBody = push ? text(r.pushBody, LIMITS.pushBody) || message.slice(0, LIMITS.pushBody) : null;
  if (pushTitle && pushTitle.length > LIMITS.pushTitle) return { ok: false, error: `The push title can be ${LIMITS.pushTitle} characters at most.` };
  if (pushBody && pushBody.length > LIMITS.pushBody) return { ok: false, error: `The push text can be ${LIMITS.pushBody} characters at most.` };
  return { ok: true, value: { eyebrow, title, body: message, icon, imageUrl, buttons, startsAt, endsAt, repeatDays, push, pushTitle, pushBody } };
}

/** Showing right now (not archived, inside its window). */
export const isShowing = (a: Pick<Announcement, "startsAt" | "endsAt" | "archivedAt">, now: number) =>
  !a.archivedAt && Date.parse(a.startsAt) <= now && now < Date.parse(a.endsAt);

/** For the admin list. */
export function announcementStatus(a: Pick<Announcement, "startsAt" | "endsAt" | "archivedAt">, now: number): "Scheduled" | "Showing" | "Ended" | "Archived" {
  if (a.archivedAt) return "Archived";
  if (now < Date.parse(a.startsAt)) return "Scheduled";
  return now < Date.parse(a.endsAt) ? "Showing" : "Ended";
}

/** Should this person see it now? Never seen → yes; seen → only when it repeats and enough days have passed. */
export function dueForViewer(a: Pick<Announcement, "repeatDays">, seenAt: string | null, now: number): boolean {
  if (!seenAt) return true;
  return a.repeatDays !== null && now - Date.parse(seenAt) >= a.repeatDays * 86_400_000;
}

/** The ones a person should see now, newest start first. */
export function announcementsFor(all: Announcement[], seen: Map<string, string>, now: number): AppAnnouncement[] {
  return all.filter((a) => isShowing(a, now) && dueForViewer(a, seen.get(a.id) ?? null, now))
    .sort((x, y) => y.startsAt.localeCompare(x.startsAt))
    .map(({ id, eyebrow, title, body, icon, imageUrl, buttons }) => ({ id, eyebrow, title, body, icon, imageUrl, buttons }));
}

/** Push at start: due when the checkbox is on, it has started, it isn't over or archived, and it hasn't been pushed. */
export const pushDue = (a: Announcement, now: number) => a.push && !a.pushedAt && isShowing(a, now);

/** A database row → an Announcement. */
export function announcementFromRow(row: Record<string, unknown>): Announcement {
  return {
    id: String(row.id), eyebrow: String(row.eyebrow ?? ""), title: String(row.title ?? ""), body: String(row.body ?? ""),
    icon: (row.icon as string | null) ?? null, imageUrl: (row.image_url as string | null) ?? null,
    buttons: Array.isArray(row.buttons) ? row.buttons as AnnouncementButton[] : [],
    startsAt: String(row.starts_at), endsAt: String(row.ends_at), repeatDays: (row.repeat_days as number | null) ?? null,
    push: row.push === true, pushTitle: (row.push_title as string | null) ?? null, pushBody: (row.push_body as string | null) ?? null,
    pushedAt: (row.pushed_at as string | null) ?? null, archivedAt: (row.archived_at as string | null) ?? null,
  };
}
/** An Announcement input → database columns. */
export const announcementRow = (a: AnnouncementInput) => ({
  eyebrow: a.eyebrow, title: a.title, body: a.body, icon: a.icon, image_url: a.imageUrl, buttons: a.buttons, starts_at: a.startsAt, ends_at: a.endsAt,
  repeat_days: a.repeatDays, push: a.push, push_title: a.pushTitle, push_body: a.pushBody, updated_at: new Date().toISOString(),
});
