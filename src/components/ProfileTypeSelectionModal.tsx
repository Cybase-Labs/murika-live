'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import { Check, ChevronLeft, Compass } from 'lucide-react';
import { UserType } from '@/services/profile';
import AuthArtworkImage from './auth/AuthArtworkImage';
import Link from 'next/link';
import Logo from './common/logo';

interface ProfileTypeSelectionModalProps {
  onSelect: (type: UserType) => void;
  isLoading?: boolean;
}

type SupporterSubType = 'individual' | 'company' | null;

export default function ProfileTypeSelectionModal({
  onSelect,
  isLoading = false,
}: ProfileTypeSelectionModalProps) {
  const t = useTranslations('auth');
  const tc = useTranslations('completeProfile');
  const [selectedType, setSelectedType] = useState<UserType | null>(null);
  const [supporterSubType, setSupporterSubType] = useState<SupporterSubType>(null);
  const [showSupporterModal, setShowSupporterModal] = useState(false);
  const [selectedImage, setSelectedImage] = useState<any>('');
  const locale = useLocale();

  const artisticImages = [
    'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=1600&q=80',
    'https://images.unsplash.com/photo-1492724441997-5dc865305da7?w=1600&q=80',
    'https://images.unsplash.com/photo-1547891654-e66ed7ebb968?w=1600&q=80',
    'https://images.pexels.com/photos/1266808/pexels-photo-1266808.jpeg?auto=compress&cs=tinysrgb&w=1600',
  ];

  useEffect(() => {
    setSelectedImage(
      artisticImages[Math.floor(Math.random() * artisticImages.length)]
    );
  }, []);

  const profileTypes: {
    id: UserType;
    label: string;
    description: string;
    icon: React.ReactElement;
  }[] = [
      {
        id: UserType.CLIENT,
        label: tc('clientUser') || 'Client User',
        description:
          t('profileTypeClientDescription') ||
          'Hire creative professionals for your projects',
        icon: (
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
          </svg>
        ),
      },
      {
        id: UserType.CREATIVE_ARTIST,
        label: tc('creativeArtist') || 'Creative Artist',
        description:
          t('profileTypeCreativeArtistDescription') ||
          'Showcase your artistic talents and connect with clients',
        icon: (
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 00-5.78 1.128A2.25 2.25 0 002.25 18h15.75a2.25 2.25 0 002.247-2.16c.895-1.08 1.54-2.41 1.54-3.852 0-3.192-2.694-5.776-6-5.776-1.324 0-2.55.324-3.6.93m-9.5 11.25c.302-4.603 4.227-8.18 8.95-8.18s8.648 3.577 8.95 8.18M9 12.75a3 3 0 11-6 0 3 3 0 016 0zm9 0a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
        ),
      },
      {
        id: UserType.CREATIVE_HUB,
        label: tc('creativeHub') || 'Creative Hub',
        description:
          t('profileTypeCreativeHubDescription') ||
          'Represent a team or collective of creative professionals',
        icon: (
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
          </svg>
        ),
      },
      {
        id: UserType.CREATIVE_SUPPORTER,
        label: tc('creativeSupport') || 'Creative Support',
        description:
          t('profileTypeCreativeSupportDescription') ||
          'Provide support services to creative professionals',
        icon: (
          <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        ),
      },
      {
        id: UserType.GUEST_USER,
        label: 'Guest User',
        description:
          'Explore livestreams, follow creators, buy tickets, and keep all your events in one place.',
        icon: <Compass className="w-7 h-7" strokeWidth={1.7} />,
      },
    ];

  const handleSelect = useCallback(
    (type: UserType) => {
      if (isLoading) return;

      setSelectedType(type);

      if (type === UserType.CREATIVE_SUPPORTER) {
        setShowSupporterModal(true);
        setSupporterSubType(null);
      } else {
        setShowSupporterModal(false);
        setSupporterSubType(null);
      }
    },
    [isLoading]
  );

  const handleSupporterSubTypeSelect = useCallback(
    (subType: SupporterSubType) => {
      if (isLoading) return;
      setSupporterSubType(subType);
    },
    [isLoading]
  );

  const handleConfirmSelection = useCallback(() => {
    if (!selectedType || isLoading) return;

    if (selectedType === UserType.CREATIVE_SUPPORTER) {
      if (!supporterSubType) return;

      const finalType =
        supporterSubType === 'company'
          ? UserType.CREATIVE_SUPPORTER_COMPANY
          : UserType.CREATIVE_SUPPORTER;

      onSelect(finalType);
      setShowSupporterModal(false);
      setSelectedType(null);
      setSupporterSubType(null);
      return;
    }

    onSelect(selectedType);
  }, [selectedType, supporterSubType, isLoading, onSelect]);

  const handleBackFromSupporter = useCallback(() => {
    setShowSupporterModal(false);
    setSelectedType(null);
    setSupporterSubType(null);
  }, []);

  const getUnselectedStyle = (type: UserType) => {
    switch (type) {
      case UserType.CLIENT:
        return 'border-murika-deep-purple bg-background-card';
      case UserType.CREATIVE_ARTIST:
        return 'border-brand-red bg-background-card';
      case UserType.CREATIVE_HUB:
        return 'border-brand-orange bg-background-card';
      case UserType.CREATIVE_SUPPORTER:
        return 'border-murika-lime bg-background-card';
      case UserType.GUEST_USER:
        return 'border-murika-purple bg-background-card';
      default:
        return 'border-border bg-background-card';
    }
  };

  const getIconColor = (type: UserType) => {
    switch (type) {
      case UserType.CLIENT:
        return 'text-murika-deep-purple bg-murika-deep-purple/10';
      case UserType.CREATIVE_ARTIST:
        return 'text-brand-red bg-brand-red/10';
      case UserType.CREATIVE_HUB:
        return 'text-brand-orange bg-brand-orange/10';
      case UserType.CREATIVE_SUPPORTER:
        return 'text-murika-lime bg-murika-lime/10';
      case UserType.GUEST_USER:
        return 'text-murika-purple bg-murika-purple/10';
      default:
        return 'text-primary bg-orange-50';
    }
  };

  const getSelectedStyle = (type: UserType) => {
    switch (type) {
      case UserType.CLIENT:
        return 'border-murika-deep-purple bg-background-card ring-2 ring-murika-deep-purple/20 shadow-[0_16px_36px_-26px_rgba(16,24,40,0.5)]';
      case UserType.CREATIVE_ARTIST:
        return 'border-brand-red bg-background-card ring-2 ring-brand-red/20 shadow-[0_16px_36px_-26px_rgba(16,24,40,0.5)]';
      case UserType.CREATIVE_HUB:
        return 'border-brand-orange bg-background-card ring-2 ring-brand-orange/20 shadow-[0_16px_36px_-26px_rgba(16,24,40,0.5)]';
      case UserType.CREATIVE_SUPPORTER:
        return 'border-murika-lime bg-background-card ring-2 ring-murika-lime/25 shadow-[0_16px_36px_-26px_rgba(16,24,40,0.5)]';
      case UserType.GUEST_USER:
        return 'border-murika-purple bg-background-card ring-2 ring-murika-purple/20 shadow-[0_16px_36px_-26px_rgba(16,24,40,0.5)]';
      default:
        return 'border-primary bg-background-card';
    }
  };

  const getCheckmarkBgColor = (type: UserType) => {
    switch (type) {
      case UserType.CLIENT:
        return 'bg-murika-deep-purple';
      case UserType.CREATIVE_ARTIST:
        return 'bg-brand-red';
      case UserType.CREATIVE_HUB:
        return 'bg-brand-orange';
      case UserType.CREATIVE_SUPPORTER:
        return 'bg-murika-lime';
      case UserType.GUEST_USER:
        return 'bg-murika-purple';
      default:
        return 'bg-primary';
    }
  };

  const getActionButtonClass = () => {
    switch (selectedType) {
      case UserType.CLIENT:
        return 'bg-murika-deep-purple hover:bg-murika-deep-purple/90 text-white';
      case UserType.CREATIVE_ARTIST:
        return 'bg-brand-red hover:bg-brand-red/90 text-white';
      case UserType.CREATIVE_HUB:
        return 'bg-brand-orange hover:bg-brand-orange/90 text-text';
      case UserType.CREATIVE_SUPPORTER:
        return 'bg-murika-lime hover:bg-murika-lime/90 text-text';
      case UserType.GUEST_USER:
        return 'bg-murika-purple hover:bg-murika-purple/90 text-white';
      default:
        return 'bg-primary hover:bg-primary/90 text-white';
    }
  };

  const getActionLabel = () => {
    switch (selectedType) {
      case UserType.CLIENT:
        return t('joinAsClient') || 'Join as a Client';
      case UserType.CREATIVE_ARTIST:
        return t('joinAsFreelancer') || 'Join as a Creative Artist';
      case UserType.CREATIVE_HUB:
        return t('joinAsCreativeHub') || 'Join as Creative Hub';
      case UserType.CREATIVE_SUPPORTER:
        return t('joinAsCreativeSupporter') || 'Join as Creative Support';
      case UserType.GUEST_USER:
        return 'Continue as Guest';
      default:
        return 'Continue';
    }
  };

  const buildPath = useCallback(
    (path: string) => `/${locale}${path}`,
    [locale]
  );

  let supporterModal = null;

  if (showSupporterModal && selectedType === UserType.CREATIVE_SUPPORTER) {
    supporterModal = (
      <div className="w-full flex rounded-3xl bg-background shadow-sm min-h-screen">
        <div className="hidden md:flex md:w-3/5 relative items-center justify-center">
          <div className="w-full h-full overflow-hidden flex items-center justify-center bg-red-50">
            <img
              src={selectedImage}
              alt="Arts collage"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <div className="flex flex-col w-full lg:w-[55%] items-start justify-start p-4 lg:p-8 relative min-h-screen">
          <button
            onClick={handleBackFromSupporter}
            className="flex items-center gap-2 text-primary hover:text-primary/90 transition-colors mb-8"
          >
            <ChevronLeft className="w-5 h-5" />
            <span className="text-sm font-medium">{t('back') || 'Back'}</span>
          </button>

          <div className="relative z-10 w-full max-w-md">
            <div className="mb-8">
              <p className="text-2xl lg:text-3xl font-bold text-text mb-2">
                {t('supporterChoiceTitle') || 'Creative Support'}
              </p>
              <p className="text-secondary text-sm">
                {t('supporterChoiceQuestion') ||
                  'Are you supporting as an individual or a company?'}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 mb-6">
              <button
                onClick={() => handleSupporterSubTypeSelect('individual')}
                disabled={isLoading}
                className={`p-5 rounded-2xl transition-all text-left border-2 relative ${supporterSubType === 'individual'
                    ? 'border-murika-deep-purple bg-background-card ring-2 ring-murika-deep-purple/20'
                    : 'border-murika-deep-purple bg-background-card hover:shadow-[0_18px_38px_-26px_rgba(16,24,40,0.55)]'
                  } ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <div className="flex items-start">
                  <div className="flex justify-between items-center gap-3 w-full">
                    <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-murika-deep-purple/10 text-murika-deep-purple flex-shrink-0">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-text text-base">
                        {t('supporterIndividual') || 'Individual'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex-1 mt-2">
                  <p className="text-text-secondary text-xs leading-relaxed">
                    {t('supporterIndividualDescription') ||
                      'I provide support as an individual'}
                  </p>
                </div>

                {supporterSubType === 'individual' && (
                  <div className="absolute top-3 right-3">
                    <div className="w-6 h-6 rounded-full bg-murika-deep-purple flex items-center justify-center border-2 border-white shadow-sm">
                      <Check className="w-4 h-4 text-white" strokeWidth={3} />
                    </div>
                  </div>
                )}
              </button>

              <button
                onClick={() => handleSupporterSubTypeSelect('company')}
                disabled={isLoading}
                className={`p-5 rounded-2xl transition-all text-left border-2 relative ${supporterSubType === 'company'
                    ? 'border-brand-red bg-background-card ring-2 ring-brand-red/20'
                    : 'border-brand-red bg-background-card hover:shadow-[0_18px_38px_-26px_rgba(16,24,40,0.55)]'
                  } ${isLoading ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
              >
                <div className="flex items-start">
                  <div className="flex justify-between items-center gap-3 w-full">
                    <div className="w-12 h-12 rounded-lg flex items-center justify-center bg-brand-red/10 text-brand-red flex-shrink-0">
                      <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                      </svg>
                    </div>
                    <div className="flex-1">
                      <p className="font-semibold text-text text-base">
                        {t('supporterCompany') || 'Company'}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex-1 mt-2">
                  <p className="text-text-secondary text-xs leading-relaxed">
                    {t('supporterCompanyDescription') ||
                      'I provide support as a company'}
                  </p>
                </div>

                {supporterSubType === 'company' && (
                  <div className="absolute top-3 right-3">
                    <div className="w-6 h-6 rounded-full bg-brand-red flex items-center justify-center border-2 border-white shadow-sm">
                      <Check className="w-4 h-4 text-white" strokeWidth={3} />
                    </div>
                  </div>
                )}
              </button>
            </div>

            {supporterSubType && (
              <button
                onClick={handleConfirmSelection}
                disabled={isLoading}
                className={`max-w-md font-semibold py-3 px-6 rounded-full transition-colors text-base disabled:opacity-50 disabled:cursor-not-allowed ${supporterSubType === 'individual'
                    ? 'bg-murika-deep-purple hover:bg-murika-deep-purple/90 text-white'
                    : 'bg-brand-red hover:bg-brand-red/90 text-white'
                  }`}
              >
                {t('joinAsCreativeSupporter') || 'Join as Creative Support'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <>
      {supporterModal ? supporterModal : null}

      {!supporterModal && (
        <div className="w-full flex rounded-3xl bg-background shadow-sm">
          <div className="hidden md:flex md:w-3/5 relative items-center justify-center">
            <div className="w-full h-full overflow-hidden flex items-center justify-center bg-red-50">
              <AuthArtworkImage className="w-full h-full object-cover" />
            </div>
          </div>

          <div className="flex flex-col min-h-screen w-full lg:w-[55%] items-center justify-center p-4 lg:p-8 relative">
            <div className="relative z-10 w-full">
              <div className="mb-6">
                <Link
                  href={buildPath('/')}
                  className="text-center font-bold text-primary shrink-0 tracking-tight hover:opacity-80 transition-opacity"
                >
                  <Logo width={100} height={100} />
                </Link>

                <h2 className="text-3xl md:text-4xl tracking-wider font-semibold mb-2 uppercase">
                  {t('selectProfileType') || 'Choose Your Profile Type'}
                </h2>

                <p className="text-text-secondary text-base">
                  {t('selectProfileTypeSubtitle') ||
                    'Select the type of profile that best describes you'}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                {profileTypes.map((type) => {
                  const isSelected = selectedType === type.id && !showSupporterModal;
                  const baseStyle =
                    'group p-5 rounded-3xl transition-all duration-300 text-left border-2 relative cursor-pointer min-h-[136px] hover:-translate-y-0.5 hover:shadow-[0_20px_45px_-28px_rgba(16,24,40,0.65)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-red/50';
                  const unselectedStyle = getUnselectedStyle(type.id);
                  const selectedStyle = getSelectedStyle(type.id);
                  const iconStyle = getIconColor(type.id);

                  return (
                    <button
                      key={type.id}
                      onClick={() => handleSelect(type.id)}
                      disabled={isLoading}
                      className={`${baseStyle} ${isSelected ? selectedStyle : unselectedStyle
                        } ${isLoading ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <div className="flex gap-3 justify-start items-center">
                        <div
                          className={`w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0 ${iconStyle}`}
                        >
                          {type.icon}
                        </div>
                        <p className="font-semibold text-text">{type.label}</p>
                      </div>

                      <p className="text-text-secondary text-left text-xs leading-relaxed mt-2">
                        {type.description}
                      </p>

                      {isSelected && (
                        <div className="absolute top-2 right-2">
                          <div
                            className={`w-6 h-6 rounded-full flex items-center justify-center border-2 border-white shadow-sm ${getCheckmarkBgColor(type.id)}`}
                          >
                            <Check className="w-4 h-4 text-white" strokeWidth={3} />
                          </div>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {selectedType && selectedType !== UserType.CREATIVE_SUPPORTER && (
                <div>
                  <button
                    onClick={handleConfirmSelection}
                    disabled={isLoading}
                    className={`max-w-md font-semibold py-3 px-6 rounded-full transition-colors text-base disabled:opacity-50 disabled:cursor-not-allowed ${getActionButtonClass()}`}
                  >
                    {getActionLabel()}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}