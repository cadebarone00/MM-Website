/**
 * The "Thank you for joining the waitlist" email (owner 2026-12-16): sent once to each NEW waitlist address, right after it is saved.
 * Same look as the Balata welcome email (lib/account/welcomeEmail.ts): its hosted header, photo and footer pictures from
 * balatagolfapp.com/email/, with the message itself as real text (shows even when pictures are blocked). Plain data, no network.
 * Words: approved by the owner 2026-12-16 (THANKS below).
 */

import { SERIES_WORDING_APPROVED, THANKS_LIST_LINE } from "./welcomeSeries";

const SITE = "https://www.balatagolfapp.com";
const IMG = `${SITE}/email`;
const INBOX = "balatagolfapp@gmail.com";
const UNSUBSCRIBE = `mailto:${INBOX}?subject=Unsubscribe&body=Please%20remove%20me%20from%20the%20Balata%20waitlist.`;
const RULES_URL = `${SITE}/balata-press`;

export const THANKS = {
  subject: "Thank you for joining the Balata waitlist",
  heading: "Thank you for joining the waitlist!",
  paragraphs: [
    "Hi there! This is Cade Barone, and I want to personally thank you for joining the Balata waitlist.",
    "You're officially on the list. Balata is the fantasy-style leaderboard app for golf trips, tournaments, and leagues and it's coming in January 2027. You'll be one of the first to know when it's ready.",
    "Until then, try Balata Press, our new golf game, on your next round. All you need is a scorecard.",
  ],
  button: "Read the Balata Press rules",
  reply: "Have an idea, or a golf trip story you want to share? Just reply to this email. Cam and I read every one.",
  signoff: ["See you on the course,", "Cade Barone and Cam Latto", "Co-Founders, Balata"],
} as const;

const GREEN = "#123c2d", INK = "#27342d", GOLD = "#c9a86e";
const FONT = "Georgia,'Times New Roman',serif";

const picture = (file: string, alt: string, height: number) =>
  `<tr><td style="padding:0;line-height:0;font-size:0;"><img src="${IMG}/${file}" width="600" height="${height}" alt="${alt}" style="display:block;width:100%;max-width:600px;height:auto;border:0;outline:none;text-decoration:none;"></td></tr>`;

/** `onList`: they ticked the email list box, so the email adds one line saying so (once the series words are approved). */
export function buildWaitlistThanks(input: { to: string; onList?: boolean }) {
  const paragraphs: readonly string[] = input.onList && SERIES_WORDING_APPROVED ? [...THANKS.paragraphs, THANKS_LIST_LINE] : THANKS.paragraphs;
  const text = [
    THANKS.heading, "",
    ...paragraphs.flatMap((p) => [p, ""]),
    `${THANKS.button}: ${RULES_URL}`, "",
    THANKS.reply, "",
    ...THANKS.signoff, "",
    "Golf is Better Together", SITE, "",
    `Unsubscribe: email ${INBOX} with the subject "Unsubscribe".`,
  ].join("\n");

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${THANKS.subject}</title></head>
<body style="margin:0;padding:0;background:#eef0f3;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef0f3;"><tr><td align="center" style="padding:24px 0;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;">
${picture("hd-1-header.png", "Balata: Golf is Better Together", 97)}
${picture("hd-2-photo.jpg", "Palm trees over a green fairway", 272)}
<tr><td style="padding:30px 32px 6px;font-family:${FONT};color:${GREEN};font-size:26px;line-height:1.25;font-weight:bold;">${THANKS.heading}</td></tr>
<tr><td style="padding:0 32px;"><div style="width:44px;height:3px;background:${GOLD};font-size:0;line-height:0;">&nbsp;</div></td></tr>
${paragraphs.map((p) => `<tr><td style="padding:16px 32px 0;font-family:${FONT};color:${INK};font-size:17px;line-height:1.6;">${p}</td></tr>`).join("\n")}
<tr><td style="padding:24px 32px 4px;"><a href="${RULES_URL}" target="_blank" style="display:inline-block;background:${GREEN};color:#ffffff;font-family:${FONT};font-size:16px;font-weight:bold;text-decoration:none;padding:13px 26px;border-radius:4px;">${THANKS.button}</a></td></tr>
<tr><td style="padding:20px 32px 0;font-family:${FONT};color:${INK};font-size:17px;line-height:1.6;">${THANKS.reply}</td></tr>
<tr><td style="padding:22px 32px 28px;font-family:${FONT};color:${INK};font-size:17px;line-height:1.5;">${THANKS.signoff[0]}<br><strong style="color:${GREEN};">${THANKS.signoff[1]}</strong><br><span style="color:#5f6b66;font-size:15px;">${THANKS.signoff[2]}</span></td></tr>
${picture("hd-7-footer.png", "Golf is Better Together. www.balatagolfapp.com. 2026 Balata", 132)}
<tr><td align="center" style="padding:14px 16px 18px;font-family:${FONT};font-size:12px;"><a href="${UNSUBSCRIBE}" style="color:#5f6b66;">Unsubscribe</a></td></tr>
</table>
</td></tr></table>
</body></html>`;

  return { to: input.to, subject: THANKS.subject, html, text, replyTo: INBOX };
}
