import React, { useMemo, useRef, useState } from 'react';
import { View, Text, TextInput, Keyboard } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { Clock, AlertTriangle } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { daysShort } from '../../../i18n/dateNames.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { useKawalAlert } from '../../../components/ui/useKawalAlert.tsx';
import { Checkbox } from '../../../components/ui/Checkbox.tsx';
import { KawalTimePickerModal } from '../../../components/ui/KawalTimePickerModal.tsx';
import { KawalSheet } from '../../../components/ui/KawalSheet.tsx';
import type { Course, Event, Semester } from '../../../domain/types.ts';
import { formatMinutesToTime } from '../../../domain/time.ts';
import { COURSE_COLOR_KEYS, pickNextCourseColor } from '../../../domain/courseColors.ts';
import {
  MAX_CLASS_NAME_LENGTH,
  MAX_COURSE_CODE_LENGTH,
  MAX_COURSE_NAME_LENGTH,
  MAX_LECTURER_NAME_LENGTH,
} from '../../../domain/constants.ts';
import {
  buildWeeklyCourseEvent,
  resolveCourseEndMin,
} from '../../../domain/courseSchedule.ts';
import { toAcademicTitleCase, sanitizeLecturerName } from '../../../domain/sanitizer.ts';
import { insertCourseWithScheduleToDb } from '../../../data/repositories/coursesRepo.ts';
import { getEventsFromDb } from '../../../data/repositories/calendarRepo.ts';
import { overlaps } from '../../../domain/conflicts.ts';
import ConflictWarningModal, { type ConflictModalData } from '../../modals/ConflictWarningModal.tsx';
import { createStyles } from './addCourseSheet.styles.ts';

const COURSE_COLORS = COURSE_COLOR_KEYS;

const DAY_VALUES = [1, 2, 3, 4, 5, 6, 7] as const;

function readEndMin(startMin: number, credits: number): { value: number | null; error: string | null } {
  try {
    return { value: resolveCourseEndMin(startMin, credits), error: null };
  } catch (err: any) {
    return { value: null, error: err?.message ?? 'Jadwal tidak valid.' };
  }
}

export interface AddCourseSheetProps {
  semester: Semester | null;
  sortOrder: number;
  /** Warna mata kuliah yang sudah ada (terlama ke terbaru), untuk memilih warna otomatis. */
  existingColorKeys: readonly (string | undefined)[];
  onClose: () => void;
  onSaved: () => void;
}

export function AddCourseSheet({ semester, sortOrder, existingColorKeys, onClose, onSaved }: AddCourseSheetProps) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const dayLabels = daysShort();
  const { showAlert, alertElement } = useKawalAlert();

  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [selectedCredits, setSelectedCredits] = useState<number>(3);
  const [lecturer, setLecturer] = useState('');
  const [className, setClassName] = useState('');
  const [selectedColor, setSelectedColor] = useState<string>(() => pickNextCourseColor(existingColorKeys));

  const [isScheduleEnabled, setIsScheduleEnabled] = useState(true);
  const [selectedDay, setSelectedDay] = useState<number>(1);
  const [startMin, setStartMin] = useState<number>(8 * 60);
  const [customEndMin, setCustomEndMin] = useState<number | null>(null);
  const [isTimePickerOpen, setIsTimePickerOpen] = useState(false);
  const [isEndTimePickerOpen, setIsEndTimePickerOpen] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitLockRef = useRef(false);
  const forceSaveRef = useRef(false);
  const [conflictModalVisible, setConflictModalVisible] = useState(false);
  const [conflictModalData, setConflictModalData] = useState<ConflictModalData | null>(null);

  const endMin = useMemo(
    () => readEndMin(startMin, selectedCredits),
    [startMin, selectedCredits]
  );

  const effectiveEndMin = customEndMin ?? (endMin.value ?? Math.min(startMin + selectedCredits * 50, 1439));

  // Deteksi bentrok real-time dengan jadwal mingguan lain di semester ini
  const conflictSchedule = useMemo(() => {
    if (!isScheduleEnabled || !semester || effectiveEndMin <= startMin) return null;
    const allEvents = getEventsFromDb(semester.id);
    for (const ev of allEvents) {
      if (
        ev.repeat === 'WEEKLY' &&
        ev.weekday === selectedDay &&
        !ev.deletedAt &&
        overlaps({ startMin, endMin: effectiveEndMin }, { startMin: ev.startMin, endMin: ev.endMin })
      ) {
        return ev;
      }
    }
    return null;
  }, [isScheduleEnabled, semester, selectedDay, startMin, effectiveEndMin]);

  // Sheet tampil sampai `open` jadi false; onClose induk dipanggil setelah animasi keluar selesai.
  const [open, setOpen] = useState(true);
  const afterCloseRef = useRef<(() => void) | undefined>(undefined);

  const closeSheet = (after?: () => void) => {
    Keyboard.dismiss();
    afterCloseRef.current = after;
    setOpen(false);
  };

  const handleClosed = () => {
    onClose();
    const after = afterCloseRef.current;
    afterCloseRef.current = undefined;
    after?.();
  };

  const handleSave = () => {
    if (submitLockRef.current) return;
    if (!courseName.trim()) {
      showAlert({ title: t('semesterPage.attention'), message: t('addCourse.nameRequired') });
      return;
    }
    if (!semester) {
      showAlert({ title: t('semesterPage.attention'), message: t('courses.noActiveSemester') });
      return;
    }
    if (isScheduleEnabled && !endMin.value) {
      showAlert({ title: t('semesterPage.attention'), message: endMin.error ?? t('addCourse.scheduleInvalid') });
      return;
    }

    if (isScheduleEnabled && conflictSchedule && !forceSaveRef.current) {
      const overlapMinutes =
        Math.min(effectiveEndMin, conflictSchedule.endMin) -
        Math.max(startMin, conflictSchedule.startMin);
      setConflictModalData({
        mode: 'confirm',
        courseName: conflictSchedule.title,
        existingTime: `${formatMinutesToTime(conflictSchedule.startMin)}–${formatMinutesToTime(conflictSchedule.endMin)}`,
        existingRoom: conflictSchedule.room ?? t('calendar.roomUnset'),
        incomingName: toAcademicTitleCase(courseName),
        incomingTime: `${formatMinutesToTime(startMin)}–${formatMinutesToTime(effectiveEndMin)}`,
        incomingRoom: className.trim() ? toAcademicTitleCase(className) : t('calendar.roomUnset'),
        overlapMinutes: String(overlapMinutes),
      });
      setConflictModalVisible(true);
      return;
    }

    const now = Date.now();
    const sanitizedName = toAcademicTitleCase(courseName);
    const sanitizedCode = courseCode.trim().toUpperCase() || undefined;
    const sanitizedLecturer = lecturer.trim() ? sanitizeLecturerName(lecturer) : undefined;
    const sanitizedClass = className.trim() ? toAcademicTitleCase(className) : undefined;

    const newCourse: Course = {
      id: 'c-' + now,
      semesterId: semester.id,
      name: sanitizedName,
      code: sanitizedCode,
      lecturer: sanitizedLecturer,
      className: sanitizedClass,
      credits: selectedCredits,
      colorKey: selectedColor,
      sortOrder,
      createdAt: now,
      updatedAt: now,
    };

    submitLockRef.current = true;
    setIsSubmitting(true);

    let scheduleEvent: Event | undefined;
    try {
      if (isScheduleEnabled) {
        scheduleEvent = buildWeeklyCourseEvent({
          course: newCourse,
          schedule: { weekday: selectedDay, startMin, endMin: effectiveEndMin },
          semester,
          now,
        });
      }
      insertCourseWithScheduleToDb(newCourse, scheduleEvent);
    } catch (err: any) {
      submitLockRef.current = false;
      setIsSubmitting(false);
      showAlert({ title: t('tasks.saveFailed'), message: err?.message || t('addCourse.saveFailed'), variant: 'danger' });
      return;
    }

    closeSheet(onSaved);
  };

  const canSave =
    courseName.trim().length > 0 &&
    !isSubmitting &&
    (!isScheduleEnabled || effectiveEndMin > startMin);

  return (
    <KawalSheet
      visible={open}
      onClose={() => closeSheet()}
      onClosed={handleClosed}
      title={t('addCourse.title')}
      closeLabel={t('courses.close')}
      footer={
        <View style={styles.saveButtonContainer}>
          <View style={styles.saveButtonShadow} />
          <Pressable
            style={({ pressed }) => [
              styles.saveButton,
              !canSave && styles.saveButtonDisabled,
              pressed && canSave && { transform: [{ translateX: 2 }, { translateY: 2 }] },
            ]}
            onPress={handleSave}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityLabel={t('addCourse.save')}
          >
            <Text style={[styles.saveButtonText, !canSave && styles.saveButtonTextDisabled]}>
              {t('addCourse.save')}
            </Text>
          </Pressable>
        </View>
      }
    >
          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t('addCourse.name')}</Text>
            <TextInput
              style={styles.input}
              value={courseName}
              onChangeText={setCourseName}
              placeholder={t('addCourse.namePh')}
              placeholderTextColor={THEME.overlay.tint(0.4)}
              maxLength={MAX_COURSE_NAME_LENGTH}
              autoCorrect={false}
              spellCheck={false}
              autoComplete="off"
              importantForAutofill="no"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t('addCourse.code')}</Text>
            <TextInput
              style={styles.input}
              value={courseCode}
              onChangeText={setCourseCode}
              placeholder={t('addCourse.codePh')}
              placeholderTextColor={THEME.overlay.tint(0.4)}
              maxLength={MAX_COURSE_CODE_LENGTH}
              autoCapitalize="characters"
              autoCorrect={false}
              spellCheck={false}
              autoComplete="off"
              importantForAutofill="no"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t('addCourse.credits')}</Text>
            <View style={styles.sksRow}>
              {[1, 2, 3, 4, 6].map((credit) => (
                <Pressable
                  key={credit}
                  onPress={() => setSelectedCredits(credit)}
                  style={[styles.sksChip, selectedCredits === credit && styles.sksChipActive]}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selectedCredits === credit }}
                  accessibilityLabel={t('courses.sks', { count: credit })}
                >
                  <Text
                    style={[
                      styles.sksChipText,
                      selectedCredits === credit && styles.sksChipTextActive,
                    ]}
                  >
                    {t('courses.sks', { count: credit })}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t('addCourse.lecturer')}</Text>
            <TextInput
              style={styles.input}
              value={lecturer}
              onChangeText={setLecturer}
              placeholder={t('addCourse.lecturerPh')}
              placeholderTextColor={THEME.overlay.tint(0.4)}
              maxLength={MAX_LECTURER_NAME_LENGTH}
              autoCorrect={false}
              spellCheck={false}
              autoComplete="off"
              importantForAutofill="no"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t('addCourse.className')}</Text>
            <TextInput
              style={styles.input}
              value={className}
              onChangeText={setClassName}
              placeholder={t('addCourse.classNamePh')}
              placeholderTextColor={THEME.overlay.tint(0.4)}
              maxLength={MAX_CLASS_NAME_LENGTH}
              autoCorrect={false}
              spellCheck={false}
              autoComplete="off"
              importantForAutofill="no"
            />
          </View>

          <View style={styles.inputGroup}>
            <Text style={styles.inputLabel}>{t('addCourse.color')}</Text>
            <View style={styles.colorRow}>
              {COURSE_COLORS.map((col) => {
                const isSelected = selectedColor === col;
                return (
                  <Pressable
                    key={col}
                    onPress={() => setSelectedColor(col)}
                    style={[
                      styles.colorCircle,
                      { backgroundColor: THEME.colors.course[col] },
                      isSelected && styles.colorCircleSelected,
                    ]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSelected }}
                    accessibilityLabel={t('addCourse.colorA11y', { name: t(`addCourse.color${col.charAt(0).toUpperCase()}${col.slice(1)}`) })}
                  />
                );
              })}
            </View>
          </View>

          <View style={styles.scheduleHeader}>
            <Text style={styles.scheduleHeaderLabel}>{t('addCourse.schedule')}</Text>
            <Checkbox
              checked={isScheduleEnabled}
              onToggle={() => setIsScheduleEnabled((prev) => !prev)}
              accessibilityLabel={t('addCourse.scheduleA11y')}
            />
          </View>

          {isScheduleEnabled && (
            <View style={styles.scheduleBox}>
              <View style={styles.dayRow}>
                {DAY_VALUES.map((value) => {
                  const label = dayLabels[value - 1];
                  const isActive = selectedDay === value;
                  return (
                    <Pressable
                      key={value}
                      onPress={() => setSelectedDay(value)}
                      style={[styles.dayChip, isActive && styles.dayChipActive]}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                      accessibilityLabel={t('addCourse.dayA11y', { name: label })}
                    >
                      <Text style={[styles.dayChipText, isActive && styles.dayChipTextActive]}>{label}</Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.timeRows}>
                <Pressable
                  style={styles.timeField}
                  onPress={() => setIsTimePickerOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel={t('addCourse.startA11y', { time: formatMinutesToTime(startMin) })}
                >
                  <View>
                    <Text style={styles.timeLabel}>{t('addCourse.start')}</Text>
                    <Text style={styles.timeValue}>{formatMinutesToTime(startMin)}</Text>
                  </View>
                  <Clock size={16} color={THEME.colors.ink} strokeWidth={2} />
                </Pressable>

                <Pressable
                  style={styles.timeField}
                  onPress={() => setIsEndTimePickerOpen(true)}
                  accessibilityRole="button"
                  accessibilityLabel={t('addCourse.endA11y', { time: formatMinutesToTime(effectiveEndMin) })}
                >
                  <View>
                    <Text style={styles.timeLabel}>{t('addCourse.end')}</Text>
                    <Text style={styles.timeValue}>{formatMinutesToTime(effectiveEndMin)}</Text>
                  </View>
                  <Clock size={16} color={THEME.colors.ink} strokeWidth={2} />
                </Pressable>
              </View>

              {effectiveEndMin <= startMin ? (
                <Text style={styles.scheduleError}>{t('addCourse.endBeforeStart')}</Text>
              ) : (
                <Text style={styles.scheduleHint}>
                  {customEndMin !== null
                    ? t('addCourse.manualHint', {
                        hours: Math.floor((effectiveEndMin - startMin) / 60),
                        minutes: (effectiveEndMin - startMin) % 60,
                      })
                    : t('addCourse.autoHint', { credits: selectedCredits })}
                </Text>
              )}

              {conflictSchedule && (
                <View style={styles.conflictBanner}>
                  <AlertTriangle size={16} color={THEME.colors.coralInk} strokeWidth={2.5} />
                  <Text style={styles.conflictText}>
                    {t('scheduleForm.conflictDesc')} {conflictSchedule.title} (
                    {formatMinutesToTime(conflictSchedule.startMin)}–
                    {formatMinutesToTime(conflictSchedule.endMin)})
                  </Text>
                </View>
              )}
            </View>
          )}

      <KawalTimePickerModal
        visible={isTimePickerOpen}
        value={startMin}
        onChange={(val) => {
          setStartMin(val);
          // Jika custom belum di-set atau sekarang invalid, sinkronkan
          if (customEndMin === null || customEndMin <= val) {
            setCustomEndMin(null);
          }
          setIsTimePickerOpen(false);
        }}
        onClose={() => setIsTimePickerOpen(false)}
      />

      <KawalTimePickerModal
        visible={isEndTimePickerOpen}
        value={effectiveEndMin}
        onChange={(val) => {
          setCustomEndMin(val);
          setIsEndTimePickerOpen(false);
        }}
        onClose={() => setIsEndTimePickerOpen(false)}
      />
      <ConflictWarningModal
        visible={conflictModalVisible}
        data={conflictModalData}
        onClose={() => setConflictModalVisible(false)}
        onDecision={(saveAnyway) => {
          setConflictModalVisible(false);
          if (saveAnyway) {
            forceSaveRef.current = true;
            handleSave();
            forceSaveRef.current = false;
          }
        }}
      />
      {alertElement}
    </KawalSheet>
  );
}
