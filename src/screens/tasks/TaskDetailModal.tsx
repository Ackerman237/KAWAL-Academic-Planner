import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  Pressable,
  TextInput,
  TouchableWithoutFeedback,
} from 'react-native';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { X, Check, Timer, Clock, Minus, Plus } from 'lucide-react-native';
import { THEME } from '../../theme/tokens.ts';
import { modalAnimation } from '../../features/device/motion.ts';
import { useKawalAlert } from '../../components/ui/useKawalAlert.tsx';
import { Badge } from '../../components/ui/Badge.tsx';
import type { Task } from '../../domain/types.ts';
import {
  formatTaskDueDate,
  updateTaskDueAtInDb,
  updateTaskNotesInDb,
} from '../../data/repositories/tasksRepo.ts';
import { calculateCountdown } from '../home/homeUtils.ts';
import { styles } from './taskDetailModal.styles.ts';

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
  const { t } = useTranslation();
  const { showAlert, alertElement } = useKawalAlert();
  const router = useRouter();

  // Local state agar modal reaktif secara instan terhadap perubahan tenggat & catatan
  const [currentTask, setCurrentTask] = useState<TaskDetailModalTask | null>(task);
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [editedNotes, setEditedNotes] = useState('');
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

  return (
    <Modal
      visible={visible}
      transparent
      animationType={modalAnimation('fade')}
      onRequestClose={() => {
        setIsEditingNotes(false);
        onClose();
      }}
      statusBarTranslucent
    >
      <TouchableWithoutFeedback
        onPress={() => {
          setIsEditingNotes(false);
          onClose();
        }}
      >
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalContent}>
              {/* Header Modal: Tipe & Prioritas & Tombol Tutup */}
              <View style={styles.modalHeader}>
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
                <Pressable
                  style={styles.modalCloseBtn}
                  onPress={() => {
                    setIsEditingNotes(false);
                    onClose();
                  }}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={t('tasks.closeA11y')}
                >
                  <X size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                </Pressable>
              </View>

              {/* Judul Tugas */}
              <Text style={styles.modalTitle}>{activeTask.title}</Text>

              {/* Notifikasi Feedback Perubahan Tenggat/Catatan Langsung di Dalam Kartu */}
              {modalFeedbackMessage && (
                <View style={styles.modalFeedbackPill}>
                  <Check size={12} color={THEME.colors.ink} strokeWidth={3} />
                  <Text style={styles.modalFeedbackText}>{modalFeedbackMessage}</Text>
                </View>
              )}

              {/* Live Countdown Box Adaptif */}
              <View
                style={[
                  styles.modalCountdownBox,
                  {
                    backgroundColor:
                      countdown.colorKey === 'coral'
                        ? THEME.colors.coral
                        : countdown.colorKey === 'yellow'
                          ? THEME.colors.primary
                          : THEME.colors.mint,
                  },
                ]}
              >
                <View style={styles.modalCountdownLeft}>
                  <Timer size={18} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.modalCountdownText}>{countdown.text}</Text>
                </View>
                <Badge label={countdown.badgeLabel} variant="white" size="sm" />
              </View>

              {/* Meta Tugas: Mata Kuliah & Tanggal Formal */}
              <View style={styles.modalMetaRow}>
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
                  >
                    <Badge
                      label={activeTask.courseName}
                      variant={(activeTask.courseColorKey ?? 'periwinkle') as 'periwinkle'}
                      size="sm"
                    />
                  </Pressable>
                )}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Clock size={14} color={THEME.colors.ink} strokeWidth={2} />
                  <Text style={styles.taskDueText}>
                    {formatTaskDueDate(activeTask.dueAt, activeTask.dueHasTime)}
                  </Text>
                </View>
              </View>

              {/* Catatan / Notes dengan Fitur Edit Langsung */}
              <View style={styles.modalNotesBox}>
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
              </View>

              {/* Action Buttons Neo-Brutalist */}
              <View style={styles.modalActionButtons}>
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
                  <Check size={18} color={THEME.colors.ink} strokeWidth={3} />
                  <Text style={styles.modalPrimaryBtnText}>
                    {isDone ? t('tasks.reopen') : t('tasks.markDone')}
                  </Text>
                </Pressable>

                {/* Stepper Penyesuaian Tenggat: Tombol -1 Hari dan +1 Hari */}
                <View style={styles.modalStepperRow}>
                  <Pressable
                    style={styles.modalStepperBtn}
                    onPress={() => handleAdjustDue(-1)}
                    accessibilityRole="button"
                    accessibilityLabel={t('tasks.minusDayA11y')}
                  >
                    <Minus size={15} color={THEME.colors.ink} strokeWidth={2.5} />
                    <Text style={styles.modalStepperBtnText}>{t('tasks.minusDay')}</Text>
                  </Pressable>

                  <Pressable
                    style={styles.modalStepperBtn}
                    onPress={() => handleAdjustDue(1)}
                    accessibilityRole="button"
                    accessibilityLabel={t('tasks.plusDayA11y')}
                  >
                    <Plus size={15} color={THEME.colors.ink} strokeWidth={2.5} />
                    <Text style={styles.modalStepperBtnText}>{t('tasks.plusDay')}</Text>
                  </Pressable>
                </View>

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
                  <Text style={styles.modalSecondaryBtnText}>{t('tasks.openTasks')}</Text>
                </Pressable>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
      {alertElement}
    </Modal>
  );
}
