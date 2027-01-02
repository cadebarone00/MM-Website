**Side:** App (+ small server check if needed)

# Whole timeline + match selection on each round (2027-01-02, DRAFT, waiting on approval)

Owner asked (2027-01-02): show the whole Trip Control timeline, greyed where it can't be pressed yet; move match
selection onto each round's Matches tab (Selection Room or Manual); the Settings → Match Selection page becomes the
Group Rounds slide-up.

Hands off (another session): `mobile/src/components/trips/TripGolf.tsx`, `lib/platform/tripResults/`.

## 1. The whole timeline (Trip Settings → Trip Control)

**Today:** a step only shows once it is close to pressable, so End Day and End Trip Comp are hidden until near the end.

**Build:** every step is always there, in order:
- Start Trip Comp
- each day: Start Day n, its rounds, **End Day n** (under the rounds)
- **End Trip Comp** at the bottom

A step that can't be pressed yet is grey. Tapping it shows a toast saying why, in the server's words ("End Round 2
first", "Start Day 1 first"). If the server gives no reason, the toast says what comes before it. Steps already done
show as done, like today ("Day 1 is ended", Reopen Day 1).

## 2. A round's Matches tab (Trip Control → a round → Matches)

**Build:**
- At the top, one choice: **Selection Room** or **Manual**. It is the same setting as today's Match Selection settings
  (the round's selection method), just moved here.
- Under it, the round's **match boxes** (Match 1, Match 2…, each side's players).
- **Manual:** tap a box and pick who plays in it (the same placing the Selection Room does for a Manual round today).
- **Selection Room:** the boxes show who is in them, but tapping one shows a toast: "This round's matches are picked
  in the Selection Room." Everything goes through the Selection Room, as today.
- With Selection Room picked, two quick links: **Open Selection Room** and **Group Rounds** (which rounds are picked
  together in one selection: press, hold and slide a round card).

## 3. Settings → Competition → Match Selection

**Build:** this page becomes the Group Rounds slide-up (the press-hold-slide screen Trip Home's Match Selection gear
opens today). What is on the page today (a card per round opening its settings) is removed.

## Owner answers (2027-01-02)

A. The Selection Room's own settings (day and time, pick type, which team puts forward first, the timers; today the
   slide-up from Settings → Match Selection → a round's card) move to the round's Matches tab: a "Selection Room
   Settings" row under the Selection Room / Manual choice opens that same slide-up.
B. Reopen Matches moves to the round's Matches tab.
C. Counting Scores rounds' "how tee groups are set" goes on the round's **Comp** tab. The **Matches tab only shows when
   the round's format has matches** (e.g. 2 Teams match play); a round with no matches has no Matches tab.
D. Rounds grouped into one selection share the setting: changing Selection Room / Manual on one round changes it for
   every round in its group, with a warning that says so.

## Done looks like

Tested with type checks and the app's tests, each part tried in the app's simulator where it has one. Nothing in
TripGolf.tsx or lib/platform/tripResults/ changed. Committed when the owner says so.
