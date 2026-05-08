'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { Activity, AlertTriangle, BarChart3, CheckCircle2, Mic, MonitorPlay, Radio, Shield, SlidersHorizontal, Users } from 'lucide-react'
import { useLocale } from 'next-intl'
import {
  STUDIO_COHOSTS,
  STUDIO_DUMMY_METRICS,
  STUDIO_REVENUE_PRESETS,
  STUDIO_TEMPLATES,
} from './dummy-data'

type Health = {
  bitrateKbps: number
  droppedFramesPct: number
  audioDb: number
  status: 'healthy' | 'warning'
}

function HealthBadge({ status }: { status: Health['status'] }) {
  if (status === 'healthy') {
    return <span className="inline-flex items-center gap-1 rounded-full border border-green-400/35 bg-green-500/15 px-2 py-1 text-xs font-bold text-green-300"><CheckCircle2 className="h-3.5 w-3.5" />Healthy</span>
  }

  return <span className="inline-flex items-center gap-1 rounded-full border border-murika-yellow/35 bg-murika-yellow/15 px-2 py-1 text-xs font-bold text-murika-yellow"><AlertTriangle className="h-3.5 w-3.5" />Warning</span>
}

export default function StreamerStudioPage() {
  const locale = useLocale()
  const [title, setTitle] = useState('Creative Systems Live')
  const [category, setCategory] = useState('Music')
  const [ticketType, setTicketType] = useState<'free' | 'paid'>('paid')
  const [price, setPrice] = useState(29)
  const [selectedTemplateId, setSelectedTemplateId] = useState(STUDIO_TEMPLATES[0].id)
  const [isLive, setIsLive] = useState(false)
  const [slowMode, setSlowMode] = useState(true)
  const [blockedWords, setBlockedWords] = useState('spam, scam, hate')
  const [health] = useState<Health>({ bitrateKbps: 6200, droppedFramesPct: 0.6, audioDb: -14, status: 'healthy' })

  const estimatedRevenue = useMemo(() => {
    const viewers = STUDIO_DUMMY_METRICS.estimatedPaidViewers
    return ticketType === 'paid' ? viewers * price : 0
  }, [ticketType, price])

  const applyTemplate = (templateId: string) => {
    const template = STUDIO_TEMPLATES.find((item) => item.id === templateId)
    if (!template) return

    setSelectedTemplateId(templateId)
    setCategory(template.category)
    setTicketType(template.ticketType)
    setPrice(template.defaultPrice)
    setTitle(template.name)
  }

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#06070f] via-[#0d0b16] to-[#130a0f] px-4 pb-16 pt-28 text-white md:px-8 lg:px-16">
      <div className="mx-auto w-full max-w-7xl">
        <header className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-murika-yellow">Murika Studio</p>
            <h1 className="mt-1 text-4xl font-black uppercase leading-none md:text-5xl">Streamer Control Room</h1>
            <p className="mt-2 max-w-2xl text-white/70">Set up your event, monitor stream quality, moderate chat, and track live performance metrics.</p>
          </div>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setIsLive((v) => !v)} className={`rounded-xl px-4 py-2 text-sm font-extrabold uppercase tracking-wide transition ${isLive ? 'bg-brand-red text-white' : 'bg-murika-purple text-white hover:brightness-110'}`}>
              {isLive ? 'End Stream' : 'Go Live'}
            </button>
            <button type="button" className="rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/15">Save Draft</button>
          </div>
        </header>

        <section className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-6">
              <h2 className="mb-4 inline-flex items-center gap-2 text-xl font-black uppercase"><SlidersHorizontal className="h-5 w-5 text-murika-yellow" /> Stream Setup</h2>
              <div className="mb-4 rounded-2xl border border-white/10 bg-black/30 p-4">
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-white/60">Templates (Dummy)</p>
                <div className="grid gap-2 md:grid-cols-3">
                  {STUDIO_TEMPLATES.map((template) => (
                    <button
                      key={template.id}
                      type="button"
                      onClick={() => applyTemplate(template.id)}
                      className={`rounded-xl border px-3 py-2 text-left transition ${selectedTemplateId === template.id ? 'border-murika-yellow/65 bg-murika-yellow/12' : 'border-white/10 bg-black/35 hover:border-white/25'}`}
                    >
                      <p className="text-sm font-bold text-white">{template.name}</p>
                      <p className="text-xs text-white/60">{template.defaultDuration} • {template.ticketType === 'paid' ? `$${template.defaultPrice}` : 'Free'}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="space-y-2">
                  <span className="text-sm font-semibold text-white/80">Event Title</span>
                  <input value={title} onChange={(e) => setTitle(e.target.value)} className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none focus:border-murika-purple" />
                </label>
                <label className="space-y-2">
                  <span className="text-sm font-semibold text-white/80">Category</span>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none focus:border-murika-purple">
                    <option>Music</option>
                    <option>Talks</option>
                    <option>Comedy</option>
                    <option>Education</option>
                  </select>
                </label>
                <label className="space-y-2">
                  <span className="text-sm font-semibold text-white/80">Ticket Type</span>
                  <select value={ticketType} onChange={(e) => setTicketType(e.target.value as 'free' | 'paid')} className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none focus:border-murika-purple">
                    <option value="paid">Paid Ticket</option>
                    <option value="free">Free Event</option>
                  </select>
                </label>
                <label className="space-y-2">
                  <span className="text-sm font-semibold text-white/80">Ticket Price (USD)</span>
                  <input type="number" min={0} value={price} onChange={(e) => setPrice(Number(e.target.value || 0))} disabled={ticketType === 'free'} className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-white outline-none disabled:opacity-60 focus:border-murika-purple" />
                </label>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-6">
              <h2 className="mb-4 inline-flex items-center gap-2 text-xl font-black uppercase"><Radio className="h-5 w-5 text-murika-yellow" /> Ingest Health</h2>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                  <div className="mb-2 flex items-center justify-between"><p className="text-xs uppercase tracking-wider text-white/60">Bitrate</p><HealthBadge status={health.status} /></div>
                  <p className="text-3xl font-black text-white">{health.bitrateKbps}</p>
                  <p className="text-xs text-white/50">kbps</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                  <p className="text-xs uppercase tracking-wider text-white/60">Dropped Frames</p>
                  <p className="text-3xl font-black text-white">{health.droppedFramesPct}%</p>
                  <p className="text-xs text-white/50">target: under 1%</p>
                </div>
                <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
                  <p className="text-xs uppercase tracking-wider text-white/60">Audio Level</p>
                  <p className="text-3xl font-black text-white">{health.audioDb} dB</p>
                  <p className="text-xs text-white/50">sweet spot: -18 to -10</p>
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="rounded-3xl border border-white/10 bg-[#10121d]/92 p-5 md:p-6">
              <h2 className="mb-4 inline-flex items-center gap-2 text-xl font-black uppercase"><MonitorPlay className="h-5 w-5 text-murika-yellow" /> Backstage Controls</h2>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" className="rounded-xl bg-brand-red px-3 py-2 text-sm font-extrabold uppercase tracking-wide text-white transition hover:brightness-110">Start Stream</button>
                <button type="button" className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-bold text-white transition hover:bg-white/15">BRB Slate</button>
                <button type="button" className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-bold text-white transition hover:bg-white/15">Scene A</button>
                <button type="button" className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-sm font-bold text-white transition hover:bg-white/15">Scene B</button>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#10121d]/92 p-5 md:p-6">
              <h2 className="mb-4 inline-flex items-center gap-2 text-xl font-black uppercase"><Users className="h-5 w-5 text-murika-yellow" /> Co-host Invites (Dummy)</h2>
              <div className="space-y-2">
                {STUDIO_COHOSTS.map((cohost) => (
                  <div key={cohost.id} className="flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3 py-2">
                    <div>
                      <p className="text-sm font-semibold text-white">{cohost.name}</p>
                      <p className="text-xs text-white/60">{cohost.role}</p>
                    </div>
                    <span className="rounded-full border border-white/20 bg-white/10 px-2 py-1 text-[11px] font-bold uppercase text-white/80">
                      {cohost.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#10121d]/92 p-5 md:p-6">
              <h2 className="mb-4 inline-flex items-center gap-2 text-xl font-black uppercase"><Shield className="h-5 w-5 text-murika-yellow" /> Moderation</h2>
              <label className="mb-3 flex items-center justify-between rounded-xl border border-white/10 bg-black/30 px-3 py-2">
                <span className="text-sm font-semibold">Slow mode</span>
                <input type="checkbox" checked={slowMode} onChange={(e) => setSlowMode(e.target.checked)} className="h-4 w-4 accent-brand-red" />
              </label>
              <label className="space-y-2">
                <span className="text-sm font-semibold text-white/80">Blocked words</span>
                <textarea value={blockedWords} onChange={(e) => setBlockedWords(e.target.value)} rows={3} className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-white outline-none focus:border-murika-purple" />
              </label>
            </div>

            <div className="rounded-3xl border border-white/10 bg-[#10121d]/92 p-5 md:p-6">
              <h2 className="mb-4 inline-flex items-center gap-2 text-xl font-black uppercase"><BarChart3 className="h-5 w-5 text-murika-yellow" /> Live Analytics</h2>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-white/10 bg-black/30 p-3"><p className="text-xs uppercase text-white/60">Concurrent</p><p className="text-2xl font-black">{STUDIO_DUMMY_METRICS.concurrent.toLocaleString()}</p></div>
                <div className="rounded-xl border border-white/10 bg-black/30 p-3"><p className="text-xs uppercase text-white/60">Chat/min</p><p className="text-2xl font-black">{STUDIO_DUMMY_METRICS.chatPerMin}</p></div>
                <div className="rounded-xl border border-white/10 bg-black/30 p-3"><p className="text-xs uppercase text-white/60">Revenue</p><p className="text-2xl font-black">${estimatedRevenue.toLocaleString()}</p></div>
                <div className="rounded-xl border border-white/10 bg-black/30 p-3"><p className="text-xs uppercase text-white/60">Avg Watch</p><p className="text-2xl font-black">{STUDIO_DUMMY_METRICS.avgWatchMinutes}m</p></div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-[0.18em] text-white/55">Preview portal</p>
              <h2 className="text-2xl font-black text-white">Open the other screens</h2>
            </div>
            <Link href={`/${locale}/watch-history`} className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15">Watch history</Link>
          </div>
          <div className="grid gap-3 md:grid-cols-4">
            <Link href={`/${locale}/streaming-schedule`} className="rounded-2xl border border-white/10 bg-black/30 p-4 transition hover:border-white/20"><p className="text-sm font-bold text-white">Schedule</p><p className="mt-1 text-xs text-white/65">Reminders & calendar</p></Link>
            <Link href={`/${locale}/creator/analytics`} className="rounded-2xl border border-white/10 bg-black/30 p-4 transition hover:border-white/20"><p className="text-sm font-bold text-white">Analytics</p><p className="mt-1 text-xs text-white/65">Retention and revenue</p></Link>
            <Link href={`/${locale}/moderation`} className="rounded-2xl border border-white/10 bg-black/30 p-4 transition hover:border-white/20"><p className="text-sm font-bold text-white">Moderation</p><p className="mt-1 text-xs text-white/65">Chat safety controls</p></Link>
            <Link href={`/${locale}/browse/events/1/player`} className="rounded-2xl border border-white/10 bg-black/30 p-4 transition hover:border-white/20"><p className="text-sm font-bold text-white">Player shell</p><p className="mt-1 text-xs text-white/65">Chapters and shortcuts</p></Link>
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-6">
          <h2 className="mb-4 inline-flex items-center gap-2 text-xl font-black uppercase"><Mic className="h-5 w-5 text-murika-yellow" /> Revenue Tools (Dummy)</h2>
          <div className="grid gap-3 md:grid-cols-3">
            {STUDIO_REVENUE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => {
                  setTicketType('paid')
                  setPrice(preset.price)
                }}
                className="rounded-xl border border-white/10 bg-black/30 p-4 text-left transition hover:border-white/25"
              >
                <p className="text-sm font-bold text-white">{preset.label}</p>
                <p className="mt-1 text-2xl font-black text-murika-yellow">${preset.price}</p>
                <p className="mt-1 text-xs text-white/65">{preset.perks}</p>
              </button>
            ))}
          </div>
        </section>

        <section className="mt-6 rounded-3xl border border-white/10 bg-white/[0.03] p-5 md:p-6">
          <h2 className="mb-4 inline-flex items-center gap-2 text-xl font-black uppercase"><Activity className="h-5 w-5 text-murika-yellow" /> Runbook Tips</h2>
          <div className="grid gap-3 md:grid-cols-3">
            <div className="rounded-xl border border-white/10 bg-black/30 p-4"><p className="mb-1 text-sm font-bold text-white">Before going live</p><p className="text-sm text-white/70">Verify encoder key, bitrate target, and audio meter before countdown starts.</p></div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-4"><p className="mb-1 text-sm font-bold text-white">During stream</p><p className="text-sm text-white/70">Watch dropped frames and chat moderation panel; activate BRB slate if instability appears.</p></div>
            <div className="rounded-xl border border-white/10 bg-black/30 p-4"><p className="mb-1 text-sm font-bold text-white">After stream</p><p className="text-sm text-white/70">Mark replay availability and review retention graph to improve next programming slot.</p></div>
          </div>
        </section>
      </div>
    </main>
  )
}
