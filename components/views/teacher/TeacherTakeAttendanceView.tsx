'use client';

import React from 'react';
import { AttendanceMarkerPanel } from '@/components/views/owner/OwnerAttendanceView';
import { useTeacherScope } from '@/components/views/teacher/TeacherHomeView';

export function TeacherTakeAttendanceView() {
  const { currentTeacher, myBatches } = useTeacherScope();

  return (
    <AttendanceMarkerPanel
      availableBatches={myBatches}
      markedByName={currentTeacher?.fullName || 'Teacher'}
      markedById={currentTeacher?.id || 'tch_priya'}
      heading="Take attendance"
      subheading="Select your batch, mark each student Present, Absent, or Late in seconds, and save."
    />
  );
}
