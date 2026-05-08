'use client';

import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import {
  createPortfolioItemRating,
  getPortfolioItemRatings,
  deletePortfolioItemRating,
  Rating,
} from '@/services/portfolio-ratings';

interface PortfolioItemRatingModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemId: string;
  itemTitle?: string;
}

export const PortfolioItemRatingModal: React.FC<PortfolioItemRatingModalProps> = ({
  isOpen,
  onClose,
  itemId,
  itemTitle = 'Portfolio Item',
}) => {
  const [rating, setRating] = useState<number>(0);
  const [hoverRating, setHoverRating] = useState<number>(0);
  const queryClient = useQueryClient();

  const { data: ratingsData } = useQuery({
    queryKey: ['portfolio-item-ratings', itemId],
    queryFn: () => getPortfolioItemRatings(itemId, 1, 50),
    enabled: isOpen,
  });

  const createMutation = useMutation({
    mutationFn: (ratingValue: number) =>
      createPortfolioItemRating(itemId, { rating_value: ratingValue }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio-item-ratings', itemId] });
      queryClient.invalidateQueries({ queryKey: ['portfolio-item-rating-summary', itemId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deletePortfolioItemRating(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio-item-ratings', itemId] });
      queryClient.invalidateQueries({ queryKey: ['portfolio-item-rating-summary', itemId] });
      setRating(0);
    },
  });

  const handleRateClick = async (ratingValue: number) => {
    setRating(ratingValue);
    await createMutation.mutateAsync(ratingValue);
  };

  const handleDeleteRating = async () => {
    if (window.confirm('Are you sure you want to remove your rating?')) {
      await deleteMutation.mutateAsync();
    }
  };

  const displayRating = hoverRating || rating;
  const ratingLabels: Record<number, string> = {
    1: 'Poor',
    2: 'Fair',
    3: 'Good',
    4: 'Great',
    5: 'Excellent',
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="md">
      <div className="font-sans">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pb-4">
          <h3 className="text-lg font-medium tracking-tight text-text-black">
            Rate this item
          </h3>
        </div>

        <div className="px-6 py-5">
          {/* Item title */}
          <p className="text-sm text-secondary mb-6 leading-relaxed line-clamp-2">
            {itemTitle}
          </p>

          {/* Star Rating */}
          <div className="mb-6">
            <label className="block text-xs font-medium text-secondary/70 uppercase tracking-widest mb-4">
              Your rating
            </label>

            {/* Stars */}
            <div className="flex items-center gap-1.5 mb-3">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => handleRateClick(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  disabled={createMutation.isPending}
                  className="text-[2.5rem] leading-none transition-transform hover:scale-110 focus:outline-none disabled:cursor-not-allowed"
                  style={{ color: star <= displayRating ? '#fed41e' : '#E5E7EB' }}
                >
                  ★
                </button>
              ))}
            </div>

            {/* Rating label */}
            <div className="h-5 mb-2">
              {displayRating > 0 && (
                <p className="text-sm font-medium" style={{ color: '#f71849' }}>
                  {ratingLabels[displayRating]}
                </p>
              )}
            </div>

            {/* Status messages */}
            {createMutation.isPending && (
              <p className="text-xs text-secondary flex items-center gap-1.5 mt-1">
                <Loader2 className="w-3 h-3 animate-spin text-primary" />
                Saving your rating…
              </p>
            )}
            {createMutation.isError && (
              <p className="text-xs text-primary mt-1">
                Something went wrong. Please try again.
              </p>
            )}
            {createMutation.isSuccess && rating > 0 && (
              <p className="text-xs mt-1" style={{ color: '#f71849' }}>
                Rating saved!
              </p>
            )}
          </div>

          {/* Remove Rating */}
          {rating > 0 && (
            <button
              onClick={handleDeleteRating}
              disabled={deleteMutation.isPending}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-primary hover:bg-primary/5 border border-primary/20 rounded-xl transition-colors disabled:opacity-50 mb-5"
            >
              {deleteMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Removing…
                </>
              ) : (
                'Remove rating'
              )}
            </button>
          )}

          {/* Ratings List */}
          {ratingsData && ratingsData.data.length > 0 && (
            <div className="pt-5">
              <h4 className="text-sm font-medium text-text-black mb-3 flex items-baseline gap-1.5">
                All ratings
                <span className="text-[10px] font-normal text-secondary">
                  ({ratingsData.data.length})
                </span>
              </h4>
              <div
                className="space-y-2 max-h-56 overflow-y-auto pr-1"
                style={{ scrollbarWidth: 'thin' }}
              >
                {ratingsData.data.map((ratingItem: Rating) => (
                  <div
                    key={ratingItem.id}
                    className="p-3.5 rounded-xl flex items-center justify-between gap-3"
                    style={{ background: '#fff5f7' }}
                  >
                    <div>
                      <p className="text-sm font-medium text-text-black">
                        {ratingItem.user?.username || 'Anonymous'}
                      </p>
                      <p className="text-xs mt-0.5" style={{ color: '#c0415a' }}>
                        {new Date(ratingItem.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex gap-0.5 shrink-0">
                      {[1, 2, 3, 4, 5].map((s) => (
                        <span
                          key={s}
                          className="text-sm"
                          style={{
                            color: s <= ratingItem.rating_value ? '#fed41e' : '#E5E7EB',
                          }}
                        >
                          ★
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
};