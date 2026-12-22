import { useEffect, useRef, useState } from "react";
import { CircleCheck, OctagonAlert, ShieldCheck, TriangleAlert, Gauge } from "lucide-react";
import { SectionCard } from "./ui";
const LEVELS = {
    low: { label: "Low risk", icon: ShieldCheck, chip: "border-emerald-200 bg-emerald-50 text-emerald-800", bar: "bg-emerald-600" },
    medium: { label: "Medium risk", icon: TriangleAlert, chip: "border-amber-200 bg-amber-50 text-amber-900", bar: "bg-amber-500" },
    high: { label: "High risk", icon: OctagonAlert, chip: "border-red-200 bg-red-50 text-red-800", bar: "bg-red-600" },
};
const DIMENSIONS = [
    { key: "deadline_points", label: "Deadline", max: 25, hint: "Needs a confirmed, verified deadline." },
    { key: "definition_of_done_points", label: "Definition of done", max: 25, hint: "Needs confirmed completion and approval criteria." },
    { key: "content_owner_points", label: "Content owner", max: 20, hint: "Needs confirmation of who supplies text and images." },
    { key: "budget_constraints_points", label: "Budget and constraints", max: 15, hint: "Both budget and constraints must be confirmed." },
    { key: "pages_features_points", label: "Pages and features", max: 15, hint: "Both pages and features must be confirmed." },
];

// Animates the displayed number only; the bar and aria values always use the backend score.
function useCountUp(target, ms = 600) {
    const [value, setValue] = useState(target);
    const from = useRef(target);
    useEffect(() => {
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
            setValue(target);
            from.current = target;
            return;
        }
        const start = performance.now();
        const a = from.current;
        let raf;
        const tick = (t) => {
            const p = Math.min(1, (t - start) / ms);
            const cur = Math.round(a + (target - a) * (1 - Math.pow(1 - p, 3)));
            setValue(cur);
            from.current = cur;
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [target, ms]);
    return value;
}

export function ScopeRiskPanel({ risk, previous }) {
    const shownScore = useCountUp(risk.score);
    const level = LEVELS[risk.risk_level];
    const Icon = level.icon;
    return (<SectionCard id="risk" title="Scope risk" icon={Gauge} description="Calculated by the backend. A dimension scores zero only when every related requirement is confirmed with a verified quote.">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-4xl font-bold tabular-nums text-slate-900">
            {shownScore}
            <span className="text-lg font-medium text-slate-500"> / 100</span>
          </p>
          {previous && (<p className="mt-1 text-sm text-slate-600">
              Before re-scan: {previous.score} / 100 ({LEVELS[previous.risk_level].label.toLowerCase()})
            </p>)}
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm font-semibold ${level.chip}`}>
          <Icon className="h-4 w-4" aria-hidden/>
          {level.label}
        </span>
      </div>

      <div role="progressbar" aria-label="Scope-risk score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={risk.score} className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-200">
        <div className={`h-full ${level.bar} transition-[width] duration-500`} style={{ width: `${risk.score}%` }}/>
      </div>

      <ul className="mt-5 space-y-3">
        {DIMENSIONS.map((d) => {
            const points = risk.breakdown[d.key];
            const open = points > 0;
            return (<li key={d.key}>
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="font-medium text-slate-900">{d.label}</span>
                <span className="flex items-center gap-2 tabular-nums">
                  <span className={`inline-flex items-center gap-1 text-xs font-semibold ${open ? "text-red-800" : "text-emerald-800"}`}>
                    {open ? <TriangleAlert className="h-3.5 w-3.5" aria-hidden/> : <CircleCheck className="h-3.5 w-3.5" aria-hidden/>}
                    {open ? "Open" : "Resolved"}
                  </span>
                  <span className="text-slate-700">{points} / {d.max}</span>
                </span>
              </div>
              <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-200">
                <div className={`h-full ${open ? "bg-red-500" : "bg-emerald-500"}`} style={{ width: `${(points / d.max) * 100}%` }}/>
              </div>
              {open && <p className="mt-1 text-xs text-slate-600">{d.hint}</p>}
            </li>);
        })}
      </ul>
    </SectionCard>);
}
