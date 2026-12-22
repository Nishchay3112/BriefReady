import { ArrowRight, GitCompare, Minus, Plus, RefreshCw, X } from "lucide-react";
import { CATEGORY_LABELS } from "../lib/format";
import { Button, StatusBadge } from "./ui";
const TYPE_META = {
    added: { label: "Added", icon: Plus, tone: "bg-blue-50 text-blue-800 border-blue-200" },
    updated: { label: "Updated", icon: RefreshCw, tone: "bg-slate-100 text-slate-800 border-slate-300" },
    removed: { label: "Removed", icon: Minus, tone: "bg-red-50 text-red-800 border-red-200" },
};
function Side({ label, item, empty }) {
    return (<div className="min-w-0 flex-1 rounded-md border border-slate-200 bg-slate-50 p-3">
      <p className="text-xs font-semibold text-slate-600">{label}</p>
      {item ? (<>
          <p className="mt-1 flex flex-wrap items-center gap-2 text-sm font-semibold text-slate-900">
            {CATEGORY_LABELS[item.category]} <span aria-hidden>–</span> <StatusBadge status={item.status}/>
          </p>
          <p className="mt-1 text-sm text-slate-800">{item.item}</p>
          {item.status === "missing" && <p className="mt-1 text-xs font-semibold text-red-800">To be confirmed.</p>}
          {item.source_quote && (<p className="mt-1.5 border-l-2 border-blue-300 pl-2 font-serif text-sm italic text-slate-700">“{item.source_quote}”</p>)}
        </>) : (<p className="mt-1 text-sm text-slate-500">{empty}</p>)}
    </div>);
}
function Row({ change, highlight }) {
    const meta = TYPE_META[change.change_type];
    const Icon = meta.icon;
    const category = (change.after ?? change.before)?.category;
    return (<li className={`rounded-lg border p-3 ${highlight ? "border-emerald-300 bg-emerald-50/50" : "border-slate-200 bg-white"}`}>
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ${meta.tone}`}>
          <Icon className="h-3.5 w-3.5" aria-hidden/> {meta.label}
        </span>
        {category && <span className="text-sm font-medium text-slate-900">{CATEGORY_LABELS[category]}</span>}
      </div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-stretch">
        <Side label="Before" item={change.before} empty="Not present in the previous analysis."/>
        <ArrowRight className="hidden h-4 w-4 shrink-0 self-center text-slate-400 sm:block" aria-hidden/>
        <Side label="After" item={change.after} empty="No longer present."/>
      </div>
    </li>);
}
export function ChangeDiff({ changes, before, after, onDismiss }) {
    const newlyConfirmed = changes.filter((c) => c.after?.status === "confirmed" && c.before?.status !== "confirmed");
    const others = changes.filter((c) => !newlyConfirmed.includes(c));
    return (<section id="changes" aria-labelledby="changes-title" className="scroll-mt-28 rounded-lg border border-blue-300 bg-white">
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-blue-200 bg-blue-50 px-4 py-3 sm:px-5">
        <div>
          <h2 id="changes-title" className="flex items-center gap-2 text-base font-semibold text-blue-950">
            <GitCompare className="h-4 w-4" aria-hidden/> Changes from the client's reply
          </h2>
          <p className="mt-0.5 text-sm text-blue-900">
            {changes.length === 0
            ? "The re-scan found no differences in the requirements."
            : `${changes.length} change${changes.length === 1 ? "" : "s"}, ${newlyConfirmed.length} newly confirmed.`}
            {before && before.score !== after.score && ` Scope risk moved from ${before.score} to ${after.score}.`}
          </p>
        </div>
        <Button size="sm" icon={X} onClick={onDismiss}>Dismiss</Button>
      </header>

      <div className="space-y-5 px-4 py-4 sm:px-5">
        {newlyConfirmed.length > 0 && (<div>
            <h3 className="mb-2 text-sm font-semibold text-emerald-900">Newly confirmed ({newlyConfirmed.length})</h3>
            <ul className="space-y-2">
              {newlyConfirmed.map((c, i) => <Row key={i} change={c} highlight/>)}
            </ul>
          </div>)}
        {others.length > 0 && (<div>
            <h3 className="mb-2 text-sm font-semibold text-slate-800">
              {newlyConfirmed.length ? "Other changes" : "All changes"} ({others.length})
            </h3>
            <ul className="space-y-2">
              {others.map((c, i) => <Row key={i} change={c}/>)}
            </ul>
          </div>)}
      </div>
    </section>);
}
