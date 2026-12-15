import { BRAND_INBOX, brandedEmailHtml, brandedEmailText, type BrandedEmailInput } from "../email/brandedEmail.ts";
import { MILESTONE_IDS, type MilestoneId } from "./testimonialAsk.ts";

/**
 * The testimonial ask email (project_specs.md "Feature: Testimonial collector", Part 3), built on the shared Balata email
 * template (lib/email/brandedEmail.ts, owner 2026-12-15: no golf course picture). Pure TypeScript (no sending here): the
 * admin page previews it, the server sends it. Replying reaches the Balata inbox, and golfers can also leave the review
 * in the app (the slide-up); the owner adds replies in /admin/testimonials ("Add one I collected").
 */
const OPEN_URL = "https://www.balatagolfapp.com/website/open"; // opens the app when it's installed (universal link), else the website
export const ASK_INBOX = BRAND_INBOX;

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

const PARAGRAPHS = [
  "Thank you for being a part of the Balata community! Hearing from our members is the best way for us to make the app better, so we would love if you shared with us a sentence or two about your experience.",
  "You may reply to this email or leave a review directly in the app. We are so appreciative, thank you!",
] as const;

export function buildAskEmail(input: { milestone: MilestoneId; to: string; from: string; replyTo?: string }): AskEmail {
  const copy = ASK_EMAIL_COPY[input.milestone];
  const replyTo = input.replyTo ?? ASK_INBOX;
  const template: BrandedEmailInput = {
    title: copy.subject, label: "SHARE A REVIEW", headline: copy.lead, paragraphs: PARAGRAPHS,
    button: { label: "Reply with your review", href: `mailto:${replyTo}?subject=${encodeURIComponent("My Balata review")}` },
    secondary: { label: "Open Balata", href: OPEN_URL },
  };
  const from = input.from.includes("<") ? input.from : `Balata <${input.from}>`;
  return { from, to: input.to, subject: copy.subject, html: brandedEmailHtml(template), text: brandedEmailText(template), replyTo };
}
