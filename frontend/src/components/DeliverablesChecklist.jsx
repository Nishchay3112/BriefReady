import { useState } from "react";
import { ListChecks, Plus, Trash2 } from "lucide-react";
import { Button, SectionCard } from "./ui";
import { uid } from "../lib/format";
export function DeliverablesChecklist({ items, onChange }) {
    const [draft, setDraft] = useState("");
    const done = items.filter((i) => i.completed).length;
    const add = () => {
        const title = draft.trim();
        if (!title)
            return;
        onChange([...items, { id: uid(), title, completed: false, category: null }]);
        setDraft("");
    };
    const update = (id, patch) => onChange(items.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    return (<SectionCard id="checklist" title="Deliverables checklist" icon={ListChecks} description="Tick items off, rename them, or add your own. This list is kept in your browser session." actions={<span className="text-sm tabular-nums text-slate-600" aria-live="polite">
          {done} of {items.length} complete
        </span>}>
      {items.length === 0 && (<p className="mb-3 text-sm text-slate-600">No deliverables yet. Add the first one below.</p>)}
      <ul className="divide-y divide-slate-100">
        {items.map((item, idx) => (<li key={item.id} className="flex items-center gap-3 py-2">
            <input type="checkbox" checked={item.completed} onChange={(e) => update(item.id, { completed: e.target.checked })} aria-label={`Mark deliverable ${idx + 1} complete`} className="h-5 w-5 shrink-0 cursor-pointer rounded border-slate-400 accent-emerald-600"/>
            <input type="text" value={item.title} maxLength={300} onChange={(e) => update(item.id, { title: e.target.value })} aria-label={`Deliverable ${idx + 1} title`} className={`min-w-0 flex-1 rounded border border-transparent bg-transparent px-2 py-1.5 text-[15px] hover:border-slate-300 focus:border-slate-400 focus:bg-white ${item.completed ? "text-slate-500 line-through" : "text-slate-900"}`}/>
            <span className={`hidden shrink-0 rounded-full px-2 py-0.5 text-xs font-medium sm:inline ${item.completed ? "bg-emerald-50 text-emerald-800" : "bg-slate-100 text-slate-700"}`}>
              {item.completed ? "Done" : "Pending"}
            </span>
            <Button variant="danger" size="sm" icon={Trash2} aria-label={`Remove deliverable ${idx + 1}`} onClick={() => onChange(items.filter((i) => i.id !== item.id))}/>
          </li>))}
      </ul>

      <div className="mt-3 flex gap-2">
        <label htmlFor="new-deliverable" className="sr-only">New deliverable</label>
        <input id="new-deliverable" type="text" value={draft} maxLength={300} placeholder="Add a deliverable…" onChange={(e) => setDraft(e.target.value)} onKeyDown={(e) => e.key === "Enter" && add()} className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"/>
        <Button icon={Plus} onClick={add} disabled={!draft.trim()}>Add</Button>
      </div>
    </SectionCard>);
}
