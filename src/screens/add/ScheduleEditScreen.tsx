import React, { useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getEventsFromDb } from '../../data/repositories/calendarRepo.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { currentEvents, seriesRootId } from '../../domain/scheduleEdit.ts';
import { ScheduleFormView } from './components/ScheduleFormView.tsx';
import { ExamFormView } from './components/ExamFormView.tsx';
import { PersonalActivityFormView } from './components/PersonalActivityFormView.tsx';

/** "Ubah jadwal": form yang sama dengan form tambahnya (kuliah, ujian, pribadi), terisi data lama. */
export default function ScheduleEditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  // Dibaca sekali saat dibuka, supaya isian tidak tertimpa ketika layar digambar ulang.
  const [data] = useState(() => {
    for (const semester of getSemestersFromDb()) {
      // Pertemuan lama pun membuka versi jadwal yang berlaku sekarang.
      const event = currentEvents(getEventsFromDb(semester.id)).find(
        (item) => seriesRootId(item.id) === seriesRootId(id)
      );
      if (event) return { event, courses: getCoursesFromDb(semester.id) };
    }
    return null;
  });

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/calendar'));

  if (!data) return null;

  if (data.event.kind === 'PERSONAL') {
    return <PersonalActivityFormView event={data.event} onBack={goBack} onSaved={goBack} />;
  }

  const Form = data.event.kind === 'LECTURE' ? ScheduleFormView : ExamFormView;
  return <Form availableCourses={data.courses} event={data.event} onBack={goBack} onSaved={goBack} />;
}
