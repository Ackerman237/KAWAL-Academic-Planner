import React from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import { ArrowUpCircle, ExternalLink, X } from 'lucide-react-native';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
import { isTactileEnabled } from '../../features/device/motion.ts';
import { APP_VERSION } from '../../config/appVersion.ts';
import { monthsFull } from '../../i18n/dateNames.ts';
import type { ReleaseNote } from '../../domain/appUpdate.ts';
import { KawalDialog } from './KawalDialog.tsx';
import { Badge } from './Badge.tsx';
import { Button } from './Button.tsx';
import { Checkbox } from './Checkbox.tsx';

export type UpdatePhase = 'available' | 'downloading' | 'error';

export interface UpdateModalProps {
  visible: boolean;
  /** Tag rilis, mis. "v1.1.0". */
  version: string;
  /** Tanggal rilis ISO dari GitHub. */
  publishedAt: string;
  notes: ReleaseNote[];
  /** Ukuran APK yang akan diunduh, mis. "3.5 MB"; kosong bila tidak diketahui. */
  sizeLabel: string;
  phase: UpdatePhase;
  /** 0..1, dipakai saat phase 'downloading'. */
  progress: number;
  errorMessage?: string;
  ignoreChecked: boolean;
  /** Tampilkan opsi "Jangan tampilkan lagi" (true untuk popup otomatis, false di Pengaturan). */
  showIgnoreOption?: boolean;
  onToggleIgnore: () => void;
  onInstall: () => void;
  onClose: () => void;
  onOpenGithub: () => void;
}

/** Popup "Pembaruan Tersedia": versi, tanggal, daftar perubahan, tombol unduh & pasang. */
export const UpdateModal: React.FC<UpdateModalProps> = ({
  visible,
  version,
  publishedAt,
  notes,
  sizeLabel,
  phase,
  progress,
  errorMessage,
  ignoreChecked,
  showIgnoreOption = true,
  onToggleIgnore,
  onInstall,
  onClose,
  onOpenGithub,
}) => {
  const { theme: THEME } = useTheme();
  const styles = useThemedStyles(createStyles);
  const { t } = useTranslation();
  const date = new Date(publishedAt);
  const dateLabel = Number.isNaN(date.getTime())
    ? ''
    : t('update.dateFormat', {
        day: date.getDate(),
        month: monthsFull()[date.getMonth()] ?? '',
        year: date.getFullYear(),
      });
  const downloading = phase === 'downloading';
  const percent = Math.round(progress * 100);

  const installLabel = downloading
    ? t('update.downloading', { percent })
    : phase === 'error'
      ? t('update.retry')
      : sizeLabel
        ? t('update.installSize', { size: sizeLabel })
        : t('update.install');

  return (
    <KawalDialog
      visible={visible}
      onClose={onClose}
      dismissOnScrim={false}
    >
      {/* Strip aksen Neo-Brutalist di atas */}
      <View style={styles.accentStrip} />

      {/* Header kustom dengan ikon & tombol tutup */}
      <View style={styles.headerRow}>
        <View style={styles.heroIconBox}>
          <ArrowUpCircle size={22} color={THEME.colors.onPrimary} strokeWidth={2.5} />
        </View>
        <View style={styles.headerTextCol}>
          <Text style={styles.headerTitle}>{t('update.title')}</Text>
          {dateLabel !== '' && <Text style={styles.date}>{dateLabel}</Text>}
        </View>
        <Pressable
          onPress={onClose}
          style={({ pressed }) => [
            styles.closeBtn,
            pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
          ]}
          accessibilityRole="button"
          accessibilityLabel={t('update.close')}
        >
          <X size={16} color={THEME.colors.ink} strokeWidth={2.5} />
        </Pressable>
      </View>

      {/* Kartu versi & catatan rilis */}
      <View style={styles.releaseCard}>
        <View style={styles.releaseHeader}>
          <View style={styles.versionRow}>
            <Text style={styles.currentVersion}>{`v${APP_VERSION}`}</Text>
            <Text style={styles.versionArrow}>→</Text>
            <Text style={styles.version}>{version}</Text>
          </View>
          <Badge label={t('update.latest')} variant="mint" size="sm" />
        </View>
        <View style={styles.rule} />
        <ScrollView style={styles.notes} nestedScrollEnabled showsVerticalScrollIndicator>
          {notes.length === 0 ? (
            <Text style={styles.noteText}>{t('update.noNotes')}</Text>
          ) : (
            notes.map((n, i) => (
              <View key={`${i}-${n.text.slice(0, 12)}`} style={styles.noteRow}>
                <View style={styles.bullet} />
                <Text style={styles.noteText}>
                  {n.title ? <Text style={styles.noteTitle}>{`${n.title}: `}</Text> : null}
                  {n.text}
                </Text>
              </View>
            ))
          )}
        </ScrollView>
      </View>

      {downloading && (
        <View style={styles.track} accessibilityRole="progressbar">
          <View style={[styles.fill, { width: `${percent}%` }]} />
        </View>
      )}
      {phase === 'error' && errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

      <View style={styles.actionsCol}>
        <Button
          title={installLabel}
          onPress={onInstall}
          disabled={downloading}
        />

        <Pressable
          onPress={onOpenGithub}
          accessibilityRole="link"
          accessibilityLabel={t('update.openGithub')}
          style={({ pressed }) => [
            styles.githubBtn,
            pressed && isTactileEnabled() && { transform: [{ translateX: 1 }, { translateY: 1 }] },
          ]}
        >
          <ExternalLink size={14} color={THEME.colors.ink} strokeWidth={2.5} />
          <Text style={styles.githubBtnText}>{t('update.openGithub')}</Text>
        </Pressable>
      </View>

      {showIgnoreOption && (
        <>
          <View style={styles.rule} />
          <Pressable
            onPress={onToggleIgnore}
            style={styles.ignoreRow}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: ignoreChecked }}
          >
            <Checkbox checked={ignoreChecked} onToggle={onToggleIgnore} accessibilityLabel={t('update.dontShowAgain')} />
            <Text style={styles.ignoreText}>{t('update.dontShowAgain')}</Text>
          </Pressable>
        </>
      )}
    </KawalDialog>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  accentStrip: {
    height: 5,
    width: '100%',
    borderRadius: 99,
    borderWidth: 1.5,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.primary,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  heroIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  headerTextCol: {
    flex: 1,
    gap: 2,
  },
  headerTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    backgroundColor: THEME.colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  releaseCard: {
    backgroundColor: THEME.colors.surface,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.card,
    padding: 14,
    gap: 10,
    shadowColor: THEME.colors.shadow,
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 1,
    shadowRadius: 0,
    elevation: 2,
    boxShadow: THEME.shadows.sm.boxShadow,
  },
  releaseHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  versionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  currentVersion: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 13,
    fontWeight: '600',
    color: THEME.colors.mutedStrong,
  },
  versionArrow: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 14,
    fontWeight: '700',
    color: THEME.colors.muted,
  },
  version: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 18,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  date: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    color: THEME.colors.mutedStrong,
  },
  rule: {
    height: 1.5,
    backgroundColor: THEME.overlay.tint(0.16),
  },
  notes: {
    maxHeight: 220,
  },
  noteRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  bullet: {
    width: 7,
    height: 7,
    marginTop: 7,
    borderRadius: 2,
    backgroundColor: THEME.colors.primary,
    borderWidth: 1,
    borderColor: THEME.colors.line,
  },
  noteText: {
    flex: 1,
    fontFamily: THEME.typography.fonts.body,
    fontSize: 13,
    lineHeight: 20,
    color: THEME.colors.mutedStrong,
  },
  noteTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  actionsCol: {
    gap: 8,
  },
  githubBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    height: 40,
    borderWidth: 2,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.input,
    backgroundColor: THEME.colors.surfacePure,
  },
  githubBtnText: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 13,
    fontWeight: '700',
    color: THEME.colors.ink,
  },
  track: {
    height: 14,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.micro,
    backgroundColor: THEME.colors.surfacePure,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    backgroundColor: THEME.colors.primary,
  },
  error: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 13,
    lineHeight: 19,
    color: THEME.colors.onCoral,
    backgroundColor: THEME.colors.coral,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.micro,
    padding: 10,
  },
  ignoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  ignoreText: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 14,
    color: THEME.colors.ink,
  },
});
