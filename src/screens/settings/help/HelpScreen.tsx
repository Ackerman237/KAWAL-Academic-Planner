import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { ArrowLeft, Check, ChevronRight, RefreshCw, Search } from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppKayoEmpty, AppKayoPeek } from '../../../components/ui/kawal/AppKayo.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { tutorialRepo } from '../../../data/repositories/tutorialRepo.ts';
import { HELP_SECTIONS, isTopicRead, matchesQuery, type HelpTopic } from '../../../domain/tips.ts';
import { FEEDBACK_KINDS, type FeedbackKind } from '../../../domain/feedback.ts';
import { showToast } from '../../../features/feedback/toast.ts';
import { FEEDBACK_ICONS, TIP_ICONS, TOPIC_ICONS } from '../../../features/tutorial/tipIcons.ts';
import { resetTipSession } from '../../../features/tutorial/tipSession.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from './help.styles.ts';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

/** Pusat bantuan (23:8868): ulangi tur dan baca lagi semua tips. */
export default function HelpScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, help, hero } = useTheme().theme.kawal;
  const { t } = useTranslation();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  // Isinya tetap ada selama lembarnya menutup.
  const [topic, setTopic] = useState<HelpTopic | null>(null);

  const topicText = (item: HelpTopic) =>
    [t(`help.topics.${item.id}`), ...item.tips.flatMap((id) => [t(`tips.${id}.title`), t(`tips.${id}.body`)])].join(' ');
  const sections = HELP_SECTIONS.map((section) => ({
    ...section,
    topics: section.topics.filter((item) => matchesQuery(topicText(item), query)),
  })).filter((section) => section.topics.length > 0);

  const feedback = FEEDBACK_KINDS.filter((kind) =>
    matchesQuery(`${t('help.sections.feedback')} ${t(`help.feedback.${kind}`)}`, query)
  );

  const openTopic = (item: HelpTopic) => {
    item.tips.forEach(tutorialRepo.markTipSeen);
    setTopic(item);
    setOpen(true);
  };

  const restartTour = () => {
    tutorialRepo.resetTutorial();
    // Bukan navigate: itu menumpuk layar tab kedua, dan turnya jalan dobel.
    router.dismissTo('/(tabs)' as never);
  };

  const [, refresh] = useState(0);
  const resetTips = () => {
    tutorialRepo.resetTips();
    resetTipSession();
    refresh((n) => n + 1);
    showToast(t('help.resetDone'));
  };

  const renderTopic = (item: HelpTopic, index: number) => {
    const Icon = TOPIC_ICONS[item.id];
    const read = isTopicRead(item, tutorialRepo.hasSeenTip);
    const isNew = !read && item.isNew;
    const title = t(`help.topics.${item.id}`);
    return (
      <React.Fragment key={item.id}>
        {index > 0 && <View style={styles.divider} />}
        <Pressable
          style={styles.row}
          onPress={() => openTopic(item)}
          accessibilityRole="button"
          accessibilityLabel={[title, read && t('help.read'), isNew && t('help.new')].filter(Boolean).join(', ')}
        >
          <View style={styles.tile}>
            <Icon size={help.icon} strokeWidth={2} color={colors.primary} />
          </View>
          <Text style={[styles.rowTitle, read && styles.rowRead]}>{title}</Text>
          {read ? (
            <Check size={help.check} strokeWidth={2.6} color={colors.primary} />
          ) : isNew ? (
            <View style={styles.badge}>
              <Text style={styles.badgeText}>{t('help.new')}</Text>
            </View>
          ) : (
            <ChevronRight size={help.icon} strokeWidth={2.2} color={colors.textMuted} />
          )}
        </Pressable>
      </React.Fragment>
    );
  };

  const renderFeedback = (kind: FeedbackKind, index: number) => {
    const Icon = FEEDBACK_ICONS[kind];
    return (
      <React.Fragment key={kind}>
        {index > 0 && <View style={styles.divider} />}
        <Pressable
          style={styles.row}
          onPress={() => router.push({ pathname: '/settings/feedback', params: { kind } } as never)}
          accessibilityRole="button"
        >
          <View style={styles.tile}>
            <Icon size={help.icon} strokeWidth={2} color={colors.primary} />
          </View>
          <Text style={styles.rowTitle}>{t(`help.feedback.${kind}`)}</Text>
          <ChevronRight size={help.icon} strokeWidth={2.2} color={colors.textMuted} />
        </Pressable>
      </React.Fragment>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable style={styles.back} onPress={() => router.back()} accessibilityRole="button" accessibilityLabel={t('settings.back')}>
          <ArrowLeft size={help.backIcon} color={colors.text} />
        </Pressable>
        <Text style={styles.title} accessibilityRole="header">{t('help.title')}</Text>

        <View style={styles.searchArea}>
          <AppKayoPeek mood="calm" item="magnifier" lookY={0.3} width={help.kayo} onTop visible={query.trim() === ''} style={styles.kayo} />
          <View style={styles.search}>
            <Search size={help.icon} strokeWidth={2} color={colors.textMuted} />
            <TextInput
              style={styles.input}
              value={query}
              onChangeText={setQuery}
              placeholder={t('help.search')}
              placeholderTextColor={colors.textMuted}
              returnKeyType="search"
              numberOfLines={1}
              accessibilityLabel={t('help.search')}
            />
          </View>
        </View>

        {query.trim() === '' && (
          <Pressable style={styles.tour} onPress={restartTour} accessibilityRole="button" accessibilityLabel={t('help.tourTitle')}>
            <View style={styles.tourTile}>
              <RefreshCw size={help.tourIcon} strokeWidth={2} color={hero.bg} />
            </View>
            <View style={styles.tourTexts}>
              <Text style={styles.tourTitle}>{t('help.tourTitle')}</Text>
              <Text style={styles.tourBody}>{t('help.tourBody')}</Text>
              <View style={styles.tourButton}>
                <Text style={styles.tourButtonText}>{t('help.tourStart')}</Text>
              </View>
            </View>
          </Pressable>
        )}

        {sections.map((section) => (
          <View key={section.id} style={styles.section}>
            <Text style={styles.label} accessibilityRole="header">{t(`help.sections.${section.id}`)}</Text>
            <View style={styles.group}>{section.topics.map(renderTopic)}</View>
          </View>
        ))}
        {feedback.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.label} accessibilityRole="header">{t('help.sections.feedback')}</Text>
            <View style={styles.group}>{feedback.map(renderFeedback)}</View>
          </View>
        )}
        {sections.length + feedback.length === 0 && (
          <View style={styles.notFound}>
            <AppKayoEmpty mood="calm" item="magnifier" />
            <Text style={styles.empty}>{t('help.notFound')}</Text>
          </View>
        )}

        <Pressable style={styles.reset} onPress={resetTips} accessibilityRole="button">
          <Text style={styles.resetText}>{t('help.reset')}</Text>
        </Pressable>
      </FadeScrollView>

      <AppSheet
        visible={open}
        onClose={() => setOpen(false)}
        closeLabel={t('actions.understood')}
        title={topic ? t(`help.topics.${topic.id}`) : ''}
        footer={<AppButton title={t('actions.understood')} onPress={() => setOpen(false)} style={{ flex: 1 }} />}
      >
        {topic?.tips.map((id) => {
          const Icon = TIP_ICONS[id];
          return (
            <View key={id} style={styles.tip}>
              <View style={styles.tile}>
                <Icon size={help.icon} strokeWidth={2} color={colors.primary} />
              </View>
              <View style={styles.tipTexts}>
                <Text style={styles.tipTitle}>{t(`tips.${id}.title`)}</Text>
                <Text style={styles.tipBody}>{t(`tips.${id}.body`)}</Text>
              </View>
            </View>
          );
        })}
      </AppSheet>
    </SafeAreaView>
  );
}
