import { useMemo, useState } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { buildLiveRound, liveCard, type LiveRoundCard } from "@/lib/platform/liveRounds";
import type { LiveDrillCard } from "@/lib/platform/liveDrills";
import { friendsActivityBadge } from "~/lib/friendsActivityBadge.ts";
import { localDate } from "@/lib/platform/liveRoundDay";
import { AppHeader } from "~/components/AppHeader.tsx";
import { PlayBoardView } from "~/components/play/ActiveBoard.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import FriendsPage, { type FriendsSimulation } from "~/app/profile/friends.tsx";
import { sample } from "~/lib/liveRoundSamples.ts";
import type { FriendListItem } from "~/lib/friends.ts";

const NAMES = ["Cade Barone", "Cam Latto", "Jake Moore", "Tom Reed", "Andy Weisser", "Ben Kim", "Alex Rivera", "Jordan Lee", "Sam Taylor", "Casey Brooks", "Morgan Bell", "Riley Park"];
const COUNTS: [number, string][] = [[0, "0"], [1, "1"], [3, "3"], [8, "8"]];

function makeSample(counts: { live: number; upcoming: number; played: number; friends: number; drillLive: number; drillDone: number }, onBack: () => void): FriendsSimulation {
  const friends: FriendListItem[] = [];
  const playing: LiveRoundCard[] = [];
  const drills: LiveDrillCard[] = [];
  const today = localDate(new Date());
  const previous = new Date(); previous.setDate(previous.getDate() - 3);
  const groups = [["live", counts.live], ["upcoming", counts.upcoming], ["played", counts.played], ["drillLive", counts.drillLive], ["drillDone", counts.drillDone], ["friends", counts.friends]] as const;
  for (const [group, count] of groups) for (let i = 0; i < count; i++) {
    const index = friends.length;
    const id = `sample-${index}`;
    const name = NAMES[index % NAMES.length] + (index >= NAMES.length ? ` ${Math.floor(index / NAMES.length) + 1}` : "");
    const username = `golfer${index + 1}`;
    friends.push({ id, name, username, photoUrl: null, tripMate: false, lastPlayed: group === "friends" ? localDate(previous) : today, handicap: Math.round((4.2 + index * 1.4) * 10) / 10 });
    if (group === "drillLive" || group === "drillDone") {
      const now = new Date().toISOString();
      drills.push({ sessionId: `drill-${id}`, player: { profileId: id, name, username, photoUrl: null }, drillId: "around-the-world", drillName: "Around the World", section: "Putting",
        score: group === "drillDone" ? "8/8" : null, status: group === "drillLive" ? "live" : "final", startedAt: now, finishedAt: group === "drillDone" ? now : null });
    } else if (group !== "friends") {
      const card = liveCard(buildLiveRound(sample("play", "mid", name, id)));
      const finishedAt = new Date().toISOString();
      playing.push({ ...card, player: { ...card.player, profileId: id, name, username }, status: group === "live" ? "live" : "final", finishedAt, ...(group === "upcoming" ? { teeTime: "3:45 PM" } : {}),
        day: { state: group === "live" ? "live" : group === "upcoming" ? "between" : "final", date: today, rounds: [] } });
    }
  }
  return { friends, playing, drills, onBack };
}

export default function FriendsSimulator() {
  const [page, setPage] = useState<"home" | "friends">("home");
  const [live, setLive] = useState(1), [upcoming, setUpcoming] = useState(1), [played, setPlayed] = useState(1), [friends, setFriends] = useState(3);
  const [drillLive, setDrillLive] = useState(1), [drillDone, setDrillDone] = useState(0);
  const top = Math.max(0, useSafeAreaInsets().top - 10);
  const simulation = useMemo(() => makeSample({ live, upcoming, played, friends, drillLive, drillDone }, () => setPage("home")), [live, upcoming, played, friends, drillLive, drillDone]);
  return <SimulatorShell title="Friends simulator" ownsSafeArea controls={<>
    <SimRow label="Currently playing" items={COUNTS} value={live} onChange={setLive} />
    <SimRow label="Upcoming tee time" items={COUNTS} value={upcoming} onChange={setUpcoming} />
    <SimRow label="Finished today" items={COUNTS} value={played} onChange={setPlayed} />
    <SimRow label="Doing a drill" items={COUNTS} value={drillLive} onChange={setDrillLive} />
    <SimRow label="Finished a drill" items={COUNTS} value={drillDone} onChange={setDrillDone} />
    <SimRow label="Friends" items={COUNTS} value={friends} onChange={setFriends} />
  </>}>
    {page === "friends" ? <FriendsPage simulation={simulation} /> : <View style={{ flex: 1 }}><ScrollView>
      <PlayBoardView topInset={top} header={<AppHeader onBox showFriends friendsBadge={friendsActivityBadge(simulation.playing, simulation.friends)} onFriends={() => setPage("friends")} />} stats={{ average: 84.6, handicap: 11.2, rounds: 23 }} box={{ status: "none" }} onPlay={() => {}} onImport={() => {}} />
    </ScrollView></View>}
  </SimulatorShell>;
}
