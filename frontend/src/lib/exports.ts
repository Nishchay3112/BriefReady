import type { AnalysisResponse, RequirementItem, RequirementStatus } from "../types/api";
import type { LocalDeliverable, LocalQuestion } from "../types/workspace";
import { CATEGORY_LABELS, QUESTION_PRIORITIES, QUESTION_PRIORITY_LABELS } from "./format";

export interface ExportData {
  analysis: AnalysisResponse;
  replies: string[];
  brief: string;
  deliverables: LocalDeliverable[];
  questions: LocalQuestion[];
}

export type ExportFormat = "markdown" | "whatsapp" | "email" | "brief" | "questions";

const byStatus = (reqs: RequirementItem[], status: RequirementStatus) =>
  reqs.filter((r) => r.status === status);

const cleanQuestions = (qs: LocalQuestion[]) => qs.filter((q) => q.question.trim());

// Questions grouped by priority, numbered continuously.
export function questionsText(qs: LocalQuestion[], style: "plain" | "whatsapp" = "plain"): string {
  const lines: string[] = [];
  let n = 1;
  for (const p of QUESTION_PRIORITIES) {
    const group = cleanQuestions(qs).filter((q) => q.priority === p);
    if (!group.length) continue;
    const heading = `${p} - ${QUESTION_PRIORITY_LABELS[p]}`;
    lines.push(style === "whatsapp" ? `*${heading}*` : heading);
    for (const q of group) lines.push(`${n++}. ${q.question.trim()}`);
    lines.push("");
  }
  return lines.join("\n").trim();
}

const quoteBlock = (text: string) =>
  text
    .split("\n")
    .map((l) => `> ${l}`.trimEnd())
    .join("\n");

function verification(r: RequirementItem): string {
  if (r.quote_verified === true) return "quote verified by BriefReady backend";
  if (r.quote_verified === false) return "quote NOT verified";
  return "";
}

export function markdownExport(d: ExportData): string {
  const { analysis: a } = d;
  const out: string[] = ["# Project brief", ""];
  out.push("_Generated with BriefReady. Quotes are checked by the backend; review everything before sharing._", "");

  out.push("## Original client request", "", quoteBlock(a.original_request), "");
  d.replies.forEach((r, i) => out.push(`### Client reply ${i + 1}`, "", quoteBlock(r), ""));

  const risk = a.scope_risk;
  const b = risk.breakdown;
  out.push(
    `## Scope risk: ${risk.risk_level.toUpperCase()} (${risk.score}/100)`,
    "",
    `- Deadline: ${b.deadline_points}/25`,
    `- Definition of done: ${b.definition_of_done_points}/25`,
    `- Content owner: ${b.content_owner_points}/20`,
    `- Budget and constraints: ${b.budget_constraints_points}/15`,
    `- Pages and features: ${b.pages_features_points}/15`,
    "",
  );

  out.push("## Draft brief", "", "```text", d.brief.trim(), "```", "");

  const groups: [RequirementStatus, string][] = [
    ["confirmed", "Confirmed"],
    ["unclear", "Unclear"],
    ["missing", "Missing (to be confirmed)"],
  ];
  out.push("## Requirements", "");
  for (const [status, label] of groups) {
    const items = byStatus(a.requirements, status);
    out.push(`### ${label} (${items.length})`, "");
    if (!items.length) out.push("- None", "");
    for (const r of items) {
      out.push(`- **${r.item}** (${CATEGORY_LABELS[r.category]})`);
      if (status === "missing") out.push("  - To be confirmed.");
      if (r.source_quote) {
        const v = verification(r);
        out.push(`  - Client said: "${r.source_quote}"${v ? ` (${v})` : ""}`);
      }
      if (r.vague_terms.length) out.push(`  - Vague wording: ${r.vague_terms.join(", ")}`);
      if (r.verification_warning) out.push(`  - Warning: ${r.verification_warning}`);
    }
    if (items.length) out.push("");
  }

  out.push("## Deliverables checklist", "");
  const dels = d.deliverables.filter((x) => x.title.trim());
  if (!dels.length) out.push("- None");
  dels.forEach((x) => out.push(`- [${x.completed ? "x" : " "}] ${x.title.trim()}`));
  out.push("");

  out.push("## Questions for the client", "");
  const qs = questionsText(d.questions);
  out.push(qs || "No questions.");
  return out.join("\n").trim() + "\n";
}

export function whatsappExport(d: ExportData): string {
  const confirmed = byStatus(d.analysis.requirements, "confirmed").slice(0, 8);
  const lines = ["Hi! Thanks for sending this over. Here's what I've understood so far, plus a few questions before I start.", ""];
  if (confirmed.length) {
    lines.push("*What I've understood*");
    confirmed.forEach((r) => lines.push(`• ${r.item}`));
    lines.push("");
  }
  const qs = questionsText(d.questions, "whatsapp");
  if (qs) lines.push("*Questions*", "", qs, "");
  lines.push("Thanks!");
  return lines.join("\n");
}

export function emailExport(d: ExportData): string {
  const reqs = d.analysis.requirements;
  const confirmed = byStatus(reqs, "confirmed");
  const open = reqs.filter((r) => r.status !== "confirmed");
  const lines = [
    "Subject: A few questions before I start your project",
    "",
    "Hi [Client name],",
    "",
    "Thanks for sending over the details. Here is what I've understood so far.",
    "",
  ];
  if (confirmed.length) {
    lines.push("What's confirmed:");
    confirmed.forEach((r) => lines.push(`- ${r.item}`));
    lines.push("");
  }
  if (open.length) {
    lines.push("Still to be confirmed:");
    open.forEach((r) => lines.push(`- ${r.item}`));
    lines.push("");
  }
  const qs = questionsText(d.questions);
  if (qs) lines.push("To move forward, could you answer these?", "", qs, "");
  lines.push("Once I have your answers I can confirm the scope with you.", "", "Best regards,", "[Your name]");
  return lines.join("\n");
}

export function buildExport(format: ExportFormat, d: ExportData): string {
  switch (format) {
    case "markdown":
      return markdownExport(d);
    case "whatsapp":
      return whatsappExport(d);
    case "email":
      return emailExport(d);
    case "brief":
      return d.brief.trim();
    case "questions":
      return questionsText(d.questions);
  }
}
