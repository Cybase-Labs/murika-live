'use client'

const USERS = [
  { name: 'Mika', reason: 'spam links', action: 'Muted 10m' },
  { name: 'Teta', reason: 'caps flood', action: 'Slow mode applied' },
  { name: 'Jules', reason: 'off-topic promo', action: 'Removed message' },
  { name: 'Aline', reason: 'helpful mod', action: 'Trusted' },
]

export default function ModerationDashboardPage() {
  return (
    <main className="min-h-screen bg-gradient-to-br from-[#05050b] via-[#0d0a12] to-[#12070d] px-4 pb-16 pt-28 text-white md:px-8 lg:px-16">
      <div className="mx-auto w-full max-w-7xl">
        <header className="mb-8">
          <p className="text-xs font-bold uppercase tracking-[0.22em] text-murika-yellow">Moderator Desk</p>
          <h1 className="mt-1 text-4xl font-black uppercase leading-none md:text-6xl">Live Moderation</h1>
          <p className="mt-3 max-w-2xl text-white/70">Dummy moderation dashboard for slow mode, bans, filtered words, and live message review.</p>
        </header>

        <section className="grid gap-6 xl:grid-cols-[1fr_0.85fr]">
          <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-black text-white">Message queue</h2>
              <div className="flex gap-2">
                <button type="button" className="rounded-xl bg-brand-red px-3 py-2 text-sm font-bold text-white">Ban user</button>
                <button type="button" className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm font-semibold text-white">Slow mode</button>
              </div>
            </div>
            <div className="space-y-3">
              {USERS.map((user) => (
                <div key={user.name} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/30 p-4">
                  <div>
                    <p className="text-sm font-bold text-white">{user.name}</p>
                    <p className="text-xs text-white/55">Reason: {user.reason}</p>
                  </div>
                  <span className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white/75">{user.action}</span>
                </div>
              ))}
            </div>
          </div>

          <aside className="space-y-4 rounded-[28px] border border-white/10 bg-[#11131a]/92 p-5 md:p-6">
            <h2 className="text-2xl font-black text-white">Safety settings</h2>
            {[
              'Block external links',
              'Require approval for first-time chatters',
              'Keyword filter enabled',
              'Auto-hide duplicate messages',
            ].map((item) => (
              <label key={item} className="flex items-center justify-between rounded-2xl border border-white/10 bg-black/30 px-4 py-3 text-sm text-white/85">
                <span>{item}</span>
                <input type="checkbox" defaultChecked className="h-4 w-4 accent-brand-red" />
              </label>
            ))}
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-white/55">Quick notes</p>
              <ul className="mt-3 space-y-2 text-sm text-white/75">
                <li>• This is a frontend preview only.</li>
                <li>• Hook to your backend moderation service later.</li>
                <li>• Replace the queue with websocket events when ready.</li>
              </ul>
            </div>
          </aside>
        </section>
      </div>
    </main>
  )
}
