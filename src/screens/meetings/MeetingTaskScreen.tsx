import React, { useMemo } from 'react';
import { TaskFormView } from '../add/components/TaskFormView.tsx';
import { useGoBack, useMeeting } from './useMeeting.ts';

/** "Tugas baru" dari pertemuan: form yang sama, mata kuliahnya sudah pasti. */
export function MeetingTaskScreen() {
  const goBack = useGoBack();
  const { data, item } = useMeeting();
  const course = data?.course;
  const courses = useMemo(() => (course ? [course] : []), [course]);
  if (!item) return null;
  return <TaskFormView availableCourses={courses} meeting={item} onBack={goBack} onSaved={goBack} />;
}
