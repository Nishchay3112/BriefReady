import { createContext, useCallback, useContext, useRef, useState } from "react";
import { Check, TriangleAlert } from "lucide-react";
const ToastContext = createContext({ notify: () => { } });
export function ToastProvider({ children }) {
    const [toast, setToast] = useState(null);
    const timer = useRef(undefined);
    const notify = useCallback((message, kind = "success", detail) => {
        window.clearTimeout(timer.current);
        setToast({ id: Date.now(), message, kind, detail });
        timer.current = window.setTimeout(() => setToast(null), kind === "error" ? 5000 : 2600);
    }, []);
    return (<ToastContext.Provider value={{ notify }}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
        {toast && (<div key={toast.id} className={`flex max-w-md items-start gap-3 rounded-lg px-4 py-3 text-sm text-white shadow-lg ${toast.kind === "error" ? "bg-red-700" : "bg-slate-900"}`}>
            {toast.kind === "error" ? (<TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden/>) : (<Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden/>)}
            <div>
              <p className="font-medium">{toast.message}</p>
              {toast.detail && <p className="text-slate-300">{toast.detail}</p>}
            </div>
          </div>)}
      </div>
    </ToastContext.Provider>);
}
async function writeClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return;
    }
    // Fallback for non-secure contexts or older browsers.
    const el = document.createElement("textarea");
    el.value = text;
    el.setAttribute("readonly", "");
    el.style.position = "fixed";
    el.style.opacity = "0";
    document.body.appendChild(el);
    el.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(el);
    if (!ok)
        throw new Error("copy failed");
}
export function useCopy() {
    const { notify } = useContext(ToastContext);
    return useCallback(async (text, label) => {
        if (!text.trim()) {
            notify("Nothing to copy yet.", "error");
            return false;
        }
        try {
            await writeClipboard(text);
            notify("Copied to clipboard!", "success", label);
            return true;
        }
        catch {
            notify("Couldn't copy automatically.", "error", "Select the text and copy it manually.");
            return false;
        }
    }, [notify]);
}
