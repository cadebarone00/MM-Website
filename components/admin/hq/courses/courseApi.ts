/** Small fetch helper for the HQ Courses pages. Every failure becomes an Error whose message can be shown as is. */
export const COURSE_API = "/api/admin/course-library";
export const NOT_SET_UP_NOTE = "Run supabase/course_map_features.sql to save your own shapes.";

export async function courseApi<T>(path: string, init?: { method?: "GET" | "POST" | "PUT" | "DELETE"; body?: unknown }): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${COURSE_API}${path}`, {
      method: init?.method ?? "GET", cache: "no-store",
      ...(init?.body !== undefined && { body: JSON.stringify(init.body), headers: { "Content-Type": "application/json" } }),
    });
  } catch {
    throw new Error("Couldn't reach the server. Check your connection and try again.");
  }
  const data = await response.json().catch(() => null) as (T & { error?: string }) | null;
  if (!response.ok || !data) throw new Error(data?.error ?? "Something went wrong. Try again.");
  return data;
}
