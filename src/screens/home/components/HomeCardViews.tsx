import React from 'react';
import { Text, View } from 'react-native';
import { MapPin } from 'lucide-react-native';
import Svg, { Circle } from 'react-native-svg';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppBadge, type AppBadgeTone } from '../../../components/ui/kawal/AppBadge.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../homeCards.styles.ts';

function Card({ label, onPress, ticket, children }: {
  label: string;
  onPress: () => void;
  ticket?: boolean;
  children: React.ReactNode;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Pressable
      onPress={onPress}
      style={[styles.card, ticket && styles.ticket]}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      {children}
    </Pressable>
  );
}

function Pill({ text, danger }: { text: string; danger?: boolean }) {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={[styles.pill, danger && styles.pillDanger]}>
      <Text style={[styles.pillText, danger && styles.pillTextDanger]}>{text}</Text>
    </View>
  );
}

export interface TicketCardProps {
  label: string;
  title: string;
  /** Baris di sisi kiri: [atas, tengah besar, bawah]; yang kosong dilewati. */
  side: [string | undefined, string, string | undefined];
  /** Jadwal hari lain: sisi kiri hijau muda, bukan kuning. */
  later?: boolean;
  /** Tugas terlambat: sisi kiri merah muda. */
  late?: boolean;
  room?: string;
  pill?: string;
  after?: string;
  badges?: { label: string; tone: AppBadgeTone }[];
  onPress: () => void;
}

export function TicketCard({ label, title, side, later, late, room, pill, after, badges, onPress }: TicketCardProps) {
  const styles = useThemedStyles(createStyles);
  const { colors } = useTheme().theme.kawal;
  const [top, big, bottom] = side;
  const tone = late ? styles.sideTextLate : later ? styles.sideTextLater : undefined;
  return (
    <Card
      ticket
      onPress={onPress}
      label={[label, title, ...side, room, pill, after, ...(badges ?? []).map((b) => b.label)].filter(Boolean).join(', ')}
    >
      <View style={[styles.side, later && styles.sideLater, late && styles.sideLate]}>
        {top !== undefined && <Text style={[styles.sideSmall, tone]}>{top}</Text>}
        <Text style={[styles.sideBig, tone]}>{big}</Text>
        {bottom !== undefined && <Text style={[styles.sideSmall, tone]}>{bottom}</Text>}
      </View>
      <View style={styles.body}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        {badges?.length ? (
          <View style={styles.badges}>
            {badges.map((badge) => <AppBadge key={badge.tone} label={badge.label} tone={badge.tone} />)}
          </View>
        ) : null}
        {room ? (
          <View style={styles.row}>
            <MapPin size={14} strokeWidth={2.1} color={colors.textMuted} />
            <Text style={styles.meta} numberOfLines={1}>{room}</Text>
          </View>
        ) : null}
        {pill !== undefined && <Pill text={pill} />}
        {after !== undefined && <Text style={styles.meta} numberOfLines={2}>{after}</Text>}
      </View>
    </Card>
  );
}

export function TextCard({ label, title, meta, pill, danger, ratio, onPress }: {
  label: string;
  title: string;
  meta?: string;
  pill?: string;
  danger?: boolean;
  /** Garis kemajuan 0..1. */
  ratio?: number;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  return (
    <Card onPress={onPress} label={[label, title, meta, pill].filter(Boolean).join(', ')}>
      <View style={styles.body}>
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.title} numberOfLines={2}>{title}</Text>
        {meta !== undefined && <Text style={styles.meta} numberOfLines={2}>{meta}</Text>}
        {ratio !== undefined && (
          <View style={styles.track}>
            <View style={[styles.fill, { width: `${Math.round(ratio * 100)}%` }]} />
          </View>
        )}
        {pill !== undefined && <Pill text={pill} danger={danger} />}
      </View>
    </Card>
  );
}

export function RingCard({ label, done, total, meta, onPress }: {
  label: string;
  done: number;
  total: number;
  meta: string;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { colors, home } = useTheme().theme.kawal;
  const { size, stroke } = home.ring;
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  return (
    <Card onPress={onPress} label={`${label}, ${done}/${total}, ${meta}`}>
      <View style={styles.ringRow}>
        <View>
          <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
            <Circle cx={size / 2} cy={size / 2} r={radius} stroke={colors.primarySoft} strokeWidth={stroke} fill="none" />
            {done > 0 && (
              <Circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                stroke={colors.primary}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={[(done / total) * length, length]}
                rotation={-90}
                origin={`${size / 2}, ${size / 2}`}
                fill="none"
              />
            )}
          </Svg>
          <View style={styles.ringCenter}>
            <Text style={styles.ringText}>{`${done}/${total}`}</Text>
          </View>
        </View>
        <View style={styles.ringBody}>
          <Text style={styles.title}>{label}</Text>
          <Text style={styles.meta}>{meta}</Text>
        </View>
      </View>
    </Card>
  );
}

export function WeekCard({ title, days, load, today, onPress }: {
  title: string;
  days: readonly string[];
  load: number[];
  /** Indeks hari ini, 0 = Senin. */
  today: number;
  onPress: () => void;
}) {
  const styles = useThemedStyles(createStyles);
  const { home } = useTheme().theme.kawal;
  const max = Math.max(1, ...load);
  return (
    <Card onPress={onPress} label={[title, ...days.map((day, i) => `${day} ${load[i]}`)].join(', ')}>
      <View style={styles.body}>
        <Text style={styles.label}>{title}</Text>
        <View style={styles.chart}>
          {days.map((day, i) => (
            <View key={day} style={styles.column}>
              <View
                style={[
                  styles.bar,
                  i === today && styles.barToday,
                  { height: Math.max(home.barMin, (load[i]! / max) * home.barMax) },
                ]}
              />
              <Text style={[styles.day, i === today && styles.dayToday]}>{day}</Text>
            </View>
          ))}
        </View>
      </View>
    </Card>
  );
}
