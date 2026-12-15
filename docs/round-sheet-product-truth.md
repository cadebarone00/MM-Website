# Round Sheet product truth

**Side:** App

**Status: product model decided; the complete model is not implemented.** This document records the product language and organizing idea. It does not authorize or specify a screen redesign, database migration, or release.

## The Round Sheet

A **Round Sheet** is the enduring, player-facing space attached to a golf round. The round has one sheet from the time it is created, before play begins, while play is underway, and after it is complete. **Live** describes the round's current state and the sheet's live behavior; it is not a different kind of sheet. Prefer “Round Sheet” as the general product name, and use “live Round Sheet” only when the live state matters.

The sheet is the contextual home for the round's golf: its setup and status, scorecard and scores, player and competition context, round stats, comments and reactions, and other round-related content as those capabilities are implemented. A round may have a Round Sheet even if it is not live. A sheet's contents and available actions depend on the round source, permissions, data available, and lifecycle state; the name alone does not promise every feature in every kind of round.

## Round collections and contextual sheets

Rounds can belong to different contexts: **Play**, **Trips**, **Leagues**, and **Tourneys**. Each round keeps its own Round Sheet. A context can gather its rounds into one place and present them together in context:

- A trip with rounds 1, 2, 3, and onward has a trip-level view that gathers those round sheets as the player's trip sheet.
- A league or tournament can gather its rounds in the same way, keeping the event's golf together and understandable across rounds.
- The number of rounds is not conceptually fixed at four; the context can include as many rounds as it supports.

The relationship is **many round sheets within one contextual collection**. The contextual sheet does not replace or merge away each round's own sheet. It gives the player a way to understand and move across rounds while preserving each round's individual scores, stats, comments, and history.

## Product language

- **Round Sheet**: the space attached to one round, in any lifecycle state.
- **Live Round Sheet**: that same Round Sheet while the round is live, with live information where available.
- **Trip Sheet**, **League Sheet**, **Tournament Sheet**: contextual collections of the round sheets belonging to that trip, league, or tournament. “Trip Sheet” may also be described as the player's trip sheet.
- **Round**: one instance of play. Number labels such as Round 1 and Round 2 identify a round within its context; they do not set a maximum.

## Current implementation boundary

The Expo app already opens a Round Sheet for supported shared Play, started Trip, league scorer, and code-tournament paths; it can load scores, available event details, and permitted comments or reactions. A saved profile round can also open a sheet. Phone-only Play and imported rounds, and some group-scoring paths, retain their existing score summaries/cards. Data, controls, and live behavior vary by source.

This product truth does **not** claim that every created round currently has the same sheet, that sheets exist in a complete pre-round state, or that trip, league, and tournament rounds are already bundled into unified contextual sheets. Those are product direction to guide later specs and implementation. Each follow-up feature spec must start with its own `**Side:**` line and describe current behavior, intended behavior, dependencies, and availability accurately.
