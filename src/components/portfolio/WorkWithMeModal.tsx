'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, X } from 'lucide-react';
import toast from 'react-hot-toast';
import {
  ProfileService,
  ProjectInquiryDuration,
  sendProjectInquiryMessage,
  sendContextualProfileMessage,
  getCurrentUserProfile,
} from '@/services/profile';
import { getStreamUrl } from '@/utils/portfolioHelpers';
import { PhoneInputWithCountry } from '@/components/ProfileSteps/FormComponents';
import { isValidPhone, normalizePhone } from '@/services/profile';
import Modal from '@/components/ui/Modal';

interface WorkWithMeModalProps {
  isOpen: boolean;
  onClose: () => void;
  displayName?: string;
  profileImageSrc: string;
  profileId?: string | null;
  services: ProfileService[];
  isLoadingServices: boolean;
  isLoggedIn: boolean;
  onRequireAuth: () => void;
  initialTab?: 'message' | 'services';
  initialServiceId?: string | null;
}

const WorkWithMeModal: React.FC<WorkWithMeModalProps> = ({
  isOpen,
  onClose,
  displayName,
  profileImageSrc,
  profileId,
  services,
  isLoadingServices,
  isLoggedIn,
  onRequireAuth,
  initialTab = 'message',
  initialServiceId = null,
}) => {
  const [activeTab, setActiveTab] = useState<'message' | 'services'>(initialTab);
  const [selectedServiceId, setSelectedServiceId] = useState<string | null>(initialServiceId);
  const [projectDetails, setProjectDetails] = useState('');
  const [targetDate, setTargetDate] = useState<ProjectInquiryDuration | ''>('');
  const [projectBudget, setProjectBudget] = useState('');
  const [budgetCurrency, setBudgetCurrency] = useState<'RWF' | 'USD' | 'EUR' | 'GBP'>('RWF');
  const [letRecommendBudget, setLetRecommendBudget] = useState(false);
  const [showAIHelper, setShowAIHelper] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState('');
  
  // For non-logged-in users
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');

  const handleSendMessage = async () => {
    if (!profileId) {
      setSendError('Profile information is missing. Please try again later.');
      return;
    }

    // Validate non-logged-in user fields
    if (!isLoggedIn) {
      if (!senderName.trim()) {
        setSendError('Please enter your name.');
        return;
      }
      if (!senderEmail.trim()) {
        setSendError('Please enter your email.');
        return;
      }
      // Validate email format
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(senderEmail)) {
        setSendError('Please enter a valid email address.');
        return;
      }
      if(senderPhone.trim()) {
        if (!isValidPhone(senderPhone)) {
          setSendError('Please enter a valid phone number.');
          return;
        }
      }
    }

    const duration = targetDate;
    if (!duration) {
      setSendError('Please select a target date.');
      return;
    }

    const trimmedDetails = projectDetails.trim();
    const budgetValue = projectBudget ? Number(projectBudget) : 0;

    if (!letRecommendBudget && (!projectBudget || Number.isNaN(budgetValue) || budgetValue <= 0)) {
      setSendError('Please enter a valid budget.');
      return;
    }

    setIsSending(true);
    setSendError('');

    try {
      // Get sender profile ID if logged in
      let senderProfileId: string | undefined;
      if (isLoggedIn) {
        try {
          const currentProfile = await getCurrentUserProfile();
          senderProfileId = currentProfile.data?.id;
        } catch (error) {
          console.warn('Could not get current user profile:', error);
        }
      }

      await sendProjectInquiryMessage({
        receiverProfileId: profileId,
        senderProfileId,
        senderName: !isLoggedIn ? senderName.trim() : undefined,
        senderEmail: !isLoggedIn ? senderEmail.trim() : undefined,
        senderPhone: !isLoggedIn && senderPhone.trim() ? normalizePhone(senderPhone) : undefined,
        details: trimmedDetails,
        duration,
        availableBudget: budgetValue,
        budgetCurrency,
        isBudgetNegotiable: letRecommendBudget,
      });

      toast.success('Message sent');
      setProjectDetails('');
      setTargetDate('');
      setProjectBudget('');
      setBudgetCurrency('RWF');
      setLetRecommendBudget(false);
      setSenderName('');
      setSenderEmail('');
      setSenderPhone('');
      onClose();
    } catch (error: any) {
      const message = error?.response?.data?.message || 'Failed to send message. Please try again.';
      setSendError(message);
      toast.error(message);
    } finally {
      setIsSending(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      setSendError('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/60 z-[200] flex items-center justify-center p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="bg-white rounded-2xl w-full max-w-lg max-h-[100vh] overflow-hidden shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-5 border-b border-gray-100">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="relative w-12 h-12 rounded-full overflow-hidden bg-gray-100 flex-shrink-0">
                <Image
                  src={profileImageSrc}
                  alt={displayName || 'Profile'}
                  fill
                  className="object-cover"
                  unoptimized
                />
              </div>
              <div>
                <h3 className="font-semibold text-gray-900">Get in touch</h3>
                <p className="text-sm text-gray-500">
                  {displayName || 'User'} responds within a day
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 border border-gray-200 rounded-full hover:bg-gray-50 transition-colors"
            >
              <X className="w-4 h-4 text-gray-500" />
            </button>
          </div>

          {/* Tabs */}
          <div className="flex gap-2 mt-4">
            <button
              onClick={() => {
                setActiveTab('message');
              }}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                activeTab === 'message'
                  ? 'bg-gray-100 text-gray-900'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                />
              </svg>
              Message
            </button>
            <button
              onClick={() => setActiveTab('services')}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors ${
                activeTab === 'services'
                  ? 'bg-gray-100 text-gray-900'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                />
              </svg>
              Services
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-5">
          {activeTab === 'message' ? (
            showAIHelper ? (
              <div className="space-y-5">
                <button
                  onClick={() => setShowAIHelper(false)}
                  className="flex items-center gap-1.5 text-gray-600 hover:text-gray-900 transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span className="text-sm font-medium">Back</span>
                </button>

                <div className="text-center py-4">
                  <div className="w-14 h-14 bg-gradient-to-br from-[#ffd9e4] to-[#fff0f4] rounded-2xl flex items-center justify-center mx-auto mb-4">
                    <svg className="w-7 h-7 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={1.5}
                        d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z"
                      />
                    </svg>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-1">Write with AI</h3>
                  <p className="text-sm text-gray-500">
                    Describe what you need and AI will help craft your message
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    What do you need help with?
                  </label>
                  <textarea
                    value={aiPrompt}
                    onChange={(e) => setAiPrompt(e.target.value)}
                    placeholder="E.g., I need a logo design for my coffee shop brand that feels modern and minimalist..."
                    className="w-full h-32 px-4 py-3 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-primary text-sm"
                  />
                </div>

                <div>
                  <p className="text-xs text-gray-500 mb-2">Or try one of these:</p>
                  <div className="flex flex-wrap gap-2">
                    {['Logo design', 'Brand identity', 'Website design', 'Social media graphics', 'Illustration'].map(
                      (prompt) => (
                        <button
                          key={prompt}
                          type="button"
                          onClick={() =>
                            setAiPrompt(`I need help with ${prompt.toLowerCase()} for my project...`)
                          }
                          className="px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
                        >
                          {prompt}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (aiPrompt.trim()) {
                      setProjectDetails(aiPrompt);
                      setShowAIHelper(false);
                      setAiPrompt('');
                    }
                  }}
                  disabled={!aiPrompt.trim()}
                  className="w-full bg-[#920d2b] text-white font-semibold py-3.5 rounded-full hover:bg-primary transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z"
                    />
                  </svg>
                  Generate Description
                </button>
              </div>
            ) : (
              <div className="space-y-5">

                {sendError && <p className="text-xs text-red-600">{sendError}</p>}
                {!isLoggedIn && (
                  <div className="space-y-4 pb-4 border-b border-gray-100">
                    <p className="text-sm font-medium text-gray-900">Your Contact Information</p>
                    <div>
                      <input
                        type="text"
                        value={senderName}
                        onChange={(e) => setSenderName(e.target.value)}
                        placeholder="Your Name *"
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-primary text-sm"
                      />
                    </div>
                    <div>
                      <input
                        type="email"
                        value={senderEmail}
                        onChange={(e) => setSenderEmail(e.target.value)}
                        placeholder="Your Email *"
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-primary text-sm"
                      />
                    </div>
                    <div>
                      <PhoneInputWithCountry
                        value={senderPhone}
                        onChange={setSenderPhone}
                        placeholder="Phone number (Optional)"
                        defaultCountry="RW"
                      />
                    </div>
                  </div>
                )}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-sm font-medium text-gray-900">
                      Project Details <span className="text-red-500">*</span>
                      <span className="font-normal text-gray-500 ml-1">Minimum 50 characters</span>
                    </label>
                  </div>
                  <p className="text-xs text-gray-500 mb-2">
                    Describe your project or{' '}
                    <button
                      type="button"
                      onClick={() => setShowAIHelper(true)}
                      className="text-primary hover:underline"
                    >
                      let AI help you write it
                    </button>
                  </p>
                  <div className="relative">
                    <textarea
                      value={projectDetails}
                      onChange={(e) => setProjectDetails(e.target.value)}
                      placeholder="Include any project details, requirements, or goals..."
                      className="w-full h-28 px-4 py-3 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-primary text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAIHelper(true)}
                      className="absolute bottom-3 right-3 flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-600 bg-gray-100 rounded-full hover:bg-gray-200 transition-colors"
                    >
                      <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1.5}
                          d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456z"
                        />
                      </svg>
                      Write with AI
                    </button>
                  </div>
                  {projectDetails.length > 0 && projectDetails.length < 50 && (
                    <p className="text-xs text-amber-600 mt-1">
                      {50 - projectDetails.length} more characters needed
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Target Date <span className="text-red-500">*</span>
                  </label>
                  <p className="text-xs text-gray-500 mb-2">
                    Select when you need the project to be completed
                  </p>
                  <select
                    value={targetDate}
                    onChange={(e) => setTargetDate(e.target.value as ProjectInquiryDuration)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-primary text-sm appearance-none bg-white cursor-pointer"
                  >
                    <option value="">Please select...</option>
                    <option value="ONE_WEEK">Within 1 week</option>
                    <option value="TWO_WEEKS">Within 2 weeks</option>
                    <option value="THREE_WEEKS">Within 3 weeks</option>
                    <option value="ONE_MONTH">Within 1 month</option>
                    <option value="TWO_MONTHS">Within 2 months</option>
                    <option value="THREE_MONTHS">Within 3 months</option>
                    <option value="SIX_MONTHS">Within 6 months</option>
                    <option value="ONE_YEAR">Within 1 year</option>
                    <option value="OVER_ONE_YEAR">Over 1 year</option>
                    <option value="FLEXIBLE">Flexible / No rush</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-900 mb-2">
                    Project Budget <span className="text-red-500">*</span>
                  </label>
                  <p className="text-xs text-gray-500 mb-2">
                    {displayName || 'This creative'}&apos;s minimum project rate is{' '}
                    <span className="font-medium text-gray-700">$300 (USD)</span>
                  </p>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="col-span-1">
                      <select
                        value={budgetCurrency}
                        onChange={(e) => setBudgetCurrency(e.target.value as 'RWF' | 'USD' | 'EUR' | 'GBP')}
                        className="w-full px-3 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-primary text-sm bg-white cursor-pointer"
                        aria-label="Budget currency"
                      >
                        <option value="RWF">RWF</option>
                        <option value="USD">USD</option>
                        <option value="EUR">EUR</option>
                        <option value="GBP">GBP</option>
                      </select>
                    </div>
                    <div className="col-span-2 relative">
                      <input
                        type="number"
                        value={projectBudget}
                        onChange={(e) => setProjectBudget(e.target.value)}
                        placeholder="Enter amount"
                        min="1"
                        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#fff0f4] focus:border-[#ff8aad] text-sm"
                        disabled={letRecommendBudget}
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2 mt-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={letRecommendBudget}
                      onChange={(e) => {
                        const shouldRecommend = e.target.checked;
                        setLetRecommendBudget(shouldRecommend);
                        setProjectBudget(shouldRecommend ? '0' : '');
                      }}
                      className="w-4 h-4 text-primary border-gray-300 rounded focus:ring-[#fff0f4]"
                    />
                    <span className="text-sm text-gray-600">
                      Let {displayName || 'this creative'} recommend a budget
                    </span>
                  </label>
                </div>

                <button
                  className="w-full my-2 md:my-3 bg-primary text-white font-semibold py-3.5 rounded-full hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={
                    projectDetails.length < 50 ||
                    !targetDate ||
                    (!projectBudget && !letRecommendBudget) ||
                    !profileId ||
                    isSending ||
                    (!isLoggedIn && (!senderName.trim() || !senderEmail.trim()))
                  }
                  onClick={handleSendMessage}
                >
                  {isSending ? 'Sending...' : 'Send Message'}
                </button>
              </div>
            )
          ) : (
            <div className="space-y-4">
              {isLoadingServices ? (
                <div className="space-y-3">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-4 p-3 animate-pulse">
                      <div className="w-24 h-20 bg-gray-200 rounded-lg flex-shrink-0" />
                      <div className="flex-1">
                        <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
                        <div className="h-3 bg-gray-100 rounded w-full" />
                      </div>
                    </div>
                  ))}
                </div>
              ) : services.length === 0 ? (
                <div className="text-center py-8">
                  <svg
                    className="w-12 h-12 text-gray-300 mx-auto mb-3"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={1.5}
                      d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  <p className="text-sm text-gray-500">No services available yet</p>
                </div>
              ) : (
                services.map((service) => (
                  <div
                    key={service.id}
                    className="flex items-center gap-4 p-3 hover:bg-gray-50 rounded-xl transition-colors cursor-pointer group"
                  >
                    <div className="w-24 h-20 bg-gray-100 rounded-lg overflow-hidden flex-shrink-0 relative">
                      {service.service_image_id ? (
                        <Image
                          src={getStreamUrl(service.service_image_id) || ''}
                          alt={service.service_name}
                          fill
                          className="object-cover"
                          unoptimized
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <svg
                            className="w-8 h-8 text-gray-300"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={1.5}
                              d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                            />
                          </svg>
                        </div>
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="font-bold text-gray-900 group-hover:text-primary transition-colors line-clamp-1 flex-1">
                          {service.service_name}
                        </h4>
                        <p className="text-sm text-gray-900 flex-shrink-0">
                          {service.currency === 'USD'
                            ? '$'
                            : service.currency === 'EUR'
                              ? '€'
                              : service.currency === 'GBP'
                                ? '£'
                                : service.currency}
                          {parseFloat(String(service.price)).toLocaleString()}
                        </p>
                      </div>
                      {service.description && (
                        <p className="text-sm text-gray-500 mt-1 line-clamp-2">{service.description}</p>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default WorkWithMeModal;
