import { ArrowRight, CircleCheck, CircleDashed, CircleHelp, Copy, LayoutDashboard, ShieldCheck } from "lucide-react";
import { Button, SectionCard } from "./ui";
import { useCopy } from "./Toast";
import { questionsText } from "../lib/exports";

const RISK_LABEL = { low: "Low", medium: "Medium", high: "High" };

function Stat({ label, value, sub }) {
  return (
    <div className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5">
      <p className="text-xs font-medium text-slate-600">{label}</p>
      <p className="mt-0.5 text-xl font-bold tabular-nums text-slate-900">{value}</p>
      {sub && <p className="text-xs text-slate-500">{sub}</p>}
    </div>
  );
}

function StepLink({ href, children }) {
  return (
    <a
      href={href}
      className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-sm font-medium text-slate-800 hover:bg-slate-50"
    >
      {children}
      <ArrowRight className="h-3.5 w-3.5" aria-hidden />
    </a>
  );
}

export function AnalysisSummary({ analysis, edits, replies, scoreHistory }) {
  const copy = useCopy();
  const reqs = analysis.requirements;
  const count = (s) => reqs.filter((r) => r.status === s).length;
  const confirmed = count("confirmed");
  const unclear = count("unclear");
  const missing = count("missing");
  const total = reqs.length || 1;

  const quoted = reqs.filter((r) => r.source_quote);
  const verified = quoted.filter((r) => r.quote_verified === true).length;
  const failed = quoted.filter((r) => r.quote_verified === false).length;

  const questions = edits.questions.filter((q) => q.question.trim());
  const p1 = questions.filter((q) => q.priority === "P1").length;
  const doneCount = edits.deliverables.filter((d) => d.completed).length;

  const segments = [
    { key: "confirmed", n: confirmed, bar: "bg-emerald-500", icon: CircleCheck, label: "Confirmed", tone: "text-emerald-800" },
    { key: "unclear", n: unclear, bar: "bg-amber-500", icon: CircleHelp, label: "Unclear", tone: "text-amber-900" },
    { key: "missing", n: missing, bar: "bg-red-500", icon: CircleDashed, label: "Missing", tone: "text-red-800" },
  ];

  return (
    <SectionCard
      id="summary"
      title="Analysis summary"
      icon={LayoutDashboard}
      description="A quick read of where this request stands and what to do next."
    >
      <div
        role="img"
        aria-label={`${confirmed} confirmed, ${unclear} unclear, ${missing} missing requirements`}
        className="flex h-3 overflow-hidden rounded-full bg-slate-200"
      >
        {segments.map((s) => (
          <div key={s.key} className={s.bar} style={{ width: `${(s.n / total) * 100}%` }} />
        ))}
      </div>
      <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1">
        {segments.map((s) => {
          const Icon = s.icon;
          return (
            <li key={s.key} className={`inline-flex items-center gap-1.5 text-sm font-medium ${s.tone}`}>
              <Icon className="h-4 w-4" aria-hidden />
              {s.n} {s.label.toLowerCase()}
            </li>
          );
        })}
      </ul>

      <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <Stat label="Requirements" value={reqs.length} />
        <Stat label="Quotes verified" value={`${verified}/${quoted.length}`} sub={failed ? `${failed} failed` : "none failed"} />
        <Stat label="Critical questions" value={p1} sub={`${questions.length} in total`} />
        <Stat label="Deliverables done" value={`${doneCount}/${edits.deliverables.length}`} />
      </div>

      {scoreHistory.length > 1 && (
        <div className="mt-4">
          <p className="text-sm font-semibold text-slate-800">Scope risk across scans</p>
          <ol className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm">
            {scoreHistory.map((h, i) => (
              <li key={i} className="inline-flex items-center gap-1.5">
                {i > 0 && <ArrowRight className="h-3.5 w-3.5 text-slate-400" aria-hidden />}
                <span className={`rounded-md border px-2 py-0.5 tabular-nums ${i === scoreHistory.length - 1 ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700"}`}>
                  {i === 0 ? "Initial" : `Reply ${i}`}: {h.score} ({RISK_LABEL[h.level]})
                </span>
              </li>
            ))}
          </ol>
        </div>
      )}

      <div className="mt-5 border-t border-slate-100 pt-4">
        <h3 className="text-sm font-semibold text-slate-900">Suggested next steps</h3>
        <ul className="mt-2 space-y-2.5">
          {questions.length > 0 && (
            <li className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700">
              <span>
                Send {p1 > 0 ? `the ${p1} critical question${p1 === 1 ? "" : "s"} first` : `the ${questions.length} open question${questions.length === 1 ? "" : "s"}`} to the client.
              </span>
              <Button size="sm" icon={Copy} onClick={() => copy(questionsText(edits.questions), "Client questions")}>
                Copy questions
              </Button>
            </li>
          )}
          {failed > 0 && (
            <li className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700">
              <span>
                {failed} quote{failed === 1 ? "" : "s"} couldn't be verified. Check {failed === 1 ? "it" : "them"} before relying on the brief.
              </span>
              <StepLink href="#req-unclear">Review unclear</StepLink>
            </li>
          )}
          <li className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700">
            <span>
              {replies.length === 0
                ? "When the client replies, paste it to see what gets confirmed."
                : "Got another reply? Paste it to update the brief again."}
            </span>
            <StepLink href="#rescan">Paste a reply</StepLink>
          </li>
          <li className="flex flex-wrap items-center justify-between gap-2 text-sm text-slate-700">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-slate-500" aria-hidden />
              Review the draft brief, then copy, download or print it.
            </span>
            <StepLink href="#export">Export</StepLink>
          </li>
        </ul>
      </div>
    </SectionCard>
  );
}
