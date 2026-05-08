'use client';

import { useTranslations } from 'next-intl';
import LanguagePill from './LanguagePill';
import Link from 'next/link';

export default function AuthHeader() {
    const tc = useTranslations('common');

    return (
        <header className="w-full fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200">
            <div className="w-full px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16 md:h-18">
                    {/* Logo/Brand on the left */}
                    <div className="flex items-center">
                        <h1 className="text-xl md:text-2xl uppercase tracking-wider font-bold text-black">
                            <Link href="./"> {tc('brand')}</Link>
                        </h1>
                    </div>

                    {/* Language switcher on the right */}
                    <div className="flex items-center">
                        <LanguagePill />
                    </div>
                </div>
            </div>
        </header>
    );
}

