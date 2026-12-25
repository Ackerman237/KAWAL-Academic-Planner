import React, { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { View, Text, ScrollView, DeviceEventEmitter, BackHandler } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useHeaderTop } from '../../components/ui/kawal/useHeaderTop.ts';
import { useRouter, useFocusEffect } from 'expo-router';
import { useWidgetDone } from '../../features/widget/useWidgetDone.ts';
import { useTranslation } from 'react-i18next';
import { Archive, Search, SlidersHorizontal } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppChip } from '../../components/ui/kawal/AppChip.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { useNavBar } from '../../components/ui/useNavBar.ts';
import type { Task } from '../../domain/types.ts';
import {
  buildTasksViewData,
  getTasksFromDb,
  toggleTaskDoneInDb,
  type EnrichedTaskItem,
  type TasksTab,
} from '../../data/repositories/tasksRepo.ts';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import { getSemestersFromDb } from '../../data/repositories/semestersRepo.ts';
import {
  getTaskArchivePreference,
  getManuallyArchivedTaskIds,
  archiveTasksManually,
} from '../../data/repositories/taskArchiveRepo.ts';
import { layoutAnimateNext } from '../../features/device/motion.ts';
import { NAV_COVERED_EVENT } from '../../features/device/navEvents.ts';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppDialog } from '../../components/ui/kawal/AppDialog.tsx';
import { SearchModal } from '../search/SearchModal.tsx';
import { reconcileAlarmQueue } from '../../data/repositories/alarmQueueRepo.ts';
import { TaskDetailModal, type TaskDetailModalTask } from './TaskDetailModal.tsx';
import { TaskFilterModal } from './components/TaskFilterModal.tsx';
import { FilterChips } from './components/FilterChips.tsx';
import {
  DEFAULT_TASK_FILTERS,
  filterAndSortTasks,
  isTaskFilterActive,
  nearestTaskOfType,
  type TaskFilterOptions,
} from '../../domain/taskFilter.ts';
import { DoneTaskCard, TaskCard } from './components/TaskCard.tsx';
import { TasksEmpty } from './components/TasksEmpty.tsx';
import { ScreenTips } from '../../features/tutorial/ScreenTips.tsx';
import { useTutorialTarget } from '../../features/tutorial/tutorialTargets.ts';
import { createStyles } from './tasks.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

export default function TasksScreen() {
  const { theme } = useTheme();
  const { colors, tasks: layout } = theme.kawal;
  const styles = useThemedStyles(createStyles);
  const { bottom: navBottom, clearance: navClearance } = useNavBar();
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();
  // Jarak atas dipasang dari nilai yang sudah diketahui; SafeAreaView baru memasangnya sesudah bingkai pertama (isi melompat).
  const insets = useSafeAreaInsets();
  const headerTop = useHeaderTop() - insets.top;
  const [activeTab, setActiveTab] = useState<TasksTab>('ALL');
  const [isSelecting, setIsSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);

  const activeSemester = useMemo(() => {
    const sems = getSemestersFromDb();
    return sems.find((s) => s.isActive) ?? sems[0];
  }, [refreshKey]);

  const allCourses = useMemo(() => {
    return getCoursesFromDb(activeSemester?.id);
  }, [activeSemester, refreshKey]);

  const [tasks, setTasks] = useState<Task[]>(() => getTasksFromDb(activeSemester?.id));
  const [selectedTask, setSelectedTask] = useState<TaskDetailModalTask | null>(null);
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [isNoFilterModalOpen, setIsNoFilterModalOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [filterOptions, setFilterOptions] = useState<TaskFilterOptions>(DEFAULT_TASK_FILTERS);

  useEffect(() => {
    if (filterOptions.courseId !== null && !allCourses.some((c) => c.id === filterOptions.courseId)) {
      setFilterOptions((prev) => ({ ...prev, courseId: null }));
    }
  }, [allCourses, filterOptions.courseId]);

  const isFilterActive = isTaskFilterActive(filterOptions);

  const scrollViewRef = useRef<ScrollView>(null);
  const listRef = useTutorialTarget<View>('tasks-list');
  const tabsRef = useTutorialTarget<View>('tasks-tabs');

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('scrollToTop_tasks', () => {
      scrollViewRef.current?.scrollTo({ y: 0, animated: true });
    });
    return () => sub.remove();
  }, []);

  const stopSelecting = useCallback(() => {
    setIsSelecting(false);
    setSelectedIds([]);
  }, []);

  useFocusEffect(
    useCallback(() => {
      const activeSem = getSemestersFromDb().find((s) => s.isActive) ?? getSemestersFromDb()[0];
      setTasks(getTasksFromDb(activeSem?.id));
      setRefreshKey((k) => k + 1);
      return stopSelecting;
    }, [stopSelecting])
  );

  useEffect(() => {
    setTasks(getTasksFromDb(activeSemester?.id));
  }, [activeSemester?.id]);

  useWidgetDone(useCallback(() => {
    setTasks(getTasksFromDb(activeSemester?.id));
  }, [activeSemester?.id]));

  // Mode pilih menutup navbar, dan tombol kembali keluar dari mode itu dulu.
  useEffect(() => {
    DeviceEventEmitter.emit(NAV_COVERED_EVENT, isSelecting);
    if (!isSelecting) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      stopSelecting();
      return true;
    });
    return () => sub.remove();
  }, [isSelecting, stopSelecting]);

  const toggleTaskStatus = (taskId: string) => {
    const task = tasks.find((item) => item.id === taskId);
    if (!task) return;
    try {
      toggleTaskDoneInDb(taskId, task.status !== 'DONE');
    } catch (err: any) {
      showAlert({ title: t('home.updateFailed'), message: err?.message || t('tasks.updateFailed') });
      return;
    }
    setTasks(getTasksFromDb(activeSemester?.id));
    reconcileAlarmQueue();
  };

  const viewData = useMemo(() => {
    return buildTasksViewData({
      allTasks: tasks,
      allCourses: allCourses,
      semesterId: activeSemester?.id ?? '',
      nowTime: Date.now(),
      archivePolicy: getTaskArchivePreference(),
      manuallyArchivedIds: getManuallyArchivedTaskIds(),
    });
  }, [tasks, allCourses, activeSemester, refreshKey]);

  const applyFilters = (items: EnrichedTaskItem[], filters: TaskFilterOptions = filterOptions) =>
    filterAndSortTasks(items, filters, Date.now());

  const overdueTasks = applyFilters(viewData.overdueTasks);
  const thisWeekTasks = applyFilters(viewData.thisWeekTasks);
  const laterTasks = applyFilters(viewData.laterTasks);
  const doneTasks = applyFilters(viewData.doneTasks);
  const urgentTasks = applyFilters(viewData.urgentTasks);

  // Semua tugas tab ini sebelum disaring, untuk hitungan hasil dan daftar "tersembunyi".
  const tabTasks =
    activeTab === 'DONE'
      ? viewData.doneTasks
      : activeTab === 'URGENT'
        ? viewData.urgentTasks
        : [...viewData.overdueTasks, ...viewData.thisWeekTasks, ...viewData.laterTasks];
  const shownTasks = applyFilters(tabTasks);
  const shownIds = new Set(shownTasks.map((item) => item.id));
  const hiddenTasks = activeTab === 'DONE' ? [] : tabTasks.filter((item) => !shownIds.has(item.id));
  const resetFilters = () => setFilterOptions(DEFAULT_TASK_FILTERS);

  const toggleSelection = (taskId: string) => {
    setSelectedIds((prev) =>
      prev.includes(taskId) ? prev.filter((id) => id !== taskId) : [...prev, taskId]
    );
  };

  const startSelecting = (taskId: string) => {
    setIsSelecting(true);
    setSelectedIds([taskId]);
  };

  const handleArchive = () => {
    if (selectedIds.length === 0) return;
    layoutAnimateNext();
    archiveTasksManually(selectedIds);
    stopSelecting();
    setRefreshKey((k) => k + 1);
  };

  const handleFilterPress = () => {
    if (viewData.totalActiveCount + viewData.doneTasks.length === 0) {
      setIsNoFilterModalOpen(true);
      return;
    }
    setIsFilterModalOpen(true);
  };

  // Kartu paling atas adalah yang disorot tur awal.
  const firstTaskId = (activeTab === 'URGENT' ? urgentTasks : [...overdueTasks, ...thisWeekTasks, ...laterTasks])[0]?.id;

  const renderTaskCard = (task: EnrichedTaskItem) => (
    <View key={task.id} ref={task.id === firstTaskId ? listRef : undefined} collapsable={false}>
      <TaskCard
        task={task}
        onOpen={() => setSelectedTask(task)}
        onToggle={() => toggleTaskStatus(task.id)}
        onReschedule={task.overdueText ? () => setSelectedTask(task) : undefined}
      />
    </View>
  );

  const renderSection = (items: EnrichedTaskItem[], labelKey: string, danger = false) =>
    items.length > 0 && (
      <>
        <Text style={[styles.sectionLabel, danger && styles.sectionLabelDanger]} accessibilityRole="header">
          {t(labelKey, { count: items.length })}
        </Text>
        {items.map(renderTaskCard)}
      </>
    );

  const renderFilteredEmpty = () => {
    const type = filterOptions.taskType;
    const nearest = type ? nearestTaskOfType(tabTasks, type, Date.now()) : undefined;
    const others = viewData.thisWeekTasks.filter((item) => item.id !== nearest?.id);
    return (
      <>
        <TasksEmpty
          title={t('tasks.emptyFiltered')}
          body={t('tasks.emptyFilteredSub')}
          kayo={{ mood: 'calm', item: 'magnifier' }}
          onReset={{ label: t('tasks.resetFilter'), onPress: resetFilters }}
        />
        {activeTab !== 'DONE' && nearest && type && (
          <>
            <Text style={styles.sectionLabel} accessibilityRole="header">
              {t('tasks.nearestOfType', { type: t(`tasks.kind${type}`) })}
            </Text>
            {renderTaskCard(nearest)}
          </>
        )}
        {activeTab !== 'DONE' && others.length > 0 && (
          <>
            <Text style={styles.sectionLabel} accessibilityRole="header">{t('tasks.otherThisWeek')}</Text>
            {others.map(renderTaskCard)}
          </>
        )}
      </>
    );
  };

  const renderHidden = () =>
    isFilterActive &&
    hiddenTasks.length > 0 && (
      <>
        <View style={styles.hiddenHeader}>
          <Text style={styles.sectionLabel}>{t('tasks.hiddenTasks', { count: hiddenTasks.length })}</Text>
          <Pressable onPress={resetFilters} hitSlop={12} accessibilityRole="button">
            <Text style={styles.showAll}>{t('tasks.showAll')}</Text>
          </Pressable>
        </View>
        <View style={styles.hidden}>{hiddenTasks.map(renderTaskCard)}</View>
      </>
    );

  const renderActiveEmpty = () => {
    if (tasks.length > 0) {
      return <TasksEmpty title={t('tasks.emptyAllDone')} body={t('tasks.emptyAllDoneSub')} kayo={{ mood: 'happy', item: 'flag', tilt: -4 }} />;
    }
    return allCourses.length === 0 ? (
      <TasksEmpty title={t('tasks.emptyNoCourse')} body={t('tasks.emptyNoCourseSub')} kayo={{ mood: 'calm', item: 'books' }} />
    ) : (
      <TasksEmpty title={t('tasks.emptyNoTask')} body={t('tasks.emptyNoTaskSub')} kayo={{ mood: 'eager', item: 'pencil' }} />
    );
  };
  const renderList = () => {
    // Mencari dengan saringan tanpa hasil selalu Kayo berkaca pembesar, juga di tab yang memang kosong. Urutan bukan saringan.
    const isNarrowed = isTaskFilterActive({ ...filterOptions, sortBy: 'deadline' });
    if (isNarrowed && shownTasks.length === 0 && tasks.length > 0) return renderFilteredEmpty();
    if (activeTab === 'ALL') {
      if (overdueTasks.length + thisWeekTasks.length + laterTasks.length === 0) {
        return (
          <View ref={listRef} collapsable={false}>
            {renderActiveEmpty()}
          </View>
        );
      }
      return (
        <>
          {renderSection(overdueTasks, 'tasks.sectionOverdue', true)}
          {renderSection(thisWeekTasks, 'tasks.sectionThisWeek')}
          {renderSection(laterTasks, 'tasks.sectionLater')}
        </>
      );
    }
    if (activeTab === 'URGENT') {
      return urgentTasks.length > 0 ? (
        urgentTasks.map(renderTaskCard)
      ) : (
        <TasksEmpty title={t('tasks.urgentEmptyTitle')} body={t('tasks.urgentEmptySub')} kayo={{ mood: 'sleepy', item: 'cup' }} />
      );
    }
    if (doneTasks.length === 0) {
      return <TasksEmpty title={t('tasks.doneEmptyTitle')} body={t('tasks.doneEmptySub')} kayo={{ mood: 'calm', item: 'check' }} />;
    }
    return (
      <>
        <Text style={styles.sectionLabel} accessibilityRole="header">
          {t('tasks.sectionDone', { count: doneTasks.length })}
        </Text>
        {doneTasks.map((task) => (
          <DoneTaskCard
            key={task.id}
            task={task}
            selecting={isSelecting}
            selected={selectedIds.includes(task.id)}
            onPress={() => (isSelecting ? toggleSelection(task.id) : setSelectedTask(task))}
            onLongPress={() => (isSelecting ? toggleSelection(task.id) : startSelecting(task.id))}
            onToggle={() => (isSelecting ? toggleSelection(task.id) : toggleTaskStatus(task.id))}
          />
        ))}
      </>
    );
  };

  const chips: { key: TasksTab; label: string; a11y: string; count?: number }[] = [
    { key: 'ALL', label: t('tasks.tabAll'), a11y: t('tasks.tabAllA11y', { count: viewData.totalActiveCount }) },
    { key: 'URGENT', label: t('tasks.tabUrgent'), a11y: t('tasks.tabUrgentA11y', { count: viewData.urgentCount }), count: viewData.urgentCount },
    { key: 'DONE', label: t('tasks.tabDone'), a11y: t('tasks.tabDoneA11y', { count: viewData.doneCount }) },
  ];

  return (
    <View style={[styles.safeArea, { paddingTop: insets.top }]}>
      <View style={[styles.top, { paddingTop: headerTop }]}>
        {isSelecting ? (
          <View style={styles.header}>
            <Pressable style={styles.barSide} onPress={stopSelecting} accessibilityRole="button">
              <Text style={styles.barCancel}>{t('tasks.cancelSelect')}</Text>
            </Pressable>
            <Text style={styles.barTitle}>{t('tasks.selectedArchiveCount', { count: selectedIds.length })}</Text>
            <Pressable
              style={[styles.barSide, styles.barSideRight]}
              onPress={() => setSelectedIds(doneTasks.map((item) => item.id))}
              accessibilityRole="button"
            >
              <Text style={styles.barSelectAll}>{t('tasks.selectAll')}</Text>
            </Pressable>
          </View>
        ) : (
          <View style={[styles.header, styles.headerTop]}>
            <View style={styles.headerText}>
              <Text style={styles.title} numberOfLines={1} accessibilityRole="header">{t('tasks.title')}</Text>
              <Text style={styles.subtitle} numberOfLines={1}>
                {t('tasks.summary', { active: viewData.totalActiveCount, urgent: viewData.urgentCount })}
              </Text>
            </View>
            <View style={styles.headerActions}>
              <Pressable
                style={styles.headerSlot}
                onPress={() => setIsSearchOpen(true)}
                accessibilityRole="button"
                accessibilityLabel={t('tasks.searchA11y')}
              >
                <Search size={layout.headerIcon} color={colors.text} strokeWidth={2} />
              </Pressable>
              <Pressable
                style={styles.headerSlot}
                onPress={handleFilterPress}
                accessibilityRole="button"
                accessibilityLabel={t('tasks.filterA11y')}
              >
                <SlidersHorizontal size={layout.headerIcon} color={colors.text} strokeWidth={2} />
                {isFilterActive && <View style={styles.filterDot} />}
              </Pressable>
            </View>
          </View>
        )}

        <View ref={tabsRef} collapsable={false} style={styles.chips}>
          {chips.map((chip) => (
            <AppChip
              key={chip.key}
              label={chip.label}
              count={chip.count}
              selected={activeTab === chip.key}
              onPress={() => {
                stopSelecting();
                setActiveTab(chip.key);
              }}
            />
          ))}
        </View>
      </View>

      <SearchModal
        visible={isSearchOpen}
        onClose={() => {
          setIsSearchOpen(false);
          setTasks(getTasksFromDb(activeSemester?.id));
          setRefreshKey((k) => k + 1);
        }}
        semesterId={activeSemester?.id}
      />

      <FadeScrollView
        ref={scrollViewRef}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      >
        <FilterChips
          filters={filterOptions}
          courses={allCourses}
          resultCount={shownTasks.length}
          onChange={setFilterOptions}
        />
        {renderList()}
        {shownTasks.length > 0 && renderHidden()}
      </FadeScrollView>

      {isSelecting && (
        <Pressable
          style={[styles.archiveBar, { bottom: navBottom }, selectedIds.length === 0 && styles.archiveBarDisabled]}
          disabled={selectedIds.length === 0}
          onPress={handleArchive}
          accessibilityRole="button"
          accessibilityLabel={t('tasks.archiveSelected', { count: selectedIds.length })}
        >
          <View style={styles.archiveTile}>
            <Archive size={layout.archiveBar.icon} color={colors.onPrimary} strokeWidth={2} />
          </View>
          <Text style={styles.archiveText}>{t('tasks.archiveSelected', { count: selectedIds.length })}</Text>
        </Pressable>
      )}

      <TaskDetailModal
        fromTasks
        task={selectedTask}
        visible={selectedTask !== null}
        onClose={() => setSelectedTask(null)}
        onToggleDone={(task) => toggleTaskStatus(task.id)}
        onDeleted={(task) => setTasks((prev) => prev.filter((item) => item.id !== task.id))}
        onTaskUpdated={(updated) =>
          setTasks((prev) => prev.map((item) => (item.id === updated.id ? { ...item, ...updated } : item)))
        }
      />

      <TaskFilterModal
        visible={isFilterModalOpen}
        courses={allCourses}
        filters={filterOptions}
        countResults={(filters) => applyFilters(tabTasks, filters).length}
        onApply={setFilterOptions}
        onClose={() => setIsFilterModalOpen(false)}
      />

      <AppDialog
        visible={isNoFilterModalOpen}
        onClose={() => setIsNoFilterModalOpen(false)}
        closeLabel={t('tasks.close')}
        title={t('tasks.noFilterTitle')}
        message={t('tasks.noFilterMsg')}
      >
        <AppButton
          title={allCourses.length === 0 ? t('tasks.plusAddCourse') : t('tasks.plusAddTask')}
          size="md"
          onPress={() => {
            setIsNoFilterModalOpen(false);
            router.push(allCourses.length === 0 ? '/course-form' : '/(tabs)/add?type=task');
          }}
        />
        <AppButton title={t('tasks.close')} variant="secondary" size="md" onPress={() => setIsNoFilterModalOpen(false)} />
      </AppDialog>
      <ScreenTips
        screen="tasks"
        conditions={{ 'tasks-tabs': viewData.totalActiveCount > 0, 'tasks-undo': viewData.doneCount > 0 }}
        paused={
          isSelecting || isSearchOpen || isFilterModalOpen || isNoFilterModalOpen || selectedTask !== null
        }
        bottomClearance={navClearance}
      />
      {alertElement}
    </View>
  );
}
