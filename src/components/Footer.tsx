'use client';

import React, { useCallback, useMemo } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import { Twitter, Linkedin, Instagram } from 'lucide-react';
import LanguagePill from './LanguagePill';
import Logo from './common/logo';

export default function Footer() {
  const locale = useLocale();
  const t = useTranslations();
  const pathname = usePathname();
  const isCommunityRoute = pathname?.includes('/community');
  const isStandalonePostRoute = pathname?.includes('/posts/');

  const brandName = useMemo(() => {
    try {
      return t('common.brand');
    } catch {
      return 'MURIKA';
    }
  }, [t]);

  const buildPath = useCallback(
    (path: string) => `/${locale}${path}`,
    [locale]
  );

  // const partnerLogos = useMemo(
  //   () => [
  //     {
  //       src: '/images/footer/miniyouth.png',
  //       alt: 'Mini Youth',
  //       scaleClass: 'scale-[1.45] sm:scale-[1.6] md:scale-[1.75]',
  //     },
  //     {
  //       src: '/images/footer/kinarwanda.png',
  //       alt: 'Kinarwanda',
  //       scaleClass: 'scale-[1.6] sm:scale-[1.75] md:scale-[1.9]',
  //     },
  //     {
  //       src: '/images/footer/swisscorporation.png',
  //       alt: 'Swiss Corporation',
  //       scaleClass: 'scale-[1.5] sm:scale-[1.65] md:scale-[1.8]',
  //     },
  //     {
  //       src: '/images/footer/lespace.png',
  //       alt: 'L’Espace',
  //       scaleClass: 'scale-[1.6] sm:scale-[1.75] md:scale-[1.9]',
  //     },
  //   ],
  //   []
  // );

  if (isCommunityRoute || isStandalonePostRoute) return null;

  return (
    <footer className="w-full border-t border-gray-200 bg-white py-6 md:py-8">
      <div className="mx-auto w-full max-w-7xl px-8 md:px-24 lg:px-28">
        <div className="mb-8 flex flex-col items-center justify-center">
          <Link
            href={buildPath('/')}
            className="flex-shrink-0 text-3xl font-bold tracking-tight text-gray-900 transition-opacity hover:opacity-80"
            aria-label={brandName}
          >
            <Logo width={150} height={100} />
          </Link>
          <p className="mt-2 text-lg">{t('footer.tagline')}</p>
        </div>

        <div className="mb-12 grid grid-cols-2 gap-8 sm:grid-cols-3 md:grid-cols-5 md:gap-12">
          {/* Platform Column */}
          <div className="md:col-span-1">
            <h2 className="mb-4 text-lg font-light uppercase tracking-wider">
              {t('footer.platform')}
            </h2>
            <ul className="space-y-3">
              <li>
                <Link
                  href={buildPath('/how-it-works')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.howItWorks')}
                </Link>
              </li>
              <li>
                <Link
                  href={buildPath('/explore')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.explore')}
                </Link>
              </li>
              <li>
                <Link
                  href={buildPath('/categories')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.categories')}
                </Link>
              </li>
            </ul>
          </div>

          {/* For Talent Column */}
          <div className="md:col-span-1">
            <h2 className="mb-4 text-lg font-light uppercase tracking-wider">
              {t('footer.forTalent')}
            </h2>
            <ul className="space-y-3">
              <li>
                <Link
                  href={buildPath('/talent/create-profile')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.createProfile')}
                </Link>
              </li>
              <li>
                <Link
                  href={buildPath('/talent/portfolio')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.uploadPortfolio')}
                </Link>
              </li>
              <li>
                <Link
                  href={buildPath('/jobs')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.findWork')}
                </Link>
              </li>
            </ul>
          </div>

          {/* For Clients Column */}
          <div className="md:col-span-1">
            <h2 className="mb-4 text-lg font-light uppercase tracking-wider">
              {t('footer.forClients')}
            </h2>
            <ul className="space-y-3">
              <li>
                <Link
                  href={buildPath('/hire-talent')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.hireTalent')}
                </Link>
              </li>
              <li>
                <Link
                  href={buildPath('/post-project')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.postProject')}
                </Link>
              </li>
              <li>
                <Link
                  href={buildPath('/creatives')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.browseCreatives')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Company Column */}
          <div className="md:col-span-1">
            <h2 className="mb-4 text-lg font-light uppercase tracking-wider">
              {t('footer.company')}
            </h2>
            <ul className="space-y-3">
              <li>
                <Link
                  href={buildPath('/about-us')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.aboutUs')}
                </Link>
              </li>
              <li>
                <Link
                  href={buildPath('/contact-us')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.contact')}
                </Link>
              </li>
              <li>
                <Link
                  href={buildPath('/careers')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.careers')}
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources Column */}
          <div className="md:col-span-1">
            <h2 className="mb-4 text-lg font-light uppercase tracking-wider">
              {t('footer.resources')}
            </h2>
            <ul className="space-y-3">
              <li>
                <Link
                  href={buildPath('/help-center')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.helpSupport')}
                </Link>
              </li>
              <li>
                <Link href={`/${locale}/faq`} className="transition-colors" style={{ color: '#000' }}>
                  {t("footer.faq")}
                </Link>
              </li>
              <li>
                <Link
                  href={buildPath('/resource-learning')}
                  className="transition-colors"
                  style={{ color: '#000' }}
                >
                  {t('footer.blog')}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* <div className="mb-8 flex flex-col items-center gap-5 md:gap-6">
          <div className="grid w-full grid-cols-2 items-center gap-4 sm:grid-cols-2 sm:gap-6 md:grid-cols-4 md:gap-8">
            {partnerLogos.map((logo) => (
              <div
                key={logo.src}
                className="flex h-[72px] items-center justify-center overflow-hidden sm:h-[88px] md:h-[104px]"
              >
                <img
                  src={logo.src}
                  alt={logo.alt}
                  className={`h-full w-full object-contain opacity-90 ${logo.scaleClass}`}
                  loading="lazy"
                />
              </div>
            ))}
          </div>
        </div> */}
      </div>

      {/* Bottom Section */}
      <div className="w-full border-t border-gray-200 pt-8">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-4 px-8 md:flex-row md:px-24 lg:px-28">
          {/* Left Side */}
          <div className="flex flex-col items-center gap-2 text-[16px] md:flex-row md:gap-4">
            <span>{t('footer.copyright')}</span>
            <span className="hidden md:inline">|</span>

            <Link
              href={buildPath('/terms')}
              className="transition-colors hover:text-gray-900"
            >
              {t('footer.terms')}
            </Link>

            <span className="hidden md:inline">|</span>

            <Link
              href={buildPath('/privacy-policy')}
              className="transition-colors hover:text-gray-900"
            >
              {t('footer.privacy')}
            </Link>

            <span className="hidden md:inline">|</span>

            <Link
              href={buildPath('/cookies-policy')}
              className="transition-colors hover:text-gray-900"
            >
              {t('footer.cookies')}
            </Link>

            <div className="flex items-center">
              <LanguagePill />
            </div>
          </div>

          {/* Right Side - Social Media */}
          <div className="flex items-center gap-4">
            <Link
              href="https://www.instagram.com/murika.rw"
              className="text-[#f71849] transition-colors hover:text-pink-400"
              aria-label="Instagram"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Instagram size={20} />
            </Link>

            <Link
              href="https://x.com/murikarw__"
              className="text-[#f71849] transition-colors hover:text-pink-400"
              aria-label="Twitter"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Twitter size={20} />
            </Link>

            <Link
              href="https://www.linkedin.com/company/murikarw/"
              className="text-[#f71849] transition-colors hover:text-pink-400"
              aria-label="LinkedIn"
              target="_blank"
              rel="noopener noreferrer"
            >
              <Linkedin size={20} />
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}