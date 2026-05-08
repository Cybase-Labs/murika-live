'use client';

import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { MessageSquare, Star } from 'lucide-react';
import { RatingDisplay, RatingBadge } from '@/components/RatingBadge';
import { getPortfolioItemRatingSummary } from '@/services/portfolio-ratings';
import { Skeleton } from '@/components/ui/skeleton';

interface PortfolioItemRatingDisplayProps {
  itemId: string;
  onRateClick?: () => void;
  onFeedbackClick?: () => void;
  className?: string;
  compact?: boolean;
}

export const PortfolioItemRatingDisplay: React.FC<PortfolioItemRatingDisplayProps> = ({
  itemId,
  onRateClick,
  onFeedbackClick,
  className = '',
  compact = false,
}) => {
  const { data: ratingSummary, isLoading } = useQuery({
    queryKey: ['portfolio-item-rating-summary', itemId],
    queryFn: () => getPortfolioItemRatingSummary(itemId),
  });

  if (isLoading) {
    return <Skeleton className={`h-8 w-32 ${className}`} />;
  }

  if (!ratingSummary || ratingSummary.total_ratings === 0) {
    return (
      <div className={`flex gap-2 ${className}`}>
        {onRateClick && (
          <button
            onClick={onRateClick}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <Star className="w-4 h-4" />
            Rate
          </button>
        )}
        {onFeedbackClick && (
          <button
            onClick={onFeedbackClick}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/5 rounded-lg transition-colors"
          >
            <MessageSquare className="w-4 h-4" />
            Feedback
          </button>
        )}
      </div>
    );
  }

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <RatingDisplay
        averageRating={ratingSummary.average_rating}
        totalRatings={ratingSummary.total_ratings}
      />
    </div>
  );
};
