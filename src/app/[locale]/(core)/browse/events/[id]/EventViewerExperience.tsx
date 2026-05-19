'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Bell, CalendarDays, Timer } from 'lucide-react';
import type { EventItem } from './event-data';
import { VIEWER_DEFAULT_REACTIONS, VIEWER_DUMMY_ENTITLEMENT } from './viewer-dummy-data';

type Props = {
  event: EventItem;
  locale: string;
};

function formatCountdown(ms: number) {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${days}d ${hours}h ${minutes}m ${seconds}s`;
}

export default function EventViewerExperience({ event, locale }: Props) {
  const playerRouteId =
    (event as any)?.streamRouteId ||
    (event as any)?.muxLiveStreamId ||
    (event as any)?.streamId ||
    event.id;
  const [now, setNow] = useState(Date.now());
  const [isReminded, setIsReminded] = useState(false);
  const [progress, setProgress] = useState(18);
  const [quality, setQuality] = useState<'Auto' | '1080p' | '720p' | '480p'>('Auto');
  const [speed, setSpeed] = useState<'1x' | '1.25x' | '1.5x' | '2x'>('1x');
  const [captions, setCaptions] = useState(false);
  const [reactions, setReactions] = useState(VIEWER_DEFAULT_REACTIONS);

  const startTimestamp = useMemo(() => new Date(event.startAt).getTime(), [event.startAt]);
  const startsIn = startTimestamp - now;
  const isUpcoming = startsIn > 0;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    try {
      const rawReminders = localStorage.getItem('murikaReminders');
      const reminders = rawReminders ? JSON.parse(rawReminders) : [];
      const reminderList = Array.isArray(reminders) ? reminders : [];
      setIsReminded(reminderList.includes(event.id));

      const rawProgress = localStorage.getItem('murikaWatchProgress');
      const progressObj = rawProgress ? JSON.parse(rawProgress) : {};
      const value = Number(progressObj?.[event.id]);
      if (!Number.isNaN(value) && value > 0) {
        setProgress(Math.min(100, Math.max(0, value)));
      }
    } catch {
      setIsReminded(false);
    }
  }, [event.id]);

  const toggleReminder = () => {
    try {
      const rawReminders = localStorage.getItem('murikaReminders');
      const reminders = rawReminders ? JSON.parse(rawReminders) : [];
      const list = Array.isArray(reminders) ? reminders : [];
      const next = list.includes(event.id)
        ? list.filter((id: string) => id !== event.id)
        : [...list, event.id];
      localStorage.setItem('murikaReminders', JSON.stringify(next));
      setIsReminded(next.includes(event.id));
    } catch {
      // Non-blocking fallback.
    }
  };

  const updateProgress = (value: number) => {
    const next = Math.min(100, Math.max(0, value));
    setProgress(next);

    try {
      const rawProgress = localStorage.getItem('murikaWatchProgress');
      const progressObj = rawProgress ? JSON.parse(rawProgress) : {};
      localStorage.setItem(
        'murikaWatchProgress',
        JSON.stringify({ ...progressObj, [event.id]: next })
      );
    } catch {
      // Non-blocking fallback.
    }
  };

  const calendarGoogleUrl = useMemo(() => {
    // Validate and create safe date values
    let start: Date;
    let end: Date;

    if (event.startAt) {
      start = new Date(event.startAt);
      // Check if the date is valid
      if (isNaN(start.getTime())) {
        // Fallback to current time + 1 hour if startAt is invalid
        start = new Date(Date.now() + 60 * 60 * 1000);
      }
    } else {
      // Fallback to current time + 1 hour if no startAt
      start = new Date(Date.now() + 60 * 60 * 1000);
    }

    // Set end time to 2 hours after start
    end = new Date(start.getTime() + 2 * 60 * 60 * 1000);

    const format = (d: Date) => {
      if (isNaN(d.getTime())) return '';
      return d.toISOString().replace(/[-:]|\.\d{3}/g, '');
    };

    const formattedStart = format(start);
    const formattedEnd = format(end);

    // Only return URL if we have valid formatted dates
    if (!formattedStart || !formattedEnd) {
      return '#';
    }

    return `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(event.title || 'Event')}&dates=${formattedStart}/${formattedEnd}&details=${encodeURIComponent(`Watch ${event.artist || 'Artist'} Live on Murika`)}&location=${encodeURIComponent(event.venue || 'Online')}`;
  }, [event.title, event.artist, event.venue, event.startAt]);

  return (
    <section className="relative z-10 mx-auto mt-8 w-full max-w-7xl px-4 md:px-8 xl:px-10">
      {/* <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur md:p-6">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-xl font-black uppercase tracking-wide text-white md:text-2xl">Viewer Experience</h2>
          {isUpcoming ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-murika-yellow/50 bg-murika-yellow/15 px-3 py-1 text-xs font-bold uppercase tracking-wide text-murika-yellow">
              <Timer className="h-3.5 w-3.5" />
              Starts in {formatCountdown(startsIn)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-brand-red/60 bg-brand-red/20 px-3 py-1 text-xs font-bold uppercase tracking-wide text-brand-red">
              Live on Murika
            </span>
          )}
        </div>

        <div className="mb-4 rounded-2xl border border-white/10 bg-black/30 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-white/60">Entitlement (Dummy)</p>
            <span className="rounded-full border border-murika-yellow/45 bg-murika-yellow/15 px-2.5 py-1 text-[11px] font-bold text-murika-yellow">
              {VIEWER_DUMMY_ENTITLEMENT.planName}
            </span>
          </div>
          <p className="mt-2 text-sm text-white/85">
            {VIEWER_DUMMY_ENTITLEMENT.hasAccess ? 'You can watch this stream now.' : 'You do not have access yet.'}
          </p>
          <p className="mt-1 text-xs text-white/60">
            Replay expires in {VIEWER_DUMMY_ENTITLEMENT.replayExpiresInDays} days • Seats used {VIEWER_DUMMY_ENTITLEMENT.seatsUsed}/{VIEWER_DUMMY_ENTITLEMENT.seatsTotal}
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-white/60">Reminders</p>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleReminder}
                className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition ${isReminded ? 'bg-murika-yellow text-black' : 'bg-murika-purple text-white hover:brightness-110'}`}
              >
                <Bell className="h-4 w-4" />
                {isReminded ? 'Reminder On' : 'Remind Me'}
              </button>
              <a
                href={calendarGoogleUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/15"
              >
                <CalendarDays className="h-4 w-4" />
                Add to Calendar
              </a>
            </div>
            {isUpcoming && (
              <p className="mt-3 text-xs text-white/65">
                Waiting room is active. Playback controls are ready before start.
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-white/10 bg-black/30 p-4">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-white/60">Player Settings</p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <label className="space-y-1">
                <span className="text-white/65">Quality</span>
                <select value={quality} onChange={(e) => setQuality(e.target.value as typeof quality)} className="w-full rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-white">
                  <option>Auto</option>
                  <option>1080p</option>
                  <option>720p</option>
                  <option>480p</option>
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-white/65">Speed</span>
                <select value={speed} onChange={(e) => setSpeed(e.target.value as typeof speed)} className="w-full rounded-lg border border-white/15 bg-black/40 px-2 py-1.5 text-white">
                  <option>1x</option>
                  <option>1.25x</option>
                  <option>1.5x</option>
                  <option>2x</option>
                </select>
              </label>
              <button type="button" onClick={() => setCaptions((v) => !v)} className={`mt-5 rounded-lg border px-2 py-1.5 font-semibold transition ${captions ? 'border-murika-yellow/80 bg-murika-yellow/20 text-murika-yellow' : 'border-white/15 bg-black/40 text-white/75'}`}>
                CC {captions ? 'On' : 'Off'}
              </button>
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-2xl border border-white/10 bg-black/30 p-4">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-bold uppercase tracking-wider text-white/60">Continue Watching</p>
            <span className="text-sm font-bold text-white">{progress}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={progress}
            onChange={(e) => updateProgress(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-white/20 accent-brand-red"
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setReactions((r) => ({ ...r, fire: r.fire + 1 }))} className="rounded-full border border-white/15 bg-black/35 px-3 py-1 text-sm text-white transition hover:bg-black/55">🔥 {reactions.fire}</button>
          <button type="button" onClick={() => setReactions((r) => ({ ...r, clap: r.clap + 1 }))} className="rounded-full border border-white/15 bg-black/35 px-3 py-1 text-sm text-white transition hover:bg-black/55">👏 {reactions.clap}</button>
          <button type="button" onClick={() => setReactions((r) => ({ ...r, love: r.love + 1 }))} className="rounded-full border border-white/15 bg-black/35 px-3 py-1 text-sm text-white transition hover:bg-black/55">❤️ {reactions.love}</button>
          <Link href={`/${locale}/browse/events/${playerRouteId}/player`} className="rounded-full border border-white/15 bg-white/10 px-3 py-1 text-sm text-white transition hover:bg-white/15">Open player shell</Link>
        </div>
      </div> */}
    </section>
  );
}
