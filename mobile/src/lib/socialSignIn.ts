import { useEffect, useState } from "react";
import { Platform } from "react-native";
import * as AppleAuthentication from "expo-apple-authentication";
import * as Crypto from "expo-crypto";
import { supabase } from "~/lib/supabase.ts";
import { authSend } from "~/lib/authApi.ts";
import { cancelledError, providersFromSettings, randomNonce, type SocialResult } from "~/lib/socialSignInCore.ts";

/**
 * Sign in with Apple / Google in the app (owner 2026-12-21, docs/superpowers/specs/2026-12-21-app-apple-google-sign-in-design.md).
 * The phone's own sheet (Apple: Face ID + Hide My Email; Google: the account picker) gives an ID token, and Supabase
 * signs in with it on the app's own client, so the login lands where every other login does. iPhone only for launch.
 * The Google module is loaded only when this build has the Google plugin (its client ids are set), so builds without it
 * never touch it.
 */
const GOOGLE_IOS_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID;
const GOOGLE_WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
const googleConfigured = Platform.OS === "ios" && !!GOOGLE_IOS_CLIENT_ID && !!GOOGLE_WEB_CLIENT_ID;

export type Provider = "apple" | "google";
export type Proof = { provider: Provider; idToken: string; nonce?: string; authorizationCode?: string };
export type ProofResult = { proof: Proof; fullName?: string } | "cancelled" | { error: string };

/** Which pills to show: the phone can do it AND Supabase has it switched on. Anything failing = no pill. */
export function useSocialProviders(): { apple: boolean; google: boolean } {
  const [on, setOn] = useState({ apple: false, google: false });
  useEffect(() => {
    if (Platform.OS !== "ios") return;
    let alive = true;
    const url = process.env.EXPO_PUBLIC_SUPABASE_URL, anonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
    if (!url || !anonKey) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    void (async () => {
      try {
        const [settings, appleReady] = await Promise.all([
          fetch(`${url}/auth/v1/settings`, { headers: { apikey: anonKey }, signal: controller.signal }).then((r) => (r.ok ? r.json() : null)),
          AppleAuthentication.isAvailableAsync().catch(() => false),
        ]);
        const supabaseOn = providersFromSettings(settings);
        if (alive) setOn({ apple: supabaseOn.apple && appleReady, google: supabaseOn.google && googleConfigured });
      } catch {
        // No pills: email sign-in still works.
      } finally {
        clearTimeout(timer);
      }
    })();
    return () => { alive = false; clearTimeout(timer); controller.abort(); };
  }, []);
  return on;
}

/** Apple's sheet → a fresh ID token (+ authorization code, used to cancel the Apple link if the account is deleted). */
export async function appleProof(): Promise<ProofResult> {
  try {
    const nonce = randomNonce(Crypto.getRandomBytes(16));
    const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, nonce);
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [AppleAuthentication.AppleAuthenticationScope.FULL_NAME, AppleAuthentication.AppleAuthenticationScope.EMAIL],
      nonce: hashed,
    });
    if (!credential.identityToken) return { error: "Apple didn't finish the sign-in." };
    // Apple shares the name only the very first time.
    const fullName = [credential.fullName?.givenName, credential.fullName?.familyName].filter(Boolean).join(" ").trim() || undefined;
    return { proof: { provider: "apple", idToken: credential.identityToken, nonce, authorizationCode: credential.authorizationCode ?? undefined }, fullName };
  } catch (error) {
    return cancelledError(error) ? "cancelled" : { error: "Apple sign-in didn't work." };
  }
}

/** Google's account picker → a fresh ID token. */
export async function googleProof(): Promise<ProofResult> {
  if (!googleConfigured) return { error: "Google sign-in isn't set up in this build." };
  try {
    const { GoogleSignin, isSuccessResponse } = require("@react-native-google-signin/google-signin") as typeof import("@react-native-google-signin/google-signin");
    GoogleSignin.configure({ iosClientId: GOOGLE_IOS_CLIENT_ID, webClientId: GOOGLE_WEB_CLIENT_ID });
    // Always let the person pick the account (shared phones), like the website's prompt=select_account.
    await GoogleSignin.signOut().catch(() => undefined);
    const response = await GoogleSignin.signIn();
    if (!isSuccessResponse(response)) return "cancelled";
    const idToken = response.data.idToken;
    if (!idToken) return { error: "Google didn't finish the sign-in." };
    return { proof: { provider: "google", idToken } };
  } catch (error) {
    return cancelledError(error) ? "cancelled" : { error: "Google sign-in didn't work." };
  }
}

/**
 * Sign in (or sign up) with Apple / Google: the proof, then Supabase on the app's client, then make sure the profile
 * exists (/api/account/initialize, like the website does after any sign-in). The auth context sees the new login.
 */
export async function signInWithProvider(provider: Provider): Promise<{ result: SocialResult; fullName?: string }> {
  const got = provider === "apple" ? await appleProof() : await googleProof();
  if (got === "cancelled" || "error" in got) return { result: got };
  // Before signing in: the moment the login lands, the app may open the name step, and Apple shares the name only once.
  rememberAppleName(got.fullName);
  const { data, error } = await supabase.auth.signInWithIdToken({ provider, token: got.proof.idToken, nonce: got.proof.nonce });
  if (error || !data.session) return { result: { error: error?.message ?? "We couldn't sign you in." } };
  await authSend("/api/account/initialize", {}, data.session.access_token).catch(() => undefined);
  return { result: "ok", fullName: got.fullName };
}

// The name Apple shared (only on the first sign-in), offered on the name step.
let appleName: string | null = null;
export const rememberAppleName = (name: string | undefined) => { if (name) appleName = name; };
/** Read it (any number of times, so a remount keeps it); the name step clears it once saved. */
export const appleNameSuggestion = (): string | null => appleName;
export const clearAppleName = () => { appleName = null; };
