import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppDateSheet } from '../../../components/ui/kawal/AppDateSheet.tsx';
import { AppField, AppFieldGroup } from '../../../components/ui/kawal/AppField.tsx';
import { AppSwitch } from '../../../components/ui/kawal/AppSwitch.tsx';
import { AppTopBar } from '../../../components/ui/kawal/AppTopBar.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { Semester } from '../../../domain/types.ts';
import {
  validateSemesterName,
  validateSemesterPeriod,
  SEMESTER_NAME_MAX_LENGTH,
} from '../../../domain/validation.ts';
import {
  getSemestersFromDb,
  createSemesterInDb,
  updateSemesterPeriodInDb,
} from '../../../data/repositories/semestersRepo.ts';
import { formatDateIndoMedium, localTodayStr } from '../../../domain/time.ts';
import { showToast } from '../../../features/feedback/toast.ts';
import { createStyles } from './semesterForm.styles.ts';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

/** Form "Semester baru" (20:2848). Dengan parameter `id`: hanya mengubah periode semester itu. */
export default function SemesterFormScreen() {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { t } = useTranslation();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [semesters] = useState<Semester[]>(() => getSemestersFromDb());
  const editing = semesters.find((s) => s.id === id);

  const [name, setName] = useState('');
  const [startDate, setStartDate] = useState(editing?.startDate);
  const [endDate, setEndDate] = useState(editing?.endDate);
  const [makeActive, setMakeActive] = useState(true);
  const [picking, setPicking] = useState<'start' | 'end' | null>(null);
  const [nameError, setNameError] = useState<string>();
  const [periodError, setPeriodError] = useState<string>();

  const setDate = (side: 'start' | 'end', value: string | undefined) => {
    if (side === 'start') setStartDate(value);
    else setEndDate(value);
    setPeriodError(undefined);
  };

  const handleSave = () => {
    let newName = '';
    if (!editing) {
      const result = validateSemesterName(name, semesters.map((s) => s.name));
      if (!result.isValid || !result.name) {
        setNameError(result.error ?? t('semesterPage.invalidName'));
        return;
      }
      newName = result.name;
    }
    const period = validateSemesterPeriod(startDate, endDate);
    if (!period.isValid) {
      setPeriodError(period.error ?? t('semesterPage.invalidPeriod'));
      return;
    }
    try {
      if (editing) {
        updateSemesterPeriodInDb(editing.id, startDate, endDate);
      } else {
        const now = Date.now();
        createSemesterInDb(
          { id: `sem-${now.toString(36)}`, name: newName, startDate, endDate, isActive: makeActive, createdAt: now, updatedAt: now },
          makeActive
        );
      }
      router.back();
      showToast(t(editing ? 'toast.changes' : 'toast.semester'));
    } catch {
      setPeriodError(t(editing ? 'semesterPage.savePeriodFailed' : 'semesterPage.saveFailed'));
    }
  };

  const dateField = (side: 'start' | 'end') => {
    const value = side === 'start' ? startDate : endDate;
    const label = t(side === 'start' ? 'semesterPage.start' : 'semesterPage.end');
    return (
      <View style={styles.column}>
        <Pressable
          style={[styles.dateBox, side === 'end' && periodError !== undefined && styles.invalid]}
          onPress={() => setPicking(side)}
          accessibilityRole="button"
          accessibilityLabel={t(side === 'start' ? 'semesterPage.pickStartLabel' : 'semesterPage.pickEndLabel')}
        >
          <Text style={styles.dateLabel}>{label}</Text>
          <Text style={styles.dateValue}>{value ? formatDateIndoMedium(value) : t('semesterPage.notSet')}</Text>
        </Pressable>
        {value !== undefined && (
          <Pressable onPress={() => setDate(side, undefined)} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.clear}>{t('semesterPage.clearDate')}</Text>
          </Pressable>
        )}
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <AppTopBar
          title={editing ? t('semesterPage.editPeriod') : t('semesterPage.newTitle')}
          onBack={() => router.back()}
          backLabel={t('settings.back')}
        />
        {!editing && (
          <AppField
            label={t('semesterPage.nameHeading')}
            value={name}
            onChangeText={(value) => {
              setName(value);
              setNameError(undefined);
            }}
            placeholder={t('semesterPage.namePlaceholder')}
            maxLength={SEMESTER_NAME_MAX_LENGTH}
            error={nameError}
            style={styles.nameInput}
          />
        )}
        <AppFieldGroup label={t('semesterPage.periodHeading')}>
          <View style={styles.row}>
            {dateField('start')}
            {dateField('end')}
          </View>
          {periodError !== undefined && <Text style={styles.error}>{periodError}</Text>}
        </AppFieldGroup>
        {!editing && (
          <Pressable
            style={styles.activeRow}
            onPress={() => setMakeActive((prev) => !prev)}
            accessibilityRole="switch"
            accessibilityState={{ checked: makeActive }}
          >
            <Text style={styles.activeText}>{t('semesterPage.makeCurrentActive')}</Text>
            <AppSwitch value={makeActive} size="sm" />
          </Pressable>
        )}
        <AppButton
          title={editing ? t('actions.save') : t('semesterPage.save')}
          onPress={handleSave}
          style={styles.save}
        />
      </FadeScrollView>
      <AppDateSheet
        visible={picking !== null}
        value={(picking === 'end' ? endDate : startDate) ?? localTodayStr(Date.now())}
        onChange={(value) => picking && setDate(picking, value)}
        onClose={() => setPicking(null)}
      />
    </SafeAreaView>
  );
}
