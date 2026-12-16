/** Fictional design examples. Never merge these into operational responses. */
export const DEMO_SERIES = [24, 32, 28, 44, 39, 52, 49, 63, 56, 70, 66, 82, 75, 91, 87, 105, 99, 115, 109, 131, 120, 146, 140, 157, 150, 172, 163, 184];
export type DemoRecord = { id: string; name: string; category: string; status: string; value: string; date: string; progress?: number };
export type ModuleSlug = "growth" | "product-analytics" | "finance" | "partnerships" | "ads-manager" | "objectives" | "tasks" | "automations" | "reports" | "documents" | "settings";
const records = (prefix: string, items: [string, string, string, string][]): DemoRecord[] => items.map(([name, category, status, value], index) => ({ id: `${prefix}-${101 + index}`, name, category, status, value, date: `2026-12-${["02", "08", "12", "14"][index]}` }));
export const DEMO_RECORDS: Record<ModuleSlug, DemoRecord[]> = {
  growth: records("GR", [["Account creation", "Acquisition", "Illustrative", "1,284"], ["Account activation", "Activation", "Illustrative", "962"], ["First saved round", "Activation", "Illustrative", "621"]]),
  "product-analytics": records("PR", [["Golf trips", "Planning", "Illustrative", "248"], ["Saved rounds", "Play", "Illustrative", "3,842"], ["Leagues", "Competition", "Illustrative", "42"]]),
  finance: records("INV", [["Example launch sponsorship", "Sponsorship", "Reconciled", "$4,800"], ["Example travel commission", "Affiliate", "Review", "$1,240"], ["Example hosting expense", "Operating cost", "Reconciled", "−$320"]]),
  partnerships: records("PT", [["Example Equipment Co.", "Equipment", "Discovery", "$12,000"], ["Example Golf Travel", "Travel", "Proposal", "$8,500"], ["Example Resort Group", "Hospitality", "Review", "$18,000"], ["Example Apparel Studio", "Apparel", "Discovery", "$6,000"]]),
  "ads-manager": records("AD", [["Example spring collection", "Feed placement", "Draft", "$2,500"], ["Example weekend getaway", "Scoreboard", "Review", "$1,800"], ["Example season opener", "Feed placement", "Draft", "$4,000"]]),
  objectives: records("OBJ", [["Build a repeat-play habit", "Product", "On track", "68%"], ["Establish the partner pipeline", "Commercial", "At risk", "42%"], ["Create a dependable operating rhythm", "Operations", "On track", "81%"]]).map(row => ({ ...row, progress: Number.parseInt(row.value) })),
  tasks: records("HQ", [["Review partnership proposal", "Commercial", "In progress", "High"], ["Define activation milestone", "Product", "To do", "Medium"], ["Prepare weekly operating review", "Operations", "To do", "Medium"], ["Review creative specifications", "Commercial", "Done", "Low"]]),
  automations: records("AUTO", [["Weekly business digest", "Reporting", "Disabled", "Weekly"], ["Upcoming partner renewals", "Commercial", "Disabled", "Daily"], ["Objective check-in", "Operations", "Disabled", "Monthly"]]),
  reports: records("RPT", [["Executive operating review", "Business", "Draft", "Weekly"], ["Partner pipeline review", "Commercial", "Draft", "Monthly"], ["Product adoption summary", "Product", "Draft", "Monthly"]]),
  documents: records("DOC", [["Partnership brief", "Template", "Example", "Document"], ["Brand and placement guidelines", "Reference", "Example", "Guide"], ["Monthly business review", "Template", "Example", "Template"]]),
  settings: [],
};
export function filterDemoRecords(rows: DemoRecord[], query: string, status: string, range: string) {
  return rows.filter(row => `${row.name} ${row.id} ${row.category}`.toLowerCase().includes(query.toLowerCase()) && (status === "All statuses" || row.status === status) && (range !== "7" || row.date >= "2026-12-09"));
}
