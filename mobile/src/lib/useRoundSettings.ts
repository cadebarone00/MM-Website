import { useCallback, useEffect, useRef, useState } from "react";
import type { RoundSettings, RoundSettingsChange } from "@/lib/platform/liveRoundSettings";
import type { RoundSettingsControls } from "~/components/friends/RoundSettings.tsx";
import { apiGet, apiJson } from "./api.ts";

/**
 * My own live round's switches (owner 2026-12-08): asks the server, which only answers the golfer. Anyone else's round
 * = null, so no gear. `onSaved` runs after every save (e.g. reload the comments, which hide when turned off).
 */
export function useRoundSettings(profileId: string, key: string | null, onSaved?: () => void): RoundSettingsControls | null {
  const [value, setValue] = useState<RoundSettings | null>(null);
  const [saving, setSaving] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const base = `/api/app/live-rounds/${encodeURIComponent(profileId)}/settings`;
  const keyRef = useRef(key);
  keyRef.current = key;

  const load = useCallback(async () => {
    if (!key) { setValue(null); return; }
    const reply = await apiGet<RoundSettings>(`${base}?key=${encodeURIComponent(key)}`);
    if (keyRef.current === key) setValue(reply.ok ? reply.data : null);
  }, [base, key]);
  useEffect(() => { void load(); }, [load]);

  const change = useCallback((body: RoundSettingsChange) => {
    if (!key || !value || saving) return;
    setSaving(true);
    setValue({ private: body.private ?? value.private, engagementOn: body.engagement ?? value.engagementOn });
    void apiJson<{ data?: RoundSettings }>(base, { method: "PATCH", body: { key, ...body } }).then((reply) => {
      setProblem(reply.ok ? null : reply.error || "Couldn't save that. Try again.");
      if (reply.ok && reply.body.data) setValue(reply.body.data); else void load();
      setSaving(false);
      onSaved?.();
    });
  }, [base, key, value, saving, load, onSaved]);

  return value ? { value, saving, problem, change } : null;
}
