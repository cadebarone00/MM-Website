import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import { getTripWeather } from "@/lib/platform/weather/weatherService";

/**
 * The weather where the phone is, for the Play box's live sky (project_specs.md "Live sky + real weather on the Play box",
 * part B, owner 2026-12-08). The app sends a rough location; we round it again (~10 km) so an exact spot never reaches
 * the weather service, then ask our existing NWS reader (US only; elsewhere = "not-covered"). Signed-in players only.
 */
export async function GET(request: Request) {
  const current = await getCurrentProfileForRequest(request);
  if (current.status !== "ok") return NextResponse.json({ ok: false, code: "signed_out", error: "Log in to see the weather." }, { status: 401 });
  const params = new URL(request.url).searchParams;
  const rough = (value: string | null) => {
    const n = Number(value);
    return value !== null && value.trim() !== "" && Number.isFinite(n) ? Math.round(n * 10) / 10 : null;
  };
  const weather = await getTripWeather(rough(params.get("lat")), rough(params.get("lon")));
  return NextResponse.json({ ok: true, data: weather }, { headers: { "Cache-Control": "no-store" } });
}
