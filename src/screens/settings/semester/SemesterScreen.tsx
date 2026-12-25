import React, { useCallback, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Info, Plus } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppDialog } from '../../../components/ui/kawal/AppDialog.tsx';
import { AppTopBar } from '../../../components/ui/kawal/AppTopBar.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { Semester } from '../../../domain/types.ts';
import {
  getSemestersFromDb,
  setActiveSemesterInDb,
  deleteSemesterFromDb,
  getSemesterStats,
} from '../../../data/repositories/semestersRepo.ts';
import { academicTerm } from '../../../domain/semesterPeriod.ts';
import { formatDateIndoMedium, formatDateRangeMedium } from '../../../domain/time.ts';
import { ScreenTips } from '../../../features/tutorial/ScreenTips.tsx';
import { createStyles } from './semester.styles.ts';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

/** Layar Semester (16:2784) dan dialog hapusnya (20:2874). */
export default function SemesterScreen() {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, semester } = theme.kawal;
  const router = useRouter();
  const { t } = useTranslation();
  const [semesters, setSemesters] = useState<Semester[]>(() => getSemestersFromDb());
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string; message: string } | null>(null);
  const [warning, setWarning] = useState<string | null>(null);

  const refresh = () => setSemesters(getSemestersFromDb());
  useFocusEffect(useCallback(() => refresh(), []));

  const termLabel = (sem: Semester) => {
    if (!sem.startDate) return sem.endDate ? null : t('semesterPage.periodUnset');
    const { term, from, to } = academicTerm(sem.startDate);
    return t(term === 'odd' ? 'semesterPage.termOdd' : 'semesterPage.termEven', { from, to });
  };

  const rangeLabel = ({ startDate, endDate }: Semester) => {
    if (startDate && endDate) return formatDateRangeMedium(startDate, endDate);
    if (startDate) return t('semesterPage.fromDate', { date: formatDateIndoMedium(startDate) });
    if (endDate) return t('semesterPage.untilDate', { date: formatDateIndoMedium(endDate) });
    return null;
  };

  const periodButtonLabel = (sem: Semester) =>
    t(sem.startDate || sem.endDate ? 'semesterPage.editPeriod' : 'semesterPage.addPeriod');

  const openForm = (id?: string) =>
    router.push(id ? { pathname: '/settings/semester-form', params: { id } } : '/settings/semester-form');

  const askDelete = (sem: Semester) => {
    const stats = getSemesterStats(sem.id);
    setDeleteTarget({
      id: sem.id,
      name: sem.name,
      message:
        stats.courseCount > 0 || stats.taskCount > 0
          ? t('semesterPage.deleteWithData', { courses: stats.courseCount, tasks: stats.taskCount })
          : t('semesterPage.deleteEmpty'),
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    try {
      deleteSemesterFromDb(deleteTarget.id);
      refresh();
    } catch {
      setWarning(t('semesterPage.saveFailed'));
    } finally {
      setDeleteTarget(null);
    }
  };

  const makeActive = (id: string) => {
    try {
      setActiveSemesterInDb(id);
      refresh();
    } catch {
      setWarning(t('semesterPage.saveFailed'));
    }
  };

  const dateBox = (label: string, value: string | undefined) => (
    <View style={styles.dateBox}>
      <Text style={styles.dateLabel}>{label}</Text>
      <Text style={styles.dateValue}>{value ? formatDateIndoMedium(value) : t('semesterPage.notSet')}</Text>
    </View>
  );

  const activeCard = (sem: Semester) => {
    const term = termLabel(sem);
    return (
      <View key={sem.id} style={[styles.card, styles.cardActive]}>
        <View style={styles.head}>
          <View style={styles.headTexts}>
            <Text style={styles.name}>{sem.name}</Text>
            {term !== null && <Text style={styles.subtitle}>{term}</Text>}
          </View>
          <View style={styles.pill}>
            <Text style={styles.pillText}>{t('semesterPage.active')}</Text>
          </View>
        </View>
        <View style={styles.row}>
          {dateBox(t('semesterPage.start'), sem.startDate)}
          {dateBox(t('semesterPage.end'), sem.endDate)}
        </View>
        <AppButton
          title={periodButtonLabel(sem)}
          variant="secondary"
          size="sm"
          style={styles.actionPlain}
          onPress={() => openForm(sem.id)}
        />
      </View>
    );
  };

  // Semester aktif tidak bisa dihapus; yang lain lewat tekan lama.
  const otherCard = (sem: Semester) => (
    <Pressable key={sem.id} style={styles.card} accessible={false} onLongPress={() => askDelete(sem)}>
      <View
        style={styles.otherTexts}
        accessible
        accessibilityActions={[{ name: 'delete', label: t('semesterPage.deleteAction') }]}
        onAccessibilityAction={() => askDelete(sem)}
      >
        <Text style={styles.name}>{sem.name}</Text>
        <Text style={styles.subtitle}>{[termLabel(sem), rangeLabel(sem)].filter(Boolean).join(' · ')}</Text>
      </View>
      <View style={styles.row}>
        <AppButton
          title={periodButtonLabel(sem)}
          variant="secondary"
          size="sm"
          style={styles.action}
          onPress={() => openForm(sem.id)}
        />
        <AppButton
          title={t('semesterPage.makeActive')}
          size="sm"
          style={styles.action}
          onPress={() => makeActive(sem.id)}
        />
      </View>
    </Pressable>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppTopBar title={t('settings.semester')} onBack={() => router.back()} backLabel={t('settings.back')} />
        {semesters.length === 0 && <Text style={styles.empty}>{t('semesterPage.empty')}</Text>}
        {semesters.map((sem) => (sem.isActive ? activeCard(sem) : otherCard(sem)))}
        <AppButton
          title={t('semesterPage.add')}
          variant="outline"
          icon={<Plus size={semester.addIcon} color={colors.text} />}
          style={styles.add}
          labelStyle={styles.addText}
          onPress={() => openForm()}
        />
        {semesters.some((sem) => !sem.isActive) && (
          <View style={styles.hint}>
            <Info size={semester.hintIcon} color={colors.textMuted} />
            <Text style={styles.hintText}>{t('semesterPage.deleteHint')}</Text>
          </View>
        )}
      </FadeScrollView>

      <AppDialog
        visible={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        closeLabel={t('actions.cancel')}
        title={t('semesterPage.deleteTitle', { name: deleteTarget?.name ?? '' })}
        message={deleteTarget?.message}
      >
        <AppButton title={t('semesterPage.deleteAction')} variant="danger" size="md" onPress={confirmDelete} />
        <AppButton title={t('actions.cancel')} variant="secondary" size="md" onPress={() => setDeleteTarget(null)} />
      </AppDialog>
      <AppDialog
        visible={warning !== null}
        onClose={() => setWarning(null)}
        closeLabel={t('actions.understood')}
        title={t('semesterPage.attention')}
        message={warning ?? ''}
      >
        <AppButton title={t('actions.understood')} size="md" onPress={() => setWarning(null)} />
      </AppDialog>
      <ScreenTips screen="semester" paused={deleteTarget !== null || warning !== null} />
    </SafeAreaView>
  );
}
