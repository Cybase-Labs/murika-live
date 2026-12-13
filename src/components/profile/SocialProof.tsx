'use client';

import { useTranslations } from 'next-intl';
import { Facebook, Instagram, Music2, Youtube } from 'lucide-react';
import { normalizeLoosePost } from '@/lib/social-content';
import SocialPostRenderer from '@/components/social/SocialPostRenderer';

export type SocialPlatform = 'tiktok' | 'instagram' | 'facebook' | 'x' | 'linkedin' | 'youtube';
export interface SocialProofAccount {
  platform: SocialPlatform;
  handle: string;
  url?: string;
  followers?: number;
  verified?: boolean;
}
export interface SocialProofPost {
  id: string;
  platform: SocialPlatform;
  title: string;
  /** Exact source post/video permalink; metrics must belong to this post. */
  url?: string;
  thumbnailUrl?: string;
  mediaType?: string | null;
  likes?: number;
  views?: number;
  duration?: string;
  publishedLabel?: string;
  previewBackground?: string;
}
interface SocialProofProps {
  accounts: SocialProofAccount[];
  posts?: SocialProofPost[];
  loading?: boolean;
  locale?: string;
  preview?: boolean;
  manageHref?: string;
}
const platforms = {
  tiktok: { name: 'TikTok', icon: Music2, color: 'bg-[#111318]', metric: 'followers' },
  instagram: {
    name: 'Instagram',
    icon: Instagram,
    color: 'bg-gradient-to-br from-[#feda75] via-[#fa3578] to-[#7924d8]',
    metric: 'followers',
  },
  youtube: { name: 'YouTube', icon: Youtube, color: 'bg-[#ff0000]', metric: 'subscribers' },
  facebook: { name: 'Facebook', icon: Facebook, color: 'bg-[#1877f2]', metric: 'followers' },
  x: { name: 'X', icon: null, color: 'bg-[#111318]', metric: 'followers' },
  linkedin: { name: 'LinkedIn', icon: null, color: 'bg-[#0a66c2]', metric: 'followers' },
};

const displayedPlatforms = ['facebook', 'instagram', 'youtube', 'tiktok'] as const;

/** Presentation only: pass normalized accounts/posts from an API or a local fixture. */
export default function SocialProof({
  accounts,
  posts = [],
  loading = false,
  locale = 'en',
  preview = false,
  manageHref,
}: SocialProofProps) {
  const t = useTranslations('profile');
  if (loading) {
    return (
      <section
        aria-label={t('socialProofLoading')}
        className="mb-[22px] rounded-[22px] border border-[#e8eaf0] bg-white p-5 shadow-[0_10px_32px_rgba(26,10,51,.05)] sm:p-7"
      >
        <div className="h-6 w-40 animate-pulse rounded bg-[#ece9f2]" />
        <div className="mt-2 h-4 w-72 max-w-full animate-pulse rounded bg-[#f1eff5]" />
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 xl:gap-[14px]">
          {[0, 1, 2].map(card => (
            <div
              key={card}
              className="min-h-[148px] animate-pulse rounded-[18px] border border-[#eef0f4] bg-[#f8f8fb] p-4 sm:min-h-[160px] sm:p-[18px]"
            >
              <div className="h-10 w-10 rounded-xl bg-[#ebe8f1]" />
              <div className="mt-6 h-8 w-24 rounded bg-[#ebe8f1]" />
              <div className="mt-2 h-4 w-36 rounded bg-[#f0eef4]" />
            </div>
          ))}
        </div>
      </section>
    );
  }
  if (!accounts.length && !posts.length) return null;
  const format = (value: number) =>
    new Intl.NumberFormat(locale, { notation: 'compact', maximumFractionDigits: 1 }).format(value);
  const visibleAccounts = accounts.filter(account =>
    displayedPlatforms.includes(account.platform as (typeof displayedPlatforms)[number]),
  );
  const audienceAccounts = visibleAccounts.filter(account => account.followers != null);
  const totalAudience = audienceAccounts.reduce((total, account) => total + Number(account.followers || 0), 0);
  const linkProps = (url?: string) =>
    !preview && url ? { href: url, target: '_blank', rel: 'noopener noreferrer' } : {};
  return (
    <section
      aria-label={t('socialProof')}
      className="mb-[22px] rounded-[22px] border border-[#e8eaf0] bg-white p-5 shadow-[0_10px_32px_rgba(26,10,51,.05)] sm:p-7"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="!normal-case text-[18px]! font-bold tracking-[-0.03em] text-[#16181d]">
            {t('socialProof')}
          </h2>
          <p className="mt-1.5 text-[14px] text-[#667085]">
            {t('socialProofSubtitle')}
          </p>
        </div>
        {manageHref && (
          <a
            href={manageHref}
            className="inline-flex min-h-10 shrink-0 items-center justify-center rounded-xl border border-[#ddd2ef] bg-white px-4 text-sm font-semibold text-[#582898] shadow-sm transition hover:border-[#bfa8e5] hover:bg-[#faf7ff] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#9867f6]/20"
          >
            {t('manageProfile')}
          </a>
        )}
      </div>
      {visibleAccounts.length > 0 && (
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 xl:gap-[14px]">
          {audienceAccounts.length > 0 && (
            <div className="min-h-[148px] min-w-0 rounded-[18px] border border-[#ccebdc] bg-gradient-to-br from-[#effcf6] to-[#f8fffb] p-4 sm:min-h-[160px] sm:p-[18px]">
              <div className="flex items-center gap-3">
                <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[12px] bg-[#d8f4e7] text-lg font-black text-[#087449]">✓</span>
                <h3 className="!normal-case text-[15px] font-bold text-[#101828]">{t('publicSocialPresence')}</h3>
              </div>
              <p className="mt-5 text-[25px] font-bold leading-8 tracking-[-.04em] text-[#101828]">{format(totalAudience)}</p>
              <p className="mt-1.5 text-xs leading-5 text-[#667085]">
                {t('totalAudienceAcrossChannels', { count: audienceAccounts.length })}
              </p>
            </div>
          )}
          {displayedPlatforms.map(platform => {
            const account = visibleAccounts.find(item => item.platform === platform);
            if (!account) return null;
            const { name, icon: Icon, color, metric } = platforms[platform];
            const metricLabel = metric === 'subscribers' ? t('subscribersLabel') : t('followers');
            return (
              <a
                key={platform}
                {...linkProps(account.url)}
                className="min-h-[148px] min-w-0 rounded-[18px] border border-[#e5e7ef] bg-gradient-to-br from-white to-[#fbfbfe] p-4 focus-visible:outline-2 focus-visible:outline-purple-600 sm:min-h-[160px] sm:p-[18px]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <span
                      className={`grid h-[38px] w-[38px] shrink-0 place-items-center rounded-[12px] text-white ${color}`}
                    >
                      {Icon ? <Icon size={20} aria-hidden="true" /> : <span className="text-lg font-black">X</span>}
                    </span>
                    <h3 className="min-w-0 truncate !normal-case text-[15px] font-bold text-[#101828]">{name}</h3>
                  </div>
                  <span className="rounded-full bg-[#eaf9f1] px-2 py-1 text-[10px] font-bold text-[#067647]">
                    ✓ {account.verified ? t('verifiedLabel') : t('publicProfileLabel')}
                  </span>
                </div>
                {account.followers != null && (
                  <p className="mt-5 text-[25px] font-bold leading-8 tracking-[-.04em] text-[#101828]">
                    {format(account.followers)}
                  </p>
                )}
                <p className="mt-1.5 truncate text-xs leading-5 text-[#667085]" title={`${account.followers != null ? `${metricLabel} · ` : ''}${account.handle}`}>
                  {account.followers != null ? `${metricLabel} · ` : ''}
                  {account.handle}
                </p>
              </a>
            );
          })}
        </div>
      )}
      {displayedPlatforms.map(platform => {
        const items = posts
          .filter(post => post.platform === platform)
          .slice(0, platform === 'youtube' ? 3 : 6);
        if (!items.length) return null;
        const account = accounts.find(item => item.platform === platform);
        const verticalVideo = platform === 'tiktok';
        const layout = platform === 'tiktok'
          ? 'grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
          : platform === 'instagram'
            ? 'grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4'
            : platform === 'youtube'
              ? 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3'
              : 'grid gap-4 md:grid-cols-2 lg:grid-cols-3';
        return (
          <div key={platform} className="mt-5">
            <div className="mb-2 flex items-center justify-between gap-3 text-xs">
              <h3 className="!normal-case font-bold text-[#101828]">
                {t('latestOn', { platform: platforms[platform].name })}
              </h3>
              {account && (
                <a {...linkProps(account.url)} className="truncate text-[#475467]">
                  {account.handle}
                </a>
              )}
            </div>
            <div className={layout}>
              {items.map((post, index) => (
                <SocialPostRenderer
                  key={post.id}
                  post={normalizeLoosePost({
                    ...(post as unknown as Record<string, unknown>),
                    username: account?.handle?.replace(/^@/, ''),
                    profileUrl: account?.url,
                  }, index)}
                  preferNativeEmbed={false}
                />
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
