import { useEffect, useState } from "react";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import { SymbolView, type SFSymbol } from "expo-symbols";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import type { MyCodeTournament } from "@/lib/platform/codeTournaments";
import { minutesUntilRetry, type EventKind, type FriendInviteList, type FriendInviteStatus } from "@/lib/platform/eventInvites";
import type { GolfTripSummary } from "@/lib/platform/golfTripCreate";
import type { MyLeague } from "@/lib/platform/leagues";
import { ScrollView } from "~/components/ScrollView.tsx";
import { SlideUp } from "~/components/SlideUp.tsx";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts, gutter } from "~/lib/theme.ts";

type Person = { profileId: string; name: string; handicap: number | null };
/** One Trip / Tourney / League I may invite this person to, with where their invite stands. */
type EventRow = { kind: EventKind; id: string; name: string; status: FriendInviteStatus; retryAt: string | null };
type Options = { openRound: string | null; events: EventRow[] };

const today = () => new Date().toISOString().slice(0, 10);
const SECTIONS: { kind: EventKind; title: string; icon: SFSymbol }[] = [
  { kind: "trip", title: "Golf Trips", icon: "suitcase.fill" },
  { kind: "tourney", title: "Tourneys", icon: "trophy.fill" },
  { kind: "league", title: "Leagues", icon: "person.3.fill" },
];

/** Everything I can invite them to: my open Play round, then each upcoming Trip / live Tourney / League where I may invite. */
async function loadOptions(person: Person): Promise<Options> {
  const [round, trips, tourneys, leagues] = await Promise.all([
    apiJson<{ id?: string | null }>("/api/rounds/shared"),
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
  return { openRound: round.ok ? round.body.id ?? null : null, events: checked.filter((e): e is EventRow => !!e) };
}

/**
 * Invite pill on someone's profile (owner 2026-12-12): opens the 85% slide-up with everything I can invite them to:
 * Play Round (my open round, or a new one with them in the group), then my Golf Trips, Tourneys and Leagues.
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
  useEffect(() => {
    let live = true;
    void loadOptions(person).then((o) => { if (live) setOptions(o); });
    return () => { live = false; };
    // Only reload for a different person (the profile page rebuilds `person` on every render).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [person.profileId]);
  const first = person.name.trim().split(/\s+/)[0] || person.name;

  async function inviteToRound() {
    Haptics.selectionAsync().catch(() => {});
    if (!options?.openRound) {
      // No open round: Round Setup (course search first) with them already in the group.
      onClose();
      router.push({ pathname: "/courses/search", params: { for: "play", inviteId: person.profileId, inviteName: person.name, inviteHcp: person.handicap == null ? "" : String(person.handicap) } });
      return;
    }
    setBusy("round");
    const reply = await apiJson(`/api/rounds/shared/${encodeURIComponent(options.openRound)}`, { method: "POST", body: { action: "invite", profileId: person.profileId } });
    setBusy(null);
    if (reply.ok) setSent((s) => ({ ...s, round: null }));
    else setErrors((e) => ({ ...e, round: reply.error || "Couldn't invite. Try again." }));
  }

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

  return (
    <SlideUp onClose={onClose}>
      <Text style={styles.title} accessibilityRole="header" numberOfLines={1}>Invite {first}</Text>
      {!options ? <ActivityIndicator style={styles.loading} color={colors.cream} /> : (
        <ScrollView contentContainerStyle={styles.list}>
          <Text style={styles.section}>Play</Text>
          <Row icon="figure.golf" title="Play Round" subtitle={options.openRound ? "Add them to your round" : "Start a round with them"}
            action={sent.round !== undefined ? "Sent" : options.openRound ? "Invite" : "Start"} done={sent.round !== undefined}
            busy={busy === "round"} error={errors.round} onPress={() => void inviteToRound()} />
          {SECTIONS.map(({ kind, title, icon }) => {
            const rows = options.events.filter((e) => e.kind === kind);
            if (!rows.length) return null;
            return (
              <View key={kind}>
                <Text style={styles.section}>{title}</Text>
                {rows.map((row) => {
                  const key = `${row.kind}:${row.id}`;
                  const wait = minutesUntilRetry(key in sent ? sent[key] : row.retryAt, Date.now());
                  const done = row.status === "joined" ? "Joined" : key in sent ? "Sent" : wait ? `Wait ${wait} min` : null;
                  return <Row key={key} icon={icon} title={row.name} subtitle={row.status === "invited" && !done ? "Already invited" : null}
                    action={done ?? (row.status === "invited" ? "Resend" : "Invite")} done={!!done} busy={busy === key} error={errors[key]} onPress={() => void inviteToEvent(row)} />;
                })}
              </View>
            );
          })}
          {options.events.length === 0 ? <Text style={styles.note}>No Golf Trips, Tourneys or Leagues to invite them to right now.</Text> : null}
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
  list: { paddingHorizontal: gutter, paddingBottom: 96 },
  section: { marginTop: 16, marginBottom: 6, fontFamily: fonts.bold, fontSize: 18, color: colors.cream },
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
