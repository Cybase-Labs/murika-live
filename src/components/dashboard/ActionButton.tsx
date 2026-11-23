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
      : "border border-black/10 bg-white text-stone-900 hover:bg-[#f6f3f0]";

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-bold transition disabled:cursor-not-allowed disabled:opacity-60 ${classes} ${className}`}
    >
      {children}
    </button>
  );
}
