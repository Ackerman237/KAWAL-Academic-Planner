import React, { useState } from 'react';
import { View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Cloud, File } from 'lucide-react-native';
import { AppChip } from '../../../components/ui/kawal/AppChip.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../backup.styles.ts';
import { BackupCard } from './BackupCard.tsx';

interface TransferCardProps {
  drive: React.ReactNode;
  file: React.ReactNode;
}

/** Satu kartu cadangkan dan pulihkan; tempat simpannya dipilih di atas. Drive terbuka lebih dulu. */
export const TransferCard: React.FC<TransferCardProps> = ({ drive, file }) => {
  const styles = useThemedStyles(createStyles);
  const { colors, backup } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const [target, setTarget] = useState<'drive' | 'file'>('drive');
  const onDrive = target === 'drive';
  const Icon = onDrive ? Cloud : File;

  return (
    <BackupCard
      icon={<Icon size={backup.tileIcon} color={colors.primary} />}
      title={t('backup.transferTitle')}
      subtitle={t(onDrive ? 'backup.cardSub' : 'backup.localSub')}
    >
      <View style={styles.targets}>
        <AppChip label={t('backup.targetDrive')} size="md" fill selected={onDrive} onPress={() => setTarget('drive')} />
        <AppChip label={t('backup.targetFile')} size="md" fill selected={!onDrive} onPress={() => setTarget('file')} />
      </View>
      {onDrive ? drive : file}
    </BackupCard>
  );
};
