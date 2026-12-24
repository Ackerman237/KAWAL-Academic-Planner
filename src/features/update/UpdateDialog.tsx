import React from 'react';
import { Modal, ScrollView, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { X } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppSquareCheck } from '../../components/ui/kawal/AppSquareCheck.tsx';
import { formatApkSize } from '../../domain/appUpdate.ts';
import { formatDateIndoMedium, localTodayStr } from '../../domain/time.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { modalAnimation } from '../device/motion.ts';
import type { AppUpdateController } from './useAppUpdate.ts';
import { UpdateNotes } from './UpdateNotes.tsx';
import { createStyles } from './update.styles.ts';

/** Popup saat buka app (20:2935). */
export const UpdateDialog: React.FC<{ update: AppUpdateController }> = ({ update }) => {
  const styles = useThemedStyles(createStyles);
  const { colors, update: size } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const { info } = update;
  const released = info ? Date.parse(info.publishedAt) : NaN;
  const sizeLabel = formatApkSize(update.sizeBytes);

  return (
    <Modal
      visible={update.view === 'popup' && info !== null}
      transparent
      animationType={modalAnimation('fade')}
      onRequestClose={update.close}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <View style={styles.dialog}>
          <View style={styles.dialogHead}>
            <Text style={styles.dialogTitle} accessibilityRole="header">
              {t('update.title')}
            </Text>
            <Pressable
              onPress={update.close}
              hitSlop={size.closeIcon / 2}
              accessibilityRole="button"
              accessibilityLabel={t('update.close')}
            >
              <X size={size.closeIcon} color={colors.text} />
            </Pressable>
          </View>

          <View style={styles.notesCard}>
            <View style={styles.versionRow}>
              <Text style={styles.version}>{info?.tag}</Text>
              <View style={styles.chip}>
                <Text style={styles.chipText}>{t('update.latest')}</Text>
              </View>
              {!Number.isNaN(released) && (
                <Text style={styles.date}>{formatDateIndoMedium(localTodayStr(released))}</Text>
              )}
            </View>
            <ScrollView style={styles.notesScroll} contentContainerStyle={styles.notesList} nestedScrollEnabled>
              <UpdateNotes notes={info?.notes ?? []} textStyle={styles.dialogNote} />
            </ScrollView>
          </View>

          <AppButton
            title={sizeLabel ? t('update.installSize', { size: sizeLabel }) : t('update.install')}
            onPress={update.download}
          />
          <Pressable onPress={update.openGithub} accessibilityRole="link">
            <Text style={styles.link}>{t('update.openGithub')}</Text>
          </Pressable>
          <AppSquareCheck
            label={t('update.dontShowAgain')}
            checked={update.ignoreChecked}
            onPress={update.toggleIgnore}
            labelStyle={styles.ignoreText}
          />
        </View>
      </View>
    </Modal>
  );
};
