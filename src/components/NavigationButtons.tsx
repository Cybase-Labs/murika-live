'use client';

import { useTranslations } from 'next-intl';
import { CompleteProfileStep } from '@/types/complete-profile';

type Step = CompleteProfileStep;

interface NavigationButtonsProps {
  currentStep: Step;
  isSubmitting: boolean;
  canGoBack: boolean;
  canProceed: boolean;
  onBack: () => void;
  onNext: () => void;
  getLoadingText: (step: Step) => string;
  getNextText: (step: Step) => string;
}

export default function NavigationButtons({
  currentStep,
  isSubmitting,
  canGoBack,
  canProceed,
  onBack,
  onNext,
  getLoadingText,
  getNextText,
}: NavigationButtonsProps) {
  const tComplete = useTranslations('completeProfile');

  const getBackText = () => {
    return tComplete('back') || 'Back';
  };

  return (
    <div className="flex justify-between gap-4">
      {canGoBack && (
        <button
          onClick={onBack}
          className="border border-gray-200 text-gray-700 font-semibold px-12 py-3 rounded-full transition duration-200 cursor-pointer"
        >
          {getBackText()}
        </button>
      )}
      <button
        onClick={onNext}
        disabled={isSubmitting || !canProceed}
        className="bg-primary text-white font-semibold px-12 py-3 rounded-full transition duration-200 disabled:opacity-50 disabled:cursor-not-allowed hover:bg-primary cursor-pointer"
      >
        {isSubmitting ? getLoadingText(currentStep) : getNextText(currentStep)}
      </button>
    </div>
  );
}

