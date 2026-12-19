/** Who hears that a tee or pin was set: the trip's listed pin setters, except the person who set it. Pure, so tests can import it. */
export function markerSetRecipients(pinSetters: string[], actorProfileId: string): string[] {
  return [...new Set(pinSetters)].filter((id) => id !== actorProfileId);
}
