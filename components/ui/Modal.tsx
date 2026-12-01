'use client';

import React, { useEffect } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'max-w-lg',
}: ModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        className={`relative z-10 w-full ${maxWidthClass} max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] shadow-xl`}
      >
        <div className="sm:hidden mx-auto mt-3 h-1.5 w-10 rounded-full bg-[#D5DDD8] dark:bg-[#2E3F36]" />
        <div className="flex items-start justify-between gap-4 border-b border-[#E2E7E4] dark:border-[#25342C] px-6 py-4">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">{title}</h2>
            {subtitle && (
              <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6]">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#55655C] hover:bg-[#F0F4F1] dark:text-[#9EB0A6] dark:hover:bg-[#25342C] transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  );
}
