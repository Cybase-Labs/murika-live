'use client'

import { useLocale } from 'next-intl'

const RETENTION = [62, 78, 54, 86, 71, 63, 81, 74]

export default function CreatorAnalyticsPage() {
  const locale = useLocale()

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#05050b] via-[#0d0a12] to-[#15070d] px-4 pb-16 pt-28 text-white md:px-8 lg:px-16">
      <div className="mx-auto w-full max-w-7xl">
        <header className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-murika-yellow">Creator Analytics</p>
          <h1 className="mt-1 text-4xl font-black uppercase leading-none md:text-6xl">Performance Overview</h1>
          <p className="mt-3 max-w-2xl text-white/70">Dummy analytics preview for live stream reach, watch time, revenue, and retention.</p>
        </header>

        <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Peak concurrent', value: '1,248', accent: 'text-brand-red' },
            { label: 'Avg watch time', value: '31m', accent: 'text-murika-yellow' },
            { label: 'Chat rate', value: '63/min', accent: 'text-murika-purple' },
            { label: 'Revenue', value: '$11,948', accent: 'text-white' },
          ].map((item) => (
            <div key={item.label} className="rounded-[26px] border border-white/10 bg-white/[0.03] p-5">
              <p className="text-xs uppercase tracking-[0.18em] text-white/55">{item.label}</p>
              <p className={`mt-2 text-4xl font-black ${item.accent}`}>{item.value}</p>
            </div>
          ))}
        </section>

        <section className="mt-6 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-black text-white">Retention curve</h2>
              <span className="rounded-full border border-white/15 bg-black/30 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white/60">Dummy chart</span>
            </div>
            <div className="flex h-64 items-end gap-3 rounded-2xl border border-white/10 bg-black/30 p-4">
              {RETENTION.map((value, index) => (
                <div key={index} className="flex-1">
                  <div className="flex h-48 items-end rounded-xl bg-white/[0.03] px-2">
                    <div className="w-full rounded-t-xl bg-gradient-to-t from-brand-red via-murika-purple to-murika-yellow" style={{ height: `${value}%` }} />
                  </div>
                  <p className="mt-2 text-center text-xs text-white/55">{index + 1}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4 rounded-[28px] border border-white/10 bg-[#11131a]/92 p-5 md:p-6">
            <h2 className="text-2xl font-black text-white">Audience breakdown</h2>
            {[
              { label: 'Returning viewers', value: '64%', color: 'bg-brand-red' },
              { label: 'New viewers', value: '24%', color: 'bg-murika-purple' },
              { label: 'Members', value: '12%', color: 'bg-murika-yellow' },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-white/10 bg-black/30 p-4">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-semibold text-white">{item.label}</p>
                  <span className="text-sm font-black text-white">{item.value}</span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10"><div className={`h-full rounded-full ${item.color}`} style={{ width: item.value }} /></div>
              </div>
            ))}
          </div>
        </section>

        <div className="mt-6">
          <a href={`/${locale}/streamer/studio`} className="inline-flex rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15">Open Streamer Studio</a>
        </div>
      </div>
    </main>
  )
}
