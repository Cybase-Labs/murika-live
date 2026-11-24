'use client';

import {
  BriefcaseBusiness,
  ChevronLeft,
  ChevronRight,
  Heart,
  Image as ImageIcon,
  Instagram,
  Layers3,
  MessageCircle,
  Music2,
  Play,
  Repeat2,
  Share2,
} from 'lucide-react';
import { ComponentType, MouseEvent, ReactNode, useEffect, useRef, useState } from 'react';
import { formatSocialMetric, socialEmbedResolver } from '@/lib/social-content';
import type { NormalizedSocialPlatform, SocialPost } from '@/types/social-content';

export interface SocialPostRendererProps {
  post: SocialPost;
  preferNativeEmbed?: boolean;
  compact?: boolean;
}

export const PLATFORM_NAMES: Record<NormalizedSocialPlatform, string> = {
  INSTAGRAM: 'Instagram',
  TIKTOK: 'TikTok',
  LINKEDIN: 'LinkedIn',
  YOUTUBE: 'YouTube',
  FACEBOOK: 'Facebook',
  X: 'X',
  UNKNOWN: 'Social media',
};

function useVisible<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const element = ref.current;
    if (!element || visible) return;
    if (!('IntersectionObserver' in window)) {
      setVisible(true);
      return;
    }
    const observer = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '240px 0px' }
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [visible]);
  return { ref, visible };
}

function PlatformMark({ platform }: { platform: NormalizedSocialPlatform }) {
  const shared = 'grid h-8 w-8 shrink-0 place-items-center rounded-[10px] text-white';
  if (platform === 'INSTAGRAM')
    return <span className={`${shared} bg-gradient-to-br from-[#f9ce34] via-[#ee2a7b] to-[#6228d7]`}><Instagram className="h-4 w-4" /></span>;
  if (platform === 'TIKTOK')
    return <span className={`${shared} bg-[#111318]`}><Music2 className="h-4 w-4" /></span>;
  if (platform === 'LINKEDIN')
    return <span className={`${shared} bg-[#0a66c2] text-sm font-black`}>in</span>;
  return <span className={`${shared} bg-[#582898]`}><ImageIcon className="h-4 w-4" /></span>;
}

export function SocialPlatformBadge({ platform }: { platform: NormalizedSocialPlatform }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-full border border-[#e5e7ef] bg-white/95 py-1.5 pl-1.5 pr-3 text-xs font-bold text-[#344054] shadow-sm backdrop-blur-sm">
      <PlatformMark platform={platform} />
      {PLATFORM_NAMES[platform]}
    </span>
  );
}

function Header({ post, professional = false }: { post: SocialPost; professional?: boolean }) {
  const author = post.author.displayName || post.author.username;
  return (
    <header className="flex min-w-0 items-center gap-3 px-4 py-3.5">
      {post.author.avatarUrl ? (
        <img src={post.author.avatarUrl} alt="" loading="lazy" className="h-10 w-10 shrink-0 rounded-full border border-black/5 object-cover" />
      ) : (
        <PlatformMark platform={post.platform} />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold text-[#16181d]">{author || PLATFORM_NAMES[post.platform]}</p>
        <p className="truncate text-xs text-[#667085]">
          {professional ? 'Professional update' : post.author.username ? `@${post.author.username.replace(/^@/, '')}` : PLATFORM_NAMES[post.platform]}
        </p>
      </div>
    </header>
  );
}

function Metrics({ post }: { post: SocialPost }) {
  const metrics = [
    [Heart, post.metrics.likes, 'likes'],
    [MessageCircle, post.metrics.comments, 'comments'],
    [Share2, post.metrics.shares, 'shares'],
    [Play, post.metrics.views, 'views'],
  ] as const;
  const visible = metrics.filter(([, value]) => value !== undefined);
  if (!visible.length) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-[#667085]">
      {visible.map(([Icon, value, label]) => (
        <span key={label} className="inline-flex items-center gap-1.5" title={label}>
          <Icon className="h-3.5 w-3.5" aria-hidden />
          {formatSocialMetric(value)}
          <span className="sr-only">{label}</span>
        </span>
      ))}
    </div>
  );
}

function MediaDetailsOverlay({ post }: { post: SocialPost }) {
  const date = post.publishedAt ? new Date(post.publishedAt) : null;
  const validDate = date && !Number.isNaN(date.getTime());
  const author = post.author.displayName || post.author.username;
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-2 bg-gradient-to-t from-black/85 via-black/55 to-transparent px-4 pb-4 pt-16 text-white opacity-0 transition duration-200 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100 group-focus:translate-y-0 group-focus:opacity-100">
      {author && (
        <div className="mb-2 flex items-center gap-2">
          {post.author.avatarUrl && <img src={post.author.avatarUrl} alt="" className="h-6 w-6 rounded-full object-cover ring-1 ring-white/40" />}
          <span className="truncate text-xs font-bold">{post.author.username ? `@${post.author.username.replace(/^@/, '')}` : author}</span>
          {validDate && <time className="ml-auto shrink-0 text-[10px] text-white/75" dateTime={post.publishedAt}>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)}</time>}
        </div>
      )}
      {post.caption && <p className="line-clamp-2 text-xs leading-5 text-white/95">{post.caption}</p>}
      <div className="mt-2 [&_div]:text-white/85"><Metrics post={post} /></div>
    </div>
  );
}

function Media({ post, aspect, mediaIndex = 0, details = true }: { post: SocialPost; aspect: string; mediaIndex?: number; details?: boolean }) {
  const [imageFailed, setImageFailed] = useState(false);
  const media = post.media[mediaIndex] ?? post.media[0];
  const image = media?.thumbnailUrl || (media?.type === 'IMAGE' ? media.url : undefined) || post.thumbnailUrl;
  const playableVideo = media?.type === 'VIDEO' ? media.url : undefined;
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br from-[#f0e8fb] to-[#e8eaf0] ${aspect}`}>
      {playableVideo ? (
        <video
          src={playableVideo}
          controls
          preload="metadata"
          playsInline
          poster={image}
          onClick={event => event.stopPropagation()}
          className="h-full w-full object-cover"
          aria-label={post.caption || 'Social video'}
        />
      ) : image && !imageFailed ? (
        <img src={image} alt={post.caption || ''} loading="lazy" onError={() => setImageFailed(true)} className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.025]" />
      ) : (
        <div className="flex h-full min-h-52 flex-col items-center justify-center gap-4 px-6 text-center">
          <PlatformMark platform={post.platform} />
          <p className="line-clamp-4 max-w-sm text-sm font-semibold leading-6 text-[#344054]">
            {post.caption || `View this ${post.type === 'VIDEO' || post.type === 'REEL' || post.type === 'SHORT' ? 'video' : 'post'} on ${PLATFORM_NAMES[post.platform]}`}
          </p>
        </div>
      )}
      {(post.type === 'VIDEO' || post.type === 'REEL' || post.type === 'SHORT') && !playableVideo && (
        <span className="pointer-events-none absolute inset-0 grid place-items-center" aria-hidden>
          <span className="grid h-12 w-12 place-items-center rounded-full border border-white/35 bg-black/50 text-white shadow-xl backdrop-blur-sm"><Play className="ml-0.5 h-5 w-5 fill-current" /></span>
        </span>
      )}
      {details && <MediaDetailsOverlay post={post} />}
    </div>
  );
}

function InstagramMedia({ post }: { post: SocialPost }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const count = post.media.length;
  const isCarousel = post.type === 'CAROUSEL' && count > 1;
  const active = post.media[activeIndex];
  const measuredAspect = active?.width && active?.height ? active.width / active.height : undefined;
  const aspect = post.type === 'REEL' || post.type === 'VIDEO'
    ? 'aspect-[9/16] max-h-[620px]'
    : measuredAspect && measuredAspect < 0.9
      ? 'aspect-[4/5]'
      : 'aspect-square';
  const move = (direction: -1 | 1) => (event: MouseEvent) => {
    event.stopPropagation();
    setActiveIndex(index => (index + direction + count) % count);
  };
  return (
    <div className="relative">
      <Media post={post} aspect={aspect} mediaIndex={activeIndex} />
      {isCarousel && (
        <>
          <button type="button" onClick={move(-1)} aria-label="Previous image" className="absolute left-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-sm transition hover:bg-black/70 group-hover:opacity-100 group-focus-within:opacity-100"><ChevronLeft className="h-4 w-4" /></button>
          <button type="button" onClick={move(1)} aria-label="Next image" className="absolute right-3 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-black/55 text-white opacity-0 backdrop-blur-sm transition hover:bg-black/70 group-hover:opacity-100 group-focus-within:opacity-100"><ChevronRight className="h-4 w-4" /></button>
          <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/55 px-2 py-1 text-[10px] font-bold text-white opacity-0 backdrop-blur-sm transition group-hover:opacity-100 group-focus-within:opacity-100">{activeIndex + 1}/{count}</span>
        </>
      )}
    </div>
  );
}

function Footer({ post, children }: { post: SocialPost; children?: ReactNode }) {
  return (
    <div className="space-y-2.5 px-4 py-3.5">
      {children}
      <Metrics post={post} />
      {post.caption && <p className="line-clamp-2 text-sm leading-5 text-[#344054]">{post.caption}</p>}
    </div>
  );
}

function PostDate({ post, className = '' }: { post: SocialPost; className?: string }) {
  if (!post.publishedAt) return null;
  const date = new Date(post.publishedAt);
  if (Number.isNaN(date.getTime())) return null;
  return (
    <time dateTime={post.publishedAt} className={`text-xs text-[#667085] ${className}`}>
      {new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)}
    </time>
  );
}

function TextPost({ post }: { post: SocialPost }) {
  const copy = post.caption?.trim() || `View this post on ${PLATFORM_NAMES[post.platform]}`;
  return (
    <Shell post={post} className="h-full min-h-[210px]">
      <Header post={post} professional={post.platform === 'LINKEDIN'} />
      <div className="flex min-h-[130px] flex-col px-4 pb-4">
        <p className="line-clamp-6 whitespace-pre-line text-[15px] font-medium leading-6 text-[#1d2939]">
          {copy}
        </p>
        <div className="mt-auto flex flex-wrap items-end justify-between gap-3 pt-5">
          <Metrics post={post} />
          <PostDate post={post} className="ml-auto" />
        </div>
      </div>
    </Shell>
  );
}

function Shell({ post, children, className = '' }: { post: SocialPost; children: ReactNode; className?: string }) {
  const openPost = () => {
    if (post.url) window.open(post.url, '_blank', 'noopener,noreferrer');
  };
  return (
    <article
      data-platform={post.platform}
      role={post.url ? 'link' : undefined}
      tabIndex={post.url ? 0 : undefined}
      aria-label={post.url ? `Open ${PLATFORM_NAMES[post.platform]} post` : undefined}
      onClick={post.url ? openPost : undefined}
      onKeyDown={post.url ? event => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          openPost();
        }
      } : undefined}
      className={`group min-w-0 overflow-hidden rounded-[18px] border border-[#e5e7ef] bg-white shadow-[0_2px_10px_rgba(16,24,40,.05)] transition hover:-translate-y-0.5 hover:border-[#d4c8e5] hover:shadow-[0_14px_34px_rgba(48,31,70,.10)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#7c4dbe] focus-visible:ring-offset-2 ${post.url ? 'cursor-pointer' : ''} ${className}`}
    >
      {children}
    </article>
  );
}

export function InstagramPostRenderer({ post }: SocialPostRendererProps) {
  if (post.type === 'TEXT' || post.type === 'ARTICLE') {
    return <Shell post={post}><Header post={post} /><Footer post={post} /></Shell>;
  }
  return <Shell post={post}><InstagramMedia post={post} /></Shell>;
}

export function TikTokPostRenderer({ post }: SocialPostRendererProps) {
  if (post.type === 'TEXT' || post.type === 'ARTICLE') {
    return <TextPost post={post} />;
  }
  return (
    <Shell post={post} className="rounded-[12px] border-0 bg-[#111] shadow-none hover:border-0">
      <div className="relative">
        <Media post={post} aspect="aspect-[3/4]" details={false} />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/75 to-transparent px-3 pb-3 pt-12 text-white">
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
            <Play className="h-4 w-4 fill-current" />
            {formatSocialMetric(post.metrics.views) || 'Watch'}
          </span>
          {(post.type === 'CAROUSEL' || post.media.length > 1) && <Layers3 className="h-5 w-5" />}
        </div>
      </div>
    </Shell>
  );
}

export function LinkedInPostRenderer({ post }: SocialPostRendererProps) {
  return (
    <Shell post={post}>
      <Header post={post} professional />
      {post.caption && <p className="whitespace-pre-line px-4 pb-4 text-sm leading-6 text-[#344054]">{post.caption}</p>}
      {(post.thumbnailUrl || post.media.length > 0) && <Media post={{ ...post, caption: undefined }} aspect="aspect-[1.91/1]" />}
      <Footer post={{ ...post, caption: undefined }}>
        {post.type === 'ARTICLE' && <div className="flex items-center gap-2 rounded-xl bg-[#f7f8fa] p-3 text-sm font-semibold text-[#344054]"><BriefcaseBusiness className="h-4 w-4 text-[#0a66c2]" /> Article preview</div>}
        {post.metrics.shares !== undefined && <span className="sr-only"><Repeat2 />{post.metrics.shares} reposts</span>}
      </Footer>
    </Shell>
  );
}

export function GenericSocialPostRenderer({ post }: SocialPostRendererProps) {
  if (post.type === 'TEXT' || post.type === 'ARTICLE') {
    return <TextPost post={post} />;
  }
  return <Shell post={post}><Media post={post} aspect={post.type === 'VIDEO' || post.type === 'REEL' || post.type === 'SHORT' ? 'aspect-video' : 'aspect-square'} /></Shell>;
}

export function YouTubePostRenderer({ post }: SocialPostRendererProps) {
  if (post.type === 'TEXT' || post.type === 'ARTICLE') {
    return <TextPost post={post} />;
  }
  return (
    <Shell post={post} className="border-0 bg-transparent shadow-none hover:border-0 hover:shadow-none">
      <Media post={post} aspect={post.type === 'SHORT' ? 'aspect-[9/16]' : 'aspect-video'} details={false} />
      <div className="space-y-1.5 px-1 py-3">
        <p className="line-clamp-2 text-sm font-bold leading-5 text-[#16181d]">{post.caption || 'Watch on YouTube'}</p>
        <div className="flex flex-wrap items-center justify-between gap-2"><Metrics post={post} /><PostDate post={post} /></div>
      </div>
    </Shell>
  );
}

export function FacebookPostRenderer({ post }: SocialPostRendererProps) {
  if (post.type === 'TEXT' || post.type === 'ARTICLE') {
    return <TextPost post={post} />;
  }
  const media = post.media[0];
  const portrait = media?.width && media?.height && media.height > media.width;
  return (
    <Shell post={post}>
      <Header post={post} />
      {post.caption && <p className="line-clamp-4 whitespace-pre-line px-4 pb-3 text-sm leading-6 text-[#1d2939]">{post.caption}</p>}
      <Media post={{ ...post, caption: undefined }} aspect={portrait ? 'aspect-[4/5]' : post.type === 'VIDEO' || post.type === 'REEL' ? 'aspect-video' : 'aspect-square'} details={false} />
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"><Metrics post={post} /><PostDate post={post} /></div>
    </Shell>
  );
}

export function XPostRenderer({ post }: SocialPostRendererProps) {
  if (post.type === 'TEXT' || post.type === 'ARTICLE' || (!post.thumbnailUrl && post.media.length === 0)) {
    return <TextPost post={post} />;
  }
  return (
    <Shell post={post}>
      <Header post={post} />
      {post.caption && <p className="line-clamp-5 whitespace-pre-line px-4 pb-3 text-[15px] leading-6 text-[#1d2939]">{post.caption}</p>}
      <Media post={{ ...post, caption: undefined }} aspect={post.type === 'VIDEO' ? 'aspect-video' : 'aspect-[4/3]'} details={false} />
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"><Metrics post={post} /><PostDate post={post} /></div>
    </Shell>
  );
}

export const SOCIAL_RENDERERS: Partial<Record<NormalizedSocialPlatform, ComponentType<SocialPostRendererProps>>> = {
  INSTAGRAM: InstagramPostRenderer,
  TIKTOK: TikTokPostRenderer,
  LINKEDIN: LinkedInPostRenderer,
  YOUTUBE: YouTubePostRenderer,
  FACEBOOK: FacebookPostRenderer,
  X: XPostRenderer,
};

function NativeEmbed({ post, onFailed }: { post: SocialPost; onFailed: () => void }) {
  const [embedUrl, setEmbedUrl] = useState<string>();
  useEffect(() => {
    let active = true;
    void socialEmbedResolver.resolve(post).then(result => {
      if (!active) return;
      if (result.supported && result.embedUrl) setEmbedUrl(result.embedUrl);
      else onFailed();
    }).catch(onFailed);
    return () => { active = false; };
  }, [post, onFailed]);
  if (!embedUrl) return null;
  const aspect = post.platform === 'LINKEDIN' ? 'aspect-[1.2/1]' : post.platform === 'INSTAGRAM' && post.type !== 'REEL' ? 'aspect-square' : 'aspect-[9/16]';
  return (
    <div className={`overflow-hidden rounded-[18px] border border-[#e5e7ef] bg-white ${aspect}`}>
      <iframe src={embedUrl} title={`${PLATFORM_NAMES[post.platform]} post`} loading="lazy" allow="autoplay; encrypted-media; picture-in-picture; fullscreen" sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-forms" referrerPolicy="strict-origin-when-cross-origin" onError={onFailed} className="h-full w-full border-0" />
    </div>
  );
}

export function getSocialPostRenderer(platform: NormalizedSocialPlatform) {
  return SOCIAL_RENDERERS[platform] ?? GenericSocialPostRenderer;
}

export default function SocialPostRenderer({ post, preferNativeEmbed = false, compact = false }: SocialPostRendererProps) {
  const { ref, visible } = useVisible<HTMLDivElement>();
  const [embedFailed, setEmbedFailed] = useState(false);
  const Renderer = getSocialPostRenderer(post.platform);
  return (
    <div ref={ref} className="min-w-0">
      {preferNativeEmbed && visible && !embedFailed ? (
        <NativeEmbed post={post} onFailed={() => setEmbedFailed(true)} />
      ) : (
        <Renderer post={post} compact={compact} />
      )}
    </div>
  );
}
