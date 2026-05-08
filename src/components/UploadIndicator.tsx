'use client';

import React from 'react';

interface UploadIndicatorProps {
  isUploading: boolean;
  message?: string;
}

export default function UploadIndicator({ isUploading, message = 'Uploading...' }: UploadIndicatorProps) {
  if (!isUploading) return null;

  return (
    <div className="absolute inset-0 bg-black/70 flex flex-col items-center justify-center z-30 rounded-lg">
      <div className="flex flex-col items-center gap-3">
        <div className="relative">
          <div className="w-12 h-12 border-4 border-white/30 border-t-white rounded-full animate-spin"></div>
          <div className="absolute inset-0 flex items-center justify-center">
            <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
          </div>
        </div>
        {message ? (
          <>
            <p className="text-white text-sm font-medium">{message}</p>
            <div className="flex gap-1">
              <div className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
              <div className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
              <div className="w-1.5 h-1.5 bg-white rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
            </div>
          </>
        ) : null}
      </div>
    </div>
  );
}


