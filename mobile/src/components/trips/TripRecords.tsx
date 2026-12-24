import { useCallback, useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type ScrollView as NativeScrollView } from "react-native";
import { Text } from "~/components/Text.tsx";
import { SymbolView } from "expo-symbols";
import { AppModal as Modal } from "~/components/AppModal.tsx";
import { BackButton } from "~/components/BackButton.tsx";
import { ScoreMark } from "~/components/round/Leaderboard.tsx";
import { FullScreenPage } from "~/components/FullScreenPage.tsx";
import { ScrollView } from "~/components/ScrollView.tsx";
import { StateSlot } from "~/components/StateSlot.tsx";
import { GlassBacking, useGlass } from "~/components/Glass.tsx";
import { groupRecords, holderLines, placeLabels, type HolderLine, type ShownLine } from "@/lib/platform/tripRecords/groups";
import { Avatar } from "~/components/Avatar.tsx";
import { Scorecard } from "./TripPlayerCard.tsx";
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { SECTIONS, toParText, type RecordRow, type TripRecord } from "@/lib/platform/tripRecords/records";
import { holders, whoName, type ProofCard, type ProofMatch, type RecordsReply, type RecordsView } from "@/lib/platform/tripRecords/view";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts, gutter, maroonMastersColors, minTap, withAlpha, radius } from "~/lib/theme.ts";
import { TripModContext, useMaroonMastersMod, useTripColors } from "~/lib/tripModContext.ts";

/**
 * Trip Archive → a trip folder → Records (project_specs.md "Trip Records in the Trip Archive", owner 2026-12-20): that
 * folder's own records (folders never mix), all time or one year, a tab per kind; a record opens its top 10 and the scorecards that prove it; a name opens that player.
 * Everything shown is worked out by the server from the cards; nothing is calculated here.
 */
export function TripRecords({ visible, seriesKey, onClose }: { visible: boolean; /** The trip folder these records belong to. */ seriesKey: string; onClose: () => void }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="fullScreen" onRequestClose={onClose}>
      {visible && <RecordsLoader seriesKey={seriesKey} onClose={onClose} />}
    </Modal>
  );
}

function RecordsLoader({ seriesKey, onClose }: { seriesKey: string; onClose: () => void }) {
  const [year, setYear] = useState<number | null>(null);
  const [replies, setReplies] = useState<Record<string, RecordsReply>>({});
  const [failed, setFailed] = useState(false);
  const [tries, setTries] = useState(0);
  const slot = String(year), reply = replies[slot];
  useEffect(() => {
    if (replies[slot]) return;
    const stop = new AbortController();
    setFailed(false);
    void apiJson<RecordsReply>(`/api/app/golf-trips/records?series=${encodeURIComponent(seriesKey)}${year ? `&year=${year}` : ""}`, { signal: stop.signal }).then((r) => {
      if (stop.signal.aborted) return;
      if (r.ok && r.body.key === seriesKey) setReplies((old) => ({ ...old, [slot]: r.body })); else setFailed(true);
    });
    return () => stop.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- one load per choice (or Try again)
  }, [slot, tries]);
  const folder = Object.values(replies)[0]?.series.find((x) => x.key === seriesKey) ?? null;
  return <RecordsPage reply={reply ?? null} folder={folder} year={year} failed={failed} onRetry={() => setTries((n) => n + 1)} onYear={setYear} onClose={onClose} />;
}

type Page = { record: string } | { player: string };

export function RecordsPage({ reply, folder, year, failed, onRetry, onYear, onClose }: {
  reply: RecordsReply | null; folder: RecordsReply["series"][number] | null; year: number | null; failed: boolean;
  onRetry: () => void; onYear: (year: number | null) => void; onClose: () => void;
}) {
  const [pages, setPages] = useState<Page[]>([]);
  const [kind, setKind] = useState<string>(SECTIONS[0]);
  const view = reply?.view ?? null, page = pages[pages.length - 1];
  const go = useCallback((next: Page) => setPages((p) => [...p, next]), []);
  const back = () => pages.length ? setPages((p) => p.slice(0, -1)) : onClose();
  const kinds = SECTIONS.filter((name) => view?.records.some((r) => r.section === name));
  const record = page && "record" in page ? view?.records.find((r) => r.id === page.record) : undefined;
  const title = !page ? folder?.name ?? "Records" : "record" in page ? record?.name ?? "Record" : view ? whoName(view, page.player) : "";
  // Maroon Masters mod (owner 2026-12-23): inside the trip it's known at once; from the Trip Archive the reply says so.
  const maroon = useMaroonMastersMod() || reply?.mod === "maroon-masters";

  return (
    <TripModContext.Provider value={maroon}>
    {/* paddingBottom 0 (owner 2026-12-24): the lists scroll right to the bottom of the screen; their own bottom space clears the home bar. */}
    <FullScreenPage style={[styles.page, { paddingBottom: 0 }, maroon && { backgroundColor: maroonMastersColors.page }]}>
      <View style={styles.top}>
        <BackButton onPress={back} />
        <View pointerEvents="none" style={styles.titleBox}>
          <Text accessibilityRole="header" style={styles.title} numberOfLines={2} adjustsFontSizeToFit minimumFontScale={0.75}>{title}</Text>
          {(!page || year !== null) && <Text style={styles.subtitle}>{page ? year : "Records"}</Text>}
        </View>
      </View>

      {/* Kept mounted under a record, so Back lands where you left the list. */}
      <View style={[styles.fill, page && styles.hidden]}>
        {!!folder && folder.years.length > 1 && <Tabs items={[{ id: "", label: "All Time" }, ...folder.years.map((y) => ({ id: String(y), label: String(y) }))]} on={year === null ? "" : String(year)} onPick={(id) => onYear(id ? Number(id) : null)} />}
        {!view ? (
          <StateSlot height={240} tone="dark" state={reply ? { kind: "empty", message: "No records yet" } : failed ? { kind: "error", message: "Couldn't load records", onRetry } : { kind: "loading" }} />
        ) : (
          <>
            <Tabs items={kinds.map((name) => ({ id: name, label: name }))} on={kind} onPick={setKind} />
            {/* Similar records share a glass box (owner 2026-12-23, lib/platform/tripRecords/groups.ts). */}
            <ScrollView key={kind} contentContainerStyle={styles.list}>
              {groupRecords(kind, view.records).map((g) => (
                <Box key={g.title} title={g.title}>
                  {g.lines.map((l, i) => <PairLine key={l.left.id} view={view} line={l} allTime={year === null} last={i === g.lines.length - 1} onRecord={(id) => go({ record: id })} />)}
                </Box>
              ))}
            </ScrollView>
          </>
        )}
      </View>

      {view && record && <RecordDetail key={`${pages.length}${record.id}`} view={view} record={record} allTime={year === null} onPlayer={(who) => go({ player: who })} />}
      {view && page && "player" in page && <PlayerDetail key={`${pages.length}${page.player}`} view={view} who={page.player} allTime={year === null} onRecord={(id) => go({ record: id })} />}
    </FullScreenPage>
    </TripModContext.Provider>
  );
}

function Tabs({ items, on, onPick }: { items: { id: string; label: string }[]; on: string; onPick: (id: string) => void }) {
  const list = useRef<ComponentRef<typeof NativeScrollView>>(null), at = useRef<Record<string, number>>({});
  const pick = (id: string) => { onPick(id); list.current?.scrollTo({ x: Math.max((at.current[id] ?? 0) - 90, 0), animated: true }); };
  return (
    <ScrollView ref={list} horizontal showsHorizontalScrollIndicator={false} style={styles.tabs} contentContainerStyle={styles.tabsRow}>
      {items.map((t) => (
        <Pressable key={t.id} accessibilityRole="tab" accessibilityState={{ selected: t.id === on }} onLayout={(e) => { at.current[t.id] = e.nativeEvent.layout.x; }} onPress={() => pick(t.id)} style={styles.tab}>
          <Text style={[styles.tabText, t.id === on && styles.tabTextOn]}>{t.label}</Text>
          {t.id === on && <View style={styles.tabLine} />}
        </Pressable>
      ))}
    </ScrollView>
  );
}

/** What a record's scorecard shows: a scoring record the full card with circles and squares; a stat only the hole and its number. */
type CardKind = "score" | "stat" | "putts";
const cardKind = (record: TripRecord): CardKind =>
  record.section === "Putting" || /^streak\.(no3Putt|onePutts|threePutts)|^feat\.(putts25|cleanTrip)$/.test(record.id) ? "putts"
    : record.id !== "tee.grinder" && (record.section === "Tee and Greens" || /^streak\.(fairways|greens)|^feat\.(allGreens|allFairways)$/.test(record.id)) ? "stat" : "score";

const tripOf = (view: RecordsView, id?: string) => view.trips.find((t) => t.id === id);
const spot = (holes?: number[]) => !holes?.length ? null : holes.length === 1 ? `Hole ${holes[0]}` : null;
/** Who a row belongs to: a player, a pair, two rivals, or (for a hole, course or day) the place itself. */
function rowName(view: RecordsView, record: TripRecord, row: RecordRow): string {
  if (row.who.length) return row.who.map((w) => whoName(view, w)).join(record.id.startsWith("rival.") ? " vs. " : " & ");
  return [row.course && courseDisplayName(row.course), spot(row.holes) ?? (row.holes?.length ? `Holes ${row.holes[0]} to ${row.holes[row.holes.length - 1]}` : null)].filter(Boolean).join(", ");
}
function rowPlace(view: RecordsView, row: RecordRow, allTime: boolean): string {
  const trip = tripOf(view, row.trip);
  return [allTime && trip ? String(trip.year) : null, row.round ? `Round ${row.round}` : null, row.who.length && row.course ? courseDisplayName(row.course) : null, row.who.length ? spot(row.holes) : null].filter(Boolean).join(", ");
}

/** A glass box of similar records with its small gold title. */
function Box({ title, children }: { title: string; children: ReactNode }) {
  const glass = useGlass();
  return (
    <View style={[styles.box, glass && styles.boxGlass]}>
      <GlassBacking radius={radius.card} />
      <Text accessibilityRole="header" style={styles.boxTitle}>{title}</Text>
      {children}
    </View>
  );
}

/**
 * One line of a box (owner 2026-12-23): a record and its opposite side by side, the good one on the left, split by a thin
 * line. Both halves take the taller one's height, so nothing shifts. A record with no opposite takes the full width.
 */
function PairLine({ view, line, allTime, last, onRecord }: { view: RecordsView; line: ShownLine; allTime: boolean; last?: boolean; onRecord: (id: string) => void }) {
  return (
    <View style={[styles.pair, last && styles.rowLast]}>
      <RecordHalf view={view} record={line.left} allTime={allTime} wide={!line.right} onPress={() => onRecord(line.left.id)} />
      {line.right && <>
        <View style={styles.divider} />
        <RecordHalf view={view} record={line.right} allTime={allTime} onPress={() => onRecord(line.right!.id)} />
      </>}
    </View>
  );
}

/**
 * One record read like a leaderboard: its name and number on one line ("Lowest Round 66"); under it who holds it, one per
 * line, name on the left and the year on the right (up to 3; 4 or more as "# Tied"; NEW for the live trip).
 */
function RecordHalf({ view, record, allTime, wide, onPress }: { view: RecordsView; record: TripRecord; allTime: boolean; wide?: boolean; onPress: () => void }) {
  const held = holders(record), first = held[0];
  const value = !first ? "Unclaimed" : record.each ? `${record.total}` : record.feat && record.total > 1 ? `${record.total} Times` : first.text;
  const of = (r: RecordRow) => ({ name: rowName(view, record, r), year: tripOf(view, r.trip)?.year ?? null, live: !!tripOf(view, r.trip)?.live });
  const lines: HolderLine[] = !first || record.each ? []
    : record.feat && record.total > 1 ? holderLines([of(first)], { tied: 1, shown: 1, allTime }).map((l) => ({ ...l, name: `First: ${l.name}` }))
    : holderLines(held.map(of), { tied: record.tied, shown: record.rows.length, allTime });
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[record.name, value, ...lines.map((l) => [l.name, l.isNew ? "New" : l.when].filter(Boolean).join(" "))].join(", ")}
      disabled={!first} onPress={onPress} style={({ pressed }) => [styles.half, wide && styles.halfWide, pressed && styles.pressed]}>
      <View style={styles.halfTop}>
        <Text style={[styles.halfName, wide && styles.halfNameWide]} numberOfLines={2}>{record.name}</Text>
        <Text style={first ? [styles.halfValue, wide && styles.halfValueWide] : styles.unclaimed}>{value}</Text>
      </View>
      {lines.map((l) => (
        <View key={l.name} style={styles.holderLine}>
          <Text style={styles.holderName} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85}>{l.name}</Text>
          {l.isNew ? <Text style={styles.isNew}>NEW</Text> : l.when ? <Text style={styles.holderYear} numberOfLines={1}>{l.when}</Text> : null}
        </View>
      ))}
    </Pressable>
  );
}

/**
 * A record's page reads like the Golf tab's Indi leaderboard (owner 2026-12-24): POS · PLAYER · RECORD, best first, ties
 * share the place ("T2"). Tap a row and our scorecard drops down under it with the record's holes outlined in gold.
 */
function RecordDetail({ view, record, allTime, onPlayer }: { view: RecordsView; record: TripRecord; allTime: boolean; onPlayer: (who: string) => void }) {
  const trip = useTripColors();
  const [open, setOpen] = useState<number | null>(null);
  const places = record.each || record.feat ? null : placeLabels(record.rows);
  return (
    <ScrollView contentContainerStyle={styles.board}>
      <View style={styles.lbHead} accessibilityElementsHidden>
        {places && <Text style={[styles.lbCol, styles.lbPos]}>POS</Text>}
        <Text style={[styles.lbCol, styles.lbPlayer]}>{record.each ? "COURSE" : "PLAYER"}</Text>
        <Text style={[styles.lbCol, styles.lbRecord]}>RECORD</Text>
      </View>
      {record.rows.map((row, i) => {
        const where = rowPlace(view, row, allTime), shown = open === i, name = rowName(view, record, row);
        const person = row.who.length === 1 && !row.who[0].startsWith("team:") ? row.who[0] : null;
        return (
          <View key={i} style={styles.lbItem}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: shown }} accessibilityLabel={[places && `Place ${places[i]}`, name, where, row.text].filter(Boolean).join(", ")}
              onPress={() => setOpen(shown ? null : i)} style={({ pressed }) => [styles.lbRow, pressed && styles.pressed]}>
              {places && <View style={styles.lbRankChip}><Text style={[styles.lbRank, { color: trip.page }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8}>{places[i]}</Text></View>}
              <View style={styles.lbWho}>
                {person ? <Avatar name={whoName(view, person)} size={30} /> : <View style={styles.lbNoPhoto} />}
                <View style={styles.rowText}>
                  <Text style={styles.lbName} numberOfLines={1}>{name}</Text>
                  {tripOf(view, row.trip)?.live ? <Text style={styles.isNew}>NEW</Text> : !!where && <Text style={styles.lbSub} numberOfLines={1}>{where}</Text>}
                </View>
              </View>
              <Text style={styles.lbValue} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{row.text}</Text>
            </Pressable>
            {shown && <Proof view={view} row={row} kind={cardKind(record)} onPlayer={onPlayer} />}
          </View>
        );
      })}
      {(record.feat || record.tied > record.rows.length) && record.total > record.rows.length && <Text style={styles.more}>{(record.feat ? record.total : record.tied) - record.rows.length} More</Text>}
    </ScrollView>
  );
}

function Proof({ view, row, kind, onPlayer }: { view: RecordsView; row: RecordRow; kind: CardKind; onPlayer: (who: string) => void }) {
  const cards = (row.cards ?? []).flatMap((id) => view.cards[id] ? [view.cards[id]] : []);
  const matches = [...(row.match ? [row.match] : []), ...(row.matches ?? [])].flatMap((id) => view.matches[id] ? [view.matches[id]] : []);
  const people = row.who.filter((w) => !w.startsWith("team:"));
  if (!row.parts?.length && !cards.length && !matches.length && !people.length) return null;
  return (
    <View style={styles.drop}>
      {row.parts?.map((p) => <Line key={p.trip} left={String(tripOf(view, p.trip)?.year ?? "")} right={p.text} />)}
      {row.span ? (["Started", "Ended"] as const).map((label, i) => <Line key={label} left={label} right={`Round ${row.span![i].round}, Hole ${row.span![i].hole}`} />)
        : cards.length <= 2 ? cards.map((c, i) => <RecordCard key={i} view={view} card={c} kind={kind} lit={row.holes} named={cards.length > 1 || row.who.length !== 1} />)
        : cards.map((c, i) => {
          // One hole, many rounds (Hardest Hole): each score on it with its circle or square.
          const hole = kind === "score" && row.holes?.length === 1 ? c.holes.find((h) => h[0] === row.holes![0]) : undefined;
          return <Line key={i} left={cardName(view, c, row.who.length !== 1)} right={hole && hole[1] !== null && hole[2] !== null ? <Mark strokes={hole[2]} par={hole[1]} /> : cardScore(c, kind, row.holes)} />;
        })}
      {matches.map((m, i) => <MatchLine key={i} view={view} match={m} />)}
      {people.map((who) => (
        <Pressable key={who} accessibilityRole="button" accessibilityLabel={`${whoName(view, who)} page`} onPress={() => onPlayer(who)} style={({ pressed }) => [styles.person, pressed && styles.pressed]}>
          <Text style={styles.personName}>{whoName(view, who)}</Text>
          <SymbolView name="chevron.right" size={13} tintColor={colors.goldBright} />
        </Pressable>
      ))}
    </View>
  );
}

const cardName = (view: RecordsView, c: ProofCard, withWho: boolean) => `${withWho ? `${whoName(view, c.who)}, ` : ""}${tripOf(view, c.trip)?.year ?? ""} Round ${c.round}`;
const total = (c: ProofCard, at: 1 | 2 | 3) => c.holes.every((h) => h[at] !== null) ? c.holes.reduce((a, h) => a + h[at]!, 0) : null;
/** One hole counted: the number on it. Else the round's total. */
function cardScore(c: ProofCard, kind: CardKind, lit?: number[]): string {
  const at = kind === "putts" ? 3 : 2;
  if (lit?.length === 1) return String(c.holes.find((h) => h[0] === lit[0])?.[at] ?? "–");
  const count = total(c, at), par = total(c, 1);
  return count === null ? "–" : kind === "putts" ? `${count} Putts` : kind === "stat" || par === null ? String(count) : `${count} (${toParText(count - par)})`;
}

function Line({ left, right }: { left: string; right: ReactNode }) {
  return <View style={styles.line}><Text style={styles.lineLeft}>{left}</Text>{typeof right === "string" ? <Text style={styles.lineRight}>{right}</Text> : right}</View>;
}

/** A record's round on our scorecard (the player sheet's, owner 2026-12-24): the holes that set it outlined in gold. */
function RecordCard({ view, card, kind, lit, named }: { view: RecordsView; card: ProofCard; kind: CardKind; lit?: number[]; named: boolean }) {
  const at = (i: 1 | 2 | 3) => Array.from({ length: 18 }, (_, n) => card.holes.find((h) => h[0] === n + 1)?.[i] ?? null);
  return (
    <View style={styles.grid}>
      <Line left={named ? cardName(view, card, true) : "Total"} right={cardScore(card, kind)} />
      <Scorecard par={at(1)} holes={at(2)} putts={kind === "putts" || card.holes.some((h) => h[3] !== null) ? at(3) : undefined} lit={lit} />
    </View>
  );
}
/** A score with its circle (under par) or square (over par). */
const Mark = ({ strokes, par }: { strokes: number; par: number }) => <ScoreMark value={strokes} par={par} size={19} fontSize={13} color={colors.cream} />;

function MatchLine({ view, match }: { view: RecordsView; match: ProofMatch }) {
  const side = (i: 0 | 1) => match.sides[i].map((w) => whoName(view, w)).join("\n") || "No player";
  return (
    <View style={styles.match}>
      <Text style={styles.matchWhere}>{tripOf(view, match.trip)?.year} Round {match.round}, {match.format}</Text>
      <View style={styles.matchRow}>
        <Text style={[styles.matchSide, match.winner === 0 && styles.matchWon]}>{side(0)}</Text>
        <Text style={styles.matchResult}>{match.result}</Text>
        <Text style={[styles.matchSide, styles.matchRight, match.winner === 1 && styles.matchWon]}>{side(1)}</Text>
      </View>
    </View>
  );
}

/** A player: their numbers, then every record they hold. */
function PlayerDetail({ view, who, allTime, onRecord }: { view: RecordsView; who: string; allTime: boolean; onRecord: (id: string) => void }) {
  const numbers = view.records.filter((r) => (r.section === "Career" && r.id !== "career.improved") || r.id === "match.pct")
    .flatMap((r) => { const row = r.rows.find((x) => x.who.includes(who)); return row ? [{ id: r.id, label: r.name.replace(/^(Most|Best) /, ""), text: row.text }] : []; });
  const held = view.records.filter((r) => holders(r).some((x) => x.who.includes(who)));
  return (
    <ScrollView contentContainerStyle={styles.list}>
      <View style={styles.section}>
        <View style={styles.sectionHead}><Text style={styles.sectionName}>{allTime ? "Career" : "Trip"}</Text></View>
        <View style={styles.proof}>{numbers.map((n) => <Line key={n.id} left={n.label} right={n.text} />)}</View>
      </View>
      {held.length > 0 && <View style={styles.section}>
        <View style={styles.sectionHead}><Text style={styles.sectionName}>Records Held</Text><Text style={styles.sectionCount}>{held.length}</Text></View>
        {held.map((r, i) => <PairLine key={r.id} view={view} line={{ left: r, right: null }} allTime={allTime} last={i === held.length - 1} onRecord={onRecord} />)}
      </View>}
    </ScrollView>
  );
}

const faint = "rgba(251,248,241,0.12)", muted = "rgba(251,248,241,0.7)";
const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.darkBackground },
  fill: { flex: 1 },
  hidden: { display: "none" },
  top: { flexDirection: "row", alignItems: "center", minHeight: 52, paddingHorizontal: gutter },
  titleBox: { position: "absolute", left: 64, right: 64, alignItems: "center" },
  title: { fontFamily: fonts.bold, fontSize: 20, textAlign: "center", color: colors.cream },
  subtitle: { fontFamily: fonts.regular, fontSize: 13, color: muted, marginTop: 1 },
  tabs: { flexGrow: 0, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: withAlpha(colors.cream, 0.2) },
  tabsRow: { paddingHorizontal: gutter, gap: 22 },
  tab: { height: minTap, justifyContent: "center" },
  tabLine: { position: "absolute", left: 0, right: 0, bottom: 0, height: 2, backgroundColor: colors.goldBright },
  tabText: { fontFamily: fonts.semibold, fontSize: 16, color: muted },
  tabTextOn: { color: colors.goldBright },
  list: { paddingHorizontal: gutter, paddingTop: 14, paddingBottom: 48, gap: 10 },
  box: { borderRadius: radius.card, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.4), backgroundColor: withAlpha(colors.white, 0.04), overflow: "hidden" },
  boxGlass: { backgroundColor: "transparent" },
  boxTitle: { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 2, fontFamily: fonts.semibold, fontSize: 13, letterSpacing: 1.2, textTransform: "uppercase", color: colors.goldBright },
  pressed: { opacity: 0.7 },
  section: { borderRadius: radius.card, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.4), backgroundColor: withAlpha(colors.white, 0.04), overflow: "hidden" },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, paddingHorizontal: 16 },
  sectionName: { flex: 1, fontFamily: fonts.bold, fontSize: 19, color: colors.cream },
  sectionCount: { fontFamily: fonts.semibold, fontSize: 15, color: muted },
  pair: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: faint },
  rowLast: { borderBottomWidth: 0 },
  divider: { width: StyleSheet.hairlineWidth, marginVertical: 10, backgroundColor: faint },
  half: { flex: 1, minWidth: 0, minHeight: 64, gap: 3, paddingVertical: 11, paddingHorizontal: 12 },
  halfWide: { paddingHorizontal: 16 },
  halfTop: { flexDirection: "row", alignItems: "flex-start", gap: 8, marginBottom: 1 },
  halfName: { flex: 1, minWidth: 0, fontFamily: fonts.semibold, fontSize: 14, lineHeight: 19, color: colors.cream },
  halfNameWide: { fontSize: 16, lineHeight: 22 },
  halfValue: { flexShrink: 1, maxWidth: "55%", textAlign: "right", fontFamily: fonts.bold, fontSize: 18, lineHeight: 21, fontVariant: ["tabular-nums"], color: colors.goldBright },
  halfValueWide: { fontSize: 20, lineHeight: 24 },
  holderLine: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  holderName: { flexShrink: 1, flexGrow: 1, fontFamily: fonts.regular, fontSize: 14, color: colors.cream },
  holderYear: { fontFamily: fonts.regular, fontSize: 13, fontVariant: ["tabular-nums"], color: muted },
  rowText: { flex: 1, minWidth: 0, gap: 1 },
  rowName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  rowMeta: { fontFamily: fonts.regular, fontSize: 14, color: muted },
  unclaimed: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 21, color: colors.gold },
  isNew: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.goldBright },
  more: { paddingTop: 14, textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: muted },
  proof: { paddingHorizontal: 16, paddingBottom: 12, gap: 10 },
  /** Under a record's leaderboard row: the full width, so the 18 holes of the scorecard fit. */
  drop: { paddingBottom: 14, gap: 10 },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  lineLeft: { flexShrink: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.cream },
  lineRight: { fontFamily: fonts.semibold, fontSize: 15, fontVariant: ["tabular-nums"], color: colors.cream },
  grid: { gap: 8 },
  // A record's page = the Golf tab's Indi leaderboard (TripGolf.tsx lb* styles, owner 2026-12-24).
  board: { paddingHorizontal: gutter, paddingTop: 16, paddingBottom: 48 },
  lbHead: { flexDirection: "row", alignItems: "flex-end", gap: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: withAlpha(colors.white, 0.3) },
  lbCol: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 0.6, color: withAlpha(colors.white, 0.7), textAlign: "center" },
  lbPos: { width: 30 },
  lbPlayer: { flex: 1, textAlign: "left", paddingLeft: 38 },
  lbRecord: { minWidth: 64, textAlign: "right" },
  lbItem: { borderTopWidth: 1, borderTopColor: withAlpha(colors.white, 0.08) },
  lbRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 12 },
  lbRankChip: { width: 30, height: 30, borderRadius: radius.chip, backgroundColor: colors.cream, alignItems: "center", justifyContent: "center", paddingHorizontal: 2 },
  lbRank: { fontFamily: fonts.bold, fontSize: 13 },
  lbWho: { flex: 1, flexDirection: "row", alignItems: "center", gap: 8, minWidth: 0 },
  lbNoPhoto: { width: 30, height: 30 },
  lbName: { fontFamily: fonts.semibold, fontSize: 15, lineHeight: 19, color: colors.white },
  lbSub: { fontFamily: fonts.regular, fontSize: 12, color: withAlpha(colors.white, 0.7) },
  lbValue: { minWidth: 64, maxWidth: "40%", textAlign: "right", fontFamily: fonts.bold, fontSize: 17, color: colors.goldBright, fontVariant: ["tabular-nums"] },
  match: { gap: 3 },
  matchWhere: { textAlign: "center", fontFamily: fonts.regular, fontSize: 13, color: muted },
  matchRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  matchSide: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: muted },
  matchRight: { textAlign: "right" },
  matchWon: { fontFamily: fonts.semibold, color: colors.cream },
  matchResult: { fontFamily: fonts.bold, fontSize: 16, color: colors.goldBright },
  person: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: minTap, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: faint },
  personName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.goldBright },
});
