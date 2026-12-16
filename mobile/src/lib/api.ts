import { supabase } from "./supabase.ts";
import { NETWORK_ERROR, parseApiReply, type ApiResult } from "./apiReply.ts";
import { absoluteUrl, parseJsonReply, type JsonResult } from "./jsonReply.ts";
import { mockReply } from "./mockTripServer.ts";
import { draftReply } from "./draftTripServer.ts";
import { mockScoringReply } from "./mockScoringServer.ts";
import { mockTwoPlayerReply } from "./mockTwoPlayer.ts";
import { mockLiveRoundReply, mockLiveRoundWrite } from "./mockLiveRoundServer.ts";

// The www address: balatagolfapp.com (and the old themaroon.site) redirect there, and a redirect drops the Authorization header.
const apiUrl = (process.env.EXPO_PUBLIC_API_URL ?? "https://www.balatagolfapp.com").replace(/\/$/, "");
const TIMEOUT_MS = 15000;
const SIGNED_OUT = "You're signed out. Sign in again.";

/** A link people can open (invites, join links): the live website + a path. */
export const shareUrl = (path: string) => absoluteUrl(apiUrl, path);

/** An image or file the server gives as a website path ("/schedule/x.webp"), as a full link. */
export const assetUrl = (path: string) => absoluteUrl(apiUrl, path);

/** The signed-in person's login token, refreshed by Supabase when needed. */
async function token(expectedAccount?: string): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  if (expectedAccount && data.session?.user.id !== expectedAccount) return null;
  return data.session?.access_token ?? null;
}

async function send(path: string, init: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown }, auth: string, signal?: AbortSignal) {
  // Trip simulator: calls for its made-up trip are answered inside the app, never by the real server.
  // Scoring simulators (Import Round / Play): their saves are answered inside the app too.
  // Live round simulator: its made-up friends' live rounds and profiles are answered inside the app too.
  // Trip onboarding: the new trip's Settings pages save into a draft on the phone until Create Trip.
  const pretend = mockReply(path, init.method ?? "GET", init.body) ?? draftReply(path, init.method ?? "GET", init.body) ?? mockTwoPlayerReply(path, init.method ?? "GET", init.body) ?? mockScoringReply(path, init.method ?? "GET", init.body) ?? mockLiveRoundReply(path, init.method ?? "GET") ?? mockLiveRoundWrite(path, init.method ?? "GET", init.body);
  if (pretend) return pretend;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener("abort", onAbort);
  try {
    const response = await fetch(`${apiUrl}${path}`, {
      method: init.method ?? "GET",
      headers: { Authorization: `Bearer ${auth}`, Accept: "application/json", ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}) },
      body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
      signal: controller.signal,
    });
    return { status: response.status, text: await response.text() };
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener("abort", onAbort);
  }
}

/** GET one of the server's /api/app/* routes ({ ok, data }) as the signed-in person. Never throws. */
export async function apiGet<T>(path: string): Promise<ApiResult<T>> {
  const auth = await token();
  if (!auth) return { ok: false, error: SIGNED_OUT };
  try {
    const { status, text } = await send(path, {}, auth);
    return parseApiReply<T>(status, text);
  } catch {
    return { ok: false, error: NETWORK_ERROR };
  }
}

/**
 * Call one of the website's own routes ({ ok: true, ...fields } / { ok: false, code, message }), e.g. /api/rounds/*,
 * /api/courses/*, as the signed-in person. `messages` turns a reply code into what the screen should say. Never throws;
 * an aborted call (a newer search replaced it) comes back as `{ ok: false, code: "aborted" }`.
 */
export async function apiJson<T>(path: string, init: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown; signal?: AbortSignal; messages?: Partial<Record<string, string>>; expectedAccount?: string } = {}): Promise<JsonResult<T>> {
  const auth = await token(init.expectedAccount);
  if (!auth) return { ok: false, error: SIGNED_OUT, code: "signed_out" };
  try {
    const { status, text } = await send(path, init, auth, init.signal);
    return parseJsonReply<T>(status, text, init.messages);
  } catch {
    if (init.signal?.aborted) return { ok: false, error: "", code: "aborted" };
    return { ok: false, error: NETWORK_ERROR, code: null };
  }
}

/**
 * Call a website route whose reply has no `ok` field (e.g. POST /api/golf-trips/join/<code> answers `{ status, tripId }`).
 * Gives back the HTTP status and the parsed JSON (null when it isn't JSON). Never throws; no connection = status 0.
 */
export async function apiRaw<T>(path: string, init: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown } = {}): Promise<{ status: number; body: T | null }> {
  const auth = await token();
  if (!auth) return { status: 401, body: null };
  try {
    const { status, text } = await send(path, init, auth);
    try { return { status, body: JSON.parse(text) as T }; } catch { return { status, body: null }; }
  } catch {
    return { status: 0, body: null };
  }
}

/**
 * Upload a photo picked on the phone (multipart form, field `photo`), e.g. POST /api/account/photo. Same reply
 * handling as apiJson. Never throws.
 */
export async function apiUpload<T>(path: string, photo: { uri: string; name: string; type: string }): Promise<JsonResult<T>> {
  const auth = await token();
  if (!auth) return { ok: false, error: SIGNED_OUT, code: "signed_out" };
  const form = new FormData();
  // React Native's FormData takes a { uri, name, type } file.
  form.append("photo", photo as unknown as Blob);
  const sent = await sendForm(path, form, auth);
  if (sent.status === 0) return { ok: false, error: NETWORK_ERROR, code: null };
  if (sent.status === 413) return { ok: false, error: "That photo is too big. Try another.", code: "too_big" };
  const reply = parseJsonReply<T>(sent.status, sent.text);
  if (!reply.ok && reply.error === NETWORK_ERROR && !reply.code) return { ok: false, error: `The photo service returned an unexpected response (${sent.status}). Please try again.`, code: "unexpected_response" };
  return reply;
}

/** Posts a picked file (field "file") plus text fields as a form, signed in (Import a trip → Upload scores, 2026-12-09). */
export async function apiUploadFile<T>(path: string, file: { uri: string; name: string; type: string }, fields: Record<string, string> = {}): Promise<JsonResult<T>> {
  const auth = await token();
  if (!auth) return { ok: false, error: SIGNED_OUT, code: "signed_out" };
  const form = new FormData();
  form.append("file", file as unknown as Blob);
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  const sent = await sendForm(path, form, auth);
  return sent.status === 0 ? { ok: false, error: NETWORK_ERROR, code: null } : parseJsonReply<T>(sent.status, sent.text);
}

/**
 * Sends a form with a file from the phone (owner 2026-12-15: photo uploads all failed with "Couldn't reach Balata").
 * Expo's fetch can't send a { uri } file part, so files go through React Native's own uploader (XMLHttpRequest),
 * which reads the file from the phone. Status 0 = no connection or timed out.
 */
function sendForm(path: string, form: FormData, auth: string): Promise<{ status: number; text: string }> {
  return new Promise((resolve) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `${apiUrl}${path}`);
    xhr.setRequestHeader("Authorization", `Bearer ${auth}`);
    xhr.setRequestHeader("Accept", "application/json");
    xhr.timeout = 60000;
    xhr.onload = () => resolve({ status: xhr.status, text: xhr.responseText ?? "" });
    xhr.onerror = () => resolve({ status: 0, text: "" });
    xhr.ontimeout = () => resolve({ status: 0, text: "" });
    xhr.send(form);
  });
}
