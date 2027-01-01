"use client";

import { useEffect, useMemo, useState } from "react";
import { LiveEventPage } from "@/components/tap-in/LiveEventPage";
import { BOARD_KINDS, BOARD_STAGES, sampleLiveBoard, type BoardKind, type BoardStage } from "@/lib/dev/sampleLiveBoard";

/** DEV ONLY: Balata Live's Board for every kind of trip, before, during and after. */
export function DevLiveBoard({ kind, stage, maroon, year }: { kind: BoardKind; stage: BoardStage; maroon: boolean; year?: number }) {
  const sample = useMemo(() => sampleLiveBoard(kind, stage, new Date().toLocaleDateString("en-CA"), year, maroon ? "The Maroon Masters" : undefined), [kind, stage, year, maroon]);
  const link = (k: string, s: string) => `/dev/live/board?kind=${k}&stage=${s}${maroon ? "" : "&maroon=0"}${year ? `&year=${year}` : ""}`;
  // Opens dark whatever this browser has saved; the switch only changes this page (nothing is stored).
  const [light, setLight] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    if (light) root.setAttribute("data-mode", "light"); else root.removeAttribute("data-mode");
  }, [light]);
  return <div suppressHydrationWarning>
    <nav aria-label="Samples" style={{ display: "flex", flexWrap: "wrap", gap: 10, padding: "8px 16px", background: "#0b1e17", color: "#fbf8f1", font: "13px sans-serif" }}>
      {BOARD_KINDS.map((k) => <a key={k} href={link(k, stage)} style={{ color: k === kind ? "#c9a86e" : "inherit" }}>{k}</a>)}<span>|</span>
      {Object.keys(BOARD_STAGES).map((s) => <a key={s} href={link(kind, s)} style={{ color: s === stage ? "#c9a86e" : "inherit" }}>{s}</a>)}
      <span>|</span><button type="button" onClick={() => setLight(!light)} style={{ all: "unset", cursor: "pointer", textDecoration: "underline" }}>{light ? "Show dark" : "Show light"}</button>
    </nav>
    <LiveEventPage code="WBOARD" sample={sample} theme={maroon ? "maroon" : "green"} />
  </div>;
}
