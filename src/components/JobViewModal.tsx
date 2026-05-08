'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { fetchOpportunityById } from '@/services/opportunity';
import { calculateJobDurationDates, enumToCamelCase, formatBudgetRange } from '@/lib/utils/index';
import { Wallet, Briefcase, MapPin, CalendarClock } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import Loading from '@/components/Loading';

interface JobViewModalProps {
  jobId: string | null;
  isOpen: boolean;
  onClose: () => void;
  locale: string;
}

export default function JobViewModal({ jobId, isOpen, onClose, locale }: JobViewModalProps) {
  const { data: jobData, isLoading } = useQuery({
    queryKey: ['opportunity', jobId],
    queryFn: () => fetchOpportunityById(jobId!),
    enabled: isOpen && !!jobId,
    staleTime: 1000 * 60 * 2,
  });

  const job = jobData?.data ?? jobData;

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/70 backdrop-blur-sm flex items-center justify-center z-[100] p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-20 rounded-full bg-white p-2 shadow-lg hover:bg-gray-100 transition-colors"
          aria-label="Close"
        >
          <svg className="w-5 h-5 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {isLoading ? (
          <div className="flex items-center justify-center min-h-[300px]">
            <Loading message="Loading job..." size="sm" />
          </div>
        ) : job ? (
          <>
            <div className="flex-1 overflow-y-auto">
              {job.image && (
                <div className="relative w-full h-48 bg-gray-100">
                  <Image
                    src={job.image}
                    alt={job.title}
                    fill
                    className="object-cover"
                    unoptimized
                    onError={(e) => {
                      const img = e.target as HTMLImageElement;
                      img.style.display = 'none';
                    }}
                  />
                </div>
              )}
              <div className="p-6">
                <div className="flex items-center gap-2 mb-3">
                  <span className="px-2 py-1 text-xs font-medium rounded-full bg-[#f71849]/10 text-[#f71849]">
                    {enumToCamelCase(job.employment_type || '')}
                  </span>
                  {job.category?.category_name && (
                    <span className="px-2 py-1 text-xs font-medium rounded-full bg-gray-100 text-gray-700">
                      {job.category.category_name}
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-bold uppercase tracking-widest text-gray-900 mb-2">{job.title}</h2>
                <div className="flex items-center gap-2 text-gray-600 mb-4">
                  <Briefcase className="w-4 h-4 flex-shrink-0" />
                  <span className="font-medium">{job.company_name || 'Company'}</span>
                </div>
                {job.description && (
                  <p className="text-sm text-gray-700 mb-4 line-clamp-6">
                    {typeof job.description === 'string'
                      ? job.description.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().substring(0, 800) + (job.description.length > 800 ? '...' : '')
                      : ''}
                  </p>
                )}
                <div className="flex flex-wrap gap-4 text-sm text-gray-600 mb-4">
                  {job.city || job.country ? (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-4 h-4" />
                      {[job.city, job.country].filter(Boolean).join(', ')}
                    </span>
                  ) : null}
                  {(job.start_date || job.duration_weeks) && (
                    <span className="flex items-center gap-1">
                      <CalendarClock className="w-4 h-4" />
                      {(() => {
                        const { startDate, endDate } = calculateJobDurationDates(job.start_date, job.duration_weeks);
                        return startDate && endDate ? `${startDate} - ${endDate}` : 'Date not specified';
                      })()}
                    </span>
                  )}
                  {(job.budget_min != null || job.budget_max != null) && (
                    <span className="flex items-center gap-1">
                      <Wallet className="w-4 h-4" />
                      {formatBudgetRange(job.budget_currency || 'RWF', job.budget_min || 0, job.budget_max)}
                    </span>
                  )}
                </div>
                {job.opportunity_skills?.length > 0 && (
                  <div className="flex flex-wrap gap-2 mb-4">
                    {job.opportunity_skills.slice(0, 5).map((s: any) => (
                      <span key={s.id || s.skill_name} className="px-2 py-1 text-xs bg-gray-100 rounded-full text-gray-700">
                        {s.skill_name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="p-4 border-t border-gray-200 bg-gray-50 flex gap-3">
              <Link
                href={`/${locale}/jobs-and-opportunities/apply/${job.id}`}
                className="flex-1 py-3 px-4 bg-primary text-white font-semibold rounded-xl hover:bg-[#e55511] transition-colors text-center"
              >
                View full details & apply
              </Link>
              <button
                type="button"
                onClick={onClose}
                className="py-3 px-4 border border-gray-300 text-gray-700 font-medium rounded-xl hover:bg-gray-100 transition-colors"
              >
                Close
              </button>
            </div>
          </>
        ) : (
          <div className="p-12 text-center text-gray-500">
            <p>Job not found or no longer available.</p>
            <button onClick={onClose} className="mt-4 text-[#FC6013] font-medium hover:underline">
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
