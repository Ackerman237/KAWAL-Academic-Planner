import { isTactileEnabled } from '../../features/device/motion.ts';
import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { View, Text, ScrollView, DeviceEventEmitter } from 'react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useFocusEffect } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Search,
  SlidersHorizontal,
  AlertTriangle,
  Clock,
  Calendar as CalendarIcon,
  CheckCircle,
  Bell,
  Settings,
  Plus,
} from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import type { Task, TaskPriority } from '../../domain/types.ts';
import {
  buildTasksViewData,
  getTasksFromDb,
  toggleTaskDoneInDb,
  updateTaskDueAtInDb,
  type EnrichedTaskItem,
  type TasksTab,
} from '../../data/repositories/tasksRepo.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import { NotificationSettingsModal } from '../settings/NotificationSettingsModal.tsx';
import { Input } from '../../components/ui/Input.tsx';
import { KawalConfirmModal } from '../../components/ui/KawalConfirmModal.tsx';
import { KawalSearchOverlay } from '../../components/ui/KawalSearchOverlay.tsx';
import { TaskDetailModal, type TaskDetailModalTask } from './TaskDetailModal.tsx';
import { TaskFilterModal, type TaskFilterOptions } from './components/TaskFilterModal.tsx';
import { createStyles } from './tasks.styles.ts';

function PriorityIndicator({ priority }: { priority: TaskPriority }) {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const label =
    priority === 2 ? t('priority.high') : priority === 1 ? t('priority.medium') : t('priority.low');
  return (
    <View style={styles.priorityBadge}>
      <Text style={styles.priorityText}>{label}</Text>
      <View style={styles.priorityBarsContainer}>
        <View style={[styles.bar, { height: 5 }, styles.barFilled]} />
        <View
          style={[
            styles.bar,
            { height: 8 },
            priority >= 1 ? styles.barFilled : styles.barEmpty,
          ]}
        />
        <View
          style={[
            styles.bar,
            { height: 11 },
            priority === 2 ? styles.barFilled : styles.barEmpty,
          ]}
        />
      </View>
    </View>
  );
}

export default function TasksScreen() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TasksTab>('ALL');
  const [hideCompleted, setHideCompleted] = useState<boolean>(false);
  const [refreshKey, setRefreshKey] = useState(0);

  // Ambil semester aktif dari database
  const activeSemester = useMemo(() => {
    const sems = getSemestersFromDb();
    return sems.find((s) => s.isActive) ?? sems[0];
  }, [refreshKey]);

  const allCourses = useMemo(() => {
    return getCoursesFromDb(activeSemester?.id);
  }, [activeSemester, refreshKey]);

  const [tasks, setTasks] = useState<Task[]>(() => getTasksFromDb(activeSemester?.id));
  const [isNotifModalOpen, setIsNotifModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<TaskDetailModalTask | null>(null);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isNoFilterModalOpen, setIsNoFilterModalOpen] = useState(false);
  const [isNoCourseModalOpen, setIsNoCourseModalOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions>({
    courseId: null,
    priority: null,
    sortBy: 'deadline',
  });

  // Reset filter mata kuliah jika courseId tidak ada di daftar mata kuliah semester ini
  useEffect(() => {
    if (filterOptions.courseId !== null && !allCourses.some((c) => c.id === filterOptions.courseId)) {
      setFilterOptions((prev) => ({ ...prev, courseId: null }));
    }
  }, [allCourses, filterOptions.courseId]);

  const isFilterActive =
    filterOptions.courseId !== null ||
    filterOptions.priority !== null ||
    filterOptions.sortBy !== 'deadline';

  const scrollViewRef = useRef<ScrollView>(null);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('scrollToTop_tasks', () => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    });
    return () => sub.remove();
  }, []);
  // Sinkronisasi data tugas dari SQLite saat layar difokuskan
  useFocusEffect(
    useCallback(() => {
      const activeSem = getSemestersFromDb().find((s) => s.isActive) ?? getSemestersFromDb()[0];
      setTasks(getTasksFromDb(activeSem?.id));
      setRefreshKey((k) => k + 1);
    }, [])
  );

  useEffect(() => {
    setTasks(getTasksFromDb(activeSemester?.id));
  }, [activeSemester?.id]);

  // Toggle status selesai tugas: commit ke DB dulu, lalu baca ulang dari DB
  // agar status asli (mis. DOING) ikut pulih saat dibuka kembali.
  const toggleTaskStatus = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const isNowDone = task.status !== 'DONE';
    try {
      toggleTaskDoneInDb(taskId, isNowDone);
    } catch (err: any) {
      showAlert({ title: t('home.updateFailed'), message: err?.message || t('tasks.updateFailed'), variant: 'danger' });
      return;
    }
    setTasks(getTasksFromDb(activeSemester?.id));
  };

  // Hitung view data secara reaktif
  const viewData = useMemo(() => {
    return buildTasksViewData({
      allTasks: tasks,
      allCourses: allCourses,
      semesterId: activeSemester?.id ?? '',
      nowTime: Date.now(),
    });
  }, [tasks, allCourses, activeSemester]);

  const applyFilterAndSort = useCallback(
    (items: EnrichedTaskItem[]) => {
      let result = items;
      if (filterOptions.courseId !== null) {
        result = result.filter((t) => t.courseId === filterOptions.courseId);
      }
      if (filterOptions.priority !== null) {
        result = result.filter((t) => t.priority === filterOptions.priority);
      }
      if (filterOptions.sortBy === 'priority') {
        result = [...result].sort((a, b) => b.priority - a.priority);
      } else if (filterOptions.sortBy === 'course') {
        result = [...result].sort((a, b) => (a.courseName || '').localeCompare(b.courseName || ''));
      }
      return result;
    },
    [filterOptions]
  );

  const displayedOverdueTasks = useMemo(
    () => applyFilterAndSort(viewData.overdueTasks),
    [applyFilterAndSort, viewData.overdueTasks]
  );
  const displayedThisWeekTasks = useMemo(
    () => applyFilterAndSort(viewData.thisWeekTasks),
    [applyFilterAndSort, viewData.thisWeekTasks]
  );
  const displayedLaterTasks = useMemo(
    () => applyFilterAndSort(viewData.laterTasks),
    [applyFilterAndSort, viewData.laterTasks]
  );
  const displayedDoneTasks = useMemo(
    () => applyFilterAndSort(viewData.doneTasks),
    [applyFilterAndSort, viewData.doneTasks]
  );
  const displayedUrgentTasks = useMemo(
    () => applyFilterAndSort(viewData.urgentTasks),
    [applyFilterAndSort, viewData.urgentTasks]
  );

  // Render kartu tugas aktif
  const renderTaskCard = (task: EnrichedTaskItem, isOverdue: boolean = false) => {
    const courseColor =
      THEME.colors.course[
        (task.courseColorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'
      ] ?? THEME.colors.periwinkle;

    return (
      <View key={task.id} style={styles.taskCard}>
        <View style={styles.taskCardTopRow}>
          <Checkbox
            checked={false}
            onToggle={() => toggleTaskStatus(task.id)}
          />
          <Pressable
            style={styles.taskMainCol}
            onPress={() => setSelectedTask(task)}
            accessibilityRole="button"
            accessibilityLabel={t('tasks.openDetailA11y', { title: task.title })}
          >
            {/* Meta row: Course & Priority */}
            <View style={styles.taskMetaRow}>
              <View
                style={[
                  styles.courseBadge,
                  { backgroundColor: courseColor },
                ]}
              >
                <Text numberOfLines={1} style={styles.courseBadgeText}>
                  {task.courseName ?? t('tasks.general')}
                </Text>
              </View>
              <PriorityIndicator priority={task.priority} />
            </View>

            {/* Title */}
            <Text style={styles.taskTitle}>{task.title}</Text>

            {/* Due date row */}
            <View style={styles.dueRow}>
              {isOverdue ? (
                <>
                  <Clock size={14} color={THEME.colors.coralInk} strokeWidth={2.5} />
                  <Text style={styles.dueTextOverdue}>
                    {task.formattedDue} ({task.overdueText})
                  </Text>
                </>
              ) : (
                <>
                  <Clock size={14} color={THEME.colors.muted} strokeWidth={2} />
                  <Text style={styles.dueTextNormal}>{task.formattedDue}</Text>
                </>
              )}
            </View>
          </Pressable>
        </View>

        {/* Quick action buttons untuk kartu Overdue */}
        {isOverdue && (
          <View style={styles.quickActionsRow}>
            <Pressable
              style={({ pressed }) => [
                styles.rescheduleButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
              ]}
              onPress={() => {
                const found = tasks.find((t) => t.id === task.id);
                if (found) {
                  setSelectedTask({
                    ...found,
                    courseName: task.courseName,
                    courseColorKey: task.courseColorKey,
                  });
                }
              }}
              accessibilityLabel={t('tasks.rescheduleA11y')}
            >
              <Text style={styles.rescheduleButtonText}>{t('tasks.reschedule')}</Text>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.completeQuickButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 2 }, { translateY: 2 }] },
              ]}
              onPress={() => toggleTaskStatus(task.id)}
              accessibilityLabel={t('tasks.completeA11y')}
            >
              <Text style={styles.completeQuickButtonText}>{t('tasks.complete')}</Text>
            </Pressable>
          </View>
        )}
      </View>
    );
  };

  // Render kartu tugas yang sudah selesai
  const renderCompletedCard = (task: EnrichedTaskItem) => {
    const courseColor =
      THEME.colors.course[
        (task.courseColorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'
      ] ?? THEME.colors.periwinkle;

    return (
      <View key={task.id} style={styles.taskCardCompleted}>
        <View style={styles.taskCardTopRow}>
          <Checkbox
            checked={true}
            onToggle={() => toggleTaskStatus(task.id)}
          />
          <Pressable
            style={styles.taskMainCol}
            onPress={() => setSelectedTask(task)}
            accessibilityRole="button"
            accessibilityLabel={t('tasks.openDetailA11y', { title: task.title })}
          >
            <View style={styles.taskMetaRow}>
              <View
                style={[
                  styles.courseBadge,
                  { backgroundColor: courseColor, opacity: 0.75 },
                ]}
              >
                <Text numberOfLines={1} style={styles.courseBadgeText}>
                  {task.courseName ?? t('tasks.general')}
                </Text>
              </View>
              <View style={styles.donePill}>
                <Text style={styles.donePillText}>{t('tasks.donePill')}</Text>
              </View>
            </View>

            <Text style={styles.taskTitleDone}>{task.title}</Text>
          </Pressable>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* 1. Header (Fixed Height 64px, Posisi Terkunci) */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>{t('tasks.title')}</Text>
          <View style={styles.activeCountBadge}>
            <Text style={styles.activeCountText}>
              {t('tasks.activeCount', { count: viewData.totalActiveCount })}
            </Text>
          </View>
        </View>
        <View style={styles.headerActions}>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              isFilterActive && { backgroundColor: THEME.colors.primary },
              (viewData.totalActiveCount + viewData.doneTasks.length === 0) && styles.iconButtonDisabled,
              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('tasks.filterA11y')}
            onPress={() => {
              if (viewData.totalActiveCount + viewData.doneTasks.length === 0) {
                setIsNoFilterModalOpen(true);
                return;
              }
              setIsFilterModalOpen(true);
            }}
          >
            <SlidersHorizontal
              size={18}
              color={
                viewData.totalActiveCount + viewData.doneTasks.length === 0
                  ? THEME.colors.muted
                  : THEME.colors.ink
              }
              strokeWidth={2.5}
            />
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              isSearchOpen && { backgroundColor: THEME.colors.primary },
              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('tasks.searchA11y')}
            onPress={() => setIsSearchOpen((prev) => !prev)}
          >
            <Search size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('home.notifLabel')}
            onPress={() => setIsNotifModalOpen(true)}
          >
            <Bell size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
          <Pressable
            style={({ pressed }) => [
              styles.iconButton,
              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('home.settingsLabel')}
            onPress={() => router.push('/settings')}
          >
            <Settings size={18} color={THEME.colors.ink} strokeWidth={2.5} />
          </Pressable>
        </View>
      </View>

      {/* Overlay Pencarian Akademik Global Universal */}
      <KawalSearchOverlay
        visible={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        semesterId={activeSemester?.id}
      />

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >

        {/* 2. Segmented Control Tabs */}
        <View style={styles.tabsContainer} accessibilityRole="tablist">
          <Pressable
            onPress={() => setActiveTab('ALL')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'ALL' }}
            accessibilityLabel={t('tasks.tabAllA11y', { count: viewData.totalActiveCount })}
            style={({ pressed }) => [
              styles.tabButton,
              activeTab === 'ALL' && styles.tabButtonActive,
              pressed &&
                activeTab !== 'ALL' && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'ALL' && styles.tabTextActive,
              ]}
            >
              {t('tasks.tabAll', { count: viewData.totalActiveCount })}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('URGENT')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'URGENT' }}
            accessibilityLabel={t('tasks.tabUrgentA11y', { count: viewData.urgentCount })}
            style={({ pressed }) => [
              styles.tabButton,
              activeTab === 'URGENT' && styles.tabButtonActive,
              pressed &&
                activeTab !== 'URGENT' && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'URGENT' && styles.tabTextActive,
              ]}
            >
              {t('tasks.tabUrgent', { count: viewData.urgentCount })}
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setActiveTab('DONE')}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeTab === 'DONE' }}
            accessibilityLabel={t('tasks.tabDoneA11y', { count: viewData.doneCount })}
            style={({ pressed }) => [
              styles.tabButton,
              activeTab === 'DONE' && styles.tabButtonActive,
              pressed &&
                activeTab !== 'DONE' && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
          >
            <Text
              style={[
                styles.tabText,
                activeTab === 'DONE' && styles.tabTextActive,
              ]}
            >
              {t('tasks.tabDone', { count: viewData.doneCount })}
            </Text>
          </Pressable>
        </View>

        {/* 3. Tab: SEMUA */}
        {activeTab === 'ALL' && (
          <>
            {/* Section A: Terlambat */}
            {displayedOverdueTasks.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <View style={styles.overdueHeaderBadge}>
                    <AlertTriangle size={14} color={THEME.colors.onCoral} strokeWidth={2.5} />
                    <Text style={styles.overdueHeaderText}>
                      {t('tasks.sectionOverdue', { count: displayedOverdueTasks.length })}
                    </Text>
                  </View>
                  <View style={styles.sectionDividerLine} />
                </View>

                <View style={styles.taskCardList}>
                  {displayedOverdueTasks.map((t) => renderTaskCard(t, true))}
                </View>
              </View>
            )}

            {/* Section B: Minggu Ini */}
            {displayedThisWeekTasks.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionHeaderTitle}>
                    {t('tasks.sectionThisWeek', { count: displayedThisWeekTasks.length })}
                  </Text>
                  <View style={styles.sectionDividerLine} />
                </View>

                <View style={styles.taskCardList}>
                  {displayedThisWeekTasks.map((t) => renderTaskCard(t, false))}
                </View>
              </View>
            )}

            {/* Section C: Nanti */}
            {displayedLaterTasks.length > 0 && (
              <View style={styles.section}>
                <View style={styles.sectionHeaderRow}>
                  <Text style={styles.sectionHeaderTitle}>
                    {t('tasks.sectionLater', { count: displayedLaterTasks.length })}
                  </Text>
                  <View style={styles.sectionDividerLine} />
                </View>

                <View style={styles.taskCardList}>
                  {displayedLaterTasks.map((t) => renderTaskCard(t, false))}
                </View>
              </View>
            )}

            {/* Section D: Telah Selesai */}
            {displayedDoneTasks.length > 0 && (
              <View style={styles.section}>
                <View style={styles.completedHeaderRow}>
                  <View style={styles.completedTitleGroup}>
                    <Text style={styles.completedHeaderText}>
                      {t('tasks.sectionDone', { count: displayedDoneTasks.length })}
                    </Text>
                    <CheckCircle size={16} color={THEME.colors.muted} strokeWidth={2.5} />
                  </View>
                  <Pressable onPress={() => setHideCompleted((prev) => !prev)}>
                    <Text style={styles.toggleHideText}>
                      {hideCompleted ? t('tasks.show') : t('tasks.hide')}
                    </Text>
                  </Pressable>
                </View>

                {!hideCompleted && (
                  <View style={styles.taskCardList}>
                    {displayedDoneTasks.map((t) => renderCompletedCard(t))}
                  </View>
                )}
              </View>
            )}

            {/* Empty state jika semua kosong */}
            {displayedOverdueTasks.length === 0 &&
              displayedThisWeekTasks.length === 0 &&
              displayedLaterTasks.length === 0 &&
              displayedDoneTasks.length === 0 && (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>
                  {isFilterActive
                    ? t('tasks.emptyFiltered')
                    : tasks.length === 0
                    ? allCourses.length === 0
                      ? t('tasks.emptyNoCourse')
                      : t('tasks.emptyNoTask')
                    : t('tasks.emptyAllDone')}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {isFilterActive
                    ? t('tasks.emptyFilteredSub')
                    : tasks.length === 0
                    ? allCourses.length === 0
                      ? t('tasks.emptyNoCourseSub')
                      : t('tasks.emptyNoTaskSub')
                    : t('tasks.emptyAllDoneSub')}
                </Text>
                {tasks.length === 0 && !isFilterActive && (
                  <Pressable
                    onPress={() => {
                      if (allCourses.length === 0) {
                        router.push('/(tabs)/courses');
                        return;
                      }
                      router.push('/(tabs)/add?type=task');
                    }}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 6,
                      backgroundColor: THEME.colors.primary,
                      borderWidth: THEME.shapes.border.width,
                      borderColor: THEME.colors.line,
                      borderRadius: THEME.shapes.radius.input,
                      paddingVertical: 8,
                      paddingHorizontal: 14,
                      marginTop: 12,
                      alignSelf: 'center',
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={allCourses.length === 0 ? t('tasks.addCourseA11y') : t('tasks.addTaskA11y')}
                  >
                    <Plus size={15} color={THEME.colors.onPrimary} strokeWidth={2.5} />
                    <Text
                      style={{
                        fontFamily: THEME.typography.fonts.headline,
                        fontSize: 12,
                        fontWeight: '600',
                        color: THEME.colors.ink,
                      }}
                    >
                      {allCourses.length === 0 ? t('tasks.addCourse') : t('tasks.addTask')}
                    </Text>
                  </Pressable>
                )}
              </View>
            )}
          </>
        )}

        {/* 4. Tab: MENDESAK */}
        {activeTab === 'URGENT' && (
          <View style={styles.section}>
            {displayedUrgentTasks.length > 0 ? (
              <View style={styles.taskCardList}>
                {displayedUrgentTasks.map((t) =>
                  renderTaskCard(t, Boolean(t.overdueText))
                )}
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>{t('tasks.urgentEmptyTitle')}</Text>
                <Text style={styles.emptySubtitle}>
                  {t('tasks.urgentEmptySub')}
                </Text>
              </View>
            )}
          </View>
        )}

        {/* 5. Tab: SELESAI */}
        {activeTab === 'DONE' && (
          <View style={styles.section}>
            {displayedDoneTasks.length > 0 ? (
              <View style={styles.taskCardList}>
                {displayedDoneTasks.map((t) => renderCompletedCard(t))}
              </View>
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyTitle}>{t('tasks.doneEmptyTitle')}</Text>
                <Text style={styles.emptySubtitle}>
                  {t('tasks.doneEmptySub')}
                </Text>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Detail tugas: tenggat, catatan, tandai selesai */}
      <TaskDetailModal
        task={selectedTask}
        visible={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onToggleDone={(t) => toggleTaskStatus(t.id)}
        onTaskUpdated={(updated) =>
          setTasks((prev) => prev.map((t) => (t.id === updated.id ? { ...t, ...updated } : t)))
        }
      />

      {/* Modal Filter Tugas */}
      <TaskFilterModal
        visible={isFilterModalOpen}
        courses={allCourses}
        filters={filterOptions}
        onApply={setFilterOptions}
        onClose={() => setIsFilterModalOpen(false)}
      />

      {/* Modal Pengaturan Alarm & Notifikasi */}
      <NotificationSettingsModal
        visible={isNotifModalOpen}
        onClose={() => setIsNotifModalOpen(false)}
      />

      {/* Modal Peringatan: Tidak Ada Tugas untuk Difilter */}
      <KawalConfirmModal
        visible={isNoFilterModalOpen}
        title={t('tasks.noFilterTitle')}
        message={t('tasks.noFilterMsg')}
        variant="info"
        confirmLabel={allCourses.length === 0 ? t('tasks.plusAddCourse') : t('tasks.plusAddTask')}
        cancelLabel={t('tasks.close')}
        onConfirm={() => {
          setIsNoFilterModalOpen(false);
          if (allCourses.length === 0) {
            router.push('/(tabs)/courses');
            return;
          }
          router.push('/(tabs)/add?type=task');
        }}
        onCancel={() => setIsNoFilterModalOpen(false)}
      />

      {/* Modal Peringatan: Tidak Ada Mata Kuliah untuk Tambah Tugas */}
      <KawalConfirmModal
        visible={isNoCourseModalOpen}
        title={t('tasks.needCourseTitle')}
        message={t('tasks.needCourseMsg')}
        variant="warning"
        confirmLabel={t('tasks.plusAddCourse')}
        cancelLabel={t('tasks.later')}
        onConfirm={() => {
          setIsNoCourseModalOpen(false);
          router.push('/(tabs)/courses');
        }}
        onCancel={() => setIsNoCourseModalOpen(false)}
      />
      {alertElement}
    </SafeAreaView>
  );
}
