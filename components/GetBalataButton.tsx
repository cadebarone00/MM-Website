/**
 * "Get Balata" for people who scanned a QR invite without the app (QR Invites, spec 2026-12-08). The link comes from
 * NEXT_PUBLIC_GET_APP_URL (App Store or TestFlight); hidden until that's set.
 */
export function GetBalataButton({ note = "Scanned a Balata code? Get the app to join." }: { note?: string }) {
  const href = process.env.NEXT_PUBLIC_GET_APP_URL;
  if (!href) return null;
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 8, margin: "16px auto", maxWidth: 420, textAlign: "center", padding: "0 16px" }}>
      <p style={{ margin: 0, fontSize: 15, opacity: 0.85 }}>{note}</p>
      <a href={href} style={{ display: "inline-block", padding: "12px 22px", borderRadius: 999, background: "#e2d795", color: "#123c2d", fontWeight: 700, textDecoration: "none" }}>Get Balata</a>
    </div>
  );
}
