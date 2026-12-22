import "server-only";
import { OAUTH_PROVIDERS, websiteProviders, type OAuthProvider } from "./oauth";

/**
 * Which of Google / Apple the WEBSITE offers: turned on in this Supabase project (its public /auth/v1/settings) AND
 * listed in WEBSITE_OAUTH_PROVIDERS (websiteProviders). Buttons only show for these. Any failure = none.
 */
export async function enabledOAuthProviders(): Promise<OAuthProvider[]> {
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) return [];
  try {
    const res = await fetch(`${process.env.SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.SUPABASE_ANON_KEY }, cache: "no-store", signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return [];
    const external = ((await res.json()) as { external?: Record<string, unknown> }).external ?? {};
    return websiteProviders(OAUTH_PROVIDERS.filter((provider) => external[provider] === true), process.env.WEBSITE_OAUTH_PROVIDERS);
  } catch {
    return [];
  }
}
