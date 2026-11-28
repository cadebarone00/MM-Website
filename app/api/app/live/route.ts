import { NextResponse } from "next/server";
import { loadLiveDirectory } from "@/lib/platform/liveDirectoryServer";

/** The same public directory used by the website, exposed to the Expo app. */
export async function GET(request: Request) {
  try {
    const result = await loadLiveDirectory(new URL(request.url).searchParams.get("q") ?? "");
    if (result.status !== "ok") return NextResponse.json({ ok: false, error: "Balata Live is unavailable right now." }, { status: 503 });
    return NextResponse.json({ ok: true, data: { events: result.events } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, error: "Balata Live is unavailable right now." }, { status: 503 });
  }
}
