import React, { useMemo } from 'react';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { TaskFormView } from './components/TaskFormView.tsx';
import { ScheduleFormView } from './components/ScheduleFormView.tsx';
import { ExamFormView } from './components/ExamFormView.tsx';
import { PersonalActivityFormView } from './components/PersonalActivityFormView.tsx';

export default function AddActionSheetScreen() {
  const router = useRouter();
  const { type } = useLocalSearchParams<{ type?: string }>();
  const activeSemester = useMemo(() => {
    const sems = getSemestersFromDb();
    return sems.find((s) => s.isActive) ?? sems[0];
  }, []);
  const availableCourses = useMemo(() => getCoursesFromDb(activeSemester?.id), [activeSemester]);

  const handleBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)');
    }
  };

  // 1. Jadwal Kuliah Mingguan
  if (type === 'schedule') {
    return (
      <ScheduleFormView
        availableCourses={availableCourses}
        onBack={handleBack}
        onSaved={() => router.replace('/(tabs)/calendar')}
      />
    );
  }

  // 2. Ujian / Praktikum
  if (type === 'exam') {
    return (
      <ExamFormView
        availableCourses={availableCourses}
        onBack={handleBack}
        onSaved={() => router.replace('/(tabs)/calendar')}
      />
    );
  }

  // 3. Aktivitas Pribadi
  if (type === 'personal') {
    return (
      <PersonalActivityFormView
        onBack={handleBack}
        onSaved={() => router.replace('/(tabs)/calendar')}
      />
    );
  }

  // 4. Tugas Baru (Default)
  return (
    <TaskFormView
      availableCourses={availableCourses}
      onBack={handleBack}
      onSaved={() => router.replace('/(tabs)/tasks')}
    />
  );
}
