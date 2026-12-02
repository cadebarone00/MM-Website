const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** The time beside a chat on the Messages page: "9:05 AM" today, "Tue" within the last 6 days, else "Nov 20". */
export function chatTime(iso: string, now: Date = new Date()): string {
  const at = new Date(iso);
  if (Number.isNaN(at.getTime())) return "";
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  if (at.getTime() >= startOfToday) {
    const h = at.getHours() % 12 || 12;
    return `${h}:${String(at.getMinutes()).padStart(2, "0")} ${at.getHours() < 12 ? "AM" : "PM"}`;
  }
  if (at.getTime() >= startOfToday - 6 * 86400000) return DAYS[at.getDay()];
  return `${MONTHS[at.getMonth()]} ${at.getDate()}`;
}
