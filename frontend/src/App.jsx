import { useCallback, useEffect, useState } from "react";
import { ArrowUp, Check, CircleCheck, Copy, Download, LoaderCircle, Plus, ServerCrash } from "lucide-react";
import { RequestInput } from "./components/RequestInput";
import { AnalysisWorkspace } from "./components/AnalysisWorkspace";
import { PrintView } from "./components/PrintView";
import { Button, ConfirmDialog } from "./components/ui";
import { ToastProvider, useCopy } from "./components/Toast";
import { analyzeRequest, checkHealth, rescanWithReply, ApiError } from "./services/api";
import { editsFromAnalysis, fingerprint } from "./lib/workspace";
import { markdownExport, questionsText } from "./lib/exports";
import { downloadText, fileStamp } from "./lib/download";
import { clearSession, loadSession, saveSession } from "./lib/session";
import { useTheme } from "./lib/theme";
import { ThemeToggle } from "./components/ThemeToggle";

const NAV = [
  ["summary", "Summary"],
  ["risk", "Scope risk"],
  ["requirements", "Requirements"],
  ["brief", "Draft brief"],
  ["checklist", "Checklist"],
  ["questions", "Questions"],
  ["rescan", "Client reply"],
  ["export", "Export"],
];

const messageOf = (e) => (e instanceof ApiError ? e.message : "Something went wrong. Please try again.");
const riskPoint = (a) => ({ score: a.scope_risk.score, level: a.scope_risk.risk_level });

function Shell() {
  const copy = useCopy();
  const [theme, setTheme] = useTheme();
  const [showTop, setShowTop] = useState(false);
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 700);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  const [boot] = useState(() => loadSession());
  const [health, setHealth] = useState("checking");
  const [input, setInput] = useState(boot?.input ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  // Pristine backend response: this exact object is what /api/rescan receives.
  const [analysis, setAnalysis] = useState(boot?.analysis ?? null);
  const [replies, setReplies] = useState(boot?.replies ?? []);
  const [changes, setChanges] = useState(boot?.changes ?? null);
  const [previousRisk, setPreviousRisk] = useState(boot?.previousRisk ?? null);
  const [scoreHistory, setScoreHistory] = useState(boot?.scoreHistory ?? []);
  const [edits, setEdits] = useState(boot?.edits ?? null);
  const [baseline, setBaseline] = useState(boot?.baseline ?? "");
  const [names, setNames] = useState(boot?.names ?? { client: "", sender: "" });

  const [rescanLoading, setRescanLoading] = useState(false);
  const [rescanError, setRescanError] = useState(null);
  const [pendingReply, setPendingReply] = useState(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const ping = useCallback(() => {
    setHealth("checking");
    checkHealth().then(() => setHealth("online")).catch(() => setHealth("offline"));
  }, []);
  useEffect(ping, [ping]); // wake-up ping for cold-starting hosts

  // Tab-session autosave (sessionStorage). Cleared when the tab closes.
  useEffect(() => {
    saveSession({ input, analysis, replies, changes, previousRisk, scoreHistory, edits, baseline, names });
  }, [input, analysis, replies, changes, previousRisk, scoreHistory, edits, baseline, names]);

  const dirty = !!edits && fingerprint(edits) !== baseline;

  const load = (a, prev) => {
    const next = editsFromAnalysis(a, prev);
    setAnalysis(a);
    setEdits(next);
    setBaseline(fingerprint(next));
  };

  const analyse = async () => {
    const text = input.trim();
    if (!text) return;
    setLoading(true);
    setError(null);
    try {
      const result = await analyzeRequest(text);
      setReplies([]);
      setChanges(null);
      setPreviousRisk(null);
      setRescanError(null);
      setScoreHistory([riskPoint(result)]);
      load(result, null);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setLoading(false);
    }
  };

  const runRescan = async (reply) => {
    if (!analysis) return;
    setPendingReply(null);
    setRescanLoading(true);
    setRescanError(null);
    // The backend recombines original_request + "\n" + client_reply, so send every reply so far.
    const accumulated = [...replies, reply];
    try {
      const res = await rescanWithReply(accumulated.join("\n"), analysis);
      setPreviousRisk(analysis.scope_risk);
      setReplies(accumulated);
      setChanges(res.changes);
      setScoreHistory((h) => [...h, riskPoint(res.updated_analysis)]);
      load(res.updated_analysis, edits);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      setRescanError(messageOf(e));
    } finally {
      setRescanLoading(false);
    }
  };

  const requestRescan = (reply) => (dirty ? setPendingReply(reply) : runRescan(reply));

  const startOver = () => {
    clearSession();
    setAnalysis(null);
    setEdits(null);
    setBaseline("");
    setReplies([]);
    setChanges(null);
    setPreviousRisk(null);
    setScoreHistory([]);
    setRescanError(null);
    setError(null);
    setConfirmReset(false);
    window.scrollTo({ top: 0 });
  };

  const exportData = analysis && edits
    ? { analysis, replies, brief: edits.brief, deliverables: edits.deliverables, questions: edits.questions, names }
    : null;

  const healthChip =
    health === "online" ? (
      <span className="hidden items-center gap-1.5 text-xs text-emerald-800 md:inline-flex"><CircleCheck className="h-3.5 w-3.5" aria-hidden />Server ready</span>
    ) : health === "checking" ? (
      <span className="hidden items-center gap-1.5 text-xs text-slate-600 md:inline-flex"><LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden />Connecting to server…</span>
    ) : (
      <button type="button" onClick={ping} className="inline-flex items-center gap-1.5 rounded text-xs text-red-800 underline">
        <ServerCrash className="h-3.5 w-3.5" aria-hidden />Server unreachable. Retry
      </button>
    );

  return (
    <>
      <div className="min-h-screen print:hidden">
        <a href="#main" className="sr-only rounded bg-slate-900 px-3 py-2 text-sm text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50">Skip to main content</a>
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
            <a href="/" aria-label="BriefReady home" className="flex items-center">
              <img src="/logo-lockup.svg" alt="BriefReady" height="32" className="h-8 w-auto dark:hidden" />
              <img src="/logo-lockup-dark.svg" alt="BriefReady" height="32" className="hidden h-8 w-auto dark:block" />
            </a>
            <div className="flex items-center gap-2 sm:gap-3">
              {healthChip}
              <ThemeToggle theme={theme} onChange={setTheme} />
              {exportData && (
                <>
                  <Button size="sm" variant="primary" icon={Copy} aria-label="Copy client questions" onClick={() => copy(questionsText(edits.questions), "Client questions")}>
                    <span className="hidden sm:inline">Copy questions</span>
                  </Button>
                  <Button
                    size="sm"
                    icon={Download}
                    aria-label="Download brief as Markdown"
                    onClick={() => downloadText(`briefready-brief-${fileStamp()}.md`, markdownExport(exportData), "text/markdown")}
                  >
                    <span className="hidden sm:inline">Download</span>
                  </Button>
                  <Button size="sm" icon={Plus} aria-label="New request" onClick={() => (dirty || replies.length ? setConfirmReset(true) : startOver())}>
                    <span className="hidden sm:inline">New request</span>
                  </Button>
                </>
              )}
            </div>
          </div>
          {analysis && (
            <nav aria-label="Sections" className="border-t border-slate-100">
              <ul className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 py-1.5 sm:px-6">
                {NAV.map(([id, label]) => (
                  <li key={id}>
                    <a href={`#${id}`} className="block whitespace-nowrap rounded px-2.5 py-1 text-sm text-slate-700 hover:bg-slate-100">
                      {label}
                    </a>
                  </li>
                ))}
                <li className="ml-auto hidden shrink-0 items-center gap-1.5 pl-4 text-xs text-slate-500 lg:flex">
                  <Check className="h-3.5 w-3.5" aria-hidden /> Autosaved in this tab
                </li>
              </ul>
            </nav>
          )}
        </header>

        <main id="main" tabIndex={-1} className="outline-none">
          {!analysis || !edits ? (
            <RequestInput value={input} onChange={setInput} onSubmit={analyse} loading={loading} error={error} />
          ) : (
            <AnalysisWorkspace
              analysis={analysis}
              replies={replies}
              changes={changes}
              previousRisk={previousRisk}
              scoreHistory={scoreHistory}
              edits={edits}
              onEdits={setEdits}
              names={names}
              onNames={setNames}
              rescanLoading={rescanLoading}
              rescanError={rescanError}
              onRescan={requestRescan}
              onDismissChanges={() => setChanges(null)}
            />
          )}
        </main>

        <footer className="mx-auto max-w-7xl px-4 py-8 text-xs text-slate-500 sm:px-6">
          <p>
            The AI proposes, the backend verifies, you decide. Nothing is sent to your client automatically. Don't paste passwords or NDA-protected material: requests go to the configured AI provider. Your work is kept only in this browser tab and is cleared when you close it.
          </p>
        </footer>

        {showTop && (
          <button type="button" aria-label="Back to top" title="Back to top" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} className="fixed bottom-5 right-4 z-30 rounded-full border border-slate-300 bg-white p-2.5 text-slate-700 shadow-md hover:bg-slate-50">
            <ArrowUp className="h-4 w-4" aria-hidden />
          </button>
        )}

        <ConfirmDialog
          open={pendingReply !== null}
          title="Re-scanning replaces your edits"
          body="You've edited the brief, checklist or questions. A re-scan generates a fresh analysis and will overwrite those edits. Ticked deliverables with the same name keep their tick."
          confirmLabel="Re-scan and replace"
          cancelLabel="Keep my edits"
          onConfirm={() => pendingReply && runRescan(pendingReply)}
          onCancel={() => setPendingReply(null)}
        />
        <ConfirmDialog
          open={confirmReset}
          title="Start a new request?"
          body="Your current analysis, client replies and any edits will be discarded. Copy or download anything you want to keep first."
          confirmLabel="Discard and start over"
          cancelLabel="Stay here"
          onConfirm={startOver}
          onCancel={() => setConfirmReset(false)}
        />
      </div>
      {exportData && <PrintView {...exportData} />}
    </>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Shell />
    </ToastProvider>
  );
}
