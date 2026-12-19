import React, { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, StyleSheet } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import {
  CalendarOff,
  CalendarCheck,
  BookOpen,
  MapPin,
  User,
  Clock,
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronUp,
  FileText,
} from 'lucide-react-native';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { isTactileEnabled, layoutAnimateNext } from '../../../features/device/motion.ts';
import { KawalSheet } from '../../../components/ui/KawalSheet.tsx';
import { Input } from '../../../components/ui/Input.tsx';
import type { EventException } from '../../../domain/types.ts';
import {
  formatDateIndoShort,
  formatMinutesToTime,
  getLocalTimezoneLabel,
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
  const [isCancelOpen, setIsCancelOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState<string>(CANCEL_REASON_KEYS[0]);
  const [customNote, setCustomNote] = useState<string>('');

  useEffect(() => {
    if (visible) {
      setIsCancelOpen(false);
      setSelectedReason(CANCEL_REASON_KEYS[0]);
      setCustomNote('');
    }
  }, [visible, occurrence]);

  if (!occurrence) return null;

  const isCancelled = occurrence.isCancelled;
  const isMoved = occurrence.isMoved;
  const durationMin = Math.max(0, occurrence.endMin - occurrence.startMin);
  const durationLabel =
    durationMin >= 60
      ? `${Math.floor(durationMin / 60)}j ${durationMin % 60 > 0 ? `${durationMin % 60}m` : ''}`.trim()
      : `${durationMin}m`;

  const accentColor =
    (occurrence.courseColorKey &&
      THEME.colors.course[occurrence.courseColorKey as keyof typeof THEME.colors.course]) ||
    THEME.colors.primary;

  const kindLabel =
    occurrence.kind === 'EXAM'
      ? t('calendar.filterExam')
      : occurrence.kind === 'PRACTICUM'
        ? t('calendar.practicumLab')
        : occurrence.kind === 'PERSONAL'
          ? t('calendar.filterPersonal')
          : t('calendar.lecture');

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
            {formatDateIndoShort(occurrence.date)} • {formatMinutesToTime(occurrence.startMin)} -{' '}
            {formatMinutesToTime(occurrence.endMin)} {getLocalTimezoneLabel()}
          </Text>
        </View>
      }
    >
      {/* Hero Card Detail Sesi */}
      <View style={styles.heroCard}>
        <View style={[styles.heroStripe, { backgroundColor: accentColor }]} />
        <View style={styles.heroBody}>
          <View style={styles.badgeRow}>
            <View style={[styles.kindBadge, { backgroundColor: accentColor }]}>
              <Text style={styles.kindBadgeText}>{kindLabel}</Text>
            </View>
            {!!occurrence.courseCode && (
              <View style={styles.codeBadge}>
                <Text style={styles.codeBadgeText}>{occurrence.courseCode}</Text>
              </View>
            )}
            {occurrence.isConflicted && (
              <View style={styles.conflictBadge}>
                <Text style={styles.conflictBadgeText}>{t('courses.conflictBadge')}</Text>
              </View>
            )}
          </View>

          <Text style={[styles.occurrenceTitle, isCancelled && styles.strikethroughText]}>
            {occurrence.title}
          </Text>
          {!!occurrence.courseName && occurrence.courseName !== occurrence.title && (
            <Text style={styles.courseSubText}>{occurrence.courseName}</Text>
          )}

          <View style={styles.metaList}>
            <View style={styles.metaRow}>
              <Clock size={14} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.metaText}>
                {formatDateIndoShort(occurrence.date)} · {formatMinutesToTime(occurrence.startMin)} -{' '}
                {formatMinutesToTime(occurrence.endMin)} {getLocalTimezoneLabel()} ({durationLabel})
              </Text>
            </View>

            <View style={styles.metaRow}>
              <MapPin size={14} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={[styles.metaText, isCancelled && styles.strikethroughText]}>
                {occurrence.room ?? t('calendar.roomUnset')}
              </Text>
            </View>

            {!!occurrence.lecturer && (
              <View style={styles.metaRow}>
                <User size={14} color={THEME.colors.ink} strokeWidth={2.5} />
                <Text style={styles.metaText}>{occurrence.lecturer}</Text>
              </View>
            )}

            {!!occurrence.notes && (
              <View style={styles.notesBox}>
                <FileText size={13} color={THEME.colors.mutedStrong} strokeWidth={2.5} />
                <Text style={styles.notesText}>{occurrence.notes}</Text>
              </View>
            )}
          </View>

          {occurrence.isConflicted && !!occurrence.conflictDetails && (
            <View style={styles.conflictInfoBox}>
              <AlertTriangle size={14} color={THEME.colors.coralInk} strokeWidth={2.5} />
              <Text style={styles.conflictInfoText}>{occurrence.conflictDetails}</Text>
            </View>
          )}
        </View>
      </View>

      {/* Status Sesi & Aksi Pembatalan Fleksibel */}
      {isCancelled ? (
        <View style={styles.cancelledStatusBox}>
          <View style={styles.cancelledPill}>
            <CalendarOff size={13} color={THEME.colors.ink} strokeWidth={2.5} />
            <Text style={styles.cancelledPillText}>{t('session.statusCancelled')}</Text>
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
        <View style={styles.infoBanner}>
          <Info size={16} color={THEME.colors.ink} strokeWidth={2} />
          <Text style={styles.infoBannerText}>{t('session.moved')}</Text>
        </View>
      ) : (
        <View style={styles.cancelBlock}>
          <Pressable
            style={({ pressed }) => [
              styles.cancelAccordionHeader,
              isCancelOpen && styles.cancelAccordionHeaderOpen,
              pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
            ]}
            onPress={() => {
              layoutAnimateNext();
              setIsCancelOpen((prev) => !prev);
            }}
            accessibilityRole="button"
            accessibilityState={{ expanded: isCancelOpen }}
          >
            <View style={styles.cancelHeaderLeft}>
              <CalendarOff size={16} color={THEME.colors.ink} strokeWidth={2.5} />
              <Text style={styles.actionButtonText}>{t('session.cancelTitle')}</Text>
            </View>
            {isCancelOpen ? (
              <ChevronUp size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            ) : (
              <ChevronDown size={18} color={THEME.colors.ink} strokeWidth={2.5} />
            )}
          </Pressable>

          {isCancelOpen && (
            <View style={styles.cancelBody}>
              <Text style={styles.sectionSubtitle}>{t('session.cancelSub')}</Text>
              <View style={styles.chipGrid}>
                {CANCEL_REASON_KEYS.map((reason) => {
                  const isSelected = selectedReason === reason && !customNote.trim();
                  return (
                    <Pressable
                      key={reason}
                      style={[styles.reasonChip, isSelected && styles.reasonChipActive]}
                      onPress={() => {
                        setSelectedReason(reason);
                        setCustomNote('');
                      }}
                      accessibilityRole="button"
                      accessibilityLabel={t('session.pickReasonA11y', { reason: t(reason) })}
                    >
                      <Text
                        style={[styles.reasonChipText, isSelected && styles.reasonChipTextActive]}
                        numberOfLines={1}
                      >
                        {t(reason)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Input
                placeholder={t('session.notePlaceholder')}
                value={customNote}
                onChangeText={setCustomNote}
                maxLength={120}
                autoCorrect={false}
                autoCapitalize="sentences"
              />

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
          )}
        </View>
      )}

      {/* Tombol Sekunder: Lihat Detail Mata Kuliah */}
      {occurrence.courseId ? (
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
          <Text style={[styles.actionButtonText, styles.actionButtonTextOnPrimary]}>
            {t('session.viewCourse')}
          </Text>
        </Pressable>
      ) : null}
    </KawalSheet>
  );
}

const createStyles = (THEME: AppTheme) =>
  StyleSheet.create({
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
    heroCard: {
      backgroundColor: THEME.colors.surfacePure,
      borderRadius: THEME.shapes.radius.card,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      overflow: 'hidden',
      shadowColor: THEME.colors.shadow,
      shadowOffset: { width: 3, height: 3 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 3,
      boxShadow: THEME.shadows.card.boxShadow,
    },
    heroStripe: {
      height: 8,
      borderBottomWidth: 2,
      borderBottomColor: THEME.colors.line,
    },
    heroBody: {
      padding: 14,
      gap: 8,
    },
    badgeRow: {
      flexDirection: 'row',
      alignItems: 'center',
      flexWrap: 'wrap',
      gap: 6,
    },
    kindBadge: {
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 4,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
    },
    kindBadgeText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 10,
      fontWeight: '800',
      color: THEME.colors.ink,
      textTransform: 'uppercase',
    },
    codeBadge: {
      backgroundColor: THEME.colors.surfaceAlt,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 4,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
    },
    codeBadgeText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 10,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    conflictBadge: {
      backgroundColor: THEME.colors.coral,
      paddingHorizontal: 8,
      paddingVertical: 2,
      borderRadius: 4,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
    },
    conflictBadgeText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 10,
      fontWeight: '800',
      color: THEME.colors.onCoral,
    },
    occurrenceTitle: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 18,
      fontWeight: '800',
      color: THEME.colors.ink,
      lineHeight: 24,
    },
    courseSubText: {
      fontFamily: THEME.typography.fonts.body,
      fontSize: 12,
      fontWeight: '600',
      color: THEME.colors.mutedStrong,
      marginTop: -4,
    },
    strikethroughText: {
      textDecorationLine: 'line-through',
      color: THEME.colors.muted,
    },
    metaList: {
      gap: 6,
      borderTopWidth: 1.5,
      borderTopColor: THEME.colors.lineSand,
      paddingTop: 10,
      marginTop: 2,
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    metaText: {
      fontFamily: THEME.typography.fonts.body,
      fontSize: 13,
      color: THEME.colors.ink,
      flex: 1,
    },
    notesBox: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      gap: 8,
      marginTop: 4,
      padding: 10,
      borderRadius: 6,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
      backgroundColor: THEME.colors.surfaceAlt,
    },
    notesText: {
      flex: 1,
      fontFamily: THEME.typography.fonts.body,
      fontSize: 12,
      lineHeight: 17,
      color: THEME.colors.ink,
    },
    conflictInfoBox: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      marginTop: 4,
      padding: 10,
      borderRadius: 6,
      borderWidth: 1.5,
      borderColor: THEME.colors.coral,
      backgroundColor: THEME.colors.surfaceAlt,
    },
    conflictInfoText: {
      flex: 1,
      fontFamily: THEME.typography.fonts.body,
      fontSize: 12,
      color: THEME.colors.coralInk,
    },
    cancelledStatusBox: {
      backgroundColor: THEME.colors.surfaceVariant,
      borderRadius: THEME.shapes.radius.card,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      padding: 12,
      gap: 8,
    },
    cancelledPill: {
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
      gap: 5,
      backgroundColor: THEME.colors.tintYellow,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 4,
      borderWidth: 1.5,
      borderColor: THEME.colors.line,
    },
    cancelledPillText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 10,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    cancelledReasonDisplay: {
      fontFamily: THEME.typography.fonts.body,
      fontSize: 12,
      fontStyle: 'italic',
      color: THEME.colors.inkSoft,
    },
    cancelBlock: {
      borderRadius: THEME.shapes.radius.card,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      backgroundColor: THEME.colors.surfacePure,
      overflow: 'hidden',
    },
    cancelAccordionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: 14,
      paddingVertical: 12,
      backgroundColor: THEME.colors.surface,
    },
    cancelAccordionHeaderOpen: {
      borderBottomWidth: 2,
      borderBottomColor: THEME.colors.line,
      backgroundColor: THEME.colors.tintYellow,
    },
    cancelHeaderLeft: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    cancelBody: {
      padding: 12,
      gap: 10,
    },
    sectionSubtitle: {
      fontFamily: THEME.typography.fonts.body,
      fontSize: 12,
      color: THEME.colors.mutedStrong,
    },
    chipGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    reasonChip: {
      flexGrow: 1,
      minWidth: '45%',
      alignItems: 'center',
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 6,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      backgroundColor: THEME.colors.surface,
    },
    reasonChipActive: {
      backgroundColor: THEME.colors.primary,
    },
    reasonChipText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 12,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    reasonChipTextActive: {
      color: THEME.colors.onPrimary,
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
      elevation: 2,
      boxShadow: THEME.shadows.sm.boxShadow,
    },
    actionButtonPrimary: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      height: 46,
      borderRadius: 8,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      backgroundColor: THEME.colors.primary,
      shadowColor: THEME.colors.shadow,
      shadowOffset: { width: 2, height: 2 },
      shadowOpacity: 1,
      shadowRadius: 0,
      elevation: 2,
      boxShadow: THEME.shadows.sm.boxShadow,
    },
    actionButtonText: {
      fontFamily: THEME.typography.fonts.headline,
      fontSize: 13,
      fontWeight: '700',
      color: THEME.colors.ink,
    },
    actionButtonTextOnPrimary: {
      color: THEME.colors.onPrimary,
      fontWeight: '800',
    },
    infoBanner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
      backgroundColor: THEME.colors.paper,
      borderWidth: 2,
      borderColor: THEME.colors.line,
      borderRadius: 8,
      padding: 12,
    },
    infoBannerText: {
      fontFamily: THEME.typography.fonts.body,
      fontSize: 12,
      color: THEME.colors.ink,
      flex: 1,
    },
  });
