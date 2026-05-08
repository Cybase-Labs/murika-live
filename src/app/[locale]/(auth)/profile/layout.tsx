'use client';

import React from 'react';
import Header from '@/components/common/navbar';

export default function ProfileLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <div className="min-h-screen bg-gray-100 relative">
            <Header />
            <div className="w-full md:max-w-7xl mx-auto">
                {children}
            </div>
        </div>
    );
}

