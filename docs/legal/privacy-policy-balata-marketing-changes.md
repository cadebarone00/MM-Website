# Proposed privacy-policy changes for the public marketing website

**Status:** PROPOSAL for owner review, 2026-12-15. `privacy-policy.md` itself is **not edited** and nothing is published. This is a product/engineering review, **not legal advice**; your lawyer must approve the final text, the retention numbers and the legal-entity details.
**Written for:** the owner, to decide what goes into the policy before `/privacy` is published or the waitlist is promoted.

## What I checked against what the site actually does today
| Fact (verified 2026-12-15) | Source |
|---|---|
| The "Notify me" box is **live** on the production homepage and saves an email (and the time) in `launch_interest`. No privacy link, consent sentence, unsubscribe, source/campaign data. | live page + `app/api/launch-interest/route.ts` |
| A stranger visiting the site gets **no cookies** set, and the marketing components use no `localStorage`/`sessionStorage`. | response headers; code search |
| No analytics of any kind is installed yet. | `package.json`, code search |
| Emails (welcome email) are already sent through **Resend**; support/feedback mail uses Gmail SMTP. | `lib/account/welcomeEmail.ts`, memory notes |
| The policy's own placeholders are unfilled: legal entity, date, mailing address, retention numbers. | `privacy-policy.md` |
| The in-app copy of the policy (`mobile/src/lib/legalDocs.ts`) is a second copy with the same placeholders. | file |

## Gaps in the current policy, by topic you asked about

### 1. Public marketing website (not just the app)
**Today:** the policy says it covers "the website at balatagolfapp.com" but every section is written about accounts and the app.
**Add** a short new section, "Visitors to our website (no account needed)":
> You can read our website without an account. When you visit, our hosting provider and our own systems receive your IP address, the page you opened, the page or campaign link that brought you here, your browser and device type, and a rough location (country or region) worked out from your IP address. We use this to keep the site secure and to understand which pages and games people find useful.

### 2. Website analytics
**Conflict to fix:** §1.2 says "We do not currently use third-party advertising, analytics, or tracking software (SDKs) in the app." That stays true **for the app**, but it must say "in the app" explicitly (it does) and a new website paragraph must disclose analytics, or the policy would mislead.
**Add:**
> On our website we use **Vercel Web Analytics** and our own simple event counts to measure visits and which pages and sections are read. [We do not use cookies for this / Describe exactly what is stored after the build is verified.] We do not use these tools to build advertising profiles, and we do not sell this information.
**Verify before publishing (I could not confirm this from Vercel's docs index):** whether Vercel Web Analytics sets any cookie or stores anything on the device, its retention window and event limits on our plan (Hobby vs Pro), and its pricing. Check the Vercel dashboard → project → Analytics, and the plan page. The sentence above must match what the finished build really does. Our design goal: **no cookie or device storage** for stranger visitors, so no consent banner is needed in the U.S.; a lawyer should confirm for visitors outside the U.S. (the policy says the service is offered in the U.S.).

### 3. Marketing attribution
**Add:**
> If you arrive from a link that has campaign tags (for example "utm_source=instagram"), we record those tags and the website you came from, and if you join our waiting list we store them with your email so we can see which of our posts and pages are working. This is information about the link, not about your activity on other sites.
**Engineering rule behind it:** tags are read from the page address and saved only when the person submits the waitlist form (no visitor ID, no cross-site tracking). Raw visit events carry no email. The policy must not claim more or less than that.

### 4. Email waitlist subscriptions (new section)
> **Our waiting list.** If you enter your email in the "Notify me" box, we save your email address, the date and time, the page you were on, and any campaign tags (see above) so we can tell you when Balata is ready and send occasional updates about Balata and Balata Press. Joining does not create an account. We store the list with our database provider (Supabase) and send email through [Resend / the provider we choose]. You must be 13 or older. We do not sell or rent the list.
**Needed on the form (build item, not yet done):** one line under the box such as "By joining you agree to get Balata updates by email. See our Privacy Policy. Unsubscribe any time." plus a link to `/privacy`.
**Existing records:** emails already collected before this wording existed were collected without a notice. Options for the owner/lawyer: keep and send a first "you're on the list; unsubscribe here" email, or hold them until the policy is live. (I recommend the first email includes the policy link and an unsubscribe link.)

### 5. Marketing communications
**Today:** §2 mentions only notifications and "account emails (such as verification codes and password resets)". Marketing email is a different category.
**Add** to §2 and a short "Email" paragraph: marketing emails are sent only to people who joined the waitlist or opted in; every one has an unsubscribe link; transactional emails (verification codes, password resets, safety notices) are separate and still sent. Push notifications are controlled separately in the app.
**Legal basics to confirm with a lawyer (U.S. CAN-SPAM):** truthful sender and subject; a valid **physical postal address** in every marketing email (the policy's mailing-address placeholder must be filled with a real one or a PO box); an unsubscribe link that works for at least 30 days and is honored within 10 business days; a minimal "do not email" record is kept so an unsubscribed person isn't re-added.

### 6. Data retention
**Today:** §7 covers accounts only.
**Proposed (owner/lawyer fill the numbers; my defaults in brackets):**
- **Waiting-list emails:** kept until you unsubscribe or ask us to delete, and in any case no longer than [24 months] after we launch or after you last interacted; unsubscribed addresses are kept only as a minimal suppression record so we don't email you again.
- **Website visit and event data:** raw events kept [13 months], then only totals are kept; the hosting provider's own logs follow its retention.
- **Search Console data** is Google's own aggregate report about how people reach our site; it contains no visitor-level data from us.
Engineering must then match this: a scheduled job to purge/aggregate (build item), and the Vercel analytics retention window of our plan (to verify).

### 7. Unsubscribe and deletion requests
**Today:** §8 says delete via the app, or by emailing "Delete my account", which only fits account holders.
**Add:** "If you only joined our waiting list: click **Unsubscribe** in any email (this stops all email and removes your address from future sends), or email [balatagolfapp@gmail.com] from the address you used with the subject 'Remove me', and we will delete your waiting-list record within [30] days." §9 rights apply to waitlist and website data too; the 45-day response and appeal text stay.
**Build items:** an unsubscribe endpoint and one-click link signed per address, an admin "remove this email" action, and a place to log that a deletion was done.

### 8. Providers table (§4) — rows to add
| Provider | Does | Data |
|---|---|---|
| **Vercel Web Analytics** (and Vercel hosting, already listed) | counts website visits and page views | page, referrer, campaign tags, country, browser/device type [no cookies if verified] |
| **[Resend, or the email service chosen]** | sends waitlist and welcome emails | email address, message |
| **Google Search Console** | not a data recipient: owner-side report on how people find the site | none from visitors |

### 9. Things the policy must NOT promise yet
- "We do not use advertising or tracking tools" stays true only while we add **no ad pixels** (Meta, Google Ads, TikTok). Your long-term goals include advertising performance and downloads attribution. Any ad pixel, ad-platform conversion API or cross-site tracker means the policy, a consent/opt-out mechanism (including honoring Global Privacy Control signals) and the "we do not share for advertising" sentences must change **before** it ships.
- App-download attribution (Apple/Google) is a separate disclosure when we build it.
- "Delete within 30 days" and "backups about 30 days" are promises engineering must be able to keep; confirm Supabase backup retention.

## Fill-ins only the owner/lawyer can supply
Legal entity name; last-updated date; mailing address; whether the policy is one document for app and site (it is today); retention numbers; which email provider sends marketing mail; whether to include EU/UK language (the service is described as U.S.-only; the waitlist is open to anyone who finds the site).

## What I will and won't do next
- I will **not** edit `privacy-policy.md`, publish `/privacy`, hide or change the live waitlist box, or change `legalDocs.ts` until you approve wording.
- When you approve, one source file will feed both `/privacy` and the app (so the two copies can't drift), and the waitlist form, unsubscribe link and retention job will match what the text says.
- Decision for you (E3 in the audit): keep the box live now, or hide it until `/privacy` exists.
