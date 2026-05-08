'use client';

import React, { useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { fetchOpportunities, fetchMyCreatedOpportunities, EStatus } from '@/services/opportunity';
import { JobCardData } from '@/components/ui/job-card';
import { FeaturedJobCard } from '@/components/ui/FeaturedJobCard';
import JobViewEditModal from '@/components/JobViewEditModal';
import OpportunityApplicantsModal from '@/components/profile/OpportunityApplicantsModal';
import Loading from '@/components/Loading';
import { useLocaleRouter } from '@/hooks/useLocaleRouter';

interface FeaturedJobsTabProps {
  userType: string;
  profileType: string | null;
  activeTab: string;
  computedSkills: string[];
}

const FeaturedJobsTab: React.FC<FeaturedJobsTabProps> = ({
  userType,
  profileType,
  activeTab,
  computedSkills,
}) => {
  const router = useLocaleRouter();
  const queryClient = useQueryClient();
  const t = useTranslations('profile');

  const [currentPage, setCurrentPage] = useState(1);
  const [selectedStatus, setSelectedStatus] = useState<EStatus | undefined>(undefined);
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);
  const [selectedApplicantsJob, setSelectedApplicantsJob] = useState<JobCardData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isApplicantsModalOpen, setIsApplicantsModalOpen] = useState(false);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const limit = rowsPerPage;

  const isClient = userType === 'CLIENT' || profileType === 'client-user';
  const isCreativeArtist =
    userType === 'CREATIVE_ARTIST' || profileType === 'creative-artist' || profileType === 'CREATIVE_ARTIST';
  const isCreativeHub =
    userType === 'CREATIVE_HUB' || profileType === 'creative-hub' || profileType === 'CREATIVE_HUB';
  const canApplyToJobs = isCreativeArtist || isCreativeHub;
  const cardRole = isClient ? 'CLIENT' : isCreativeHub ? 'CREATIVE_HUB' : 'CREATIVE_ARTIST';

  const {
    data: clientJobsData,
    isLoading: isLoadingClientJobs,
    error: clientJobsError,
  } = useQuery({
    queryKey: ['myCreatedOpportunities', currentPage, selectedStatus, limit],
    queryFn: async () => {
      return await fetchMyCreatedOpportunities(currentPage, limit, selectedStatus);
    },
    enabled: isClient && activeTab === 'featured-jobs',
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });

  const {
    data: artistJobsData,
    isLoading: isLoadingArtistJobs,
    error: artistJobsError,
  } = useQuery({
    queryKey: ['publishedOpportunities', currentPage, computedSkills, limit],
    queryFn: async () => {
      const skillsString = computedSkills.length > 0 ? computedSkills.join(',') : undefined;
      return await fetchOpportunities({
        status: EStatus.PUBLISHED,
        page: currentPage,
        limit: limit,
        skills: skillsString,
      });
    },
    enabled: !isClient && activeTab === 'featured-jobs',
    staleTime: 1000 * 60 * 2,
    retry: 1,
  });

  const jobsData = isClient ? clientJobsData : artistJobsData;
  const isLoading = isClient ? isLoadingClientJobs : isLoadingArtistJobs;
  const error = isClient ? clientJobsError : artistJobsError;

  const jobs = jobsData?.data || [];
  const totalPages = jobsData?.totalPages || 1;

  const handleJobSelect = (job: JobCardData) => {
    setSelectedJobId(job.id.toString());
    setIsModalOpen(true);
  };

  const handleShowCandidates = (job: JobCardData) => {
    setSelectedApplicantsJob(job);
    setIsApplicantsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedJobId(null);
  };

  const handleJobUpdate = () => {
    if (isClient) {
      queryClient.invalidateQueries({ queryKey: ['myCreatedOpportunities'] });
    } else {
      queryClient.invalidateQueries({ queryKey: ['publishedOpportunities'] });
    }
  };

  const handleApply = (job: JobCardData) => {
    router.push(`/jobs-and-opportunities/apply-job?jobId=${job.id}`);
  };

  if (isLoading) {
    return <Loading message={t('loadingJobs')} />;
  }

  if (error) {
    return (
      <div className="text-center py-8">
        <p className="text-red-600 mb-4">{t('failedToLoadJobs')}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {isClient && (
        <div className="flex items-center justify-between gap-2 mb-6 flex-wrap">
          <div className="flex gap-2 flex-wrap">
          <button
            onClick={() => setSelectedStatus(undefined)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${!selectedStatus ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
          >
            {t('all')}
          </button>
          {(['DRAFT', 'PUBLISHED', 'CLOSED', 'REMOVED'] as EStatus[]).map((status) => (
            <button
              key={status}
              onClick={() => setSelectedStatus(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${selectedStatus === status ? 'bg-primary text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
            >
              {status}
            </button>
          ))}
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-gray-600">
            Rows per page
            <select
              value={rowsPerPage}
              onChange={(event) => {
                setRowsPerPage(Number(event.target.value));
                setCurrentPage(1);
              }}
              className="rounded-lg border border-gray-300 px-2 py-1 text-xs text-gray-700"
            >
              <option value={5}>5</option>
              <option value={10}>10</option>
              <option value={20}>20</option>
            </select>
          </label>
        </div>
      )}

      {jobs.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 px-4">
          <div className="text-center max-w-md">
            <svg className="w-16 h-16 text-gray-400 mx-auto mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            <p className="text-lg font-semibold text-gray-900 mb-2">{t('noJobsAvailable')}</p>
            <p className="text-sm text-gray-600">
              {isClient
                ? selectedStatus
                  ? t('noJobsWithStatus', { status: selectedStatus })
                  : t('noJobsCreated')
                : t('noFeaturedJobs')}
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1  gap-4">
            {jobs.map((job: JobCardData) => (
              <FeaturedJobCard
                key={job.id}
                job={job}
                role={cardRole}
                onViewCandidates={
                  isClient ? () => handleShowCandidates(job) : undefined
                }
                onApply={!isClient && canApplyToJobs ? () => handleApply(job) : undefined}
                onShowDetails={isClient ? () => handleJobSelect(job) : undefined}
              />
            ))}
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-4 mt-6">
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={currentPage === 1}
                className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                {t('previous')}
              </button>
              <span className="px-4 py-2 text-sm text-gray-600">
                {t('page')} {currentPage} {t('of')} {totalPages}
              </span>
              <button
                onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
                disabled={currentPage === totalPages}
                className="px-4 py-2 border border-gray-300 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50"
              >
                {t('next')}
              </button>
            </div>
          )}

          {isClient && (
            <JobViewEditModal
              jobId={selectedJobId}
              isOpen={isModalOpen}
              onClose={handleModalClose}
              onUpdate={handleJobUpdate}
            />
          )}
          {isClient && (
            <OpportunityApplicantsModal
              isOpen={isApplicantsModalOpen}
              onClose={() => {
                setIsApplicantsModalOpen(false);
                setSelectedApplicantsJob(null);
              }}
              opportunityId={selectedApplicantsJob?.id ? String(selectedApplicantsJob.id) : null}
              opportunityTitle={selectedApplicantsJob?.title}
            />
          )}
        </>
      )}
    </div>
  );
};

export default FeaturedJobsTab;
