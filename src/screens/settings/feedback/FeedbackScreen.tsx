import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, KeyboardAvoidingView, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import {
  Bell,
  BookOpen,
  CalendarDays,
  CloudUpload,
  Ellipsis,
  EllipsisVertical,
  Github,
  House,
  ListChecks,
  Palette,
  Send,
  Share2,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable } from '../../../components/ui/KawalPressable.tsx';
import { AppButton } from '../../../components/ui/kawal/AppButton.tsx';
import { AppDialog } from '../../../components/ui/kawal/AppDialog.tsx';
import { AppFieldGroup } from '../../../components/ui/kawal/AppField.tsx';
import { AppMenuRow } from '../../../components/ui/kawal/AppMenuRow.tsx';
import { AppSheet } from '../../../components/ui/kawal/AppSheet.tsx';
import { AppTopBar } from '../../../components/ui/kawal/AppTopBar.tsx';
import {
  FEEDBACK_AREAS,
  FEEDBACK_KINDS,
  FEEDBACK_MAX_LENGTH,
  buildFeedback,
  type FeedbackArea,
  type FeedbackKind,
  type FeedbackMessage,
} from '../../../domain/feedback.ts';
import { useBlurOnKeyboardHide } from '../../../features/keyboard/useBlurOnKeyboardHide.ts';
import { showToast } from '../../../features/feedback/toast.ts';
import { FEEDBACK_ICONS } from '../../../features/tutorial/tipIcons.ts';
import { APP_LINE, sendToGithub, sendToOtherApp, sendToServer } from '../../../services/feedbackService.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from './feedback.styles.ts';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';

const AREA_ICONS: Record<FeedbackArea, LucideIcon> = {
  home: House,
  calendar: CalendarDays,
  tasks: ListChecks,
  courses: BookOpen,
  reminders: Bell,
  backup: CloudUpload,
  appearance: Palette,
  other: Ellipsis,
};
/** Layarnya baru selesai menyusut sesaat setelah keyboard muncul. */
const KEYBOARD_SETTLE_MS = 150;
const AREA_ROWS = [FEEDBACK_AREAS.slice(0, 4), FEEDBACK_AREAS.slice(4)];

/** Masukan: laporan masalah atau saran. Tombol kirim langsung ke KAWAL; aplikasi lain ada di menu titik tiga. */
export default function FeedbackScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, feedback: sizes } = useTheme().theme.kawal;
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ kind?: string }>();
  const [kind, setKind] = useState<FeedbackKind>(params.kind === 'idea' ? 'idea' : 'bug');
  const [area, setArea] = useState<FeedbackArea | null>(null);
  const [main, setMain] = useState('');
  const [detail, setDetail] = useState('');
  const [invalid, setInvalid] = useState(false);
  const [choosing, setChoosing] = useState(false);
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState<'failed' | 'unavailable' | null>(null);

  // Saat mengetik, kolomnya digeser ke atas dan tombol kirim menepi, supaya tulisannya tetap terlihat.
  useBlurOnKeyboardHide();
  const scrollRef = useRef<ScrollView>(null);
  const paperTop = useRef(0);
  const detailTop = useRef(0);
  const field = useRef<'main' | 'detail'>('main');
  const [typing, setTyping] = useState(false);
  useEffect(() => {
    const show = Keyboard.addListener('keyboardDidShow', () => setTyping(true));
    const hide = Keyboard.addListener('keyboardDidHide', () => setTyping(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const reveal = () =>
    scrollRef.current?.scrollTo({ y: paperTop.current + (field.current === 'detail' ? detailTop.current : 0) });
  useEffect(() => {
    if (!typing) return undefined;
    const id = setTimeout(reveal, KEYBOARD_SETTLE_MS);
    return () => clearTimeout(id);
  }, [typing]);
  const focusOn = (name: 'main' | 'detail') => () => {
    field.current = name;
    if (typing) reveal();
  };

  const message = () =>
    buildFeedback(
      [t(`feedback.${kind}.title`), area && t(`feedback.areas.${area}`)].filter(Boolean).join(' · '),
      [
        { label: t(`feedback.${kind}.main`), text: main },
        { label: t(`feedback.${kind}.detail`), text: detail },
      ],
      APP_LINE
    );

  const isFilled = () => {
    const filled = main.trim() !== '';
    setInvalid(!filled);
    return filled;
  };

  const send = async () => {
    if (sending || !isFilled()) return;
    setSending(true);
    const result = await sendToServer(message());
    setSending(false);
    if (result !== 'sent') {
      setProblem(result);
      return;
    }
    router.back();
    showToast(t('feedback.sent'));
  };

  const sendVia = async (via: (message: FeedbackMessage) => Promise<boolean>) => {
    setChoosing(false);
    if (!(await via(message()))) showToast(t('feedback.noApp'), 'alert');
  };

  const renderKind = (item: FeedbackKind) => {
    const Icon = FEEDBACK_ICONS[item];
    const selected = kind === item;
    return (
      <Pressable
        key={item}
        style={[styles.kind, selected && styles.kindSelected]}
        onPress={() => {
          setKind(item);
          setInvalid(false);
        }}
        accessibilityRole="radio"
        accessibilityState={{ checked: selected }}
      >
        <View style={[styles.kindTile, selected && styles.tileSelected]}>
          <Icon size={sizes.icon} strokeWidth={2} color={selected ? colors.onPrimary : colors.primary} />
        </View>
        <View>
          <Text style={styles.kindTitle}>{t(`feedback.${item}.title`)}</Text>
          <Text style={styles.kindSub}>{t(`feedback.${item}.sub`)}</Text>
        </View>
      </Pressable>
    );
  };

  const renderArea = (item: FeedbackArea) => {
    const Icon = AREA_ICONS[item];
    const selected = area === item;
    return (
      <Pressable
        key={item}
        style={styles.area}
        onPress={() => setArea(selected ? null : item)}
        accessibilityRole="button"
        accessibilityState={{ selected }}
      >
        <View style={[styles.areaTile, selected && styles.tileSelected]}>
          <Icon size={sizes.icon} strokeWidth={2} color={selected ? colors.onPrimary : colors.textMuted} />
        </View>
        <Text style={[styles.areaLabel, selected && styles.areaLabelSelected]} numberOfLines={1}>
          {t(`feedback.areas.${item}`)}
        </Text>
      </Pressable>
    );
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={styles.safe} behavior="padding">
        <FadeScrollView
          ref={scrollRef}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AppTopBar
            title={t('feedback.title')}
            onBack={() => router.back()}
            backLabel={t('settings.back')}
            right={
              <Pressable
                style={styles.menu}
                onPress={() => isFilled() && setChoosing(true)}
                accessibilityRole="button"
                accessibilityLabel={t('feedback.via')}
              >
                <EllipsisVertical size={sizes.menuIcon} strokeWidth={2} color={colors.text} />
              </Pressable>
            }
          />

          <View style={styles.kinds}>{FEEDBACK_KINDS.map(renderKind)}</View>

          <AppFieldGroup label={t('feedback.area')} optional={t('feedback.optional')}>
            <View style={styles.grid}>
              {AREA_ROWS.map((row) => (
                <View key={row[0]} style={styles.gridRow}>{row.map(renderArea)}</View>
              ))}
            </View>
          </AppFieldGroup>

          <View
            style={[styles.paper, invalid && styles.paperInvalid]}
            onLayout={(e) => (paperTop.current = e.nativeEvent.layout.y)}
          >
            <View style={styles.entry}>
              <View style={styles.entryHead}>
                <Text style={styles.entryLabel}>{t(`feedback.${kind}.main`)}</Text>
                <Text style={styles.entryNote}>{`${main.length}/${FEEDBACK_MAX_LENGTH}`}</Text>
              </View>
              <TextInput
                style={[styles.input, styles.mainInput]}
                value={main}
                onFocus={focusOn('main')}
                onChangeText={(value) => {
                  setMain(value);
                  setInvalid(false);
                }}
                placeholder={t(`feedback.${kind}.mainHint`)}
                placeholderTextColor={colors.textMuted}
                maxLength={FEEDBACK_MAX_LENGTH}
                accessibilityLabel={t(`feedback.${kind}.main`)}
                multiline
              />
              {invalid && <Text style={styles.error}>{t(`feedback.${kind}.mainError`)}</Text>}
            </View>
            <View style={styles.divider} />
            <View style={styles.entry} onLayout={(e) => (detailTop.current = e.nativeEvent.layout.y)}>
              <View style={styles.entryHead}>
                <Text style={styles.entryLabel}>{t(`feedback.${kind}.detail`)}</Text>
                <Text style={styles.entryNote}>{t('feedback.optional')}</Text>
              </View>
              <TextInput
                style={[styles.input, styles.detailInput]}
                value={detail}
                onFocus={focusOn('detail')}
                onChangeText={setDetail}
                placeholder={t(`feedback.${kind}.detailHint`)}
                placeholderTextColor={colors.textMuted}
                maxLength={FEEDBACK_MAX_LENGTH}
                accessibilityLabel={t(`feedback.${kind}.detail`)}
                multiline
              />
            </View>
          </View>
        </FadeScrollView>

        {!typing && (
          <View style={styles.footer}>
            <Text style={styles.privacy}>{t('feedback.privacy')}</Text>
            <AppButton
              title={t(`feedback.${kind}.send`)}
              icon={<Send size={sizes.sendIcon} strokeWidth={2} color={colors.onPrimary} />}
              disabled={sending}
              onPress={() => void send()}
            />
          </View>
        )}
      </KeyboardAvoidingView>

      <AppSheet
        visible={choosing}
        onClose={() => setChoosing(false)}
        closeLabel={t('actions.cancel')}
        title={t('feedback.via')}
      >
        <View style={styles.options}>
          <AppMenuRow
            icon={Share2}
            title={t('feedback.otherApp')}
            subtitle={t('feedback.otherAppSub')}
            onPress={() => void sendVia(sendToOtherApp)}
          />
          <AppMenuRow
            icon={Github}
            title={t('feedback.github')}
            subtitle={t('feedback.githubSub')}
            onPress={() => void sendVia(sendToGithub)}
          />
        </View>
      </AppSheet>

      <AppDialog
        visible={problem !== null}
        onClose={() => setProblem(null)}
        closeLabel={t('actions.understood')}
        title={t(problem === 'failed' ? 'feedback.failedTitle' : 'feedback.unavailableTitle')}
        message={t(problem === 'failed' ? 'feedback.failedBody' : 'feedback.unavailableBody')}
      >
        <AppButton title={t('actions.understood')} size="md" onPress={() => setProblem(null)} />
      </AppDialog>
    </SafeAreaView>
  );
}
