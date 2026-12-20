# Course kit, part 1: sponsor spots

**Side:** Website + Server (HQ admin tools and the 3D course kit). Nothing for players yet.

**Status:** draft for the owner's approval, 2026-12-20. Nothing built.

## Why

The owner wants a full kit of tournament pieces for dressing a course as an official Maroon Masters course: grandstands, tents, leaderboards, TV towers and more. Pieces should be plain by default, with sponsor spots already built in. In the owner's words: "if Michelob Ultra wanted a sponsor for something, we already have sponsored spots, they just give us the artwork and then bam they are good to go."

Today only grandstands carry logos, with three fixed choices (Balata, Maroon Masters, or both). There is no plain option and no way to add another brand. The simpler pieces show one name for the whole layout.

This is the first of five kit parts, in the order the owner agreed:

1. **Sponsor spots** (this document).
2. A two-deck hospitality building that can chain to a second and third through a turning knuckle.
3. The Dinah Shore 18 set: a faithful copy of the stands, tents and video board used at the real tournament, placed by hand where they stood.
4. Electronic leaderboards, each with its own on/off for the side sponsor panels, showing what is really happening on the course ("Collin Ross for birdie, 12 feet", scores and "thru 17").
5. Yardage signs and Kyle Field tee markers as kit pieces: pick the tee color and all 18 are placed, then drag any hole's markers to the exact spot. That spot is where the hole starts in every visual.

Every later part uses the sponsor spots from this one.

## Goals

- A sponsor list in HQ: add a sponsor by name, upload their artwork, pick the panel color it sits on.
- In the Build panel, each piece has a **Sponsor** choice: None, Balata, Maroon Masters, or anyone on the list.
- Pieces are plain by default. An empty sponsor spot is a clean panel in the piece's own wall color.
- Replacing a sponsor's artwork updates every piece that uses it, on every course.

## Not in this work

- A different sponsor on each spot of the same piece. One sponsor fills all of a piece's spots.
- New or rebuilt pieces (parts 2 to 5). This part gives the pieces that exist today their sponsor choice.
- Moving, resizing or adding spots by hand. Each piece's spots are fixed by its design.
- Animated or video artwork.
- Players seeing any of it. The 3D course is HQ and dev only today.
- Sponsor contracts, dates or billing. A sponsor here is a name and a picture.

## Would make it a failure

- Artwork that looks stretched, squashed, blurry or cut off on a piece.
- A piece showing a broken or missing picture. A sponsor that cannot be loaded shows as plain.
- Existing saved layouts changing how they look after this ships.
- Needing a developer to add a sponsor.

## Approaches considered

1. **A sponsor list in HQ, saved in the database with the artwork in file storage (picked by the owner).** Add once, use everywhere, change once. Costs one new table, one storage folder and a small HQ page.
2. Sponsors kept in the code. No database work, but every new sponsor needs a developer and a new upload of the site.
3. Upload artwork straight onto one piece. Simplest, but the same sponsor on ten pieces is ten uploads, and a logo change means redoing them all.

## How it works for the owner

**HQ, Sponsors** (a new page in HQ's menu, beside Courses):

- A table of sponsors: a small preview on its panel color, the name, when it was last changed, and how many courses use it.
- **Add sponsor:** name (1 to 60 letters), artwork file, panel color (starts white).
  - Artwork: PNG, JPG, WebP or SVG, up to 4 MB. A see-through background works best. An SVG is turned into a sharp PNG as it is uploaded, so nothing but a picture is ever stored.
  - A preview shows the artwork on the chosen color, on a grandstand wall and on a leaderboard panel, before saving.
- **Edit:** change the name, replace the artwork, change the color.
- **Remove:** asks first and says how many courses use it. Pieces that used it go plain.

**HQ, a course, 3D tab, Build:**

- A picked piece shows **Sponsor**, a dropdown: None, Balata, Maroon Masters, then the list in A to Z order.
- New pieces start on **None**. *(Owner: "make the grandstands unbranded, but still have spots for branding".)*
- Grandstands keep one extra choice, **Balata and Maroon Masters**, which alternates the two along the wall as it does today.
- The piece updates in the 3D view as soon as a sponsor is picked. It saves with the layout, as every other setting does.

## Rules

- **Where the spots are, on today's pieces:** a grandstand's front wall (and a suite's terrace wall), a tent's banner, the tee backdrop's face, a leaderboard's header, a TV tower's sign. The flag row has no spot.
- **How artwork is fitted:** never stretched. It is scaled to fit inside the spot with a margin, centered, on the sponsor's panel color. On a long wall it repeats at even spacing, as the logos do today.
- **Panel color:** a sponsored spot is painted the sponsor's panel color. A plain spot keeps the piece's own color.
- **Balata and Maroon Masters** are built in and look exactly as they do today.
- **Saved layouts keep their look.** A grandstand saved with Balata, Maroon Masters or both keeps that. The simple pieces, which showed the layout's name until now, keep showing it by being read as that layout's built-in brand until someone changes them.
- **A sponsor that is gone or fails to load** shows as plain, with no error on screen.
- Artwork is loaded once per sponsor however many pieces use it.
- A sponsor's name is never drawn as text. Only the artwork is shown.

## Data

New file `supabase/course_sponsors.sql` (the owner runs it once; it is explained in plain words before they do):

- Table `course_sponsors`: `id`, `name`, `art_path` (the file in storage), `art_width`, `art_height`, `panel_color`, `updated_by`, `updated_at`.
- A public-read storage folder (bucket) `sponsor-art` for the artwork files, so the 3D view can load them. Only the server can write to it.
- No browser access to the table. Everything goes through the server behind the HQ admin check, like the other course tables.

A saved piece gains one optional field, `sponsor`: `"none"`, `"balata"`, `"maroonMasters"`, `"both"` (grandstands only) or a sponsor's id. The existing layout table already stores pieces as a list and needs no change. A grandstand's old `brand` setting is read as its `sponsor` when `sponsor` is missing.

API, under the existing admin course-library routes: list, add, change and remove sponsors; upload artwork.

## Code shape

- `lib/courseKit/sponsors.ts` (new, pure, tested): the sponsor types, checking a sponsor's fields, reading a piece's sponsor (including the old `brand` and the "layout's built-in brand" fallback), and the fit rule (artwork size and spot size in, drawn size and repeat spacing out).
- `lib/courseKit/tournamentSetup.ts`, `tournament.ts`, `grandstands.ts`: the `sponsor` field on a piece, its checks, and passing it to the renderer.
- `components/courseKit/sponsorArt.ts` (new): loads a sponsor's artwork once and paints a spot's texture. `components/courseKit/grandstands.ts` and `tournamentParts.ts` use it for every spot in place of their own logo and name painting.
- `components/courseKit/TournamentStudio.tsx`: the Sponsor dropdown.
- `lib/platform/golfGps/courseMap/` store and admin API: sponsors.
- `components/admin/hq/sponsors/` and `app/admin/hq/sponsors/page.tsx` (new): the HQ page, built from HQ's existing pieces.
- `/dev/course-kit?build=1` (no login): the built-in choices plus two sample sponsors from local files, so it can be tried without HQ.

## Left to the builder

Margins and repeat spacing by eye (checked from screenshots of each piece), the preview's layout, wording of messages, the exact upload size limits.

## Done looks like

- In HQ, add a sponsor with a see-through PNG and a dark panel color. In Build on Pete Dye, place a large bleacher, pick that sponsor: the wall shows the artwork, repeated and unstretched, on the dark color.
- Switch the same bleacher to None: a clean wall. To Balata: as it looks today.
- Put the same sponsor on a tent, a leaderboard and the tee backdrop: the artwork is whole and sharp on each.
- Replace the sponsor's artwork in HQ and reload the course: every piece shows the new artwork.
- Remove the sponsor: those pieces go plain, nothing errors.
- A layout saved before this work looks exactly as it did.
- Tests for the sponsor rules, the fit rule and the API pass; type check and lint stay clean; a browser run on the dev page shows each piece with a sample sponsor and no console errors.
