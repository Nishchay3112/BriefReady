import { useState } from "react";
import { CircleCheck, CircleDashed, CircleHelp, FileText, Info, Search, TriangleAlert, Eraser, } from "lucide-react";
import { Button } from "./ui";
import { charCount } from "../lib/format";
import { MORE_EXAMPLES, SAMPLE_REQUEST } from "../lib/sample";
import { MAX_REQUEST_LENGTH } from "../lib/constants";
export function RequestInput({ value, onChange, onSubmit, loading, error }) {
    const [touched, setTouched] = useState(false);
    const length = charCount(value.trim());
    const empty = length === 0;
    const over = length > MAX_REQUEST_LENGTH;
    const showEmptyError = touched && empty;
    const submit = () => {
        setTouched(true);
        if (empty || over || loading)
            return;
        onSubmit();
    };
    return (<div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:py-12">
      <div>
        <h1 className="text-3xl font-bold leading-tight text-slate-900 sm:text-4xl">
          Turn vague client messages into grounded, editable briefs
        </h1>
        <p className="mt-3 max-w-xl text-base text-slate-600">
          Paste a client's message. Get a structured brief showing what's confirmed, what's unclear and what still needs to be decided.
        </p>

        <div className="mt-6">
          <label htmlFor="client-request" className="mb-1.5 block text-sm font-semibold text-slate-800">
            Client message
          </label>
          <textarea id="client-request" value={value} readOnly={loading} onChange={(e) => onChange(e.target.value)} onBlur={() => setTouched(true)} onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === "Enter")
                submit();
        }} rows={14} placeholder="Paste the message from WhatsApp, email or Discord here…" aria-describedby="request-help request-count" aria-invalid={showEmptyError || over} className={`block w-full resize-y rounded-lg border bg-white px-3.5 py-3 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 read-only:bg-slate-50 ${showEmptyError || over ? "border-red-500" : "border-slate-300"}`}/>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-sm">
            <p id="request-help" className="text-slate-500">
              No account needed. Press Ctrl or Cmd + Enter to analyse.
            </p>
            <p id="request-count" className={`tabular-nums ${over ? "font-semibold text-red-700" : "text-slate-500"}`}>
              {length.toLocaleString()} / {MAX_REQUEST_LENGTH.toLocaleString()} characters
            </p>
          </div>

          {showEmptyError && (<p role="alert" className="mt-2 flex items-center gap-2 text-sm text-red-700">
              <TriangleAlert className="h-4 w-4" aria-hidden/>
              Paste a client message first, then analyse it.
            </p>)}
          {over && (<p role="alert" className="mt-2 flex items-center gap-2 text-sm text-red-700">
              <TriangleAlert className="h-4 w-4" aria-hidden/>
              {(length - MAX_REQUEST_LENGTH).toLocaleString()} characters over the limit. Shorten the message to analyse it.
            </p>)}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="primary" icon={Search} loading={loading} disabled={over} onClick={submit}>
            {loading ? "Analysing…" : "Analyse request"}
          </Button>
          <Button icon={FileText} disabled={loading} onClick={() => { onChange(SAMPLE_REQUEST); setTouched(false); }}>
            Load sample request
          </Button>
          {value && !loading && (<Button variant="ghost" icon={Eraser} onClick={() => { onChange(""); setTouched(false); }}>
              Clear
            </Button>)}
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-slate-600">More examples:</span>
          {MORE_EXAMPLES.map((ex) => (
            <button key={ex.id} type="button" disabled={loading} onClick={() => { onChange(ex.text); setTouched(false); }} className="rounded-full border border-slate-300 bg-white px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:text-slate-400">
              {ex.label}
            </button>
          ))}
        </div>

        {loading && (<div role="status" className="mt-5 rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
            <p className="font-semibold">Analysing your request</p>
            <p className="mt-0.5">
              The AI is extracting requirements and the backend is checking every quote against your text. This can take a few seconds. If the server has been idle, the first request may take longer.
            </p>
            <div className="mt-3 space-y-2 motion-safe:animate-pulse" aria-hidden="true">
              <div className="h-2.5 w-3/4 rounded bg-blue-200"/>
              <div className="h-2.5 w-full rounded bg-blue-200"/>
              <div className="h-2.5 w-2/3 rounded bg-blue-200"/>
            </div>
          </div>)}

        {error && !loading && (<div role="alert" className="mt-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
            <p className="flex items-center gap-2 font-semibold">
              <TriangleAlert className="h-4 w-4" aria-hidden/> Analysis failed
            </p>
            <p className="mt-1">{error}</p>
            <Button className="mt-3" size="sm" onClick={submit}>Try again</Button>
          </div>)}

        <div className="mt-6 flex gap-3 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
          <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden/>
          <p>
            <strong className="font-semibold">Privacy:</strong> Do not paste passwords, confidential credentials or NDA-protected material. Your request is sent to the configured AI provider for analysis.
          </p>
        </div>
      </div>

      <aside aria-label="How BriefReady works" className="lg:pt-9">
        <p className="text-sm font-semibold text-slate-900">The AI proposes. The backend verifies. You decide.</p>
        <p className="mt-1 text-sm text-slate-600">
          Every Confirmed or Unclear item must carry an exact quote the backend can find in your text. Anything else stays "To be confirmed".
        </p>
        <dl className="mt-5 divide-y divide-slate-200 rounded-lg border border-slate-200 bg-white">
          <div className="flex gap-3 p-4">
            <CircleCheck className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden/>
            <div>
              <dt className="font-semibold text-slate-900">Confirmed</dt>
              <dd className="text-sm text-slate-600">Stated by the client, with a quote the backend verified.</dd>
            </div>
          </div>
          <div className="flex gap-3 p-4">
            <CircleHelp className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden/>
            <div>
              <dt className="font-semibold text-slate-900">Unclear</dt>
              <dd className="text-sm text-slate-600">Vague wording such as "modern" or "quickly", or a quote that couldn't be verified.</dd>
            </div>
          </div>
          <div className="flex gap-3 p-4">
            <CircleDashed className="mt-0.5 h-5 w-5 shrink-0 text-red-600" aria-hidden/>
            <div>
              <dt className="font-semibold text-slate-900">Missing</dt>
              <dd className="text-sm text-slate-600">Never mentioned: budget, deadline, who supplies content, what counts as done.</dd>
            </div>
          </div>
        </dl>
        <p className="mt-4 text-sm text-slate-600">
          You also get a scope-risk score, prioritised questions to send back, and exports for WhatsApp, email and Markdown. Nothing is sent to your client automatically.
        </p>
      </aside>
    </div>);
}
