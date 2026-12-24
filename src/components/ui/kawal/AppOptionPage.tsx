import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { AppOptionRow } from './AppOptionRow.tsx';
import { AppTopBar } from './AppTopBar.tsx';
import type { AppTheme } from '../../../theme/tokens.ts';
import { useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { FadeScrollView } from './FadeScrollView.tsx';

export interface AppOptionPageProps<T extends string> {
  title: string;
  intro: string;
  options: readonly { key: T; title: string; subtitle: string }[];
  selected: T;
  onSelect: (key: T) => void;
  /** Isi tambahan di bawah pilihan. */
  children?: React.ReactNode;
}

/** Halaman pengaturan satu-pilih (Bahasa, Efek suara, Mode performa). */
export function AppOptionPage<T extends string>({
  title,
  intro,
  options,
  selected,
  onSelect,
  children,
}: AppOptionPageProps<T>) {
  const styles = useThemedStyles(createStyles);
  const router = useRouter();
  const { t } = useTranslation();
  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppTopBar title={title} onBack={() => router.back()} backLabel={t('settings.back')} />
        <Text style={styles.intro}>{intro}</Text>
        <View style={styles.options} accessibilityRole="radiogroup">
          {options.map((opt) => (
            <AppOptionRow
              key={opt.key}
              title={opt.title}
              subtitle={opt.subtitle}
              selected={selected === opt.key}
              onPress={() => onSelect(opt.key)}
            />
          ))}
        </View>
        {children}
      </FadeScrollView>
    </SafeAreaView>
  );
}

const createStyles = ({ kawal }: AppTheme) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: kawal.colors.bg },
    content: {
      paddingHorizontal: kawal.space.s20,
      paddingTop: kawal.space.s12,
      paddingBottom: kawal.space.s24,
      gap: kawal.space.s12,
    },
    intro: { ...kawal.text.fieldLabel, color: kawal.colors.textMuted },
    options: { gap: kawal.space.s12 },
  });
