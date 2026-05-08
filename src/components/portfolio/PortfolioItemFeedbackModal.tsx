'use client';

import React, { useState, useEffect } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Loader2, X } from 'lucide-react';
import Modal from '@/components/ui/Modal';
import {
  createPortfolioItemFeedback,
  deletePortfolioItemFeedback,
  Feedback,
  getPortfolioItemFeedbacks,
} from '@/services/portfolio-feedbacks';
import { BaseTextArea } from '../ProfileSteps/FormComponents';

interface PortfolioItemFeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  itemId: string;
  itemTitle?: string;
}

export const PortfolioItemFeedbackModal: React.FC<PortfolioItemFeedbackModalProps> = ({
  isOpen,
  onClose,
  itemId,
  itemTitle = 'Portfolio Item',
}) => {
  const [feedbackText, setFeedbackText] = useState<string>('');
  const [myFeedback, setMyFeedback] = useState<Feedback | null>(null);
  const queryClient = useQueryClient();

  const { data: feedbackData, isLoading } = useQuery({
    queryKey: ['portfolio-item-feedback', itemId],
    queryFn: () => getPortfolioItemFeedbacks(itemId, 1, 50),
    enabled: isOpen,
  });

  useEffect(() => {
    const currentUserIds = [
      typeof window !== 'undefined' ? localStorage.getItem('profileId') : null,
      typeof window !== 'undefined' ? localStorage.getItem('userId') : null,
      typeof window !== 'undefined' ? localStorage.getItem('user_id') : null,
      typeof window !== 'undefined' ? sessionStorage.getItem('profileId') : null,
      typeof window !== 'undefined' ? sessionStorage.getItem('userId') : null,
      typeof window !== 'undefined' ? sessionStorage.getItem('user_id') : null,
    ]
      .map((value) => (value || '').trim())
      .filter(Boolean);

    const existingFeedback = feedbackData?.data?.find((feedback) =>
      currentUserIds.includes(feedback.user_id)
    );

    setMyFeedback(existingFeedback || null);
    setFeedbackText(existingFeedback?.feedback_text || '');
  }, [feedbackData]);

  const createMutation = useMutation({
    mutationFn: () =>
      createPortfolioItemFeedback(itemId, { feedback_text: feedbackText }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio-item-feedback', itemId] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: () => deletePortfolioItemFeedback(itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolio-item-feedback', itemId] });
      setFeedbackText('');
    },
  });

  const handleSubmit = async () => {
    if (!feedbackText.trim()) return;
    await createMutation.mutateAsync();
  };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to remove your feedback?')) {
      await deleteMutation.mutateAsync();
    }
  };

  const hasExisting = !!myFeedback;
  const isPending = createMutation.isPending || deleteMutation.isPending;

  return (
    <Modal isOpen={isOpen} onClose={onClose} size="xl">
      <div className="font-sans">
        {/* Header */}
        <div className="flex items-center justify-between px-6 pb-4">
          <h3 className="text-lg font-medium tracking-tight text-text-black">
            Leave feedback
          </h3>
        </div>

        <div className="px-6 py-5">
          {/* Item title */}
          <p className="text-sm text-secondary mb-6 leading-relaxed line-clamp-2">
            {itemTitle}
          </p>

          {/* Feedback Text */}
          <div className="mb-5">
            <label className="block text-xs font-medium text-secondary/70 uppercase tracking-widest mb-2">
              Your feedback
            </label>
            <BaseTextArea
              value={feedbackText}
              onChange={(e) => setFeedbackText(e.target.value)}
              placeholder="What did you think of this work? Any suggestions or comments…"
              maxLength={1000}
              rows={5}
            />
            <div className="mt-1.5 text-xs text-right" style={{ color: '#c0415a' }}>
              {feedbackText.length}/1000
            </div>
          </div>

          {/* Status messages */}
          {createMutation.isSuccess && (
            <div
              className="mb-4 px-4 py-3 rounded-xl text-sm"
              style={{ background: '#f0fdf4', color: '#166534' }}
            >
              Feedback submitted successfully!
            </div>
          )}
          {createMutation.isError && (
            <div
              className="mb-4 px-4 py-3 rounded-xl text-sm"
              style={{ background: '#fff5f7', color: '#f71849' }}
            >
              Something went wrong. Please try again.
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex gap-2.5 mb-6">
            <button
              onClick={handleSubmit}
              disabled={isPending || !feedbackText.trim()}
              className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-primary hover:bg-primary/90 active:scale-[0.98] rounded-xl transition-all disabled:opacity-40 disabled:cursor-not-allowed disabled:scale-100"
            >
              {createMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {hasExisting ? 'Updating…' : 'Submitting…'}
                </>
              ) : hasExisting ? (
                'Update feedback'
              ) : (
                'Submit feedback'
              )}
            </button>
            {hasExisting && (
              <button
                onClick={handleDelete}
                disabled={isPending}
                className="px-4 py-2.5 text-sm font-medium text-primary hover:bg-primary/5 border border-primary/20 rounded-xl transition-colors disabled:opacity-50"
              >
                {deleteMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  'Delete'
                )}
              </button>
            )}
          </div>

          {/* All Feedback */}
          {feedbackData?.data && feedbackData.data.length > 0 && (
            <div className="pt-5">
              <h4 className="text-sm font-medium text-text-black mb-3 flex items-baseline gap-1.5">
                All feedback
                <span className="text-[10px] font-normal text-secondary">
                  ({feedbackData.data.length})
                </span>
              </h4>
              <div
                className="space-y-2 max-h-56 overflow-y-auto pr-1"
                style={{ scrollbarWidth: 'thin' }}
              >
                {feedbackData.data.map((fb: Feedback) => (
                  <div
                    key={fb.id}
                    className="p-3.5 rounded-xl"
                    style={{ background: '#fff5f7' }}
                  >
                    <div className="flex items-center justify-between mb-1.5">
                      <p className="text-sm font-medium text-text-black">
                        {fb.user?.username || 'Anonymous'}
                      </p>
                      <span className="text-xs" style={{ color: '#c0415a' }}>
                        {new Date(fb.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-secondary line-clamp-3 leading-relaxed">
                      {fb.feedback_text}
                    </p>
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