import { useState } from "react";
import { Alert } from "react-native";
import { SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { JOIN_NOUN, JoinInvitePage, type JoinInvite, type JoinKind, type JoinPlayer } from "~/components/join/JoinInvitePage.tsx";

/**
 * Dev only (Building blocks → Join screen simulator; spec "Join pages for Trips, Tourneys and Leagues", owner 2026-12-16):
 * the page you see after tapping an invite (link, Messages, Activity), on made-up events. Trip / Tourney / League use the
 * new Start Round look (Hi Cade · event · Who's in · my card · Join); Play keeps the old look. Buttons do nothing here.
 */
type State = "invite" | "friend" | "handicap" | "member" | "closed" | "broken" | "loading" | "failed";
type Size = "one" | "three" | "full";

const KINDS: [JoinKind, string][] = [["trip", "Trip"], ["tourney", "Tourney"], ["league", "League"], ["play", "Play"]];
const STATES: [State, string][] = [["invite", "Link invite"], ["friend", "Friend invite"], ["handicap", "Needs handicap"], ["member", "Already in"], ["closed", "Closed"], ["broken", "Broken link"], ["loading", "Loading"], ["failed", "Join failed"]];
const SIZES: [Size, string][] = [["full", "12 in"], ["three", "3 in"], ["one", "Just organizer"]];

const SAMPLES: Record<JoinKind, JoinInvite> = {
  play: {
    title: "Round with Cam Latto", subtitle: "Invited by Cam Latto",
    lines: [{ icon: "clock", text: "Today, 9:10 AM tee time" }, { icon: "mappin.and.ellipse", text: "Pebble Creek, Blue tees" }],
    chips: ["Stroke", "18 holes", "3 players"],
  },
  trip: {
    title: "Scottsdale Spring Trip", subtitle: "Organized by Cam Latto",
    lines: [{ icon: "calendar", text: "Mar 12 – 15, 2027" }, { icon: "mappin.and.ellipse", text: "Scottsdale, AZ" }],
    chips: ["4 rounds", "2 teams"],
  },
  tourney: {
    title: "Spring Member-Guest", subtitle: "Organized by Cam Latto",
    lines: [{ icon: "calendar", text: "Sat, Apr 10, 2027" }, { icon: "mappin.and.ellipse", text: "Pebble Creek" }],
    chips: ["Net", "2 rounds"],
  },
  league: {
    title: "Tuesday Night League", subtitle: "Organized by Cam Latto",
    lines: [{ icon: "calendar", text: "Tuesdays, 5:30 PM" }, { icon: "mappin.and.ellipse", text: "Pebble Creek" }],
    chips: ["Net", "9 holes"],
  },
};

const NAMES = ["Cam Latto", "Jack Reilly", "Will Turner", "Luke Hale", "Ben Ortiz", "Sam Price", "Nate Cole", "Ty Brooks", "Max Rowe", "Eli Grant", "Owen Park", "Drew Long"];
const PLAYERS: JoinPlayer[] = NAMES.map((name, i) => ({ id: `p${i}`, name, organizer: i === 0 }));
const COUNT: Record<Size, number> = { one: 1, three: 3, full: 12 };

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
  const [size, setSize] = useState<Size>("full");
  const [handicap, setHandicap] = useState("");
  const noun = JOIN_NOUN[kind];
  const lower = noun.toLowerCase();
  const play = kind === "play";
  const tap = (label: string) => () => Alert.alert(label, "Sample only: nothing happens here.");

  const notice = state === "member" ? { title: `You're already in this ${lower}` }
    : state === "closed" ? CLOSED[kind]
    : state === "broken" ? { title: `This ${lower} link isn't working`, text: "The organizer may have reset it. Ask them to send you the new link." }
    : null;
  const action = state === "loading" ? null
    : state === "member" ? { label: `Open ${noun}`, onPress: tap(`Open ${noun}`) }
    : state === "closed" || state === "broken" ? { label: HOME[kind], onPress: tap(HOME[kind]) }
    : { label: `Join ${noun}`, onPress: tap(`Join ${noun}`) };
  const handicapOk = !handicap.trim() || (Number.isFinite(Number(handicap)) && Number(handicap) >= -10 && Number(handicap) <= 54);

  return (
    <SimulatorShell ownsSafeArea title="Join screen" controls={(
      <>
        <SimRow label="Event" items={KINDS} value={kind} onChange={setKind} />
        <SimRow label="State" items={STATES} value={state} onChange={setState} />
        {!play ? <SimRow label="Who's in" items={SIZES} value={size} onChange={setSize} /> : null}
      </>
    )}>
      <JoinInvitePage kind={kind} invite={state === "broken" ? null : SAMPLES[kind]} loading={state === "loading"} notice={notice} action={action}
        problem={state === "failed" ? "We couldn't reach the server. Check your connection and try again." : null}
        firstName={play ? undefined : "Cade"} onBack={tap("Back")}
        me={play ? null : { name: "Cade Barone", line: state === "handicap" ? "No handicap yet" : "Handicap 8.4" }}
        players={play ? null : PLAYERS.slice(0, COUNT[size])} onOpenPlayer={(p) => Alert.alert(p.name, "Sample only: opens their profile.")}
        handicap={!play && state === "handicap" ? { value: handicap, onChange: setHandicap, note: handicapOk ? `This ${lower} is Net. Used for your net scores.` : "Enter a handicap from -10 to 54." } : null}
        decline={!play && state === "friend" ? { onPress: tap("Decline") } : null} />
    </SimulatorShell>
  );
}
