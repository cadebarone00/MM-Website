import { test } from "node:test";
import assert from "node:assert/strict";
import { buildWelcomeEmail, sendWelcomeEmailOnce, welcomeEmailSettings, type WelcomeEmail, type WelcomeStore } from "./welcomeEmail";

const settings = { kind: "gmail" as const, user: "balatagolfapp@gmail.com", password: "abcdabcdabcdabcd" };
const quiet = () => { const original = console.error; console.error = () => {}; return () => { console.error = original; }; };

/** A pretend database: one profile, the "sent" mark claimed at most once. */
function fakeStore(email: string | null = "new@golfer.com") {
  const state = { sentAt: null as string | null, claims: 0, releases: 0 };
  const store: WelcomeStore = {
    claim: async () => { state.claims++; if (state.sentAt) return null; state.sentAt = "now"; return email; },
    release: async () => { state.releases++; state.sentAt = null; },
  };
  return { store, state };
}
const capture = () => { const sent: WelcomeEmail[] = []; return { sent, sender: { sendMail: async (mail: WelcomeEmail) => { sent.push(mail); } } }; };

test("settings: both Gmail settings required; app password spaces removed", () => {
  assert.equal(welcomeEmailSettings({}), null);
  assert.equal(welcomeEmailSettings({ GMAIL_SMTP_USER: "a@b.c" }), null);
  assert.equal(welcomeEmailSettings({ GMAIL_SMTP_USER: "a@b.c", GMAIL_SMTP_APP_PASSWORD: "  " }), null);
  assert.deepEqual(welcomeEmailSettings({ GMAIL_SMTP_USER: " u@b.c ", GMAIL_SMTP_APP_PASSWORD: "abcd efgh ijkl mnop" }), { kind: "gmail", user: "u@b.c", password: "abcdefghijklmnop" });
});

test("settings: Resend (key + sender) wins over Gmail; half-set Resend falls back to Gmail", () => {
  const gmail = { GMAIL_SMTP_USER: "u@b.c", GMAIL_SMTP_APP_PASSWORD: "pw" };
  assert.deepEqual(welcomeEmailSettings({ ...gmail, RESEND_API_KEY: " re_123 ", EMAIL_FROM: "Balata <hello@balatagolfapp.com>" }),
    { kind: "resend", apiKey: "re_123", from: "Balata <hello@balatagolfapp.com>", replyTo: "balatagolfapp@gmail.com" });
  assert.equal(welcomeEmailSettings({ ...gmail, RESEND_API_KEY: "re_123" })?.kind, "gmail");
  assert.equal(welcomeEmailSettings({ RESEND_API_KEY: "re_123" }), null);
});

test("Resend: named sender kept, replies go to the Balata Gmail", async () => {
  const { store } = fakeStore();
  const { sent, sender } = capture();
  const resend = { kind: "resend" as const, apiKey: "re_1", from: "Balata <hello@balatagolfapp.com>", replyTo: "balatagolfapp@gmail.com" };
  assert.equal(await sendWelcomeEmailOnce("p1", store, { settings: resend, sender }), "sent");
  assert.equal(sent[0].from, "Balata <hello@balatagolfapp.com>");
  assert.equal(sent[0].replyTo, "balatagolfapp@gmail.com");
});

test("Resend: real request shape; an error answer counts as failed and clears the mark", async () => {
  const restore = quiet();
  const realFetch = globalThis.fetch;
  try {
    const calls: { url: string; body: Record<string, unknown>; auth: string }[] = [];
    let status = 200;
    globalThis.fetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)), auth: new Headers(init.headers).get("Authorization") ?? "" });
      return new Response(status === 200 ? '{"id":"x"}' : '{"message":"domain not verified"}', { status });
    }) as typeof fetch;
    const resend = { kind: "resend" as const, apiKey: "re_1", from: "Balata <hello@balatagolfapp.com>", replyTo: "balatagolfapp@gmail.com" };
    const ok = fakeStore();
    assert.equal(await sendWelcomeEmailOnce("p1", ok.store, { settings: resend }), "sent");
    assert.equal(calls[0].url, "https://api.resend.com/emails");
    assert.equal(calls[0].auth, "Bearer re_1");
    assert.deepEqual(calls[0].body.to, ["new@golfer.com"]);
    assert.equal(calls[0].body.reply_to, "balatagolfapp@gmail.com");
    assert.equal(calls[0].body.subject, "Welcome To Balata");
    status = 403;
    const bad = fakeStore();
    assert.equal(await sendWelcomeEmailOnce("p2", bad.store, { settings: resend }), "failed");
    assert.equal(bad.state.sentAt, null);
  } finally { globalThis.fetch = realFetch; restore(); }
});

test("email: hosted pictures only (no attachments), linked button, unsubscribe, plain text", () => {
  const mail = buildWelcomeEmail({ to: "new@golfer.com", from: "balatagolfapp@gmail.com" });
  assert.equal(mail.subject, "Welcome To Balata");
  assert.equal(mail.from, "Balata <balatagolfapp@gmail.com>");
  assert.equal(mail.to, "new@golfer.com");
  const images = [...mail.html.matchAll(/<img src="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(images.length, 8);
  for (const src of images) assert.match(src, /^https:\/\/www\.balatagolfapp\.com\/email\/hd-/);
  assert.doesNotMatch(mail.html, /cid:/);
  assert.match(mail.html, /<a href="https:\/\/www\.balatagolfapp\.com\/website" target="_blank"><img src="https:\/\/www\.balatagolfapp\.com\/email\/hd-5-button\.png"/);
  assert.match(mail.html, /href="mailto:balatagolfapp@gmail\.com\?subject=Unsubscribe[^"]*"[^>]*>Unsubscribe<\/a>/);
  assert.match(mail.text, /Explore Balata: https:\/\/www\.balatagolfapp\.com\/website/);
  assert.match(mail.text, /Unsubscribe/);
});

test("sends once: a second finish (double tap / retry) sends nothing", async () => {
  const { store, state } = fakeStore();
  const { sent, sender } = capture();
  assert.equal(await sendWelcomeEmailOnce("p1", store, { settings, sender }), "sent");
  assert.equal(await sendWelcomeEmailOnce("p1", store, { settings, sender }), "skipped");
  assert.equal(sent.length, 1);
  assert.equal(sent[0].to, "new@golfer.com");
  assert.equal(state.claims, 2);
});

test("no Gmail settings: skipped without touching the database", async () => {
  const { store, state } = fakeStore();
  const { sent, sender } = capture();
  assert.equal(await sendWelcomeEmailOnce("p1", store, { settings: null, sender }), "skipped");
  assert.equal(state.claims, 0);
  assert.equal(sent.length, 0);
});

test("no email address on the profile: skipped", async () => {
  const { store } = fakeStore(null);
  const { sent, sender } = capture();
  assert.equal(await sendWelcomeEmailOnce("p1", store, { settings, sender }), "skipped");
  assert.equal(sent.length, 0);
});

test("send fails: mark cleared so it can be retried; never throws", async () => {
  const restore = quiet();
  try {
    const { store, state } = fakeStore();
    const failing = { sendMail: async () => { throw new Error("smtp down"); } };
    assert.equal(await sendWelcomeEmailOnce("p1", store, { settings, sender: failing }), "failed");
    assert.equal(state.releases, 1);
    assert.equal(state.sentAt, null);
    const { sent, sender } = capture();
    assert.equal(await sendWelcomeEmailOnce("p1", store, { settings, sender }), "sent");
    assert.equal(sent.length, 1);
  } finally { restore(); }
});

test("slow mail server: gives up at the time limit and clears the mark", async () => {
  const restore = quiet();
  try {
    const { store, state } = fakeStore();
    const hang = { sendMail: () => new Promise(() => {}) };
    assert.equal(await sendWelcomeEmailOnce("p1", store, { settings, sender: hang, timeoutMs: 30 }), "failed");
    assert.equal(state.sentAt, null);
  } finally { restore(); }
});

test("database check fails (e.g. SQL not run yet): failed, nothing sent, never throws", async () => {
  const restore = quiet();
  try {
    const store: WelcomeStore = { claim: async () => { throw new Error("column does not exist"); }, release: async () => {} };
    const { sent, sender } = capture();
    assert.equal(await sendWelcomeEmailOnce("p1", store, { settings, sender }), "failed");
    assert.equal(sent.length, 0);
  } finally { restore(); }
});
