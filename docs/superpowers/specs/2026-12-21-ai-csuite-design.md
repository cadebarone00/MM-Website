# Balata AI C-suite: design

**Side:** Website + Server (HQ, Financials, timers, email), plus one small App piece (admin phone pings)
**Status:** APPROVED by owner 2026-12-21
**Owner:** Cade (CEO). Cam is COO. Both are admins in HQ.

## 1. Why this exists

Balata is meant to become Cade's and Cam's job. After the January 2027 App Store launch, the business has to run on a routine instead of on memory and mood. Five AI "employees" each look at one part of the business every day, draft the work, and score how it's going against goals. Cade and Cam approve or send back the drafts. A morning email tells them what matters so they don't have to keep checking a dashboard. The owner's words: keep our heads down and take the emotion out of it.

## 2. Goals, non-goals, anti-goals

**Goals**
- Five agents (QC, CFO, CMO, Support & Community, Sales & Partnerships) that run on a schedule, draft work, and give a score.
- One approval queue in HQ where every draft waits for a yes or a send-back.
- A thorough morning email to all three inboxes with the top 5 priorities for the day.
- A full Financials tab that replaces spreadsheets: statements, tax tracker with step-by-step filing guides, Owner Pay, PDFs, hand-editable.
- Phone pings from the Balata app for urgent things.
- No extra AI bill: the writing runs on Cade's existing Claude plan.

**Non-goals (for now)**
- QuickBooks (later; only the "where Financials reads from" part should change).
- Slack or a paid help desk.
- Agents that post, send, pay or move money on their own.
- Approving things from inside the email.

**Anti-goals (a failure even if it technically works)**
- Anything posts, sends, or spends without approval (except the approve-once automatic email types in section 7).
- Scores that jump around because the AI "felt" differently. Scores come from code.
- Robotic reports. Writing must read like a person: full sentences with context. Bullets are fine, but no clipped fragments, no em dashes, no "·" separators.
- Burning through Cade's Claude plan usage.
- A silent failure. If an agent didn't run, the email says so.

## 3. Approaches considered

| Approach | Trade-off | Decision |
|---|---|---|
| **A. Built into the website and HQ** (our code gathers facts and computes scores; Claude writes) | Most upfront building; everything in one place we control; steady scores; Cam can see it all | **Picked by owner** |
| B. Anthropic Managed Agents | Less loop code, but secrets and logic live outside the project; harder to debug | Rejected |
| C. Claude Code scheduled tasks for everything | Fastest to try, but tied to Cade's account and hard to keep in a steady format | Rejected as the whole system |

**Writing engine (owner decision):** no Claude API key and no prepaid credits ("I already pay enough"). The writing step runs as **one daily Claude Code scheduled cloud task on Cade's existing plan**, reading a fact sheet from HQ and posting the words back. Owner accepted the trade-offs: it depends on Cade's plan having usage left that day, only Cade can change the schedule, and two pieces must both run. Switching to an API key later should only change where the writing step runs.

## 4. How a day works

| Time (Central) | What happens | Who |
|---|---|---|
| 6:30 AM | **Facts run.** Each agent's code gathers its data, computes its score from a fixed points list, and builds a short fact sheet. Saved to the database. | Website, triggered by the existing Supabase timer (pg_cron → `/api/internal/...`) |
| 6:45 AM | **Writing run.** One scheduled Claude task fetches the combined fact sheet through a private, token-locked HQ endpoint, writes the morning email, the top 5, and that day's drafts, and posts them back. | Claude Code scheduled cloud task on Cade's plan |
| 7:00 AM | **Email goes out** to cadebarone00@gmail.com, Camlatto@hotmail.com and Balatagolfapp@gmail.com. If the writing run didn't arrive, the template email goes out with a line saying so. | Website, via Resend (`lib/email/sendEmail.ts`) |
| All day | **Urgent pings** to both phones (section 8). | Website + Balata app push |

**Weekly:** Monday's writing run also does research: CMO trends, Google ranking and AI-mention checks, and Sales lead finding. Tuesday through Sunday the run only writes the email, the top 5, and replies or drafts for new items.

### Usage caps (owner asked for very cheap and capped)
- One writing run a day, covering all five agents.
- The fact sheet is short: numbers, what's new since yesterday, and what's waiting. Claude never reads raw tables.
- Claude never calculates. Scores and money come from code.
- HQ enforces hard limits and rejects anything over them: 1 morning email a day, 3 social drafts a week, 10 sponsor leads a week, 1 blog draft a week, and support replies only for new emails.
- Use a lighter model for the daily run if the scheduled task allows a model choice.
- A time limit on the task. If it runs long, the template email goes out.
- The email notes how long the write-up took, so growth is noticed.

## 5. The morning email

The owner approved the look in conversation. Written in human sentences:

1. A greeting and a two- or three-sentence read on the day.
2. **Your top 5 for today**, numbered. Each item is one or two sentences: what to do, why it matters (launch or Apple risk, money in, money saved, or growth), roughly how long it takes, and who it's for when it's one person's job. It's one shared list for both owners. Ranking: Apple and launch blockers first, then money in, then money saved, then everything else.
3. "N things are waiting for your OK on the dashboard" with one **Open the queue** button. No approve buttons in the email.
4. One section per agent with its score and a few bullets of findings, each a full sentence.
5. Any agent that didn't run says so.
6. If nothing is waiting, it still comes as a short "all quiet" email.

## 6. The five agents

Every agent gives a score. QC is out of 100. The other four are out of 10, with each goal worth 2 points. Scores come from a fixed points list in code, so the same facts always give the same score. Each section says what was lost and exactly what would get it to full marks. Goals and point weights are editable in HQ (the existing Objectives tab). Owner: "if we smash them we can always adjust."

### 6.1 QC: the quality of our app (score out of 100)
Checks, every morning:
- Launch checklist (`docs/launch-checklist-2026-12.md`) against what's actually built.
- Apple must-haves against what the app does.
- Dates set against where things stand.
- Release notes against what actually shipped (HQ Releases tab).
- Real errors from Vercel.

Points list: Apple must-haves 35, launch checklist 25, crashes and errors 20, dates met 10, release notes accurate 10. New things can be added later by taking points from other groups so the total stays 100.

### 6.2 CFO: money (Financials tab)
The HQ tab is named **Financials** (replacing the planned "Finance" label). All money documents live here. **There is no Google Sheet.** Cade and Cam can add, edit and delete lines by hand.

**Business facts:** the legal company is **Barone Latto LLC** (Balata is its brand), formed in 2024 with no income or expenses until 2026. The books start January 1, 2026, with an opening balance of $0, and the 2026 costs get entered by hand. Owners are paid by **owner draws**. Financials and every PDF show "Barone Latto LLC (Balata)". **The official legal name is "Barone Latto LLC"** (with a space), per the Texas Secretary of State letter dated July 26, 2024. That's the exact name every tax and legal paper uses. LegalZoom's account page shows "BaroneLatto LLC LLC", which is a display mistake on LegalZoom's side, not the state record. The one-time checklist includes: fix the name in the LegalZoom profile, confirm the IRS (EIN) letter says "Barone Latto LLC", and change the industry from Investment Management to software or apps (in LegalZoom, and through the business type and code on the first Form 1065). The tax tracker includes a one-time check list: confirm a Texas assumed-name (DBA) filing for "Balata", confirm the Texas Public Information Reports for 2024 to 2026 were filed, and ask the CPA whether 2026 costs count as startup costs or a regular loss. It's a 50/50 Texas LLC owned by Cade and Cam, so it's taxed as a partnership (Form 1065 plus K-1s; each owner pays estimated tax personally; no Texas income tax; Texas franchise tax Public Information Report due May 15; Apple collects App Store sales tax). Books are kept on a **cash basis**.

**Entry:** plain lines ("Paid Vercel $20, hosting, Cade's card"). Types: expense, income, recurring monthly bill (added each month automatically), owner money in, owner draw. Optional receipt photo. Double-entry happens behind the scenes so the balance sheet always balances.

**Views, each with Download PDF:**
- Finance dashboard: revenue, expenses, net income (month and year to date), cash on hand, monthly burn, runway.
- Balance sheet (owners' section with one line each).
- Income statement (P&L) by month, quarter and year.
- Cash flow statement.
- **Tax tracker:** profit so far, each owner's 50% share, a suggested set-aside (30% until a CPA says otherwise), every due date (1065, K-1s, each owner's quarterly estimates, Texas PIR, 1099s for anyone paid $600+), a reminder in the email two weeks before each date, and a **step-by-step filing guide** for each one (what to download from Financials, CPA or self-file, which number goes where, links to the official IRS and Texas pages, then "Mark as filed"). It's always labeled as an estimate, and the CPA has the final say.
- Year-End Package PDF for the CPA.
- **Owner Pay:** owner draws (or guaranteed payments), paid so far by person and month, progress toward a salary goal (to be set later).
- **Profit buckets (Profit First):** each month's profit is split into Back into the business, Taxes, Owner pay (50/50), and Cushion (until there's 3 months of bills in the bank). The shares change by revenue level:

| Monthly revenue | Business | Taxes | Owner pay | Cushion |
|---|---|---|---|---|
| Under $10,000 | 40% | 30% | 20% | 10% |
| $10,000 to $50,000 | 30% | 30% | 30% | 10% |
| Over $50,000 | 20% | 30% | 45% | 5% |

  After 3 months in a row in a new range, the CFO suggests switching levels, and both owners approve the switch. Shares can be changed by hand at any time. The CFO only suggests. Owners move the money themselves and mark it done.

**Goals by March 31, 2027 (2 points each):** monthly costs under $300; first revenue by Feb 28; $1,000 total revenue by Mar 31; every expense entered within 7 days; cost per active user tracked.

### 6.3 CMO: getting Balata known
- Instagram drafts (captions plus suggested pictures or clips), approved one by one. They live in the HQ Social planner (Phase 3 of the welcome-series spec). Until Instagram posting access is approved, owners post by hand.
- Finished marketing website suggestions and draft words.
- Google and AI search: weekly ranking for target searches ("golf trip app", later "best golf apps"), blog and page drafts, App Store listing notes, and a weekly check of whether ChatGPT, Claude and Perplexity name Balata. Also suggests golf blogs and review roundups to get onto.
- Word-of-mouth tracking: new people who came from invites, share links and QR codes.
- Feature emails to the email list (the 4 Resend topics), approved each time.
- Moment emails (trip-win congrats, "your round report is ready"), approved once per type (section 7).

**Starting point:** 10 Instagram followers, no posts.
**Goals by March 31 (2 points each):** 1,000 Instagram followers plus 3 posts a week; 2,000 app downloads; 500 on the email list; top 10 on Google for "golf trip app"; named by AI tools for "best app for a golf trip".

### 6.4 Support & Community
- Inbox: balatagolfapp@gmail.com. Also App Store reviews (once live) and user reports (`/admin/message-reports`).
- Auto-reply to every new support email (approve once): "Hey [first name], thanks for reaching out to Balata. We got your message, and Cade or Cam will get back to you personally soon. If it's about something that happened in a round or a trip, a screenshot always helps. The Balata team."
- Drafts a personal reply for each support email and review, and flags repeated questions as bugs or confusing screens.

**Goals (2 points each):** support emails answered within 24 hours; user reports acted on within 24 hours (Apple's rule); reviews answered within 48 hours; average rating of 4.5 or better; no question asked more than 3 times without a fix.

### 6.5 Sales & Partnerships
Works from `docs/business/sponsorship-plan.md` (five levels, commission links first, five-step pipeline: Lead, Reached out, Talking, Offer sent, Won or lost). Monday: up to 10 new leads with intro drafts. Follow-up drafts on day 4 and day 10, then the lead moves to lost. It tracks commission earnings and tells owners when numbers are close to unlocking the next level. Country clubs are pitched right after the Maroon Masters, as yearly plans.

**Goals by March 31 (2 points each):** commission links live with 3+ stores; 20 businesses contacted a month; first paid sponsor or partner by Feb 28; 3 country club demos booked; $1,000 in sponsor and partner money.

## 7. Approvals

- **Everything waits for a yes:** posts, blogs, feature emails, support replies, sponsor intros and follow-ups, profit-bucket level switches.
- **Approve once per type, then it sends itself:** moment emails (trip win, round report) and the support auto-reply. Any new type, or any change to the words, goes back to the queue.
- **Queue actions:** Approve, Send back (with a note the agent reads on its next run), Edit then approve.
- **"I've got it":** when one owner claims an item or a ping, the other sees it as handled.
- Approving a support reply or sponsor email sends it from the Balata address. Approving a social post schedules it (or marks it ready to post by hand until Instagram access exists).

## 8. Phone pings (Balata app, admin-only push)

Only Cade's and Cam's accounts get these. Tapping one opens the item in HQ.

| Pings right away | Waits for the 7 AM email |
|---|---|
| User report (24-hour Apple clock) | New drafts to approve |
| New support email | New sponsor leads |
| 1 or 2 star App Store review | 4 and 5 star reviews |
| App or website down, or an error spike | Normal money updates |
| A sponsor or club replies | Scores and the top 5 |
| A charge over $100, or an unexpected one | |

**Quiet hours:** midnight to 5 AM Central. User reports and outages always ping, even during quiet hours. Uses the existing Expo push (`lib/notifications/expoPush.ts`). The app side ships with the next TestFlight build.

## 9. Where it lives in HQ

HQ already lists planned tabs for these. Fill them in rather than adding new ones:
- **Overview:** each agent's status (ran or didn't run, score, last run time) and the queue count.
- **Financials** (rename "Finance").
- **Partnerships:** the Sales pipeline.
- **Automations:** run history for the facts run and the writing run, the approve-once email types, and the daily limits.
- **Objectives:** goals and point weights for every agent, editable.
- **Reports:** past morning emails.
- **Documents:** the sponsorship plan and the PDFs.
- **A queue** (new, or inside Tasks): everything waiting for approval.

## 10. Build order

1. **Core:** runner, fact sheets, queue, morning email with template fallback, QC score. Website only, so it's safe before the Dec 27 app freeze.
2. **Financials** (CFO).
3. **CMO, Support and Sales** facts and drafts, plus the Claude scheduled writing task.
4. **Phone pings**, shipped in the app with the next TestFlight build.

Each part gets checked by the owner before the next one starts.

## 11. What the owners must set up

- Run the new SQL file(s) in Supabase, plus `supabase/hq_schedule_cron.sql` if it isn't already run.
- A private token for the writing task to read and post to HQ. It's stored in Vercel and in the scheduled task's settings, never in code.
- Create the Claude Code scheduled task on Cade's plan.
- For Support: read access to the balatagolfapp@gmail.com inbox.
- For the CMO: Google Search Console for balatagolfapp.com. Instagram posting access later.
- For Support after launch: an App Store Connect API key for reviews.
- For QC: a Vercel API token (read-only) for error counts.
- For Support: a Gmail app password for balatagolfapp@gmail.com (stored in Vercel).

## 12. Calls made after the builder check (Claude's calls; owner can change any)

- **Goal numbers with no feed yet** (Instagram followers and posts, downloads, rating, Google rank, sponsor money, demos booked): owners type them into an HQ "Weekly numbers" box. Each one switches to an automatic feed once its access exists (Search Console, App Store Connect, Instagram). Commission earnings come from Financials income lines. The AI-mention check is a yes/no that Monday's writing run reports, and code scores it.
- **A missing number scores 0 and is labeled "needs a number."** The email asks the owner to enter it. It's never hidden or skipped.
- **Google rank:** Search Console's average position for the exact search. Top 10 means an average position of 10 or better.
- **QC scoring:** the launch checklist moves into HQ as a tickable list (seeded from `docs/launch-checklist-2026-12.md`), so it updates without a deploy. Apple must-haves are a fixed list in code that owners tick. After launch, the checklist group becomes "this release's checklist." For release notes, each line in the HQ Releases tab is ticked "confirmed shipped" by an owner, and unconfirmed lines lose points. Crashes and errors are website and server errors from Vercel only for now (this needs a Vercel API token). An app crash reporter is a later project.
- **Support inbox:** the website checks balatagolfapp@gmail.com every 5 minutes using a Gmail app password, the same way the existing feedback email already works (`lib/platform/feedbackEmail.ts`). That powers the instant ping and the auto-reply. Approved replies send from that Gmail account, so they stay in the customer's thread. Owners can also reply straight from Gmail after a ping. The agent's drafted reply arrives in the next morning's run for anything still unanswered.

**Step-by-step PDFs and written proof (owner, at approval 2026-12-21):**
- Every step-by-step guide (each tax filing, the one-time checklist, profit bucket moves, owner draws) downloads as a PDF with exact instructions.
- Each step has a "Done" tick that records who did it, when, and an optional note or confirmation number (for example the IRS confirmation, or the amount moved). A finished guide downloads as a **completed record PDF** showing every step, who did it, and when. That's written proof of what was done.
- The approval queue keeps a permanent history: who approved, sent back or edited each item, and when. It downloads as a PDF for any date range.

**Owner answers after the builder check (2026-12-21):**
- The HQ Social planner and the moment emails (trip win, round report) are **not part of this project**. CMO Instagram drafts wait in the approval queue and get posted by hand once approved. Moment emails are a separate project after launch.
- **Only Cade and Cam** can see Financials, the approval queue and the pings. Other admin accounts can see the rest of HQ, not these.
- The company is Barone Latto LLC. The books start Jan 1, 2026 at $0, and owners are paid by draws (see 6.2).

## 13. Left to the builder

- Database tables and names, the fact-sheet format, the endpoint shapes, and how the queue is drawn, all following HQ's existing look (`docs/balata-hq-design-system.md`).
- The exact points rules inside each scoring group, written as plain tested functions in `lib/`.
- How the PDFs are made.
- The exact wording of the template fallback email, following the "sounds human" rule as far as templates allow.
