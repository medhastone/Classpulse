'use client';

import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
  title: string;
  description: string;
  confirmLabel?: string;
  loading?: boolean;
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Delete',
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidthClass="max-w-md">
      <div className="flex items-start gap-3.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-red-50 dark:bg-red-950/40 text-[#C4332B]">
          <AlertTriangle className="h-5 w-5" />
        </div>
        <p className="text-sm text-[#55655C] dark:text-[#9EB0A6] leading-relaxed">{description}</p>
      </div>
      <div className="mt-6 flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={loading}
          className="rounded-xl border border-[#E2E7E4] dark:border-[#25342C] px-4 py-2.5 text-sm font-medium text-[#202B25] dark:text-[#EDF3EF] hover:bg-[#F0F4F1] dark:hover:bg-[#25342C] transition-colors min-h-[44px] whitespace-nowrap"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={loading}
          className="rounded-xl bg-[#C4332B] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#A62821] disabled:opacity-60 transition-colors min-h-[44px] whitespace-nowrap"
        >
          {loading ? 'Removing...' : confirmLabel}
        </button>
      </div>
    </Modal>
  );
}
