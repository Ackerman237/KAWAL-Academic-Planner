import React from 'react';
import { Text, View } from 'react-native';
import { Pressable } from '../../../../components/ui/KawalPressable.tsx';
import { RATINGS } from '../../../../domain/feedback.ts';
import { useThemedStyles } from '../../../../theme/ThemeProvider.tsx';
import { createStyles } from '../feedback.styles.ts';

interface RatingScaleProps {
  label: string;
  note: string;
  low: string;
  high: string;
  value: number | null;
  /** Menekan nilai yang sedang terpilih membatalkannya. */
  onChange: (value: number | null) => void;
}

export const RatingScale: React.FC<RatingScaleProps> = ({ label, note, low, high, value, onChange }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.entry}>
      <View style={styles.entryHead}>
        <Text style={styles.entryLabel}>{label}</Text>
        <Text style={styles.entryNote}>{note}</Text>
      </View>
      <View style={styles.scale}>
        {RATINGS.map((score) => {
          const selected = value === score;
          return (
            <Pressable
              key={score}
              style={[styles.score, selected && styles.tileSelected]}
              onPress={() => onChange(selected ? null : score)}
              accessibilityRole="radio"
              accessibilityState={{ checked: selected }}
              accessibilityLabel={`${label} ${score}`}
            >
              <Text style={[styles.scoreText, selected && styles.scoreTextSelected]}>{score}</Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.entryHead}>
        <Text style={styles.entryNote}>{`1 ${low}`}</Text>
        <Text style={styles.entryNote}>{`5 ${high}`}</Text>
      </View>
    </View>
  );
};
