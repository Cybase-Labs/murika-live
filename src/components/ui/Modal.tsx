import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  mobileSheet?: boolean;
  closeButtonOutside?: boolean;
  overlayClassName?: string;
  panelClassName?: string;
  contentClassName?: string;
  children: React.ReactNode;
}

const sizeClass = {
  sm: 'max-w-sm',
  md: 'max-w-md',
  lg: 'max-w-lg',
  xl: 'max-w-2xl',
  '2xl': 'max-w-5xl',
};

const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  size = 'md',
  mobileSheet = false,
  closeButtonOutside = false,
  overlayClassName,
  panelClassName,
  contentClassName,
  children,
}) => {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); return () => setMounted(false); }, []);

  if (!isOpen || !mounted) return null;

  const overlayClass = mobileSheet
    ? 'fixed inset-0 z-[9999] flex items-end justify-center bg-black/70 p-0 sm:items-center sm:p-4 transition-opacity duration-300'
    : 'fixed inset-0 z-[9999] flex items-center justify-center bg-black/70 p-4 transition-opacity duration-300';

  const panelClass = mobileSheet
    ? `relative w-full max-h-[92dvh] overflow-hidden bg-white shadow-lg ${sizeClass[size]} rounded-t-3xl sm:mx-4 sm:rounded-lg`
    : `relative mx-4 w-full rounded-lg bg-white shadow-lg ${sizeClass[size]}`;

  const contentClass = mobileSheet
    ? 'max-h-[calc(92dvh-64px)] overflow-y-auto px-4 py-3 sm:max-h-none sm:px-6 sm:py-4'
    : 'px-6 py-4';

  return createPortal(
    <div className={`${overlayClass}${overlayClassName ? ` ${overlayClassName}` : ''}`}>
      {closeButtonOutside && (
        <button
          onClick={onClose}
          className="fixed right-4 top-4 z-[10000] inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/35 text-white transition-colors hover:bg-black/50"
          aria-label="Close"
        >
          <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}
      <div
        className={`${panelClass}${panelClassName ? ` ${panelClassName}` : ''}`}
        onClick={(event) => event.stopPropagation()}
        onMouseDown={(event) => event.stopPropagation()}
      >
        {mobileSheet && (
          <div className="pt-2">
            <div className="mx-auto h-1.5 w-12 rounded-full bg-slate-300" />
          </div>
        )}
        {!closeButtonOutside && (
          <button
            onClick={onClose}
            className={`absolute right-3 z-10 rounded-full border border-border-gray/70 bg-white/95 p-1 text-secondary shadow-sm transition-colors hover:border-primary/20 hover:text-primary ${title ? 'top-3' : 'top-2.5'}`}
            aria-label="Close"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
        {title && (
          <div className={`${mobileSheet ? 'px-4 pb-2 pt-3 text-center sm:px-6 sm:pt-6 sm:text-left' : 'px-6 pb-2 pt-6'} border-b border-border-gray/40 text-lg font-semibold`}>
            {title}
          </div>
        )}
        <div className={`${contentClass}${contentClassName ? ` ${contentClassName}` : ''}`}>{children}</div>
      </div>
    </div>,
    document.body
  );
};

export default Modal;
