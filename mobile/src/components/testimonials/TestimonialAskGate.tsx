import { useEffect, useState } from "react";
import { TestimonialSheet } from "~/components/testimonials/TestimonialSheet.tsx";
import { showToast } from "~/components/Toast.tsx";
import { apiJson } from "~/lib/api.ts";
import { releaseFullScreen, takeFullScreen } from "~/lib/fullScreenTurn.ts";
import { MILESTONES, type TestimonialMilestone } from "~/lib/testimonialAsk.ts";

const DELAY_MS = 9000; // after any announcement and the notifications ask have had their turn

/**
 * The testimonial ask (project_specs.md "Feature: Testimonial collector"): after a milestone, the next time the tabs open,
 * the "Share a Review!" slide-up appears once. The server decides if and which milestone (and remembers it was shown).
 * Closing it = "not now". Never on top of another full-screen message (fullScreenTurn).
 */
export function TestimonialAskGate({ active }: { active: boolean }) {
  const [ask, setAsk] = useState<{ milestone: TestimonialMilestone; fullName: string } | null>(null);

  useEffect(() => {
    if (!active) return;
    let live = true;
    const timer = setTimeout(() => {
      // Take the turn BEFORE asking the server: it remembers an ask as "shown", so never ask while another message is up.
      if (!takeFullScreen("testimonial")) return;
      void apiJson<{ data?: { milestone: string | null; fullName?: string } }>("/api/app/testimonials/ask").then((r) => {
        const found = r.ok ? r.body.data : undefined;
        const milestone = MILESTONES.find((m) => m.id === found?.milestone)?.id;
        if (!live || !milestone) { releaseFullScreen("testimonial"); return; }
        setAsk({ milestone, fullName: found?.fullName ?? "" });
      });
    }, DELAY_MS);
    return () => { live = false; clearTimeout(timer); };
  }, [active]);

  if (!ask) return null;
  const finish = () => { setAsk(null); releaseFullScreen("testimonial"); };
  return <TestimonialSheet milestone={ask.milestone} fullName={ask.fullName}
    onClose={() => { void apiJson("/api/app/testimonials/ask", { method: "POST", body: { milestone: ask.milestone } }); finish(); }}
    onSend={async (entry) => {
      const r = await apiJson("/api/app/testimonials", { method: "POST", body: { ...entry, milestone: ask.milestone, permission: true } });
      if (!r.ok) return r.error || "Couldn't send your review. Please try again.";
      finish();
      showToast("Thank you for your review!");
      return null;
    }} />;
}
