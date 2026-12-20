import type { Metadata } from "next";
import { isUnsubscribeToken } from "@/lib/website/welcomeSeries";

/**
 * Unsubscribe from Balata emails (project_specs.md welcome series, Phase 1). The email link opens this page with the
 * person's private code; nothing changes until they press the button (mail scanners open links, people press buttons).
 * Public in every site mode. Never shows the email address.
 */
export const metadata: Metadata = { title: "Unsubscribe | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const box: React.CSSProperties = { maxWidth: 480, margin: "0 auto", padding: "64px 16px", fontFamily: "Spectral, Georgia, serif", color: "#27342d", textAlign: "center" };
const button: React.CSSProperties = { background: "#123c2d", color: "#fff", border: 0, borderRadius: 4, padding: "13px 26px", fontSize: 16, fontWeight: 700, fontFamily: "inherit", cursor: "pointer" };
const MESSAGES = {
  done: ["You're unsubscribed", "You won't get any more Balata list emails. If you change your mind, tick the email box on balatagolfapp.com again."],
  unknown: ["That link didn't work", "Email balatagolfapp@gmail.com with the subject \"Unsubscribe\" and we'll take you off the list."],
  failed: ["Something went wrong", "Try the button again in a minute, or email balatagolfapp@gmail.com with the subject \"Unsubscribe\"."],
} as const;

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ t?: string; status?: string }> }) {
  const { t, status } = await searchParams;
  const shown = status === "done" || status === "unknown" || status === "failed" ? MESSAGES[status] : null;
  return (
    <main style={{ minHeight: "100vh", background: "#f6f3ea" }}>
      <div style={box}>
        {shown ? (
          <>
            <h1 style={{ fontSize: 28, color: "#123c2d", margin: "0 0 12px" }}>{shown[0]}</h1>
            <p style={{ fontSize: 17, lineHeight: 1.6 }}>{shown[1]}</p>
          </>
        ) : isUnsubscribeToken(t) ? (
          <>
            <h1 style={{ fontSize: 28, color: "#123c2d", margin: "0 0 12px" }}>Unsubscribe from Balata emails?</h1>
            <p style={{ fontSize: 17, lineHeight: 1.6, margin: "0 0 24px" }}>You&apos;ll stop getting Balata news, new features, and golf games by email.</p>
            <form method="post" action={`/api/email/unsubscribe?t=${encodeURIComponent(t)}`}>
              <button type="submit" style={button}>Unsubscribe</button>
            </form>
          </>
        ) : (
          <>
            <h1 style={{ fontSize: 28, color: "#123c2d", margin: "0 0 12px" }}>{MESSAGES.unknown[0]}</h1>
            <p style={{ fontSize: 17, lineHeight: 1.6 }}>{MESSAGES.unknown[1]}</p>
          </>
        )}
      </div>
    </main>
  );
}
