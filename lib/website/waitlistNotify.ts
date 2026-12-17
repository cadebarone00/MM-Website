/**
 * The email Balata gets when someone joins the waitlist (owner 2026-12-16: "if people put their email, have it send us an email").
 * Sent once per new address, through the same Resend setup as the welcome email (lib/email/sendEmail.ts). Plain data, no network.
 */

/** Where signup alerts go. WAITLIST_NOTIFY_TO can point somewhere else; default = the Balata inbox. */
export const waitlistNotifyTo = (env: Record<string, string | undefined> = process.env) =>
  env.WAITLIST_NOTIFY_TO?.trim() || "balatagolfapp@gmail.com";

const esc = (value: string) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** thanksSent: whether Resend accepted the "thank you for joining" email to this person (null = not tried). */
export function buildWaitlistNotice(input: { email: string; at: Date; page?: string | null; thanksSent?: boolean | null }) {
  const when = input.at.toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" });
  const page = input.page && /^\/[A-Za-z0-9/_-]{0,80}$/.test(input.page) ? input.page : null;
  const thanks = input.thanksSent === true ? "Thank-you email: sent" : input.thanksSent === false ? "Thank-you email: NOT sent (check Resend and the Vercel logs)" : null;
  const lines = [`${input.email} joined the Balata waitlist.`, `When: ${when} (Central)`, ...(page ? [`Page: ${page}`] : []), ...(thanks ? [thanks] : [])];
  return {
    subject: `New waitlist signup: ${input.email}`,
    text: lines.join("\n"),
    html: `<p><strong>${esc(input.email)}</strong> joined the Balata waitlist.</p><p>When: ${esc(when)} (Central)${page ? `<br>Page: ${esc(page)}` : ""}${thanks ? `<br>${esc(thanks)}` : ""}</p>`,
    replyTo: input.email,
  };
}
