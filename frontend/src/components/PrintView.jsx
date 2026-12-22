import { CATEGORY_LABELS, QUESTION_PRIORITIES, QUESTION_PRIORITY_LABELS } from "../lib/format";

// Clean document layout shown only when printing or saving as PDF.
export function PrintView({ analysis, replies, brief, deliverables, questions, names }) {
  const a = analysis;
  const groups = [
    ["confirmed", "Confirmed"],
    ["unclear", "Unclear"],
    ["missing", "Missing (to be confirmed)"],
  ];
  return (
    <div className="hidden bg-white p-8 text-[11pt] leading-relaxed text-black print:block">
      <h1 className="text-2xl font-bold">Project brief</h1>
      <p className="text-sm text-slate-600">
        Prepared with BriefReady · {new Date().toLocaleDateString()}
        {names?.client?.trim() ? ` · Client: ${names.client.trim()}` : ""}
        {names?.sender?.trim() ? ` · Prepared by: ${names.sender.trim()}` : ""}
      </p>

      <h2 className="mt-5 text-lg font-semibold">Scope risk: {a.scope_risk.risk_level.toUpperCase()} ({a.scope_risk.score}/100)</h2>

      <h2 className="mt-5 text-lg font-semibold">Draft brief</h2>
      <p className="whitespace-pre-wrap">{brief}</p>

      <h2 className="mt-5 text-lg font-semibold">Requirements</h2>
      {groups.map(([status, label]) => {
        const items = a.requirements.filter((r) => r.status === status);
        return (
          <div key={status} className="mt-2 break-inside-avoid">
            <h3 className="font-semibold">{label} ({items.length})</h3>
            <ul className="ml-5 list-disc">
              {items.map((r, i) => (
                <li key={i}>
                  <strong>{r.item}</strong> ({CATEGORY_LABELS[r.category]})
                  {status === "missing" && " – To be confirmed."}
                  {r.source_quote && (
                    <div className="italic">
                      “{r.source_quote}”{r.quote_verified === true ? " (quote verified)" : r.quote_verified === false ? " (quote NOT verified)" : ""}
                    </div>
                  )}
                  {r.vague_terms.length > 0 && <div>Vague wording: {r.vague_terms.join(", ")}</div>}
                </li>
              ))}
            </ul>
          </div>
        );
      })}

      <h2 className="mt-5 text-lg font-semibold">Deliverables</h2>
      <ul>
        {deliverables.filter((d) => d.title.trim()).map((d) => (
          <li key={d.id}>{d.completed ? "☑" : "☐"} {d.title}</li>
        ))}
      </ul>

      <h2 className="mt-5 text-lg font-semibold">Questions for the client</h2>
      {QUESTION_PRIORITIES.map((p) => {
        const group = questions.filter((q) => q.priority === p && q.question.trim());
        if (!group.length) return null;
        return (
          <div key={p} className="mt-2 break-inside-avoid">
            <h3 className="font-semibold">{p} – {QUESTION_PRIORITY_LABELS[p]}</h3>
            <ol className="ml-5 list-decimal">
              {group.map((q) => <li key={q.id}>{q.question}</li>)}
            </ol>
          </div>
        );
      })}

      <h2 className="mt-5 text-lg font-semibold">Original client request</h2>
      <p className="whitespace-pre-wrap italic">{a.original_request}</p>
      {replies.map((r, i) => (
        <div key={i}>
          <h3 className="mt-2 font-semibold">Client reply {i + 1}</h3>
          <p className="whitespace-pre-wrap italic">{r}</p>
        </div>
      ))}
    </div>
  );
}
