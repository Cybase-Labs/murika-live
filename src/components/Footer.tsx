'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale } from 'next-intl';
import {
  ArrowRight,
  Bell,
  CalendarClock,
  CircleHelp,
  Clapperboard,
  Instagram,
  Mail,
  Play,
  Radio,
  Tags,
  Youtube,
} from 'lucide-react';
import Logo from './common/logo';

const SOCIAL_LINKS = [
  {
    key: 'instagram',
    label: 'Instagram',
    handle: '@murika.rw',
    href: 'https://www.instagram.com/murika.rw',
    action: 'Follow',
  },
  {
    key: 'tiktok',
    label: 'TikTok',
    handle: '@murika.rw',
    href: 'https://www.tiktok.com/@murika.rw',
    action: 'Follow',
  },
  {
    key: 'youtube',
    label: 'YouTube',
    handle: 'Murika Official',
    href: 'https://www.youtube.com/@murika',
    action: 'Subscribe',
  },
];

function ExploreIcon({ name }: { name: string }) {
  const className = 'h-4 w-4 text-gray-400 transition group-hover:text-[#f71849]';

  switch (name) {
    case 'live':
      return <Play className={className} />;
    case 'upcoming':
      return <CalendarClock className={className} />;
    case 'replays':
      return <Clapperboard className={className} />;
    case 'creator':
      return <Radio className={className} />;
    case 'category':
      return <Tags className={className} />;
    default:
      return <CircleHelp className={className} />;
  }
}

function SocialIcon({ name }: { name: string }) {
  const className = 'h-4 w-4';

  switch (name) {
    case 'instagram':
      return <Instagram className={className} />;
    case 'youtube':
      return <Youtube className={className} />;
    default:
      return <Play className={className} />;
  }
}

export default function Footer() {
  const locale = useLocale();
  const pathname = usePathname();
  const isCommunityRoute = pathname?.includes('/community');
  const isStandalonePostRoute = pathname?.includes('/posts/');

  const buildPath = (path: string) => `/${locale}${path}`;

  const exploreLinks = [
    { label: 'Watch Live on Murika', href: buildPath('/browse/see-all/live'), icon: 'live' },
    { label: 'Upcoming events', href: buildPath('/browse/see-all/upcoming'), icon: 'upcoming' },
    { label: 'Watch replays', href: buildPath('/browse/see-all/replays'), icon: 'replays' },
    { label: 'Go live as a creator', href: buildPath('/streamer/studio'), icon: 'creator' },
    { label: 'Browse by category', href: buildPath('/browse'), icon: 'category' },
    { label: 'How live works', href: buildPath('/faq'), icon: 'help' },
  ];

  if (isCommunityRoute || isStandalonePostRoute) return null;

  return (
    <footer className="border-t border-gray-200 bg-white text-[#171717]">
      <div className="mx-auto max-w-7xl px-6 py-10 sm:px-8 lg:px-10">
        <section className="mb-12 overflow-hidden rounded-lg border border-gray-200 bg-[linear-gradient(135deg,#fff7f9_0%,#ffffff_58%,#f7f7f8_100%)]">
          <div className="grid gap-5 px-5 py-5 md:grid-cols-[1fr_auto] md:items-center lg:px-6">
            <div className="flex items-center gap-4">
              <Link
                href={buildPath('/browse/see-all/live')}
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-[0_12px_28px_rgba(247,24,73,0.22)] transition hover:bg-primary/90"
                aria-label="Watch live streams"
              >
                <Play className="h-4 w-4 fill-current" />
              </Link>
              <div>
                <p className="text-[11px] font-black uppercase tracking-widest text-primary">
                  Murika Live
                </p>
                <h2 className="mt-1 text-xl font-black leading-tight text-[#171717] md:text-2xl">
                  Live shows, premieres and replays from Rwanda’s creative scene.
                </h2>
              </div>
            </div>

            <Link
              href={buildPath('/browse')}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-[#171717] px-5 text-sm font-black text-white transition hover:bg-primary"
            >
              Browse live
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>

        <div className="grid gap-12 lg:grid-cols-[1.2fr_0.9fr_1.1fr]">
          <section>
            <Link href={buildPath('/')} aria-label="Murika home" className="inline-flex">
              <Logo width={132} height={88} />
            </Link>
            <p className="mt-5 max-w-md text-base font-medium leading-7 text-black">
              A home for live creative moments, community broadcasts, and replay-worthy
              performances.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href={buildPath('/browse/see-all/upcoming')}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-gray-200 px-4 text-sm font-black text-black transition border-primary text-primary"
              >
                <CalendarClock className="h-4 w-4" />
                Upcoming streams
              </Link>
              <Link
                href={buildPath('/streamer/studio')}
                className="inline-flex h-10 items-center gap-2 rounded-full border border-gray-200 px-4 text-sm font-black text-black transition border-primary text-primary"
              >
                <Radio className="h-4 w-4" />
                Go live
              </Link>
            </div>
          </section>

          <section>
            <h2 className="mb-5 text-lg font-black uppercase tracking-widest text-gray-400">
              Explore
            </h2>
            <ul className="grid gap-1">
              {exploreLinks.map(({ label, href, icon }) => (
                <li key={label}>
                  <Link
                    href={href}
                    className="group flex items-center justify-between rounded-md py-2 text-sm font-medium text-black transition hover:text-[#f71849]"
                  >
                    <span className="inline-flex items-center gap-3">
                      <ExploreIcon name={icon} />
                      {label}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 opacity-0 transition group-hover:translate-x-0.5 group-hover:text-[#f71849] group-hover:opacity-100" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h2 className="mb-5 text-lg font-black uppercase tracking-widest text-gray-400">
              Stream alerts
            </h2>
            <div className="rounded-lg border border-gray-200 bg-[#fafafa] p-5">
              <p className="max-w-sm text-sm font-medium leading-6 text-black">
                Get a quiet heads-up before new live events go on air.
              </p>
              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  type="email"
                  aria-label="Email address"
                  placeholder="Email address"
                  className="h-11 min-w-0 flex-1 rounded-md border border-gray-200 bg-white px-4 text-sm font-semibold text-[#171717] outline-none transition placeholder:text-gray-400 focus:border-primary/60"
                />
                <button
                  type="button"
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-md bg-primary px-5 text-sm font-black text-white transition hover:bg-primary/90"
                >
                  <Mail className="h-4 w-4" />
                  Notify me
                </button>
              </div>
            </div>

            <div className="mt-5 grid gap-2">
              {SOCIAL_LINKS.map(({ key, label, handle, href, action }) => (
                <Link
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className="group flex items-center justify-between rounded-md border border-transparent py-2 text-sm transition hover:border-gray-200 hover:bg-gray-50"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-100 text-gray-500 transition group-hover:bg-primary/10 group-hover:text-primary">
                      <SocialIcon name={key} />
                    </span>
                    <span className="min-w-0">
                      <span className="block font-black text-[#171717]">{label}</span>
                      <span className="block truncate text-xs font-semibold text-gray-500">
                        {handle}
                      </span>
                    </span>
                  </span>
                  <span className="px-2 text-xs font-black text-primary">{action}</span>
                </Link>
              ))}
            </div>
          </section>
        </div>

        <div className="mt-12 flex flex-col gap-4 border-t border-gray-200 pt-6 text-[15px] font-medium text-black md:flex-row md:items-center md:justify-between">
          <p>© 2026 Murika Live. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
            <Link href={buildPath('/terms')} className="transition hover:text-[#171717]">
              Terms
            </Link>
            <Link href={buildPath('/privacy-policy')} className="transition hover:text-[#171717]">
              Privacy
            </Link>
            <Link href={buildPath('/faq')} className="transition hover:text-[#171717]">
              Creator guidelines
            </Link>
            <Link href={buildPath('/contact-us')} className="transition hover:text-[#171717]">
              Support
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
