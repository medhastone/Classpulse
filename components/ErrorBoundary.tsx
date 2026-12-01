'use client';

import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Something went wrong while loading your coaching data.';
    if (error?.message) {
      try {
        const parsed = JSON.parse(error.message) as { error?: string; operationType?: string };
        if (parsed.error?.toLowerCase().includes('permission')) {
          readable = 'You do not have permission to access this record. Please sign in again or check your role.';
        } else if (parsed.error?.toLowerCase().includes('quota')) {
          readable = 'Daily database limit reached. Quota resets tomorrow.';
        }
      } catch {
        if (error.message.toLowerCase().includes('quota')) {
          readable = 'Daily database limit reached. Quota resets tomorrow.';
        }
      }
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error) {
    console.error('ClassPulse ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-[#F7F8F6] dark:bg-[#101714] px-4">
          <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#17211C] border border-[#E2E7E4] dark:border-[#25342C] p-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/50 text-[#C4332B]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <h2 className="text-xl font-semibold text-[#202B25] dark:text-[#EDF3EF]">
              Unable to load this screen
            </h2>
            <p className="mt-2 text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => {
                this.setState({ hasError: false, message: '' });
                if (typeof window !== 'undefined') window.location.reload();
              }}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#26734D] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#1E5C3D] transition-colors whitespace-nowrap"
            >
              <RefreshCw className="h-4 w-4" />
              Reload ClassPulse
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
