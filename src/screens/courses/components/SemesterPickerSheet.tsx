import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppOptionRow } from '../../../components/ui/kawal/AppOptionRow.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { getSemesterStats } from '../../../data/repositories/semestersRepo.ts';
import type { Semester } from '../../../domain/types.ts';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';

interface SemesterPickerSheetProps {
  visible: boolean;
  semesters: readonly Semester[];
  selectedId: string;
  onSelect: (id: string) => void;
  /** Tambah, aktifkan, dan hapus semester ada di Pengaturan > Semester. */
  onManage: () => void;
  onClose: () => void;
}

export const SemesterPickerSheet: React.FC<SemesterPickerSheetProps> = ({
  visible,
  semesters,
  selectedId,
  onSelect,
  onManage,
  onClose,
}) => {
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const subtitle = (sem: Semester) =>
    [
      sem.isActive ? t('semesterPage.active') : null,
      t('semesterModal.courses', { count: getSemesterStats(sem.id).courseCount }),
    ]
      .filter(Boolean)
      .join(' · ');

  return (
    <AppSheet
      visible={visible}
      onClose={onClose}
      closeLabel={t('semesterModal.closeA11y')}
      title={t('semesterModal.title')}
      footer={
        <AppButton title={t('semesterModal.manage')} variant="secondary" size="md" onPress={onManage} style={styles.manage} />
      }
    >
      <View style={styles.list} accessibilityRole="radiogroup">
        {visible &&
          semesters.map((sem) => (
            <AppOptionRow
              key={sem.id}
              title={sem.name}
              subtitle={subtitle(sem)}
              selected={sem.id === selectedId}
              onPress={() => {
                onSelect(sem.id);
                onClose();
              }}
            />
          ))}
      </View>
    </AppSheet>
  );
};

const createStyles = ({ kawal }: AppTheme) =>
  StyleSheet.create({
    list: { gap: kawal.space.s12 },
    manage: { flex: 1 },
  });
