"use client";

import Image from "next/image";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  Check,
  ExternalLink,
  FileText,
  MapPin,
  Mail,
  Phone,
} from "lucide-react";
import type { ReactNode } from "react";
import type { PublicProfileData, SocialLink } from "@/services/profile";

type ProfileTab = "portfolio" | "services";

type Props = {
  profile: PublicProfileData;
  displayName: string;
  categoryName: string;
  primaryService: string;
  workMode: string;
  profileImageUrl: string;
  bannerImageUrl?: string | null;
  skills: string[];
  socialLinks: SocialLink[];
  isPhonePublic: boolean;
  isEmailPublic: boolean;
  availabilityStatus?: string;
  profileViews: number | null;
  isOwner: boolean;
  isCreativeProfile: boolean;
  isFollowing: boolean;
  followLoading: boolean;
  profileUserId?: string;
  onFollow: () => void;
  reviewContent: ReactNode;
  publicProfileUrl: string;
  urlCopied: boolean;
  copyToast: boolean;
  onCopyProfileUrl: () => void;
  onMessage: () => void;
  onWorkWithMe: () => void;
  onViewCv?: () => void;
  cvFileName?: string;
  activeTab: ProfileTab;
  onTabChange: (tab: ProfileTab) => void;
  portfolioContent: ReactNode;
  servicesContent: ReactNode;
};

function getAvailability(status?: string) {
  switch (status) {
    case "OPEN_TO_WORK":
      return { label: "Open to work", className: "bg-emerald-50 text-emerald-800 ring-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-200 dark:ring-emerald-400/30" };
    case "BOOKED":
      return { label: "Booked", className: "bg-amber-50 text-amber-800 ring-amber-200 dark:bg-amber-500/15 dark:text-amber-200 dark:ring-amber-400/30" };
    case "NOT_AVAILABLE":
      return { label: "Not available", className: "bg-gray-100 text-gray-700 ring-gray-200 dark:bg-gray-800 dark:text-gray-200 dark:ring-gray-700" };
    default:
      return null;
  }
}

function readableSocialName(link: SocialLink) {
  if (link.platform?.platform_name) return link.platform.platform_name;

  try {
    return new URL(link.profile_url).hostname.replace(/^www\./, "");
  } catch {
    return "Social profile";
  }
}

function safeExternalUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

export default function CreativePublicProfileLayout({
  profile,
  displayName,
  categoryName,
  primaryService,
  workMode,
  profileImageUrl,
  bannerImageUrl,
  skills,
  socialLinks,
  isPhonePublic,
  isEmailPublic,
  availabilityStatus,
  profileViews,
  isOwner,
  isCreativeProfile,
  isFollowing,
  followLoading,
  profileUserId,
  onFollow,
  reviewContent,
  publicProfileUrl,
  urlCopied,
  copyToast,
  onCopyProfileUrl,
  onMessage,
  onWorkWithMe,
  onViewCv,
  cvFileName,
  activeTab,
  onTabChange,
  portfolioContent,
  servicesContent,
}: Props) {
  const availability = getAvailability(availabilityStatus);
  const phone = isPhonePublic && profile.phone ? String(profile.phone) : "";
  const email = isEmailPublic && profile.email ? String(profile.email) : "";
  const shortBio = String(profile.short_bio || (profile as any).bio || "").trim();
  const yearsActive = profile.years_active != null ? String(profile.years_active) : "—";
  const title = categoryName || "Creative professional";
  const educationRecord = (profile as any).formal_education;
  const education = educationRecord?.is_public === false ? null : educationRecord;
  const certificates = Array.isArray((profile as any).certificates)
    ? (profile as any).certificates.filter((item: any) => item && item.is_public !== false)
    : [];
  const experience = Array.isArray((profile as any).work_experience)
    ? (profile as any).work_experience.filter((item: any) => item && item.is_public !== false)
    : [];

  return (
    <main className="w-full px-4 py-8 sm:px-6 xl:px-10 2xl:px-12">
      <div className="mx-auto grid w-full max-w-[1920px] gap-8 xl:grid-cols-[minmax(280px,0.34fr)_minmax(0,1fr)]">
        <aside className="min-w-0">
      <section className="overflow-hidden rounded-[26px] border border-border bg-background-card shadow-[0_18px_46px_-36px_rgba(20,18,28,.3)]">
        <div className="relative h-[320px] overflow-hidden bg-gradient-to-br from-[#111014] via-[#20151b] to-[#111014] sm:h-[380px]">
          {bannerImageUrl ? (
            <div className="absolute left-1/2 top-1/2 h-[55%] w-[78%] -translate-x-1/2 -translate-y-1/2">
              <Image
                src={bannerImageUrl}
                alt={`${displayName} profile cover`}
                fill
                priority
                unoptimized
                className="object-contain"
              />
            </div>
          ) : null}

          {availability ? (
            <span className={`absolute bottom-5 left-5 inline-flex items-center gap-2 rounded-full px-3 py-2 text-xs font-bold ring-1 ${availability.className}`}>
              <span className="h-2 w-2 rounded-full bg-current" />
              {availability.label}
            </span>
          ) : null}

          <div className="absolute left-1/2 top-1/2 h-44 w-44 -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-full border-4 border-white bg-background-elevated shadow-xl sm:h-52 sm:w-52 xl:h-60 xl:w-60">
            <Image
              src={profileImageUrl}
              alt={displayName}
              fill
              priority
              unoptimized
              className="object-cover"
            />
          </div>
        </div>

        <div className="p-5 sm:p-6">
          <div>
            <h1 className="break-words text-2xl font-black uppercase tracking-tight text-text sm:text-3xl">
              {displayName}
            </h1>
            <p className="mt-2 text-sm font-medium text-text-secondary sm:text-base">
              {profile.user_type === "CREATIVE_ARTIST" ? "Creative Artist" : profile.user_type || "Creative"}
              {categoryName ? ` · ${categoryName}` : ""}
            </p>
            {profile.location ? (
              <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-text-muted">
                <MapPin className="h-4 w-4" />
                {profile.location}
              </p>
            ) : null}
          </div>

          <div className="mt-3">{reviewContent}</div>

          <div className="mt-5 grid gap-3">
            {phone ? (
              <a href={`tel:${phone}`} className="flex min-w-0 items-center gap-3 rounded-2xl bg-background-elevated px-4 py-3 text-text transition hover:bg-border-subtle">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-background-card text-text-secondary"><Phone className="h-4 w-4" /></span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-text-muted">Contact</span>
                  <span className="block truncate text-sm font-bold">{phone}</span>
                </span>
              </a>
            ) : null}
            {email ? (
              <a href={`mailto:${email}`} className="flex min-w-0 items-center gap-3 rounded-2xl bg-background-elevated px-4 py-3 text-text transition hover:bg-border-subtle">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-background-card text-text-secondary"><Mail className="h-4 w-4" /></span>
                <span className="min-w-0">
                  <span className="block text-[11px] font-bold uppercase tracking-wider text-text-muted">Email</span>
                  <span className="block truncate text-sm font-bold">{email}</span>
                </span>
              </a>
            ) : null}
          </div>

          {publicProfileUrl ? (
            <div className="mt-3">
              <button
                type="button"
                onClick={onCopyProfileUrl}
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#5f2dbd] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#4c239b] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-purple-300"
              >
                {urlCopied ? <Check className="h-4 w-4" /> : <ExternalLink className="h-4 w-4" />}
                {urlCopied ? "Profile link copied" : "Copy profile link"}
              </button>
              {copyToast ? <p className="mt-1 text-center text-xs font-medium text-emerald-700" role="status">Link copied</p> : null}
            </div>
          ) : null}

          <div className="mt-3 grid gap-3">
            <button
              type="button"
              onClick={onMessage}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-[0_12px_26px_-14px_rgba(247,24,73,.8)] transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            >
              Message to collaborate <ArrowUpRight className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onWorkWithMe}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary/10 px-5 py-3 text-sm font-bold text-primary transition hover:bg-primary/15 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/20"
            >
              Work with me <BriefcaseBusiness className="h-4 w-4" />
            </button>
          </div>

          {!isOwner && isCreativeProfile && profileUserId ? (
            <div className="mt-3 flex justify-start">
              <button
                type="button"
                onClick={onFollow}
                disabled={followLoading}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-text-secondary transition hover:bg-background-elevated disabled:cursor-not-allowed disabled:opacity-60"
              >
                <span aria-hidden="true">♡</span>
                {followLoading ? "Updating…" : isFollowing ? "Following" : "Follow creator"}
              </button>
            </div>
          ) : null}

          {onViewCv && cvFileName ? (
            <div className="mt-4 flex justify-center">
              <button type="button" onClick={onViewCv} className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-text-secondary transition hover:bg-background-elevated">
                <FileText className="h-4 w-4 text-primary" />
                View {cvFileName}
              </button>
            </div>
          ) : null}
        </div>
      </section>

        </aside>

        <div className="min-w-0 space-y-6">
      <section className="grid min-h-[320px] gap-6 rounded-[26px] bg-[#151318] p-6 text-white shadow-[0_18px_46px_-36px_rgba(20,18,28,.6)] sm:p-8 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,.9fr)] lg:items-center xl:min-h-[380px]">
        <div className="min-w-0">
          <p className="text-sm font-bold uppercase tracking-[.12em] text-primary">@{profile.username}</p>
          <h2 className="mt-4 text-lg font-extrabold uppercase leading-snug sm:text-xl">{title} creative.</h2>
          <p className="mt-3 line-clamp-3 max-w-3xl text-sm leading-6 text-white/75">
            {shortBio || "A creative profile on Murika."}
          </p>
          {availabilityStatus === "OPEN_TO_WORK" ? (
            <p className="mt-3 text-sm font-semibold text-white/80">Available for bookings — message to collaborate.</p>
          ) : null}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-white/10 bg-white/[.07] p-3 sm:p-4">
            <p className="text-xl font-black sm:text-2xl">{yearsActive}</p>
            <p className="mt-1 text-[11px] leading-4 text-white/65 sm:text-xs">Years active</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[.07] p-3 sm:p-4">
            <p className="text-xl font-black sm:text-2xl">{skills.length}</p>
            <p className="mt-1 text-[11px] leading-4 text-white/65 sm:text-xs">Core skills</p>
          </div>
          <div className="rounded-2xl border border-white/10 bg-white/[.07] p-3 sm:p-4">
            <p className="text-xl font-black sm:text-2xl">{profileViews ?? "—"}</p>
            <p className="mt-1 text-[11px] leading-4 text-white/65 sm:text-xs">Profile views</p>
          </div>
        </div>
      </section>

      <section className="rounded-[26px] border border-border bg-background-card p-5 shadow-[0_14px_36px_-32px_rgba(20,18,28,.28)] sm:p-7">
        <h2 className="text-xl font-black uppercase tracking-tight text-text sm:text-2xl">About</h2>
        <div className="mt-4 grid gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(260px,.75fr)]">
          <div className="rounded-2xl border border-border bg-background-card p-4 sm:p-5">
            <p className="whitespace-pre-line text-sm leading-7 text-text-secondary sm:text-base">
              {shortBio || "No bio added yet."}
            </p>
            {skills.length > 0 ? (
              <div className="mt-4 flex flex-wrap gap-2">
                {skills.map((skill, index) => (
                  <span key={`${skill}-${index}`} className="rounded-full border border-primary/15 bg-primary/[.06] px-3 py-1.5 text-xs font-bold text-primary">
                    {skill}
                  </span>
                ))}
              </div>
            ) : null}
          </div>
          <div className="rounded-2xl border border-border bg-background-elevated p-4 sm:p-5">
            <ProfileDetail label="Category" value={categoryName || "Not specified"} />
            <ProfileDetail label="Primary service" value={primaryService || "Not specified"} />
            <ProfileDetail label="Work mode" value={workMode || "Not specified"} />
          </div>
        </div>

        {education || certificates.length || experience.length ? (
          <details className="mt-4 rounded-2xl border border-border bg-background-elevated p-4">
            <summary className="cursor-pointer text-sm font-bold text-text">Education and experience</summary>
            <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {education ? (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-text-muted">Education</p>
                  <p className="mt-1 text-sm font-semibold text-text">{education.institution_name || education.institution || education.degree_type || "Education"}</p>
                  {education.field_of_study ? <p className="mt-1 text-xs text-text-secondary">{education.field_of_study}</p> : null}
                </div>
              ) : null}
              {certificates.length ? (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-text-muted">Certificates</p>
                  <p className="mt-1 text-sm font-semibold text-text">{certificates[0].certificate_name || certificates[0].name || "Certificate"}</p>
                  {certificates[0].issuing_organization ? <p className="mt-1 text-xs text-text-secondary">{certificates[0].issuing_organization}</p> : null}
                </div>
              ) : null}
              {experience.length ? (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wide text-text-muted">Recent experience</p>
                  <p className="mt-1 text-sm font-semibold text-text">{experience[0].job_title || "Experience"}</p>
                  {experience[0].company ? <p className="mt-1 text-xs text-text-secondary">{experience[0].company}</p> : null}
                </div>
              ) : null}
            </div>
          </details>
        ) : null}
      </section>

      {socialLinks.length > 0 ? (
        <section className="rounded-[26px] border border-border bg-background-card p-5 shadow-[0_14px_36px_-32px_rgba(20,18,28,.28)] sm:p-7">
          <div>
            <h2 className="text-lg font-black text-text">Social proof</h2>
            <p className="mt-1 text-sm text-text-secondary">Public channels where you can see more of {displayName}&apos;s work.</p>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {socialLinks.map((link) => {
              const href = safeExternalUrl(link.profile_url);
              if (!href) return null;
              return (
                <a key={link.id} href={href} target="_blank" rel="noopener noreferrer" className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-border bg-background-elevated p-4 transition hover:border-primary/30 hover:bg-primary/[.03]">
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-bold text-text">{readableSocialName(link)}</span>
                    <span className="mt-1 block truncate text-xs text-text-muted">Public profile</span>
                  </span>
                  <ExternalLink className="h-4 w-4 shrink-0 text-primary" />
                </a>
              );
            })}
          </div>
        </section>
      ) : null}

      <section className="overflow-hidden rounded-[26px] border border-border bg-background-card shadow-[0_14px_36px_-32px_rgba(20,18,28,.28)]">
        <div className="border-b border-border px-5 pb-4 pt-5 sm:px-7 sm:pt-6">
          <h2 className="text-xl font-black tracking-tight text-text sm:text-2xl">Work &amp; services</h2>
          <p className="mt-1 text-sm text-text-secondary">Portfolio work and services available from this creative.</p>
          <div className="mt-4 flex gap-6 overflow-x-auto">
            <TabButton active={activeTab === "portfolio"} onClick={() => onTabChange("portfolio")}>Portfolio</TabButton>
            <TabButton active={activeTab === "services"} onClick={() => onTabChange("services")}>Services</TabButton>
          </div>
        </div>
        <div className="p-4 sm:p-6">
          {activeTab === "portfolio" ? portfolioContent : servicesContent}
        </div>
      </section>
        </div>
      </div>
    </main>
  );
}

function ProfileDetail({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border py-3 last:border-0 last:pb-0 first:pt-0">
      <span className="text-sm text-text-muted">{label}</span>
      <span className="max-w-[65%] text-right text-sm font-bold text-text">{value}</span>
    </div>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      className={`relative shrink-0 pb-3 text-sm font-bold transition ${active ? "text-primary" : "text-text-secondary hover:text-text"}`}
    >
      {children}
      {active ? <span className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-primary" /> : null}
    </button>
  );
}
