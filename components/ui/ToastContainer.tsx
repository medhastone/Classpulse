'use client';

import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '@/context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed top-4 right-4 z-[70] flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2.5 pointer-events-none"
    >
      {toasts.map((toast) => {
        const iconColor =
          toast.type === 'success'
            ? 'text-[#1E7A4C] dark:text-[#4BC485]'
            : toast.type === 'error'
              ? 'text-[#C4332B] dark:text-[#F0726B]'
              : 'text-[#26734D] dark:text-[#57B786]';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto flex items-start gap-3 rounded-xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-4 shadow-md"
          >
            <div className={`mt-0.5 shrink-0 ${iconColor}`}>
              {toast.type === 'success' && <CheckCircle2 className="h-5 w-5" />}
              {toast.type === 'error' && <AlertCircle className="h-5 w-5" />}
              {toast.type === 'info' && <Info className="h-5 w-5" />}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#202B25] dark:text-[#EDF3EF]">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-sm text-[#55655C] dark:text-[#9EB0A6] leading-snug">
                  {toast.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#55655C] hover:bg-[#F0F4F1] dark:hover:bg-[#25342C]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
