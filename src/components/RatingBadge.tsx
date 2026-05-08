'use client';

import React from 'react';
import { Award, TrendingUp, Star } from 'lucide-react';

export type BadgeType = 'top_rated' | 'top_rated_plus' | 'uprising_talent' | null;

interface RatingBadgeProps {
  badge?: BadgeType;
  className?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const badgeConfig = {
  top_rated: {
    label: 'Top Rated',
    icon: Star,
    bgColor: 'bg-yellow-50',
    borderColor: 'border-yellow-300',
    textColor: 'text-yellow-700',
    iconColor: 'text-yellow-500',
    gradient: 'from-yellow-500 to-amber-500',
  },
  top_rated_plus: {
    label: 'Top Rated Plus',
    icon: Award,
    bgColor: 'bg-amber-50',
    borderColor: 'border-amber-300',
    textColor: 'text-amber-700',
    iconColor: 'text-amber-600',
    gradient: 'from-amber-500 to-orange-500',
  },
  uprising_talent: {
    label: 'Uprising Talent',
    icon: TrendingUp,
    bgColor: 'bg-emerald-50',
    borderColor: 'border-emerald-300',
    textColor: 'text-emerald-700',
    iconColor: 'text-emerald-500',
    gradient: 'from-emerald-500 to-teal-500',
  },
};

const sizeConfig = {
  sm: { icon: 'w-4 h-4', text: 'text-xs', padding: 'px-2 py-1' },
  md: { icon: 'w-5 h-5', text: 'text-sm', padding: 'px-3 py-1.5' },
  lg: { icon: 'w-6 h-6', text: 'text-base', padding: 'px-4 py-2' },
};

export const RatingBadge: React.FC<RatingBadgeProps> = ({
  badge,
  className = '',
  showLabel = true,
  size = 'md',
}) => {
  if (!badge) return null;

  const config = badgeConfig[badge];
  const sizeConfig_ = sizeConfig[size];
  const Icon = config.icon;

  return (
    <div
      className={`
        inline-flex items-center gap-1.5 
        ${sizeConfig_.padding}
        ${config.bgColor} 
        border ${config.borderColor}
        rounded-full
        ${className}
      `}
      title={config.label}
    >
      <Icon className={`${sizeConfig_.icon} ${config.iconColor}`} />
      {showLabel && <span className={`${sizeConfig_.text} font-semibold ${config.textColor}`}>{config.label}</span>}
    </div>
  );
};

interface RatingStarsProps {
  rating: number;
  maxRating?: number;
  size?: 'sm' | 'md' | 'lg';
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
  className?: string;
}

const staySizeConfig = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
};

export const RatingStars: React.FC<RatingStarsProps> = ({
  rating,
  maxRating = 5,
  size = 'md',
  interactive = false,
  onRatingChange,
  className = '',
}) => {
  const [hoverRating, setHoverRating] = React.useState<number | null>(null);
  const displayRating = hoverRating ?? rating;
  const sizeClass = staySizeConfig[size];

  const handleStarClick = (value: number) => {
    if (interactive && onRatingChange) {
      onRatingChange(value);
      setHoverRating(null);
    }
  };

  return (
    <div className={`flex gap-1 ${className}`}>
      {Array.from({ length: maxRating }, (_, i) => i + 1).map((star) => (
        <button
          key={star}
          onClick={() => handleStarClick(star)}
          onMouseEnter={() => interactive && setHoverRating(star)}
          onMouseLeave={() => interactive && setHoverRating(null)}
          className={`
            transition-all duration-150
            ${interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default'}
          `}
          disabled={!interactive}
          type="button"
        >
          <Star
            className={`
              ${sizeClass}
              ${star <= displayRating
                ? 'fill-yellow-400 text-yellow-400'
                : 'text-gray-300'
              }
              transition-all duration-150
            `}
          />
        </button>
      ))}
    </div>
  );
};

interface RatingDisplayProps {
  averageRating?: number;
  totalRatings?: number;
  badge?: BadgeType;
  className?: string;
}

export const RatingDisplay: React.FC<RatingDisplayProps> = ({
  averageRating,
  totalRatings = 0,
  badge,
  className = '',
}) => {
  const safeAverageRating = Number.isFinite(averageRating) ? averageRating : 0

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="flex items-center gap-1.5">
        <RatingStars rating={Math.round(safeAverageRating!)} size="sm" />
        <span className="text-sm font-semibold text-gray-700">
          {safeAverageRating?.toFixed(1)}
        </span>
        <span className="text-xs text-gray-600">
          ({totalRatings})
        </span>
      </div>
      {badge && <RatingBadge badge={badge} size="sm" />}
    </div>
  );
};

interface RatingDistributionProps {
  distribution?: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  className?: string;
}

export const RatingDistribution: React.FC<RatingDistributionProps> = ({
  distribution,
  className = '',
}) => {
  const safeDistribution = distribution ?? { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const total = Object.values(safeDistribution).reduce((a, b) => a + b, 0);

  return (
    <div className={`space-y-2 ${className}`}>
      {[5, 4, 3, 2, 1].map((star) => {
        const count = safeDistribution[star as keyof typeof safeDistribution] ?? 0;
        const percentage = total > 0 ? (count / total) * 100 : 0;

        return (
          <div key={star} className="flex items-center gap-2">
            <span className="text-sm font-medium text-gray-600 w-8">{star}★</span>
            <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full transition-all duration-300"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <span className="text-xs text-gray-600 w-8 text-right">{count}</span>
          </div>
        );
      })}
    </div>
  );
};
