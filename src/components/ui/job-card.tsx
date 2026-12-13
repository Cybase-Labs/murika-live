"use client";

import {
  calculateJobDurationDates,
  enumToCamelCase,
  formatBudgetRange,
  formatDate,
  parseApiDate,
} from "@/lib/utils/index";
import { Clock, Wallet, CalendarClock, Heading1 } from "lucide-react";
import { useTranslations } from "next-intl";

// Skill pill color variants - coherent with app styling
export const skillColors = [
  { bg: "bg-blue-50", text: "text-blue-700", border: "border-blue-200" },
  { bg: "bg-green-50", text: "text-green-700", border: "border-green-200" },
  { bg: "bg-purple-50", text: "text-purple-700", border: "border-purple-200" },
  { bg: "bg-pink-50", text: "text-pink-700", border: "border-pink-200" },
  { bg: "bg-indigo-50", text: "text-indigo-700", border: "border-indigo-200" },
  { bg: "bg-teal-50", text: "text-teal-700", border: "border-teal-200" },
];

// Get a consistent color based on skill name (deterministic)
export const getSkillColor = (skillName: string) => {
  const hash = skillName.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return skillColors[hash % skillColors.length];
};

// Check if deadline has passed
const isDeadlinePassed = (deadline: string | undefined) => {
  const deadlineDate = parseApiDate(deadline);
  if (!deadlineDate) return false;
  const now = new Date();
  return deadlineDate < now;
};

// Format deadline with urgency indicator
const formatDeadline = (deadline: string | undefined) => {
  const t = useTranslations('marketPlace');
  const deadlineDate = parseApiDate(deadline);
  if (!deadlineDate) return null;

  const now = new Date();
  const diffTime = deadlineDate.getTime() - now.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  const formattedDate = deadlineDate.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
  
  if (diffDays < 0) {
    return { text: `${t('closed')} ${formattedDate}`, isUrgent: false, isPast: true };
  } else if (diffDays <= 3) {
    return { text: `${diffDays} ${t('daysLeft')}`, isUrgent: true, isPast: false };
  } else if (diffDays <= 7) {
    return { text: `${diffDays} ${t('daysLeft')}`, isUrgent: true, isPast: false };
  }
  return { text: formattedDate, isUrgent: false, isPast: false };
};

export interface JobCardData {
  id: number;
  employment_type: string;
  title: string;
  opportunity_skills: IJobSkill[];
  company_name: string;
  budget_currency: string;
  budget_min: number;
  budget_max: number;
  jobSubtitle?: string;
  is_budget_negotiable?: boolean;
  applications_count: number;
  average_salary: number;
  city: string;
  country: string;
  created_at: string;
  role: string;
  level: string;
  salary: string;
  image: string;
  description: string;
  requirements: string[];
  responsibilities?: string;
  category: any;
  start_date: string;
  duration_weeks: number;
  application_deadline?: string;
  closed_at?: string;
  user?: {
    id?: string;
    username?: string;
    full_name?: string;
    official_name?: string;
    profile_picture?: string;
    banner_image_url?: string;
    profile_image_url?: string;
    short_bio?: string;
  };
  specifications?: string[];
  qualifications?: string | TrustedHTML;
  is_budget_tax_inclusive?: boolean;
  budget_frequency?: "DAILY" | "WEEKLY" | "MONTHLY" | "CUSTOM" | string;
  custom_budget_frequency?: string;
  application_external_link?: string;
  company_logo?: any
}

export interface IJobSkill {
  skill_name: string;
}
export interface ICategory {
  category_name: string;
}

interface JobCardProps {
  job: JobCardData;
  onClick: () => void;
  onShowJobDetails?: () => void;
  role: "CLIENT" | "CREATIVE_ARTIST" | "CREATIVE_HUB" | null;
  hasShowJobDetails?: boolean;
}

export default function JobCard({
  job,
  onClick,
  onShowJobDetails,
  role,
  hasShowJobDetails,
}: JobCardProps) {
  const { startDate, endDate } = calculateJobDurationDates(
    job?.start_date,
    job?.duration_weeks
  );
  const t = useTranslations('marketPlace');
  const employmentTypeLabel =
    job?.employment_type === "VOLUNTEER_UNPAID"
      ? "Internship"
      : enumToCamelCase(job?.employment_type);
  const dateRange =
    startDate && endDate ? `${startDate} - ${endDate}` : "Dates not specified";

  return (
    <div
      className="bg-[#ffecdc] rounded-lg p-6 shadow-sm transition-shadow cursor-pointer overflow-hidden flex flex-col"
      onClick={() => {
        // If onShowJobDetails is provided, open modal; otherwise use onClick
        if (onShowJobDetails) {
          onShowJobDetails();
        } else {
          onClick();
        }
      }}
    >
      {/* Header with job type and date */}
      <div className="px-4">
        <div className="flex justify-between items-start mb-2">
          <span className="text-primary font-semibold text-sm">
            {employmentTypeLabel}
          </span>
          {/* <span className="text-gray-400 text-xs">{dateRange}</span> */}
        </div>
      </div>

      {/* Main content */}
      <div className="px-4 py-2 flex-grow flex flex-col">
        {/* Job title */}
        <h1 className="font-semibold text-gray-900 text-[17px] mb-3 group-hover:text-[#fff0f4] transition line-clamp-2" style={{ fontFamily: 'var(--font-body)' }}>
          {job?.title}
        </h1>

        {/* Description - may contain HTML from API */}
        <div
          className="mb-4 text-black-600 text-[14px] line-clamp-3 [&_p]:my-0.5 [&_ul]:my-0.5 font-glancyr"
          dangerouslySetInnerHTML={{ __html: job?.jobSubtitle ?? "" }}
        />

        {/* Company info with avatar */}
        <div className="flex items-center gap-3 mb-4 pb-4">
          <div className="w-10 h-10 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
            <span className="text-gray-600 text-xs font-bold">
              {job?.company_name?.charAt(0)?.toUpperCase() }
            </span>
          </div>
          <div className="flex-grow">
            <div className="font-medium text-gray-900 text-sm">
              {job?.company_name ? job?.company_name : 'Murika'}
            </div>
            <div className="text-gray-500 text-xs">
              {job?.applications_count === 1
                ? t('onePersonInterested')
                : t('peopleInterested', { count: job?.applications_count ?? 0 })}
            </div>
          </div>
        </div>

        {/* Apply button */}
          {!isDeadlinePassed(job?.application_deadline || job?.closed_at) && <button
            onClick={(e) => {
              e.stopPropagation();
              onClick();
            }}
            className="cursor-pointer w-fit py-2 px-4 bg-[#d81440] text-white rounded-lg hover:bg-[#d81440] transition text-sm mb-4"
          >
            { role === "CLIENT" ? t('viewApplicants') : t('apply')}
          </button>}
          {hasShowJobDetails && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onShowJobDetails?.();
              }}
              className="w-fit py-2 px-4 bg-[#fff0f4] text-white rounded-lg hover:bg-[#d81440] transition text-sm mb-4"
            >
              {t('viewJobDetails')}
            </button>
          )}

        {/* Job stats */}
        <div className="flex items-center gap-4 mb-4 pb-4 w-full flex-wrap">
          {/* Application Deadline with indicator */}
          {(job?.application_deadline || job?.closed_at) && (() => {
            const deadline = formatDeadline(job?.application_deadline || job?.closed_at);
            if (!deadline) return null;
            return (
              <div className={`flex items-center gap-1.5 min-w-0 ${
                deadline.isPast ? 'text-gray-400' : deadline.isUrgent ? 'text-red-500' : 'text-gray-600'
              }`}>
                <CalendarClock className="w-4 h-4 shrink-0" />
                <span className={`text-[14px] font-medium ${
                  deadline.isPast ? 'line-through' : ''
                }`}>
                  {deadline.isPast ? t('deadline') + ': ' : deadline.isUrgent ? t('deadline') + ': ' : t('deadline') + ': '}
                  {deadline.text}
                </span>
              </div>
            );
          })()}

          <div className="flex items-center gap-1.5 min-w-0">
            <Wallet className="w-4 h-4 text-gray-400 shrink-0" />
            <span className="text-gray-600 text-[14px] font-medium">
              {formatBudgetRange(
                job?.budget_currency || "RWF",
                job?.budget_min || 0,
                job?.budget_max
              )}
            </span>
          </div>
        </div>

        {/* Skills tags */}
        <div className="flex flex-wrap gap-1.5">
          {job?.opportunity_skills?.slice(0, 3).map((skill: IJobSkill) => {
            const colors = getSkillColor(skill.skill_name || '');
            return (
              <span
                key={skill.skill_name || `${skill.skill_name || Math.random()}`}
                className={`whitespace-nowrap rounded-full border text-[10px] uppercase tracking-wider font-bold px-2 py-0.5 ${colors.bg} ${colors.text} ${colors.border}`}
              >
                {skill?.skill_name}
              </span>
            );
          })}
          {job?.opportunity_skills && job.opportunity_skills.length > 3 && (
            <span className="text-[10px] text-gray-400 font-bold self-center">
              +{job.opportunity_skills.length - 3}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
