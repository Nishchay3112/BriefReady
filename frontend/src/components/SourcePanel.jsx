import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, ChevronUp, FileText, X } from "lucide-react";
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Per-character flags over the combined source text the backend verifies against.
function computeFlags(text, quote, terms) {
    const quoteFlags = new Uint8Array(text.length);
    const vagueFlags = new Uint8Array(text.length);
    let found = false;
    if (quote) {
        const lower = text.toLowerCase();
        if (lower.length === text.length) {
            const i = lower.indexOf(quote.toLowerCase());
            if (i >= 0) {
                quoteFlags.fill(1, i, i + quote.length);
                found = true;
            }
        }
    }
    for (const term of terms) {
        if (!term.trim())
            continue;
        try {
            const re = new RegExp(`(?<![\\p{L}\\p{N}])${escapeRe(term.trim())}(?![\\p{L}\\p{N}])`, "giu");
            for (const m of text.matchAll(re))
                vagueFlags.fill(1, m.index, m.index + m[0].length);
        }
        catch {
            /* ignore bad pattern */
        }
    }
    return { quoteFlags, vagueFlags, found };
}
function Runs({ text, offset, quoteFlags, vagueFlags, firstQuoteRef, }) {
    const runs = [];
    for (let i = 0; i < text.length; i++) {
        const q = quoteFlags[offset + i] === 1;
        const v = vagueFlags[offset + i] === 1;
        const last = runs[runs.length - 1];
        if (last && last.q === q && last.v === v)
            last.text += text[i];
        else
            runs.push({ text: text[i], q, v });
    }
    return (<>
      {runs.map((r, i) => {
            if (!r.q && !r.v)
                return <Fragment key={i}>{r.text}</Fragment>;
            const isFirstQuote = r.q && !firstQuoteRef.current;
            if (isFirstQuote)
                firstQuoteRef.current = true;
            return (<mark key={i} data-active-quote={isFirstQuote ? "true" : undefined} title={r.q && r.v ? "Quoted evidence, vague wording" : r.q ? "Quoted evidence" : "Vague wording"} className={`rounded-sm px-0.5 text-slate-900 ${r.q ? "bg-blue-100 underline decoration-blue-600 decoration-2 underline-offset-2" : ""} ${r.v ? "bg-amber-200/80 underline decoration-amber-700 decoration-dotted underline-offset-2" : ""}`}>
            {r.text}
          </mark>);
        })}
    </>);
}
export function SourcePanel({ original, replies, vagueTerms, activeQuote, onClearQuote }) {
    const [open, setOpen] = useState(false); // collapsed on mobile only; lg always shows
    const bodyRef = useRef(null);
    const sections = useMemo(() => [original, ...replies], [original, replies]);
    const combined = useMemo(() => sections.join("\n"), [sections]);
    const terms = useMemo(() => Array.from(new Set(vagueTerms.map((t) => t.trim()))), [vagueTerms]);
    const { quoteFlags, vagueFlags, found } = useMemo(() => computeFlags(combined, activeQuote, terms), [combined, activeQuote, terms]);
    useEffect(() => {
        if (!activeQuote)
            return;
        setOpen(true);
        const t = window.setTimeout(() => {
            bodyRef.current
                ?.querySelector('[data-active-quote="true"]')
                ?.scrollIntoView({ block: "center", behavior: "smooth" });
        }, 50);
        return () => window.clearTimeout(t);
    }, [activeQuote]);
    const firstQuoteRef = { current: false };
    let offset = 0;
    return (<section id="source" aria-labelledby="source-title" className="scroll-mt-28 rounded-lg border border-slate-200 bg-white">
      <header className={`flex items-center justify-between gap-2 px-4 py-3 ${open ? "border-b border-slate-200" : "lg:border-b lg:border-slate-200"}`}>
        <h2 id="source-title" className="flex items-center gap-2 text-base font-semibold">
          <FileText className="h-4 w-4 text-slate-500" aria-hidden/>
          Original request
        </h2>
        <button type="button" className="inline-flex items-center gap-1 rounded px-2 py-1 text-sm text-slate-700 hover:bg-slate-100 lg:hidden" aria-expanded={open} aria-controls="source-body" onClick={() => setOpen((o) => !o)}>
          {open ? <>Hide <ChevronUp className="h-4 w-4" aria-hidden/></> : <>Show <ChevronDown className="h-4 w-4" aria-hidden/></>}
        </button>
      </header>

      <div id="source-body" className={`${open ? "block" : "hidden"} lg:block`}>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-slate-100 px-4 py-2 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded-sm bg-amber-200/80 px-1 text-slate-900 underline decoration-amber-700 decoration-dotted">abc</span>
            Vague wording
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="rounded-sm bg-blue-100 px-1 text-slate-900 underline decoration-blue-600 decoration-2">abc</span>
            Quoted evidence
          </span>
        </div>

        {activeQuote && (<div className="flex items-start justify-between gap-2 border-b border-blue-100 bg-blue-50 px-4 py-2 text-sm text-blue-950">
            <p>
              {found
                ? "Showing the selected quote in the text below."
                : "This quote couldn't be pinpointed visually. The backend matches after normalising case and punctuation."}
            </p>
            <button type="button" onClick={onClearQuote} className="rounded p-1 hover:bg-blue-100" aria-label="Clear highlighted quote">
              <X className="h-4 w-4" aria-hidden/>
            </button>
          </div>)}

        <div ref={bodyRef} className="max-h-[70vh] overflow-y-auto px-4 py-4 lg:max-h-[calc(100vh-14rem)]">
          {sections.map((text, i) => {
            const start = offset;
            offset += text.length + 1;
            return (<div key={i} className={i > 0 ? "mt-5 border-t border-dashed border-slate-300 pt-4" : ""}>
                {i > 0 && <p className="mb-2 text-xs font-semibold text-slate-600">Client reply {i}</p>}
                <p className="whitespace-pre-wrap break-words font-serif text-[15px] leading-relaxed text-slate-800">
                  <Runs text={text} offset={start} quoteFlags={quoteFlags} vagueFlags={vagueFlags} firstQuoteRef={firstQuoteRef}/>
                </p>
              </div>);
        })}
        </div>
      </div>
    </section>);
}
