import React from 'react';
import { Modal, Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Download } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppSquareCheck } from '../../components/ui/kawal/AppSquareCheck.tsx';
import { APP_VERSION } from '../../config/appVersion.ts';
import { BRAND } from '../../config/brand.ts';
import { formatApkSize } from '../../domain/appUpdate.ts';
import { formatDateIndoMedium, localTodayStr } from '../../domain/time.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { modalAnimation } from '../device/motion.ts';
import type { AppUpdateController } from './useAppUpdate.ts';
import { UpdateNotes } from './UpdateNotes.tsx';
import { createStyles } from './update.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

/** Popup besar saat buka app (isi dari 20:2935, bentuk diminta pemilik 2026-12-24). */
export const UpdateDialog: React.FC<{ update: AppUpdateController }> = ({ update }) => {
  const styles = useThemedStyles(createStyles);
  const { colors, hero, update: size } = useTheme().theme.kawal;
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
          <View style={styles.popupHero}>
            <View style={styles.popupTile}>
              <Download size={size.popupIcon} color={hero.bg} strokeWidth={2.2} />
            </View>
            <Text style={styles.popupTitle} accessibilityRole="header">
              {t('update.newVersion')}
            </Text>
            <Text style={styles.popupVersion}>
              {t('update.versionJump', { app: BRAND.appName, current: APP_VERSION, version: info?.version ?? '' })}
            </Text>
          </View>

          <View style={styles.popupBody}>
            <Text style={styles.popupMessage}>{t('update.pleaseUpdate')}</Text>
            <View style={styles.notesCard}>
              <View style={styles.versionRow}>
                <Text style={styles.version}>{t('update.whatsNew')}</Text>
                {!Number.isNaN(released) && (
                  <Text style={styles.date}>{formatDateIndoMedium(localTodayStr(released))}</Text>
                )}
              </View>
              <FadeScrollView fadeColor={colors.bg} fadeEnd style={styles.notesScroll} contentContainerStyle={styles.notesList} nestedScrollEnabled>
                <UpdateNotes notes={info?.notes ?? []} textStyle={styles.dialogNote} />
              </FadeScrollView>
            </View>

            <AppButton
              title={sizeLabel ? t('update.updateNowSize', { size: sizeLabel }) : t('update.updateNow')}
              onPress={update.download}
            />
            <AppButton title={t('update.later')} variant="secondary" onPress={update.close} />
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
      </View>
    </Modal>
  );
};
