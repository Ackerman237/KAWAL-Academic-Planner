import React, { useState, useEffect } from 'react';
import { View, Text, TextInput } from 'react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { Check, Timer, Clock, Calendar, Plus, Pencil, ArrowUpRight } from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { KawalSheet } from '../../components/ui/KawalSheet.tsx';
import { KawalDatePickerModal } from '../../components/ui/KawalDatePickerModal.tsx';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { Badge } from '../../components/ui/Badge.tsx';
import type { Task } from '../../domain/types.ts';
import { localDateStr } from '../../domain/time.ts';
import {
  formatTaskDueDate,
  updateTaskDueAtInDb,
  updateTaskNotesInDb,
} from '../../data/repositories/tasksRepo.ts';
import { calculateCountdown } from '../home/homeUtils.ts';
import { countdownTagColors } from '../../theme/countdownColors.ts';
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
}

export function TaskDetailModal({
  task,
  visible,
  onClose,
  onToggleDone,
  onTaskUpdated,
}: TaskDetailModalProps) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();

  // Local state agar modal reaktif secara instan terhadap perubahan tenggat & catatan
  const [currentTask, setCurrentTask] = useState<TaskDetailModalTask | null>(task);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [editedNotes, setEditedNotes] = useState('');
  const [isDatePickerOpen, setIsDatePickerOpen] = useState(false);
  const [modalFeedbackMessage, setModalFeedbackMessage] = useState<string | null>(null);
  const [nowTime, setNowTime] = useState<number>(() => Date.now());

  // Sinkronisasi dengan task prop saat modal dibuka / berubah
  useEffect(() => {
    setCurrentTask(task);
    setIsEditingNotes(false);
    setEditedNotes(task?.notes ?? '');
    setModalFeedbackMessage(null);
  }, [task]);

  // Timer pembaruan countdown real-time tiap detik
  useEffect(() => {
    if (!visible) return;
    const interval = setInterval(() => {
      setNowTime(Date.now());
    }, 1000);
    return () => clearInterval(interval);
  }, [visible]);

  // Derived render-pass: prop task sudah berubah, tapi state currentTask baru
  // tersinkron setelah commit (useEffect) — tanpa ini modal telat satu render pass.
  const activeTask = task && currentTask?.id === task.id ? currentTask : task;

  if (!visible || !activeTask) {
    return null;
  }

  const isDone = activeTask.status === 'DONE';
  const countdown = calculateCountdown(activeTask.dueAt, nowTime);

  // Stepper Penyesuaian Tenggat Fleksibel: +1 Hari atau -1 Hari
  const handleAdjustDue = (deltaDays: number) => {
    const newDue = activeTask.dueAt + deltaDays * 86_400_000;
    try {
      updateTaskDueAtInDb(activeTask.id, newDue);
    } catch (err: any) {
      showAlert({ title: t('tasks.saveFailed'), message: err?.message || t('tasks.dueUpdateFailed'), variant: 'danger' });
      return;
    }

    const updated: TaskDetailModalTask = { ...activeTask, dueAt: newDue };
    setCurrentTask(updated);
    onTaskUpdated?.(updated);

    setModalFeedbackMessage(
      deltaDays > 0 ? t('tasks.dueExtended') : t('tasks.dueAdvanced')
    );
    setTimeout(() => {
      setModalFeedbackMessage(null);
    }, 2200);
  };

  const handlePickDueDate = (dateStr: string) => {
    const [year, month, day] = dateStr.split('-').map(Number);
    if (!year || !month || !day) return;
    const prevDate = new Date(activeTask.dueAt);
    const hours = activeTask.dueHasTime ? prevDate.getHours() : 23;
    const mins = activeTask.dueHasTime ? prevDate.getMinutes() : 59;
    const newDue = new Date(year, month - 1, day, hours, mins, 0, 0).getTime();
    try {
      updateTaskDueAtInDb(activeTask.id, newDue);
    } catch (err: any) {
      showAlert({ title: t('tasks.saveFailed'), message: err?.message || t('tasks.dueUpdateFailed'), variant: 'danger' });
      return;
    }
    const updated: TaskDetailModalTask = { ...activeTask, dueAt: newDue };
    setCurrentTask(updated);
    onTaskUpdated?.(updated);
    setModalFeedbackMessage(t('tasks.dueDateUpdated'));
    setTimeout(() => {
      setModalFeedbackMessage(null);
    }, 2200);
  };

  // Simpan Catatan Tugas
  const handleSaveNotes = () => {
    try {
      updateTaskNotesInDb(activeTask.id, editedNotes);
    } catch (err: any) {
      showAlert({ title: t('tasks.saveFailed'), message: err?.message || t('tasks.notesUpdateFailed'), variant: 'danger' });
      return;
    }
    const updated: TaskDetailModalTask = { ...activeTask, notes: editedNotes };
    setCurrentTask(updated);
    setIsEditingNotes(false);
    onTaskUpdated?.(updated);

    setModalFeedbackMessage(t('tasks.notesUpdated'));
    setTimeout(() => {
      setModalFeedbackMessage(null);
    }, 2200);
  };

  // Toggle Selesai / Buka Kembali
  const handleToggle = () => {
    onToggleDone?.(activeTask);
    onClose();
  };

  const handleClose = () => {
    setIsEditingNotes(false);
    onClose();
  };

  return (
    <KawalSheet
      visible={visible}
      onClose={handleClose}
      closeLabel={t('tasks.closeA11y')}
      headerLeft={
        <View style={styles.modalHeaderBadges}>
          <Badge
            label={activeTask.type ? t(`tasks.type${activeTask.type}`) : t('tasks.typeDefault')}
            variant={
              activeTask.type === 'ASSIGNMENT'
                ? 'mint'
                : activeTask.type === 'REPORT'
                  ? 'yellow'
                  : activeTask.type === 'QUIZ'
                    ? 'coral'
                    : 'periwinkle'
            }
            size="sm"
          />
          {activeTask.priority === 2 && (
            <Badge label={t('tasks.highPriority')} variant="coral" size="sm" />
          )}
        </View>
      }
      footer={
              <View style={styles.modalFooterRow}>
                {/* Pintasan ke Layar Tugas */}
                <Pressable
                  style={styles.modalSecondaryBtn}
                  onPress={() => {
                    onClose();
                    router.push('/(tabs)/tasks');
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t('tasks.openTasksA11y')}
                >
                  <ArrowUpRight size={15} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.modalSecondaryBtnText} numberOfLines={1}>
                    {t('tabs.tasks')}
                  </Text>
                </Pressable>

                {/* Tombol Utama: Tandai Selesai / Buka Kembali */}
                <Pressable
                  style={[
                    styles.modalPrimaryBtn,
                    isDone && { backgroundColor: THEME.colors.surface },
                  ]}
                  onPress={handleToggle}
                  accessibilityRole="button"
                  accessibilityLabel={isDone ? t('tasks.reopenA11y') : t('tasks.markDoneA11y')}
                >
                  <Check size={18} color={isDone ? THEME.colors.ink : THEME.colors.onPrimary} strokeWidth={3} />
                  <Text style={[styles.modalPrimaryBtnText, isDone && { color: THEME.colors.ink }]}>
                    {isDone ? t('tasks.reopen') : t('tasks.markDone')}
                  </Text>
                </Pressable>
              </View>
      }
    >
              {/* Judul Tugas */}
              <Text style={styles.modalTitle}>{activeTask.title}</Text>

              {/* Notifikasi Feedback Perubahan Tenggat/Catatan Langsung di Dalam Kartu */}
              {modalFeedbackMessage && (
                <View style={styles.modalFeedbackPill}>
                  <Check size={12} color={THEME.colors.onMint} strokeWidth={3} />
                  <Text style={styles.modalFeedbackText}>{modalFeedbackMessage}</Text>
                </View>
              )}

              {/* Bento Row Asimetris: Info Tenggat + Countdown */}
              <View style={styles.bentoRow}>
                <View style={styles.bentoInfoCard}>
                  {activeTask.courseName && (
                    <Pressable
                      onPress={() => {
                        if (activeTask.courseId) {
                          onClose();
                          router.push({
                            pathname: '/course/[id]',
                            params: { id: activeTask.courseId },
                          });
                        }
                      }}
                      hitSlop={4}
                      accessibilityRole="button"
                      accessibilityLabel={t('tasks.openCourseA11y', { name: activeTask.courseName })}
                      style={{ alignSelf: 'flex-start' }}
                    >
                      <Badge
                        label={activeTask.courseName}
                        variant={(activeTask.courseColorKey ?? 'periwinkle') as 'periwinkle'}
                        size="sm"
                      />
                    </Pressable>
                  )}

                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Clock size={13} color={THEME.colors.ink} strokeWidth={2.5} />
                    <Text style={styles.taskDueText}>
                      {formatTaskDueDate(activeTask.dueAt, activeTask.dueHasTime)}
                    </Text>
                  </View>

                  <View style={styles.dueActionRow}>
                    <Pressable
                      style={styles.dueChipBtn}
                      onPress={() => setIsDatePickerOpen(true)}
                      accessibilityRole="button"
                      accessibilityLabel={t('tasks.changeDate')}
                    >
                      <Calendar size={12} color={THEME.colors.ink} strokeWidth={2.5} />
                      <Text style={styles.dueChipText}>{t('tasks.changeDate')}</Text>
                    </Pressable>
                    <Pressable
                      style={styles.dueChipBtn}
                      onPress={() => handleAdjustDue(1)}
                      accessibilityRole="button"
                      accessibilityLabel={t('tasks.plusDayA11y')}
                    >
                      <Plus size={12} color={THEME.colors.ink} strokeWidth={2.5} />
                      <Text style={styles.dueChipText}>{t('tasks.plusOneDayShort')}</Text>
                    </Pressable>
                  </View>
                </View>

                <View
                  style={[
                    styles.bentoCountdownCard,
                    { backgroundColor: countdownTagColors(THEME.colors, countdown.colorKey, THEME.colors.mint).bg },
                  ]}
                >
                  <View style={styles.bentoCountdownTop}>
                    <Timer
                      size={16}
                      color={countdownTagColors(THEME.colors, countdown.colorKey, THEME.colors.mint).fg}
                      strokeWidth={2.5}
                    />
                    <Badge label={countdown.badgeLabel} variant="white" size="sm" />
                  </View>
                  <Text
                    style={[
                      styles.modalCountdownText,
                      { color: countdownTagColors(THEME.colors, countdown.colorKey, THEME.colors.mint).fg },
                    ]}
                  >
                    {countdown.text}
                  </Text>
                </View>
              </View>

              {/* Catatan / Notes dengan Fitur Edit Langsung */}
              <Pressable
                disabled={isEditingNotes}
                onPress={() => {
                  setEditedNotes(activeTask.notes ?? '');
                  setIsEditingNotes(true);
                }}
                style={styles.modalNotesBox}
                accessibilityRole={isEditingNotes ? undefined : 'button'}
                accessibilityLabel={isEditingNotes ? undefined : t('tasks.editNotesA11y')}
              >
                <View style={styles.modalNotesHeader}>
                  <Text style={styles.modalNotesLabel} selectable={false}>
                    {t('tasks.notes')}
                  </Text>
                  {!isEditingNotes && (
                    <Pressable
                      style={styles.modalNotesEditBtn}
                      onPress={() => {
                        setEditedNotes(activeTask.notes ?? '');
                        setIsEditingNotes(true);
                      }}
                      hitSlop={6}
                      accessibilityRole="button"
                      accessibilityLabel={t('tasks.editNotesA11y')}
                    >
                      <Pencil size={14} color={THEME.colors.ink} strokeWidth={2.5} />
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
                      multiline
                      autoFocus
                      autoComplete="off"
                      importantForAutofill="no"
                      textContentType="none"
                    />
                    <View style={styles.modalNotesActionRow}>
                      <Pressable
                        style={styles.modalNotesCancelBtn}
                        onPress={() => setIsEditingNotes(false)}
                        accessibilityRole="button"
                        accessibilityLabel={t('tasks.cancelEditA11y')}
                      >
                        <Text style={styles.modalNotesBtnText}>{t('actions.cancel')}</Text>
                      </Pressable>
                      <Pressable
                        style={styles.modalNotesSaveBtn}
                        onPress={handleSaveNotes}
                        accessibilityRole="button"
                        accessibilityLabel={t('tasks.saveNotesA11y')}
                      >
                        <Text style={styles.modalNotesBtnText}>{t('actions.save')}</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.modalNotesText} selectable={false}>
                    {activeTask.notes && activeTask.notes.trim().length > 0
                      ? activeTask.notes
                      : t('tasks.noNotes')}
                  </Text>
                )}
              </Pressable>

      <KawalDatePickerModal
        visible={isDatePickerOpen}
        value={localDateStr(activeTask.dueAt)}
        onChange={(dateStr) => {
          setIsDatePickerOpen(false);
          handlePickDueDate(dateStr);
        }}
        onClose={() => setIsDatePickerOpen(false)}
      />
      {alertElement}
    </KawalSheet>
  );
}
