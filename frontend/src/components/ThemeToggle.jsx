import { Monitor, Moon, Sun } from "lucide-react";

const OPTIONS = [
  ["light", "Light", Sun],
  ["system", "System", Monitor],
  ["dark", "Dark", Moon],
];
const NEXT = { light: "dark", dark: "system", system: "light" };

export function ThemeToggle({ theme, onChange }) {
  const Current = OPTIONS.find(([v]) => v === theme)[2];
  return (
    <>
      <div role="radiogroup" aria-label="Colour theme" className="hidden items-center rounded-md border border-slate-300 p-0.5 sm:inline-flex">
        {OPTIONS.map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={theme === value}
            aria-label={`${label} theme`}
            title={`${label} theme`}
            onClick={() => onChange(value)}
            className={`rounded p-1.5 ${theme === value ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"}`}
          >
            <Icon className="h-4 w-4" aria-hidden />
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => onChange(NEXT[theme])}
        aria-label={`Theme: ${theme}. Switch to ${NEXT[theme]}`}
        className="rounded-md border border-slate-300 p-2 text-slate-700 hover:bg-slate-100 sm:hidden"
      >
        <Current className="h-4 w-4" aria-hidden />
      </button>
    </>
  );
}
