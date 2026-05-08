'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { MessageSquare } from 'lucide-react';
import { RatingDisplay } from '@/components/RatingBadge';
import { getProfileRatingSummary } from '@/services/profile-reviews';
import { Skeleton } from '@/components/ui/skeleton';

interface ProfileRatingDisplayProps {
  creativeId: string;
  onReviewClick?: () => void;
  className?: string;
  compact?: boolean;
}

export const ProfileRatingDisplay: React.FC<ProfileRatingDisplayProps> = ({
  creativeId,
  onReviewClick,
  className = '',
  compact = false,
}) => {
  const { data: ratingSummary, isLoading } = useQuery({
    queryKey: ['profile-rating-summary', creativeId],
    queryFn: () => getProfileRatingSummary(creativeId),
  });

  if (isLoading) {
    return <Skeleton className={`h-8 w-32 ${className}`} />;
  }

  if (!ratingSummary || ratingSummary.total_reviews === 0) {
    return (
      <div className={`flex flex-col items-start gap-2 ${className}`}>
        <div className="flex items-center gap-3">
          <Skeleton className="h-5 w-24" />
        </div>
        {onReviewClick && (
          <button
            onClick={onReviewClick}
            className="inline-flex items-center gap-1.5 py-1.5 text-sm font-medium text-primary hover:bg-primary/5 rounded-lg transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            Leave Review
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`flex flex-col items-start gap-2 ${className}`}>
      <RatingDisplay
        averageRating={ratingSummary.average_rating}
        totalRatings={ratingSummary.total_reviews}
        badge={ratingSummary.badge || undefined}
      />
      {onReviewClick && (
        <button
          onClick={onReviewClick}
          className="inline-flex items-center gap-1.5 py-1.5 text-sm font-medium text-primary hover:bg-primary/5 rounded-lg transition-colors"
        >
          <MessageSquare className="w-4 h-4" />
          Leave Review
        </button>
      )}
    </div>
  );
};
