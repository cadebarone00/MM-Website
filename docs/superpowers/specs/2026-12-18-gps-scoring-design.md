# GPS Scoring: tees, pins and drop-your-shots (design)

**Side:** App (Expo, `mobile/`), with Server routes and one small Website piece (an HQ "ready" switch per course).

**Status:** APPROVED by the owner, 2026-12-18. Nothing is built yet; the build plan comes next.

**Related:** `docs/superpowers/specs/2026-12-17-golf-gps-design.md` (course library and mapped shapes), `docs/architecture/scaling.md` (rules this must follow), `docs/architecture/app-first.md`.

---

## 1. Why

The owner wants a second way to score a round in the app. Today you type numbers on the card. With GPS scoring you drag and drop each shot onto an overhead map of the hole (the style of the app Upgame), and the app works out your score and stats from where the dots are.

The bigger reason: the saved shot spots are the fuel for everything that comes after. Stats by club, a 3D replay of your round with shot tracers, and group or whole-trip shot patterns in 3D all read these same dots. This project captures them. It must not overload the server: a shot is a few numbers, and all drawing happens on the phone.

## 2. Goals, non-goals, anti-goals

**Goals**
- Drop shots on a drawn overhead hole map, with a live distance-to-pin number, on courses Balata has drawn.
- The app reads the lie from the map (tee, fairway, rough, fringe, green, sand, water, out of bounds).
- Tee and pin markers per hole per round, set by assigned pin setters or by each player.
- The dots fill in the normal scorecard, so matches, leaderboards, attesting and stats work with no changes.
- An organizer can require GPS scoring for a trip.
- Works in trip rounds and Play rounds.

**Non-goals (not in this project)**
- Advanced stats (club, ball flight, shot shape, putt miss low or high). Project 2.
- 3D round recap and tracers. Project 3.
- Group and trip dispersion views. Project 4.
- Tier 1 courses: a saved free satellite photo to look at on courses with no drawn map. Its own small project, next after this one. GPS scoring is NOT offered on those courses for now (owner, 2026-12-18).
- Tourneys and Leagues. Later, same parts.
- Automatic shot tracking from the phone's location.

**Anti-goals (would make this a failure even if it works)**
- A second scorecard. There is one scorecard (ScoringSheet and the trip sheet); GPS scoring is another way to fill it in.
- A whole trip stuck on a hole because one person did not set a pin.
- Phones asking the server over and over. Follow `scaling.md` section 3.
- Entering a shot taking more than a drag and a tap.

## 3. Approaches considered

**What the overhead map is made of**
1. **Our own drawn map from the mapped shapes (picked by the owner).** What you see is what the app reads, a hole is a few kilobytes, it works with weak signal, it is free, and it matches the 3D course. Only works on drawn courses, which is the rule for this project anyway.
2. Satellite photo with shapes on top. Looks real, but needs signal, and the photo and shapes do not always line up. Not picked. A photo becomes the look-only Tier 1 map in a later project.
3. Both with a switch. Maybe later.

**Where shots are stored**
1. **A small list of shots inside each hole's saved data (picked, builder's call).** A round is a few kilobytes.
2. One database row per shot. Millions of rows at scale for no benefit today. Not picked.
3. A separate "GPS round" type with its own tables and screens. Breaks the one-scorecard rule. Not picked.

## 4. Course tiers (owner, 2026-12-18)

| Tier | What the course has | What players get |
|---|---|---|
| 1 | Saved free satellite photo | A map to look at. Card scoring only. (later project) |
| 2 | Balata's drawn shapes | GPS scoring with automatic lie. **This project.** |
| 3 | 3D course | 3D recap, dispersion (projects 3 and 4) |
| 4 | Real ground and green slopes | Putts that break in the recap |

At the start only the five Maroon Masters courses are drawn. A course gets GPS scoring only when the owner turns on a **"GPS scoring ready"** switch for it in HQ → Courses. The switch can only be turned on when every hole has a tee, a green and a hole line, and every par 4 and par 5 has a fairway (builder may add checks). The shapes may come from Balata's own drawings or from OpenStreetMap; what matters is that they are complete and the owner has looked at the course and turned the switch on. *(my call)*

## 5. How a round works

### 5.1 Two ways to score
- **Card scoring:** what exists today. On a drawn course the player can open the map to look.
- **GPS scoring:** drop shots on the map.
- Each player picks their own way, and can switch hole by hole, unless the organizer has turned on **Require GPS scoring** (5.7).
- Both ways produce the same hole result (score, putts, fairway, green, penalties), so two players in one match can score differently.
- GPS scoring is for formats where each player plays their own ball. On scramble or alternate-shot holes the card is used. *(my call)*

### 5.2 Tee and pin markers
A hole cannot be GPS scored until its tee marker and pin marker are saved. The trip has a setting, **Tees and pins**, with two modes:

**Pin setters mode**
- The organizer or co-organizer picks one or more pin setters, and can add or swap them at any time, including during a round.
- A setter opens the hole, drags the tee marker and the pin marker into place, and saves. The pin marker starts in the middle of the green and the tee marker starts in the middle of the tee box, as a starting point only.
- Once saved, they are set for everyone in the trip round. The hole shows **Tee Saved** and **Pin Saved**.
- **First save wins.** If two setters save the same marker at the same moment, the second sees "Cam already set this pin" and their save does not replace it.
- Other phones update quietly through a "look again" signal. No notification to players.
- When there are two or more setters, the other setters get a push: "Cam set Hole 2 pin" (same for tee).
- One tee marker per hole per trip round. Trip rounds have one tee for the whole round today (`lib/platform/tripRoundPars.ts`), so there is no marker per tee color in this project. If trips later let players play different tees, a marker per tee gets added then. *(my call)*
- Setters should be in the first group. In a shotgun start, the first group on each hole sets it, so each starting group needs a setter. *(my call)*
- Setters, the organizer and the co-organizer can also set markers before the round when tee and pin spots are known ahead of time. Same records, made early.

**Everyone sets their own mode**
- Each player sets their own tee, then pin, then drops shots, on every hole (owner: required, in that order). The markers open on the default spots (middle of the tee box, middle of the green), so a player who is happy with them just taps save. Saved to the server with that player's round (so a dead phone loses nothing and the recap can use it), but no signal is sent to anyone else.
- Play rounds always use this mode, since there is no organizer.

**Changing a saved marker**
- Allowed for whoever may set it, behind an "Are you sure?" confirmation.
- In pin setters mode, everyone who already submitted that hole with GPS scoring gets a push: "Oops, Hole 2 pin was not right. Tap to fix your shots." (same for tee).
- Tapping it reopens the hole with their dots exactly where they left them and the new distances showing. They nudge any dot that is off and confirm. Dots never move by themselves. The score only changes if they add or remove a shot.
- A hole waiting for this check is listed on the Submit Round screen and must be confirmed (one tap if nothing moved) before the round can be submitted. *(my call)*
- Once a player has submitted their round, later marker changes do not touch that round and send them no push. *(my call)*

### 5.3 Pin not set yet
The GPS scoring screen for that hole shows **Pin not set** (or **Tee not set**) and a **Manual Score** button. The player types the hole on the normal card inputs and keeps playing. When the markers show up, they can go back and drop their shots.

### 5.4 Dropping shots
- The hole is drawn from our shapes. Shot 1 starts at the tee marker.
- The player drags a dot to where the ball stopped. While dragging, a live number shows the distance from the dot to the pin, so someone who shot 88 with a rangefinder slides until it says 88.
- Distances are in **yards** everywhere except on the green, where they are in **feet**. The fringe is in yards.
- The app reads the lie under the dot from the shapes:
  - **Rough** is anywhere on the hole that is not inside another shape (there is no rough shape).
  - **Fringe** is a thin ring the app draws around each green (start at about 1.5 yards wide, tunable). Nobody maps it. A shot from the fringe is never a putt.
  - Trees and bushes count as rough for stats; the real kind is still saved.
- Each next shot starts where the last one stopped.
- The player's own location is shown as a dot on the map if they allow location. It is only a helper; nothing is tracked. *(my call)*
- A small magnifier above the finger is recommended so the finger does not hide the dot. *(builder's call)*

### 5.5 Penalties
*Rewritten, owner 2026-12-19. Replaces the old "Penalty?" Yes / No and the Lost / OB button.* Every penalty is 1 stroke.
- **Dot out of bounds** (in an out-of-bounds shape, or outside the course boundary): the app asks **Out of Bounds** with **Stroke and Distance** and **Cancel**.
  - Stroke and Distance: the shot is added out of bounds with a 1-stroke penalty, and the next shot starts where this one was hit.
  - Cancel: nothing is added; the dot disappears.
- **Dot in water or a penalty area**: the app asks **Penalty Area** with **Drop**, **Stroke and Distance**, **Play Shot** and **Cancel**.
  - Drop: the shot is added with a 1-stroke penalty, and the player then drops the spot they played the next shot from (a spot on the green counts as the fringe).
  - Stroke and Distance: the shot is added with a 1-stroke penalty, and the next shot starts where this one was hit.
  - Play Shot: the shot is added with no penalty, and the next shot is played from where it lies.
  - Cancel: nothing is added.
- **Penalty button**: always on the Shots screen, for the last dropped shot. It asks **Penalty** with **Drop**, **Stroke and Distance** and **Cancel**, which work as above but on that shot. It is greyed out when there is no shot yet, the hole is done, a question is open, a drop spot is waiting to be placed, the last shot already has a penalty, the last shot is holed or is a putt, or the last shot has no spot (an old saved lost ball).
- **Lost ball**: there is no Lost Ball button. The player drops a dot about where the ball was lost, then taps Penalty, then Stroke and Distance.
- Undo removes the last shot with its penalty. A moved dot may not cross a penalty line; to change a penalty, tap Undo and drop the shot again.

### 5.6 The green, holing out and the hole rundown
- When a dot lands on the green, the app asks **"Putting?"**
  - **Yes** confirms the ball is on the green. This is what green-hit and putt stats are built on. The map zooms into the green and switches to feet.
  - **No** keeps the normal view: the player can move the dot, or play the next shot as a chip (not counted as a putt).
- On the zoomed green, a missed putt is a dot dropped where it stopped. A made putt is a **tap on the pin**.
- Tapping the pin before any shot has reached the green asks **"Holed Out?"** first, so a stray tap cannot end the hole. Yes means a chip-in or hole-out from that spot.
- **Picked up / Conceded** ends a hole without a hole-out (match play, max score). The player then types the score for the hole in the rundown. The dropped shots are kept.
- Ending a hole opens the **hole rundown**, a simple confirmation, not a shot list:
  - Fairway hit
  - Green hit
  - Putts
  - Your score
  - Your opponent's score, typed here, if you are attesting
  - **Keep Editing** or **Submit Hole**
- Submit Hole saves the hole and loads the next one.
- Attesting stays as it is: you only drop your own shots.

### 5.7 Require GPS scoring
- A trip setting the organizer can turn on. It applies only to rounds on courses that are GPS scoring ready.
- When on, a manual score is only a placeholder. **Submit Round stays locked until all 18 holes have shots dropped and ended** (holed out, or Picked up / Conceded) on the map, even if every score and stat was typed.
- The Submit screen lists what is left ("Holes 2, 7, 11 need shots"). Tapping one opens that hole.
- **The dots are the truth on a GPS-scored hole.** *(my call)* If a typed score and the dropped shots disagree (typed 5, dropped 6), the app asks which is right. Picking the dots changes the score to match. Picking the typed number reopens the hole so the player adds or removes a shot until they match. A GPS-scored hole is never saved with dots that do not add up to its score. The one exception is a Picked up / Conceded hole, where the score is typed.
- If a player later changes the score of a GPS-scored hole on the card, the hole goes back to "manual": the dots are kept but the hole no longer counts as GPS scored, and under Require GPS it shows up again in the holes-left list.
- **No organizer override** (owner, section 12). A player can drop their shots after the round; until then their round is not submitted.
- If the round is over and a hole still has no pin, a setter, the organizer or the co-organizer can set it afterwards so nobody is trapped.

## 6. How the dots become the scorecard

The existing per-hole fields are filled from the shots, so nothing downstream changes:

- **Score** = shots dropped + penalty strokes (or the typed number on a Picked up / Conceded hole).
- **Putts** = shots played from the green (after a "Putting? Yes").
- **Fairway** (par 4 and 5): the tee shot's lie. Today's field is a direction (center, left, right, short, long), so a miss is left or right of the hole line, worked out from the dot.
- **Green**: hit if the ball is on the green in par minus 2 shots or fewer. A miss direction (left, right, short, long) is worked out from where the approach stopped relative to the green.
- **Penalties**: today's card keeps two yes/no flags per hole (a penalty off the tee, a penalty on the approach), not a count. Those stay exactly as they are and are filled from the shots: a penalty on the tee shot sets the first, a penalty on any later shot sets the second. The true number of penalty strokes lives in the shot list and is already inside the score. No new card columns. *(my call)*

The rundown shows these and the player can correct them before Submit Hole. The builder confirms the exact field values against `PlayerRoundHole` in `lib/platform/playerRounds.ts` and the trip columns in `hole_score_entries`.

## 7. What gets saved

**Per shot** (a few numbers): where it stopped (lat, lng), the lie, and flags for penalty, lost/OB, holed, putt. Where it started is the tee marker or the previous shot's stop, so it is not stored twice.

**Room for later projects:** the shot record must accept, without a redesign, `club`, `flight` (low, stock, high), `shape` (straight, fade, draw), `curveYards`, and for putts `miss` (low, high). Project 1 does not show or collect them.

**Per hole:** the list of shots, how the hole ended (holed, picked up), whether it was GPS scored or manual, and which tee and pin marker spots the shots were placed against (copied in, so a later marker change cannot silently change old yardages).

**Per marker:** round, hole, tee or pin, which tee set, lat and lng, who set it, when, and for individual mode whose it is. A changed marker keeps a record of the change.

**Size (estimates):** about 80 shots a round, a few kilobytes per round. At 50,000 monthly users this is on the order of single-digit gigabytes a year. Markers are 36 tiny records per trip round.

**Where it lives (builder's call, within these rules):**
- Saved to the server at Submit Hole for both trip rounds and Play rounds, and kept on the phone too so weak signal never blocks play (retry when signal returns).
- Carried into the finished `player_rounds` record with the hole, so one record powers profile, stats and the later recap.
- Trip rounds and Play rounds have separate live storage today (`hole_score_entries` vs `shared_round_holes` plus the phone). GPS scoring plugs into both rather than replacing either.
- New tables get indexes on what they are searched by, and access rules like their neighbors.
- A new SQL file the owner runs; additive only.

## 8. Server load (must hold)

- The map is drawn on the phone from the course shapes, downloaded once per course and saved on the phone. Opening a hole does not call the server.
- Lie reading and distance math run on the phone. One shared helper answers "what is this spot on?" from the shapes, with tests (today's `inPolygon` in `lib/courseKit/model.ts` works in local meters, and nothing answers this for a lat/lng yet).
- A marker save sends one "markers changed" signal on the trip's existing live channel. No private data in the signal. Phones then re-fetch through the normal logged-in route. About 36 signals a round on top of roughly 288 score signals for 16 players.
- No screen polls faster than the 60-second safety check.
- First-save-wins is enforced in the database, not in server memory.

## 9. Settings and roles

- Trip → Golf Settings gets: **Tees and pins** (Pin setters / Everyone sets their own), the **pin setters** list, and **Require GPS scoring**. Shown only when a round's course is GPS scoring ready.
- Pin setters are picked by the organizer or co-organizer. Any trip member can be one.
- Notifications follow the trip's single on/off switch.
- Every change to the trip UI also applies to the Maroon Masters look, only in its colors.

## 10. Calls made (owner can change)

1. "GPS scoring ready" switch per course in HQ, with a completeness check.
2. Rough = not inside any shape. Fringe = automatic ring around the green.
3. GPS scoring only for own-ball formats; scramble and alternate shot use the card.
4. A marker change makes affected players confirm that hole before submitting the round; rounds already submitted are left alone.
5. Shotgun starts: each starting group needs a setter.
6. The player's own location dot is shown, nothing more.
7. Tier 1 (look-only satellite photo) is its own project right after this one.
8. Shots are saved to the server at Submit Hole in Play rounds too (today Play stats wait on the phone until the end).

9. One tee marker per hole per trip round (trips have one tee per round today).
10. The dots are the truth on a GPS-scored hole; they must add up to the score.
11. Penalties keep today's two yes/no card flags; the real count lives in the shots.
12. "GPS scoring ready" is the owner's switch; shapes can be Balata-drawn or OpenStreetMap as long as they are complete.

## 11. Left to the builder

- How the map is drawn and dragged in the app (`react-native-svg` is already installed; no map library is installed).
- Table and column shapes, route names, the signal event name.
- The exact look, following the app's existing sheets, fonts and the 16px gutter. Sub-states of each screen go into the `/dev` simulator as conditionals.
- Phasing. A sensible order: shared lie and distance helper with tests → markers (save, first-save-wins, signal, pushes) → map and shot dropping for Play rounds → hole rundown and card fill → trip rounds and settings → Require GPS and the Submit screen.

## 12. Organizer override under Require GPS (decided: none)

**Under Require GPS scoring, can the organizer let one player off?** A player whose phone died or was lost can never drop their shots, so they could never submit, and the trip's results would hang on them. **Answered by the owner, 2026-12-18: No.** There is no "Allow card scoring" override. A lost phone is not on us. A dead phone means the player finds a charger or drops their shots at the end, and their scores are behind instead of live. That is on the player. Do not build an override.

## 13. Done looks like

- On a GPS-ready course, a player can set tee and pin, drop every shot of a hole, answer "Putting?", tap the pin, confirm the rundown, and see the right score, putts, fairway and green on the normal card.
- In a trip with two pin setters: one saves a pin, it appears on everyone's phone without a refresh, the other setter gets the push, and a second save of the same pin is refused.
- Changing a pin after players scored the hole sends them the "Oops" push and reopens the hole with dots unmoved.
- With no pin set, Manual Score works and the round continues.
- With Require GPS on, Submit Round is locked until all 18 holes are dropped and ended, and the Submit screen lists the holes left.
- A card scorer and a GPS scorer can finish the same match.
- Tests cover the lie helper, distance math, score-from-shots, and first-save-wins, plus the error paths (no signal at Submit Hole, marker changed mid-hole, location permission denied).
