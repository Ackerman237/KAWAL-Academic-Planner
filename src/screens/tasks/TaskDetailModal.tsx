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
      showAlert({ title: 'Gagal Menyimpan', message: err?.message || 'Tidak dapat memperbarui tenggat tugas.', variant: 'danger' });
      return;
    }

    const updated: TaskDetailModalTask = { ...activeTask, dueAt: newDue };
    setCurrentTask(updated);
    onTaskUpdated?.(updated);

    setModalFeedbackMessage(
      deltaDays > 0 ? 'Tenggat diperpanjang +1 Hari' : 'Tenggat dimajukan -1 Hari'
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
      showAlert({ title: 'Gagal Menyimpan', message: err?.message || 'Tidak dapat memperbarui catatan.', variant: 'danger' });
      return;
    }
    const updated: TaskDetailModalTask = { ...activeTask, notes: editedNotes };
    setCurrentTask(updated);
    setIsEditingNotes(false);
    onTaskUpdated?.(updated);

    setModalFeedbackMessage('Catatan diperbarui');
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
                    label={activeTask.type ?? 'TUGAS'}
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
                    <Badge label="PRIORITAS TINGGI" variant="coral" size="sm" />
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
                  accessibilityLabel="Tutup dialog"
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
                    accessibilityLabel={`Buka detail mata kuliah ${activeTask.courseName}`}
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
                    Catatan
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
                      accessibilityLabel="Ubah catatan tugas"
                    >
                      <Text style={styles.modalNotesEditText}>Ubah</Text>
                    </Pressable>
                  )}
                </View>

                {isEditingNotes ? (
                  <View>
                    <TextInput
                      style={styles.modalNotesInput}
                      value={editedNotes}
                      onChangeText={setEditedNotes}
                      placeholder="Tulis catatan tugas..."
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
                        accessibilityLabel="Batal ubah catatan"
                      >
                        <Text style={styles.modalNotesBtnText}>Batal</Text>
                      </Pressable>
                      <Pressable
                        style={styles.modalNotesSaveBtn}
                        onPress={handleSaveNotes}
                        accessibilityRole="button"
                        accessibilityLabel="Simpan catatan tugas"
                      >
                        <Text style={styles.modalNotesBtnText}>Simpan</Text>
                      </Pressable>
                    </View>
                  </View>
                ) : (
                  <Text style={styles.modalNotesText} selectable={false}>
                    {activeTask.notes && activeTask.notes.trim().length > 0
                      ? activeTask.notes
                      : 'Tidak ada catatan tambahan untuk tugas ini.'}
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
                  accessibilityLabel={isDone ? 'Buka kembali tugas ini' : 'Tandai tugas ini selesai'}
                >
                  <Check size={18} color={THEME.colors.ink} strokeWidth={3} />
                  <Text style={styles.modalPrimaryBtnText}>
                    {isDone ? 'Buka Kembali Tugas' : 'Tandai Selesai'}
                  </Text>
                </Pressable>

                {/* Stepper Penyesuaian Tenggat: Tombol -1 Hari dan +1 Hari */}
                <View style={styles.modalStepperRow}>
                  <Pressable
                    style={styles.modalStepperBtn}
                    onPress={() => handleAdjustDue(-1)}
                    accessibilityRole="button"
                    accessibilityLabel="Kurangi tenggat satu hari"
                  >
                    <Minus size={15} color={THEME.colors.ink} strokeWidth={2.5} />
                    <Text style={styles.modalStepperBtnText}>-1 Hari</Text>
                  </Pressable>

                  <Pressable
                    style={styles.modalStepperBtn}
                    onPress={() => handleAdjustDue(1)}
                    accessibilityRole="button"
                    accessibilityLabel="Tambah tenggat satu hari"
                  >
                    <Plus size={15} color={THEME.colors.ink} strokeWidth={2.5} />
                    <Text style={styles.modalStepperBtnText}>+1 Hari (Tunda)</Text>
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
                  accessibilityLabel="Buka di layar tugas"
                >
                  <Text style={styles.modalSecondaryBtnText}>Buka Layar Tugas →</Text>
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
