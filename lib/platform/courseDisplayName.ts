/** Presentation-only course name cleanup. Preserve stored names; remove spaced separator dashes from display. */
export function courseDisplayName(name: string | null | undefined): string {
  return (name ?? "").replace(/\s+[-–—]\s+/g, " ").replace(/\s{2,}/g, " ").trim();
}
