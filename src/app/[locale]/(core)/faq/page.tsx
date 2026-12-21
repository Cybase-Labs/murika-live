"use client";

import { useState } from "react";
import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowLeft,
  ArrowRight,
  ChevronDown,
  CircleHelp,
  Mail,
} from "lucide-react";

type FaqSection = {
  id: string;
  tabKey: string;
  titleKey: string;
  subtitleKey: string;
  questions: Array<{ q: string; a: string }>;
};

const FAQ_SECTIONS: FaqSection[] = [
  {
    id: "general",
    tabKey: "tabGeneralQuestions",
    titleKey: "generalTitle",
    subtitleKey: "generalSubtitle",
    questions: [
      { q: "generalFaq1Q", a: "generalFaq1A" },
      { q: "generalFaq2Q", a: "generalFaq2A" },
      { q: "generalFaq3Q", a: "generalFaq3A" },
    ],
  },
  {
    id: "creatives",
    tabKey: "tabForCreatives",
    titleKey: "creativesTitle",
    subtitleKey: "creativesSubtitle",
    questions: [
      { q: "creativesFaq1Q", a: "creativesFaq1A" },
      { q: "creativesFaq2Q", a: "creativesFaq2A" },
      { q: "creativesFaq3Q", a: "creativesFaq3A" },
      { q: "creativesFaq4Q", a: "creativesFaq4A" },
      { q: "creativesFaq5Q", a: "creativesFaq5A" },
      { q: "creativesFaq6Q", a: "creativesFaq6A" },
    ],
  },
  {
    id: "clients",
    tabKey: "tabForClients",
    titleKey: "clientsTitle",
    subtitleKey: "clientsSubtitle",
    questions: [
      { q: "clientsFaq1Q", a: "clientsFaq1A" },
      { q: "clientsFaq2Q", a: "clientsFaq2A" },
      { q: "clientsFaq3Q", a: "clientsFaq3A" },
      { q: "clientsFaq4Q", a: "clientsFaq4A" },
    ],
  },
  {
    id: "supporters",
    tabKey: "tabForSupporters",
    titleKey: "supportersTitle",
    subtitleKey: "supportersSubtitle",
    questions: [
      { q: "supportersFaq1Q", a: "supportersFaq1A" },
      { q: "supportersFaq2Q", a: "supportersFaq2A" },
      { q: "supportersFaq3Q", a: "supportersFaq3A" },
      { q: "supportersFaq4Q", a: "supportersFaq4A" },
    ],
  },
  {
    id: "partners",
    tabKey: "tabForPartners",
    titleKey: "partnersTitle",
    subtitleKey: "partnersSubtitle",
    questions: [
      { q: "partnersFaq1Q", a: "partnersFaq1A" },
      { q: "partnersFaq2Q", a: "partnersFaq2A" },
      { q: "partnersFaq3Q", a: "partnersFaq3A" },
    ],
  },
];

const TOTAL_QUESTIONS = FAQ_SECTIONS.reduce(
  (total, section) => total + section.questions.length,
  0,
);

function AnswerText({ text }: { text: string }) {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="space-y-2 text-sm leading-7 text-zinc-300 sm:text-[15px]">
      {lines.map((line, index) =>
        line.startsWith("- ") ? (
          <div key={index} className="flex gap-2.5">
            <span className="mt-[11px] h-1.5 w-1.5 shrink-0 rounded-full bg-primary" />
            <span>{line.slice(2)}</span>
          </div>
        ) : (
          <p key={index}>{line}</p>
        ),
      )}
    </div>
  );
}

export default function FaqPage() {
  const t = useTranslations("faq");
  const locale = useLocale();
  const [activeSectionId, setActiveSectionId] = useState(FAQ_SECTIONS[0].id);
  const [openQuestionId, setOpenQuestionId] = useState(
    `${FAQ_SECTIONS[0].id}-0`,
  );

  const activeSection =
    FAQ_SECTIONS.find((section) => section.id === activeSectionId) ??
    FAQ_SECTIONS[0];

  const handleSelectSection = (sectionId: string) => {
    setActiveSectionId(sectionId);
    setOpenQuestionId(`${sectionId}-0`);
  };

  return (
    <main className="min-h-screen bg-background text-text">
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 md:py-14 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <Link
            href={`/${locale}`}
            className="inline-flex items-center gap-2 text-sm font-semibold text-zinc-400 transition hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />
            {locale === "fr" ? "Retour à l'accueil" : locale === "rw" ? "Subira ahabanza" : "Back to home"}
          </Link>
          <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold uppercase tracking-[0.18em] text-primary">
            <CircleHelp className="h-3.5 w-3.5" />
            {t("helpCenter")}
          </span>
        </div>

        <header className="mt-6 max-w-3xl">
          <h1 className="text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl md:text-[44px]">
            {t("heroTitle")}{" "}
            <span className="text-primary">{t("heroTitleHighlight")}</span>
          </h1>
          <p className="mt-4 text-base font-medium leading-7 text-zinc-300 sm:text-lg">
            {t("heroSubtitle")}
          </p>
          <p className="mt-3 whitespace-pre-line text-sm leading-7 text-zinc-400 sm:text-[15px]">
            {t("introSummary")}
          </p>

          <div className="mt-6 flex flex-wrap gap-3">
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
              <p className="text-xl font-black text-white">
                {FAQ_SECTIONS.length}
              </p>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {t("sectionsCount")}
              </p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3">
              <p className="text-xl font-black text-white">
                {TOTAL_QUESTIONS}
              </p>
              <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
                {t("questionsAnswered")}
              </p>
            </div>
          </div>
        </header>

        <div className="mt-10 grid gap-6 lg:grid-cols-[240px_minmax(0,1fr)]">
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="flex gap-2 overflow-x-auto pb-2 lg:flex-col lg:overflow-visible lg:pb-0">
              {FAQ_SECTIONS.map((section) => {
                const isActive = section.id === activeSection.id;
                return (
                  <button
                    key={section.id}
                    type="button"
                    onClick={() => handleSelectSection(section.id)}
                    aria-pressed={isActive}
                    className={`flex shrink-0 items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-sm font-bold transition lg:w-full ${
                      isActive
                        ? "border-primary/50 bg-primary/15 text-white"
                        : "border-white/10 bg-white/[0.03] text-zinc-400 hover:border-white/20 hover:bg-white/[0.06] hover:text-white"
                    }`}
                  >
                    <span>{t(section.tabKey)}</span>
                    <span
                      className={`inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[11px] font-black ${
                        isActive
                          ? "bg-primary text-white"
                          : "bg-white/10 text-zinc-400"
                      }`}
                    >
                      {section.questions.length}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          <section className="min-w-0">
            <div className="mb-5">
              <h2 className="text-xl font-black text-white sm:text-2xl">
                {t(activeSection.titleKey)}
              </h2>
              <p className="mt-1 text-sm leading-6 text-zinc-400">
                {t(activeSection.subtitleKey)}
              </p>
            </div>

            <div className="grid gap-3">
              {activeSection.questions.map((item, index) => {
                const questionId = `${activeSection.id}-${index}`;
                const isOpen = openQuestionId === questionId;
                const answerId = `faq-answer-${questionId}`;
                return (
                  <article
                    key={questionId}
                    className={`overflow-hidden rounded-2xl border transition ${
                      isOpen
                        ? "border-primary/40 bg-white/[0.06]"
                        : "border-white/10 bg-white/[0.03] hover:border-white/20"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setOpenQuestionId(isOpen ? "" : questionId)
                      }
                      aria-expanded={isOpen}
                      aria-controls={answerId}
                      className="flex w-full items-center gap-4 px-4 py-4 text-left sm:px-5"
                    >
                      <span
                        className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-lg text-xs font-black sm:inline-flex ${
                          isOpen
                            ? "bg-primary text-white"
                            : "bg-white/[0.06] text-zinc-400"
                        }`}
                      >
                        {String(index + 1).padStart(2, "0")}
                      </span>
                      <span className="flex-1 text-sm font-bold leading-6 text-white sm:text-[15px]">
                        {t(item.q)}
                      </span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 transition-transform ${
                          isOpen
                            ? "rotate-180 text-primary"
                            : "text-zinc-500"
                        }`}
                      />
                    </button>

                    {isOpen && (
                      <div
                        id={answerId}
                        className="border-t border-white/10 px-4 pb-5 pt-4 sm:pl-16 sm:pr-5"
                      >
                        <AnswerText text={t(item.a)} />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        </div>

        <section className="mt-12 flex flex-col gap-6 rounded-3xl border border-white/10 bg-gradient-to-br from-white/[0.07] to-white/[0.02] p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h2 className="text-2xl font-black text-white">
              {t("ctaTitle")}
            </h2>
            <p className="mt-2 text-sm leading-6 text-zinc-400 sm:text-[15px]">
              {t("ctaSubtitle")}
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row">
            <a
              href="mailto:support@murika.live?subject=Murika%20Partnership"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 text-sm font-black text-white transition hover:border-white/25 hover:bg-white/[0.08]"
            >
              <Mail className="h-4 w-4" />
              {t("ctaBecomePartner")}
            </a>
            <Link
              href={`/${locale}/signup`}
              className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-black text-white transition hover:bg-primary/90"
            >
              {t("ctaJoinMurika")}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
