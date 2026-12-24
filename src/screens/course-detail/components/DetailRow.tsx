import React from 'react';
import { Text, View } from 'react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppSwitch } from '../../../components/ui/kawal/AppSwitch.tsx';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from '../courseDetail.styles.ts';

interface DetailRowProps {
  title: string;
  /** Label kecil di samping judul, misalnya "Praktikum". */
  tag?: string;
  subtitle?: string;
  note?: string;
  right: string;
  /** Sakelar di bawah jam; jadwal yang mati ditampilkan redup. */
  toggle?: { value: boolean; label: string; onPress: () => void };
}

/** Baris jadwal, ujian, dan riwayat di detail mata kuliah. */
export function DetailRow({ title, tag, subtitle, note, right, toggle }: DetailRowProps) {
  const styles = useThemedStyles(createStyles);
  const off = toggle?.value === false;
  return (
    <View style={styles.row}>
      <View style={[styles.rowMain, off && styles.rowOff]}>
        <View style={styles.rowHead}>
          <Text style={styles.rowTitle}>{title}</Text>
          {!!tag && (
            <View style={styles.rowTag}>
              <Text style={styles.rowTagText}>{tag}</Text>
            </View>
          )}
        </View>
        {!!subtitle && <Text style={styles.rowSubtitle}>{subtitle}</Text>}
        {!!note && <Text style={styles.rowSubtitle}>{note}</Text>}
      </View>
      <View style={styles.rowSide}>
        <Text style={[styles.rowRight, off && styles.rowOff]}>{right}</Text>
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
    </View>
  );
}
