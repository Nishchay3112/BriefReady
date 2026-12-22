import { Copy, RotateCcw, Info, PencilLine } from "lucide-react";
import { Button, SectionCard } from "./ui";
import { useCopy } from "./Toast";
import { charCount } from "../lib/format";
export function DraftBriefEditor({ value, generated, onChange }) {
    const copy = useCopy();
    const edited = value !== generated;
    return (<SectionCard id="brief" title={<>
          Draft brief
          {edited && (<span className="rounded-full border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
              Edited
            </span>)}
        </>} icon={PencilLine} description="Generated from the verified analysis. Edit it freely before you copy or share it." actions={<>
          <Button size="sm" icon={RotateCcw} disabled={!edited} onClick={() => onChange(generated)}>
            Reset to generated
          </Button>
          <Button size="sm" variant="primary" icon={Copy} onClick={() => copy(value, "Draft brief")}>
            Copy brief
          </Button>
        </>}>
      <label htmlFor="draft-brief" className="sr-only">Draft brief</label>
      <textarea id="draft-brief" value={value} onChange={(e) => onChange(e.target.value)} rows={Math.min(24, Math.max(10, value.split("\n").length + 1))} spellCheck className="block w-full resize-y rounded-md border border-slate-300 bg-white px-3.5 py-3 text-[15px] leading-relaxed text-slate-900"/>
      <div className="mt-2 flex flex-wrap items-start justify-between gap-2 text-xs text-slate-600">
        <p className="flex items-start gap-1.5">
          <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden/>
          Editing this text doesn't change the verification badges. Those come from the backend's analysis of the original request.
        </p>
        <p className="tabular-nums">{charCount(value).toLocaleString()} characters</p>
      </div>
    </SectionCard>);
}
