import React, { useRef } from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check, Download, TriangleAlert } from 'lucide-react-native';
import { Pressable } from '../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../components/ui/kawal/AppButton.tsx';
import { AppSheet } from '../../components/ui/kawal/AppSheet.tsx';
import { APP_VERSION } from '../../config/appVersion.ts';
import { BRAND } from '../../config/brand.ts';
import { formatApkSize } from '../../domain/appUpdate.ts';
import { formatDateIndoMedium, localTodayStr } from '../../domain/time.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import type { AppUpdateController, UpdateView } from './useAppUpdate.ts';
import { UpdateNotes } from './UpdateNotes.tsx';
import { createStyles } from './update.styles.ts';
import { FadeScrollView } from '../../components/ui/kawal/FadeScrollView.tsx';

type SheetView = Exclude<UpdateView, 'popup' | null>;

/** Lembar pembaruan: tawaran (20:3181), unduh (20:3350), gagal (20:3422), sudah terbaru (20:3494). */
export const UpdateSheet: React.FC<{ update: AppUpdateController }> = ({ update }) => {
  const styles = useThemedStyles(createStyles);
  const { colors, update: size } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const { view, info } = update;
  const open = view !== null && view !== 'popup';

  // Isi terakhir dipertahankan selama lembar menutup.
  const last = useRef<SheetView>('offer');
  if (open) last.current = view;
  const shown = last.current;

  const version = info?.version ?? '';
  const percent = Math.round(update.progress * 100);
  const released = info ? Date.parse(info.publishedAt) : NaN;
  const sizeLabel = formatApkSize(update.sizeBytes);
  const dropped = update.errorCode === 'network';

  const heads: Record<SheetView, { title: string; sub?: string }> = {
    offer: {
      title: t('update.sheetTitle', { version }),
      sub: Number.isNaN(released)
        ? t('update.using', { current: APP_VERSION })
        : t('update.usingDate', { current: APP_VERSION, date: formatDateIndoMedium(localTodayStr(released)) }),
    },
    downloading: {
      title: t('update.downloadingTitle', { version }),
      sub: sizeLabel
        ? t('update.progressSize', {
            done: formatApkSize(update.sizeBytes * update.progress) || '0 MB',
            size: sizeLabel,
            percent,
          })
        : `${percent}%`,
    },
    error: { title: t('update.failedTitle'), sub: dropped ? t('update.droppedAt', { percent }) : undefined },
    ready: { title: t('update.readyTitle'), sub: t('update.readySub', { version }) },
    latest: { title: t('update.latestTitle'), sub: t('update.latestSub', { app: BRAND.appName, version: APP_VERSION }) },
  };

  const Icon = shown === 'error' ? TriangleAlert : shown === 'ready' || shown === 'latest' ? Check : Download;

  const pair = (secondary: string, primary: string, onPrimary: () => void) => (
    <View style={styles.actions}>
      <AppButton title={secondary} variant="secondary" style={styles.action} onPress={update.close} />
      <AppButton title={primary} style={styles.action} onPress={onPrimary} />
    </View>
  );

  const githubLink = (label: string) => (
    <Pressable onPress={update.openGithub} accessibilityRole="link">
      <Text style={styles.link}>{label}</Text>
    </Pressable>
  );

  return (
    <AppSheet
      visible={open}
      // Unduhan hanya berhenti lewat tombol batal, bukan ketukan di luar lembar.
      onClose={view === 'downloading' ? () => undefined : update.close}
      closeLabel={t('update.close')}
    >
      <View style={styles.sheetHead}>
        <View style={[styles.tile, shown === 'error' && styles.tileDanger]}>
          <Icon size={size.tileIcon} color={shown === 'error' ? colors.danger : colors.primary} />
        </View>
        <View style={styles.headTexts}>
          <Text style={styles.sheetTitle} accessibilityRole="header">
            {heads[shown].title}
          </Text>
          {heads[shown].sub !== undefined && <Text style={styles.sheetSub}>{heads[shown].sub}</Text>}
        </View>
      </View>

      {shown === 'offer' && (
        <>
          <Text style={styles.section}>{t('update.whatsNew')}</Text>
          <FadeScrollView fadeColor={colors.surface} fadeEnd style={styles.sheetNotes} contentContainerStyle={styles.notesList} nestedScrollEnabled>
            <UpdateNotes notes={info?.notes ?? []} textStyle={styles.sheetNote} />
          </FadeScrollView>
          {pair(
            t('update.notNow'),
            sizeLabel ? t('update.downloadSize', { size: sizeLabel }) : t('update.download'),
            update.download
          )}
          {githubLink(t('update.fullNotes'))}
        </>
      )}

      {shown === 'downloading' && (
        <>
          <View style={styles.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: percent }}>
            <View style={[styles.fill, { width: `${percent}%` }]} />
          </View>
          <Text style={styles.hint}>{t('update.keepOpen')}</Text>
          <AppButton title={t('update.cancelDownload')} variant="secondary" onPress={update.close} />
        </>
      )}

      {shown === 'error' && (
        <>
          <Text style={styles.sheetNote}>
            {dropped || !update.errorCode ? t('update.checkConnection') : t(`update.errors.${update.errorCode}`)}
          </Text>
          {pair(t('update.close'), t('update.retry'), update.download)}
          {!dropped && githubLink(t('update.openGithub'))}
        </>
      )}

      {shown === 'ready' && pair(t('update.notNow'), t('update.installNow'), update.install)}
      {shown === 'latest' && <AppButton title={t('update.ok')} onPress={update.close} />}
    </AppSheet>
  );
};
