import React from 'react';
import { Text, View } from 'react-native';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../backup.styles.ts';

interface BackupCardProps {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}

export const BackupCard: React.FC<BackupCardProps> = ({ icon, title, subtitle, children }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.card}>
      <View style={styles.cardHead}>
        <View style={styles.tile}>{icon}</View>
        <View style={styles.cardTexts}>
          <Text style={styles.cardTitle}>{title}</Text>
          <Text style={styles.cardSubtitle}>{subtitle}</Text>
        </View>
      </View>
      {children}
    </View>
  );
};
