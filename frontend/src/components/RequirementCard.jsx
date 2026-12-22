import { Crosshair, ShieldAlert, ShieldCheck, TriangleAlert } from "lucide-react";
import { CATEGORY_LABELS, REQ_PRIORITY_LABELS } from "../lib/format";
import { Button, STATUS_META, StatusBadge } from "./ui";
export function RequirementCard({ requirement: r, active, onLocate }) {
    const rule = STATUS_META[r.status].rule;
    return (<li className={`border-l-4 ${rule} rounded-r-md border-y border-r border-slate-200 bg-white px-4 py-3 ${active ? "ring-2 ring-blue-500" : ""}`}>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={r.status}/>
        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
          {CATEGORY_LABELS[r.category]}
        </span>
        <span className="text-xs text-slate-500">{REQ_PRIORITY_LABELS[r.priority]}</span>
      </div>

      <p className="mt-2 font-medium text-slate-900">{r.item}</p>

      {r.status === "missing" && (<p className="mt-1 text-sm font-semibold text-red-800">To be confirmed.</p>)}

      {r.status === "unclear" && (<p className="mt-1 text-sm text-slate-600">
          {r.vague_terms.length > 0
                ? "Needs clarification: the wording is subjective or imprecise."
                : r.quote_verified === false
                    ? "Needs clarification: there is no verified evidence for this in the client's text."
                    : "Needs clarification: the client's wording leaves this open to interpretation."}
        </p>)}

      {r.source_quote && (<figure className="mt-3">
          <blockquote className="border-l-2 border-blue-300 pl-3 font-serif text-[15px] italic leading-relaxed text-slate-800">
            “{r.source_quote}”
          </blockquote>
          <figcaption className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            {r.quote_verified === true && (<span className="inline-flex items-center gap-1 font-semibold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden/> Quote verified by backend
              </span>)}
            {r.quote_verified === false && (<span className="inline-flex items-center gap-1 font-semibold text-amber-900">
                <ShieldAlert className="h-3.5 w-3.5" aria-hidden/> Quote not verified
              </span>)}
            <Button size="sm" variant="ghost" icon={Crosshair} className="!px-1.5 !py-0.5 text-xs" onClick={() => onLocate(active ? null : r.source_quote)} aria-pressed={active}>
              {active ? "Hide in request" : "Show in request"}
            </Button>
          </figcaption>
        </figure>)}

      {r.vague_terms.length > 0 && (<p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-slate-600">
          <span className="font-medium">Vague wording:</span>
          {r.vague_terms.map((t) => (<span key={t} className="rounded bg-amber-100 px-1.5 py-0.5 font-medium text-amber-950">
              {t}
            </span>))}
        </p>)}

      {r.verification_warning && (<p role="note" className="mt-2 flex gap-2 rounded bg-amber-50 px-2.5 py-2 text-sm text-amber-950">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden/>
          {r.verification_warning}
        </p>)}

      {r.suggested_question && (<p className="mt-2 text-sm text-slate-700">
          <span className="font-medium">Ask the client:</span> {r.suggested_question}
        </p>)}
    </li>);
}
