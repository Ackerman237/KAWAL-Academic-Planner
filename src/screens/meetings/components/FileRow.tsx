import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { EllipsisVertical, FileText, Image as ImageIcon, TriangleAlert } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { fileState, fileTypeLabel, isPhoto } from '../../../domain/meetings.ts';
import { formatBytes } from '../../../domain/storageInfo.ts';
import type { MeetingFile } from '../../../domain/types.ts';
import { ItemRow } from './ItemRow.tsx';
import { createStyles } from '../meetings.styles.ts';

interface FileRowProps {
  file: MeetingFile;
  /** `undefined` bila tidak sedang disalin, `null` bila ukurannya tidak diketahui. */
  progress: number | null | undefined;
  onOpen: () => void;
  onMenu: () => void;
  onRetry: () => void;
  onRemove: () => void;
}

/** File tersimpan, sedang disalin (41:1788), atau gagal (41:1793). */
export function FileRow({ file, progress, onOpen, onMenu, onRetry, onRemove }: FileRowProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, meeting: layout } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const state = fileState(file, progress !== undefined);

  if (state === 'COPYING') {
    const percent = progress === null || progress === undefined ? null : Math.round(progress * 100);
    const status = percent === null ? t('meetings.copying') : t('meetings.copyingPercent', { percent });
    return (
      <View style={styles.copyRow} accessible accessibilityLabel={`${file.name}, ${status}`}>
        <Text style={styles.rowTitle} numberOfLines={1}>{file.name}</Text>
        <Text style={styles.rowSub}>{status}</Text>
        <View style={styles.track}>
          <View style={[styles.trackFill, { width: `${percent ?? 0}%` }]} />
        </View>
      </View>
    );
  }

  if (state === 'FAILED') {
    return (
      <View style={[styles.copyRow, styles.failedRow]}>
        <View style={styles.failedHead}>
          <TriangleAlert size={layout.icon} strokeWidth={2} color={colors.danger} />
          <View style={styles.rowTexts}>
            <Text style={styles.rowTitle} numberOfLines={1}>{file.name}</Text>
            <Text style={styles.failedText}>
              {t(file.status === 'FAILED' ? 'meetings.failedUnreadable' : 'meetings.failedInterrupted')}
            </Text>
          </View>
        </View>
        <View style={styles.failedActions}>
          <Pressable onPress={onRetry} hitSlop={12} accessibilityRole="button">
            <Text style={styles.retry}>{t('meetings.retry')}</Text>
          </Pressable>
          <Pressable onPress={onRemove} hitSlop={12} accessibilityRole="button">
            <Text style={styles.remove}>{t('actions.delete')}</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const photo = isPhoto(file);
  const type = photo ? t('meetings.photo') : fileTypeLabel(file) ?? t('meetings.file');
  return (
    <ItemRow
      icon={photo ? ImageIcon : FileText}
      title={file.name}
      subtitle={file.size ? `${type} · ${formatBytes(file.size)}` : type}
      onPress={onOpen}
      trailing={EllipsisVertical}
      onTrailingPress={onMenu}
      trailingLabel={t('meetings.fileMenuA11y', { name: file.name })}
    />
  );
}
