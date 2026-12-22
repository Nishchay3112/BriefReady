import { useEffect, useState } from "react";
import { MessageSquareReply, TriangleAlert } from "lucide-react";
import { Button, SectionCard } from "./ui";
import { charCount } from "../lib/format";
import { MAX_REQUEST_LENGTH } from "../lib/constants";
export function RescanPanel({ originalLength, replies, loading, error, onSubmit }) {
    const [draft, setDraft] = useState("");
    // Clear the box once a reply has been accepted into the analysis.
    useEffect(() => setDraft(""), [replies.length]);
    const trimmed = draft.trim();
    // Backend recombines: original + "\n" + all replies joined by "\n".
    const used = originalLength + 1 + charCount([...replies, trimmed].filter(Boolean).join("\n"));
    const remaining = MAX_REQUEST_LENGTH - used;
    const over = remaining < 0;
    return (<SectionCard id="rescan" title="Paste the client's reply" icon={MessageSquareReply} description="BriefReady re-analyses the original request together with every reply, verifies new quotes and shows what changed.">
      {replies.length > 0 && (<p className="mb-3 text-sm text-slate-600">
          {replies.length} {replies.length === 1 ? "reply is" : "replies are"} already included. New replies are added to them.
        </p>)}
      <label htmlFor="client-reply" className="sr-only">Client reply</label>
      <textarea id="client-reply" value={draft} readOnly={loading} rows={6} onChange={(e) => setDraft(e.target.value)} placeholder="Paste what the client sent back…" aria-describedby="reply-count" aria-invalid={over} className={`block w-full resize-y rounded-md border px-3.5 py-3 text-[15px] leading-relaxed read-only:bg-slate-50 ${over ? "border-red-500" : "border-slate-300"}`}/>
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
        <p id="reply-count" className={`text-sm tabular-nums ${over ? "font-semibold text-red-700" : "text-slate-500"}`}>
          {over
            ? `${Math.abs(remaining).toLocaleString()} characters over the combined limit`
            : `${remaining.toLocaleString()} characters left (original request and replies share ${MAX_REQUEST_LENGTH.toLocaleString()})`}
        </p>
        <Button variant="primary" icon={MessageSquareReply} loading={loading} disabled={!trimmed || over} onClick={() => onSubmit(trimmed)}>
          {loading ? "Re-scanning…" : "Re-scan with reply"}
        </Button>
      </div>

      {loading && (<p role="status" className="mt-3 text-sm text-blue-900">
          Re-analysing the request with the reply. Your current analysis stays unchanged until this succeeds.
        </p>)}
      {error && !loading && (<div role="alert" className="mt-3 flex gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-900">
          <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden/>
          <div>
            <p className="font-semibold">Re-scan failed. Your reply was not applied.</p>
            <p>{error}</p>
          </div>
        </div>)}
    </SectionCard>);
}
