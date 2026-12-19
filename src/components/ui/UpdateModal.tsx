import React from 'react';
import { useTranslation } from 'react-i18next';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from './KawalPressable.tsx';
import type { AppTheme } from '../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../theme/ThemeProvider.tsx';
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
      title={t('update.title')}
      closeLabel={t('update.close')}
      dismissOnScrim={false}
    >
      <View style={styles.releaseCard}>
        <View style={styles.releaseHeader}>
          <View style={styles.versionRow}>
            <Text style={styles.version}>{version}</Text>
            <Badge label={t('update.latest')} variant="yellow" />
          </View>
          {dateLabel !== '' && <Text style={styles.date}>{dateLabel}</Text>}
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

      <Button title={installLabel} onPress={onInstall} disabled={downloading} />

      <Pressable
        onPress={onOpenGithub}
        accessibilityRole="link"
        accessibilityLabel={t('update.openGithub')}
        style={styles.linkWrap}
      >
        <Text style={styles.link}>{t('update.openGithub')}</Text>
      </Pressable>

      <View style={styles.rule} />
      <Pressable onPress={onToggleIgnore} style={styles.ignoreRow} accessibilityRole="checkbox" accessibilityState={{ checked: ignoreChecked }}>
        <Checkbox checked={ignoreChecked} onToggle={onToggleIgnore} accessibilityLabel={t('update.dontShowAgain')} />
        <Text style={styles.ignoreText}>{t('update.dontShowAgain')}</Text>
      </Pressable>
    </KawalDialog>
  );
};

const createStyles = (THEME: AppTheme) => StyleSheet.create({
  releaseCard: {
    backgroundColor: THEME.colors.surface,
    borderWidth: THEME.shapes.border.width,
    borderColor: THEME.colors.line,
    borderRadius: THEME.shapes.radius.input,
    padding: 14,
    gap: 10,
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
    gap: 8,
  },
  version: {
    fontFamily: THEME.typography.fonts.headline,
    fontSize: 20,
    fontWeight: '800',
    color: THEME.colors.ink,
  },
  date: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 12,
    color: THEME.colors.mutedStrong,
  },
  rule: {
    height: 2,
    backgroundColor: THEME.colors.divider,
  },
  notes: {
    maxHeight: 260,
  },
  noteRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 10,
  },
  bullet: {
    width: 8,
    height: 8,
    marginTop: 6,
    borderRadius: 4,
    backgroundColor: THEME.colors.ink,
  },
  noteText: {
    flex: 1,
    fontFamily: THEME.typography.fonts.body,
    fontSize: 14,
    lineHeight: 21,
    color: THEME.colors.mutedStrong,
  },
  noteTitle: {
    fontFamily: THEME.typography.fonts.headline,
    fontWeight: '800',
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
  linkWrap: {
    alignSelf: 'center',
    paddingVertical: 2,
  },
  link: {
    fontFamily: THEME.typography.fonts.body,
    fontSize: 14,
    color: THEME.colors.ink,
    textDecorationLine: 'underline',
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
