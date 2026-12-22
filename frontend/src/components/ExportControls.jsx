import { useState } from "react";
import { Copy, Download, FileDown, FileText, Mail, MessageCircle, MessageCircleQuestion, NotebookText, Printer } from "lucide-react";
import { Button, SectionCard } from "./ui";
import { useCopy } from "./Toast";
import { buildExport } from "../lib/exports";
import { downloadText, fileStamp } from "../lib/download";

const FORMATS = [
  { id: "markdown", label: "Markdown", icon: FileText, ext: "md", hint: "Complete brief: request, risk, requirements, checklist and questions." },
  { id: "whatsapp", label: "WhatsApp", icon: MessageCircle, ext: "txt", hint: "Short message for the client with confirmed points and questions." },
  { id: "email", label: "Email", icon: Mail, ext: "txt", hint: "Subject and body, ready to paste into your email app." },
  { id: "brief", label: "Brief only", icon: NotebookText, ext: "txt", hint: "Your edited draft brief as plain text." },
  { id: "questions", label: "Questions", icon: MessageCircleQuestion, ext: "txt", hint: "Client questions grouped by priority." },
];

export function ExportControls({ data, names, onNames }) {
  const copy = useCopy();
  const [format, setFormat] = useState("markdown");
  const active = FORMATS.find((f) => f.id === format);
  const text = buildExport(format, { ...data, names });
  const showNames = format === "whatsapp" || format === "email";

  return (
    <SectionCard
      id="export"
      title="Copy, download and print"
      icon={FileDown}
      description="Built from your edited brief, checklist and questions. Nothing is sent anywhere automatically."
      actions={
        <>
          <Button icon={Printer} onClick={() => window.print()}>Print / Save as PDF</Button>
          <Button
            icon={Download}
            onClick={() => downloadText(`briefready-${format}-${fileStamp()}.${active.ext}`, text, active.ext === "md" ? "text/markdown" : "text/plain")}
          >
            Download .{active.ext}
          </Button>
          <Button variant="primary" icon={Copy} onClick={() => copy(text, `${active.label} export`)}>
            Copy {active.label}
          </Button>
        </>
      }
    >
      <div role="tablist" aria-label="Export format" className="flex flex-wrap gap-1.5">
        {FORMATS.map((f) => {
          const Icon = f.icon;
          const selected = f.id === format;
          return (
            <button
              key={f.id}
              role="tab"
              type="button"
              id={`tab-${f.id}`}
              aria-selected={selected}
              aria-controls="export-preview"
              onClick={() => setFormat(f.id)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-sm font-medium ${
                selected ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white text-slate-800 hover:bg-slate-50"
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden />
              {f.label}
            </button>
          );
        })}
      </div>
      <p className="mt-2 text-sm text-slate-600">{active.hint}</p>

      {showNames && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="client-name" className="mb-1 block text-sm font-medium text-slate-800">Client's name <span className="font-normal text-slate-500">(optional)</span></label>
            <input id="client-name" type="text" value={names.client} maxLength={80} onChange={(e) => onNames({ ...names, client: e.target.value })} placeholder="e.g. Priya" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="sender-name" className="mb-1 block text-sm font-medium text-slate-800">Your name <span className="font-normal text-slate-500">(optional)</span></label>
            <input id="sender-name" type="text" value={names.sender} maxLength={80} onChange={(e) => onNames({ ...names, sender: e.target.value })} placeholder="e.g. Nishchay" className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm" />
          </div>
        </div>
      )}

      <pre
        id="export-preview"
        role="tabpanel"
        aria-labelledby={`tab-${format}`}
        tabIndex={0}
        className="mt-3 max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-md border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-800"
      >
        {text || "Nothing to export yet."}
      </pre>
    </SectionCard>
  );
}
