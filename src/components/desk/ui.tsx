import { useState, type ReactNode } from "react";

export function Btn({
  children,
  onClick,
  disabled,
}: {
  children: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="min-h-11 border border-line bg-transparent px-3 text-xs font-semibold tracking-widest text-ink uppercase hover:bg-copper/25 disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid items-center gap-1 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-3">
      <div className="text-sm text-ink">{label}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border border-line-dim bg-panel">
      <h2 className="bg-copper-deep px-3 py-2 text-xs font-semibold tracking-widest text-ink uppercase">{title}</h2>
      <div className="flex flex-col gap-3 p-3">{children}</div>
    </section>
  );
}

export function Select({
  value,
  onChange,
  children,
}: {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <select
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className="min-h-11 w-full border border-line bg-field px-2 text-sm text-ink"
    >
      {children}
    </select>
  );
}

export function TextInput({
  value,
  onChange,
  mono,
  placeholder,
}: {
  value: string;
  onChange: (value: string) => void;
  mono?: boolean;
  placeholder?: string;
}) {
  return (
    <input
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
      className={`min-h-11 w-full border border-line bg-field px-2 text-sm text-ink ${mono ? "font-mono text-xs" : ""}`}
    />
  );
}

export function Stepper({
  value,
  onChange,
  min = -2147483648,
  max = 2147483647,
  step = 1,
  digits = 0,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  digits?: number;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? (digits > 0 ? value.toFixed(digits) : String(Math.trunc(value)));

  function commit(raw: string) {
    setDraft(null);
    const parsed = Number(raw);
    if (!Number.isFinite(parsed)) return;
    const next = digits > 0 ? parsed : Math.trunc(parsed);
    onChange(Math.min(max, Math.max(min, next)));
  }

  function nudge(direction: number) {
    setDraft(null);
    const next = value + step * direction;
    const rounded = digits > 0 ? Math.round(next * 10 ** digits) / 10 ** digits : Math.trunc(next);
    onChange(Math.min(max, Math.max(min, rounded)));
  }

  return (
    <div className="flex min-h-11 border border-line bg-field">
      <input
        value={shown}
        inputMode="decimal"
        aria-label="Value"
        onChange={(event) => setDraft(event.target.value)}
        onBlur={() => commit(shown)}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        className="w-full min-w-0 flex-1 bg-transparent px-2 text-right text-sm text-ink outline-none"
      />
      <button type="button" className="w-11 shrink-0 border-l border-line text-lg text-ink" onClick={() => nudge(1)}>
        +
      </button>
      <button type="button" className="w-11 shrink-0 border-l border-line text-lg text-ink" onClick={() => nudge(-1)}>
        −
      </button>
    </div>
  );
}

export function TabBar({
  tabs,
  value,
  onChange,
}: {
  tabs: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-line-dim bg-bg px-2">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => onChange(tab.id)}
          className={`shrink-0 px-3 py-3 text-sm font-semibold tracking-wide uppercase ${
            value === tab.id ? "text-copper-soft" : "text-dim"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function Check({
  checked,
  onChange,
  label,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5 accent-copper"
      />
      {label}
    </label>
  );
}
