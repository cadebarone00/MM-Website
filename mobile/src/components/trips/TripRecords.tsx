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
import { courseDisplayName } from "@/lib/platform/courseDisplayName";
import { SECTIONS, toParText, type RecordRow, type TripRecord } from "@/lib/platform/tripRecords/records";
import { holders, whoName, type ProofCard, type ProofMatch, type RecordsReply, type RecordsView } from "@/lib/platform/tripRecords/view";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts, gutter, minTap, withAlpha, radius } from "~/lib/theme.ts";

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

  return (
    <FullScreenPage style={styles.page}>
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
            <ScrollView key={kind} contentContainerStyle={styles.rows}>
              {view.records.filter((r) => r.section === kind).map((r) => <RecordLine key={r.id} view={view} record={r} allTime={year === null} onPress={() => go({ record: r.id })} />)}
            </ScrollView>
          </>
        )}
      </View>

      {view && record && <RecordDetail key={`${pages.length}${record.id}`} view={view} record={record} allTime={year === null} onPlayer={(who) => go({ player: who })} />}
      {view && page && "player" in page && <PlayerDetail key={`${pages.length}${page.player}`} view={view} who={page.player} allTime={year === null} onRecord={(id) => go({ record: id })} />}
    </FullScreenPage>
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
  record.section === "Putting" || /^streak\.(no3Putt|onePutts)|^feat\.(putts25|cleanTrip)$/.test(record.id) ? "putts"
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

/** One record on the list: its name, who holds it, the number and the year. */
function RecordLine({ view, record, allTime, onPress }: { view: RecordsView; record: TripRecord; allTime: boolean; onPress: () => void }) {
  const held = holders(record), first = held[0];
  const names = [...new Set(held.map((r) => rowName(view, record, r)))];
  const who = !first || record.each ? null : record.feat && record.total > 1 ? `First: ${names[0]}` : record.tied > record.rows.length ? `${record.tied} Times` : names.length > 2 ? `${names.length} Tied` : names.join(", ");
  const value = !first ? "Unclaimed" : record.each ? `${record.total}` : record.feat && record.total > 1 ? `${record.total} Times` : first.text;
  const isNew = held.some((r) => tripOf(view, r.trip)?.live), when = held.length === 1 && allTime ? tripOf(view, first!.trip)?.year : undefined;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={[record.name, value, who, when].filter(Boolean).join(", ")} disabled={!first} onPress={onPress} style={({ pressed }) => [styles.row, pressed && styles.pressed]}>
      <View style={styles.rowText}>
        <Text style={styles.rowName}>{record.name}</Text>
        {who && <Text style={styles.rowMeta} numberOfLines={1}>{who}</Text>}
      </View>
      <View style={styles.rowRight}>
        <Text style={first ? styles.rowValue : styles.unclaimed}>{value}</Text>
        {isNew ? <Text style={styles.isNew}>NEW</Text> : when ? <Text style={styles.rowMeta}>{when}</Text> : null}
      </View>
    </Pressable>
  );
}

/** The top 10 (ties share a place). Tap one for its proof; the first is open. */
function RecordDetail({ view, record, allTime, onPlayer }: { view: RecordsView; record: TripRecord; allTime: boolean; onPlayer: (who: string) => void }) {
  const [open, setOpen] = useState<number | null>(0);
  const level = (a: RecordRow, b: RecordRow) => Math.abs(a.value - b.value) < 1e-9 && Math.abs((a.sub ?? 0) - (b.sub ?? 0)) < 1e-9;
  return (
    <ScrollView contentContainerStyle={styles.list}>
      {record.rows.map((row, i) => {
        const place = record.each || record.feat ? null : record.rows.findIndex((r) => level(r, row)) + 1;
        const where = rowPlace(view, row, allTime), shown = open === i;
        return (
          <View key={i} style={styles.section}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: shown }} onPress={() => setOpen(shown ? null : i)} style={({ pressed }) => [styles.detailRow, pressed && styles.pressed]}>
              {place !== null && <Text style={[styles.place, place === 1 && styles.placeFirst]}>{place}</Text>}
              <View style={styles.rowText}>
                <Text style={styles.rowName}>{rowName(view, record, row)}</Text>
                {!!where && <Text style={styles.rowMeta}>{where}</Text>}
              </View>
              <View style={styles.rowRight}>
                <Text style={styles.rowValue}>{row.text}</Text>
                {tripOf(view, row.trip)?.live && <Text style={styles.isNew}>NEW</Text>}
              </View>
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
    <View style={styles.proof}>
      {row.parts?.map((p) => <Line key={p.trip} left={String(tripOf(view, p.trip)?.year ?? "")} right={p.text} />)}
      {row.span ? (["Started", "Ended"] as const).map((label, i) => <Line key={label} left={label} right={`Round ${row.span![i].round}, Hole ${row.span![i].hole}`} />)
        : cards.length <= 2 ? cards.map((c, i) => <ScoreGrid key={i} view={view} card={c} kind={kind} lit={row.holes} named={cards.length > 1 || row.who.length !== 1} />)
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

/** The scorecard, nine holes a row; the holes that set the record have a thin gold outline. */
function ScoreGrid({ view, card, kind, lit, named }: { view: RecordsView; card: ProofCard; kind: CardKind; lit?: number[]; named: boolean }) {
  const holes = [...card.holes].sort((a, b) => a[0] - b[0]);
  const nines = [holes.filter((h) => h[0] <= 9), holes.filter((h) => h[0] > 9)].filter((n) => n.length);
  const main = kind === "putts" ? 3 : 2;
  const lines: [string, 0 | 1 | 2 | 3][] = kind === "putts" ? [["Hole", 0], ["Putts", 3]] : kind === "stat" ? [["Hole", 0], ["Score", 2]]
    : [["Hole", 0], ["Par", 1], ["Score", 2], ...(holes.some((h) => h[3] !== null) ? [["Putts", 3] as [string, 3]] : [])];
  return (
    <View style={styles.grid}>
      <Line left={named ? cardName(view, card, true) : "Total"} right={cardScore(card, kind)} />
      {nines.map((nine, i) => (
        <View key={i} style={styles.nine}>
          <View style={styles.labels}>{lines.map(([label, at]) => <View key={label} style={[styles.cell, styles.labelCell, at === main && styles.cellMain]}><Text style={styles.gridLabel}>{label}</Text></View>)}</View>
          {nine.map((h) => (
            <View key={h[0]} style={[styles.hole, !!lit?.includes(h[0]) && styles.holeLit]}>
              {lines.map(([label, at]) => (
                <View key={label} style={[styles.cell, at === main && styles.cellMain]}>
                  {kind === "score" && at === 2 && h[2] !== null && h[1] !== null ? <Mark strokes={h[2]} par={h[1]} /> : <Text style={at === main ? styles.score : styles.small}>{h[at] ?? "–"}</Text>}
                </View>
              ))}
            </View>
          ))}
          <View style={styles.hole}>
            {lines.map(([label, at]) => (
              <View key={label} style={[styles.cell, at === main && styles.cellMain]}><Text style={at === main ? styles.score : styles.small}>{at === 0 ? (nine[0][0] <= 9 ? "Out" : "In") : nine.every((h) => h[at] !== null) ? nine.reduce((a, h) => a + h[at]!, 0) : "–"}</Text></View>
            ))}
          </View>
        </View>
      ))}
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
        {held.map((r) => <RecordLine key={r.id} view={view} record={r} allTime={allTime} onPress={() => onRecord(r.id)} />)}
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
  rows: { paddingBottom: 48 },
  pressed: { opacity: 0.7 },
  section: { borderRadius: radius.card, borderWidth: 1, borderColor: withAlpha(colors.gold, 0.4), backgroundColor: withAlpha(colors.white, 0.04), overflow: "hidden" },
  sectionHead: { flexDirection: "row", alignItems: "center", gap: 10, minHeight: 52, paddingHorizontal: 16 },
  sectionName: { flex: 1, fontFamily: fonts.bold, fontSize: 19, color: colors.cream },
  sectionCount: { fontFamily: fonts.semibold, fontSize: 15, color: muted },
  row: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 58, paddingVertical: 9, paddingHorizontal: 16, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: faint },
  detailRow: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 60, paddingVertical: 10, paddingHorizontal: 16 },
  rowText: { flex: 1, minWidth: 0, gap: 1 },
  rowName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  rowMeta: { fontFamily: fonts.regular, fontSize: 14, color: muted },
  rowRight: { alignItems: "flex-end", maxWidth: "45%" },
  rowValue: { fontFamily: fonts.bold, fontSize: 19, textAlign: "right", fontVariant: ["tabular-nums"], color: colors.goldBright },
  unclaimed: { fontFamily: fonts.semibold, fontSize: 15, color: colors.gold },
  isNew: { fontFamily: fonts.bold, fontSize: 11, letterSpacing: 1, color: colors.goldBright },
  more: { textAlign: "center", fontFamily: fonts.regular, fontSize: 15, color: muted },
  place: { width: 24, fontFamily: fonts.bold, fontSize: 18, color: muted },
  placeFirst: { color: colors.goldBright },
  proof: { paddingHorizontal: 16, paddingBottom: 12, gap: 10 },
  line: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12 },
  lineLeft: { flexShrink: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.cream },
  lineRight: { fontFamily: fonts.semibold, fontSize: 15, fontVariant: ["tabular-nums"], color: colors.cream },
  grid: { gap: 8 },
  nine: { flexDirection: "row" },
  labels: { width: 42, paddingVertical: 1 },
  labelCell: { alignItems: "flex-start" },
  hole: { flex: 1, borderWidth: 1, borderColor: "transparent", borderRadius: 6 },
  holeLit: { borderColor: colors.goldBright },
  gridLabel: { fontFamily: fonts.regular, fontSize: 12, color: muted },
  cell: { height: 24, alignItems: "center", justifyContent: "center" },
  cellMain: { height: 32 },
  small: { fontFamily: fonts.regular, fontSize: 12, fontVariant: ["tabular-nums"], color: muted },
  score: { fontFamily: fonts.bold, fontSize: 15, fontVariant: ["tabular-nums"], color: colors.cream },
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
