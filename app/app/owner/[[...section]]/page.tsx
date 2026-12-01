import React from 'react';
import { OwnerAreaClient } from '@/components/views/owner/OwnerAreaClient';

export function generateStaticParams() {
  return [
    { section: [] },
    { section: ['home'] },
    { section: ['students'] },
    { section: ['parents'] },
    { section: ['teachers'] },
    { section: ['batches'] },
    { section: ['attendance'] },
    { section: ['reports'] },
    { section: ['notifications'] },
    { section: ['settings'] },
  ];
}

export default function OwnerAreaPage() {
  return <OwnerAreaClient />;
}
