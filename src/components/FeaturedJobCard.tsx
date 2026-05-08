"use client";

import React, { useState } from "react";
import { useTranslations } from "next-intl";
import {
  Clock,
  Wallet,
  CalendarClock,
  ChevronDown,
  ChevronUp,
  Briefcase,
} from "lucide-react";
import {
  formatBudgetRange,
  formatDate,
  calculateJobDurationDates,
} from "@/lib/utils/index";
import type { JobCardData, IJobSkill } from "@/components/ui/job-card";
import { getSkillColor } from "@/components/ui/job-card";

const isDeadlinePassed = (deadline: string | undefined) => {
  if (!deadline) return false;
  return new Date(deadline) < new Date();
};

const formatDeadline = (deadline: string | undefined) => {
  if (!deadline) return null;
  const deadlineDate = new Date(deadline);
  const now = new Date();
  const diffDays = Math.ceil(
    (deadlineDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)
  );
  const formattedDate = deadlineDate.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  if (diffDays < 0)
    return { text: `Closed ${formattedDate}`, isUrgent: false, isPast: true };
  if (diffDays <= 7)
    return { text: `${diffDays} days left`, isUrgent: true, isPast: false };
  return { text: formattedDate, isUrgent: false, isPast: false };
};

export interface FeaturedJobCardProps {
  job: JobCardData;
  role: "CLIENT" | "CREATIVE_ARTIST" | "CREATIVE_HUB" | null;
  onViewCandidates?: () => void;
  onApply?: () => void;
  onShowDetails?: () => void;
}

export function FeaturedJobCard({
  job,
  role,
  onViewCandidates,
  onApply,
  onShowDetails,
}: FeaturedJobCardProps) {
  const t = useTranslations("marketPlace");
  const [isExpanded, setIsExpanded] = useState(false);
  const { startDate, endDate } = calculateJobDurationDates(
    job?.start_date,
    job?.duration_weeks
  );
  const companyInitial = job?.company_name?.charAt(0)?.toUpperCase() || "M";
  const deadline = job?.application_deadline || job?.closed_at;
  const deadlineInfo = deadline ? formatDeadline(deadline) : null;
  const closed = isDeadlinePassed(deadline);
  const jobStatus = String((job as any)?.status || "").toUpperCase();
  const prettyStatus = jobStatus
    ? jobStatus
        .toLowerCase()
        .split("_")
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ")
    : "";

  return (
    <div
      className={`bg-[#ffecdc] border rounded-2xl overflow-hidden transition-all duration-300 ${
        isExpanded
          ? "border-[#ffecdc]"
          : "border-gray-200 hover:shadow-md hover:border-gray-300"
      }`}
    >
      <div className="p-6">
        <div className="flex items-start gap-4">
          <div className="shrink-0">
            <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center shadow-md">
              <span className="text-gray-600 font-bold text-xs">
                {companyInitial}
              </span>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-between min-w-0">
            <div className="flex flex-2 items-start justify-between gap-3 mb-3">
              <div>
                <p className="text-lg font-medium text-gray-900 max-w-3/4 ">
                  {job?.title}
                </p>
                {prettyStatus && (
                  <p className="mt-1 text-xs font-semibold uppercase tracking-wide text-[#582898]">
                    {prettyStatus}
                  </p>
                )}
                <p className="text-sm text-gray-500">
                  {job?.company_name || "Murika"} · {formatDate(job?.created_at)}
                </p>
              </div>
            </div>

            {/* <div
              className={`text-gray-600 [&_*]:!text-[16px] [&_*]:!font-glancyr
    [&_*]:!text-[16px] [&_*]:!font-normal mb-4 [&_p]:my-0.5 [&_ul]:my-0.5 ${
                isExpanded ? "" : "line-clamp-3"
              }`}
              dangerouslySetInnerHTML={{
                __html: job?.description ?? "",

              }}
            /> */}

            <div className="flex items-center gap-3">
              {role === "CLIENT" && onShowDetails && (
                <button
                  type="button"
                  onClick={onShowDetails}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors text-sm font-medium"
                >
                  <Briefcase className="w-4 h-4" />
                  {t("viewJobDetails")}
                </button>
              )}
              {role === "CLIENT" && onViewCandidates && (
                <button
                  type="button"
                  onClick={onViewCandidates}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors text-sm font-medium"
                >
                  {t("viewApplicants")}
                </button>
              )}
              {!closed && role !== "CLIENT" && onApply && (
                <button
                  type="button"
                  onClick={onApply}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#d81440] text-white rounded-lg hover:bg-primary transition-colors text-sm font-medium"
                >
                  {t("apply")}
                </button>
              )}
              <button
                type="button"
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  isExpanded
                    ? "bg-[#d81440] text-white hover:bg-primary"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
                onClick={() => setIsExpanded((prev) => !prev)}
              >
                {isExpanded ? (
                  <>
                    <ChevronUp className="w-4 h-4" />
                    Hide Details
                  </>
                ) : (
                  <>
                    <ChevronDown className="w-4 h-4" />
                    View Details
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>

      {isExpanded && (
        <div className="border-t border-gray-100 bg-gradient-to-b from-gray-50 to-white">
          <div className="p-6 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="flex items-start gap-3 p-4 bg-primary rounded-xl border border-gray-100">
                <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shrink-0">
                  <Wallet className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-white uppercase tracking-wide font-medium">
                    Budget
                  </p>
                  <p className="text-lg font-medium text-white">
                    {formatBudgetRange(
                      job?.budget_currency || "RWF",
                      job?.budget_min || 0,
                      job?.budget_max
                    )}
                  </p>
                </div>
              </div>

              {/* <div className="flex items-start gap-3 p-4 bg-primary rounded-xl border border-gray-100">
                <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center shrink-0">
                  <Clock className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="text-xs text-white uppercase tracking-wide font-medium">
                    Duration
                  </p>
                  <p className="text-lg font-medium text-white">
                    {startDate && endDate
                      ? `${startDate} — ${endDate}`
                      : "Not specified"}
                  </p>
                </div>
              </div> */}

              {deadline && deadlineInfo && (
                <div
                  className={`flex items-start gap-3 p-4 bg-primary rounded-xl border border-gray-100 ${
                    deadlineInfo.isPast
                      ? "text-gray-400"
                      : deadlineInfo.isUrgent
                        ? "text-white"
                        : ""
                  }`}
                >
                  <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center shrink-0">
                    <CalendarClock className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-xs text-white uppercase tracking-wide font-medium">
                      Deadline
                    </p>
                    <p
                      className={`text-lg font-medium text-white ${
                        deadlineInfo.isPast ? "line-through" : ""
                      }`}
                    >
                      {deadlineInfo.text}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {job?.opportunity_skills?.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-100 overflow-hidden">
                <div className="px-4 py-3 bg-gray-50 border-b border-gray-100">
                  <p className="font-semibold text-gray-900">Skills</p>
                </div>
                <div className="p-4 flex flex-wrap gap-2">
                  {job.opportunity_skills.map((skill: IJobSkill, idx: number) => {
                    const colors = getSkillColor(skill.skill_name || "");
                    return (
                      <span
                        key={skill.skill_name ?? idx}
                        className={`text-sm px-3 py-1 rounded-full border ${colors.bg} ${colors.text} ${colors.border}`}
                      >
                        {skill?.skill_name}
                      </span>
                    );
                  })}
                </div>
              </div>
            )}

            {job?.applications_count != null && role === "CLIENT" && (
              <p className="text-sm text-gray-600">
                {job.applications_count === 1
                  ? t('onePersonInterested')
                  : t('peopleInterested', { count: job.applications_count })}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
