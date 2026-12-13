import nodemailer from "nodemailer";

/**
 * The Balata welcome email (owner 2026-12-13): sent once to each new golfer right after sign-up finishes.
 * Built only from pictures hosted at balatagolfapp.com/email/ (the owner's Canva design), so nothing is attached.
 * Sent from the Balata Gmail over SMTP, with the same two settings the Feedback email uses. Without them it's skipped.
 * Never throws: a failed welcome email never breaks sign-up.
 */

/** Resend (preferred: "Balata <hello@balatagolfapp.com>", works for brand-new Gmail accounts that can't make app
 *  passwords) or Gmail SMTP (the Feedback email's settings). */
export type WelcomeEmailSettings =
  | { kind: "resend"; apiKey: string; from: string; replyTo: string }
  | { kind: "gmail"; user: string; password: string };
export type WelcomeEmail = { from: string; to: string; subject: string; html: string; text: string; replyTo?: string };
type Sender = { sendMail: (mail: WelcomeEmail) => Promise<unknown> };

const SITE = "https://www.balatagolfapp.com";
const IMG = `${SITE}/email`;
const EXPLORE_URL = `${SITE}/website`;
const INBOX = "balatagolfapp@gmail.com";
const UNSUBSCRIBE = `mailto:${INBOX}?subject=Unsubscribe&body=Please%20remove%20me%20from%20the%20Balata%20email%20list.`;

export function welcomeEmailSettings(env: Record<string, string | undefined> = process.env): WelcomeEmailSettings | null {
  const apiKey = env.RESEND_API_KEY?.trim(), from = env.EMAIL_FROM?.trim();
  if (apiKey && from) return { kind: "resend", apiKey, from, replyTo: INBOX };
  const user = env.GMAIL_SMTP_USER?.trim(), password = env.GMAIL_SMTP_APP_PASSWORD?.replace(/\s/g, "");
  return user && password ? { kind: "gmail", user, password } : null;
}

/** Sends through Resend's API; any non-2xx answer is a failure. */
function resendSender(apiKey: string, timeoutMs: number): Sender {
  return {
    sendMail: async (mail) => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST", signal: AbortSignal.timeout(timeoutMs),
        headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: mail.from, to: [mail.to], subject: mail.subject, html: mail.html, text: mail.text, reply_to: mail.replyTo }),
      });
      if (!response.ok) throw new Error(`Resend ${response.status}: ${(await response.text().catch(() => "")).slice(0, 200)}`);
    },
  };
}

// Each picture is 1200px wide, shown at 600 so it stays sharp on phones. Heights keep the layout steady while loading.
const PICTURES: { file: string; alt: string; height: number; href?: string }[] = [
  { file: "hd-1-header.png", alt: "Balata: Golf is Better Together", height: 97 },
  { file: "hd-2-photo.jpg", alt: "Palm trees over a green fairway", height: 272 },
  { file: "hd-3-welcome.png", alt: "Welcome To Balata", height: 83 },
  { file: "hd-4a-letter.png", alt: "Hi there! This is Cade Barone and I want to be the first to welcome you!", height: 323 },
  { file: "hd-4b-letter.png", alt: "Balata was built with the simple purpose of growing the game of golf by encouraging it to be shared.", height: 296 },
  { file: "hd-5-button.png", alt: "Explore Balata", height: 84, href: EXPLORE_URL },
  { file: "hd-6-signoff.png", alt: "See you on the course, Cade Barone and Cam Latto, Co-Founders, Balata", height: 161 },
  { file: "hd-7-footer.png", alt: "Golf is Better Together. www.balatagolfapp.com. 2026 Balata", height: 132 },
];

const TEXT = `Welcome To Balata

Hi there! This is Cade Barone and I want to be the first to welcome you!

We are so excited you are a Balata Member and are now a part of our golf community. We look forward to enhancing your experiences on the course. We cannot stress enough that Balata is not just an app, it's a community you are now a part of. Our hope is that you know we want to work with you to make this the best golf app on the market. If you have anything you want to see going forward, just reach out and I or Cam will get back to you.

Set a career low, win a tournament, beat all your friends on a golf trip? We want to shout you out so let us know (unless we beat you to it).

Balata was built with the simple purpose of growing the game of golf by encouraging it to be shared. Our app is the tool that enhances your golfing experience, and never meant to dilute it. We have designed Balata so that you spend less time thinking about what is possible on the course and more time playing with the people you enjoy playing with. After all, that's what makes this game so special.

Whether you're organizing your next golf trip, competing in a tournament, or simply keeping score with friends, Balata is there to make those memories even more special.

Explore Balata: ${EXPLORE_URL}

See you on the course,
Cade Barone and Cam Latto
Co-Founders, Balata

Golf is Better Together
${SITE}

Unsubscribe: email ${INBOX} with the subject "Unsubscribe".`;

export function buildWelcomeEmail(input: { to: string; from: string; replyTo?: string }): WelcomeEmail {
  const rows = PICTURES.map(({ file, alt, height, href }) => {
    const img = `<img src="${IMG}/${file}" width="600" height="${height}" alt="${alt}" style="display:block;width:100%;max-width:600px;height:auto;border:0;outline:none;text-decoration:none;">`;
    return `<tr><td style="padding:0;line-height:0;font-size:0;">${href ? `<a href="${href}" target="_blank">${img}</a>` : img}</td></tr>`;
  }).join("\n");
  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Welcome To Balata</title></head>
<body style="margin:0;padding:0;background:#eef0f3;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#eef0f3;"><tr><td align="center" style="padding:24px 0;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width:100%;max-width:600px;background:#ffffff;">
${rows}
<tr><td align="center" style="padding:14px 16px 18px;font-family:Georgia,'Times New Roman',serif;font-size:12px;"><a href="${UNSUBSCRIBE}" style="color:#5f6b66;">Unsubscribe</a></td></tr>
</table>
</td></tr></table>
</body></html>`;
  // A full "Name <address>" sender is kept as given; a bare address becomes "Balata <address>".
  const from = input.from.includes("<") ? input.from : `Balata <${input.from}>`;
  return { from, to: input.to, subject: "Welcome To Balata", html, text: TEXT, ...(input.replyTo ? { replyTo: input.replyTo } : {}) };
}

/** Steps the send needs from the database; passed in so tests can fake them. */
export type WelcomeStore = {
  /** Marks this profile's welcome as sent, only if it wasn't already. Returns the email to send to, or null if another request already claimed it (or there's no email). */
  claim: (profileId: string) => Promise<string | null>;
  /** Clears the mark after a failed send, so it can be tried again. */
  release: (profileId: string) => Promise<void>;
};

/** Returns "skipped" (no settings or already sent), "sent" or "failed". */
export async function sendWelcomeEmailOnce(
  profileId: string,
  store: WelcomeStore,
  options: { settings?: WelcomeEmailSettings | null; sender?: Sender; timeoutMs?: number } = {},
): Promise<"skipped" | "sent" | "failed"> {
  const settings = options.settings === undefined ? welcomeEmailSettings() : options.settings;
  if (!settings) return "skipped";
  let to: string | null;
  try {
    to = await store.claim(profileId);
  } catch (error) {
    console.error("[welcome email] couldn't check:", error instanceof Error ? error.message : error);
    return "failed";
  }
  if (!to) return "skipped";
  const timeoutMs = options.timeoutMs ?? 8000;
  const sender = options.sender ?? (settings.kind === "resend" ? resendSender(settings.apiKey, timeoutMs) : nodemailer.createTransport({
    host: "smtp.gmail.com", port: 465, secure: true,
    auth: { user: settings.user, pass: settings.password },
    connectionTimeout: timeoutMs, greetingTimeout: timeoutMs, socketTimeout: timeoutMs,
  }));
  const mail = settings.kind === "resend"
    ? buildWelcomeEmail({ to, from: settings.from, replyTo: settings.replyTo })
    : buildWelcomeEmail({ to, from: settings.user });
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    await Promise.race([
      sender.sendMail(mail),
      new Promise((_, reject) => { timer = setTimeout(() => reject(new Error("timed out")), timeoutMs); }),
    ]);
    return "sent";
  } catch (error) {
    console.error("[welcome email] not sent:", error instanceof Error ? error.message : error);
    await store.release(profileId).catch(() => {});
    return "failed";
  } finally {
    clearTimeout(timer);
  }
}
