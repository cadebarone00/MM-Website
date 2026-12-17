// The Balata email list (project_specs.md "Email list with topics from the website Notify me box", owner 2026-12-17).
// Pure rules only (no network): the topics, the exact checkbox wording, and the shapes sent to Resend.
// The Resend calls live in emailListServer.ts.

/** The exact checkbox words a visitor sees. Saved with every yes as proof of what they agreed to. */
export const OPT_IN_WORDING = "Also email me Balata news, features, and golf games. Unsubscribe anytime.";

/** Where pre-checkbox waitlist signups came from (owner decision 2026-12-17: treat them as a yes). */
export const BACKFILL_SOURCE = "waitlist before checkbox (owner decision 2026-12-17)";

/** The topics people can turn on or off on Resend's preferences page. Names max 50 characters, descriptions max 200. */
export const EMAIL_TOPICS = [
  { name: "Launch & big news", description: "The Balata app launch and major announcements." },
  { name: "New features", description: "What's new in Balata." },
  { name: "Golf games & tips", description: "Balata Press and other games to try on your next round." },
  { name: "Events", description: "Tournaments, leagues and Balata Live events." },
] as const;

/** Only a real `true` counts as a yes. A missing, "true", 1 or anything else is a no. */
export const readOptIn = (value: unknown) => value === true;

/** "website:/about" from the page the box was on; "website" when unknown. Keeps proof short and never stores a query string. */
export function optInSource(referer: string | null): string {
  try {
    const path = new URL(referer ?? "").pathname;
    return `website:${path.slice(0, 200)}`;
  } catch {
    return "website";
  }
}

export type ResendTopic = { id: string; name: string };

/** Topic IDs by name from Resend's GET /topics answer, plus which of our topics are missing there. */
export function matchTopics(json: unknown): { ids: Record<string, string>; missing: string[] } {
  const data = (json as { data?: unknown } | null)?.data;
  if (!Array.isArray(data)) throw new Error("Unexpected topics answer from Resend");
  const ids: Record<string, string> = {};
  for (const row of data as Partial<ResendTopic>[]) {
    if (typeof row?.id === "string" && typeof row?.name === "string") ids[row.name] = row.id;
  }
  return { ids, missing: EMAIL_TOPICS.map(topic => topic.name).filter(name => !ids[name]) };
}

/** Body for creating a topic. "opt_out" default = only people who said yes get it; "public" = shown on the preferences page. */
export const topicBody = (topic: (typeof EMAIL_TOPICS)[number]) => ({ name: topic.name, description: topic.description, default_subscription: "opt_out", visibility: "public" });

/** Every topic switched on, for a person who ticked the box. */
export const allTopicsOn = (topicIds: string[]) => topicIds.map(id => ({ id, subscription: "opt_in" as const }));

/** Body for creating a contact in Resend with every topic on. */
export const contactBody = (email: string, topicIds: string[]) => ({ email, unsubscribed: false, topics: allTopicsOn(topicIds) });
