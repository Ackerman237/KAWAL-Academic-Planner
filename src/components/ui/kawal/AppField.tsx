import React from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

interface AppFieldGroupProps {
  label: string;
  /** Keterangan kecil di kanan label, mis. "(opsional)". */
  optional?: string;
  children: React.ReactNode;
}

export const AppFieldGroup: React.FC<AppFieldGroupProps> = ({ label, optional, children }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.group}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>
        {optional !== undefined && <Text style={styles.optional}>{optional}</Text>}
      </View>
      {children}
    </View>
  );
};

export interface AppFieldProps extends TextInputProps {
  label: string;
  /** Pesan galat di bawah kolom; bingkai kolom ikut merah (26:10991). */
  error?: string;
  optional?: string;
  /** Ikon di dalam kolom, di kiri teks (26:10939). Tidak dipakai bersama `multiline`. */
  icon?: React.ReactNode;
}

export const AppField: React.FC<AppFieldProps> = ({ label, error, optional, icon, multiline, style, ...input }) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const field = (
    <TextInput
      accessibilityLabel={label}
      placeholderTextColor={theme.kawal.colors.textMuted}
      multiline={multiline}
      // Tanpa ini kolom satu baris ikut meninggi saat teksnya lebih panjang dari kolom.
      numberOfLines={multiline ? undefined : 1}
      style={[
        icon ? styles.iconInput : styles.box,
        styles.input,
        multiline && styles.multiline,
        !icon && error !== undefined && styles.invalid,
        style,
      ]}
      {...input}
    />
  );
  return (
    <AppFieldGroup label={label} optional={optional}>
      {icon ? (
        <View style={[styles.box, styles.iconBox, error !== undefined && styles.invalid]}>
          {icon}
          {field}
        </View>
      ) : (
        field
      )}
      {error !== undefined && <Text style={styles.error}>{error}</Text>}
    </AppFieldGroup>
  );
};

export interface AppSelectProps {
  label: string;
  value: string;
  /** Belum ada pilihan: `value` ditulis redup seperti contoh isian. */
  empty?: boolean;
  error?: string;
  onPress: () => void;
}

export const AppSelect: React.FC<AppSelectProps> = ({ label, value, empty, error, onPress }) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  return (
    <AppFieldGroup label={label}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        style={[styles.box, styles.select, error !== undefined && styles.invalid]}
      >
        <Text style={[styles.selectValue, empty && styles.selectEmpty]} numberOfLines={1}>{value}</Text>
        <ChevronDown size={16} strokeWidth={2.4} color={theme.kawal.colors.textMuted} />
      </Pressable>
      {error !== undefined && <Text style={styles.error}>{error}</Text>}
    </AppFieldGroup>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  group: { gap: kawal.space.s8 },
  label: { ...kawal.text.fieldLabel, color: kawal.colors.textMuted },
  labelRow: { flexDirection: 'row', alignItems: 'center', gap: kawal.space.s8 },
  optional: { ...kawal.text.weekday, color: kawal.colors.textMuted, opacity: 0.8 },
  iconBox: { flexDirection: 'row', alignItems: 'center', gap: kawal.space.s12, paddingHorizontal: kawal.form.pickerPadding },
  iconInput: { flex: 1, padding: 0 },
  box: {
    backgroundColor: kawal.colors.surface,
    borderWidth: kawal.border.thin,
    borderColor: kawal.colors.line,
    borderRadius: kawal.radius.field,
    paddingHorizontal: kawal.space.s16,
    paddingVertical: 14,
  },
  input: { ...kawal.text.input, color: kawal.colors.text },
  invalid: { borderColor: kawal.colors.danger },
  error: { ...kawal.text.label, color: kawal.colors.danger },
  multiline: {
    ...kawal.text.inputMultiline,
    paddingBottom: kawal.size.noteBottom,
    textAlignVertical: 'top',
  },
  select: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  selectValue: { ...kawal.text.input, color: kawal.colors.text, flex: 1 },
  selectEmpty: { color: kawal.colors.textMuted },
});
