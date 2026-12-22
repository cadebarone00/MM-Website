import { NextResponse } from "next/server";
import { accountForRequest } from "@/lib/profile/profileInitialization";
import { createSupabaseServiceRoleClient } from "@/lib/supabase/server";
import { deletionPreview, requestAccountDeletion, requestWithFreshSignIn } from "@/lib/account/accountDeletion";
import { parseProviderProof, requestWithFreshProviderSignIn, type ProviderProof } from "@/lib/auth/providerProof";
import { appleClientIdFromToken, revokeAppleAuthorization } from "@/lib/auth/appleRevoke";

/**
 * Settings → Account → Delete account (Accounts V2, Step 3; supabase/account_deletion.sql).
 * GET  = what deleting would do + whether a deletion is already under way.
 * POST = delete MY account: { confirm: "DELETE", password } or, for Apple / Google people (owner 2026-12-21),
 *        { confirm: "DELETE", provider, idToken, nonce?, authorizationCode? } from a fresh Apple / Google sign-in. The
 *        account always comes from the verified session (web cookie or `Authorization: Bearer`); any id in the body is
 *        ignored. A fresh proof is always required: the password (checked for this account's own email) or the ID token
 *        (it must sign in as this same account). Apple: after the deletion starts, the Apple link is revoked
 *        (App Store 5.1.1(v)); a failed revoke is logged and doesn't undo the deletion. Answers the state actually reached: "completed" only after the
 *        database, Storage and the login itself are all gone; anything earlier means closed, finishing in the background.
 */
const headers = { "Cache-Control": "no-store" };

export async function GET(request: Request) {
  const account = await accountForRequest(request);
  if (!account) return NextResponse.json({ ok: false, error: "Log in first." }, { status: 401, headers });
  const { data } = await createSupabaseServiceRoleClient().rpc("account_deletion_state", { p_account: account.id });
  const state = ((data ?? {}) as { state?: string | null }).state ?? null;
  const preview = state ? null : await deletionPreview(account.id);
  return NextResponse.json({ ok: true, state, preview }, { headers });
}

export async function POST(request: Request) {
  const account = await accountForRequest(request);
  if (!account) return NextResponse.json({ ok: false, error: "Log in first." }, { status: 401, headers });
  const body = await request.json().catch(() => null) as { confirm?: unknown; password?: unknown; provider?: unknown; idToken?: unknown } | null;
  if (body?.confirm !== "DELETE") return NextResponse.json({ ok: false, error: "Type DELETE to confirm." }, { status: 400, headers });
  // A fresh proof is ALWAYS required (found in phase A2 testing): a session alone, even one signed in a few minutes ago,
  // may be stolen. Password people re-type it; Apple / Google people sign in with Apple / Google again.
  const proof: ProviderProof | null = typeof body.password === "string" && body.password ? null : parseProviderProof(body);
  let signedIn: Request | null;
  if (proof) {
    // Only this account's own Apple / Google ids count, checked before any sign-in (an unknown one would make a new login).
    const { data } = await createSupabaseServiceRoleClient().auth.admin.getUserById(account.id);
    const knownSubjects = (data?.user?.identities ?? []).filter((identity) => identity.provider === proof.provider)
      .map((identity) => String(identity.identity_data?.sub ?? identity.id));
    signedIn = await requestWithFreshProviderSignIn(account.id, proof, undefined, knownSubjects);
    if (!signedIn) return NextResponse.json({ ok: false, reauth: true, error: "That sign-in didn't match your account." }, { status: 401, headers });
  } else {
    if (typeof body.password !== "string" || !body.password) {
      return NextResponse.json({ ok: false, reauth: true, error: "Enter your password to confirm it's you." }, { status: 401, headers });
    }
    signedIn = await requestWithFreshSignIn(account.email, body.password);
    if (!signedIn) return NextResponse.json({ ok: false, reauth: true, error: "That password isn't right." }, { status: 401, headers });
  }
  const result = await requestAccountDeletion(signedIn);
  if (result.status === "reauth-required") return NextResponse.json({ ok: false, reauth: true, error: "Enter your password to confirm it's you." }, { status: 401, headers });
  if (result.status === "signed-out") return NextResponse.json({ ok: false, error: "Log in first." }, { status: 401, headers });
  if (result.status === "failed") return NextResponse.json({ ok: false, error: "We couldn't start deleting your account. Try again." }, { status: 500, headers });
  if (proof?.provider === "apple" && proof.authorizationCode) {
    const clientId = appleClientIdFromToken(proof.idToken); // only our two bundle ids
    const revoked = clientId ? await revokeAppleAuthorization(proof.authorizationCode, clientId) : false;
    if (!revoked) console.error("Sign in with Apple: revoking the Apple link after account deletion failed.");
  }
  return NextResponse.json({ ok: true, state: result.state, completed: result.state === "completed" }, { headers });
}
