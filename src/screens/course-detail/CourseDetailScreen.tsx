import React, { useState, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  Pressable,
  Modal,
  TextInput,
  TouchableWithoutFeedback,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams, useFocusEffect } from 'expo-router';
import {
  ArrowLeft,
  User,
  MapPin,
  Clock,
  Plus,
  Minus,
  Check,
  Timer,
  X,
  Calendar,
} from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { modalAnimation, layoutAnimateNext, isTactileEnabled } from '../../features/device/motion.ts';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { Checkbox } from '../../components/ui/Checkbox.tsx';
import { Badge } from '../../components/ui/Badge.tsx';
import { UndoSnackbar } from '../../components/ui/UndoSnackbar.tsx';
import { getCoursesFromDb } from '../../data/repositories/coursesRepo.ts';
import {
  getEventsFromDb,
  formatMinutesToTime,
} from '../../data/repositories/calendarRepo.ts';
import {
  getTasksFromDb,
  toggleTaskDoneInDb,
  formatTaskDueDate,
  updateTaskDueAtInDb,
  updateTaskNotesInDb,
} from '../../data/repositories/tasksRepo.ts';
import { calculateCountdown } from '../home/homeUtils.ts';
import type { Task } from '../../domain/types.ts';
import { useTranslation } from 'react-i18next';
import { daysFull } from '../../i18n/dateNames.ts';
import { styles } from './courseDetail.styles.ts';

// weekday 1=Senin..7=Minggu; daysFull() urut Minggu..Sabtu
const weekdayName = (wd: number): string | undefined => daysFull()[wd % 7];

export default function CourseDetailScreen() {
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [refreshKey, setRefreshKey] = useState(0);

  useFocusEffect(
    useCallback(() => {
      setRefreshKey((k) => k + 1);
    }, [])
  );

  const course = useMemo(() => {
    const all = getCoursesFromDb();
    return all.find((c) => c.id === id);
  }, [id, refreshKey]);

  const courseEvents = useMemo(() => {
    if (!id) return [];
    return getEventsFromDb()
      .filter((e) => e.courseId === id && !e.deletedAt)
      .sort((a, b) => (a.weekday ?? 8) - (b.weekday ?? 8) || a.startMin - b.startMin);
  }, [id, refreshKey]);

  const [tasks, setTasks] = useState<Task[]>(() => {
    if (!id) return [];
    return getTasksFromDb().filter((t) => t.courseId === id && !t.deletedAt);
  });
  const [undoTask, setUndoTask] = useState<{ taskId: string; title: string } | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (id) {
        setTasks(getTasksFromDb().filter((t) => t.courseId === id && !t.deletedAt));
      }
    }, [id])
  );

  const activeTaskList = useMemo(
    () => tasks.filter((t) => t.status !== 'DONE'),
    [tasks]
  );
  const completedTaskList = useMemo(
    () => tasks.filter((t) => t.status === 'DONE'),
    [tasks]
  );

  // Status Jadwal Real-Time & Live Countdown
  const liveScheduleStatus = useMemo(() => {
    if (courseEvents.length === 0) return null;

    const now = new Date();
    const todayWeekday = ((now.getDay() + 6) % 7) + 1; // 1=Senin .. 7=Minggu
    const currentMin = now.getHours() * 60 + now.getMinutes();

    // 1. Cek apakah ada jadwal yang sedang berlangsung sekarang
    const ongoingEvent = courseEvents.find(
      (ev) => ev.weekday === todayWeekday && currentMin >= ev.startMin && currentMin < ev.endMin
    );
    if (ongoingEvent) {
      const remainingMin = ongoingEvent.endMin - currentMin;
      return {
        type: 'LIVE' as const,
        eventId: ongoingEvent.id,
        badgeLabel: t('courses.liveBadge'),
        dotColor: THEME.colors.mint,
        title: t('courses.remaining', { count: remainingMin }),
        subtitle: `${t('courses.endsAt', { time: formatMinutesToTime(ongoingEvent.endMin) })}${ongoingEvent.room ? ` • ${ongoingEvent.room}` : ''}`,
      };
    }

    // 2. Cek apakah ada jadwal hari ini yang belum mulai
    const todayUpcoming = courseEvents.find(
      (ev) => ev.weekday === todayWeekday && currentMin < ev.startMin
    );
    if (todayUpcoming) {
      const diffMin = todayUpcoming.startMin - currentMin;
      const hours = Math.floor(diffMin / 60);
      const mins = diffMin % 60;
      const countdownStr =
        hours > 0 ? t('courses.hoursMinLeft', { hours, minutes: mins }) : t('courses.minLeft', { minutes: mins });
      return {
        type: 'TODAY' as const,
        eventId: todayUpcoming.id,
        badgeLabel: t('courses.todayBadge'),
        dotColor: THEME.colors.primary,
        title: t('courses.startsIn', { when: countdownStr }),
        subtitle: `${t('courses.atTime', { start: formatMinutesToTime(todayUpcoming.startMin), end: formatMinutesToTime(todayUpcoming.endMin) })}${todayUpcoming.room ? ` • ${todayUpcoming.room}` : ''}`,
      };
    }

    // 3. Cari jadwal terdekat di hari berikutnya
    let nextEvent = null;
    let minDaysDiff = 999;
    for (const ev of courseEvents) {
      if (!ev.weekday) continue;
      const daysDiff = ((ev.weekday - todayWeekday + 7) % 7) || 7;
      if (daysDiff < minDaysDiff) {
        minDaysDiff = daysDiff;
        nextEvent = ev;
      }
    }

    if (nextEvent && nextEvent.weekday) {
      const dayName = weekdayName(nextEvent.weekday) ?? t('courses.otherDay');
      const daysText = minDaysDiff === 1 ? t('courses.tomorrow') : t('courses.daysLater', { count: minDaysDiff });
      return {
        type: 'UPCOMING' as const,
        eventId: nextEvent.id,
        badgeLabel: t('courses.nextBadge'),
        dotColor: THEME.colors.periwinkle,
        title: `${dayName} (${daysText})`,
        subtitle: `${t('courses.atTime', { start: formatMinutesToTime(nextEvent.startMin), end: formatMinutesToTime(nextEvent.endMin) })}${nextEvent.room ? ` • ${nextEvent.room}` : ''}`,
      };
    }

    return null;
  }, [courseEvents, refreshKey, t]);

  // State Task Detail Modal
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [modalFeedbackMessage, setModalFeedbackMessage] = useState<string | null>(null);
  const [isEditingNotes, setIsEditingNotes] = useState<boolean>(false);
  const [editedNotes, setEditedNotes] = useState<string>('');

  const openTaskModal = (task: Task) => {
    setSelectedTask(task);
    setEditedNotes(task.notes ?? '');
    setIsEditingNotes(false);
    setModalFeedbackMessage(null);
  };

  const closeTaskModal = () => {
    setSelectedTask(null);
    setIsEditingNotes(false);
    setModalFeedbackMessage(null);
  };

  const handleAdjustDueDate = (daysDelta: number) => {
    if (!selectedTask) return;
    const currentDue = selectedTask.dueAt ? new Date(selectedTask.dueAt).getTime() : Date.now();
    const newDue = currentDue + daysDelta * 24 * 60 * 60 * 1000;
    try {
      updateTaskDueAtInDb(selectedTask.id, newDue);
    } catch (err: any) {
      showAlert({ title: t('tasks.saveFailed'), message: err?.message || t('tasks.dueUpdateFailed'), variant: 'danger' });
      return;
    }

    const updated = { ...selectedTask, dueAt: newDue };
    setSelectedTask(updated);
    setTasks((prev) => prev.map((t) => (t.id === selectedTask.id ? updated : t)));

    setModalFeedbackMessage(
      daysDelta > 0
        ? t('courses.dueExtended', { count: daysDelta })
        : t('courses.dueAdvanced', { count: daysDelta })
    );
  };

  const handleSaveNotes = () => {
    if (!selectedTask) return;
    try {
      updateTaskNotesInDb(selectedTask.id, editedNotes.trim());
    } catch (err: any) {
      showAlert({ title: t('tasks.saveFailed'), message: err?.message || t('tasks.notesUpdateFailed'), variant: 'danger' });
      return;
    }
    const updated = { ...selectedTask, notes: editedNotes.trim() };
    setSelectedTask(updated);
    setTasks((prev) => prev.map((t) => (t.id === selectedTask.id ? updated : t)));
    setIsEditingNotes(false);
    setModalFeedbackMessage(t('tasks.notesUpdated'));
  };

  const handleToggleTaskDoneFromModal = () => {
    if (!selectedTask) return;
    const isNowDone = selectedTask.status !== 'DONE';
    try {
      toggleTaskDoneInDb(selectedTask.id, isNowDone);
    } catch (err: any) {
      showAlert({ title: 'Gagal Memperbarui', message: err?.message || 'Tidak dapat mengubah status tugas.', variant: 'danger' });
      return;
    }
    const updated = {
      ...selectedTask,
      status: (isNowDone ? 'DONE' : 'TODO') as 'DONE' | 'TODO',
      completedAt: isNowDone ? Date.now() : undefined,
    };
    setSelectedTask(updated);
    setTasks((prev) => prev.map((t) => (t.id === selectedTask.id ? updated : t)));
    setModalFeedbackMessage(isNowDone ? t('courses.taskMarkedDone') : t('courses.taskReopened'));
  };

  const toggleTask = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const isNowDone = task.status !== 'DONE';
    try {
      toggleTaskDoneInDb(taskId, isNowDone);
    } catch (err: any) {
      showAlert({ title: 'Gagal Memperbarui', message: err?.message || 'Tidak dapat mengubah status tugas.', variant: 'danger' });
      return;
    }
    layoutAnimateNext();
    setTasks((prev) =>
      prev.map((t) =>
        t.id === taskId
          ? {
              ...t,
              status: isNowDone ? 'DONE' : 'TODO',
              completedAt: isNowDone ? Date.now() : undefined,
            }
          : t
      )
    );
    if (isNowDone) {
      setUndoTask({ taskId, title: task.title });
    }
  };

  const handleUndoTaskDone = () => {
    if (!undoTask) return;
    try {
      toggleTaskDoneInDb(undoTask.taskId, false);
    } catch {
      return;
    }
    layoutAnimateNext();
    setTasks((prev) =>
      prev.map((t) =>
        t.id === undoTask.taskId
          ? {
              ...t,
              status: 'TODO',
              completedAt: undefined,
            }
          : t
      )
    );
    setUndoTask(null);
  };

  if (!course) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={{ padding: 20 }}>
          <Text style={styles.headerTitle}>{t('courses.notFound')}</Text>
          <Pressable
            onPress={() => router.back()}
            style={[styles.addTaskButton, { marginTop: 16 }]}
          >
            <Text style={styles.addTaskButtonText}>{t('actions.back')}</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const courseColor =
    THEME.colors.course[
    (course.colorKey as keyof typeof THEME.colors.course) ?? 'periwinkle'
    ] ?? THEME.colors.periwinkle;

  const activeTasks = tasks.filter((t) => t.status !== 'DONE');

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. Header Row (Bersih tanpa tombol hapus) */}
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <View style={styles.backButtonContainer}>
              <View style={styles.backButtonShadow} />
              <Pressable
                onPress={() => router.back()}
                style={({ pressed }) => [
                  styles.backButton,
                  pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                ]}
                accessibilityLabel={t('actions.back')}
              >
                <ArrowLeft size={20} color={THEME.colors.ink} strokeWidth={2.5} />
              </Pressable>
            </View>
            <Text style={styles.headerTitle}>{t('courses.detailTitle')}</Text>
          </View>
        </View>

        {/* 2. Hero Card */}
        <View style={styles.heroCard}>
          <View style={[styles.heroColorStrip, { backgroundColor: courseColor }]} />

          <View style={styles.heroTopRow}>
            <View style={styles.badgeGroup}>
              {course.code && (
                <View style={[styles.codeBadge, { backgroundColor: courseColor }]}>
                  <Text style={styles.codeBadgeText}>{course.code}</Text>
                </View>
              )}
              <Text style={styles.classSksText}>
                {course.className ? `${course.className} • ` : ''}{t('courses.sks', { count: course.credits })}
              </Text>
            </View>
          </View>

          <Text style={styles.heroTitle}>{course.name}</Text>

          <View style={styles.heroMetaCol}>
            {course.lecturer && (
              <View style={styles.metaRow}>
                <User size={15} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.metaText}>{course.lecturer}</Text>
              </View>
            )}
            {course.className && (
              <View style={styles.metaRow}>
                <MapPin size={15} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.metaText}>{course.className}</Text>
              </View>
            )}
          </View>

          {/* Banner Status Jadwal & Live Countdown (Opsi A) */}
          {liveScheduleStatus && (
            <View style={styles.heroStatusBanner}>
              <View style={styles.heroStatusTopRow}>
                <View style={styles.heroStatusBadge}>
                  <View
                    style={[
                      styles.heroStatusDot,
                      { backgroundColor: liveScheduleStatus.dotColor },
                    ]}
                  />
                  <Text style={styles.heroStatusBadgeText}>
                    {liveScheduleStatus.badgeLabel}
                  </Text>
                </View>
                <Text style={styles.heroStatusCountdown}>
                  {liveScheduleStatus.title}
                </Text>
              </View>
              <Text style={{ fontSize: 11, color: THEME.colors.ink, opacity: 0.7 }}>
                {liveScheduleStatus.subtitle}
              </Text>
            </View>
          )}
        </View>

        {/* 3. Schedules Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>{t('courses.scheduleSection')}</Text>
          <View style={styles.sectionBadge}>
            <Text style={styles.sectionBadgeText}>{t('courses.scheduleCount', { count: courseEvents.length })}</Text>
          </View>
        </View>

        {courseEvents.length > 0 ? (
          <View style={styles.scheduleCardList}>
            {courseEvents.map((ev) => {
              const isEventLive = liveScheduleStatus?.eventId === ev.id && liveScheduleStatus.type === 'LIVE';
              const isEventTodayUpcoming = liveScheduleStatus?.eventId === ev.id && liveScheduleStatus.type === 'TODAY';
              return (
                <View key={ev.id} style={styles.scheduleCard}>
                  <View style={styles.scheduleLeft}>
                    <View style={styles.dayBadge}>
                      <Text style={styles.dayBadgeText}>
                        {ev.weekday ? (weekdayName(ev.weekday) ?? t('courses.day')) : t('courses.special')}
                      </Text>
                    </View>
                    <Text style={styles.scheduleTimeText}>
                      {formatMinutesToTime(ev.startMin)} - {formatMinutesToTime(ev.endMin)}
                    </Text>
                    {isEventLive && (
                      <View style={styles.scheduleLiveBadge}>
                        <View style={styles.heroStatusDot} />
                        <Text style={styles.scheduleLiveText}>{t('courses.liveBadge')}</Text>
                      </View>
                    )}
                    {isEventTodayUpcoming && (
                      <View style={[styles.scheduleLiveBadge, { backgroundColor: THEME.colors.mint }]}>
                        <Text style={styles.scheduleLiveText}>{t('courses.todayBadge')}</Text>
                      </View>
                    )}
                  </View>

                  {ev.room && (
                    <View style={styles.scheduleRoomRow}>
                      <MapPin size={13} color={THEME.colors.ink} strokeWidth={2} />
                      <Text style={styles.scheduleRoomText}>{ev.room}</Text>
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{t('courses.noSchedule')}</Text>
          </View>
        )}

        {/* 4. Tasks Section */}
        <View style={styles.sectionHeaderRow}>
          <Text style={styles.sectionTitle}>{t('courses.tasksSection')}</Text>
          <View style={styles.sectionBadge}>
            <Text style={styles.sectionBadgeText}>{t('courses.taskActive', { count: activeTaskList.length })}</Text>
          </View>
        </View>

        {tasks.length > 0 ? (
          <View style={styles.tasksCardList}>
            {/* Daftar Tugas Aktif (TODO) */}
            {activeTaskList.map((tk) => (
              <Pressable
                key={tk.id}
                style={styles.taskItemCard}
                onPress={() => openTaskModal(tk)}
                accessibilityRole="button"
                accessibilityLabel={t('courses.taskA11y', { title: tk.title })}
              >
                <Checkbox checked={false} onToggle={() => toggleTask(tk.id)} />
                <View style={styles.taskItemContent}>
                  <Text style={styles.taskItemTitle}>{tk.title}</Text>
                  <View style={styles.taskDueRow}>
                    <Clock size={12} color={THEME.colors.muted} strokeWidth={2} />
                    <Text style={styles.taskDueText}>
                      {formatTaskDueDate(tk.dueAt, tk.dueHasTime)}
                    </Text>
                  </View>
                </View>
              </Pressable>
            ))}

            {/* Daftar Tugas Selesai (DONE) - Meluncur ke Bawah */}
            {completedTaskList.length > 0 && (
              <View style={styles.completedSection}>
                <Text style={styles.completedHeaderTitle}>
                  {t('courses.completedSection', { count: completedTaskList.length })}
                </Text>
                {completedTaskList.map((tk) => (
                  <Pressable
                    key={tk.id}
                    style={styles.taskItemCard}
                    onPress={() => openTaskModal(tk)}
                    accessibilityRole="button"
                    accessibilityLabel={t('courses.taskDoneA11y', { title: tk.title })}
                  >
                    <Checkbox checked={true} onToggle={() => toggleTask(tk.id)} />
                    <View style={styles.taskItemContent}>
                      <Text style={styles.taskItemTitleDone}>{tk.title}</Text>
                      <View style={styles.taskDueRow}>
                        <Clock size={12} color={THEME.colors.muted} strokeWidth={2} />
                        <Text style={styles.taskDueText}>
                          {formatTaskDueDate(tk.dueAt, tk.dueHasTime)}
                        </Text>
                      </View>
                    </View>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.emptyCard}>
            <Text style={styles.emptyText}>{t('courses.noTasks')}</Text>
            <Pressable
              style={({ pressed }) => [
                styles.addTaskButton,
                pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
              ]}
              onPress={() => router.push('/(tabs)/add')}
              accessibilityLabel={t('courses.addTaskA11y')}
            >
              <Plus size={14} color={THEME.colors.ink} strokeWidth={3} />
              <Text style={styles.addTaskButtonText}>{t('courses.createTask')}</Text>
            </Pressable>
          </View>
        )}
      </ScrollView>

      {/* 5. Modal Detail Tugas Interaktif */}
      {selectedTask && (
        <Modal
          visible={true}
          transparent={true}
          animationType={modalAnimation('fade')}
          onRequestClose={closeTaskModal}
        >
          <TouchableWithoutFeedback onPress={closeTaskModal}>
            <View style={styles.modalOverlay}>
              <TouchableWithoutFeedback>
                <View style={styles.modalContent}>
                  {/* Header Modal */}
                  <View style={styles.modalHeader}>
                    <View style={styles.modalHeaderBadges}>
                      <Badge label={t('courses.taskBadge')} variant="mint" size="sm" />
                      {course && (
                        <Badge
                          label={course.code ?? course.name}
                          variant={(course.colorKey ?? 'periwinkle') as any}
                          size="sm"
                        />
                      )}
                    </View>
                    <Pressable
                      style={styles.modalCloseBtn}
                      onPress={closeTaskModal}
                      accessibilityRole="button"
                      accessibilityLabel={t('tasks.closeA11y')}
                    >
                      <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                    </Pressable>
                  </View>

                  {/* Feedback Pill Inline */}
                  {modalFeedbackMessage && (
                    <View style={styles.modalFeedbackPill}>
                      <Check size={12} color={THEME.colors.ink} strokeWidth={3} />
                      <Text style={styles.modalFeedbackText}>{modalFeedbackMessage}</Text>
                    </View>
                  )}

                  {/* Judul Tugas */}
                  <Text style={styles.modalTitle}>{selectedTask.title}</Text>

                  {/* Countdown Box */}
                  {(() => {
                    const countdown = selectedTask.dueAt ? calculateCountdown(selectedTask.dueAt, Date.now()) : null;
                    return (
                      <View style={styles.modalMetaRow}>
                        <View
                          style={[
                            styles.modalCountdownBox,
                            countdown && {
                              backgroundColor:
                                countdown.colorKey === 'coral'
                                  ? THEME.colors.coral
                                  : countdown.colorKey === 'yellow'
                                    ? THEME.colors.primary
                                    : THEME.colors.mint,
                            },
                          ]}
                        >
                          <Timer size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                          <Text style={styles.modalCountdownText}>
                            {countdown ? countdown.text : t('courses.noDue')}
                          </Text>
                        </View>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                          <Clock size={12} color={THEME.colors.ink} strokeWidth={2} />
                          <Text style={{ fontSize: 11, color: THEME.colors.ink }}>
                            {formatTaskDueDate(selectedTask.dueAt, selectedTask.dueHasTime)}
                          </Text>
                        </View>
                      </View>
                    );
                  })()}

                  {/* Bagian Catatan */}
                  <View style={styles.modalNotesBox}>
                    <View style={styles.modalNotesHeader}>
                      <Text style={styles.modalNotesLabel}>{t('tasks.notes')}</Text>
                      {!isEditingNotes && (
                        <Pressable
                          style={styles.modalNotesEditBtn}
                          onPress={() => setIsEditingNotes(true)}
                          accessibilityRole="button"
                          accessibilityLabel={t('courses.editNotesA11y')}
                        >
                          <Text style={styles.modalNotesEditText}>{t('tasks.edit')}</Text>
                        </Pressable>
                      )}
                    </View>

                    {isEditingNotes ? (
                      <View>
                        <TextInput
                          style={styles.modalNotesInput}
                          value={editedNotes}
                          onChangeText={setEditedNotes}
                          placeholder={t('tasks.notesPlaceholder')}
                          placeholderTextColor={THEME.overlay.tint(0.4)}
                          multiline={true}
                          autoFocus={true}
                          autoCorrect={false}
                          autoComplete="off"
                        />
                        <View style={styles.modalNotesActionRow}>
                          <Pressable
                            style={styles.modalNotesCancelBtn}
                            onPress={() => {
                              setEditedNotes(selectedTask.notes ?? '');
                              setIsEditingNotes(false);
                            }}
                          >
                            <Text style={styles.modalNotesBtnText}>{t('actions.cancel')}</Text>
                          </Pressable>
                          <Pressable style={styles.modalNotesSaveBtn} onPress={handleSaveNotes}>
                            <Text style={styles.modalNotesBtnText}>{t('actions.save')}</Text>
                          </Pressable>
                        </View>
                      </View>
                    ) : (
                      <Text style={styles.modalNotesText}>
                        {selectedTask.notes && selectedTask.notes.trim().length > 0
                          ? selectedTask.notes
                          : t('tasks.noNotes')}
                      </Text>
                    )}
                  </View>

                  {/* Tombol Aksi */}
                  <View style={styles.modalActionButtons}>
                    {/* Tombol Tandai Selesai */}
                    <Pressable
                      style={[
                        styles.modalPrimaryBtn,
                        selectedTask.status === 'DONE' && { backgroundColor: THEME.colors.mint },
                      ]}
                      onPress={handleToggleTaskDoneFromModal}
                      accessibilityRole="button"
                    >
                      <Check size={18} color={THEME.colors.ink} strokeWidth={3} />
                      <Text style={styles.modalPrimaryBtnText}>
                        {selectedTask.status === 'DONE' ? t('courses.undoDone') : t('tasks.markDone')}
                      </Text>
                    </Pressable>

                    {/* Stepper Geser Tenggat (-1 Hari / +1 Hari) */}
                    <View style={styles.modalStepperRow}>
                      <Pressable
                        style={styles.modalStepperBtn}
                        onPress={() => handleAdjustDueDate(-1)}
                        accessibilityRole="button"
                        accessibilityLabel={t('courses.advanceA11y')}
                      >
                        <Minus size={14} color={THEME.colors.ink} strokeWidth={3} />
                        <Text style={styles.modalStepperBtnText}>{t('tasks.minusDay')}</Text>
                      </Pressable>
                      <Pressable
                        style={styles.modalStepperBtn}
                        onPress={() => handleAdjustDueDate(1)}
                        accessibilityRole="button"
                        accessibilityLabel={t('courses.postponeA11y')}
                      >
                        <Plus size={14} color={THEME.colors.ink} strokeWidth={3} />
                        <Text style={styles.modalStepperBtnText}>{t('tasks.plusDay')}</Text>
                      </Pressable>
                    </View>
                  </View>
                </View>
              </TouchableWithoutFeedback>
            </View>
          </TouchableWithoutFeedback>
        </Modal>
      )}

      {/* Undo Toast saat Tugas Dicentang Selesai */}
      <UndoSnackbar
        visible={undoTask !== null}
        message={undoTask ? t('courses.taskDoneToast', { title: undoTask.title }) : ''}
        onUndo={handleUndoTaskDone}
        onDismiss={() => setUndoTask(null)}
      />
      {alertElement}
    </SafeAreaView>
  );
}
