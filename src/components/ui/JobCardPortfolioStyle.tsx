"use client"

import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { JobCardData } from './job-card';
import { calculateJobDurationDates, enumToCamelCase, formatBudgetRange } from '@/lib/utils/index';
import { Wallet, Briefcase } from 'lucide-react';
import ImagePlaceholder from '@/components/ImagePlaceholder';

interface JobCardPortfolioStyleProps {
  job: JobCardData;
  onClick: () => void;
  isTallItem?: boolean;
}

export default function JobCardPortfolioStyle({ job, onClick, isTallItem = false }: JobCardPortfolioStyleProps) {
  const t = useTranslations('marketPlace');
  const { startDate, endDate } = calculateJobDurationDates(job?.start_date, job?.duration_weeks);
  const dateRange = startDate && endDate ? `${startDate} - ${endDate}` : "Date not specified";
  
  // Get job image or use placeholder
  const jobImage = job.image || null;
  const count = job.applications_count ?? 0;
  const interestedText = count === 1 ? t('onePersonInterested') : t('peopleInterested', { count });

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative group cursor-pointer overflow-hidden border border-primary/30 bg-gray-900 text-left focus:outline-none focus:ring-2 focus:ring-primary ${
        isTallItem ? 'lg:row-span-2' : ''
      }`}
    >
      {/* Media Card */}
      <div className="relative w-full h-full bg-gray-200 min-h-[220px] sm:min-h-[260px] lg:min-h-[300px]">
        {jobImage ? (
          <Image
            src={jobImage}
            alt={job.title || 'Job posting'}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-105"
            unoptimized
            onError={(e) => {
              const img = e.target as HTMLImageElement;
              img.style.display = 'none';
            }}
          />
        ) : (
          <ImagePlaceholder className="w-full h-full" size="lg" />
        )}

        {/* Job Type Badge */}
        <div className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-1 text-white text-[10px] font-medium">
          <Briefcase className="w-3 h-3" />
          <span>{enumToCamelCase(job?.employment_type)}</span>
        </div>

        {/* Date Badge */}
        <div className="absolute top-2 right-2 rounded-full bg-black/60 px-2 py-1 text-white text-[10px] font-medium">
          {dateRange}
        </div>
      </div>

      {/* Job Info Overlay */}
      <div className="absolute inset-x-0 bottom-0 p-3 bg-gradient-to-t from-black/90 via-black/60 to-transparent">
        <div className="flex flex-col gap-2">
          {/* Job Title */}
          <h3 className="text-white text-sm sm:text-base font-semibold line-clamp-2 mb-1">
            {job.title}
          </h3>
          
          {/* Company Info */}
          <div className="flex items-center gap-2 mb-1">
            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center flex-shrink-0">
              <span className="text-white text-[10px] font-bold">
                {job?.company_name?.charAt(0)?.toUpperCase() || 'C'}
              </span>
            </div>
            <div className="text-white flex-1 min-w-0">
              <p className="text-xs font-medium truncate">
                {job.company_name || 'Company'}
              </p>
              <p className="text-[10px] opacity-90">
                {interestedText}
              </p>
            </div>
          </div>

          {/* Job Details */}
          <div className="flex items-center gap-2 text-[10px] text-white/90">
            <Wallet className="w-3 h-3 shrink-0" />
            <span className="truncate font-medium">
              {formatBudgetRange(job.budget_currency || 'RWF', job.budget_min || 0, job.budget_max)}
            </span>
          </div>

          {/* Skills Tags */}
          {job.opportunity_skills && job.opportunity_skills.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-1">
              {job.opportunity_skills.slice(0, 2).map((skill: any) => (
                <span
                  key={skill.id || skill.skill_name}
                  className="text-[10px] bg-white/20 text-white px-2 py-0.5 rounded-full border border-white/30"
                >
                  {skill.skill_name}
                </span>
              ))}
              {job.opportunity_skills.length > 2 && (
                <span className="text-[10px] text-white/80 px-2 py-0.5">
                  +{job.opportunity_skills.length - 2} more
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </button>
  );
}

