/**
 * The Balata email template (owner 2026-12-15): the one look for every email we send besides the welcome email.
 * Header picture, a small gold-brown label, a headline, paragraphs, a main button, an optional smaller gold button,
 * the Cade + Cam sign-off picture, a green footer (live text so it carries the (c)), and an Unsubscribe line.
 * Pure TypeScript (no sending here). First user: the testimonial ask (lib/testimonials/askEmail.ts).
 * Pictures are the owner's hosted Canva files at balatagolfapp.com/email/. Buttons never wrap to a second line.
 */
const SITE = "https://www.balatagolfapp.com";
const IMG = `${SITE}/email`;
export const BRAND_INBOX = "balatagolfapp@gmail.com";
const UNSUBSCRIBE = `mailto:${BRAND_INBOX}?subject=Unsubscribe&body=Please%20remove%20me%20from%20the%20Balata%20email%20list.`;
const SERIF = "Georgia,'Times New Roman',serif";

export type BrandedLink = { label: string; href: string };
export type BrandedEmailInput = {
  /** Browser tab / inbox preview title. */
  title: string;
  /** Small label above the headline, e.g. "SHARE A REVIEW". */
  label?: string;
  headline: string;
  paragraphs: readonly string[];
  /** The big green button. */
  button?: BrandedLink;
  /** A smaller gold button under "or". */
  secondary?: BrandedLink;
};

const escapeHtml = (value: string) => value.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const picture = (file: string, alt: string, height: number) =>
  `<tr><td style="padding:0;line-height:0;font-size:0;"><img src="${IMG}/${file}" width="600" height="${height}" alt="${alt}" style="display:block;width:100%;max-width:600px;height:auto;border:0;outline:none;text-decoration:none;"></td></tr>`;

/** A button that stays on one line in every mail app. */
function button({ label, href }: BrandedLink, look: { background: string; color: string; size: number; padY: number; padX: number }): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto;"><tr><td align="center" bgcolor="${look.background}" style="background:${look.background};border-radius:8px;">`
    + `<a href="${href}" target="_blank" style="display:inline-block;white-space:nowrap;background:${look.background};color:${look.color};font-family:${SERIF};font-size:${look.size}px;font-weight:bold;line-height:1.2;text-decoration:none;padding:${look.padY}px ${look.padX}px;border-radius:8px;">${escapeHtml(label)}</a></td></tr></table>`;
}

export function brandedEmailHtml(input: BrandedEmailInput): string {
  const body = input.paragraphs.map((p) => `<p style="margin:0 0 16px;font-size:17px;line-height:1.6;color:#2b3a34;">${escapeHtml(p)}</p>`).join("\n");
  const buttons = [
    input.button ? `<tr><td align="center" style="padding:10px 36px 0;">${button(input.button, { background: "#123c2d", color: "#e2d795", size: 18, padY: 15, padX: 30 })}</td></tr>` : "",
    input.secondary ? `<tr><td align="center" style="padding:14px 36px 0;font-family:${SERIF};font-size:15px;color:#5f6b66;">or</td></tr>\n<tr><td align="center" style="padding:10px 36px 0;">${button(input.secondary, { background: "#e2d795", color: "#123c2d", size: 15, padY: 10, padX: 22 })}</td></tr>` : "",
  ].filter(Boolean).join("\n");
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${escapeHtml(input.title)}</title></head>
<body style="margin:0;padding:0;background:#eef0f3;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef0f3;"><tr><td align="center" style="padding:24px 0;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;">
${picture("hd-1-header.png", "Balata: Golf is Better Together", 97)}
<tr><td align="center" style="padding:36px 36px 8px;font-family:${SERIF};color:#123c2d;">
${input.label ? `<p style="margin:0 0 6px;font-size:13px;letter-spacing:2px;color:#9a7b2f;">${escapeHtml(input.label)}</p>\n` : ""}<h1 style="margin:0 0 16px;font-size:28px;line-height:1.25;font-weight:bold;color:#123c2d;">${escapeHtml(input.headline)}</h1>
${body}
</td></tr>
${buttons}
<tr><td style="padding:0 0 26px;line-height:0;font-size:0;">&nbsp;</td></tr>
${picture("hd-6-signoff.png", "See you on the course, Cade Barone and Cam Latto, Co-Founders, Balata", 161)}
<tr><td align="center" bgcolor="#133d2e" style="background:#133d2e;padding:30px 20px 28px;font-family:${SERIF};color:#ffffff;">
<p style="margin:0 0 14px;font-size:28px;font-style:italic;font-weight:bold;line-height:1.2;color:#ffffff;">Golf is Better Together</p>
<p style="margin:0 0 22px;font-size:16px;line-height:1.4;"><a href="${SITE}" style="color:#ffffff;text-decoration:none;">www.balatagolfapp.com</a></p>
<table role="presentation" width="90%" cellpadding="0" cellspacing="0" border="0" align="center"><tr><td style="border-top:1px solid #2f6b55;font-size:0;line-height:0;">&nbsp;</td></tr></table>
<p style="margin:18px 0 0;font-size:16px;line-height:1.4;color:#ffffff;">&copy; 2026 Balata</p>
</td></tr>
<tr><td align="center" style="padding:14px 16px 18px;font-family:${SERIF};font-size:12px;"><a href="${UNSUBSCRIBE}" style="color:#5f6b66;">Unsubscribe</a></td></tr>
</table>
</td></tr></table>
</body></html>`;
}

/** The plain-text twin of the same email (for mail apps that don't show HTML). */
export function brandedEmailText(input: BrandedEmailInput): string {
  return [
    input.headline,
    ...input.paragraphs,
    input.button ? `${input.button.label}: ${input.button.href}` : "",
    input.secondary ? `Or ${input.secondary.label}: ${input.secondary.href}` : "",
    "See you on the course,\nCade Barone and Cam Latto\nCo-Founders, Balata",
    `Golf is Better Together\n${SITE}\n© 2026 Balata`,
    `Unsubscribe: email ${BRAND_INBOX} with the subject "Unsubscribe".`,
  ].filter(Boolean).join("\n\n");
}
