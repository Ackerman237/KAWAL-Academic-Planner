import React from 'react';
import { Image, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Clock, Cloud, CloudDownload, CloudUpload } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppSwitch } from '../../../components/ui/kawal/AppSwitch.tsx';
import type { DriveAccountInfo } from '../../../services/driveService.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../backup.styles.ts';
import { BackupCard } from './BackupCard.tsx';
import { SyncBar } from './SyncBar.tsx';

interface DriveCardProps {
  account: DriveAccountInfo;
  /** "12 Nov 2026, 2,1 MB", atau null kalau belum pernah mencadangkan. */
  lastBackup: string | null;
  autoOn: boolean;
  onToggleAuto: (on: boolean) => void;
  syncing: boolean;
  busy: boolean;
  onAccount: () => void;
  onBackup: () => void;
  onRestore: () => void;
}

export const DriveCard: React.FC<DriveCardProps> = ({
  account,
  lastBackup,
  autoOn,
  onToggleAuto,
  syncing,
  busy,
  onAccount,
  onBackup,
  onRestore,
}) => {
  const styles = useThemedStyles(createStyles);
  const { colors, backup } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const connected = account.isConnected;
  const lastText = lastBackup ? `${t('backup.lastLabel')} ${lastBackup}` : t('backup.none');

  const restore = (
    <AppButton
      title={t('backup.restoreFromDrive')}
      variant="secondary"
      icon={<CloudDownload size={backup.buttonIcon} color={colors.text} />}
      style={[styles.button, (!connected || syncing) && styles.dimSecondary]}
      labelStyle={styles.buttonText}
      disabled={!connected || syncing || busy}
      onPress={onRestore}
    />
  );

  return (
    <BackupCard
      icon={<Cloud size={backup.tileIcon} color={colors.primary} />}
      title={t('backup.cardTitle')}
      subtitle={t('backup.cardSub')}
    >
      {connected ? (
        <View style={styles.driveBody}>
          <Pressable
            style={styles.account}
            onPress={onAccount}
            disabled={syncing}
            accessibilityRole="button"
            accessibilityLabel={t('backup.connectedA11y', { email: account.email })}
          >
            {account.photo ? <Image source={{ uri: account.photo }} style={styles.accountPhoto} /> : null}
            <View style={styles.accountTexts}>
              {account.name ? (
                <Text style={styles.accountText} numberOfLines={1}>{account.name}</Text>
              ) : null}
              <Text style={styles.accountText} numberOfLines={1}>
                {t('backup.connected', { email: account.email })}
              </Text>
            </View>
          </Pressable>

          <View style={styles.lastBox}>
            <Clock size={backup.buttonIcon} color={colors.text} />
            <View style={styles.lastTexts}>
              {syncing ? (
                <>
                  <Text style={styles.lastTitle}>{t('backup.syncing')}</Text>
                  <SyncBar />
                </>
              ) : (
                <>
                  <Text style={styles.lastTitle}>{lastText}</Text>
                  <Text style={styles.lastNote}>{t(autoOn ? 'backup.noteAuto' : 'backup.note')}</Text>
                </>
              )}
            </View>
          </View>

          <Pressable
            style={styles.autoRow}
            onPress={() => onToggleAuto(!autoOn)}
            accessibilityRole="switch"
            accessibilityState={{ checked: autoOn }}
          >
            <Text style={styles.autoLabel}>{t('backup.autoLabel')}</Text>
            <AppSwitch value={autoOn} />
          </Pressable>

          <View style={styles.buttons}>
            <AppButton
              title={t(syncing ? 'backup.syncingButton' : 'backup.backupNow')}
              icon={<CloudUpload size={backup.buttonIcon} color={colors.onPrimary} />}
              style={[styles.button, syncing && styles.dimPrimary]}
              labelStyle={styles.buttonText}
              disabled={syncing || busy}
              onPress={onBackup}
            />
            {restore}
          </View>
        </View>
      ) : (
        <View style={styles.driveBodyOff}>
          <AppButton
            title={t('backup.connectCta')}
            style={styles.button}
            labelStyle={styles.buttonText}
            onPress={onAccount}
          />
          <View style={styles.emptyTexts}>
            <Text style={styles.emptyTitle}>{lastText}</Text>
            <Text style={styles.emptyNote}>{t('backup.note')}</Text>
          </View>
          {restore}
        </View>
      )}
    </BackupCard>
  );
};
