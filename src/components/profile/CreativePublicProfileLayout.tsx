"use client";

import Image from "next/image";
import {
  ArrowUpRight,
  Check,
  ExternalLink,
  FileText,
  Heart,
} from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import type { PublicProfileData, SocialLink } from "@/services/profile";

type SectionId = "about" | "work";
type MoreTab = "testimonials" | "social";

type Props = {
  profile: PublicProfileData;
  displayName: string;
  categoryName: string;
  primaryService: string;
  profileImageUrl: string;
  bannerImageUrl?: string | null;
  skills: string[];
  socialLinks: SocialLink[];
  isPhonePublic: boolean;
  isEmailPublic: boolean;
  isOwner: boolean;
  isCreativeProfile: boolean;
  isFollowing: boolean;
  followLoading: boolean;
  profileUserId?: string;
  onFollow: () => void;
  reviewContent: ReactNode;
  socialActivityContent: ReactNode;
  publicProfileUrl: string;
  urlCopied: boolean;
  copyToast: boolean;
  onCopyProfileUrl: () => void;
  onMessage: () => void;
  onViewCv?: () => void;
  cvFileName?: string;
  portfolioContent: ReactNode;
};

const sectionLinks: { id: SectionId; label: string }[] = [
  { id: "about", label: "About" },
  { id: "work", label: "Work" },
];

function readableSocialName(link: SocialLink) {
  if (link.platform && typeof link.platform === "object" && link.platform.platform_name) {
    return link.platform.platform_name;
  }
  try {
    return new URL(link.profile_url).hostname.replace(/^www\./, "");
  } catch {
    return "Social profile";
  }
}

function safeExternalUrl(value?: string | null) {
  if (!value) return null;
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.href : null;
  } catch {
    return null;
  }
}

function summarizeBio(value: string, maxCharacters = 180) {
  if (value.length <= maxCharacters) return value;

  const sentences = value.match(/[^.!?]+[.!?](?=\s|$)/g) ?? [];
  let summary = "";
  for (const sentence of sentences) {
    if (summary.length + sentence.trim().length + (summary ? 1 : 0) > maxCharacters) break;
    summary = summary ? `${summary} ${sentence.trim()}` : sentence.trim();
  }

  if (summary) return `${summary.replace(/[.!?]+$/, "")}…`;

  const excerpt = value.slice(0, maxCharacters);
  const lastSpace = excerpt.lastIndexOf(" ");
  return `${excerpt.slice(0, lastSpace > maxCharacters * 0.7 ? lastSpace : maxCharacters).trimEnd()}…`;
}

export default function CreativePublicProfileLayout({
  profile,
  displayName,
  categoryName,
  primaryService,
  profileImageUrl,
  bannerImageUrl,
  skills,
  socialLinks,
  isPhonePublic,
  isEmailPublic,
  isOwner,
  isCreativeProfile,
  isFollowing,
  followLoading,
  profileUserId,
  onFollow,
  reviewContent,
  socialActivityContent,
  publicProfileUrl,
  urlCopied,
  copyToast,
  onCopyProfileUrl,
  onMessage,
  onViewCv,
  cvFileName,
  portfolioContent,
}: Props) {
  const [activeSection, setActiveSection] = useState<SectionId>("about");
  const [moreTab, setMoreTab] = useState<MoreTab>("testimonials");
  const phone = isPhonePublic && profile.phone ? String(profile.phone) : "";
  const email = isEmailPublic && profile.email ? String(profile.email) : "";
  const shortBio = String(profile.short_bio || (profile as any).bio || "").trim();
  const heroBio = summarizeBio(shortBio);
  const title = categoryName || primaryService || "Creative professional";
  const educationRecord = (profile as any).formal_education;
  const education = educationRecord?.is_public === false ? null : educationRecord;
  const certificates = Array.isArray((profile as any).certificates)
    ? (profile as any).certificates.filter((item: any) => item && item.is_public !== false)
    : [];
  const experience = Array.isArray((profile as any).work_experience)
    ? (profile as any).work_experience.filter((item: any) => item && item.is_public !== false)
    : [];

  useEffect(() => {
    const sections = sectionLinks
      .map(({ id }) => document.getElementById(id))
      .filter((section): section is HTMLElement => section !== null);
    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visibleSection = entries
          .filter((entry) => entry.isIntersecting)
          .sort((first, second) => first.boundingClientRect.top - second.boundingClientRect.top)[0];
        if (visibleSection) setActiveSection(visibleSection.target.id as SectionId);
      },
      { rootMargin: "-12% 0px -68% 0px", threshold: 0 },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  return (
    <main
      id="main-content"
      className="creative-public-profile mx-auto w-[90%] max-w-[1440px] pb-24 pt-6 sm:pt-6"
    >
      <section className="relative isolate min-h-[520px] overflow-hidden rounded-[24px] border-0 bg-[#171318] shadow-[0_22px_52px_-36px_rgba(17,24,39,.28)] outline-none ring-0 md:min-h-[clamp(425px,27.4vw,480px)]">
        {bannerImageUrl ? (
          <Image
            src={bannerImageUrl}
            alt={`${displayName} profile cover`}
            fill
            priority
            unoptimized
            className="z-0 object-cover"
          />
        ) : null}
        <div aria-hidden="true" className="absolute inset-0 z-[1] bg-black/45" />
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] bg-gradient-to-r from-black/75 via-black/45 to-black/20"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 z-[1] bg-gradient-to-t from-black/25 via-transparent to-black/10"
        />

        <div className="relative z-10 flex min-h-[520px] items-start md:min-h-[clamp(425px,27.4vw,480px)] md:items-center">
          <div className="w-full max-w-[790px] px-5 pb-[158px] pt-7 text-white sm:px-8 md:py-4 md:pl-[4.2vw] md:pr-0">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-sm sm:text-base">
              <span className="font-extrabold">{displayName}</span>
              <span className="text-white/80">@{profile.username}</span>
            </div>

            <h1 className="mt-4 text-[36px] font-bold leading-[1.08] tracking-[-.035em] text-primary sm:text-[42px] 2xl:text-[52px]">
              {title}
            </h1>
            <p className="mt-4 max-w-[760px] text-base leading-7 text-white/90 sm:text-lg sm:leading-8 xl:text-xl">
              {heroBio || "A creative profile on Murika."}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onMessage}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-[0_12px_24px_-14px_rgba(247,24,73,.6)] transition hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
              >
                Message to collaborate <ArrowUpRight className="h-4 w-4" />
              </button>
              {!isOwner && isCreativeProfile && profileUserId ? (
                <button
                  type="button"
                  onClick={onFollow}
                  disabled={followLoading}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/35 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <Heart className="h-4 w-4" />
                  {followLoading ? "Updating…" : isFollowing ? "Following" : "Follow creator"}
                </button>
              ) : null}
            </div>
          </div>
        </div>

        <div className="absolute bottom-5 left-1/2 z-10 h-[132px] w-[132px] -translate-x-1/2 overflow-hidden rounded-full border-[5px] border-white bg-[#e7e7e7] shadow-[0_6px_24px_rgba(0,0,0,.22)] md:bottom-auto md:left-auto md:right-[4.9%] md:top-1/2 md:h-[clamp(243px,17.5vw,306px)] md:w-[clamp(243px,17.5vw,306px)] md:translate-x-0 md:-translate-y-1/2 md:border-[6px]">
          <Image
            src={profileImageUrl}
            alt={displayName}
            fill
            priority
            unoptimized
            className="object-cover"
          />
        </div>
      </section>

      <nav
        aria-label="Profile sections"
        className="sticky top-0 z-30 mt-[14px] border-b border-[#dfe3e9] bg-[#f4f5f7]/95 backdrop-blur"
      >
        <div className="flex max-w-full gap-7 overflow-x-auto px-1 sm:gap-8">
          {sectionLinks.map((section) => (
            <a
              key={section.id}
              href={`#${section.id}`}
              onClick={() => setActiveSection(section.id)}
              aria-current={activeSection === section.id ? "location" : undefined}
              className={`relative shrink-0 py-[15px] text-sm font-bold transition sm:text-base ${
                activeSection === section.id ? "text-primary" : "text-[#252932] hover:text-primary"
              }`}
            >
              {section.label}
              {activeSection === section.id ? (
                <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-primary" />
              ) : null}
            </a>
          ))}
        </div>
      </nav>

      <section id="about" className="scroll-mt-16 pb-8 pt-[18px]">
        <h2 className="profile-section-heading text-[clamp(44px,3vw,52px)] font-bold leading-[1.08] text-primary">
          About
        </h2>

        <div className="mt-5 grid items-start gap-7 lg:grid-cols-[minmax(0,1.3fr)_minmax(360px,.8fr)] lg:gap-10">
          <div className="min-w-0">
            <p className="whitespace-pre-line text-base leading-7 text-[#303642] sm:text-lg sm:leading-[1.75]">
              {shortBio || "No bio added yet."}
            </p>

            {skills.length > 0 ? (
              <div className="mt-8">
                <h3 className="profile-meta-heading text-sm font-bold text-[#252932] sm:text-base">Skills</h3>
                <ul className="mt-3 flex flex-wrap gap-2">
                  {skills.map((skill, index) => (
                    <li
                      key={`${skill}-${index}`}
                      className="rounded-full bg-[#d41448] px-3.5 py-2 text-xs font-semibold leading-none text-white sm:text-sm"
                    >
                      {skill}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {education || certificates.length || experience.length ? (
              <details className="mt-7 border-t border-[#e1e5eb] pt-4">
                <summary className="cursor-pointer text-sm font-bold text-[#252932]">
                  Education and experience
                </summary>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {education ? (
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-[#68707d]">Education</p>
                      <p className="mt-1 text-sm font-semibold text-[#252932]">
                        {education.institution_name || education.institution || education.degree_type || "Education"}
                      </p>
                      {education.field_of_study ? (
                        <p className="mt-1 text-xs text-[#68707d]">{education.field_of_study}</p>
                      ) : null}
                    </div>
                  ) : null}
                  {certificates.length ? (
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-[#68707d]">Certificates</p>
                      <p className="mt-1 text-sm font-semibold text-[#252932]">
                        {certificates[0].certificate_name || certificates[0].name || "Certificate"}
                      </p>
                      {certificates[0].issuing_organization ? (
                        <p className="mt-1 text-xs text-[#68707d]">{certificates[0].issuing_organization}</p>
                      ) : null}
                    </div>
                  ) : null}
                  {experience.length ? (
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wide text-[#68707d]">Recent experience</p>
                      <p className="mt-1 text-sm font-semibold text-[#252932]">
                        {experience[0].job_title || "Experience"}
                      </p>
                      {experience[0].company ? (
                        <p className="mt-1 text-xs text-[#68707d]">{experience[0].company}</p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </details>
            ) : null}
          </div>

          <section
            className="min-w-0 rounded-xl border border-[#e0e4eb] bg-white p-5 sm:p-6"
            aria-labelledby="contact-heading"
          >
            <h3 id="contact-heading" className="profile-meta-heading text-base font-extrabold text-[#15181e] sm:text-lg">
              Contact
            </h3>
            <dl className="mt-3 divide-y divide-[#e6e9ee]">
              {phone ? (
                <div className="grid gap-1 py-3 sm:grid-cols-[88px_minmax(0,1fr)] sm:items-center sm:gap-4">
                  <dt className="text-xs font-semibold text-[#525966] sm:text-sm">Phone</dt>
                  <dd>
                    <a href={`tel:${phone}`} className="inline-flex max-w-full items-center gap-1.5 break-all text-sm font-bold text-[#5f2dbd] hover:underline">
                      {phone} <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </dd>
                </div>
              ) : null}
              {email ? (
                <div className="grid gap-1 py-3 sm:grid-cols-[88px_minmax(0,1fr)] sm:items-center sm:gap-4">
                  <dt className="text-xs font-semibold text-[#525966] sm:text-sm">Email</dt>
                  <dd>
                    <a href={`mailto:${email}`} className="inline-flex max-w-full items-center gap-1.5 break-all text-sm font-bold text-[#5f2dbd] hover:underline">
                      {email} <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                    </a>
                  </dd>
                </div>
              ) : null}
            </dl>

            {socialLinks.length > 0 ? (
              <div className="border-t border-[#e6e9ee] pt-3">
                <h4 className="profile-meta-heading text-xs font-semibold text-[#525966] sm:text-sm">Social profiles</h4>
                <div className="mt-2 flex flex-wrap gap-2">
                  {socialLinks.map((link) => {
                    const href = safeExternalUrl(link.profile_url);
                    if (!href) return null;
                    return (
                      <a
                        key={link.id}
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex max-w-full items-center gap-1.5 rounded-lg border border-[#e3d9f1] bg-white px-3 py-2 text-sm font-semibold text-[#5f2dbd] transition hover:bg-[#faf7ff]"
                      >
                        <span className="truncate">{readableSocialName(link)}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0" />
                      </a>
                    );
                  })}
                </div>
              </div>
            ) : null}

            <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 border-t border-[#e6e9ee] pt-3">
              {publicProfileUrl ? (
                <button
                  type="button"
                  onClick={onCopyProfileUrl}
                  className="inline-flex items-center gap-2 py-1 text-sm font-bold text-[#5f2dbd] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
                >
                  {urlCopied ? <Check className="h-4 w-4" /> : <ExternalLink className="h-4 w-4" />}
                  {urlCopied ? "Profile link copied" : "Copy profile link"}
                </button>
              ) : null}
              {onViewCv && cvFileName ? (
                <button
                  type="button"
                  onClick={onViewCv}
                  className="inline-flex items-center gap-2 py-1 text-sm font-bold text-[#5f2dbd] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-300"
                >
                  <FileText className="h-4 w-4" />
                  View CV
                </button>
              ) : null}
              {copyToast ? <span className="self-center text-xs font-medium text-emerald-700" role="status">Link copied</span> : null}
            </div>
          </section>
        </div>
      </section>

      <section id="work" className="scroll-mt-16 py-[15px]">
        <h2 className="profile-section-heading text-[clamp(44px,3vw,52px)] font-bold leading-[1.08] text-primary">
          Work
        </h2>
        <div className="mt-4 rounded-xl border border-dashed border-[#d7dde6] bg-transparent px-4 py-7">
          {portfolioContent}
        </div>
      </section>

      <section className="py-6 sm:py-8" aria-label="More from this creative">
        <div className="flex flex-wrap gap-2">
          <MoreTabButton active={moreTab === "testimonials"} onClick={() => setMoreTab("testimonials")}>
            Testimonials
          </MoreTabButton>
          <MoreTabButton active={moreTab === "social"} onClick={() => setMoreTab("social")}>
            Social activity
          </MoreTabButton>
        </div>

        {moreTab === "testimonials" ? (
          <div className="mt-5 rounded-xl border border-[#e1e5eb] bg-white p-5 sm:p-6">
            <h2 className="profile-section-heading text-2xl font-black text-[#17191e]">Testimonials</h2>
            <div className="mt-4">{reviewContent}</div>
          </div>
        ) : null}

        {moreTab === "social" ? <div className="mt-5">{socialActivityContent}</div> : null}
      </section>
    </main>
  );
}

function MoreTabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex min-h-11 items-center rounded-lg border px-3.5 py-2 text-sm font-semibold transition ${
        active
          ? "border-[#decdf0] bg-[#f5edfb] text-[#5f2dbd]"
          : "border-[#dfe3e9] bg-white text-[#333944] hover:bg-[#f9f7fc]"
      }`}
    >
      {children}
    </button>
  );
}
