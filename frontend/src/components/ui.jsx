import { useEffect, useRef, useState } from "react";
import { ChevronDown, CircleCheck, CircleDashed, CircleHelp, LoaderCircle } from "lucide-react";
const VARIANTS = {
    primary: "bg-blue-600 text-white hover:bg-blue-700 disabled:bg-slate-200 disabled:text-slate-500",
    secondary: "border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 disabled:text-slate-400",
    ghost: "text-slate-700 hover:bg-slate-100 disabled:text-slate-400",
    danger: "text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:text-slate-300",
};
export function Button({ variant = "secondary", size = "md", icon: Icon, loading, className = "", children, disabled, ...rest }) {
    const pad = size === "sm" ? "px-2.5 py-1.5 text-sm" : "px-4 py-2.5 text-sm";
    return (<button type="button" disabled={disabled || loading} className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition-colors disabled:cursor-not-allowed ${pad} ${VARIANTS[variant]} ${className}`} {...rest}>
      {loading ? (<LoaderCircle className="h-4 w-4 animate-spin" aria-hidden/>) : (Icon && <Icon className="h-4 w-4" aria-hidden/>)}
      {children}
    </button>);
}
export const STATUS_META = {
    confirmed: {
        label: "Confirmed",
        icon: CircleCheck,
        badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
        rule: "border-l-emerald-500",
    },
    unclear: {
        label: "Unclear",
        icon: CircleHelp,
        badge: "border-amber-200 bg-amber-50 text-amber-900",
        rule: "border-l-amber-500",
    },
    missing: {
        label: "Missing",
        icon: CircleDashed,
        badge: "border-red-200 bg-red-50 text-red-800",
        rule: "border-l-red-500",
    },
};
export function StatusBadge({ status }) {
    const { label, icon: Icon, badge } = STATUS_META[status];
    return (<span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge}`}>
      <Icon className="h-3.5 w-3.5" aria-hidden/>
      {label}
    </span>);
}
export function SectionCard({ id, title, icon: Icon, description, actions, children, }) {
    const [open, setOpen] = useState(true);
    const bodyId = id ? `${id}-body` : undefined;
    // Jumping to a collapsed section from the nav or a next-step link re-opens it.
    useEffect(() => {
        if (!id) return;
        const onHash = () => window.location.hash.slice(1) === id && setOpen(true);
        window.addEventListener("hashchange", onHash);
        return () => window.removeEventListener("hashchange", onHash);
    }, [id]);
    return (<section id={id} className="scroll-mt-28 rounded-lg border border-slate-200 bg-white">
      <header className={`flex flex-wrap items-start justify-between gap-3 px-4 py-3 sm:px-5 ${open ? "border-b border-slate-200" : ""}`}>
        <div className="min-w-0">
          <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
            {Icon && <Icon className="h-4 w-4 text-slate-500" aria-hidden/>}
            {title}
          </h2>
          {description && <p className="mt-0.5 text-sm text-slate-600">{description}</p>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {actions}
          <button type="button" aria-expanded={open} aria-controls={bodyId} aria-label={open ? "Collapse section" : "Expand section"} title={open ? "Collapse" : "Expand"} onClick={() => setOpen((o) => !o)} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100">
            <ChevronDown className={`h-4 w-4 transition-transform ${open ? "" : "-rotate-90"}`} aria-hidden/>
          </button>
        </div>
      </header>
      <div id={bodyId} hidden={!open} className="px-4 py-4 sm:px-5">{children}</div>
    </section>);
}
export function ConfirmDialog({ open, title, body, confirmLabel, cancelLabel = "Cancel", onConfirm, onCancel, }) {
    const cancelRef = useRef(null);
    useEffect(() => {
        if (!open)
            return;
        cancelRef.current?.focus();
        const onKey = (e) => e.key === "Escape" && onCancel();
        window.addEventListener("keydown", onKey);
        return () => window.removeEventListener("keydown", onKey);
    }, [open, onCancel]);
    if (!open)
        return null;
    return (<div className="fixed inset-0 z-40 grid place-items-center bg-slate-900/50 p-4">
      <div role="alertdialog" aria-modal="true" aria-labelledby="dlg-title" aria-describedby="dlg-body" className="w-full max-w-md rounded-lg bg-white p-5 shadow-xl">
        <h2 id="dlg-title" className="text-base font-semibold">{title}</h2>
        <p id="dlg-body" className="mt-2 text-sm text-slate-600">{body}</p>
        <div className="mt-5 flex justify-end gap-2">
          <Button ref={cancelRef} onClick={onCancel} variant="secondary">
            {cancelLabel}
          </Button>
          <Button variant="primary" onClick={onConfirm}>{confirmLabel}</Button>
        </div>
      </div>
    </div>);
}
