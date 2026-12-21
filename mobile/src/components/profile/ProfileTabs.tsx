import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { SymbolView } from "expo-symbols";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { router, useFocusEffect } from "expo-router";
import { Alert, Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { liveCard } from "@/lib/platform/liveRounds";
import { PlayingFriendCard } from "~/components/friends/PlayingFriendCard.tsx";
import { localDate } from "@/lib/platform/liveRoundDay";
import type { LiveRound } from "@/lib/platform/liveRounds";
import { ownerCanEditStrokes } from "@/lib/platform/playerRoundOwnerEdits";
import { apiGet, apiJson, assetUrl } from "~/lib/api.ts";
import { SavedRoundSheet } from "~/components/friends/SavedRoundSheet.tsx";
import { Button } from "~/components/Button.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SafeAreaView } from "react-native-safe-area-context";
import { nineHolePairs } from "@/lib/platform/playerRounds";
import { scoreMark } from "@/lib/platform/roundBoard";
import { roundStats } from "@/lib/profile/roundStats";
import { catalogStatsEvents, type StatsCatalogItem, type StatsEvent, type StatsEventKind } from "@/lib/profile/statsEvents";
import type { GolfTripSummary } from "@/lib/platform/golfTripCreate";
import type { MyCodeTournament } from "@/lib/platform/codeTournaments";
import type { MyLeague } from "@/lib/platform/leagues";
import type { PastTournament } from "@/lib/platform/pastTournaments";
import { LiftedBox } from "~/components/LiftedBox.tsx";
import { GoldBox } from "~/components/trips/GoldBox.tsx";
import { Compare } from "./Compare.tsx";
import { TrendCard } from "./TrendCard.tsx";
import { RoundSheetSlider } from "~/components/RoundRecap.tsx";
import type { TrendMoney } from "@/lib/profile/roundTrend";
import type { ProfileHistoryRound, ProfileModel, ProfileTrip } from "~/lib/profileTypes.ts";
import { profileDay, roundsLabel, roundToPar, roundOrigin, sheetDifferential, signedHandicap, underScore } from "~/lib/profileUi.ts";
import { filteredProfileRounds, roundFilterOptions, type RoundCategory } from "~/lib/roundsFilters.ts";
import { colors, fonts, gutter, radius } from "~/lib/theme.ts";

/** A trip's link on a profile ("/golf-trips/<id>" or "?id=") → the app's trip screen. */
function tripIdFrom(href: string): string | null {
  return /[?&]id=([0-9a-f-]{36})/i.exec(href)?.[1] ?? /\/golf-trips\/([0-9a-f-]{36})/i.exec(href)?.[1] ?? null;
}

/** Profile → Overview (website ProfileHistory): Tournaments (with that year's team) and Golf trips. */
export function OverviewTab({ profile }: { profile: ProfileModel }) {
  const { trips, tournaments, teamHistory, isOwner } = profile;
  if (trips.status === "hidden" && tournaments.status === "hidden") return null;
  const legacy = teamHistory.filter((e) => e.source === "legacy");
  const allTrips: { trip: ProfileTrip; past: boolean }[] = trips.status === "ok" ? [...trips.value.current.map((trip) => ({ trip, past: false })), ...trips.value.past.map((trip) => ({ trip, past: true }))] : [];
  return (
    <GoldBox outline="none" style={styles.darkSection}>
      {tournaments.status !== "hidden" && (
        <>
          <Text style={styles.heading}>TOURNAMENTS</Text>
          {tournaments.status === "unavailable" && !legacy.length ? <Text style={styles.muted}>Tournaments can&apos;t be loaded right now.</Text>
            : tournaments.status === "ok" && !tournaments.value.length && !legacy.length ? <Text style={styles.muted}>{isOwner ? "Tournaments you play in will show here." : "No public tournaments yet."}</Text>
            : (
              <>
                {tournaments.status === "ok" && tournaments.value.map((t) => (
                  <View key={t.href} style={styles.row}>
                    <Text style={styles.rowTitle}>{t.year} · {t.name}</Text>
                    {t.team ? <Text style={styles.rowSub}>{t.team.name}{t.isCaptain ? " · Captain" : ""}</Text> : null}
                  </View>
                ))}
                {legacy.map((e) => (
                  <View key={`legacy-${e.year}`} style={styles.row}><Text style={styles.rowTitle}>{e.year} · {e.tournament}</Text><Text style={styles.rowSub}>{e.team}</Text></View>
                ))}
              </>
            )}
        </>
      )}
      {trips.status !== "hidden" && (
        <>
          <Text style={[styles.heading, styles.headingGap]}>GOLF TRIPS</Text>
          {trips.status === "unavailable" ? <Text style={styles.muted}>Golf trips can&apos;t be loaded right now.</Text>
            : !allTrips.length ? <Text style={styles.muted}>Golf trips you join will show here.</Text>
            : allTrips.map(({ trip, past }) => {
              const id = tripIdFrom(trip.href);
              const dates = [profileDay(trip.startDate), profileDay(trip.endDate)].filter(Boolean).join(" – ");
              return (
                <Pressable key={trip.href} disabled={!id} accessibilityRole="button" onPress={() => id && router.push({ pathname: "/trips/[id]", params: { id, name: trip.name } })} style={styles.row}>
                  <Text style={styles.rowTitle}>{trip.name}</Text>
                  <Text style={styles.rowSub}>{[trip.destination, dates || null, past ? "Past" : null].filter(Boolean).join(" · ")}</Text>
                </Pressable>
              );
            })}
        </>
      )}
    </GoldBox>
  );
}

/** Profile → Rounds (website PlayerRoundsList): newest first; tap a round for its sheet. */
export function RoundsTab({ profile, mine = false, onChanged, openLatest, onOpened, liveRound, onLive }: { profile: ProfileModel; openLatest?: boolean; onOpened?: () => void; liveRound?: LiveRound; onLive?: () => void; /** My own profile: Play Golf | Import Round pills (owner 2026-11-30) + Edit / Delete on my Play rounds (owner 2026-12-01). */ mine?: boolean;
  /** After an edit or delete: load the profile again. */ onChanged?: () => void }) {
  const [open, setOpen] = useState<ProfileHistoryRound | null>(null);
  const [libraryCardHeight, setLibraryCardHeight] = useState(64);
  const [today, setToday] = useState(() => localDate(new Date()));
  useEffect(() => { const timer = setInterval(() => setToday(localDate(new Date())), 30_000); return () => clearInterval(timer); }, []);
  const [period, setPeriod] = useState("last20");
  const [course, setCourse] = useState("all");
  const [category, setCategory] = useState<RoundCategory>("overall");
  const rounds = profile.rounds.status === "ok" ? profile.rounds.value : [];
  useEffect(() => {
    if (!openLatest || profile.rounds.status !== "ok") return;
    const latest = [...profile.rounds.value].sort((a, b) => b.datePlayed.localeCompare(a.datePlayed))[0];
    if (latest) setOpen(latest);
    onOpened?.();
  }, [openLatest, profile.rounds, onOpened]);
  const pairs = useMemo(() => nineHolePairs(rounds), [rounds]);
  const options = useMemo(() => roundFilterOptions(rounds), [rounds]);
  const shown = useMemo(() => filteredProfileRounds(rounds, { period, course, category }), [rounds, period, course, category]);
  // The round just finished shows once (owner 2026-12-20: Pete's round showed twice): a Play round's saved copy is keyed
  // "personal:<player>:<live round id>", so it's the live card's round even though no id field equals it.
  const isLiveRound = (r: ProfileHistoryRound) => !!liveRound && (r.id === liveRound.sourceId || r.personalRoundId === liveRound.sourceId || r.tripRoundId === liveRound.sourceId || r.editionRoundId === liveRound.sourceId
    || (liveRound.kind === "play" && r.id.endsWith(`:${liveRound.sourceId}`)));
  const todaysRounds = rounds.filter(r => r.datePlayed.slice(0, 10) === today && !isLiveRound(r));
  const history = shown.filter(r => r.datePlayed.slice(0, 10) !== today);
  if (profile.rounds.status === "unavailable") return <GoldBox outline="none" style={styles.darkSection}><Text style={styles.muted}>Rounds can&apos;t be loaded right now.</Text></GoldBox>;
  return (
    <View style={styles.roundList}>
      {mine && (
        <View style={styles.roundPills}>
          <Pressable accessibilityRole="button" onPress={() => router.push("/rounds/new")} style={styles.roundPill}><Text style={styles.roundPillText}>Play Golf</Text></Pressable>
          <Pressable accessibilityRole="button" onPress={() => router.push("/rounds/import")} style={styles.roundPill}><Text style={styles.roundPillText}>Import Round</Text></Pressable>
        </View>
      )}
      {(liveRound || todaysRounds.length > 0) && <View style={{ gap: 10, marginHorizontal: gutter + 2 }}>
        {liveRound && <PlayingFriendCard statusOutline cardHeight={libraryCardHeight} friend={{ name: profile.identity.displayName, username: profile.identity.username, photoUrl: profile.identity.avatarSrc ? assetUrl(profile.identity.avatarSrc) : null }} card={liveCard(liveRound)} onPress={() => onLive?.()} />}
        {todaysRounds.map(round => {
          const scored = round.holes.filter(h => h.strokes != null && h.par != null);
          const toPar = scored.length === round.holesPlayed ? scored.reduce((sum, h) => sum + h.strokes - h.par, 0) : null;
          return <PlayingFriendCard key={round.id} statusOutline cardHeight={libraryCardHeight} friend={{ name: profile.identity.displayName, username: profile.identity.username, photoUrl: profile.identity.avatarSrc ? assetUrl(profile.identity.avatarSrc) : null, lastCourse: courseDisplayName(round.course.name), lastToPar: toPar, lastStrokes: round.total }} onPress={() => setOpen(round)} />;
        })}
      </View>}
      <View style={styles.roundFilters}>
        <View style={styles.roundFilterGroup}>
          <RoundFilter label="Period" value={period} options={[{ value: "last20", label: "Last 20" }, { value: "all", label: "All years" }, ...options.years.map(year => ({ value: year, label: year }))]} onChange={setPeriod} size="small" />
          <RoundFilter label="Round type" value={category} options={[{ value: "overall", label: "Overall" }, { value: "play", label: "Play" }, { value: "trips", label: "Trips" }, { value: "tourneys", label: "Tourneys" }, { value: "leagues", label: "Leagues" }]} onChange={setCategory} size="small" />
        </View>
        <RoundFilter label="Course" value={course} options={[{ value: "all", label: "Courses" }, ...options.courses.map(name => ({ value: name, label: name }))]} onChange={setCourse} size="large" />
      </View>
      {rounds.length === 0 ? <GoldBox outline="none" style={styles.darkSection}><Text style={styles.muted}>Rounds you finish will show here.</Text></GoldBox> : history.length === 0 ? <GoldBox outline="none" style={styles.darkSection}><Text style={styles.muted}>No rounds match these filters.</Text></GoldBox> : history.map((round) => {
        const differential = underScore(round, pairs.get(round.id));
        return (
          <Pressable key={round.id} accessibilityRole="button" accessibilityLabel={`${courseDisplayName(round.course.name)}, ${profileDay(round.datePlayed)}, score ${round.total}${differential ? `, differential ${differential}` : ""}`} onPress={() => setOpen(round)}>
            <GoldBox outline="none" style={styles.roundCard} onLayout={event => { const height = event.nativeEvent.layout.height; if (height > 0) setLibraryCardHeight(height); }}>
              <View style={styles.flex}>
                <Text style={styles.rowTitle} numberOfLines={1}>{courseDisplayName(round.course.name)}</Text>
                <Text style={styles.rowSub}>{profileDay(round.datePlayed)}</Text>
              </View>
              <View style={styles.score}>
                <Text style={styles.scoreText}>{round.total}</Text>
                {differential ? <Text style={styles.scoreSub}>{differential}</Text> : null}
              </View>
            </GoldBox>
          </Pressable>
        );
      })}
      {open && <SavedRoundSheet round={open} owner={{ name: profile.identity.displayName, username: profile.identity.username, photoUrl: profile.identity.avatarSrc ? assetUrl(profile.identity.avatarSrc) : null }}
        onClose={() => { setOpen(null); if (mine) onChanged?.(); }} />}
    </View>
  );
}

/** Compact selector: a small list drops down right under the button; tap outside to close (owner 2026-12-10, replaced the slide-up). */
function RoundFilter<T extends string>({ label, value, options, onChange, size }: { label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; size: "small" | "large" }) {
  const button = useRef<ComponentRef<typeof View>>(null);
  const { width: screenWidth } = useWindowDimensions();
  const [spot, setSpot] = useState<{ top: number; left: number; width: number } | null>(null);
  const openList = () => button.current?.measureInWindow((x, y, w, h) => {
    // Courses: the list grows left from the button's right edge to 30% across the screen so longer names fit (owner 2026-12-10).
    const width = size === "large" ? Math.max(w, x + w - screenWidth * 0.3) : Math.max(w, 160);
    const left = size === "large" ? x + w - width : x;
    setSpot({ top: y + h + 4, left: Math.max(gutter, Math.min(left, screenWidth - gutter - width)), width });
  });
  const close = () => setSpot(null);
  return <>
    <Pressable ref={button} accessibilityRole="button" accessibilityLabel={`${label}: ${options.find(o => o.value === value)?.label ?? value}`} accessibilityState={{ expanded: !!spot }} onPress={openList} style={size === "small" ? styles.roundFilterSmall : styles.roundFilterLarge}>
      <LiftedBox outline="gold" corner={10} contentStyle={styles.roundFilter}>
        <Text style={[styles.roundFilterText, size === "small" && styles.roundFilterTextSmall]} numberOfLines={1}>{options.find(o => o.value === value)?.label ?? value}</Text>
        <SymbolView name="chevron.down" size={11} tintColor={colors.cream} />
      </LiftedBox>
    </Pressable>
    <Modal visible={!!spot} transparent animationType="fade" onRequestClose={close}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Close ${label}`} onPress={close} style={StyleSheet.absoluteFill} />
      {spot && <View accessibilityLabel={label} style={[styles.dropList, spot]}>
        <ScrollView bounces={false} contentContainerStyle={styles.filterOptions}>
          {options.map((option, i) => <Pressable key={option.value} accessibilityRole="radio" accessibilityState={{ checked: value === option.value }} onPress={() => { onChange(option.value); close(); }} style={[styles.filterOption, i === options.length - 1 && styles.filterOptionLast]}>
            <Text style={[styles.filterOptionText, value === option.value && styles.filterOptionTextOn]} numberOfLines={1}>{option.label}</Text>{value === option.value && <SymbolView name="checkmark" size={13} tintColor={colors.goldBright} />}
          </Pressable>)}
        </ScrollView>
      </View>}
    </Modal>
  </>;
}

/** One round (website ProfileRoundSheet): the scorecard, the Score headline (Score, To Par, Handicap), then stats / to par. */
export function RoundSheet({ round, name, pair, onClose, canChange, onChanged }: { round: ProfileHistoryRound; name: string; pair: { differential: number } | "waiting" | undefined; onClose: () => void;
  /** My own Play round: Edit (hole scores) + Delete at the bottom (owner 2026-12-01). */ canChange: boolean; onChanged: () => void }) {
  // Edit mode: my new strokes per hole (same order as round.holes) and the hole being changed.
  const [draft, setDraft] = useState<number[] | null>(null);
  const [picked, setPicked] = useState(0);
  const [busy, setBusy] = useState<"save" | "delete" | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const holes = draft ? round.holes.map((h, i) => ({ ...h, strokes: draft[i] })) : round.holes;
  const nines = [holes.filter((h) => h.number <= 9), holes.filter((h) => h.number > 9)].filter((n) => n.length);
  const pickedHole = draft ? holes[picked] : null;

  async function change(body: { action: "delete" } | { action: "edit"; strokes: number[] }) {
    setBusy(body.action === "delete" ? "delete" : "save");
    setProblem(null);
    const reply = await apiJson("/api/app/rounds/mine", { method: "POST", body: { ...body, id: round.id } });
    setBusy(null);
    if (!reply.ok) { setProblem(reply.error || "That didn't work. Try again."); return; }
    onChanged();
  }
  const remove = () => Alert.alert("Delete Round?", undefined, [
    { text: "Cancel", style: "cancel" },
    { text: "Delete", style: "destructive", onPress: () => void change({ action: "delete" }) },
  ]);
  const step = (by: number) => setDraft((d) => d && d.map((s, i) => i === picked ? Math.max(1, Math.min(20, s + by)) : s));
  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.sheet} edges={["bottom"]}>
        <View style={styles.sheetTop}>
          <View style={styles.flex}><Text style={styles.sheetTitle}>{name}</Text><Text style={styles.rowSub}>{[courseDisplayName(round.course.name), round.course.place, profileDay(round.datePlayed)].filter(Boolean).join(" · ")}</Text><Text style={styles.rowSub}>{roundOrigin(round)}</Text></View>
        </View>
        <ScrollView contentContainerStyle={styles.sheetBody}>
          {nines.length === 0 ? <Text style={styles.muted}>This round was saved as a total only.</Text> : nines.map((nine, i) => (
            <ScrollView key={i} horizontal showsHorizontalScrollIndicator={false} style={styles.card}>
              <View>
                <Line head="Hole" cells={nine.map((h) => String(h.number))} total={i === 0 && nines.length === 2 ? "OUT" : nines.length === 2 ? "IN" : "TOT"} faint />
                <Line head="Par" cells={nine.map((h) => String(h.par))} total={String(nine.reduce((t, h) => t + h.par, 0))} faint />
                <View style={styles.line}>
                  <Text style={styles.lineHead}>Score</Text>
                  {nine.map((h) => draft ? (
                    <Pressable key={h.number} accessibilityRole="button" accessibilityLabel={`Hole ${h.number}, ${h.strokes}`} accessibilityState={{ selected: holes[picked]?.number === h.number }}
                      onPress={() => setPicked(holes.findIndex((x) => x.number === h.number))}
                      style={[styles.cellBox, holes[picked]?.number === h.number && styles.cellPicked]}><Mark value={h.strokes} par={h.par} /></Pressable>
                  ) : <View key={h.number} style={styles.cellBox}><Mark value={h.strokes} par={h.par} /></View>)}
                  <Text style={[styles.cell, styles.cellTotal]}>{nine.reduce((t, h) => t + h.strokes, 0)}</Text>
                </View>
              </View>
            </ScrollView>
          ))}
          {/* Owner 2026-12-02: one "Score" headline (Score, To Par, Handicap), then the stats / to par slider. */}
          <Snap title="Score" items={[["Score", String(draft ? draft.reduce((t, s) => t + s, 0) : round.total)], ["To Par", roundToPar(holes)], ["Handicap", draft ? "—" : sheetDifferential(round, pair)]]} />
          <RoundSheetSlider holes={holes} />
          {pickedHole && (
            <View style={styles.stepper}>
              <Text style={styles.stepperLabel}>Hole {pickedHole.number} · Par {pickedHole.par}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="One less" onPress={() => step(-1)} style={styles.stepBtn}><Text style={styles.stepText}>−</Text></Pressable>
              <Text style={styles.stepValue}>{pickedHole.strokes}</Text>
              <Pressable accessibilityRole="button" accessibilityLabel="One more" onPress={() => step(1)} style={styles.stepBtn}><Text style={styles.stepText}>+</Text></Pressable>
            </View>
          )}
          {problem && <Text style={styles.problem} accessibilityRole="alert">{problem}</Text>}
          {canChange && (draft ? (
            <View style={styles.changeRow}>
              <Button label="Cancel" variant="secondaryOnDark" style={styles.flex} disabled={busy !== null} onPress={() => { setDraft(null); setProblem(null); }} />
              <Button label="Save" style={styles.flex} loading={busy === "save"} onPress={() => void change({ action: "edit", strokes: draft })} />
            </View>
          ) : (
            <View style={styles.changeRow}>
              {ownerCanEditStrokes(round) && <Button label="Edit" variant="secondaryOnDark" style={styles.flex} disabled={busy !== null} onPress={() => { setDraft(round.holes.map((h) => h.strokes)); setPicked(0); setProblem(null); }} />}
              <Button label="Delete" variant="danger" style={styles.flex} loading={busy === "delete"} onPress={remove} />
            </View>
          ))}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

function Mark({ value, par }: { value: number; par: number }) {
  const mark = scoreMark(value - par);
  const text = <Text style={styles.markText}>{value}</Text>;
  if (mark === "par") return text;
  const round = mark === "birdie" || mark === "eagle";
  const inner = <View style={[styles.mark, round ? styles.circle : styles.square]}>{text}</View>;
  return mark === "eagle" || mark === "double" ? <View style={[styles.markOuter, round ? styles.circleOuter : styles.squareOuter]}>{inner}</View> : inner;
}

function Line({ head, cells, total, faint = false }: { head: string; cells: string[]; total: string; faint?: boolean }) {
  return (
    <View style={styles.line}>
      <Text style={[styles.lineHead, faint && styles.faint]}>{head}</Text>
      {cells.map((c, i) => <Text key={i} style={[styles.cell, faint && styles.faint]}>{c}</Text>)}
      <Text style={[styles.cell, styles.cellTotal, faint && styles.faint]}>{total}</Text>
    </View>
  );
}

function Snap({ title, items }: { title: string; items: [string, string][] }) {
  return (
    <View style={styles.snap}>
      <Text style={styles.snapTitle}>{title}</Text>
      <View style={styles.snapPill}>
        {items.map(([label, value]) => <View key={label} style={styles.snapItem}><Text style={styles.snapLabel}>{label}</Text><Text style={styles.snapValue}>{value}</Text></View>)}
      </View>
    </View>
  );
}

/** Profile → Stats (website ProfileStats, numbers from the shared roundStats). Mine also gets Compare (`compareWith` = start with them). */
export function StatsTab({ profile, compareWith = null, gameMoney = null }: { profile: ProfileModel; compareWith?: string | null; gameMoney?: TrendMoney[] | null }) {
  const rounds = profile.rounds.status === "ok" ? profile.rounds.value : [];
  const [filter, setFilter] = useState<"Overall" | StatsEventKind>("Overall");
  const [selected, setSelected] = useState<StatsEvent | null>(null);
  const [catalog, setCatalog] = useState<{ kind: StatsEventKind; items: StatsCatalogItem[] } | null>(null);
  const [catalogState, setCatalogState] = useState<"loading" | "ready" | "error">("loading");
  useFocusEffect(useCallback(() => {
    if (filter === "Overall" || !profile.isOwner) return;
    let active = true;
    setCatalogState("loading");
    const load = async () => {
      let items: StatsCatalogItem[] | null = null;
      if (filter === "Trips") {
        const result = await apiJson<{ trips?: GolfTripSummary[] }>("/api/golf-trips");
        if (result.ok && Array.isArray(result.body.trips)) items = result.body.trips.map(t => ({ key: `trip:${t.id}`, name: t.name, date: t.startDate, endDate: t.endDate }));
      } else if (filter === "Leagues") {
        const result = await apiJson<{ leagues?: MyLeague[] }>("/api/leagues");
        if (result.ok && Array.isArray(result.body.leagues)) items = result.body.leagues.map(l => ({ key: `league:${l.id}`, name: l.name, date: l.date }));
      } else {
        type History = { signedIn: boolean; ok?: boolean; tournaments?: PastTournament[] };
        const [home, playing, editions] = await Promise.all([apiGet<{ past: History; codeTournaments: MyCodeTournament[] }>("/api/app/tourneys?view=join"), apiGet<History>("/api/app/tourneys?view=mine"), apiJson<{ editions?: { id: string; year: number; slug: string }[] }>("/api/app/profile/stats-editions")]);
        if (home.ok && playing.ok && editions.ok && home.data.past.ok && playing.data.ok && Array.isArray(home.data.codeTournaments) && Array.isArray(editions.body.editions)) {
          const coded = home.data.codeTournaments.map(t => ({ key: `tourney:${t.id}`, name: t.name, date: t.firstDate, endDate: t.lastDate }));
          const history = [...(home.data.past.tournaments ?? []), ...(playing.data.tournaments ?? [])].map(t => {
            const slug = /^\/(?:play|t)\/([^/]+)\//.exec(t.href)?.[1];
            const edition = editions.body.editions!.find(e => encodeURIComponent(e.slug) === slug && e.year === t.year);
            return { key: t.statsSourceKey ?? (edition ? `tournament:${edition.id}` : `edition:${t.href}`), name: t.name, date: t.startDate, endDate: t.endDate, year: t.year };
          });
          items = [...coded, ...new Map(history.map(t => [t.key, t])).values()];
        }
      }
      if (!active) return;
      if (items) { setCatalog({ kind: filter, items }); setSelected(current => current && !items!.some(item => item.key === current.key) ? null : current); setCatalogState("ready"); }
      else setCatalogState("error");
    };
    void load();
    const timer = setInterval(() => void load(), 60_000); // docs/architecture/scaling.md
    return () => { active = false; clearInterval(timer); };
  }, [filter, profile.isOwner]));
  const events = useMemo(() => filter === "Overall" || !profile.isOwner ? [] : catalog?.kind === filter ? catalogStatsEvents(catalog.items, rounds, filter) : [], [rounds, filter, profile.isOwner, catalog]);
  return <View style={styles.stats}>
    <View style={styles.statsFilters} accessibilityRole="tablist" accessibilityLabel="Stats category">
      {(["Overall", "Trips", "Tourneys", "Leagues"] as const).map(item => <Pressable key={item} accessibilityRole="tab" accessibilityState={{ selected: filter === item }} onPress={() => setFilter(item)} style={styles.statsFilter}><LiftedBox outline="gold" corner={10} contentStyle={styles.statsFilterInside}><Text style={[styles.statsFilterText, filter === item && styles.statsFilterTextOn]}>{item}</Text></LiftedBox></Pressable>)}
    </View>
    {profile.rounds.status === "unavailable" && filter === "Overall" ? <Text style={styles.muted}>Couldn't load rounds. Try again.</Text>
      : profile.rounds.status === "hidden" ? <Text style={styles.muted}>These rounds are private.</Text>
      : filter === "Overall" ? <StatsContent profile={profile} rounds={rounds} compareWith={compareWith} gameMoney={gameMoney} />
      : !profile.isOwner ? <Text style={styles.statsEmpty}>Event lists are available on your own profile.</Text>
      : profile.isOwner && (catalogState === "loading" || catalog?.kind !== filter) && catalogState !== "error" ? <Text style={styles.statsEmpty}>Loading…</Text>
      : profile.isOwner && catalogState === "error" ? <Text style={styles.statsEmpty}>Couldn't load events. Open this tab again to retry.</Text>
      : events.length ? <View style={styles.statsEvents}>{events.map((event, index) => <View key={event.key}>
        {(index === 0 || (event.year ?? event.latest.slice(0, 4)) !== (events[index - 1].year ?? events[index - 1].latest.slice(0, 4))) && <Text style={styles.statsYear}>{event.year ?? (/^\d{4}/.test(event.latest) ? event.latest.slice(0, 4) : "Date TBD")}</Text>}
        <Pressable accessibilityRole="button" accessibilityLabel={`View ${event.name} stats`} onPress={() => setSelected(event)}><GoldBox outline="none" corner={8} style={styles.statsEvent}><Text style={styles.statsEventName}>{event.name}</Text><Text style={styles.statsEventDate}>{event.latest ? profileDay(event.latest) : "Date TBD"}</Text></GoldBox></Pressable>
      </View>)}</View> : <Text style={styles.statsEmpty}>None yet.</Text>}
    <Modal visible={selected !== null} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setSelected(null)}>
      <SafeAreaView style={styles.statsDetailPage}>
        <View style={styles.statsDetailHeader}><Pressable accessibilityRole="button" accessibilityLabel="Back to stats" onPress={() => setSelected(null)}><Text style={styles.statsDetailBack}>‹ Back</Text></Pressable><Text style={styles.statsDetailTitle} numberOfLines={1}>{selected?.name}</Text><View style={{ width: 55 }} /></View>
        <ScrollView contentContainerStyle={styles.statsDetailContent}>{selected && <StatsContent profile={profile} rounds={selected.rounds} event />}</ScrollView>
      </SafeAreaView>
    </Modal>
  </View>;
}

function StatsContent({ profile, rounds, compareWith = null, gameMoney = null, event = false }: { profile: ProfileModel; rounds: ProfileHistoryRound[]; compareWith?: string | null; gameMoney?: TrendMoney[] | null; event?: boolean }) {
  const stats = useMemo(() => { try { return roundStats(rounds); } catch { return null; } }, [rounds]);
  if (!stats) return <GoldBox outline="none" style={styles.darkSection}><Text style={styles.muted}>{event && profile.rounds.status === "unavailable" ? "Couldn't load recorded rounds. Try again." : event ? "No recorded rounds yet." : profile.isOwner ? "Stats will show here once you finish rounds." : "No stats to show yet."}</Text></GoldBox>;
  const holeStats = stats.putting || stats.driving || stats.approach || stats.scrambling;
  return (
    <View style={styles.stats}>
      <GoldBox outline="none" style={styles.darkSection}>
        <StatRow items={event ? [["Rounds", String(stats.rounds)], ["Scoring Avg.", stats.average18 === null ? "—" : stats.average18.toFixed(1)], ["Low Score", stats.best18 ? String(stats.best18.total) : "—"]] : [["Handicap", signedHandicap(stats.handicapIndex)], ["Scoring Avg.", stats.average18 === null ? "—" : stats.average18.toFixed(1)], ["Low Score", stats.best18 ? String(stats.best18.total) : "—"]]} />
        <View style={styles.divider} />
        <StatRow items={([3, 4, 5] as const).map((par) => { const p = stats.byPar.find((e) => e.par === par); return [`Par ${par}s`, p ? p.average.toFixed(2) : "—"] as [string, string]; })} />
      </GoldBox>
      {/* Trends (owner 2026-11-30): a line per stat over the last 5 / 10 / 20 / all rounds; P&L only on my own profile. */}
      <TrendCard rounds={rounds} gameMoney={profile.isOwner && gameMoney?.length ? gameMoney : null} />
      {profile.isOwner && !event && <Compare mine={stats} initial={compareWith} />}
      {holeStats && (
        <GoldBox outline="none" style={styles.whiteCard}>
          <Text style={styles.cardHeading}>TEE TO GREEN</Text>
          {stats.driving && <Meter label="Fairways hit" value={stats.driving.fairwayPct} note={`${stats.driving.missLeftPct !== null ? `Misses left ${stats.driving.missLeftPct}% · right ${stats.driving.missRightPct}% · ` : ""}${stats.driving.holes} drives`} />}
          {stats.approach && <Meter label="Greens in regulation" value={stats.approach.girPct} note={`${stats.approach.holes} holes`} />}
          {stats.scrambling && <Meter label="Scrambling" value={stats.scrambling.pct} note={`Par or better after missing the green · ${stats.scrambling.chances} chances`} />}
          {stats.putting && (
            <View style={styles.putting}>
              {[["Putts / round", String(stats.putting.perRound)], ["1-putts", `${stats.putting.onePuttPct}%`], ["3-putts", `${stats.putting.threePuttPct}%`]].map(([l, v]) => (
                <View key={l} style={styles.puttItem}><Text style={styles.puttLabel}>{l}</Text><Text style={styles.puttValue}>{v}</Text></View>
              ))}
            </View>
          )}
        </GoldBox>
      )}
      {stats.courses.length > 0 && (
        <GoldBox outline="none" style={styles.whiteCard}>
          <Text style={styles.cardHeading}>MOST PLAYED</Text>
          {stats.courses.map((c) => (
            <View key={c.name} style={styles.courseRow}>
              <Text style={styles.courseName} numberOfLines={1}>{courseDisplayName(c.name)}</Text>
              <Text style={styles.courseSub}>{roundsLabel(c.rounds)}{c.best !== null ? ` · best ${c.best}` : ""}</Text>
            </View>
          ))}
        </GoldBox>
      )}
    </View>
  );
}

function StatRow({ items }: { items: [string, string][] }) {
  return (
    <View style={styles.statRow}>
      {items.map(([label, value]) => <View key={label} style={styles.statItem}><Text style={styles.statLabel}>{label}</Text><Text style={styles.statValue}>{value}</Text></View>)}
    </View>
  );
}

function Meter({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <View style={styles.meter} accessibilityLabel={`${label} ${value}%`}>
      <View style={styles.meterHead}><Text style={styles.meterLabel}>{label}</Text><Text style={styles.meterValue}>{value}%</Text></View>
      <View style={styles.meterTrack}><View style={[styles.meterFill, { width: `${Math.max(0, Math.min(100, value))}%` }]} /></View>
      <Text style={styles.meterNote}>{note}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  darkSection: { paddingHorizontal: gutter, paddingVertical: 18 },
  heading: { fontFamily: fonts.capsSemibold, fontSize: 13, letterSpacing: 1, color: colors.avatarGold },
  roundList: { gap: 10 },
  // Last 20 + Overall split the left side evenly, Courses fixed on the right, all 38 tall with the match-card lift + thin gold line; 16px from the screen edges (owner 2026-12-10).
  roundFilters: { flexDirection: "row", alignItems: "center", gap: 6, marginHorizontal: gutter },
  roundFilterGroup: { flex: 1, flexDirection: "row", alignItems: "center", gap: 6 },
  roundFilterSmall: { flex: 1, minWidth: 0 },
  roundFilterLarge: { width: 170 },
  roundFilterTextSmall: { fontSize: 11 },
  roundFilter: { backgroundColor: colors.maroon500, minHeight: 38, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 3, paddingHorizontal: 5 },
  roundFilterText: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 12, color: colors.cream },
  dropList: { position: "absolute", maxHeight: 280, borderRadius: 10, backgroundColor: colors.maroon900, overflow: "hidden" },
  filterOptions: { paddingHorizontal: 12 },
  filterOption: { minHeight: 40, flexDirection: "row", alignItems: "center", gap: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.wizardLine },
  filterOptionLast: { borderBottomWidth: 0 },
  filterOptionText: { flex: 1, fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  filterOptionTextOn: { color: colors.goldBright },
  roundCard: { paddingHorizontal: gutter, paddingVertical: 12, flexDirection: "row", gap: 12, alignItems: "center" },
  roundPills: { flexDirection: "row", gap: 8 },
  roundPill: { flex: 1, minHeight: 36, alignItems: "center", justifyContent: "center", borderRadius: 10, backgroundColor: "rgba(251,248,241,0.12)" },
  roundPillText: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  headingGap: { marginTop: 28 },
  muted: { marginTop: 8, fontFamily: fonts.regular, fontSize: 15, color: "rgba(251,248,241,0.7)" },
  row: { paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(251,248,241,0.1)" },
  roundRow: { flexDirection: "row", gap: 12, alignItems: "flex-start" },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream, flexShrink: 1 },
  rowSub: { marginTop: 2, fontFamily: fonts.regular, fontSize: 14, color: "rgba(251,248,241,0.7)" },
  roundTitle: { flexDirection: "row", alignItems: "center", gap: 8 },
  letter: { width: 20, height: 20, borderRadius: 10, borderWidth: 1, borderColor: "rgba(201,168,110,0.6)", alignItems: "center", justifyContent: "center" },
  letterText: { fontFamily: fonts.capsBold, fontSize: 11, color: colors.avatarGold },
  score: { alignItems: "flex-end" },
  scoreText: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  scoreSub: { fontFamily: fonts.regular, fontSize: 12, color: "rgba(251,248,241,0.55)" },
  sheet: { flex: 1, backgroundColor: colors.maroon900 },
  sheetTop: { flexDirection: "row", alignItems: "center", gap: 10, padding: gutter },
  sheetTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  sheetBody: { paddingHorizontal: gutter, paddingBottom: 40, gap: 12 },
  card: { borderRadius: radius.control, borderWidth: 1, borderColor: "rgba(251,248,241,0.15)" },
  line: { flexDirection: "row", alignItems: "center", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(251,248,241,0.12)" },
  lineHead: { width: 52, paddingVertical: 8, paddingLeft: 8, fontFamily: fonts.semibold, fontSize: 12, color: colors.white },
  cell: { width: 30, paddingVertical: 8, textAlign: "center", fontFamily: fonts.regular, fontSize: 12, color: colors.white },
  cellBox: { width: 30, height: 32, alignItems: "center", justifyContent: "center" },
  cellTotal: { width: 40, fontFamily: fonts.bold },
  faint: { opacity: 0.6 },
  markText: { fontFamily: fonts.semibold, fontSize: 12, color: colors.white },
  mark: { width: 22, height: 22, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: colors.white },
  circle: { borderRadius: 11 },
  square: { borderRadius: 2 },
  markOuter: { padding: 1.5, borderWidth: 1, borderColor: colors.white },
  circleOuter: { borderRadius: 14 },
  squareOuter: { borderRadius: 3 },
  cellPicked: { borderRadius: 6, backgroundColor: "rgba(201,168,110,0.35)" },
  stepper: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: radius.control, borderWidth: 1, borderColor: "rgba(251,248,241,0.15)" },
  stepperLabel: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  stepBtn: { width: 44, height: 44, borderRadius: 10, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(251,248,241,0.12)" },
  stepText: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  stepValue: { minWidth: 28, textAlign: "center", fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  problem: { fontFamily: fonts.regular, fontSize: 14, color: colors.error },
  changeRow: { flexDirection: "row", gap: 10, marginTop: 8 },
  snap: { flex: 1, gap: 6 },
  snapTitle: { fontFamily: fonts.semibold, fontSize: 14, color: colors.avatarGold },
  snapPill: { flexDirection: "row", borderRadius: radius.control, borderWidth: 1, borderColor: "rgba(251,248,241,0.15)" },
  snapItem: { flex: 1, alignItems: "center", paddingVertical: 10 },
  snapLabel: { fontFamily: fonts.regular, fontSize: 12, color: "rgba(251,248,241,0.7)" },
  snapValue: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
  stats: { gap: 12 },
  statsFilters: { flexDirection: "row", gap: 6, marginHorizontal: gutter },
  // Same lifted box + thin gold line as the Rounds tab filters; the picked one = gold text (owner 2026-12-10).
  statsFilter: { flex: 1 },
  statsFilterInside: { minHeight: 38, alignItems: "center", justifyContent: "center" },
  statsFilterText: { fontFamily: fonts.capsBold, fontSize: 12, color: "rgba(251,248,241,0.6)" },
  statsFilterTextOn: { color: colors.avatarGold },
  statsEvents: { marginHorizontal: gutter, gap: 10 },
  statsYear: { fontFamily: fonts.bold, fontSize: 18, color: colors.cream, marginTop: 10, marginBottom: 8 },
  statsEvent: { paddingHorizontal: 14, paddingVertical: 14, gap: 4 },
  statsEventName: { fontFamily: fonts.bold, fontSize: 17, color: colors.cream },
  statsEventDate: { fontFamily: fonts.regular, fontSize: 13, color: colors.boardInk },
  statsEmpty: { marginHorizontal: gutter, fontFamily: fonts.regular, fontSize: 14, color: colors.boardInk },
  statsDetailPage: { flex: 1, backgroundColor: colors.maroon900 },
  statsDetailHeader: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: gutter, minHeight: 48, gap: 8 },
  statsDetailBack: { fontFamily: fonts.bold, fontSize: 16, color: colors.avatarGold },
  statsDetailTitle: { flex: 1, textAlign: "center", fontFamily: fonts.bold, fontSize: 19, color: colors.cream },
  statsDetailContent: { padding: gutter, paddingBottom: 40 },
  divider: { height: StyleSheet.hairlineWidth, backgroundColor: "rgba(251,248,241,0.15)" },
  statRow: { flexDirection: "row", paddingVertical: 12 },
  statItem: { flex: 1, alignItems: "center", gap: 4 },
  statLabel: { fontFamily: fonts.regular, fontSize: 12, color: "rgba(251,248,241,0.7)" },
  statValue: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  whiteCard: { gap: 12, padding: gutter },
  cardHeading: { fontFamily: fonts.capsSemibold, fontSize: 12, letterSpacing: 1.4, color: colors.avatarGold },
  meter: { gap: 4 },
  meterHead: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  meterLabel: { fontFamily: fonts.semibold, fontSize: 14, color: colors.cream },
  meterValue: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  meterTrack: { height: 10, borderRadius: 5, overflow: "hidden", backgroundColor: "rgba(251,248,241,0.12)" },
  meterFill: { height: "100%", borderRadius: 5, backgroundColor: colors.avatarGold },
  meterNote: { fontFamily: fonts.regular, fontSize: 12, color: "rgba(251,248,241,0.6)" },
  putting: { flexDirection: "row", paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(251,248,241,0.12)" },
  puttItem: { flex: 1, alignItems: "center" },
  puttLabel: { fontFamily: fonts.regular, fontSize: 12, color: "rgba(251,248,241,0.7)" },
  puttValue: { fontFamily: fonts.bold, fontSize: 20, color: colors.cream },
  courseRow: { flexDirection: "row", justifyContent: "space-between", gap: 12, paddingVertical: 8, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: "rgba(251,248,241,0.12)" },
  courseName: { flex: 1, fontFamily: fonts.semibold, fontSize: 15, color: colors.cream },
  courseSub: { fontFamily: fonts.regular, fontSize: 14, color: "rgba(251,248,241,0.7)" },
});
