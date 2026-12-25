import React, { useState } from 'react';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { getTasksFromDb } from '../../data/repositories/tasksRepo.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { getRemindersFromDb } from '../../data/repositories/remindersRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { taskToDraft } from '../../domain/taskForm.ts';
import { TaskFormView } from './components/TaskFormView.tsx';

/** "Ubah tugas": form yang sama dengan "Tugas baru", terisi data lama. */
export default function TaskEditScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  // Dibaca sekali saat dibuka, supaya isian tidak tertimpa ketika layar digambar ulang.
  const [data] = useState(() => {
    // Tugas bisa berasal dari semester lama, jadi cari di semua semester.
    for (const semester of getSemestersFromDb()) {
      const task = getTasksFromDb(semester.id).find((item) => item.id === id);
      if (!task) continue;
      const reminders = getRemindersFromDb().filter((r) => r.taskId === task.id && r.isEnabled);
      return {
        task,
        courses: getCoursesFromDb(semester.id),
        draft: taskToDraft(task, reminders.map((r) => ({ offsetMin: r.offsetMin, channel: r.channel }))),
      };
    }
    return null;
  });

  const goBack = () => (router.canGoBack() ? router.back() : router.replace('/(tabs)/tasks'));

  // Tugasnya sudah dihapus, misalnya dibuka dari widget yang belum diperbarui.
  if (!data) return <Redirect href="/(tabs)/tasks" />;

  return <TaskFormView availableCourses={data.courses} task={data.task} initialDraft={data.draft} onBack={goBack} onSaved={goBack} />;
}
