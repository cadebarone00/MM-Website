import type { Metadata } from "next";
import { GetBalataButton } from "@/components/GetBalataButton";
import { FRIEND_QR_MESSAGES } from "@/lib/platform/qrFriendHandler";
import { friendQrGolfer } from "@/lib/platform/qrInvitesServer";
import { verifyFriendToken } from "@/lib/profile/friendQrToken";

export const metadata: Metadata = { title: "Add a friend | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * /f/<token>: someone's friend QR code, opened without the app (QR Invites, spec 2026-12-08). With the app installed the
 * phone opens Balata instead. Shows who it is + Get Balata; expired / fake codes say so.
 */
export default async function FriendQrPage({ params }: { params: Promise<{ token: string }> }) {
  const token = decodeURIComponent((await params).token);
  const secret = process.env.FRIEND_QR_SECRET;
  const checked = secret ? verifyFriendToken(token, Date.now(), secret) : ({ ok: false, reason: "invalid" } as const);
  const golfer = checked.ok ? await friendQrGolfer(checked.profileId) : null;
  return (
    <main style={{ minHeight: "100vh", background: "#123c2d", color: "#f4efe6", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 16, fontFamily: "Spectral, Georgia, serif" }}>
      {golfer ? (
        <>
          {golfer.photoUrl
            ? <img src={golfer.photoUrl} alt="" width={96} height={96} style={{ borderRadius: "50%", border: "2px solid #ede3ad", objectFit: "cover" }} />
            : <div style={{ width: 96, height: 96, borderRadius: "50%", border: "2px solid rgba(237,227,173,0.5)", background: "rgba(237,227,173,0.12)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 34, color: "#ede3ad" }}>{golfer.name.slice(0, 1).toUpperCase()}</div>}
          <h1 style={{ margin: "14px 0 4px", fontSize: 28 }}>{golfer.name}</h1>
          {golfer.username && <p style={{ margin: 0, color: "#e2d795" }}>@{golfer.username}</p>}
          <GetBalataButton note={`Get Balata, then scan ${golfer.name}'s code again to be friends.`} />
        </>
      ) : (
        <>
          <h1 style={{ margin: "0 0 8px", fontSize: 24 }}>{checked.ok ? FRIEND_QR_MESSAGES.missing : checked.reason === "expired" ? FRIEND_QR_MESSAGES.expired : FRIEND_QR_MESSAGES.invalid}</h1>
          <GetBalataButton />
        </>
      )}
    </main>
  );
}
