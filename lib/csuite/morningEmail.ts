/**
 * The 7:00 AM morning email (design section 5). Written with Claude's write-up when it arrived, or a plain version
 * built from the agents' own sentences when it didn't. Every bit of text is escaped in the HTML.
 */
import type { AgentReport } from "./factSheet.ts";
import type { Writeup } from "./writeup.ts";

const escape = (value: string) => value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

const dayName = (date: string) => {
  const d = new Date(`${date}T12:00:00Z`);
  return d.toLocaleDateString("en-US", { timeZone: "UTC", weekday: "long", month: "short", day: "numeric" }).replace(",", "");
};

/** Plain sentences an agent's own facts carry, for the version without Claude: QC's lost-point reasons. */
function plainBullets(report: AgentReport): string[] {
  const groups = Array.isArray(report.facts.groups) ? (report.facts.groups as { lost?: unknown }[]) : [];
  return groups.flatMap((g) => (Array.isArray(g.lost) ? g.lost.filter((x): x is string => typeof x === "string") : [])).slice(0, 6);
}

type Block = { kind: "p"; text: string } | { kind: "h"; text: string } | { kind: "ol" | "ul"; items: string[] } | { kind: "link"; text: string; href: string };

export function buildMorningEmail(input: { date: string; writeup: Writeup | null; reports: AgentReport[]; waitingCount: number; queueUrl: string }): { subject: string; html: string; text: string } {
  const { writeup, waitingCount } = input;
  const waitingWords = waitingCount === 0 ? "all quiet" : `${waitingCount} ${waitingCount === 1 ? "thing" : "things"} waiting on you`;
  const subject = `Balata morning report, ${dayName(input.date)} (${waitingWords})`;

  const blocks: Block[] = [{ kind: "p", text: "Morning Cade and Cam," }];
  if (writeup) {
    blocks.push({ kind: "p", text: writeup.opening });
    if (writeup.topFive.length) {
      blocks.push({ kind: "h", text: "Your top 5 for today" });
      blocks.push({ kind: "ol", items: writeup.topFive.map((t) => t.text) });
    }
  } else {
    blocks.push({ kind: "p", text: "Claude's write-up didn't run today, so this is the plain version." });
  }
  blocks.push({ kind: "p", text: waitingCount === 0 ? "Nothing is waiting for your OK right now." : `${waitingCount} ${waitingCount === 1 ? "thing is" : "things are"} waiting for your OK on the dashboard.` });
  blocks.push({ kind: "link", text: "Open the queue", href: input.queueUrl });

  for (const report of input.reports) {
    if (!report.ran || report.score === null) {
      blocks.push({ kind: "h", text: report.label });
      blocks.push({ kind: "p", text: `The ${report.label.toLowerCase()} didn't run this morning.` });
      continue;
    }
    blocks.push({ kind: "h", text: `${report.label}: ${report.score} out of ${report.max}` });
    const written = writeup?.sections.find((s) => s.agent === report.agent)?.bullets;
    const bullets = written?.length ? written : plainBullets(report);
    if (bullets.length) blocks.push({ kind: "ul", items: bullets });
  }
  blocks.push({ kind: "p", text: writeup?.writerMinutes ? `Balata HQ. Today's write-up took about ${writeup.writerMinutes} minutes.` : "Balata HQ" });

  const text = blocks.map((b) => {
    if (b.kind === "ol") return b.items.map((x, i) => `${i + 1}. ${x}`).join("\n");
    if (b.kind === "ul") return b.items.map((x) => `  • ${x}`).join("\n");
    if (b.kind === "link") return `${b.text}: ${b.href}`;
    return b.text;
  }).join("\n\n");

  const style = { p: "margin:0 0 14px;font:16px/1.5 Georgia,serif;color:#2B2B2B", h: "margin:22px 0 8px;font:bold 18px Georgia,serif;color:#5A1F2B" };
  const html = `<div style="background:#F7F3EA;padding:24px 16px"><div style="max-width:600px;margin:0 auto">${blocks.map((b) => {
    if (b.kind === "h") return `<h2 style="${style.h}">${escape(b.text)}</h2>`;
    if (b.kind === "ol" || b.kind === "ul") return `<${b.kind} style="${style.p};padding-left:22px">${b.items.map((x) => `<li style="margin-bottom:8px">${escape(x)}</li>`).join("")}</${b.kind}>`;
    if (b.kind === "link") return `<p style="${style.p}"><a href="${escape(b.href)}" style="display:inline-block;background:#5A1F2B;color:#F7F3EA;padding:10px 18px;border-radius:8px;text-decoration:none">${escape(b.text)}</a></p>`;
    return `<p style="${style.p}">${escape(b.text)}</p>`;
  }).join("")}</div></div>`;

  return { subject, html, text };
}
