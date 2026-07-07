"use client";

import Link from "next/link";
import { useLocale } from "next-intl";
import { AlertTriangle, Clock3, LockKeyhole, UserPlus, XCircle } from "lucide-react";
import type { ReactNode } from "react";

type AccessStateProps = {
  redirectTo?: string;
  creative?: boolean;
};

function AccessStateCard({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: typeof LockKeyhole;
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <section className="grid min-h-[60vh] place-items-center">
      <div className="w-full max-w-2xl rounded-[32px] border border-white/10 bg-white/[0.045] p-8 text-center shadow-2xl shadow-black/20">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary/15 text-primary">
          <Icon className="h-7 w-7" />
        </div>
        <h1 className="mt-6 text-2xl font-bold text-white [letter-spacing:0!important] [text-transform:none!important]">
          {title}
        </h1>
        <p className="mx-auto mt-3 max-w-xl text-sm leading-6 text-zinc-400">{description}</p>
        {children ? <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">{children}</div> : null}
      </div>
    </section>
  );
}

export function LoginRequiredState({ redirectTo, creative }: AccessStateProps) {
  const locale = useLocale();
  const signupHref = creative
    ? `/${locale}/signup?role=creative${redirectTo ? `&redirect=${encodeURIComponent(redirectTo)}` : ""}`
    : `/${locale}/signup${redirectTo ? `?redirect=${encodeURIComponent(redirectTo)}` : ""}`;

  return (
    <AccessStateCard
      icon={LockKeyhole}
      title="Sign up required"
      description={creative ? "Sign up as a creative to access Creative Studio." : "Sign up or log in to access your Murika dashboard."}
    >
      <Link href={signupHref} className="inline-flex items-center justify-center rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary/90">
        {creative ? "Sign up as Creative" : "Go to signup"}
      </Link>
    </AccessStateCard>
  );
}

export function CreatorAccessRequiredState() {
  const locale = useLocale();

  return (
    <AccessStateCard
      icon={UserPlus}
      title="Start creating on Murika"
      description="Sign up as a creative to create events, sell tickets, manage livestreams, track analytics, and receive payouts."
    >
      <Link href={`/${locale}/signup?role=creative`} className="inline-flex items-center justify-center rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary/90">
        Sign up as Creative
      </Link>
      <Link href={`/${locale}/dashboard`} className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] px-5 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]">
        Back to Dashboard
      </Link>
    </AccessStateCard>
  );
}

export function CreativePendingState() {
  const locale = useLocale();

  return (
    <AccessStateCard
      icon={Clock3}
      title="Creative account under review"
      description="Your creative account is being reviewed. We'll notify you when it's approved."
    >
      <Link href={`/${locale}/dashboard`} className="inline-flex items-center justify-center rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary/90">
        Back to Dashboard
      </Link>
    </AccessStateCard>
  );
}

export const CreatorPendingApprovalState = CreativePendingState;

export function CreatorRejectedState() {
  const locale = useLocale();

  return (
    <AccessStateCard
      icon={XCircle}
      title="Creative account not approved"
      description="Your creative account was not approved. You can sign up again or contact Murika support."
    >
      <Link href={`/${locale}/signup?role=creative`} className="inline-flex items-center justify-center rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary/90">
        Sign up as Creative
      </Link>
      <Link href={`/${locale}/dashboard`} className="inline-flex items-center justify-center rounded-2xl border border-white/10 bg-white/[0.05] px-5 py-3 text-sm font-bold text-white transition hover:bg-white/[0.09]">
        Back to Dashboard
      </Link>
    </AccessStateCard>
  );
}

export function CreatorAccessUnknownState() {
  const locale = useLocale();

  return (
    <AccessStateCard
      icon={AlertTriangle}
      title="Creative Studio unavailable"
      description="We could not confirm your creator access right now. Please return to your dashboard and try again."
    >
      <Link href={`/${locale}/dashboard`} className="inline-flex items-center justify-center rounded-2xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary/90">
        Back to dashboard
      </Link>
    </AccessStateCard>
  );
}
