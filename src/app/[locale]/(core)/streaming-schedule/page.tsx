'use client';

import Link from 'next/link';
import { useLocale } from 'next-intl';

const REMINDERS = [
  {
    id: '1',
    title: 'Bad Omens',
    date: 'Apr 14, 6:00 PM',
    venue: 'Nashville',
    status: 'Live on Murika',
    color: 'bg-brand-red',
  },
  {
    id: '2',
    title: 'Bright Eyes & Cursive',
    date: 'Apr 18, 7:00 PM',
    venue: 'Online',
    status: 'Reminder set',
    color: 'bg-murika-purple',
  },
  {
    id: '3',
    title: 'The Warning',
    date: 'Apr 26, 8:30 PM',
    venue: 'CDMX',
    status: 'Add reminder',
    color: 'bg-murika-yellow',
  },
  {
    id: '4',
    title: 'Say Anything',
    date: 'Apr 27, 9:00 PM',
    venue: 'Marathon Music Works',
    status: 'Coming up',
    color: 'bg-brand-red',
  },
];

export default function StreamingSchedulePage() {
  const locale = useLocale();

  return (
    <main className="min-h-screen bg-gradient-to-br from-[#05050b] via-[#0d0a12] to-[#14070d] px-4 pb-16 pt-28 text-white md:px-8 lg:px-16">
      <div className="mx-auto w-full max-w-7xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-murika-yellow">
              Schedule Center
            </p>
            <h1 className="mt-1 text-4xl font-black uppercase leading-none md:text-6xl">
              Reminders & Calendar
            </h1>
            <p className="mt-3 max-w-2xl text-white/70">
              Dummy reminder center for upcoming streams, calendar actions, and quick notifications.
            </p>
          </div>
          <Link
            href={`/${locale}/browse`}
            className="rounded-xl border border-white/15 bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/15"
          >
            Back to Browse
          </Link>
        </header>

        <section className="grid gap-4 xl:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-[28px] border border-white/10 bg-white/[0.03] p-5 md:p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-2xl font-black text-white">Upcoming reminders</h2>
              <button
                type="button"
                className="rounded-xl bg-murika-purple px-4 py-2 text-sm font-bold text-white hover:brightness-110"
              >
                Add all to calendar
              </button>
            </div>
            <div className="space-y-3">
              {REMINDERS.map(item => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-black/30 p-4"
                >
                  <div>
                    <p className="text-xs uppercase tracking-[0.18em] text-white/50">
                      {item.venue}
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-white">{item.title}</h3>
                    <p className="text-sm text-white/70">{item.date}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold text-white ${item.color}`}
                    >
                      {item.status}
                    </span>
                    <button
                      type="button"
                      className="rounded-xl border border-white/15 bg-white/10 px-3 py-2 text-sm font-semibold text-white hover:bg-white/15"
                    >
                      Edit
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <aside className="space-y-4 rounded-[28px] border border-white/10 bg-[#11131a]/92 p-5 md:p-6">
            <h2 className="text-2xl font-black text-white">Calendar preview</h2>
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
              <p className="text-sm font-semibold text-white">April 2026</p>
              <div className="mt-3 grid grid-cols-7 gap-2 text-center text-xs text-white/55">
                {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map(day => (
                  <span key={day}>{day}</span>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-7 gap-2 text-center text-sm">
                {Array.from({ length: 28 }, (_, index) => index + 1).map(day => (
                  <button
                    key={day}
                    type="button"
                    className={`rounded-xl py-2 transition ${[14, 18, 26, 27].includes(day) ? 'bg-murika-yellow text-black font-bold' : 'bg-white/5 text-white/75 hover:bg-white/10'}`}
                  >
                    {day}
                  </button>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
              <p className="text-xs uppercase tracking-[0.18em] text-white/55">
                Notification channels
              </p>
              <div className="mt-3 space-y-2 text-sm text-white/80">
                <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <span>Email reminders</span>
                  <input type="checkbox" defaultChecked className="h-4 w-4 accent-brand-red" />
                </label>
                <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <span>Push notifications</span>
                  <input type="checkbox" defaultChecked className="h-4 w-4 accent-brand-red" />
                </label>
                <label className="flex items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3 py-2">
                  <span>Calendar sync</span>
                  <input type="checkbox" defaultChecked className="h-4 w-4 accent-brand-red" />
                </label>
              </div>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
