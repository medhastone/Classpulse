import React from 'react';
import { TeacherAreaClient } from '@/components/views/teacher/TeacherAreaClient';

export function generateStaticParams() {
  return [
    { section: [] },
    { section: ['home'] },
    { section: ['batches'] },
    { section: ['take-attendance'] },
    { section: ['today'] },
    { section: ['history'] },
    { section: ['leaves'] },
    { section: ['followups'] },
  ];
}

export default function TeacherAreaPage() {
  return <TeacherAreaClient />;
}
