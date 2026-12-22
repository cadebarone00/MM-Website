import { createClient } from "@supabase/supabase-js";

/**
 * Delete account for Apple / Google people (owner 2026-12-21, docs/superpowers/specs/2026-12-21-app-apple-google-sign-in-design.md):
 * they have no password, so the app signs in with Apple / Google again and sends that fresh ID token as proof. We sign
 * in with it on a throwaway client (nothing saved); it only counts if it signs in as the very same account.
 */
export type ProviderProof = { provider: "apple" | "google"; idToken: string; nonce?: string; authorizationCode?: string };

const MAX = 8000;
const text = (value: unknown) => (typeof value === "string" && value.length > 0 && value.length <= MAX ? value : undefined);

export function parseProviderProof(body: unknown): ProviderProof | null {
  const record = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const provider = record.provider;
  const idToken = text(record.idToken);
  if ((provider !== "apple" && provider !== "google") || !idToken) return null;
  const proof: ProviderProof = { provider, idToken };
  const nonce = text(record.nonce), authorizationCode = text(record.authorizationCode);
  if (nonce) proof.nonce = nonce;
  if (authorizationCode) proof.authorizationCode = authorizationCode;
  return proof;
}

type IdTokenSignIn = (proof: ProviderProof) => Promise<{ userId: string; accessToken: string } | null>;

const defaultIdTokenSignIn: IdTokenSignIn = async (proof) => {
  const client = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_ANON_KEY!, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data, error } = await client.auth.signInWithIdToken({ provider: proof.provider, token: proof.idToken, nonce: proof.nonce });
  if (error || !data.session || !data.user) return null;
  return { userId: data.user.id, accessToken: data.session.access_token };
};

/** The `sub` (the Apple / Google account id) inside an ID token. Read only, not verified: the sign-in verifies it. */
export function tokenSubject(idToken: string): string | null {
  try {
    const sub = (JSON.parse(Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8")) as { sub?: unknown }).sub;
    return typeof sub === "string" && sub ? sub : null;
  } catch {
    return null;
  }
}

/**
 * The same fresh-sign-in request shape as requestWithFreshSignIn (password), or null unless it is this account.
 * `knownSubjects` = this account's own Apple / Google account ids (its identities for proof.provider): a token for any
 * other Apple / Google account is refused BEFORE signing in, because a sign-in with an unknown account would create a
 * brand-new Balata login.
 */
export async function requestWithFreshProviderSignIn(accountId: string, proof: ProviderProof, signIn: IdTokenSignIn = defaultIdTokenSignIn, knownSubjects: string[] = []): Promise<Request | null> {
  const subject = tokenSubject(proof.idToken);
  if (!subject || !knownSubjects.includes(subject)) return null;
  const signedIn = await signIn(proof).catch(() => null);
  if (!signedIn || signedIn.userId !== accountId) return null;
  return new Request("http://internal/account/delete", { method: "POST", headers: { authorization: `Bearer ${signedIn.accessToken}` } });
}
