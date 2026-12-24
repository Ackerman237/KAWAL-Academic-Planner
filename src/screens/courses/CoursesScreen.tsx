import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { View, Text, ScrollView, DeviceEventEmitter } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AlertTriangle, BookOpen, ChevronDown, Plus, Search } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { SearchModal } from '../search/SearchModal.tsx';
import {
  buildCoursesViewData,
  getCoursesFromDb,
} from '../../data/repositories/coursesRepo.ts';
import { getEventsFromDb } from '../../data/repositories/calendarRepo.ts';
import { getTasksFromDb } from '../../data/repositories/tasksRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { isoWeekday, localDateStr } from '../../domain/time.ts';
import { addDays } from '../../domain/homeSummary.ts';
import { CourseCard } from './components/CourseCard.tsx';
import { SemesterPickerSheet } from './components/SemesterPickerSheet.tsx';
import { useTutorialTarget } from '../../features/tutorial/tutorialTargets.ts';
import { useHeaderTop } from '../../components/ui/kawal/useHeaderTop.ts';
import { createStyles } from './courses.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

export default function CoursesScreen() {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, courses: layout, tasks } = theme.kawal;
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();
  // Jarak atas dipasang dari nilai yang sudah diketahui; SafeAreaView baru memasangnya sesudah bingkai pertama (isi melompat).
  const insets = useSafeAreaInsets();
  const headerTop = useHeaderTop() - insets.top;
  const [refreshKey, setRefreshKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);
    }, [])
  );

  const allSemesters = useMemo(() => getSemestersFromDb(), [refreshKey]);
  const activeSemester = useMemo(
    () => allSemesters.find((s) => s.isActive) ?? allSemesters[0],
    [allSemesters]
  );
  const [selectedSemesterId, setSelectedSemesterId] = useState<string | undefined>(undefined);
  const [isSemesterModalOpen, setIsSemesterModalOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const currentSemester = useMemo(() => {
    if (selectedSemesterId) {
      return allSemesters.find((s) => s.id === selectedSemesterId) ?? activeSemester;
    }
    return activeSemester;
  }, [allSemesters, selectedSemesterId, activeSemester]);

  const currentSemesterId = currentSemester?.id ?? 'sem-5';

  const viewData = useMemo(() => {
    return buildCoursesViewData({
      allCourses: getCoursesFromDb(currentSemesterId),
      allEvents: getEventsFromDb(currentSemesterId),
      allTasks: getTasksFromDb(currentSemesterId),
      semesterId: currentSemesterId,
      semesterEnd: currentSemester?.endDate,
    });
  }, [refreshKey, currentSemesterId, currentSemester?.endDate]);

  const scrollRef = useRef<ScrollView>(null);
  const addRef = useTutorialTarget<View>('courses-add');
  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('scrollToTop_courses', () => {
      scrollRef.current?.scrollTo({ y: 0, animated: true });
    });
    return () => sub.remove();
  }, []);

  const openAddCourse = () => {
    if (!activeSemester) {
      showAlert({ title: t('courses.attention'), message: t('courses.noActiveSemester') });
      return;
    }
    // Masuk ke semester yang sedang dilihat, bukan selalu semester aktif.
    router.push({ pathname: '/course-form', params: { semesterId: currentSemesterId } });
  };

  const openConflict = () => {
    const weekday = viewData.firstConflictWeekday;
    if (!weekday) {
      router.push('/(tabs)/calendar');
      return;
    }
    const today = localDateStr(Date.now());
    const date = addDays(today, (weekday - isoWeekday(today) + 7) % 7);
    router.push({ pathname: '/(tabs)/calendar', params: { date } });
  };

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top }]}>
      <FadeScrollView ref={scrollRef} contentContainerStyle={[styles.content, { paddingTop: headerTop }]} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.title} accessibilityRole="header">{t('courses.title')}</Text>
            <Text style={styles.subtitle}>
              {t('courses.summary', { courses: viewData.totalCourses, credits: viewData.totalCredits })}
            </Text>
          </View>
          <Pressable
            style={styles.headerSlot}
            onPress={() => setIsSearchOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('courses.searchA11y')}
          >
            <Search size={tasks.headerIcon} strokeWidth={2} color={colors.text} />
          </Pressable>
        </View>

        <View style={styles.periodRow}>
          <Pressable
            style={styles.period}
            onPress={() => setIsSemesterModalOpen(true)}
            accessibilityRole="button"
            accessibilityLabel={t('courses.pickSemesterA11y')}
          >
            <Text style={styles.periodText} numberOfLines={1}>
              {currentSemester?.name ?? t('courses.semester')}
            </Text>
            <ChevronDown size={layout.metaIcon} strokeWidth={2} color={colors.text} />
          </Pressable>
          <Pressable
            style={styles.add}
            onPress={openAddCourse}
            accessibilityRole="button"
            accessibilityLabel={t('courses.addNewA11y')}
            accessibilityHint={t('courses.addNewHint')}
          >
            <Plus size={layout.metaIcon} strokeWidth={2} color={colors.onPrimary} />
            <Text style={styles.addText}>{t('courses.addShort')}</Text>
          </Pressable>
        </View>

        {viewData.conflictCount > 0 && (
          <Pressable style={styles.conflict} onPress={openConflict} accessibilityRole="button">
            <AlertTriangle size={tasks.headerIcon} strokeWidth={2} color={colors.danger} />
            <View style={styles.conflictText}>
              <Text style={styles.conflictTitle}>
                {t('courses.conflictTitle', { count: viewData.conflictCount })}
              </Text>
              {!!viewData.conflictSummary && (
                <Text style={styles.conflictBody} numberOfLines={1}>{viewData.conflictSummary}</Text>
              )}
            </View>
          </Pressable>
        )}

        {viewData.courses.length === 0 ? (
          <View style={styles.empty}>
            <View style={styles.emptyTile}>
              <BookOpen size={layout.emptyIcon} strokeWidth={2} color={colors.primary} />
            </View>
            <Text style={styles.emptyTitle}>{t('courses.emptyTitle')}</Text>
            <Text style={styles.emptyBody}>{t('courses.emptySub')}</Text>
            <View ref={addRef} collapsable={false} style={styles.emptyAction}>
              <AppButton title={t('courses.addCourse')} size="md" onPress={openAddCourse} style={styles.emptyButton} />
            </View>
          </View>
        ) : (
          <View style={styles.list}>
            {viewData.courses.map((course) => (
              <CourseCard key={course.id} course={course} onPress={() => router.push(`/course/${course.id}`)} />
            ))}
          </View>
        )}
      </FadeScrollView>

      <SearchModal visible={isSearchOpen} onClose={() => setIsSearchOpen(false)} semesterId={currentSemesterId} />

      <SemesterPickerSheet
        visible={isSemesterModalOpen}
        semesters={allSemesters}
        selectedId={currentSemesterId}
        onSelect={setSelectedSemesterId}
        onManage={() => {
          setIsSemesterModalOpen(false);
          router.push('/settings/semester');
        }}
        onClose={() => setIsSemesterModalOpen(false)}
      />
      {alertElement}
    </View>
  );
}
