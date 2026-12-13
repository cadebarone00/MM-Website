import nodemailer from "nodemailer";

/** Emails each app suggestion (☰ → Feedback) to the Balata inbox (owner 2026-12-12).
 *  Off until all three settings exist; never throws, so a failed email never breaks feedback. */

export type FeedbackEmailSettings = { to: string; user: string; password: string };
export type FeedbackEmail = { from: string; to: string; subject: string; text: string };
type Sender = { sendMail: (mail: FeedbackEmail) => Promise<unknown> };

export function feedbackEmailSettings(env: Record<string, string | undefined> = process.env): FeedbackEmailSettings | null {
  const to = env.FEEDBACK_EMAIL_TO?.trim(), user = env.GMAIL_SMTP_USER?.trim(), password = env.GMAIL_SMTP_APP_PASSWORD?.replace(/\s/g, "");
  return to && user && password ? { to, user, password } : null;
}

export function buildFeedbackEmail(input: { to: string; from: string; username: string | null; displayName: string | null; message: string; at: Date }): FeedbackEmail {
  const who = input.username ? `@${input.username}` : "a player";
  const when = input.at.toLocaleString("en-US", { timeZone: "America/Chicago", dateStyle: "medium", timeStyle: "short" });
  const name = input.displayName ? `${input.displayName} (${who})` : who;
  return {
    from: `Balata <${input.from}>`,
    to: input.to,
    subject: `New Balata feedback from ${who}`,
    text: `${input.message}\n\n—\nFrom: ${name}\nSent: ${when} Central`,
  };
}

/** Returns "skipped" (no settings), "sent" or "failed". */
export async function sendFeedbackEmail(
  input: { username: string | null; displayName: string | null; message: string; at?: Date },
  options: { settings?: FeedbackEmailSettings | null; sender?: Sender; timeoutMs?: number } = {},
): Promise<"skipped" | "sent" | "failed"> {
  const settings = options.settings === undefined ? feedbackEmailSettings() : options.settings;
  if (!settings) return "skipped";
  const timeoutMs = options.timeoutMs ?? 8000;
  const sender = options.sender ?? nodemailer.createTransport({
    host: "smtp.gmail.com", port: 465, secure: true,
    auth: { user: settings.user, pass: settings.password },
    connectionTimeout: timeoutMs, greetingTimeout: timeoutMs, socketTimeout: timeoutMs,
  });
  const mail = buildFeedbackEmail({ ...input, to: settings.to, from: settings.user, at: input.at ?? new Date() });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      sender.sendMail(mail),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("timed out")), timeoutMs); }),
    ]);
    return "sent";
  } catch (error) {
    console.error("[feedback email] not sent:", error instanceof Error ? error.message : error);
    return "failed";
  } finally {
    clearTimeout(timer);
  }
}
