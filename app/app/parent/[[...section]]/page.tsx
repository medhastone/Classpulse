import React from 'react';
import { ParentAreaClient } from '@/components/views/parent/ParentAreaClient';

export function generateStaticParams() {
  return [
    { section: [] },
    { section: ['home'] },
    { section: ['children'] },
    { section: ['today'] },
    { section: ['history'] },
    { section: ['leaves'] },
    { section: ['notifications'] },
    { section: ['profile'] },
  ];
}

export default function ParentAreaPage() {
  return <ParentAreaClient />;
}
