import { useState } from "react";
import { Copy, Info, MessageCircleQuestion, OctagonAlert, Plus, Trash2, TriangleAlert } from "lucide-react";
import { Button, SectionCard } from "./ui";
import { useCopy } from "./Toast";
import { QUESTION_PRIORITIES, QUESTION_PRIORITY_LABELS, uid } from "../lib/format";
import { questionsText } from "../lib/exports";
const META = {
    P1: { icon: OctagonAlert, tone: "text-red-800 bg-red-50 border-red-200" },
    P2: { icon: TriangleAlert, tone: "text-amber-900 bg-amber-50 border-amber-200" },
    P3: { icon: Info, tone: "text-slate-700 bg-slate-100 border-slate-300" },
};
export function ClientQuestions({ questions, onChange }) {
    const copy = useCopy();
    const [draft, setDraft] = useState("");
    const [draftPriority, setDraftPriority] = useState("P2");
    const update = (id, patch) => onChange(questions.map((q) => (q.id === id ? { ...q, ...patch } : q)));
    const add = () => {
        const question = draft.trim();
        if (!question)
            return;
        onChange([...questions, { id: uid(), question, priority: draftPriority }]);
        setDraft("");
    };
    return (<SectionCard id="questions" title="Questions for the client" icon={MessageCircleQuestion} description="Prioritised and ready to send. Edit the wording, change a priority, or add and remove questions." actions={<Button variant="primary" icon={Copy} onClick={() => copy(questionsText(questions), "Client questions")}>
          Copy client questions
        </Button>}>
      {questions.length === 0 && <p className="mb-3 text-sm text-slate-600">No questions yet. Add one below.</p>}

      <div className="space-y-5">
        {QUESTION_PRIORITIES.map((p) => {
            const group = questions.filter((q) => q.priority === p);
            if (!group.length)
                return null;
            const { icon: Icon, tone } = META[p];
            return (<div key={p}>
              <h3 className={`mb-2 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${tone}`}>
                <Icon className="h-3.5 w-3.5" aria-hidden/>
                {p} · {QUESTION_PRIORITY_LABELS[p]} ({group.length})
              </h3>
              <ul className="space-y-2">
                {group.map((q) => (<li key={q.id} className="flex items-start gap-2">
                    <textarea value={q.question} maxLength={500} rows={Math.min(5, Math.max(2, Math.ceil(q.question.length / 70)))} onChange={(e) => update(q.id, { question: e.target.value })} aria-label={`${p} question`} className="min-w-0 flex-1 resize-y rounded-md border border-slate-300 px-3 py-2 text-[15px] leading-snug"/>
                    <select value={q.priority} onChange={(e) => update(q.id, { priority: e.target.value })} aria-label="Change priority" className="rounded-md border border-slate-300 bg-white px-2 py-2 text-sm">
                      {QUESTION_PRIORITIES.map((o) => (<option key={o} value={o}>{o}</option>))}
                    </select>
                    <Button variant="danger" size="sm" icon={Trash2} aria-label="Remove question" className="mt-1" onClick={() => onChange(questions.filter((x) => x.id !== q.id))}/>
                  </li>))}
              </ul>
            </div>);
        })}
      </div>

      <div className="mt-5 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
        <label htmlFor="new-question" className="sr-only">New question</label>
        <input id="new-question" type="text" value={draft} maxLength={500} placeholder="Add a question for the client…" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} className="min-w-0 flex-1 basis-60 rounded-md border border-slate-300 px-3 py-2 text-sm"/>
        <select value={draftPriority} onChange={(e) => setDraftPriority(e.target.value)} aria-label="Priority for new question" className="rounded-md border border-slate-300 bg-white px-2 py-2 text-sm">
          {QUESTION_PRIORITIES.map((o) => (<option key={o} value={o}>{o} · {QUESTION_PRIORITY_LABELS[o]}</option>))}
        </select>
        <Button icon={Plus} onClick={add} disabled={!draft.trim()}>Add</Button>
      </div>
    </SectionCard>);
}
