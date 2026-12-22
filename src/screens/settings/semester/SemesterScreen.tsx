import React, { useState } from 'react';
import { View, Text } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTranslation } from 'react-i18next';
import { Check, Plus, Trash2 } from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { Card } from '../../../components/ui/Card.tsx';
import { Button } from '../../../components/ui/Button.tsx';
import { Input } from '../../../components/ui/Input.tsx';
import { SettingsPage } from '../../../components/ui/SettingsPage.tsx';
import { KawalConfirmModal } from '../../../components/ui/KawalConfirmModal.tsx';
import { KawalDatePickerModal } from '../../../components/ui/KawalDatePickerModal.tsx';
import type { Semester } from '../../../domain/types.ts';
import {
  validateSemesterName,
  validateSemesterPeriod,
  SEMESTER_NAME_MAX_LENGTH,
} from '../../../domain/validation.ts';
import {
  getSemestersFromDb,
  createSemesterInDb,
  setActiveSemesterInDb,
  deleteSemesterFromDb,
  getSemesterStats,
  updateSemesterPeriodInDb,
} from '../../../data/repositories/semestersRepo.ts';
import { formatDateIndoMedium, localTodayStr } from '../../../domain/time.ts';
import { createStyles } from './semester.styles.ts';

export default function SemesterScreen() {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const [semesters, setSemesters] = useState<Semester[]>(() => getSemestersFromDb());
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newName, setNewName] = useState('');
  const [makeActive, setMakeActive] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string; msg: string } | null>(
    null
  );
  const [warning, setWarning] = useState<string | null>(null);

  const [editingPeriodId, setEditingPeriodId] = useState<string | null>(null);
  const [periodStart, setPeriodStart] = useState<string | undefined>(undefined);
  const [periodEnd, setPeriodEnd] = useState<string | undefined>(undefined);
  const [datePickerTarget, setDatePickerTarget] = useState<'start' | 'end' | null>(null);

  const refresh = () => setSemesters(getSemestersFromDb());

  const openPeriodEditor = (sem: Semester) => {
    setPeriodStart(sem.startDate);
    setPeriodEnd(sem.endDate);
    setEditingPeriodId(sem.id);
    setIsAddingNew(false);
  };

  const handleSavePeriod = () => {
    if (!editingPeriodId) return;
    const validation = validateSemesterPeriod(periodStart, periodEnd);
    if (!validation.isValid) {
      setWarning(validation.error ?? t('semesterPage.invalidPeriod'));
      return;
    }
    try {
      updateSemesterPeriodInDb(editingPeriodId, periodStart, periodEnd);
      setEditingPeriodId(null);
      refresh();
    } catch {
      setWarning(t('semesterPage.savePeriodFailed'));
    }
  };

  const periodLabel = (sem: Semester) => {
    if (sem.startDate && sem.endDate) {
      return `${formatDateIndoMedium(sem.startDate)} – ${formatDateIndoMedium(sem.endDate)}`;
    }
    if (sem.startDate) {
      return t('semesterPage.fromDate', { date: formatDateIndoMedium(sem.startDate) });
    }
    if (sem.endDate) {
      return t('semesterPage.untilDate', { date: formatDateIndoMedium(sem.endDate) });
    }
    return t('semesterPage.setPeriod');
  };

  const periodField = (target: 'start' | 'end') => {
    const value = target === 'start' ? periodStart : periodEnd;
    const clear = target === 'start' ? setPeriodStart : setPeriodEnd;
    return (
      <View style={styles.periodField}>
        <Pressable
          style={styles.periodDateBtn}
          onPress={() => setDatePickerTarget(target)}
          accessibilityRole="button"
          accessibilityLabel={t(target === 'start' ? 'semesterPage.pickStartLabel' : 'semesterPage.pickEndLabel')}
        >
          <Text style={styles.periodDateLabel}>
            {t(target === 'start' ? 'semesterPage.start' : 'semesterPage.end')}
          </Text>
          <Text style={styles.periodDateValue}>
            {value ? formatDateIndoMedium(value) : t('semesterPage.notSet')}
          </Text>
        </Pressable>
        {value && (
          <Pressable onPress={() => clear(undefined)} accessibilityRole="button" hitSlop={8}>
            <Text style={styles.periodClearText}>{t('semesterPage.clearDate')}</Text>
          </Pressable>
        )}
      </View>
    );
  };

  const handleCreate = () => {
    const validation = validateSemesterName(
      newName,
      semesters.map((s) => s.name)
    );
    if (!validation.isValid || !validation.name) {
      setWarning(validation.error ?? t('semesterPage.invalidName'));
      return;
    }
    const now = Date.now();
    const sem: Semester = {
      id: `sem-${now.toString(36)}`,
      name: validation.name,
      isActive: makeActive,
      createdAt: now,
      updatedAt: now,
    };
    try {
      createSemesterInDb(sem, makeActive);
      setNewName('');
      setIsAddingNew(false);
      refresh();
    } catch {
      setWarning(t('semesterPage.saveFailed'));
    }
  };

  const handleDelete = (sem: Semester) => {
    const stats = getSemesterStats(sem.id);
    const detail =
      stats.courseCount > 0 || stats.taskCount > 0
        ? t('semesterPage.deleteWithData', { courses: stats.courseCount, tasks: stats.taskCount })
        : t('semesterPage.deleteEmpty');
    setDeleteTarget({
      id: sem.id,
      name: sem.name,
      msg: `\n\n${t('semesterPage.deleteAsk')}`,
    });
  };

  const confirmDelete = () => {
    if (!deleteTarget) return;
    try {
      deleteSemesterFromDb(deleteTarget.id);
      refresh();
    } finally {
      setDeleteTarget(null);
    }
  };

  const overlay = (
    <>
      <KawalDatePickerModal
        visible={datePickerTarget !== null}
        value={(datePickerTarget === 'end' ? periodEnd : periodStart) ?? localTodayStr(Date.now())}
        onChange={(dateStr) => {
          if (datePickerTarget === 'end') setPeriodEnd(dateStr);
          else setPeriodStart(dateStr);
          setDatePickerTarget(null);
        }}
        onClose={() => setDatePickerTarget(null)}
      />
      <KawalConfirmModal
        visible={deleteTarget !== null}
        title={deleteTarget ? t('semesterPage.deleteTitle', { name: deleteTarget.name }) : t('semesterPage.deleteTitleFallback')}
        message={deleteTarget?.msg ?? ''}
        variant="danger"
        confirmLabel={t('actions.delete')}
        cancelLabel={t('actions.cancel')}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
      <KawalConfirmModal
        visible={warning !== null}
        title={t('semesterPage.attention')}
        message={warning ?? ''}
        variant="warning"
        confirmLabel={t('actions.understood')}
        onCancel={() => setWarning(null)}
      />
    </>
  );

  return (
    <SettingsPage title={t('settings.semester')} subtitle={t('settings.semesterSub')} overlay={overlay}>
      {semesters.length === 0 && <Text style={styles.emptyText}>{t('semesterPage.empty')}</Text>}

      {semesters.map((sem) => (
        <Card
          key={sem.id}
          backgroundColor={sem.isActive ? THEME.colors.tintYellow : THEME.colors.surfacePure}
        >
          <View style={styles.rowTop}>
            <View style={styles.rowTextCol}>
              <Text style={styles.semesterName}>{sem.name}</Text>
              <Pressable
                style={styles.periodChip}
                onPress={() => openPeriodEditor(sem)}
                accessibilityRole="button"
                accessibilityLabel={t('semesterPage.editPeriodLabel', { name: sem.name })}
              >
                <Text style={styles.periodText}>{periodLabel(sem)}</Text>
              </Pressable>
            </View>
            {sem.isActive && (
              <View style={styles.activeBadge}>
                <Text style={styles.activeBadgeText}>{t('semesterPage.active')}</Text>
              </View>
            )}
          </View>

          {!sem.isActive && (
            <View style={styles.actionsRow}>
              <Button
                title={t('semesterPage.makeActive')}
                variant="secondary"
                size="sm"
                style={styles.actionButton}
                onPress={() => {
                  setActiveSemesterInDb(sem.id);
                  refresh();
                }}
              />
              <Button
                title={t('actions.delete')}
                variant="danger"
                size="sm"
                style={styles.actionButton}
                leftIcon={<Trash2 size={14} color={THEME.colors.ink} strokeWidth={2.5} />}
                onPress={() => handleDelete(sem)}
              />
            </View>
          )}

          {editingPeriodId === sem.id && (
            <View style={styles.periodEditor}>
              <Text style={styles.formLabel}>{t('semesterPage.periodHeading')}</Text>
              <View style={styles.periodRow}>
                {periodField('start')}
                {periodField('end')}
              </View>
              <View style={styles.actionsRow}>
                <Button
                  title={t('actions.cancel')}
                  variant="secondary"
                  size="sm"
                  style={styles.actionButton}
                  onPress={() => setEditingPeriodId(null)}
                />
                <Button
                  title={t('actions.save')}
                  size="sm"
                  style={styles.actionButton}
                  onPress={handleSavePeriod}
                />
              </View>
            </View>
          )}
        </Card>
      ))}

      {isAddingNew ? (
        <Card backgroundColor={THEME.colors.surfacePure}>
          <Text style={styles.formTitle}>{t('semesterPage.newTitle')}</Text>
          <Text style={styles.formLabel}>{t('semesterPage.nameHeading')}</Text>
          <Input
            value={newName}
            onChangeText={setNewName}
            placeholder={t('semesterPage.namePlaceholder')}
            maxLength={SEMESTER_NAME_MAX_LENGTH}
            accessibilityLabel={t('semesterPage.nameLabel')}
          />
          <Pressable style={styles.toggleRow} onPress={() => setMakeActive((prev) => !prev)}>
            <View style={[styles.checkBox, makeActive && styles.checkBoxActive]}>
              {makeActive && <Check size={14} color={THEME.colors.onMint} strokeWidth={3} />}
            </View>
            <Text style={styles.toggleText}>{t('semesterPage.makeCurrentActive')}</Text>
          </Pressable>
          <View style={styles.actionsRow}>
            <Button
              title={t('actions.cancel')}
              variant="secondary"
              size="sm"
              style={styles.actionButton}
              onPress={() => {
                setIsAddingNew(false);
                setNewName('');
              }}
            />
            <Button title={t('actions.save')} size="sm" style={styles.actionButton} onPress={handleCreate} />
          </View>
        </Card>
      ) : (
        <Button
          title={t('semesterPage.add')}
          leftIcon={<Plus size={18} color={THEME.colors.onPrimary} strokeWidth={2.5} />}
          onPress={() => {
            setEditingPeriodId(null);
            setIsAddingNew(true);
          }}
        />
      )}
    </SettingsPage>
  );
}
