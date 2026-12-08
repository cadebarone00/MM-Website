import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { SymbolView } from "expo-symbols";
import type { EventQrKind, InvitableEvent } from "@/lib/platform/qrLinks";
import { ScrollView } from "~/components/ScrollView.tsx";
import { QrCode } from "~/components/qr/QrCode.tsx";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts, minTap } from "~/lib/theme.ts";

type Got<T> = { ok: true; value: T } | { ok: false; error: string };
/** Where the Join card gets its data: the real server, or made-up data in the Building blocks simulator. */
export interface JoinSource {
  events(): Promise<Got<InvitableEvent[]>>;
  link(kind: EventQrKind, id: string): Promise<Got<{ url: string; name: string }>>;
}
export const apiJoinSource: JoinSource = {
  async events() {
    const r = await apiJson<{ events: InvitableEvent[] }>("/api/app/qr/events");
    return r.ok ? { ok: true, value: r.body.events } : { ok: false, error: r.error };
  },
  async link(kind, id) {
    const r = await apiJson<{ url: string; name: string }>(`/api/app/qr/events/${kind}/${id}`);
    return r.ok ? { ok: true, value: { url: r.body.url, name: r.body.name } } : { ok: false, error: r.error };
  },
};

const TABS: { id: EventQrKind; label: string; plural: string }[] = [
  { id: "round", label: "Play", plural: "Play rounds" }, { id: "trip", label: "Trip", plural: "trips" },
  { id: "tourney", label: "Tourney", plural: "tourneys" }, { id: "league", label: "League", plural: "leagues" },
];

/**
 * Join (spec "QR Invites" 2026-12-08): Play / Trip / Tourney / League tabs listing everything I'm in. Rows I can't invite
 * to are greyed out and say why; tapping one I can shows its QR code to scan, right here in the card.
 */
export function JoinCard({ source = apiJoinSource }: { source?: JoinSource }) {
  const [tab, setTab] = useState<EventQrKind>("round");
  const [events, setEvents] = useState<InvitableEvent[] | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [shown, setShown] = useState<{ url: string; name: string } | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    void source.events().then((r) => { if (!live) return; if (r.ok) setEvents(r.value); else { setEvents([]); setProblem(r.error); } });
    return () => { live = false; };
  }, [source]);

  const pick = async (e: InvitableEvent) => {
    if (!e.canInvite) { setNote(e.reason ?? "You can't invite to this."); return; }
    setNote(null); setBusyId(e.id);
    const r = await source.link(e.kind, e.id);
    setBusyId(null);
    if (r.ok) setShown({ url: r.value.url, name: r.value.name || e.name }); else setNote(r.error);
  };

  if (shown) {
    return (
      <View style={styles.qrView}>
        <Pressable accessibilityRole="button" accessibilityLabel="Back to the list" onPress={() => setShown(null)} style={styles.back} hitSlop={8}>
          <SymbolView name="chevron.left" size={16} tintColor={colors.searchInk} /><Text style={styles.backText}>Back</Text>
        </Pressable>
        <View style={styles.qrCenter}>
          <QrCode value={shown.url} size={200} />
          <Text style={styles.qrName} numberOfLines={2}>{shown.name}</Text>
          <Text style={styles.qrHint}>Scan to join</Text>
        </View>
      </View>
    );
  }

  const tabInfo = TABS.find((t) => t.id === tab)!;
  const rows = events?.filter((e) => e.kind === tab) ?? null;
  return (
    <View style={styles.fill}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {TABS.map((t) => (
          <Pressable key={t.id} accessibilityRole="tab" accessibilityState={{ selected: tab === t.id }} onPress={() => { setTab(t.id); setNote(null); }} style={[styles.tab, tab === t.id && styles.tabOn]}>
            <Text style={[styles.tabText, tab === t.id && styles.tabTextOn]}>{t.label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.noteSlot}>{note || problem ? <Text style={styles.note}>{note ?? problem}</Text> : null}</View>
      <ScrollView contentContainerStyle={styles.list}>
        {rows === null ? <Text style={styles.empty}>Loading…</Text>
          : !rows.length ? <Text style={styles.empty}>{`You're not in any ${tabInfo.plural} right now.`}</Text>
          : rows.map((e) => (
            <Pressable key={e.id} accessibilityRole="button" accessibilityState={{ disabled: !e.canInvite }} accessibilityHint={e.canInvite ? "Shows its QR code" : e.reason ?? undefined}
              onPress={() => void pick(e)} style={[styles.row, !e.canInvite && styles.rowOff]}>
              <View style={styles.rowText}>
                <Text style={styles.rowName} numberOfLines={1}>{e.name}</Text>
                {!e.canInvite && e.reason ? <Text style={styles.rowReason} numberOfLines={1}>{e.reason}</Text> : null}
              </View>
              <SymbolView name={busyId === e.id ? "hourglass" : e.canInvite ? "qrcode" : "lock.fill"} size={18} tintColor={e.canInvite ? colors.goldBright : colors.searchMuted} />
            </Pressable>
          ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  tabs: { flexDirection: "row", marginHorizontal: 14, marginTop: 10, borderBottomWidth: 1, borderBottomColor: colors.searchLine },
  tab: { flex: 1, minHeight: minTap, alignItems: "center", justifyContent: "center", borderBottomWidth: 2, borderBottomColor: "transparent", marginBottom: -1 },
  tabOn: { borderBottomColor: colors.avatarGold },
  tabText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.searchMuted },
  tabTextOn: { color: colors.searchInk },
  noteSlot: { minHeight: 30, justifyContent: "center", paddingHorizontal: 14 },
  note: { fontFamily: fonts.semibold, fontSize: 13, color: colors.goldBright },
  list: { paddingHorizontal: 14, paddingBottom: 20 },
  empty: { marginTop: 12, fontFamily: fonts.regular, fontSize: 15, color: colors.searchMuted, textAlign: "center" },
  row: { minHeight: 56, flexDirection: "row", alignItems: "center", gap: 10, borderBottomWidth: 1, borderBottomColor: colors.searchLine },
  rowOff: { opacity: 0.45 },
  rowText: { flex: 1 },
  rowName: { fontFamily: fonts.semibold, fontSize: 16, color: colors.searchInk },
  rowReason: { marginTop: 2, fontFamily: fonts.regular, fontSize: 13, color: colors.searchMuted },
  qrView: { flex: 1, padding: 14 },
  back: { flexDirection: "row", alignItems: "center", gap: 4, minHeight: minTap, alignSelf: "flex-start" },
  backText: { fontFamily: fonts.semibold, fontSize: 15, color: colors.searchInk },
  qrCenter: { flex: 1, alignItems: "center", justifyContent: "center", gap: 10 },
  qrName: { fontFamily: fonts.bold, fontSize: 20, color: colors.searchInk, textAlign: "center" },
  qrHint: { fontFamily: fonts.capsBold, fontSize: 12, letterSpacing: 1.5, color: colors.goldBright },
});
