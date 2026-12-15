import { MILESTONE_IDS, type MilestoneId } from "./testimonialAsk.ts";

/**
 * The testimonial ask email (project_specs.md "Feature: Testimonial collector", Part 3). Same look as the welcome email:
 * the owner's hosted Canva pictures for the header, photo, sign-off and footer, with the new words as real text in between.
 * Pure TypeScript (no sending here): the admin page previews it, the server sends it. Replying to it reaches the Balata
 * inbox, which is the easy way for a golfer to answer; the owner then adds it in /admin/testimonials ("Add one I collected").
 */
const SITE = "https://www.balatagolfapp.com";
const IMG = `${SITE}/email`;
const OPEN_URL = `${SITE}/website`;
export const ASK_INBOX = "balatagolfapp@gmail.com";
const UNSUBSCRIBE = `mailto:${ASK_INBOX}?subject=Unsubscribe&body=Please%20remove%20me%20from%20the%20Balata%20email%20list.`;

export type AskEmailCopy = { label: string; subject: string; lead: string };
export const ASK_EMAIL_COPY: Record<MilestoneId, AskEmailCopy> = {
  fifthRound: { label: "5th round", subject: "Congrats on 5 rounds! How's Balata going?", lead: "Five rounds on Balata. Nice work!" },
  firstTrip: { label: "First trip", subject: "How was your trip? We'd love to hear it", lead: "Your first Golf Trip on Balata is in the books." },
  firstTourney: { label: "First tourney", subject: "Your first tourney is complete. How did Balata do?", lead: "Your first Tourney on Balata is complete." },
  firstLeague: { label: "First league", subject: "Your league season is complete. How did Balata do?", lead: "Your first League season on Balata is complete." },
  thirtyDays: { label: "30 days", subject: "A month with Balata. What do you think so far?", lead: "You've been with Balata for a month now." },
};
export const askEmailMilestones = MILESTONE_IDS;

export type AskEmail = { from: string; to: string; subject: string; html: string; text: string; replyTo: string };

const BODY = "Balata is built with its community, and hearing from golfers like you is the best way to make it better. Would you share a sentence or two about your experience?";
const HOW = "Just reply to this email with your review. If it's OK for us to show it on our website, tell us the name you'd like us to use (or say \"anonymous\").";

const PICTURES: { file: string; alt: string; height: number }[] = [
  { file: "hd-1-header.png", alt: "Balata: Golf is Better Together", height: 97 },
  { file: "hd-2-photo.jpg", alt: "Palm trees over a green fairway", height: 272 },
];
const AFTER: { file: string; alt: string; height: number }[] = [
  { file: "hd-6-signoff.png", alt: "See you on the course, Cade Barone and Cam Latto, Co-Founders, Balata", height: 161 },
  { file: "hd-7-footer.png", alt: "Golf is Better Together. www.balatagolfapp.com. 2026 Balata", height: 132 },
];
const picture = ({ file, alt, height }: { file: string; alt: string; height: number }) =>
  `<tr><td style="padding:0;line-height:0;font-size:0;"><img src="${IMG}/${file}" width="600" height="${height}" alt="${alt}" style="display:block;width:100%;max-width:600px;height:auto;border:0;outline:none;text-decoration:none;"></td></tr>`;

export function buildAskEmail(input: { milestone: MilestoneId; to: string; from: string; replyTo?: string }): AskEmail {
  const copy = ASK_EMAIL_COPY[input.milestone];
  const replyTo = input.replyTo ?? ASK_INBOX;
  const reply = `mailto:${replyTo}?subject=${encodeURIComponent("My Balata review")}`;
  const serif = "Georgia,'Times New Roman',serif";
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${copy.subject}</title></head>
<body style="margin:0;padding:0;background:#eef0f3;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef0f3;"><tr><td align="center" style="padding:24px 0;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;">
${PICTURES.map(picture).join("\n")}
<tr><td align="center" style="padding:36px 36px 8px;font-family:${serif};color:#123c2d;">
<p style="margin:0 0 6px;font-size:13px;letter-spacing:2px;color:#9a7b2f;">SHARE A REVIEW</p>
<h1 style="margin:0 0 16px;font-size:28px;line-height:1.25;font-weight:bold;color:#123c2d;">${copy.lead}</h1>
<p style="margin:0 0 16px;font-size:17px;line-height:1.6;color:#2b3a34;">${BODY}</p>
<p style="margin:0 0 26px;font-size:17px;line-height:1.6;color:#2b3a34;">${HOW}</p>
</td></tr>
<tr><td align="center" style="padding:0 36px 12px;">
<a href="${reply}" style="display:inline-block;background:#123c2d;color:#e2d795;font-family:${serif};font-size:18px;font-weight:bold;text-decoration:none;padding:15px 34px;border-radius:8px;">Reply with your review</a>
</td></tr>
<tr><td align="center" style="padding:6px 36px 30px;font-family:${serif};font-size:15px;"><a href="${OPEN_URL}" style="color:#123c2d;">Or open Balata</a></td></tr>
${AFTER.map(picture).join("\n")}
<tr><td align="center" style="padding:14px 16px 18px;font-family:${serif};font-size:12px;"><a href="${UNSUBSCRIBE}" style="color:#5f6b66;">Unsubscribe</a></td></tr>
</table>
</td></tr></table>
</body></html>`;
  const text = `${copy.lead}

${BODY}

${HOW}

Reply to this email, or open Balata: ${OPEN_URL}

See you on the course,
Cade Barone and Cam Latto
Co-Founders, Balata

Golf is Better Together
${SITE}

Unsubscribe: email ${ASK_INBOX} with the subject "Unsubscribe".`;
  const from = input.from.includes("<") ? input.from : `Balata <${input.from}>`;
  return { from, to: input.to, subject: copy.subject, html, text, replyTo };
}
