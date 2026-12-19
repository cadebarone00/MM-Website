# Maroon Masters kit (tee markers, yardage signs, flag) design

**Side:** Website (HQ admin tool, 3D tab). Nothing for players yet.

**Status:** PARKED by the owner 2026-12-19, not approved, not built. The look of both new objects is approved (rough version `components/courseKit/maroonKit.ts`, pictures in `out/kit-look/`). The owner chose to finish the website trip dashboard first, so that a trip's course and tee box can drive the 3D course for everyone, and to come back to this as the Maroon Masters "tier up" on top of it.

**Owner decisions made after this draft was written (2026-12-19), to fold in before it is approved:**

- Signs show the yardage of **the tee box being played**: one setting for the whole course, not a choice per sign. It is an input to the 3D course, so a trip's round can feed it later. The "Yards from" control per sign and the `tee` field on a piece below are replaced by this.
- Tee markers stand on **the tee box being played** on each hole, not on every tee box.
- Saving that tee with the layout needs a small database update (the "no new SQL" line below no longer holds).
- For all users, markers and signs will be placed automatically from the trip's course and tee box. Exact hand-set spots are the Maroon Masters tier up.

## Why

The owner wants the courses played at the Maroon Masters to look like Maroon Masters courses in 3D, the way a tour venue is dressed for its event. The maroon flag already exists. This adds two more things on every hole: a silver Kyle Field as the tee marker (the group's trophy is a small Kyle Field) and a white yardage sign with the Maroon Masters name, the hole number, yards and par.

The owner's words for how it should work: the kit is a saved set of Maroon Masters things; a course is "designed" with the kit, hole by hole, because the signs belong in different spots on different courses; once designed it is an official Maroon Masters course, and the kit can be turned on and off.

## Goals

- On a course whose saved layout is showing with the Maroon Masters look: a pair of silver Kyle Field markers on every tee box, a yardage sign wherever the owner put one, and the maroon flag on every green.
- The owner places each yardage sign by hand in the HQ 3D tab, and can move and turn it, exactly like a grandstand.
- A sign fills in its own hole number, yards and par from the course's scorecard. Nothing is typed.
- One switch shows or hides everything together (owner decision, 2026-12-19).

## Not in this work

- Players seeing it. The 3D course is HQ and dev only today.
- A second, separate "kit" switch apart from the grandstands. The owner chose one switch.
- Tee markers placed or moved by hand. They are automatic.
- A Balata version of the sign or the marker.
- Tee markers in each tee's own color.
- Matching the owner's physical trophy mock-up. No file of it exists; the marker was modelled from a photo of the real stadium and approved by eye.

## Would make it a failure

- A second saved "official Maroon Masters" setup per course that can disagree with the Tournament Builder's.
- A sign showing the wrong hole, yards or par, or going stale when the scorecard is corrected.
- Lettering that is soft or hard to read up close (the owner asked specifically for clarity).
- The look drifting from what the owner approved: round badge, sizes, silver.
- Slow or jumpy on the owner's PC (Intel UHD graphics).

## Approaches considered

1. **Put the kit inside the Tournament Builder (picked).** The Tournament Builder (spec `2026-12-19-tournament-builder-design.md`, built the same day) already saves one hand-placed layout per course, named "Maroon Masters" by default, with an Official checkbox and a show switch. The yardage sign becomes one more piece in its Build panel; the tee markers and flag follow the same saved layout. One setup per course, one switch, no new table.
2. A separate saved kit design per course with its own editor and table. This is what the owner first picked (as "A"), before the Tournament Builder existed. It would now duplicate the builder and give a course two official setups.
3. Keep each course's sign spots in a code file. Fastest to start, but the owner could not design a course without a developer and a new upload.

The owner picked "saved design per course, edited in HQ", and when shown that the Tournament Builder already is that, agreed to build the kit into it with one switch.

## How it works for the owner

HQ, a course, 3D tab, **Build**:

- The Pieces list gains **Yardage sign**. Click it, then click the ground: a sign drops there for the hole being looked at, turned so players walking up to the tee can read it.
- A picked sign has the same controls as any other piece: drag to move, Turn, Up / down, nudge arrows, Copy, Remove. It also shows:
  - **Hole** (1 to 18): starts as the hole being looked at.
  - **Yards from**: "Longest tee" (the start) or one named tee set from the course's scorecard.
- **Add a sign to every hole** button: for each hole that has no sign yet, drops one beside that hole's back tee, in the same spot the rough version used. Holes that already have a sign are left alone. The owner then moves any that sit badly. *(My call, so a course is not 18 separate drops. The owner said signs go in different spots per course; this only gives a starting spot.)*
- **Save**, **Throw away changes**, **Official course**, **Show by default**, **Look** and the **Tournament on / off** switch all work as they do today.

What the switch now controls, when the layout's Look is Maroon Masters:

| Tournament | Flag | Tee markers | Yardage signs | Stands, tents, etc. |
|---|---|---|---|---|
| On | Maroon Masters flag | Silver Kyle Field pair on every tee box | Shown where placed | Shown where placed |
| Off | Plain white | None | Hidden | Hidden |

With the Balata look, or on a course with no saved layout: plain white flag, no tee markers, and yardage signs are not drawn. *(My call: the sign says "Maroon Masters" on it.)*

Exactly when the kit is "showing" *(my calls)*:

- **In Build:** the draft counts as the layout, saved or not, so the owner sees the flag and markers while designing.
- **Outside Build, saved layout:** the kit follows the Tournament switch. A saved Maroon Masters layout with Show by default ticked starts with the switch on even if it has no pieces yet, because the flag and markers need no pieces. (Today the switch starts off when there are no pieces; that changes for the Maroon Masters look only.)
- **Outside Build, nothing saved:** the Tournament switch shows nothing of the kit. A course is plain until a layout is saved.
- **Plain `/dev/course-kit` (no `?build=1`):** this demo page has no saved layouts and its own look picker. There the kit shows when Tournament is on and Maroon Masters is picked, so the look can be checked quickly.

So the 3D renderer takes "kit on or off" as its own input, decided by the page, and does not work it out from the theme alone.

A course is an **official Maroon Masters course** when its saved layout has Official ticked and the Maroon Masters look. That is the Tournament Builder's existing flag; this work adds no second one.

## The two objects (approved look)

Both are original shapes. The reference photos the owner sent were PGA-branded; nothing of theirs is copied.

**Kyle Field tee marker.** About 0.6 m long, 0.56 m wide and 0.2 m tall, long side pointing down the hole. Brushed silver all over (one metal material with a soft studio reflection). Shape, from a photo of the real stadium: a rounded base; a fully closed seating bowl of three decks, three rows each, each deck steeper than the one below; both sidelines climbing three rows higher with a back wall and a flat canopy roof on posts reaching in over the seats; tall columns down the outside of both long sides and both ends; a tower at each corner; a field with yard lines and two end zones. The exact shape is `kyleFieldGeometry()` in the rough version and is kept as is.

**Yardage sign.** A white 10 cm square post, 2.3 m tall, with a cap and a white crossbar 1.1 m long at 1.8 m. On the long arm of the crossbar, in front of it, hangs the face, 0.56 m wide and 1.04 m tall, the same on both sides:
- a maroon (`#500001`) tab on top with the hole number in white Spectral Bold;
- a round badge 0.54 m across: maroon rim, white inside, a thin maroon inner ring, and "Maroon" over "Masters" in maroon Spectral SemiBold Italic, stepped the same way as on the flag;
- a maroon tab below with "352 YDS" and "PAR 4" in white Spectral Bold, on two lines.

The face is drawn at 1024 pixels wide with the sharpest texture filtering the graphics card offers, and glows slightly so it reads in shade. The exact layout is `signFace()` and `signBodyGeometry()` in the rough version and is kept as is.

## Rules

- **Tee markers:** one pair per mapped tee box, on every hole, set across the box at right angles to the line of play, 0.7 m in from each edge and never more than 8 m apart, on the middle of the box. A tee box shared by two holes gets one pair. A hole with no hole line gets none. They stand on the top of the tee, on real ground where it is shown.
- **All tee markers are drawn at once** (one draw call for the whole course), not only those near the hole being looked at.
- **Yardage signs** follow the Tournament Builder's rule for pieces: only those within 300 m of the hole being looked at are drawn. A sign stands upright with its foot in the ground, and Up / down moves it from there.
- **What a sign shows** is worked out when it is drawn, from the course's scorecard: its hole's number and par, and that hole's yards from the chosen tee set. "Longest tee" means the largest yardage on that hole. If the chosen tee set has no yardage on that hole, it falls back to the longest. If the hole has no yardage at all, it shows "— YDS".
- A sign whose hole number is not on the course is refused on save.
- At most one sign per hole is not enforced. The owner may want two (for example at a forward tee).
- Signs count toward the existing limit of 200 pieces per course.

## Data

No new table and no new SQL to run. `supabase/course_tournament_setups.sql` stores the pieces as a JSON list and does not check the kind of piece, so the existing table and functions already hold the new piece. (The builder confirms this by reading the two SQL functions; if either does check kinds, the file gets a small "safe to re-run" update and the owner is told what it does.)

A piece gains one kind and two fields:

- `kind`: `yardage_sign` joins `grandstand`, `hospitality_tent`, `leaderboard`, `tv_tower`, `flags`, `tee_backdrop`.
- `hole`: whole number, 1 to 99. Required on a yardage sign, dropped on any other piece.
- `tee`: a tee set key (text, up to 60 characters). Optional. Missing means "Longest tee".

Tee markers and the flag store nothing. They follow from the layout's `theme` and whether it is showing.

## Code shape

- `lib/courseKit/tournamentSetup.ts`: `yardage_sign` in `PIECE_KINDS`, `hole` and `tee` on `SetupPiece`, parsing and limits, the "Yardage sign" entry in `PIECE_CHOICES`, and passing them through `pieceStructure`. Tested.
- `lib/courseKit/tournament.ts`: `yardage_sign` in `StructureType` with its footprint (about 1.1 m by 0.2 m); `Structure` gains `hole` and `tee`.
- `lib/courseKit/maroonKit.ts` (new, pure, tested): the tee marker spots for a course, the default sign spot and facing for a hole, and "what does this sign say" (hole, yards, par) from a `CourseView`. Moved out of the rough version's `layout()`.
- `components/courseKit/maroonKit.ts`: keeps the two shapes and the sign face. Loses its own placing of signs. Exports "build the tee markers for this course" and "build one yardage sign".
- `components/courseKit/tournamentRenderer.ts`: draws a `yardage_sign` piece through the same path as other hand-placed pieces (pick, drag, turn, lift, rebuild one without rebuilding the rest); when the theme is Maroon Masters, also owns the tee markers, re-stood when the ground changes.
- `components/courseKit/renderer.ts`: the always-on rough test is removed. The flag is the Maroon Masters flag only while a Maroon Masters layout is showing; `pins.ts` gets a way to switch its flag without rebuilding the cups.
- `lib/courseKit/surfaces.ts`: `CourseLook` keeps `rough` (how the grass is kept, which is about the course, not the event) and loses `flag`. Its test is updated.
- `components/courseKit/TournamentStudio.tsx`: the Hole and Yards-from controls on a picked sign, and the "Add a sign to every hole" button.
- `/dev/course-kit?build=1` works the same way as HQ, saving in the browser, so all of this can be tried without signing in.

`renderer.ts`, `CourseScene.tsx`, `TournamentStudio.tsx` and `Kit3dTab.tsx` are shared with the other 3D session. **Before this starts**, the Tournament Builder's files must all be saved to git (some were still unsaved on 2026-12-19), so this work can start from them in a worktree and merge carefully. The owner decides when that save happens.

## Left to the builder

- Panel wording and where the two new controls sit (keep HQ's existing styles, Spectral, maroon and cream, no dot separators).
- How the flag switches without a visible flash.
- The gold selection ring's size for a sign.
- Whether the tee markers are built with the tournament pieces or beside them, as long as one switch and one theme decide both.

## Done looks like

- On Pete Dye in HQ, Build: "Add a sign to every hole" drops 18 signs. Drag hole 1's sign to a new spot, turn it, save, reload: it is exactly where it was and reads "1", "352 YDS", "PAR 4".
- Change that sign's "Yards from" to White: it reads "325 YDS".
- Tournament on: maroon flag, silver Kyle Field pairs on every tee box, signs and stands. Tournament off: white flag, bare tees, no signs, no stands.
- Switch the layout's look to Balata: flag goes white, markers and signs go away, stands stay.
- A course with no saved layout looks exactly as it did before this work, except Pete Dye no longer flies the maroon flag until its layout is saved and showing.
- Up close, the sign's lettering is as sharp as in `out/kit-look/sign-front.png`, and the marker matches `out/kit-look/marker-close.png`.
- Tests for the new piece rules and the kit's placing and wording pass; type check and lint stay clean; a browser run shows no console errors.
