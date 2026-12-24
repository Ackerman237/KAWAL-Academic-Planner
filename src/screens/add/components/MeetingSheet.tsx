import React from 'react';
import { Text } from 'react-native';
import { useTranslation } from 'react-i18next';
import { Check } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import type { MeetingItem } from '../../../domain/meetings.ts';
import { meetingLabel } from '../../meetings/meetingText.ts';
import { createStyles } from '../taskForm.styles.ts';

export interface MeetingSheetProps {
  visible: boolean;
  meetings: MeetingItem[];
  selectedId?: string;
  onSelect: (id: string | undefined) => void;
  onClose: () => void;
}

/** Pilihan "Dari pertemuan" di tugas baru. Belum digambar; mengikuti lembar pilih mata kuliah. */
export function MeetingSheet({ visible, meetings, selectedId, onSelect, onClose }: MeetingSheetProps) {
  const styles = useThemedStyles(createStyles);
  const { colors, form } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const options = [
    { id: undefined, label: t('taskForm.noMeeting') },
    ...meetings.map((item) => ({ id: item.id, label: meetingLabel(t, item) })),
  ];

  return (
    <AppSheet visible={visible} onClose={onClose} closeLabel={t('actions.cancel')} title={t('taskForm.fromMeeting')}>
      {options.map(({ id, label }) => {
        const selected = id === selectedId;
        return (
          <Pressable
            key={id ?? 'none'}
            onPress={() => {
              onSelect(id);
              onClose();
            }}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            style={[styles.courseRow, selected && styles.courseRowSelected]}
          >
            <Text style={styles.courseName} numberOfLines={1}>{label}</Text>
            {selected && <Check size={form.icon} color={colors.primary} />}
          </Pressable>
        );
      })}
    </AppSheet>
  );
}
