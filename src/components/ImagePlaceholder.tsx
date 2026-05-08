'use client';

import React from 'react';

interface ImagePlaceholderProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  clipped?: boolean; // Apply banner-style clipping (only for banner images on profile pages)
}

export default function ImagePlaceholder({ className = '', size = 'md', clipped = false }: ImagePlaceholderProps) {
  const sizeClasses = {
    sm: 'w-4 h-4',
    md: 'w-8 h-8',
    lg: 'w-12 h-12'
  };

  return (
    <div
      className={`relative overflow-hidden group flex items-center justify-center ${className}`}
      style={clipped ? {
        clipPath: "polygon(15% 0%, 100% 0%, 100% 100%, 0% 100%)",
      } : {}}
    >
      {/* Premium Gradient Background */}
      <div className="absolute inset-0 bg-[#0A0A0A]" />
      <div
        className="absolute inset-0 opacity-40 bg-gradient-to-br from-black via-transparent to-[#d81440]"
      />
      <div
        className="absolute inset-0 opacity-20 bg-gradient-to-tr from-[#d81440] via-transparent to-black"
      />

      {/* Inner Glow/Border */}
      <div className="absolute inset-0 border border-white/5 rounded-inherit pointer-events-none" />
    </div>
  );
}


