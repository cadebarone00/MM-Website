/// <reference types="node" />
import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import test from "node:test";

// Owner report 2026-12-03: a new tester opened the TestFlight app straight onto Messages ("Log in first") with no way
// to sign in, because messages.tsx wasn't listed in the root layout. A screen that isn't listed under a
// Stack.Protected guard is open to everyone, and a signed-out person can land on it. Every screen must be listed.
const appDir = join(import.meta.dirname, "..", "app");

function screens(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name.startsWith("(") ? [] : screens(path); // (tabs) has its own layout
    if (!name.endsWith(".tsx") || name.startsWith("_") || name.startsWith("+")) return [];
    return [relative(appDir, path).replace(/\\/g, "/").replace(/\.tsx$/, "")]; // Windows paths use \ (the layout uses /)
  });
}

test("every screen is listed in the root layout, so none is open when signed out", () => {
  const layout = readFileSync(join(appDir, "_layout.tsx"), "utf8");
  const listed = new Set([...layout.matchAll(/<Stack\.Screen name="([^"]+)"/g)].map((m) => m[1]));
  const missing = screens(appDir).filter((s) => !listed.has(s));
  assert.deepEqual(missing, [], `add these to src/app/_layout.tsx under the right Stack.Protected guard: ${missing.join(", ")}`);
});
