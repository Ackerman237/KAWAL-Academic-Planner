import React from 'react';
import { Text, View } from 'react-native';
import { useTranslation } from 'react-i18next';
import { FileText, Link, NotebookPen } from 'lucide-react-native';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../meetings.styles.ts';

const KINDS = [
  { icon: NotebookPen, key: 'meetings.note' },
  { icon: Link, key: 'meetings.link' },
  { icon: FileText, key: 'meetings.file' },
];

/** Keadaan kosong daftar dan detail pertemuan (41:1645). Chip hanya keterangan, bukan tombol. */
export function EmptyMeetings({ title, body }: { title: string; body: string }) {
  const styles = useThemedStyles(createStyles);
  const { colors, courses, meeting: layout } = useTheme().theme.kawal;
  const { t } = useTranslation();
  return (
    <View style={styles.empty}>
      <View style={styles.emptyTile}>
        <NotebookPen size={courses.emptyIcon} strokeWidth={2} color={colors.primary} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      <View style={styles.infoRow}>
        {KINDS.map(({ icon: Icon, key }) => (
          <View key={key} style={styles.info}>
            <Icon size={layout.infoIcon} strokeWidth={2} color={colors.primary} />
            <Text style={styles.infoText}>{t(key)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
