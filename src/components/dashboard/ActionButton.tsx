import type { ButtonHTMLAttributes, ReactNode } from "react";

type ActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary";
  children: ReactNode;
};

export default function ActionButton({
  variant = "primary",
  className = "",
  children,
  ...props
}: ActionButtonProps) {
  const classes =
    variant === "primary"
      ? "bg-primary text-white shadow-[0_6px_18px_-8px_rgba(247,24,73,0.55)] hover:bg-primary/90"
      : "border border-border bg-background-elevated text-text hover:bg-border-subtle";

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-60 ${classes} ${className}`}
    >
      {children}
    </button>
  );
}
