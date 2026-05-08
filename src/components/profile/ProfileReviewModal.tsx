'use client';

import React, { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2 } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import {
  submitProfileReview,
  deleteProfileReview,
  getProfileReviews,
  getProfileRatingSummary,
  Review,
} from '@/services/profile-reviews';
import { BaseTextArea } from '../ProfileSteps/FormComponents';

interface ProfileReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  creativeId: string;
  creativeUsername?: string;
}

export const ProfileReviewModal: React.FC<ProfileReviewModalProps> = ({
  isOpen,
  onClose,
  creativeId,
  creativeUsername = 'Creative',
}) => {
  const [rating, setRating] = useState<number>(0);
  const [reviewText, setReviewText] = useState<string>('');
  const [hoverRating, setHoverRating] = useState<number>(0);
  const [reviewError, setReviewError] = useState<string>('');
  const queryClient = useQueryClient();

  const { data: reviewsData } = useQuery({
    queryKey: ['profile-reviews', creativeId],
    queryFn: () => getProfileReviews(creativeId, 1, 50),
    enabled: isOpen,
  });

  const { data: ratingSummary } = useQuery({
    queryKey: ['profile-rating-summary', creativeId],
    queryFn: () => getProfileRatingSummary(creativeId),
    enabled: isOpen,
  });

  useEffect(() => {
    if (reviewsData?.data?.length) {
      const myReview = reviewsData.data[0];
      setRating(myReview.rating_value);
      setReviewText(myReview.review_text);
    } else {
      setRating(0);
      setReviewText('');
    }
  }, [reviewsData]);

  const submitMutation = useMutation({
    mutationFn: () =>
      submitProfileReview(creativeId, {
        rating_value: rating,
        review_text: reviewText,
      }),
    onSuccess: () => {
      setReviewError('');
      queryClient.invalidateQueries({ queryKey: ['profile-reviews', creativeId] });
      queryClient.invalidateQueries({ queryKey: ['profile-rating-summary', creativeId] });
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || 'Failed to submit review';
      setReviewError(message);
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteProfileReview(creativeId),
    onSuccess: () => {
      setReviewError('');
      queryClient.invalidateQueries({ queryKey: ['profile-reviews', creativeId] });
      queryClient.invalidateQueries({ queryKey: ['profile-rating-summary', creativeId] });
      setRating(0);
      setReviewText('');
    },
    onError: (error: any) => {
      const message = error?.response?.data?.message || error?.message || 'Failed to delete review';
      setReviewError(message);
    },
  });

  const handleSubmitReview = async () => {
    if (rating === 0 || !reviewText.trim()) return;
    try {
      await submitMutation.mutateAsync();
    } catch {
      // handled in onError
    }
  };

  const handleDeleteReview = async () => {
    if (window.confirm('Are you sure you want to delete your review?')) {
      try {
        await deleteMutation.mutateAsync();
      } catch {
        // handled in onError
      }
    }
  };

  const hasExistingReview = rating > 0 && reviewText.trim().length > 0;
  const isPending = submitMutation.isPending || deleteMutation.isPending;
  const averageRating = Number.isFinite(ratingSummary?.average_rating) ? Number(ratingSummary?.average_rating) : 0;
  const totalReviews = Number.isFinite(ratingSummary?.total_reviews) ? Number(ratingSummary?.total_reviews) : 0;
  const displayRating = hoverRating || rating;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl">
      <div>
        <div className="flex items-center justify-between px-4 pt-4">
          <h3 className="text-base font-medium tracking-tight text-text-black">Review this profile</h3>
        </div>

        <div className="px-4 py-3">
          <p className="text-xs text-secondary mb-3 leading-relaxed">
            Share your experience working with <span className="font-medium text-text-black">{creativeUsername}</span>
          </p>

          {reviewError && (
            <div className="mb-4 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-primary">
              {reviewError}
            </div>
          )}

          <div className="mb-3">
            <label className="block text-[10px] font-medium text-secondary uppercase tracking-widest mb-2">Your rating</label>
            <div className="flex gap-1.5">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => {
                    setRating(star);
                    if (reviewError) setReviewError('');
                  }}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="text-2xl leading-none transition-transform hover:scale-105 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:ring-offset-2 focus-visible:ring-offset-white rounded-sm"
                  style={{ color: star <= displayRating ? '#fed41e' : '#E5E7EB' }}
                >
                  ★
                </button>
              ))}
            </div>
          </div>

          <div className="mb-3">
            <label className="block text-[10px] font-medium text-secondary uppercase tracking-widest mb-2">Your review</label>
            <BaseTextArea
              value={reviewText}
              onChange={(e) => {
                setReviewText(e.target.value);
                if (reviewError) setReviewError('');
              }}
              placeholder="Share details about your experience, communication, quality of work..."
              maxLength={500}
              rows={3}
            />
            <div className="mt-1 text-[10px] text-secondary/60 text-right">{reviewText.length}/500</div>
          </div>

          <div className="flex gap-2 mb-4">
            <button
              onClick={handleSubmitReview}
              disabled={isPending || rating === 0 || !reviewText.trim()}
              className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-white bg-primary hover:bg-primary/90 active:scale-[0.98] rounded-lg transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:scale-100"
            >
              {isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {hasExistingReview ? 'Updating...' : 'Submitting...'}
                </>
              ) : hasExistingReview ? (
                'Update review'
              ) : (
                'Submit review'
              )}
            </button>
            {hasExistingReview && (
              <button
                onClick={handleDeleteReview}
                disabled={isPending}
                className="px-3 py-2 text-xs font-medium text-primary hover:bg-primary/5 border border-border-gray/50 rounded-lg transition-colors disabled:opacity-50"
              >
                {deleteMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Delete'}
              </button>
            )}
          </div>

          {ratingSummary && (
            <div className="pt-3 mt-0">
              <h4 className="text-[10px] sm:text-xs font-semibold tracking-[0.14em] uppercase text-[#a7a39c] mb-3">
                Rating Summary
              </h4>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
                <div className="rounded-2xl p-3 bg-[#f3eaee]">
                  <p className="text-sm mb-1 text-primary">Average rating</p>
                  <p className="text-2xl sm:text-3xl font-semibold leading-none tracking-tight text-primary">{averageRating.toFixed(1)}</p>
                  <div className="flex gap-0.5 mt-2">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <span
                        key={s}
                        className="text-base sm:text-lg leading-none"
                        style={{ color: s <= Math.round(averageRating) ? '#fed41e' : '#e9d97f' }}
                      >
                        ★
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl p-3 bg-[#e9e4f3]">
                  <p className="text-sm mb-1 text-murika-purple">Total reviews</p>
                  <p className="text-2xl sm:text-3xl font-semibold leading-none tracking-tight text-murika-purple">{totalReviews}</p>
                  <p className="text-xs mt-2 leading-tight text-murika-purple/80">from verified clients</p>
                </div>
              </div>

              <h5 className="text-[10px] sm:text-xs font-semibold tracking-[0.14em] uppercase text-[#a7a39c] mb-3">
                Breakdown
              </h5>

              <div className="space-y-2">
                {[5, 4, 3, 2, 1].map((star) => {
                  const count = ratingSummary.rating_distribution?.[star as keyof typeof ratingSummary.rating_distribution] ?? 0;
                  const pct = totalReviews > 0 ? (count / totalReviews) * 100 : 0;

                  return (
                    <div key={star} className="flex items-center gap-2">
                      <span className="text-xl sm:text-2xl text-primary flex items-center gap-0.5 w-8 sm:w-10 shrink-0 leading-none">
                        {star}
                        <span className="text-lg sm:text-xl" style={{ color: '#fed41e' }}>★</span>
                      </span>

                      <div className="flex-1 h-2 rounded-full overflow-hidden bg-[#e7d8de]">
                        <div
                          className="h-full rounded-full transition-all duration-500"
                          style={{ width: `${pct}%`, backgroundColor: '#f71849' }}
                        />
                      </div>

                      <span className="text-lg sm:text-xl text-[#a7a39c] w-6 sm:w-8 text-right shrink-0 leading-none">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {reviewsData?.data?.length ? (
            <div className="mt-3 pt-3">
              <h4 className="text-xs font-medium text-text-black mb-2 flex items-baseline gap-1.5">
                All reviews
                <span className="text-[10px] font-normal text-secondary">({reviewsData.data.length})</span>
              </h4>
              <div className="space-y-2 max-h-28 overflow-y-auto pr-1" style={{ scrollbarWidth: 'thin' }}>
                {reviewsData.data.map((review: Review) => (
                  <div key={review.id} className="p-2.5 bg-light-gray/60 rounded-lg border border-border-gray/40">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-xs font-medium text-text-black">{review.user?.username || 'Anonymous'}</p>
                      <span className="text-[10px] text-secondary/70">{new Date(review.created_at).toLocaleDateString()}</span>
                    </div>
                    <div className="flex gap-0.5 mb-1">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <span key={s} className="text-[10px]" style={{ color: s <= review.rating_value ? '#fed41e' : '#E5E7EB' }}>
                          ★
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-secondary line-clamp-2 leading-relaxed">{review.review_text}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
};
