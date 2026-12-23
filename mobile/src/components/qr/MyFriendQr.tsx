import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "~/components/Text.tsx";
import { QrCode } from "~/components/qr/QrCode.tsx";
import { apiJson } from "~/lib/api.ts";
import { colors, fonts } from "~/lib/theme.ts";

type Got = { ok: true; url: string; expiresAt: string; name: string } | { ok: false; error: string };
export type FriendQrSource = () => Promise<Got>;
export const apiFriendQrSource: FriendQrSource = async () => {
  const r = await apiJson<{ url: string; expiresAt: string; name?: string }>("/api/app/qr/friend");
  return r.ok ? { ok: true, url: r.body.url, expiresAt: r.body.expiresAt, name: r.body.name ?? "" } : { ok: false, error: r.error };
};

/** Fetch a fresh code this long before the old one runs out. */
const REFRESH_EARLY_MS = 30_000;

/** My friend QR (spec "QR Invites" 2026-12-08). It changes every 5 minutes, so a screenshot stops working later. */
export function MyFriendQr({ source = apiFriendQrSource }: { source?: FriendQrSource }) {
  const [code, setCode] = useState<Got | null>(null);
  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = async () => {
      const r = await source();
      if (!live) return;
      setCode(r);
      const wait = r.ok ? Math.max(10_000, Date.parse(r.expiresAt) - Date.now() - REFRESH_EARLY_MS) : 15_000;
      timer = setTimeout(() => void load(), wait);
    };
    void load();
    return () => { live = false; if (timer) clearTimeout(timer); };
  }, [source]);

  return (
    <View style={styles.center}>
      <View style={styles.qrSlot}>
        {code === null ? <Text style={styles.muted}>Making your code…</Text>
          : code.ok ? <QrCode value={code.url} size={210} />
          : <Text style={styles.muted}>{code.error}</Text>}
      </View>
      <Text style={styles.name} numberOfLines={1}>{code?.ok ? code.name : " "}</Text>
      <Text style={styles.hint}>Scan to add me as a friend</Text>
      <Text style={styles.muted}>Refreshes every 5 minutes</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 8, padding: 16 },
  qrSlot: { width: 246, height: 246, alignItems: "center", justifyContent: "center" },
  name: { marginTop: 6, fontFamily: fonts.bold, fontSize: 20, color: colors.searchInk },
  hint: { fontFamily: fonts.bold, fontSize: 12, letterSpacing: 1.5, color: colors.goldBright },
  muted: { fontFamily: fonts.regular, fontSize: 14, color: colors.searchMuted, textAlign: "center" },
});
