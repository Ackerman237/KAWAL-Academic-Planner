import React from 'react';
import { Text, View } from 'react-native';
import { Info, MapPin, Video } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppBadge, type AppBadgeTone } from '../../../components/ui/kawal/AppBadge.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { DoneTag } from './DoneTag.tsx';
import { createStyles } from '../calendar.styles.ts';

export type AgendaTone = 'active' | 'normal' | 'muted' | 'conflict' | 'outlined' | 'online';

interface AgendaRowProps {
  start: string;
  end?: string;
  title: string;
  room?: string;
  /** Nomor pertemuan, sebaris dengan ruang. */
  meeting?: string;
  /** Baris kecil di bawah judul: status, catatan, atau tenggat. */
  note?: string;
  tone: AgendaTone;
  struck?: boolean;
  /** Jamnya sudah lewat: diredupkan dan bertanda centang. */
  done?: boolean;
  badges?: { label: string; tone: AppBadgeTone }[];
  /** Ruang berupa kelas online: ikonnya video. */
  online?: boolean;
  /** Jadwal asal pertemuan yang dipindah. */
  formerly?: string;
  /** Alasan batal. */
  reason?: string;
  /** Catatan di kotak kecil dalam kartu. */
  notice?: string;
  last: boolean;
  onPress?: () => void;
  accessibilityLabel: string;
}

/** Satu baris linimasa: jam, titik dan garis, lalu kartu. */
export function AgendaRow({
  start, end, title, room, meeting, note, tone, struck, done, badges, online, formerly, reason, notice, last, onPress, accessibilityLabel,
}: AgendaRowProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const active = tone === 'active';
  const RoomIcon = online ? Video : MapPin;

  return (
    <View style={styles.row}>
      <View style={styles.time}>
        <Text style={styles.timeStart}>{start}</Text>
        {end !== undefined && <Text style={styles.timeEnd}>{end}</Text>}
      </View>
      <View style={styles.spine}>
        <View style={[styles.spineDot, active && styles.spineDotActive]} />
        {!last && <View style={styles.spineLine} />}
      </View>
      <Pressable
        onPress={onPress}
        disabled={!onPress}
        style={[styles.card, styles[`card_${tone}`], done && styles.cardDone]}
        accessibilityRole={onPress ? 'button' : undefined}
        accessibilityLabel={accessibilityLabel}
      >
        {badges?.length ? (
          <View style={styles.badges}>
            {badges.map((badge) => <AppBadge key={badge.label} label={badge.label} tone={badge.tone} />)}
          </View>
        ) : null}
        <View style={styles.titleRow}>
          <Text style={[styles.cardTitle, styles.titleFill, active && styles.onActive, struck && styles.struck]}>{title}</Text>
          {done && <DoneTag />}
        </View>
        {room || meeting ? (
          <View style={styles.roomRow}>
            {room ? <RoomIcon size={16} strokeWidth={2.1} color={active ? theme.kawal.colors.onPrimary : theme.kawal.colors.text} /> : null}
            <Text style={[styles.cardText, active && styles.onActive]} numberOfLines={1}>
              {[room, meeting].filter(Boolean).join(' · ')}
            </Text>
          </View>
        ) : null}
        {formerly ? <Text style={[styles.cardMuted, active && styles.onActive]}>{formerly}</Text> : null}
        {reason ? <Text style={[styles.cardReason, active && styles.onActive]}>{reason}</Text> : null}
        {note ? <Text style={[styles.cardText, active && styles.onActive]}>{note}</Text> : null}
        {notice ? (
          <View style={styles.notice}>
            <Info size={theme.kawal.session.noteIcon} strokeWidth={2.2} color={theme.kawal.colors.info} />
            <Text style={styles.noticeText}>{notice}</Text>
          </View>
        ) : null}
      </Pressable>
    </View>
  );
}
