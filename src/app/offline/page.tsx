import Link from "next/link";
import { WifiOff } from "lucide-react";

export default function OfflinePage() {
  return (
    <main className="grid min-h-screen place-items-center bg-[#090910] px-5 text-white">
      <section className="w-full max-w-lg rounded-3xl border border-white/10 bg-white/[0.035] p-8 text-center shadow-2xl shadow-black/30 sm:p-10">
        <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl border border-amber-300/20 bg-amber-300/10 text-amber-200"><WifiOff className="h-6 w-6" /></span>
        <p className="mt-6 text-xs font-bold uppercase tracking-[.2em] text-primary">Connection paused</p>
        <h1 className="mt-3 text-3xl font-bold tracking-tight">You’re offline</h1>
        <p className="mt-3 text-sm leading-6 text-zinc-400">Murika can’t reach the internet right now. Reconnect to load live events, account details, or payments.</p>
        <Link href="/en" className="mt-7 inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary/90">Try Murika again</Link>
      </section>
    </main>
  );
}
