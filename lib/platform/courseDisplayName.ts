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

/**
 * A course name too long for one line, as two (owner 2026-12-23, the course page): the club, then the course.
 * "Mission Hills Country Club - Pete Dye Challenge" -> ["Mission Hills CC", "Pete Dye Challenge"]. Splits at the original
 * dash first, then after a "CC" / "GC" in the middle, then at the word break that makes the two lines most even.
 * A one-word name stays one line.
 */
export function courseNameLines(name: string | null | undefined): string[] {
  const original = (name ?? "").replace(/\s+/g, " ").trim();
  const dash = original.split(/\s+[-–—]\s+|\s*[–—]\s*/);
  if (dash.length === 2 && dash[0] && dash[1]) return [courseDisplayName(dash[0]), courseDisplayName(dash[1])];
  const shown = courseDisplayName(original);
  const words = shown.split(" ");
  if (words.length < 2) return [shown];
  const club = words.findIndex((word, i) => i > 0 && i < words.length - 1 && /^(CC|GC)$/.test(word));
  const at = club > 0 ? club + 1 : words.reduce((best, _, i) => {
    if (i === 0) return best;
    const gap = Math.abs(words.slice(0, i).join(" ").length - words.slice(i).join(" ").length);
    const bestGap = Math.abs(words.slice(0, best).join(" ").length - words.slice(best).join(" ").length);
    return gap < bestGap ? i : best;
  }, 1);
  return [words.slice(0, at).join(" "), words.slice(at).join(" ")];
}
