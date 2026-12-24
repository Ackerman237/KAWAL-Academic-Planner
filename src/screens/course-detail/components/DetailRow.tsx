import React from 'react';
import { Text, View } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppSwitch } from '../../../components/ui/kawal/AppSwitch.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../courseDetail.styles.ts';

interface DetailRowProps {
  title: string;
  /** Label kecil di atas judul, misalnya "Praktikum". */
  tag?: string;
  subtitle?: string;
  note?: string;
  right?: string;
  /** Sakelar di sisi kanan; jadwal yang mati ditampilkan redup. */
  toggle?: { value: boolean; label: string; onPress: () => void };
}

/** Baris jadwal, ujian, dan riwayat di detail mata kuliah. */
export function DetailRow({ title, tag, subtitle, note, right, toggle }: DetailRowProps) {
  const styles = useThemedStyles(createStyles);
  const off = toggle?.value === false;
  return (
    <View style={styles.row}>
      <View style={[styles.rowMain, off && styles.rowOff]}>
        {!!tag && <Text style={styles.rowTag}>{tag}</Text>}
        <Text style={styles.rowTitle}>{title}</Text>
        {!!subtitle && <Text style={styles.rowSubtitle}>{subtitle}</Text>}
        {!!note && <Text style={styles.rowSubtitle}>{note}</Text>}
      </View>
      {!!right && <Text style={styles.rowRight}>{right}</Text>}
      {toggle && (
        <Pressable
          onPress={toggle.onPress}
          accessibilityRole="switch"
          accessibilityState={{ checked: toggle.value }}
          accessibilityLabel={toggle.label}
          hitSlop={12}
        >
          <AppSwitch value={toggle.value} size="sm" />
        </Pressable>
      )}
    </View>
  );
}
