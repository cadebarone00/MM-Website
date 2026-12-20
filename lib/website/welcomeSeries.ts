/**
 * The welcome series for people on the Balata email list (project_specs.md "Welcome series + HQ Email schedule + HQ
 * Social schedule", Phase 1, owner approved 2026-12-19). Day 0 is the existing waitlist thank-you (plus one list line);
 * Day 3 and Day 7 are below. Plain data and rules, no network. Edit the words here.
 *
 * Nothing sends until BOTH switches below are set: the owner approves the words, and a mailing address is filled in
 * (US anti-spam law asks every marketing email to show one).
 */

/** Owner approves the Day 0 line + Day 3 + Day 7 words → set to true. */
export const SERIES_WORDING_APPROVED = true as boolean; // owner approved the words 2026-12-20
/** The postal address shown at the bottom of list emails (a PO box is fine), e.g. "PO Box 123, Dallas, TX 75201". */
export const MAILING_ADDRESS = null as string | null;
export const seriesReady = () => SERIES_WORDING_APPROVED && Boolean(MAILING_ADDRESS?.trim());

const SITE = "https://www.balatagolfapp.com";
const IMG = `${SITE}/email`;
export const INBOX = "balatagolfapp@gmail.com";

/** The one extra line in the Day 0 thank-you, only for people who ticked the email list box. */
export const THANKS_LIST_LINE = "You're also on the Balata email list, so you'll get our news, new features, and golf games. Every email has an unsubscribe link.";

export type SeriesStep = "day3" | "day7";
export const SERIES_STEPS: readonly SeriesStep[] = ["day3", "day7"];

export const SERIES = {
  day3: {
    subject: "What Balata will do for your golf trip",
    heading: "Your golf trip, all in one place",
    paragraphs: [
      "Hi, it's Cade again. You joined the Balata email list a few days ago, so here's what Balata does for a golf trip.",
      "Pick teams with captains and a live team draft, then set the matches. Team and individual competitions run at the same time, on one leaderboard.",
      "Every score updates live, so the whole group sees every match, not just their own. Friends and family can follow along on Balata Live.",
      "Plan your lodging, flights, and daily schedule in one place, shared with everyone. Balata comes out in January 2027, so if a trip is coming up, you'll be ready.",
    ],
    button: { label: "See everything Balata does", url: `${SITE}/about` },
  },
  day7: {
    subject: "Try Balata Press on your next round",
    heading: "A new game for your next round",
    paragraphs: [
      "Balata Press is our golf game for any round with friends. All you need is a scorecard.",
      "Read the rules, then try it the next time you tee it up.",
      "Know someone who'd love Balata? Send them balatagolfapp.com so they can join the waitlist too. Golf is better together.",
    ],
    button: { label: "Read the Balata Press rules", url: `${SITE}/balata-press` },
  },
} as const satisfies Record<SeriesStep, { subject: string; heading: string; paragraphs: readonly string[]; button: { label: string; url: string } }>;

export const SERIES_REPLY = "Have an idea, or a golf trip story you want to share? Just reply to this email. Cam and I read every one.";
export const SERIES_SIGNOFF = ["See you on the course,", "Cade Barone and Cam Latto", "Co-Founders, Balata"] as const;
export const SERIES_WHY = "You're getting this because you joined the Balata email list at balatagolfapp.com.";

// ---------------------------------------------------------------------------------------------------------------------
// When each email is due
// ---------------------------------------------------------------------------------------------------------------------

const DAY = 24 * 60 * 60 * 1000;

export type SeriesPerson = { optInAt: Date | null; unsubscribedAt: Date | null; sent: Partial<Record<SeriesStep, Date>> };

/**
 * The one email this person should get now, or null. Day 3 = 3 days after they joined the list. Day 7 = 7 days after
 * they joined AND at least 4 days after their Day 3, so someone who joined weeks ago (the first waitlist people) still
 * gets them 4 days apart, never back to back. Unsubscribed or already sent = nothing.
 */
export function nextStep(person: SeriesPerson, now: Date): SeriesStep | null {
  if (person.unsubscribedAt || !person.optInAt) return null;
  const joined = person.optInAt.getTime(), t = now.getTime();
  const day3 = person.sent.day3;
  if (!day3) return t >= joined + 3 * DAY ? "day3" : null;
  if (person.sent.day7) return null;
  return t >= Math.max(joined + 7 * DAY, day3.getTime() + 4 * DAY) ? "day7" : null;
}

// ---------------------------------------------------------------------------------------------------------------------
// Unsubscribe links
// ---------------------------------------------------------------------------------------------------------------------

/** The private random code in every unsubscribe link (a uuid; it says nothing about the person). */
export const isUnsubscribeToken = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);

/** The page a person sees (has an "Unsubscribe" button, so mail scanners that open links don't unsubscribe anyone). */
export const unsubscribePageUrl = (token: string) => `${SITE}/email/unsubscribe?t=${encodeURIComponent(token)}`;
/** The one-click address Gmail and Yahoo call from their own "Unsubscribe" button (a POST). */
export const unsubscribeOneClickUrl = (token: string) => `${SITE}/api/email/unsubscribe?t=${encodeURIComponent(token)}`;

/** The headers Gmail and Yahoo ask for on list email, so their built-in Unsubscribe button works in one click. */
export const listUnsubscribeHeaders = (token: string) => ({
  "List-Unsubscribe": `<${unsubscribeOneClickUrl(token)}>, <mailto:${INBOX}?subject=Unsubscribe>`,
  "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
});

// ---------------------------------------------------------------------------------------------------------------------
// The email itself (same look as the waitlist thank-you, lib/website/waitlistThanks.ts)
// ---------------------------------------------------------------------------------------------------------------------

const GREEN = "#123c2d", INK = "#27342d", GOLD = "#e2d795", GRAY = "#5f6b66";
const FONT = "Georgia,'Times New Roman',serif";
const picture = (file: string, alt: string, height: number) =>
  `<tr><td style="padding:0;line-height:0;font-size:0;"><img src="${IMG}/${file}" width="600" height="${height}" alt="${alt}" style="display:block;width:100%;max-width:600px;height:auto;border:0;outline:none;text-decoration:none;"></td></tr>`;
const escapeHtml = (value: string) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export function buildSeriesEmail(step: SeriesStep, input: { to: string; token: string; address: string }) {
  const m = SERIES[step];
  const unsubscribe = unsubscribePageUrl(input.token);
  const text = [
    m.heading, "",
    ...m.paragraphs.flatMap((p) => [p, ""]),
    `${m.button.label}: ${m.button.url}`, "",
    SERIES_REPLY, "",
    ...SERIES_SIGNOFF, "",
    "Golf is Better Together", SITE, "",
    SERIES_WHY,
    `Unsubscribe: ${unsubscribe}`,
    input.address,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(m.subject)}</title></head>
<body style="margin:0;padding:0;background:#eef0f3;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef0f3;"><tr><td align="center" style="padding:24px 0;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;">
${picture("hd-1-header.png", "Balata: Golf is Better Together", 97)}
${picture("hd-2-photo.jpg", "Palm trees over a green fairway", 272)}
<tr><td style="padding:30px 32px 6px;font-family:${FONT};color:${GREEN};font-size:26px;line-height:1.25;font-weight:bold;">${escapeHtml(m.heading)}</td></tr>
<tr><td style="padding:0 32px;"><div style="width:44px;height:3px;background:${GOLD};font-size:0;line-height:0;">&nbsp;</div></td></tr>
${m.paragraphs.map((p) => `<tr><td style="padding:16px 32px 0;font-family:${FONT};color:${INK};font-size:17px;line-height:1.6;">${escapeHtml(p)}</td></tr>`).join("\n")}
<tr><td style="padding:24px 32px 4px;"><a href="${m.button.url}" target="_blank" style="display:inline-block;background:${GREEN};color:#ffffff;font-family:${FONT};font-size:16px;font-weight:bold;text-decoration:none;padding:13px 26px;border-radius:4px;">${escapeHtml(m.button.label)}</a></td></tr>
<tr><td style="padding:20px 32px 0;font-family:${FONT};color:${INK};font-size:17px;line-height:1.6;">${escapeHtml(SERIES_REPLY)}</td></tr>
<tr><td style="padding:22px 32px 28px;font-family:${FONT};color:${INK};font-size:17px;line-height:1.5;">${SERIES_SIGNOFF[0]}<br><strong style="color:${GREEN};">${SERIES_SIGNOFF[1]}</strong><br><span style="color:${GRAY};font-size:15px;">${SERIES_SIGNOFF[2]}</span></td></tr>
${picture("hd-7-footer.png", "Golf is Better Together. www.balatagolfapp.com. 2026 Balata", 132)}
<tr><td align="center" style="padding:14px 24px 18px;font-family:${FONT};font-size:12px;line-height:1.6;color:${GRAY};">${escapeHtml(SERIES_WHY)}<br><a href="${unsubscribe}" style="color:${GRAY};">Unsubscribe</a><br>${escapeHtml(input.address)}</td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { to: input.to, subject: m.subject, html, text, replyTo: INBOX, headers: listUnsubscribeHeaders(input.token) };
}
