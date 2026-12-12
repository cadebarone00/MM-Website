import { useEffect, useState } from "react";
import * as Haptics from "expo-haptics";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import type { MyCodeTournament } from "@/lib/platform/codeTournaments";
import { minutesUntilRetry, type EventKind, type FriendInviteList, type FriendInviteStatus } from "@/lib/platform/eventInvites";
import type { GolfTripSummary } from "@/lib/platform/golfTripCreate";
import type { MyLeague } from "@/lib/platform/leagues";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts, gutter, minTap } from "~/lib/theme.ts";

type Person = { profileId: string; name: string };
/** One Trip / Tourney / League I may invite this person to, with where their invite stands. */
type EventRow = { kind: EventKind; id: string; name: string; status: FriendInviteStatus; retryAt: string | null };
type Options = { events: EventRow[] };

const today = () => new Date().toISOString().slice(0, 10);
const SECTIONS: { kind: EventKind; title: string; icon: SFSymbol }[] = [
  { kind: "trip", title: "Trips", icon: "suitcase.fill" },
  { kind: "tourney", title: "Tourneys", icon: "trophy.fill" },
  { kind: "league", title: "Leagues", icon: "person.3.fill" },
];

/** Everything I can invite them to: each upcoming Trip / live Tourney / League where I may invite. */
async function loadOptions(person: Person): Promise<Options> {
  const [trips, tourneys, leagues] = await Promise.all([
    apiJson<{ trips?: GolfTripSummary[] }>("/api/golf-trips"),
    apiJson<{ codeTournaments?: MyCodeTournament[] }>("/api/app/tourneys?view=join"),
    apiJson<{ leagues?: MyLeague[] }>("/api/leagues"),
  ]);
  const candidates: { kind: EventKind; id: string; name: string }[] = [
    ...(trips.ok ? trips.body.trips ?? [] : []).filter((t) => t.endDate >= today()).map((t) => ({ kind: "trip" as const, id: t.id, name: t.name })),
    ...(tourneys.ok ? tourneys.body.codeTournaments ?? [] : []).filter((t) => t.status === "live").map((t) => ({ kind: "tourney" as const, id: t.id, name: t.name })),
    ...(leagues.ok ? leagues.body.leagues ?? [] : []).filter((l) => l.status === "live").map((l) => ({ kind: "league" as const, id: l.id, name: l.name })),
  ];
  // The server decides who may invite (organizer, or players when allowed); events I can't invite to stay off the list.
  const checked = await Promise.all(candidates.map(async (c): Promise<EventRow | null> => {
    const reply = await apiJson<{ list?: FriendInviteList }>(`/api/app/invites/friends?kind=${c.kind}&id=${encodeURIComponent(c.id)}`);
    const list = reply.ok ? reply.body.list : null;
    if (!list?.canInvite) return null;
    const them = list.friends.find((f) => f.id === person.profileId);
    return { ...c, status: them?.status ?? "none", retryAt: them?.retryAt ?? null };
  }));
  return { events: checked.filter((e): e is EventRow => !!e) };
}

/**
 * Invite pill on someone's profile (owner 2026-12-12): opens the 85% slide-up with the Golf Trips, Tourneys and Leagues
 * I can invite them to (no Play rounds here), one kind at a time behind a < Trips / Tourneys / Leagues > picker.
 */
export function InviteButton({ person, compact = false }: { person: Person; /** Small, in the top row of a profile. */ compact?: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`Invite ${person.name}`} onPress={() => { Haptics.selectionAsync().catch(() => {}); setOpen(true); }} style={[styles.pill, compact && styles.pillCompact]}>
        <SymbolView name="paperplane" size={compact ? 12 : 15} tintColor={colors.cream} />
        <Text style={[styles.pillText, compact && { fontSize: 12 }]} numberOfLines={1} adjustsFontSizeToFit>Invite</Text>
      </Pressable>
      {open ? <InviteSheet person={person} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

function InviteSheet({ person, onClose }: { person: Person; onClose: () => void }) {
  const [options, setOptions] = useState<Options | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [sent, setSent] = useState<Record<string, string | null>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  /** Which of Trips / Tourneys / Leagues is showing (the < > selector, like Trip Itinerary's day picker). */
  const [index, setIndex] = useState(0);
  useEffect(() => {
    let live = true;
    void loadOptions(person).then((o) => { if (live) setOptions(o); });
    return () => { live = false; };
    // Only reload for a different person (the profile page rebuilds `person` on every render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [person.profileId]);
  const first = person.name.trim().split(/\s+/)[0] || person.name;

  async function inviteToEvent(row: EventRow) {
    Haptics.selectionAsync().catch(() => {});
    const key = `${row.kind}:${row.id}`;
    setBusy(key);
    setErrors(({ [key]: _, ...rest }) => rest);
    const reply = await apiJson<{ retryAt?: string | null }>("/api/app/invites/friends", { method: "POST", body: { kind: row.kind, id: row.id, friend: person.profileId } });
    setBusy(null);
    if (reply.ok) setSent((s) => ({ ...s, [key]: reply.body.retryAt ?? null }));
    else setErrors((e) => ({ ...e, [key]: reply.error || "Couldn't invite. Try again." }));
  }

  const { kind, title, icon } = SECTIONS[index];
  const rows = options ? options.events.filter((e) => e.kind === kind) : [];
  return (
    <SlideUp onClose={onClose}>
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>Invite {first}</Text>
      {/* < Trips / Tourneys / Leagues > — one kind at a time, same look as the Itinerary's day picker. */}
      <View style={styles.pickHead} accessibilityLabel={title}>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous" disabled={index === 0} onPress={() => { Haptics.selectionAsync().catch(() => {}); setIndex(index - 1); }} style={styles.step}>
          <SymbolView name="chevron.left" size={20} weight="semibold" tintColor={colors.cream} style={index === 0 ? styles.hidden : undefined} />
        </Pressable>
        <View style={styles.pickMiddle}>
          <Text style={styles.pickTitle}>{title}</Text>
          <Text style={styles.pickCount}>{!options ? " " : rows.length === 1 ? "1 to invite to" : `${rows.length} to invite to`}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Next" disabled={index >= SECTIONS.length - 1} onPress={() => { Haptics.selectionAsync().catch(() => {}); setIndex(index + 1); }} style={styles.step}>
          <SymbolView name="chevron.right" size={20} weight="semibold" tintColor={colors.cream} style={index >= SECTIONS.length - 1 ? styles.hidden : undefined} />
        </Pressable>
      </View>
      {!options ? <ActivityIndicator style={styles.loading} color={colors.cream} /> : (
        <ScrollView contentContainerStyle={styles.list}>
          {rows.map((row) => {
            const key = `${row.kind}:${row.id}`;
            const wait = minutesUntilRetry(key in sent ? sent[key] : row.retryAt, Date.now());
            const done = row.status === "joined" ? "Joined" : key in sent ? "Sent" : wait ? `Wait ${wait} min` : null;
            return <Row key={key} icon={icon} title={row.name} subtitle={row.status === "invited" && !done ? "Already invited" : null}
              action={done ?? (row.status === "invited" ? "Resend" : "Invite")} done={!!done} busy={busy === key} error={errors[key]} onPress={() => void inviteToEvent(row)} />;
          })}
          {rows.length === 0 ? <Text style={styles.note}>No {title} to invite {first} to right now.</Text> : null}
        </ScrollView>
      )}
    </SlideUp>
  );
}

function Row({ icon, title, subtitle, action, done, busy, error, onPress }: {
  icon: SFSymbol; title: string; subtitle?: string | null; action: string; done: boolean; busy: boolean; error?: string; onPress: () => void;
}) {
  return (
    <View>
      <View style={styles.row}>
        <View style={styles.badge}><SymbolView name={icon} size={18} tintColor={colors.maroon900} /></View>
        <View style={styles.flex}>
          <Text style={styles.rowTitle} numberOfLines={1}>{title}</Text>
          {subtitle ? <Text style={styles.muted} numberOfLines={1}>{subtitle}</Text> : null}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`${action} ${title}`} disabled={done || busy} onPress={onPress} style={[styles.button, done && styles.buttonDone]}>
          {busy ? <ActivityIndicator size="small" color={colors.maroon900} /> : <Text style={[styles.buttonText, done && styles.buttonTextDone]}>{action}</Text>}
        </Pressable>
      </View>
      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  pill: { flex: 1, minHeight: 36, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, borderRadius: 10, backgroundColor: "rgba(251,248,241,0.12)" },
  pillText: { fontFamily: fonts.bold, fontSize: 14, color: colors.cream },
  // Set width (not stretched), so there's room after Back (owner 2026-12-01).
  pillCompact: { flex: 0, width: 80, minHeight: 32, gap: 4, paddingHorizontal: 4 },
  title: { paddingHorizontal: gutter, paddingBottom: 8, fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  loading: { marginTop: 32 },
  list: { paddingHorizontal: gutter, paddingTop: 8, paddingBottom: 96 },
  // Same as TripItinerary's dayHead / step / weekday / date.
  pickHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginHorizontal: gutter, marginTop: 6, paddingBottom: 10, borderBottomWidth: 1, borderBottomColor: "rgba(214,184,121,0.35)" },
  step: { width: minTap, height: minTap, alignItems: "center", justifyContent: "center" },
  hidden: { opacity: 0 },
  pickMiddle: { alignItems: "center" },
  pickTitle: { fontFamily: fonts.bold, fontSize: 22, color: colors.cream },
  pickCount: { marginTop: 3, fontFamily: fonts.capsSemibold, fontSize: 13, letterSpacing: 0.3, color: colors.avatarGold },
  row: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 6 },
  badge: { width: 36, height: 36, borderRadius: 18, alignItems: "center", justifyContent: "center", backgroundColor: colors.cream },
  flex: { flex: 1, minWidth: 0 },
  rowTitle: { fontFamily: fonts.semibold, fontSize: 16, color: colors.cream },
  muted: { fontFamily: fonts.regular, fontSize: 13, color: colors.searchFaint },
  button: { minWidth: 84, minHeight: 36, alignItems: "center", justifyContent: "center", borderRadius: 10, backgroundColor: colors.goldBright, paddingHorizontal: 12 },
  buttonDone: { backgroundColor: "rgba(251,248,241,0.12)" },
  buttonText: { fontFamily: fonts.bold, fontSize: 14, color: colors.maroon900 },
  buttonTextDone: { color: colors.searchFaint },
  note: { marginTop: 16, fontFamily: fonts.regular, fontSize: 14, color: colors.searchFaint },
  error: { fontFamily: fonts.regular, fontSize: 14, color: colors.errorOnMaroon, paddingBottom: 6 },
});
