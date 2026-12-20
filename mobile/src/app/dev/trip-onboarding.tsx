import { useState } from "react";
import { router } from "expo-router";
import { SimButton, SimRow, SimulatorShell } from "~/components/dev/SimulatorShell.tsx";
import { ONBOARDING_STEPS, TripOnboarding, type OnboardingStep } from "~/components/trips/TripOnboarding.tsx";
import { useAuth } from "~/lib/auth.tsx";

const NAMES: Record<OnboardingStep, string> = { basics: "Start", timeline: "Timeline", rounds: "Rounds", competition: "Comp", flights: "Flights", hotel: "Hotel", car: "Car", friends: "Invite", invite: "Create" };

/**
 * Trip onboarding simulator (owner 2026-12-16): the real trip onboarding pages, with nothing saved. Type anything; the
 * Golf Schedule / Competition pages fill a pretend trip on the phone, and Create Trip only pretends. SIM jumps to a page
 * (with a made-up name, place and dates) or starts over.
 */
export default function TripOnboardingSim() {
  const { session } = useAuth();
  const [start, setStart] = useState<OnboardingStep>("basics");
  const [run, setRun] = useState(0);
  const jump = (step: OnboardingStep) => { setStart(step); setRun((n) => n + 1); };
  return (
    <SimulatorShell title="Trip onboarding simulator" ownsSafeArea controls={<>
      <SimRow label="Jump to" items={ONBOARDING_STEPS.map((s) => [s, NAMES[s]] as [OnboardingStep, string])} value={start} onChange={jump} />
      <SimButton label="Start over" onPress={() => jump("basics")} />
      <SimButton label="Close simulator" onPress={() => router.back()} />
    </>}>
      <TripOnboarding key={run} simulate simStart={start} profileId={session?.user.id ?? "sim-organizer"} displayName="You"
        onExit={() => router.back()} onCreated={() => router.back()} />
    </SimulatorShell>
  );
}
