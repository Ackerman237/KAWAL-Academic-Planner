import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, TextInput, StyleSheet } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import {
  CalendarOff,
  CalendarCheck,
  BookOpen,
  MapPin,
  User,
  Clock,
  AlertCircle,
  Info,
} from 'lucide-react-native';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { isTactileEnabled } from '../../../features/device/motion.ts';
import { KawalSheet } from '../../../components/ui/KawalSheet.tsx';
import type { EventException } from '../../../domain/types.ts';
import {
  formatDateIndoShort,
  formatMinutesToTime,
  localTodayStr,
} from '../../../domain/time.ts';
import {
  insertEventExceptionToDb,
  deleteEventExceptionByEventDateToDb,
  type CalendarOccurrence,
} from '../../../data/repositories/calendarRepo.ts';

interface ClassSessionActionModalProps {
  visible: boolean;
  occurrence: CalendarOccurrence | null;
  onClose: () => void;
  onRefresh: () => void;
  onNavigateToCourse?: (courseId: string) => void;
}

const CANCEL_REASON_KEYS = [
  'session.reasonAbsent',
  'session.reasonMakeup',
  'session.reasonHoliday',
  'session.reasonSelfStudy',
] as const;

export function ClassSessionActionModal({
  visible,
  occurrence,
  onClose,
  onRefresh,
  onNavigateToCourse,
}: ClassSessionActionModalProps) {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [selectedReason, setSelectedReason] = useState<string>(CANCEL_REASON_KEYS[0]);
  const [customNote, setCustomNote] = useState<string>('');

  useEffect(() => {
    if (visible) {
      setSelectedReason(CANCEL_REASON_KEYS[0]);
      setCustomNote('');
    }
  }, [visible, occurrence]);

  if (!occurrence) return null;

  const todayStr = localTodayStr(Date.now());
  const isPastSession = occurrence.date < todayStr;
  const isAcademic = occurrence.kind === 'LECTURE' || occurrence.kind === 'PRACTICUM' || occurrence.kind === 'EXAM';
  const isCancelled = occurrence.isCancelled;
  const isMoved = occurrence.isMoved;

  const handleCancelSession = () => {
    const finalReason = customNote.trim() ? customNote.trim() : t(selectedReason);
    const newExc: EventException = {
      id: `exc-${occurrence.eventId}-${occurrence.date}`,
      eventId: occurrence.eventId,
      date: occurrence.date,
      type: 'CANCELLED',
      note: finalReason,
      createdAt: Date.now(),
    };

    insertEventExceptionToDb(newExc);
    onRefresh();
  };

  const handleRestoreSession = () => {
    deleteEventExceptionByEventDateToDb(occurrence.eventId, occurrence.date);
    onRefresh();
  };

  return (
    <KawalSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('session.closeA11y')}
      headerLeft={
        <View>
          <Text style={styles.headerTitle}>{t('session.title')}</Text>
          <Text style={styles.headerSubtitle}>
            {formatDateIndoShort(occurrence.date)} • {formatMinutesToTime(occurrence.startMin)} - {formatMinutesToTime(occurrence.endMin)} WIB
          </Text>
        </View>
      }
    >
            {/* Info Kartu Sesi */}
            <View style={styles.infoBox}>
              <View style={styles.infoBadgeRow}>
                <View style={styles.courseCodeBadge}>
                  <Text style={styles.courseCodeBadgeText}>
                    {occurrence.courseCode ?? t('session.academicSession')}
                  </Text>
                </View>
                <View style={styles.timeTag}>
                  <Clock size={12} color={THEME.colors.ink} strokeWidth={2} />
                  <Text style={styles.timeTagText}>
                    {formatMinutesToTime(occurrence.startMin)} - {formatMinutesToTime(occurrence.endMin)}
                  </Text>
                </View>
              </View>

              <Text style={[styles.occurrenceTitle, isCancelled && styles.strikethroughText]}>
                {occurrence.title}
              </Text>

              <View style={styles.footerRow}>
                <View style={styles.footerItem}>
                  <MapPin size={13} color={THEME.colors.ink} strokeWidth={2} />
                  <Text style={[styles.footerText, isCancelled && styles.strikethroughText]}>
                    {occurrence.room ?? t('calendar.roomUnset')}
                  </Text>
                </View>
                {occurrence.lecturer ? (
                  <View style={styles.footerItem}>
                    <User size={13} color={THEME.colors.ink} strokeWidth={2} />
                    <Text style={styles.footerText}>{occurrence.lecturer}</Text>
                  </View>
                ) : null}
              </View>
            </View>

            {/* Status Sesi & Aksi Pembatalan */}
            {isCancelled ? (
              // State 1: Sesi Sudah Dibatalkan -> Tombol Pulihkan Jadwal
              <View style={styles.cancelledStatusBox}>
                <View style={styles.statusIndicatorRow}>
                  <View style={styles.cancelledPill}>
                    <CalendarOff size={13} color={THEME.colors.ink} strokeWidth={2.5} />
                    <Text style={styles.cancelledPillText}>{t('session.statusCancelled')}</Text>
                  </View>
                </View>
                <Text style={styles.cancelledReasonDisplay}>
                  "{occurrence.exceptionNote ?? t('session.reasonAbsent')}"
                </Text>

                <Pressable
                  style={({ pressed }) => [
                    styles.actionButtonNeutral,
                    pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  onPress={handleRestoreSession}
                  accessibilityRole="button"
                  accessibilityLabel={t('session.restoreA11y')}
                >
                  <CalendarCheck size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.actionButtonText}>{t('session.restore')}</Text>
                </Pressable>
              </View>
            ) : isMoved ? (
              // State 2: Sesi Dipindahkan (MOVED)
              <View style={styles.infoBanner}>
                <Info size={16} color={THEME.colors.ink} strokeWidth={2} />
                <Text style={styles.infoBannerText}>
                  {t('session.moved')}
                </Text>
              </View>
            ) : isPastSession ? (
              // State 3: Sesi Sudah Berlalu
              <View style={styles.infoBanner}>
                <AlertCircle size={16} color={THEME.colors.muted} strokeWidth={2} />
                <Text style={styles.infoBannerTextMuted}>
                  {t('session.past')}
                </Text>
              </View>
            ) : isAcademic ? (
              // State 4: Normal & Berlaku (Hari Ini / Ke Depan)
              <View style={styles.cancelFormSection}>
                <Text style={styles.sectionTitle}>{t('session.cancelTitle')}</Text>
                <Text style={styles.sectionSubtitle}>
                  {t('session.cancelSub')}
                </Text>

                {/* Chip Pilihan Alasan Cepat */}
                <View style={styles.chipGrid}>
                  {CANCEL_REASON_KEYS.map((reason) => {
                    const isSelected = selectedReason === reason && !customNote.trim();
                    return (
                      <Pressable
                        key={reason}
                        style={[
                          styles.reasonChip,
                          isSelected && styles.reasonChipActive,
                        ]}
                        onPress={() => {
                          setSelectedReason(reason);
                          setCustomNote('');
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={t('session.pickReasonA11y', { reason: t(reason) })}
                      >
                        <Text
                          style={[
                            styles.reasonChipText,
                            isSelected && styles.reasonChipTextActive,
                          ]}
                        >
                          {t(reason)}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {/* Catatan Alasan Tambahan */}
                <TextInput
                  style={styles.customNoteInput}
                  placeholder={t('session.notePlaceholder')}
                  placeholderTextColor={THEME.colors.muted}
                  value={customNote}
                  onChangeText={setCustomNote}
                  maxLength={120}
                  autoCorrect={false}
                  autoCapitalize="sentences"
                />

                {/* Tombol Netral Tandai Dibatalkan (Surface + Ink, BUKAN coral) */}
                <Pressable
                  style={({ pressed }) => [
                    styles.actionButtonNeutral,
                    pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  onPress={handleCancelSession}
                  accessibilityRole="button"
                  accessibilityLabel={t('session.cancelA11y')}
                >
                  <CalendarOff size={16} color={THEME.colors.ink} strokeWidth={2.5} />
                  <Text style={styles.actionButtonText}>{t('session.cancelButton')}</Text>
                </Pressable>
              </View>
            ) : null}

            {/* Tombol Sekunder: Lihat Detail Mata Kuliah (Hanya jika memiliki courseId) */}
            {occurrence.courseId ? (
              <View style={styles.secondaryActionSection}>
                <Pressable
                  style={({ pressed }) => [
                    styles.actionButtonPrimary,
                    pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
                  ]}
                  onPress={() => {
                    onClose();
                    onNavigateToCourse?.(occurrence.courseId!);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={t('session.viewCourseA11y')}
                >
                  <BookOpen size={16} color={THEME.colors.onPrimary} strokeWidth={2.5} />
                  <Text style={[styles.actionButtonText, styles.actionButtonTextOnPrimary]}>{t('session.viewCourse')}</Text>
                </Pressable>
              </View>
            ) : null}
    </KawalSheet>
  );
}

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  headerTitle: {
    fontFamily: THEME.typography.fonts.headline,
    ...THEME.typography.sizes.titleMd,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  headerSubtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    color: THEME.colors.muted,
    marginTop: 2,
  },
  infoBox: {
    backgroundColor: THEME.colors.paper,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    padding: 12,
  },
  infoBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  courseCodeBadge: {
    backgroundColor: THEME.colors.lineSand,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: THEME.colors.line,
  },
  courseCodeBadgeText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.ink,
    textTransform: 'uppercase',
  },
  timeTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  timeTagText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  occurrenceTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    fontWeight: '600',
    color: THEME.colors.ink,
    marginBottom: 6,
  },
  strikethroughText: {
    textDecorationLine: 'line-through',
    color: THEME.colors.muted,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: THEME.colors.lineSand,
    paddingTop: 6,
  },
  footerItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  footerText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 11,
    color: THEME.colors.mutedStrong,
  },
  cancelledStatusBox: {
    backgroundColor: THEME.colors.surfaceVariant,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    padding: 12,
  },
  statusIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  cancelledPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: THEME.colors.lineSand,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: THEME.colors.line,
  },
  cancelledPillText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 10,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  cancelledReasonDisplay: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    fontStyle: 'italic',
    color: THEME.colors.inkSoft,
    marginBottom: 10,
  },
  cancelFormSection: {
  },
  sectionTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 12,
    fontWeight: '600',
    color: THEME.colors.ink,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  sectionSubtitle: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 11,
    color: THEME.colors.muted,
    marginBottom: 8,
  },
  chipGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 8,
  },
  reasonChip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
  },
  reasonChipActive: {
    backgroundColor: THEME.colors.lineSand,
    borderColor: THEME.colors.line,
  },
  reasonChipText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 11,
    fontWeight: '600',
    color: THEME.colors.mutedStrong,
  },
  reasonChipTextActive: {
    color: THEME.colors.ink,
    fontWeight: '700',
  },
  customNoteInput: {
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    borderRadius: 6,
    backgroundColor: THEME.colors.surface,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    color: THEME.colors.ink,
    marginBottom: 10,
  },
  actionButtonNeutral: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  actionButtonPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: 44,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.primary,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 3,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  actionButtonText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.ink,
  },
  actionButtonTextOnPrimary: {
    color: THEME.colors.onPrimary,
  },
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: THEME.colors.paper,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    borderRadius: 6,
    padding: 10,
  },
  infoBannerText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 11,
    color: THEME.colors.ink,
    flex: 1,
  },
  infoBannerTextMuted: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 11,
    color: THEME.colors.muted,
    flex: 1,
  },
  secondaryActionSection: {
    marginTop: 6,
    marginBottom: 10,
  },
});
