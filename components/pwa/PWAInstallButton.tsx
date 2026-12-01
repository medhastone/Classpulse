'use client';

import React, { useState } from 'react';
import { Download, Share, X } from 'lucide-react';
import { usePWAInstall } from '@/hooks/use-pwa-install';

interface PWAInstallButtonProps {
  variant?: 'primary' | 'subtle';
  fullWidth?: boolean;
}

export function PWAInstallButton({ variant = 'subtle', fullWidth = false }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const baseClass =
    variant === 'primary'
      ? 'bg-[#26734D] text-white hover:bg-[#1E5C3D] border border-transparent'
      : 'bg-white dark:bg-[#17211C] text-[#202B25] dark:text-[#EDF3EF] border border-[#E2E7E4] dark:border-[#25342C] hover:bg-[#F0F4F1] dark:hover:bg-[#1E2B24]';

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap min-h-[44px] ${baseClass} ${fullWidth ? 'w-full' : ''}`}
      >
        <Download className="h-4 w-4 shrink-0" />
        Install ClassPulse App
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors whitespace-nowrap min-h-[44px] ${baseClass} ${fullWidth ? 'w-full' : ''}`}
        >
          <Share className="h-4 w-4 shrink-0" />
          Install on iPhone
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-4"
            role="dialog"
            aria-modal="true"
            aria-label="Install on iPhone or iPad"
          >
            <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-6">
              <div className="flex items-center justify-between gap-4">
                <h3 className="text-lg font-semibold text-[#202B25] dark:text-[#EDF3EF]">
                  Install on iPhone or iPad
                </h3>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Close instructions"
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-[#55655C] hover:bg-[#F0F4F1] dark:hover:bg-[#25342C]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <ol className="mt-4 space-y-3 text-sm text-[#55655C] dark:text-[#9EB0A6]">
                <li>1. Tap the <strong className="text-[#202B25] dark:text-[#EDF3EF]">Share</strong> button at the bottom of Safari.</li>
                <li>2. Scroll down and tap <strong className="text-[#202B25] dark:text-[#EDF3EF]">Add to Home Screen</strong>.</li>
                <li>3. Tap <strong className="text-[#202B25] dark:text-[#EDF3EF]">Add</strong> to open ClassPulse like a mobile app.</li>
              </ol>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-6 w-full rounded-xl bg-[#26734D] py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] transition-colors min-h-[44px]"
              >
                Got it
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
