import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check, Star } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { MeetingItem } from '../../../domain/meetings.ts';
import type { MeetingContent } from '../../../data/repositories/meetingsRepo.ts';
import { meetingName, meetingSummary } from '../meetingText.ts';
import { createStyles } from '../meetings.styles.ts';

interface MeetingRowProps {
  item: MeetingItem;
  content: MeetingContent;
  onPress: () => void;
}

/** Baris pertemuan di detail mata kuliah dan daftar pertemuan (41:1284). */
export function MeetingRow({ item, content, onPress }: MeetingRowProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, meeting: layout } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const title = item.meeting?.title;
  const summary = meetingSummary(t, item, content);
  const Mark = item.meeting?.isImportant ? Star : item.meeting?.doneAt ? Check : null;
  return (
    <Pressable
      style={[styles.row, item.isNext && styles.rowNext]}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={[
        meetingName(t, item),
        title ?? t('meetings.untitled'),
        summary,
        item.meeting?.isImportant && t('meetings.important'),
      ]
        .filter(Boolean)
        .join(', ')}
    >
      <View style={[styles.number, item.isNext && styles.numberNext]}>
        <Text style={styles.numberText}>{item.number ?? '–'}</Text>
      </View>
      <View style={styles.rowTexts}>
        <Text style={[styles.rowTitle, !title && styles.rowTitleEmpty]} numberOfLines={1}>
          {title ?? t('meetings.untitled')}
        </Text>
        <Text style={styles.rowSub} numberOfLines={1}>{summary}</Text>
      </View>
      {Mark && <Mark size={layout.mark} strokeWidth={2} color={colors.primary} />}
    </Pressable>
  );
}
