'use client';

import { useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { useClickOutside } from '@/hooks/useClickOutside';
import { CompleteProfileStep } from '@/types/complete-profile';

type Step = CompleteProfileStep;

interface StepHeaderProps {
  title: string;
  subtitle: string;
  currentStep: Step;
  steps: Step[];
  showDropdown: boolean;
  dropdownLabel: string;
  onToggleDropdown: () => void;
  onStepChange: (step: Step) => void;
  isStepComplete: (step: Step) => boolean;
  getMenuLabelForStep: (step: Step) => string;
  hideDropdown?: boolean;
}

export default function StepHeader({
  title,
  subtitle,
  currentStep,
  steps,
  showDropdown,
  dropdownLabel,
  onToggleDropdown,
  onStepChange,
  isStepComplete,
  getMenuLabelForStep,
  hideDropdown = false,
}: StepHeaderProps) {
  const router = useRouter();
  const tProfile = useTranslations('personalInfo');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useClickOutside(dropdownRef, () => onToggleDropdown(), showDropdown);

  return (
    <div className="mb-6 flex flex-col sm:flex-row items-start justify-between gap-2 sm:gap-4">
      <div className="flex-1 min-w-0">
        <p className="text-xl md:text-2xl lg:text-2xl font-bold text-black">
          {title}
        </p>
        <p className="text-secondary text-xs sm:text-sm">
          {subtitle}
        </p>
      </div>
      <div className="relative self-start sm:self-auto" ref={dropdownRef}>
        {!hideDropdown && (
          <>
            <button
              onClick={onToggleDropdown}
              className="flex items-center gap-2 px-3 sm:px-4 py-2 bg-white border border-gray-400 rounded-full text-gray-700 hover:bg-gray-50 transition-colors text-sm sm:text-base"
            >
              <span>{dropdownLabel}</span>
              <svg
                className={`w-3 h-3 sm:w-4 sm:h-4 transition-transform ${showDropdown ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
              </svg>
            </button>
            {showDropdown && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
                {steps.map((step) => (
                  <button
                    key={step}
                    onClick={() => onStepChange(step)}
                    className={`w-full flex items-center justify-between text-left px-4 py-2 text-gray-700 hover:bg-gray-100 ${currentStep === step ? 'bg-gray-100 font-semibold' : ''
                      }`}
                  >
                    <span>{getMenuLabelForStep(step)}</span>
                    {isStepComplete(step) && (
                      <span className="text-xs text-primary font-semibold">Done</span>
                    )}
                  </button>
                ))}
                <button
                  onClick={() => {
                    onToggleDropdown();
                    router.push('./profile');
                  }}
                  className="w-full text-left block px-4 py-2 text-gray-700 hover:bg-gray-100"
                >
                  {tProfile('menuProfile')}
                </button>
              </div>)}
          </>)}
      </div>
    </div>
  );
}

