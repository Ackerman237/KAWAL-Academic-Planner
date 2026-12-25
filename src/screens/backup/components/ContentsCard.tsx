import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { ListChecks } from 'lucide-react-native';
import { AppSquareCheck } from '../../../components/ui/kawal/AppSquareCheck.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { getBackupSections, setBackupSections } from '../../../data/repositories/backupRepo.ts';
import { BACKUP_SECTIONS, toggleSection } from '../../../domain/backupSelection.ts';
import { createStyles } from '../backup.styles.ts';
import { BackupCard } from './BackupCard.tsx';

/** Pilih isi cadangan; berlaku untuk cadangan ke Drive maupun ke berkas. */
export function ContentsCard() {
  const styles = useThemedStyles(createStyles);
  const { colors, backup } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const [selected, setSelected] = useState(getBackupSections);

  return (
    <BackupCard
      icon={<ListChecks size={backup.tileIcon} color={colors.primary} />}
      title={t('backup.contentsTitle')}
      subtitle={t('backup.contentsSub')}
    >
      <View style={styles.contents}>
        {BACKUP_SECTIONS.map((section) => (
          <AppSquareCheck
            key={section}
            label={t(`backup.sections.${section}`)}
            checked={selected.includes(section)}
            onPress={() => {
              const next = toggleSection(selected, section);
              setBackupSections(next);
              setSelected(next);
            }}
          />
        ))}
        <Text style={styles.fileHint}>{t('backup.contentsHint')}</Text>
      </View>
    </BackupCard>
  );
}
