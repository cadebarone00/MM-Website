import type { Metadata } from "next";
import { GetBalataButton } from "@/components/GetBalataButton";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Join a tourney | Balata", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/**
 * /tourneys/join?code=…: a tourney's QR invite opened without the app (QR Invites, spec 2026-12-08). With the app
 * installed the phone opens Balata to the tourney instead. Shows the tourney name + code + Get Balata.
 */
export default async function TourneyJoinPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const code = ((await searchParams).code ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6);
  const { data } = code.length === 6
    ? await createSupabaseServiceRoleClient().from("code_tournaments").select("name, status").eq("code", code).maybeSingle()
    : { data: null };
  const name = (data?.name as string | undefined) ?? null;
  return (
    <main style={{ minHeight: "100vh", background: "#123c2d", color: "#f4efe6", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 16, fontFamily: "Spectral, Georgia, serif", textAlign: "center" }}>
      {name ? (
        <>
          <p style={{ margin: 0, letterSpacing: 2, fontSize: 12, color: "#e2d795" }}>TOURNEY INVITE</p>
          <h1 style={{ margin: "8px 0 4px", fontSize: 28 }}>{name}</h1>
          <p style={{ margin: 0, opacity: 0.8 }}>Code {code}{data?.status === "ended" ? " · this tourney has ended" : ""}</p>
        </>
      ) : <h1 style={{ margin: 0, fontSize: 24 }}>That tourney code wasn&apos;t found.</h1>}
      <GetBalataButton note="Get Balata, then scan the code again to join." />
    </main>
  );
}
