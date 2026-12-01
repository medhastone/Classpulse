'use client';

import React from 'react';
import { Check, Clock, X, CircleAlert, PauseCircle } from 'lucide-react';

type StatusVariant =
  | 'present'
  | 'absent'
  | 'late'
  | 'unmarked'
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'open'
  | 'contacted'
  | 'resolved'
  | 'active'
  | 'inactive'
  | 'paused';

const STATUS_MAP: Record<
  StatusVariant,
  { label: string; colorClass: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  present: { label: 'Present', colorClass: 'text-[#1E7A4C] dark:text-[#4BC485]', Icon: Check },
  absent: { label: 'Absent', colorClass: 'text-[#C4332B] dark:text-[#F0726B]', Icon: X },
  late: { label: 'Late', colorClass: 'text-[#B86E00] dark:text-[#F0B44C]', Icon: Clock },
  unmarked: { label: 'Not marked', colorClass: 'text-[#55655C] dark:text-[#9EB0A6]', Icon: CircleAlert },
  pending: { label: 'Pending', colorClass: 'text-[#B86E00] dark:text-[#F0B44C]', Icon: Clock },
  approved: { label: 'Approved', colorClass: 'text-[#1E7A4C] dark:text-[#4BC485]', Icon: Check },
  rejected: { label: 'Declined', colorClass: 'text-[#C4332B] dark:text-[#F0726B]', Icon: X },
  open: { label: 'Needs call', colorClass: 'text-[#C4332B] dark:text-[#F0726B]', Icon: CircleAlert },
  contacted: { label: 'Contacted', colorClass: 'text-[#B86E00] dark:text-[#F0B44C]', Icon: Clock },
  resolved: { label: 'Completed', colorClass: 'text-[#1E7A4C] dark:text-[#4BC485]', Icon: Check },
  active: { label: 'Active', colorClass: 'text-[#1E7A4C] dark:text-[#4BC485]', Icon: Check },
  inactive: { label: 'Inactive', colorClass: 'text-[#55655C] dark:text-[#9EB0A6]', Icon: PauseCircle },
  paused: { label: 'Inactive', colorClass: 'text-[#55655C] dark:text-[#9EB0A6]', Icon: PauseCircle },
};

export function StatusText({
  status,
  customLabel,
}: {
  status: StatusVariant;
  customLabel?: string;
}) {
  const cfg = STATUS_MAP[status];
  const Icon = cfg.Icon;
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold whitespace-nowrap ${cfg.colorClass}`}>
      <Icon className="h-4 w-4 shrink-0" />
      <span>{customLabel || cfg.label}</span>
    </span>
  );
}
