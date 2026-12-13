import { test } from "node:test";
import assert from "node:assert/strict";
import net from "node:net";
import nodemailer from "nodemailer";
import { buildFeedbackEmail, feedbackEmailSettings, sendFeedbackEmail } from "./feedbackEmail";

const settings = { to: "balatagolfapp@gmail.com", user: "balatagolfapp@gmail.com", password: "abcdabcdabcdabcd" };
const quiet = () => { const original = console.error; console.error = () => {}; return () => { console.error = original; }; };

test("settings: all three required; app password spaces removed", () => {
  assert.equal(feedbackEmailSettings({}), null);
  assert.equal(feedbackEmailSettings({ FEEDBACK_EMAIL_TO: "a@b.c", GMAIL_SMTP_USER: "a@b.c" }), null);
  assert.equal(feedbackEmailSettings({ FEEDBACK_EMAIL_TO: "a@b.c", GMAIL_SMTP_USER: "a@b.c", GMAIL_SMTP_APP_PASSWORD: "   " }), null);
  assert.deepEqual(feedbackEmailSettings({ FEEDBACK_EMAIL_TO: " a@b.c ", GMAIL_SMTP_USER: "u@b.c", GMAIL_SMTP_APP_PASSWORD: "abcd efgh ijkl mnop" }), { to: "a@b.c", user: "u@b.c", password: "abcdefghijklmnop" });
});

test("email content: who, what, when (Central)", () => {
  const mail = buildFeedbackEmail({ to: "t@x.com", from: "f@x.com", username: "cade", displayName: "Cade Barone", message: "Add a dark mode", at: new Date("2026-12-12T18:00:00Z") });
  assert.equal(mail.subject, "New Balata feedback from @cade");
  assert.equal(mail.from, "Balata <f@x.com>");
  assert.equal(mail.to, "t@x.com");
  assert.match(mail.text, /^Add a dark mode/);
  assert.match(mail.text, /From: Cade Barone \(@cade\)/);
  assert.match(mail.text, /Dec 12, 2026, 12:00 PM Central/);
  const anon = buildFeedbackEmail({ to: "t", from: "f", username: null, displayName: null, message: "hi", at: new Date() });
  assert.equal(anon.subject, "New Balata feedback from a player");
});

test("no settings = skipped, nothing sent", async () => {
  let calls = 0;
  assert.equal(await sendFeedbackEmail({ username: "c", displayName: null, message: "m" }, { settings: null, sender: { sendMail: async () => { calls++; } } }), "skipped");
  assert.equal(calls, 0);
});

test("send error or hang = failed, never throws", async () => {
  const restore = quiet();
  try {
    assert.equal(await sendFeedbackEmail({ username: "c", displayName: null, message: "m" }, { settings, sender: { sendMail: async () => { throw new Error("Invalid login"); } } }), "failed");
    assert.equal(await sendFeedbackEmail({ username: "c", displayName: null, message: "m" }, { settings, timeoutMs: 50, sender: { sendMail: () => new Promise(() => {}) } }), "failed");
  } finally { restore(); }
});

/** A tiny pretend mail server: accepts one login + one message and remembers it. */
function fakeSmtp() {
  const got: { auth?: string; data: string } = { data: "" };
  const server = net.createServer(socket => {
    let inData = false;
    socket.write("220 fake ESMTP\r\n");
    socket.on("data", chunk => {
      for (const line of chunk.toString().split("\r\n")) {
        if (inData) { if (line === ".") { inData = false; socket.write("250 queued\r\n"); } else got.data += line + "\n"; continue; }
        if (!line) continue;
        if (/^EHLO/i.test(line)) socket.write("250-fake\r\n250 AUTH PLAIN\r\n");
        else if (/^AUTH PLAIN/i.test(line)) { got.auth = Buffer.from(line.split(" ")[2], "base64").toString(); socket.write("235 ok\r\n"); }
        else if (/^DATA/i.test(line)) { inData = true; socket.write("354 go\r\n"); }
        else if (/^QUIT/i.test(line)) { socket.end("221 bye\r\n"); }
        else socket.write("250 ok\r\n");
      }
    });
  });
  return { got, server };
}

test("real SMTP round trip to a pretend mail server", async () => {
  const { got, server } = fakeSmtp();
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  const port = (server.address() as net.AddressInfo).port;
  try {
    const sender = nodemailer.createTransport({ host: "127.0.0.1", port, secure: false, ignoreTLS: true, auth: { user: settings.user, pass: settings.password } });
    const result = await sendFeedbackEmail({ username: "cade", displayName: "Cade", message: "Love the app" }, { settings, sender });
    assert.equal(result, "sent");
    assert.equal(got.auth, `\0${settings.user}\0${settings.password}`);
    assert.match(got.data, /Subject: New Balata feedback from @cade/);
    assert.match(got.data, /To: balatagolfapp@gmail\.com/);
    assert.match(got.data, /Love the app/);
  } finally { server.close(); }
});
