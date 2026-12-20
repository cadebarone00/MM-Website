import { readFileSync, writeFileSync } from "node:fs";
import type { ImportedTrip } from "../../lib/platform/pastTripModel.ts";
import { importedRecTrip } from "../../lib/platform/tripRecords/fromImported.ts";
import { samePeople } from "../../lib/platform/tripRecords/people.ts";
import { tripRecords } from "../../lib/platform/tripRecords/records.ts";
import type { Fix } from "../../lib/platform/tripRecords/types.ts";

/** The app's own calculation over the dumped trips → out/records/app.json, compared by audit.py and shown by report.mts. */
type Raw = { id: string; results: ImportedTrip; accounts: Record<string, string> };
const raw = JSON.parse(readFileSync("out/records/trips.json", "utf8")) as Raw[];
writeFileSync("out/records/all.json", JSON.stringify(raw));
const fixes: Fix[] = [];
const trips = samePeople(raw.map((t) => importedRecTrip(t.id, t.results, t.accounts, fixes)));
const names = Object.assign({}, ...trips.map((t) => t.names));
writeFileSync("out/records/app.json", JSON.stringify({ names, years: Object.fromEntries(trips.map((t) => [t.id, t.year])), fixes,
  scopes: { all: tripRecords(trips), ...Object.fromEntries(trips.map((t) => [t.year, tripRecords([t])])) } }));
const all = tripRecords(trips), year = Object.fromEntries(trips.map((t) => [t.id, t.year]));
if (process.argv.includes("--print")) for (const r of all) console.log(`${r.section} | ${r.name} | ${r.rows.slice(0, 4).map((x) => `${x.text} ${x.who.map((w) => (names[w] ?? w).split(" ")[0]).join("+")}${x.course ? ` @${x.course.slice(-22)}` : ""}${x.trip ? ` ${year[x.trip]}` : ""}${x.round ? ` R${x.round}` : ""}${x.holes && x.holes.length < 7 ? ` h${x.holes}` : ""}`).join(" ; ") || "UNCLAIMED"} (${r.total})`);
console.log(all.length, "records;", all.filter((r) => !r.rows.length).length, "unclaimed; people without an account:", Object.keys(names).filter((n) => n.startsWith("name:")));
