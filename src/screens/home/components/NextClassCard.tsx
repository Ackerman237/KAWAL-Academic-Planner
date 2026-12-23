import React from 'react';
import { Text, View } from 'react-native';
import { Clock, MapPin } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../home.styles.ts';

interface NextClassCardProps {
  label: string;
  title: string;
  countdown?: string;
  time?: string;
  room?: string;
  after?: string;
  onPress: () => void;
}

export function NextClassCard({ label, title, countdown, time, room, after, onPress }: NextClassCardProps) {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const iconColor = theme.kawal.colors.onPrimary;

  return (
    <Pressable
      onPress={onPress}
      style={styles.nextCard}
      accessibilityRole="button"
      accessibilityLabel={[label, title, countdown, time, room, after].filter(Boolean).join(', ')}
    >
      <View style={styles.nextTop}>
        <Text style={styles.nextLabel}>{label}</Text>
        {countdown !== undefined && (
          <View style={styles.countdownPill}>
            <Text style={styles.countdownText}>{countdown}</Text>
          </View>
        )}
      </View>
      <Text style={styles.nextTitle}>{title}</Text>
      {time !== undefined && (
        <View style={styles.infoRow}>
          <Clock size={16} strokeWidth={2.1} color={iconColor} />
          <Text style={styles.infoText}>{time}</Text>
          {room ? (
            <>
              <MapPin size={16} strokeWidth={2.1} color={iconColor} />
              <Text style={[styles.infoText, styles.infoRoom]} numberOfLines={1}>{room}</Text>
            </>
          ) : null}
        </View>
      )}
      {after !== undefined && (
        <View style={styles.afterBox}>
          <Text style={styles.afterText}>{after}</Text>
        </View>
      )}
    </Pressable>
  );
}
