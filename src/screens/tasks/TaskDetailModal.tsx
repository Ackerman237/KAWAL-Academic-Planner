import React, { useState, useEffect } from 'react';
import { View, Text, TextInput } from 'react-native';
import { useRouter, type Href } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { BookOpen, ChevronRight, X } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { AppSheet } from '../../components/ui/kawal/AppSheet.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppDialog } from '../../components/ui/kawal/AppDialog.tsx';
import { AppDateSheet } from '../../components/ui/kawal/AppDateSheet.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import type { Task } from '../../domain/types.ts';
import { postponedDue } from '../../domain/taskForm.ts';
import { localDateStr } from '../../domain/time.ts';
import {
  deleteTaskInDb,
  formatOverdueText,
  formatTaskDueDate,
  updateTaskDueAtInDb,
  updateTaskNotesInDb,
} from '../../data/repositories/tasksRepo.ts';
import { reconcileAlarmQueue } from '../../data/repositories/alarmQueueRepo.ts';
import { createStyles } from './taskDetailModal.styles.ts';

export interface TaskDetailModalTask extends Task {
  courseName?: string;
  courseColorKey?: string;
}

export interface TaskDetailModalProps {
  task: TaskDetailModalTask | null;
  visible: boolean;
  onClose: () => void;
  onToggleDone?: (task: TaskDetailModalTask) => void;
  onTaskUpdated?: (updatedTask: TaskDetailModalTask) => void;
  /** Setelah tugas dihapus, supaya layar pemanggil memuat ulang daftarnya. */
  onDeleted?: (task: TaskDetailModalTask) => void;
  /** Dibuka dari layar Tugas: tautan "Buka Layar Tugas" disembunyikan. */
  fromTasks?: boolean;
  /** Sebelum pindah layar, untuk menutup lapisan yang menaunginya (pencarian). */
  onNavigate?: () => void;
}

export function TaskDetailModal({
  task,
  visible,
  onClose,
  onToggleDone,
  onTaskUpdated,
  onDeleted,
  fromTasks = false,
  onNavigate,
}: TaskDetailModalProps) {
  const { theme } = useTheme();
  const { colors, detail } = theme.kawal;
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();

  const [currentTask, setCurrentTask] = useState<TaskDetailModalTask | null>(task);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [editedNotes, setEditedNotes] = useState('');
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [nowTime, setNowTime] = useState<number>(() => Date.now());
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  useEffect(() => {
    setCurrentTask(task);
    setIsEditingNotes(false);
    setEditedNotes(task?.notes ?? '');
    setIsDeleteOpen(false);
  }, [task]);

  useEffect(() => {
    if (!visible) return;
    setNowTime(Date.now());
    const interval = setInterval(() => setNowTime(Date.now()), 30_000);
    return () => clearInterval(interval);
  }, [visible]);

  const activeTask = task && currentTask?.id === task.id ? currentTask : task;

  if (!visible || !activeTask) {
    return null;
  }

  const isDone = activeTask.status === 'DONE';
  const isOverdue = !isDone && activeTask.dueAt < nowTime;
  const hasNotes = Boolean(activeTask.notes?.trim());

  const applyUpdate = (patch: Partial<TaskDetailModalTask>) => {
    const updated: TaskDetailModalTask = { ...activeTask, ...patch };
    setCurrentTask(updated);
    onTaskUpdated?.(updated);
  };

  const saveDue = (dueAt: number) => {
    try {
      updateTaskDueAtInDb(activeTask.id, dueAt);
    } catch (err: any) {
      showAlert({ title: t('tasks.saveFailed'), message: err?.message || t('tasks.dueUpdateFailed') });
      return;
    }
    reconcileAlarmQueue();
    applyUpdate({ dueAt });
  };

  const postpone = (days: number) => saveDue(postponedDue(activeTask.dueAt, days, Date.now()));

  const handlePickDueDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-').map(Number);
    if (!year || !month || !day) return;
    const prevDate = new Date(activeTask.dueAt);
    const hours = activeTask.dueHasTime ? prevDate.getHours() : 23;
    const mins = activeTask.dueHasTime ? prevDate.getMinutes() : 59;
    saveDue(new Date(year, month - 1, day, hours, mins, 0, 0).getTime());
  };

  const handleSaveNotes = () => {
    try {
      updateTaskNotesInDb(activeTask.id, editedNotes);
    } catch (err: any) {
      showAlert({ title: t('tasks.saveFailed'), message: err?.message || t('tasks.notesUpdateFailed') });
      return;
    }
    setIsEditingNotes(false);
    applyUpdate({ notes: editedNotes });
  };

  const handleToggle = () => {
    // Catatan yang masih diketik ikut tersimpan, bukan hilang bersama lembarnya.
    if (isEditingNotes) handleSaveNotes();
    onToggleDone?.(activeTask);
    reconcileAlarmQueue();
    onClose();
  };

  const handleDelete = () => {
    setIsDeleteOpen(false);
    try {
      deleteTaskInDb(activeTask.id);
    } catch (err: any) {
      showAlert({ title: t('tasks.saveFailed'), message: err?.message || t('tasks.deleteTaskFailed') });
      return;
    }
    reconcileAlarmQueue();
    onClose();
    onDeleted?.(activeTask);
  };

  const openCourse = () => {
    if (!activeTask.courseId) return;
    onClose();
    onNavigate?.();
    router.push({ pathname: '/course/[id]', params: { id: activeTask.courseId } });
  };

  const openEdit = () => {
    onClose();
    onNavigate?.();
    // Cast: daftar rute bertipe di .expo/ baru diperbarui saat dev server jalan.
    router.push({ pathname: '/task/[id]', params: { id: activeTask.id } } as unknown as Href);
  };

  const dueButtons = [
    { key: 'day', label: t('tasks.plusDay'), a11y: t('tasks.plusDayA11y'), onPress: () => postpone(1) },
    { key: 'week', label: t('tasks.plusWeek'), a11y: t('tasks.plusWeekA11y'), onPress: () => postpone(7) },
    { key: 'pick', label: t('tasks.changeDate'), a11y: t('tasks.changeDate'), onPress: () => setIsDatePickerOpen(true) },
  ];

  return (
    <AppSheet visible={visible} onClose={onClose} closeLabel={t('tasks.closeA11y')}>
      <View style={styles.header}>
        <View style={styles.pills}>
          <View style={[styles.pill, styles.pillType]}>
            <Text style={[styles.pillText, styles.pillTypeText]}>
              {activeTask.type ? t(`tasks.type${activeTask.type}`) : t('tasks.typeDefault')}
            </Text>
          </View>
          {isDone ? (
            <View style={[styles.pill, styles.pillDone]}>
              <Text style={[styles.pillText, styles.pillDoneText]}>{t('tasks.donePill')}</Text>
            </View>
          ) : activeTask.priority === 2 ? (
            <View style={[styles.pill, styles.pillHigh]}>
              <Text style={[styles.pillText, styles.pillHighText]}>{t('tasks.highPriority')}</Text>
            </View>
          ) : null}
        </View>
        <Pressable
          style={styles.close}
          onPress={onClose}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('tasks.closeA11y')}
        >
          <X size={detail.closeIcon} color={colors.textMuted} strokeWidth={2} />
        </Pressable>
      </View>

      <Text style={[styles.title, isDone && styles.muted]} accessibilityRole="header">
        {activeTask.title}
      </Text>

      {activeTask.courseName ? (
        <Pressable
          style={styles.course}
          onPress={openCourse}
          accessibilityRole="button"
          accessibilityLabel={t('tasks.openCourseA11y', { name: activeTask.courseName })}
        >
          <View style={styles.courseTile}>
            <BookOpen size={detail.icon} color={colors.primary} strokeWidth={2} />
          </View>
          <Text style={styles.courseName} numberOfLines={1}>{activeTask.courseName}</Text>
          <ChevronRight size={detail.icon} color={colors.primary} strokeWidth={2} />
        </Pressable>
      ) : null}

      <View style={styles.due}>
        <Text style={styles.label}>{t('tasks.dueHeader')}</Text>
        <Text style={[styles.dueText, isDone && styles.muted]}>
          {formatTaskDueDate(activeTask.dueAt, activeTask.dueHasTime)}
        </Text>
        {isOverdue && (
          <View style={[styles.pill, styles.pillHigh]}>
            <Text style={styles.overdueText}>{formatOverdueText(activeTask.dueAt, nowTime)}</Text>
          </View>
        )}
        {!isDone && (
          <View style={styles.dueRow}>
            {dueButtons.map((button) => (
              <Pressable
                key={button.key}
                style={styles.dueButton}
                onPress={button.onPress}
                hitSlop={{ top: 8, bottom: 8 }}
                accessibilityRole="button"
                accessibilityLabel={button.a11y}
              >
                <Text style={styles.dueButtonText} numberOfLines={1}>{button.label}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </View>

      <View style={styles.notesBlock}>
        <View style={styles.notesHeader}>
          <Text style={styles.label}>{t('tasks.notesHeader')}</Text>
          {!isDone && !isEditingNotes && (
            <Pressable
              onPress={() => {
                setEditedNotes(activeTask.notes ?? '');
                setIsEditingNotes(true);
              }}
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={t('tasks.editNotesA11y')}
            >
              <Text style={styles.edit}>{t('tasks.edit')}</Text>
            </Pressable>
          )}
        </View>
        <View style={styles.notesBox}>
          {isEditingNotes ? (
            <TextInput
              style={styles.notesInput}
              value={editedNotes}
              onChangeText={setEditedNotes}
              placeholder={t('tasks.notesPlaceholder')}
              placeholderTextColor={colors.textMuted}
              multiline
              autoFocus
              autoComplete="off"
              importantForAutofill="no"
              textContentType="none"
            />
          ) : (
            <Text style={[styles.notesText, !hasNotes && styles.muted]}>
              {hasNotes ? activeTask.notes : t('tasks.noNotes')}
            </Text>
          )}
        </View>
        {isEditingNotes && (
          <View style={styles.notesActions}>
            <AppButton title={t('actions.cancel')} variant="secondary" size="sm" onPress={() => setIsEditingNotes(false)} />
            <AppButton title={t('actions.save')} size="sm" onPress={handleSaveNotes} />
          </View>
        )}
      </View>

      <AppButton
        title={isDone ? t('tasks.reopen') : t('tasks.markDone')}
        variant={isDone ? 'secondary' : 'primary'}
        onPress={handleToggle}
        style={styles.mainButton}
      />

      {!fromTasks && (
        <Pressable
          style={styles.link}
          onPress={() => {
            onClose();
            onNavigate?.();
            router.push('/(tabs)/tasks');
          }}
          accessibilityRole="button"
          accessibilityLabel={t('tasks.openTasksA11y')}
        >
          <Text style={styles.linkText}>{t('tasks.openTasks')}</Text>
        </Pressable>
      )}

      <View style={styles.manageRow}>
        {!isDone && (
          <AppButton title={t('tasks.editTask')} variant="outline" size="md" onPress={openEdit} style={styles.manageButton} />
        )}
        <AppButton
          title={t('tasks.deleteTask')}
          variant="dangerOutline"
          size="md"
          onPress={() => setIsDeleteOpen(true)}
          style={styles.manageButton}
        />
      </View>

      <AppDialog
        visible={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        closeLabel={t('actions.cancel')}
        title={t('tasks.deleteTaskTitle')}
        message={t('tasks.deleteTaskMsg', { title: activeTask.title })}
      >
        <AppButton title={t('tasks.deleteTask')} variant="danger" size="md" onPress={handleDelete} />
        <AppButton title={t('actions.cancel')} variant="secondary" size="md" onPress={() => setIsDeleteOpen(false)} />
      </AppDialog>

      <AppDateSheet
        visible={isDatePickerOpen}
        value={localDateStr(activeTask.dueAt)}
        onChange={(dateStr) => {
          setIsDatePickerOpen(false);
          handlePickDueDate(dateStr);
        }}
        onClose={() => setIsDatePickerOpen(false)}
      />
      {alertElement}
    </AppSheet>
  );
}
