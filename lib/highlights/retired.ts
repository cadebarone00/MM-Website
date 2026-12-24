/**
 * Highlights / Travel rules that never send (owner 2026-12-24, project_specs.md "Notification clean-up"): each one is
 * already said by a real notification, so sending it too would be a double. They stay in the sheet's history but are
 * hidden from the admin test list and dropped by the engine.
 */
export const RETIRED_RULES: Record<string, string> = {
  "HL-040": "Round is live says it",
  "HL-042": "Round final says it",
  "HL-043": "Round is live says it (final round wording)",
  "HL-045": "Trip final says it",
  "TR-011": "Night before a round says it",
  "TR-012": "Tee time soon says it",
  "TR-013": "Tee time changed says it",
  "TR-014": "Your match is set says it",
  "TR-019": "Plan changed says it",
  "TR-020": "Organizer message says it",
  "TR-021": "Plan cancelled says it",
};

export const isRetiredRule = (ruleId: string) => ruleId in RETIRED_RULES;

/** Big Moments skipped when the trip just finished in the same save: Trip final already says who won. */
export const SKIP_WHEN_TRIP_FINAL = new Set(["HL-027", "HL-039"]);
