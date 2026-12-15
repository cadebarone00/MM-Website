import { test } from "node:test";
import { strict as assert } from "node:assert";
import { ASK_EMAIL_COPY, ASK_INBOX, askEmailMilestones, buildAskEmail } from "./askEmail.ts";

test("every milestone has its own subject and lead line", () => {
  assert.equal(askEmailMilestones.length, 5);
  const subjects = new Set(askEmailMilestones.map((m) => ASK_EMAIL_COPY[m].subject));
  const leads = new Set(askEmailMilestones.map((m) => ASK_EMAIL_COPY[m].lead));
  assert.equal(subjects.size, 5);
  assert.equal(leads.size, 5);
});

test("the email is addressed, branded, repliable and has an unsubscribe line", () => {
  const mail = buildAskEmail({ milestone: "firstTrip", to: "a@example.com", from: "hello@balatagolfapp.com" });
  assert.equal(mail.to, "a@example.com");
  assert.equal(mail.from, "Balata <hello@balatagolfapp.com>");
  assert.equal(mail.replyTo, ASK_INBOX);
  assert.match(mail.subject, /trip/i);
  assert.ok(mail.html.includes(ASK_EMAIL_COPY.firstTrip.lead));
  assert.ok(mail.html.includes(`mailto:${ASK_INBOX}?subject=My%20Balata%20review`));
  assert.ok(mail.html.includes("Unsubscribe"));
  assert.ok(mail.html.includes("https://www.balatagolfapp.com/email/hd-1-header.png"));
  assert.ok(mail.text.includes("Unsubscribe"));
  assert.ok(mail.text.includes(ASK_EMAIL_COPY.firstTrip.lead));
});

test("owner's wording: no golf course picture, the new body, the (c) footer, and the gold Open Balata button", () => {
  const { html, text } = buildAskEmail({ milestone: "fifthRound", to: "a@example.com", from: "hello@balatagolfapp.com" });
  assert.ok(!html.includes("hd-2-photo"));
  assert.ok(!html.includes("hd-7-footer"));
  assert.ok(html.includes("SHARE A REVIEW"));
  assert.ok(html.includes("Thank you for being a part of the Balata community! Hearing from our members is the best way for us to make the app better, so we would love if you shared with us a sentence or two about your experience."));
  assert.ok(html.includes("You may reply to this email or leave a review directly in the app. We are so appreciative, thank you!"));
  assert.ok(html.includes("&copy; 2026 Balata"));
  assert.ok(text.includes("© 2026 Balata"));
  assert.ok(html.indexOf("Reply with your review") < html.indexOf(">or<") && html.indexOf(">or<") < html.indexOf(">Open Balata<"));
  assert.ok(html.includes('href="https://www.balatagolfapp.com/website/open"'));
  assert.ok(html.includes("background:#e2d795"));
});

test("buttons never wrap onto a second line", () => {
  const { html } = buildAskEmail({ milestone: "thirtyDays", to: "a@example.com", from: "hello@balatagolfapp.com" });
  const buttons = html.match(/<a href="[^"]*" target="_blank" style="[^"]*">/g) ?? [];
  assert.equal(buttons.length, 2);
  for (const tag of buttons) assert.ok(tag.includes("white-space:nowrap"));
});

test("a full sender name is kept as given, and the milestone wording follows the milestone", () => {
  const mail = buildAskEmail({ milestone: "thirtyDays", to: "a@example.com", from: "The Balata Team <hello@balatagolfapp.com>", replyTo: "x@y.com" });
  assert.equal(mail.from, "The Balata Team <hello@balatagolfapp.com>");
  assert.equal(mail.replyTo, "x@y.com");
  assert.ok(mail.html.includes("a month"));
  assert.ok(!mail.html.includes("Golf Trip on Balata"));
});
