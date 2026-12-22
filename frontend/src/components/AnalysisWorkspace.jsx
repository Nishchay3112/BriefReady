import { useMemo, useState } from "react";
import { CircleCheck, CircleDashed, CircleHelp, Search, X } from "lucide-react";
import { RequirementCard } from "./RequirementCard";
import { SourcePanel } from "./SourcePanel";
import { ScopeRiskPanel } from "./ScopeRiskPanel";
import { AnalysisSummary } from "./AnalysisSummary";
import { DraftBriefEditor } from "./DraftBriefEditor";
import { DeliverablesChecklist } from "./DeliverablesChecklist";
import { ClientQuestions } from "./ClientQuestions";
import { RescanPanel } from "./RescanPanel";
import { ChangeDiff } from "./ChangeDiff";
import { ExportControls } from "./ExportControls";
import { SectionCard, STATUS_META } from "./ui";
import { CATEGORY_LABELS } from "../lib/format";

const GROUPS = [
  { status: "confirmed", title: "Confirmed requirements", description: "Stated by the client, each with a quote the backend found in the text.", icon: CircleCheck, empty: "Nothing has been confirmed yet." },
  { status: "unclear", title: "Unclear requirements", description: "Vague wording, or a quote the backend couldn't verify.", icon: CircleHelp, empty: "No unclear requirements." },
  { status: "missing", title: "Missing decisions", description: "Never mentioned by the client. Shown as “To be confirmed”, never guessed.", icon: CircleDashed, empty: "No missing decisions were identified." },
];

export function AnalysisWorkspace(p) {
  const { analysis, edits } = p;
  const [activeQuote, setActiveQuote] = useState(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");

  const vagueTerms = useMemo(() => analysis.requirements.flatMap((r) => r.vague_terms), [analysis]);
  const categories = useMemo(() => {
    const counts = {};
    analysis.requirements.forEach((r) => { counts[r.category] = (counts[r.category] || 0) + 1; });
    return Object.entries(counts);
  }, [analysis]);

  const activeCategory = categories.some(([c]) => c === category) ? category : "all";
  const q = query.trim().toLowerCase();
  const matches = (r) =>
    (activeCategory === "all" || r.category === activeCategory) &&
    (!q || [r.item, r.source_quote || "", CATEGORY_LABELS[r.category]].join(" ").toLowerCase().includes(q));
  const shownTotal = analysis.requirements.filter(matches).length;
  const filtering = activeCategory !== "all" || !!q;

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="grid gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <SourcePanel
            original={analysis.original_request}
            replies={p.replies}
            vagueTerms={vagueTerms}
            activeQuote={activeQuote}
            onClearQuote={() => setActiveQuote(null)}
          />
        </div>

        <div className="min-w-0 space-y-6 rise">
          {p.changes && (
            <ChangeDiff changes={p.changes} before={p.previousRisk} after={analysis.scope_risk} onDismiss={p.onDismissChanges} />
          )}

          <AnalysisSummary analysis={analysis} edits={edits} replies={p.replies} scoreHistory={p.scoreHistory} />
          <ScopeRiskPanel risk={analysis.scope_risk} previous={p.changes ? p.previousRisk : null} />

          <div id="requirements" className="scroll-mt-28 space-y-6">
            <div className="rounded-lg border border-slate-200 bg-white p-3 sm:p-4">
              <div className="flex flex-wrap items-center gap-3">
                <div className="relative min-w-0 flex-1 basis-56">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden />
                  <label htmlFor="req-search" className="sr-only">Search requirements</label>
                  <input
                    id="req-search"
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search requirements and quotes…"
                    className="w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm"
                  />
                </div>
                <p className="text-sm tabular-nums text-slate-600" aria-live="polite">
                  {shownTotal} of {analysis.requirements.length} shown
                </p>
                {filtering && (
                  <button type="button" onClick={() => { setQuery(""); setCategory("all"); }} className="inline-flex items-center gap-1 rounded px-2 py-1 text-sm text-blue-700 hover:bg-blue-50">
                    <X className="h-3.5 w-3.5" aria-hidden /> Clear filters
                  </button>
                )}
              </div>
              <div role="group" aria-label="Filter by category" className="mt-3 flex flex-wrap gap-1.5">
                {[["all", analysis.requirements.length], ...categories].map(([c, n]) => {
                  const selected = activeCategory === c;
                  return (
                    <button
                      key={c}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setCategory(c)}
                      className={`rounded-full border px-2.5 py-1 text-xs font-medium ${selected ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}
                    >
                      {c === "all" ? "All" : CATEGORY_LABELS[c]} ({n})
                    </button>
                  );
                })}
              </div>
            </div>

            {GROUPS.map((g) => {
              const all = analysis.requirements.filter((r) => r.status === g.status);
              const items = all.filter(matches);
              const Icon = g.icon;
              return (
                <SectionCard
                  key={g.status}
                  id={`req-${g.status}`}
                  title={<>{g.title} <span className="text-sm font-normal text-slate-500">({filtering ? `${items.length} of ${all.length}` : all.length})</span></>}
                  icon={Icon}
                  description={g.description}
                >
                  {items.length === 0 ? (
                    <p className="text-sm text-slate-600">{filtering && all.length > 0 ? "No requirements match the current filters." : g.empty}</p>
                  ) : (
                    <ul className="space-y-3" aria-label={STATUS_META[g.status].label}>
                      {items.map((r, i) => (
                        <RequirementCard
                          key={`${r.category}-${i}-${r.item}`}
                          requirement={r}
                          active={!!r.source_quote && r.source_quote === activeQuote}
                          onLocate={setActiveQuote}
                        />
                      ))}
                    </ul>
                  )}
                </SectionCard>
              );
            })}
          </div>

          <DraftBriefEditor value={edits.brief} generated={analysis.draft_brief} onChange={(brief) => p.onEdits({ ...edits, brief })} />
          <DeliverablesChecklist items={edits.deliverables} onChange={(deliverables) => p.onEdits({ ...edits, deliverables })} />
          <ClientQuestions questions={edits.questions} onChange={(questions) => p.onEdits({ ...edits, questions })} />
          <RescanPanel
            originalLength={Array.from(analysis.original_request).length}
            replies={p.replies}
            loading={p.rescanLoading}
            error={p.rescanError}
            onSubmit={p.onRescan}
          />
          <ExportControls
            names={p.names}
            onNames={p.onNames}
            data={{ analysis, replies: p.replies, brief: edits.brief, deliverables: edits.deliverables, questions: edits.questions }}
          />
        </div>
      </div>
    </div>
  );
}
