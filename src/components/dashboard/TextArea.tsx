import type { TextareaHTMLAttributes } from "react";

type TextAreaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  label: string;
  error?: string;
};

export default function TextArea({ label, error, className = "", ...props }: TextAreaProps) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-2 block text-sm font-semibold text-zinc-300">{label}</span>
      <textarea
        {...props}
        className={`min-h-28 w-full rounded-2xl border bg-white/[0.045] px-4 py-3 text-sm text-white outline-none transition placeholder:text-zinc-600 focus:border-primary/60 focus:bg-white/[0.07] ${
          error ? "border-red-400/50" : "border-white/10"
        }`}
      />
      {error && <span className="mt-2 block text-xs font-semibold text-red-300">{error}</span>}
    </label>
  );
}
