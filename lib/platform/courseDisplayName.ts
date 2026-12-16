/**
 * Presentation-only course name cleanup (owner rule 2026-12-16, project_specs.md "Short course names everywhere").
 * The saved name never changes; every screen shows it through this.
 *   "Golf Course"  -> removed       "Pebble Beach Golf Course" -> "Pebble Beach"
 *   "Golf Club"    -> "GC"          "Riviera Golf Club"        -> "Riviera GC"
 *   "Country Club" -> "CC"          "Oak Hills Country Club"   -> "Oak Hills CC"
 *   any dash       -> a space       "Winston-Salem GC"         -> "Winston Salem GC"
 * If nothing would be left, the original (trimmed) name is shown.
 */
export function courseDisplayName(name: string | null | undefined): string {
  const original = (name ?? "").replace(/\s+/g, " ").trim();
  const short = original
    .replace(/[-‐-―]/g, " ")
    .replace(/\bgolf\s+course\b/gi, " ")
    .replace(/\bgolf\s+club\b/gi, "GC")
    .replace(/\bcountry\s+club\b/gi, "CC")
    .replace(/\s+,/g, ",")
    .replace(/\s+/g, " ")
    .replace(/^[\s,]+|[\s,]+$/g, "");
  return short || original;
}
