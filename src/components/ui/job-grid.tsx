'use client';
import React, { useEffect, useState } from 'react';
import Masonry from 'react-masonry-css';
import JobCard, { JobCardData } from './job-card';
import { useLocaleRouter } from '@/hooks/useLocaleRouter';
import { useLocale } from 'next-intl';
import { parseApiDate } from '@/lib/utils';

interface JobGridProps {
  jobs: JobCardData[];
  onJobSelect: (
    job: JobCardData,
    role: 'CLIENT' | 'CREATIVE_ARTIST' | 'CREATIVE_HUB' | null
  ) => void;
  role: 'CLIENT' | 'CREATIVE_ARTIST' | 'CREATIVE_HUB' | null;
}

const breakpointCols = { default: 3, 1100: 2, 700: 1 };

export default function JobGrid({ jobs, onJobSelect, role }: JobGridProps) {
  const router = useLocaleRouter();
  const locale = useLocale();
  const [mounted, setMounted] = useState(false);
  const sortedJobs = [...(jobs ?? [])].sort((a, b) => {
    const firstCreatedAt = parseApiDate(a?.created_at)?.getTime() ?? 0;
    const secondCreatedAt = parseApiDate(b?.created_at)?.getTime() ?? 0;

    return secondCreatedAt - firstCreatedAt;
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleShowJobDetails = (job: JobCardData) => {
    router.push(`/jobs-and-opportunities/apply/${job.id}`);
  };

  if (!mounted) {
    return (

      <div className="relative z-10 py-4 mx-auto max-w-7xl w-full">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
          {sortedJobs.map(job => (
            <JobCard
              role={role}
              key={job.id}
              job={job}
              onClick={() => onJobSelect(job, role)}
              onShowJobDetails={() => handleShowJobDetails(job)}
            />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative z-10 py-4 mx-auto max-w-7xl w-full">
      <Masonry
        breakpointCols={breakpointCols}
        className="flex gap-0 w-auto"
        columnClassName="bg-clip-padding border-l border-primary pl-4 ml-4 first:border-l-0 first:pl-0 first:ml-0"
      >
        {sortedJobs.map(job => (
          <div key={job.id} className="mb-6">
            <JobCard
              role={role}
              job={job}
              onClick={() => onJobSelect(job, role)}
              onShowJobDetails={() => handleShowJobDetails(job)}
            />
          </div>
        ))}
      </Masonry>
    </div>
  );
}
