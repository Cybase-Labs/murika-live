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
      ? "bg-primary text-white hover:bg-primary/90"
      : "border border-white/10 bg-white/[0.05] text-white hover:bg-white/[0.09]";

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${classes} ${className}`}
    >
      {children}
    </button>
  );
}
