import React, { useState } from 'react';
import { Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { Archive, Check } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppTopBar } from '../../../components/ui/kawal/AppTopBar.tsx';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import {
  getTaskArchivePreference,
  setTaskArchivePreference,
} from '../../../data/repositories/taskArchiveRepo.ts';
import type { TaskArchivePolicy } from '../../../domain/taskArchive.ts';
import { createStyles } from './taskArchive.styles.ts';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

const ARCHIVE_OPTIONS: TaskArchivePolicy[] = ['7D', '30D', 'NEVER'];

export default function TaskArchiveScreen() {
  const styles = useThemedStyles(createStyles);
  const { theme } = useTheme();
  const { colors, archive } = theme.kawal;
  const router = useRouter();
  const { t } = useTranslation();
  const [policy, setPolicy] = useState<TaskArchivePolicy>(() => getTaskArchivePreference());

  const handleSelect = (next: TaskArchivePolicy) => {
    setPolicy(next);
    setTaskArchivePreference(next);
  };

  const period = t(`taskArchive.options.${policy}.title`);
  const steps = [
    { title: t('taskArchive.stepDone'), body: t('taskArchive.stepDoneSub'), icon: Check, end: false },
    { title: period, body: t('taskArchive.stepKeptSub'), icon: Check, end: false },
    { title: t('taskArchive.stepHistory'), body: t('taskArchive.stepHistorySub'), icon: Archive, end: true },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppTopBar title={t('settings.taskArchive')} onBack={() => router.back()} backLabel={t('settings.back')} />
        <Text style={styles.intro}>{t('taskArchive.intro')}</Text>

        <View style={styles.options} accessibilityRole="radiogroup">
          {ARCHIVE_OPTIONS.map((key) => {
            const selected = policy === key;
            return (
              <Pressable
                key={key}
                style={[styles.option, selected && styles.optionSelected]}
                onPress={() => handleSelect(key)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
              >
                <View style={[styles.radio, selected && styles.radioSelected]}>
                  {selected && <Check size={archive.radioIcon} color={colors.onPrimary} strokeWidth={3} />}
                </View>
                <View style={styles.optionText}>
                  <Text style={styles.optionTitle}>{t(`taskArchive.options.${key}.title`)}</Text>
                  <Text style={styles.optionSubtitle}>{t(`taskArchive.options.${key}.subtitle`)}</Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.note}>
          <Archive size={archive.noteIcon} color={colors.textMuted} strokeWidth={2} />
          <Text style={styles.noteText}>{t('taskArchive.note')}</Text>
        </View>

        {policy !== 'NEVER' && (
          <View style={styles.how}>
            <Text style={styles.howTitle}>{t('taskArchive.howTitle')}</Text>
            <View style={styles.steps}>
              {steps.map(({ title, body, icon: Icon, end }) => (
                <View key={body} style={styles.step}>
                  {!end && <View style={styles.stepLine} />}
                  <View style={[styles.stepDot, end && styles.stepDotEnd]}>
                    <Icon size={archive.radioIcon} color={end ? colors.onPrimary : colors.primary} strokeWidth={2.5} />
                  </View>
                  <Text style={styles.stepTitle}>{title}</Text>
                  <Text style={styles.stepBody}>{body}</Text>
                </View>
              ))}
            </View>
            <Text style={styles.footnote}>{t('taskArchive.footnote')}</Text>
          </View>
        )}
      </FadeScrollView>
    </SafeAreaView>
  );
}
