---
target: Trip Home
p3_count: 8
url: 
pr: 
title: "Trip Home"
total_score: 25
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 4
p2_count: 11
heuristics: [{"n":1,"score":3},{"n":2,"score":3},{"n":3,"score":2},{"n":4,"score":2},{"n":5,"score":3},{"n":6,"score":2},{"n":7,"score":3},{"n":8,"score":2},{"n":9,"score":3},{"n":10,"score":2}]
target_identity: "file:C:\\Users\\Owner\\Documents\\GitHub\\MM-Website\\mobile\\src\\components\\trips\\TripHome.tsx"
target_fingerprint: "sha256:8b992ac85404aefe9def643dea6ea2492f870ac711da8433412a1ba9f04b8762"
target_path: "C:\\Users\\Owner\\Documents\\GitHub\\MM-Website\\mobile\\src\\components\\trips\\TripHome.tsx"
timestamp: 2026-12-23T02-28-04Z
slug: mobile-src-components-trips-triphome-tsx
closed: true
---
Method: design review only (detector not applicable, native platform)

## Design Health Score
| # | Heuristic | Score | Key Issue |
|---|---|---|---|
| 1 | Visibility of System Status | 3 | Post-trip hero says "No rounds scheduled yet"; statuses as faded buttons (F1, F7 -> 4) |
| 2 | Match System / Real World | 3 | "Balata Live" row opens the Golf tab; "Pts Ern", "Mock Selection" (F5, F17 -> 4) |
| 3 | User Control and Freedom | 2 | Swipe-back off on live trips; Exit only in the ☰ menu (F13 -> 3) |
| 4 | Consistency and Standards | 2 | Banned dot separators, five golds, four surface styles, two different Share links (F4, F6, F14, F19 -> 3) |
| 5 | Error Prevention | 3 | Dead Mock Draft button (F11 -> 4) |
| 6 | Recognition Rather Than Recall | 2 | Unmarked taps: trip name, Match Selection title (F12, F15 -> 3) |
| 7 | Flexibility and Efficiency | 3 | Good shortcuts; scrolling to reach things (F3 -> 4) |
| 8 | Aesthetic and Minimalist Design | 2 | Round shown twice; three carousels; organizer tools inline all trip (F2, F3, F21 -> 3) |
| 9 | Error Recovery | 3 | Dead and no-round states give no next step (F1, F11 -> 4) |
| 10 | Help and Documentation | 2 | Nothing explains Mock Selection, Pts Ern or Balata Live (F17, F5 -> 3) |
| **Total** | | **25/40** | **Acceptable** |

## Design Specificity Verdict
Authored for Balata (tee-time countdown in the match row, the leader glow, the Selection rooms, drag-to-team), but composed as stacked parts: four surface styles and five golds. Deterministic scan: not applicable (native platform).

## Priority Issues
- [F1 P1] The post-trip and non-player hero says "No rounds scheduled yet" with a disabled Start Round. Fix: done state with the result plus "See results", and a watching state for non-players.
- [F3 P1] My Performance repeats the golf box. Fix: trim it to TOT/POS/points.
- [F2 P1] Three horizontal carousels on one page. Fix: keep one; the others show next plus "+N more".
- [F4 P1] Banned dot separators in the plans strip and My Performance. Fix: spaces or separate Text pieces.
- [F7/F9 P2] Status shown as a 45% faded button; 9pt labels; 12pt muted notes. Fix: status as text, 11pt floor, alpha 0.8 or more.

## All Findings
| ID | P | H | Where | What | Fix |
|---|---|---|---|---|---|
| F1 | P1 | 1,9 | golfBox.ts:51,70; TripGolfBox.tsx:41-48 | "No rounds scheduled yet" after the trip and for non-players | done and watching states |
| F2 | P1 | 8,6 | TripHome.tsx:214; TripMyPerformance.tsx:96; TripHomeDrafts.tsx:56 | three carousels | one carousel |
| F3 | P1 | 8,7 | TripHome.tsx:113-116; TripMyPerformance.tsx:98-112 | round shown twice | trim My Performance |
| F4 | P1 | 4 | tripHome.ts:69,84; TripMyPerformance.tsx:109 | dot separators | split pieces |
| F5 | P2 | 2,4 | TripHome.tsx:242-247; [id].tsx:421 | the Balata Live row opens the Golf tab | one job per row |
| F6 | P2 | 4,5 | TripHome.tsx:251-254, 542 | two identical Share icons with different links | label by result |
| F7 | P2 | 1 | TripGolfBox.tsx:46,159-162,192 | status shown as a faded button | status text |
| F8 | P2 | 4 | TripHome.tsx:733,735,739; TripMyPerformance.tsx:132,150 | fixed heights clip large text | minHeight, cap the small labels |
| F9 | P2 | 4 | TripGolfBox.tsx:180,194; TripMyPerformance.tsx:142; TripHome.tsx:752,834 | 9-12pt muted text | 11pt floor, alpha 0.8 |
| F10 | P2 | 4 | TripHome.tsx:234,756,815; TripHomeDrafts.tsx:82 | small targets (dots, CopyButton, gear) | 44pt |
| F11 | P2 | 5,9 | TripHomeDrafts.tsx:161 | dead Mock Draft button | remove or "Coming soon" |
| F12 | P2 | 6 | TripHomeDrafts.tsx:76-77; [id].tsx:387-390 | hidden taps | chevrons |
| F13 | P2 | 3 | [id].tsx:379; NoSwipeBack.tsx:15 | swipe-back off | owner decision |
| F14 | P2 | 4 | theme.ts golds | five golds | two golds |
| F15 | P2 | 6 | TripHome.tsx:561 | roles not announced | richer label |
| F16 | P3 | 4 | TripMyPerformance.tsx:117-119 | empty tablist dots | hide them or value |
| F17 | P3 | 2,10 | TripMyPerformance.tsx:86; TripHomeDrafts.tsx:68-70 | jargon | PTS, one hint line |
| F18 | P3 | 8 | TripMyPerformance.tsx:74-77 | living light mid-page | drop EdgeGlow |
| F19 | P3 | 4,8 | several | four surface styles | glass hero plus lifted boxes |
| F20 | P3 | 1 | TripHome.tsx:191-197 | lead haptic logic, dead hero path | base it on the match leader |
| F21 | P3 | 8 | TripHome.tsx:122-125,634,640-644 | organizer tools inline mid-trip | fold behind Edit teams |
| F22 | P3 | 8 | TripHomeDrafts.tsx:72 | empty Drafts section | render nothing |
| F23 | P3 | 2 | golfBox.ts:87-88 | "Up next at 1:40" has no AM/PM | teeTimeLabel |
