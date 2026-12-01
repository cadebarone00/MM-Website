import "server-only";
import { NextResponse } from "next/server";
import { getCurrentProfileForRequest } from "@/lib/profile/currentProfile";
import type { Result } from "./eventInvitesServer.ts";

/** Shared by the /api/app/invites routes: who's signed in, and turning a Result into a reply. */
const NO_STORE = { "Cache-Control": "private, no-store" };

export async function signedInProfile(request: Request): Promise<string | null> {
  const current = await getCurrentProfileForRequest(request).catch(() => null);
  return current?.status === "ok" ? current.profile.profileId : null;
}
export const json = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers: NO_STORE });
export const signedOut = () => json({ ok: false, error: "Log in first." }, 401);
export const badRequest = () => json({ ok: false, error: "Something is missing. Try again." }, 400);

export function reply<T>(result: Result<T>, body: (value: T) => Record<string, unknown>, status = 200) {
  if (result.ok) return json({ ok: true, ...body(result.value) }, status);
  if (result.code === "not_installed") return json({ ok: false, error: "Invites are not switched on yet." }, 503);
  if (result.code === "refused") return json({ ok: false, error: result.message ?? "Not allowed." }, 400);
  return json({ ok: false, error: "Something went wrong. Try again." }, 500);
}
