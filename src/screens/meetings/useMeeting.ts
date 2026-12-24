import { useCallback, useMemo, useState } from 'react';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { EMPTY_CONTENT, getCourseMeetings } from '../../data/repositories/meetingsRepo.ts';

/** Pertemuan mata kuliah dari alamat layar, dibaca ulang setiap kali layar tampil. */
export function useCourseMeetings() {
  const { courseId } = useLocalSearchParams<{ courseId: string }>();
  const [refreshKey, setRefreshKey] = useState(0);
  const refresh = useCallback(() => setRefreshKey((key) => key + 1), []);
  useFocusEffect(refresh);
  const data = useMemo(() => (courseId ? getCourseMeetings(courseId) : null), [courseId, refreshKey]);
  return { data, refresh };
}

export function useMeeting() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, refresh } = useCourseMeetings();
  const item = data?.items.find((candidate) => candidate.id === id);
  return { data, item, content: (id && data?.contents.get(id)) || EMPTY_CONTENT, refresh };
}

export function useGoBack(): () => void {
  const router = useRouter();
  return useCallback(() => (router.canGoBack() ? router.back() : router.replace('/(tabs)/courses')), [router]);
}
