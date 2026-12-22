/** Normalize user-entered city / state for literal course-library location matching. */
export function discoverLocation(input: string): { city: string; state: string | null } {
  const parts = input.trim().split(",").slice(0, 2).map(part => part.replace(/[%_()\\]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80));
  return { city: parts[0] ?? "", state: parts[1] || null };
}
