type ToggleProps = {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
};

export default function Toggle({ label, description, checked, onChange }: ToggleProps) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 rounded-2xl border border-subtle bg-background-card p-4 text-left transition hover:bg-background-elevated"
      aria-pressed={checked}
    >
      <span>
        <span className="block text-sm font-bold text-text">{label}</span>
        {description && <span className="mt-1 block text-sm leading-5 text-text-secondary">{description}</span>}
      </span>
      <span
        className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition ${
          checked ? "bg-primary" : "bg-border dark:bg-white/15"
        }`}
      >
        <span
          className={`h-5 w-5 rounded-full bg-white shadow-sm ring-1 ring-black/10 transition dark:shadow-none dark:ring-0 ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </span>
    </button>
  );
}
