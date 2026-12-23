import React from 'react';
import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';
import { ChevronDown } from 'lucide-react-native';
import { Pressable } from '../KawalPressable.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';

export const AppFieldGroup: React.FC<{ label: string; children: React.ReactNode }> = ({ label, children }) => {
  const styles = useThemedStyles(createStyles);
  return (
    <View style={styles.group}>
      <Text style={styles.label}>{label}</Text>
      {children}
    </View>
  );
};

export interface AppFieldProps extends TextInputProps {
  label: string;
  /** Pesan galat di bawah kolom; bingkai kolom ikut merah (26:10991). */
  error?: string;
}

export const AppField: React.FC<AppFieldProps> = ({ label, error, multiline, style, ...input }) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  return (
    <AppFieldGroup label={label}>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={theme.kawal.colors.textMuted}
        multiline={multiline}
        style={[styles.box, styles.input, multiline && styles.multiline, error !== undefined && styles.invalid, style]}
        {...input}
      />
      {error !== undefined && <Text style={styles.error}>{error}</Text>}
    </AppFieldGroup>
  );
};

export interface AppSelectProps {
  label: string;
  value: string;
  onPress: () => void;
}

export const AppSelect: React.FC<AppSelectProps> = ({ label, value, onPress }) => {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  return (
    <AppFieldGroup label={label}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value}`}
        style={[styles.box, styles.select]}
      >
        <Text style={styles.selectValue} numberOfLines={1}>{value}</Text>
        <ChevronDown size={16} strokeWidth={2.4} color={theme.kawal.colors.textMuted} />
      </Pressable>
    </AppFieldGroup>
  );
};

const createStyles = ({ kawal }: AppTheme) => StyleSheet.create({
  group: { gap: kawal.space.s8 },
  label: { ...kawal.text.fieldLabel, color: kawal.colors.textMuted },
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
});
