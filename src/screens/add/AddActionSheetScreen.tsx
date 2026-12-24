import React, { useCallback, useMemo, useState } from 'react';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { TaskFormView } from './components/TaskFormView.tsx';
import { ScheduleFormView } from './components/ScheduleFormView.tsx';
import { ExamFormView } from './components/ExamFormView.tsx';
import { PersonalActivityFormView } from './components/PersonalActivityFormView.tsx';

export default function AddActionSheetScreen() {
  const router = useRouter();
  const { type, courseId } = useLocalSearchParams<{ type?: string; courseId?: string }>();
  const [refreshKey, setRefreshKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);
    }, [])
  );

  const activeSemester = useMemo(() => {
    const sems = getSemestersFromDb();
    return sems.find((s) => s.isActive) ?? sems[0];
  }, [refreshKey]);
  const availableCourses = useMemo(
    () => getCoursesFromDb(activeSemester?.id),
    [activeSemester, refreshKey]
  );

  // Mata kuliah yang diminta (mis. dari pencarian) ditaruh di depan supaya terpilih sejak awal.
  const taskCourses = useMemo(
    () => [...availableCourses].sort((a, b) => Number(b.id === courseId) - Number(a.id === courseId)),
    [availableCourses, courseId]
  );

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  if (type === 'schedule') {
    return (
      <ScheduleFormView
        availableCourses={availableCourses}
        onBack={handleBack}
        onSaved={() => router.replace('/(tabs)/calendar')}
      />
    );
  }

  if (type === 'exam' || type === 'practicum') {
    return (
      <ExamFormView
        key={type}
        kind={type === 'practicum' ? 'PRACTICUM' : 'EXAM'}
        availableCourses={availableCourses}
        onBack={handleBack}
        onSaved={() => router.replace('/(tabs)/calendar')}
      />
    );
  }

  if (type === 'personal') {
    return (
      <PersonalActivityFormView
        onBack={handleBack}
        onSaved={() => router.replace('/(tabs)/calendar')}
      />
    );
  }

  return (
    <TaskFormView
      key={courseId ?? 'new'}
      availableCourses={taskCourses}
      onBack={handleBack}
      onSaved={() => router.replace('/(tabs)/tasks')}
    />
  );
}
