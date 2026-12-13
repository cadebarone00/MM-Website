import { useState } from "react";
import { Alert } from "react-native";
import { SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { JOIN_NOUN, JoinInvitePage, type JoinInvite, type JoinKind } from "~/components/join/JoinInvitePage.tsx";

/**
 * Dev only (Building blocks → Join screen simulator, owner 2026-12-12): the join page you see after tapping someone's
 * invite, on made-up events: Play / Trip / Tourney / League × every state. Buttons do nothing here.
 */
type State = "invite" | "member" | "closed" | "broken" | "loading" | "failed";

const KINDS: [JoinKind, string][] = [["play", "Play"], ["trip", "Trip"], ["tourney", "Tourney"], ["league", "League"]];
const STATES: [State, string][] = [["invite", "Invite"], ["member", "Already in"], ["closed", "Closed"], ["broken", "Broken link"], ["loading", "Loading"], ["failed", "Join failed"]];

const SAMPLES: Record<JoinKind, JoinInvite> = {
  play: {
    title: "Round with Cam Latto", subtitle: "Invited by Cam Latto",
    lines: [{ icon: "clock", text: "Today · 9:10 AM tee time" }, { icon: "mappin.and.ellipse", text: "Pebble Creek GC · Blue tees" }],
    chips: ["Stroke", "18 holes", "3 players"],
  },
  trip: {
    title: "Scottsdale Spring Trip", subtitle: "Organized by Cam Latto",
    lines: [{ icon: "calendar", text: "Mar 12 – 15, 2027" }, { icon: "mappin.and.ellipse", text: "Scottsdale, AZ" }],
  },
  tourney: {
    title: "Spring Member-Guest", subtitle: "Organized by Cam Latto",
    lines: [{ icon: "calendar", text: "Sat, Apr 10, 2027" }, { icon: "mappin.and.ellipse", text: "Pebble Creek GC" }],
    chips: ["Net", "2 rounds", "24 players"],
  },
  league: {
    title: "Tuesday Night League", subtitle: "Organized by Cam Latto",
    lines: [{ icon: "calendar", text: "Tuesdays · 5:30 PM" }, { icon: "mappin.and.ellipse", text: "Pebble Creek GC" }],
    chips: ["9 holes", "12 players"],
  },
};

const CLOSED: Record<JoinKind, { title: string; text: string }> = {
  play: { title: "This round already started", text: "Ask the host to add you, or start your own round." },
  trip: { title: "This trip isn't taking new players", text: "Ask the organizer if they can still add you." },
  tourney: { title: "This tourney is closed", text: "Ask the organizer if they can still add you." },
  league: { title: "This league has ended", text: "Ask the organizer about the next season." },
};

const HOME: Record<JoinKind, string> = { play: "Go to Play", trip: "Go to Golf Trips", tourney: "Go to Tourneys", league: "Go to Leagues" };

export default function JoinSim() {
  const [kind, setKind] = useState<JoinKind>("trip");
  const [state, setState] = useState<State>("invite");
  const noun = JOIN_NOUN[kind];
  const lower = noun.toLowerCase();
  const tap = (label: string) => () => Alert.alert(label, "Sample only: nothing happens here.");

  const notice = state === "member" ? { title: `You're already in this ${lower}` }
    : state === "closed" ? CLOSED[kind]
    : state === "broken" ? { title: `This ${lower} link isn't working`, text: "The organizer may have reset it. Ask them to send you the new link." }
    : null;
  const action = state === "loading" ? null
    : state === "member" ? { label: `Open ${noun}`, onPress: tap(`Open ${noun}`) }
    : state === "closed" || state === "broken" ? { label: HOME[kind], onPress: tap(HOME[kind]) }
    : { label: `Join ${noun}`, onPress: tap(`Join ${noun}`) };

  return (
    <SimulatorShell ownsSafeArea title="Join screen" controls={(
      <>
        <SimRow label="Event" items={KINDS} value={kind} onChange={setKind} />
        <SimRow label="State" items={STATES} value={state} onChange={setState} />
      </>
    )}>
      <JoinInvitePage kind={kind} invite={state === "broken" ? null : SAMPLES[kind]} loading={state === "loading"} notice={notice} action={action}
        problem={state === "failed" ? "We couldn't reach the server. Check your connection and try again." : null} />
    </SimulatorShell>
  );
}
