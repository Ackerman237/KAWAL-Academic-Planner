import React, { useEffect, useRef, useState } from 'react';
import { Keyboard, ScrollView, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { AppKeyboardView } from '../../../components/ui/kawal/AppKeyboardView.tsx';
import { useTranslation } from 'react-i18next';
import {
  AlarmClock,
  Bell,
  BookOpen,
  CalendarClock,
  CalendarDays,
  CloudUpload,
  Ellipsis,
  EllipsisVertical,
  Github,
  GraduationCap,
  Heart,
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
import { APP_VERSION } from '../../../config/appVersion.ts';
import {
  FEEDBACK_AREAS,
  FEEDBACK_KINDS,
  FEEDBACK_MAX_LENGTH,
  RATED_FEATURES,
  buildFeedback,
  reportAnswers,
  type FeedbackAnswers,
  type FeedbackArea,
  type FeedbackKind,
  type FeedbackMessage,
  type RatedFeature,
} from '../../../domain/feedback.ts';
import { useBlurOnKeyboardHide } from '../../../features/keyboard/useBlurOnKeyboardHide.ts';
import { showToast } from '../../../features/feedback/toast.ts';
import { FEEDBACK_ICONS } from '../../../features/tutorial/tipIcons.ts';
import { sendToServer } from '../../../services/feedbackApi.ts';
import { APP_LINE, sendToGithub, sendToOtherApp } from '../../../services/feedbackService.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { createStyles } from './feedback.styles.ts';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';
import { RatingScale } from './components/RatingScale.tsx';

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
const FEATURE_ICONS: Record<RatedFeature, LucideIcon> = {
  beranda: House,
  agenda: CalendarDays,
  'jadwal-kuliah': CalendarClock,
  tugas: ListChecks,
  'ujian-aktivitas': GraduationCap,
  alarm: AlarmClock,
  'mata-kuliah': BookOpen,
  cadangan: CloudUpload,
  'kesan-umum': Heart,
};
/** Menandai kiriman aplikasi di kolom versi (paling panjang 20 huruf di tabel). */
const SERVER_VERSION = `${APP_VERSION} (aplikasi)`;
/** Layarnya baru selesai menyusut sesaat setelah keyboard muncul. */
const KEYBOARD_SETTLE_MS = 150;
const AREA_ROWS = [FEEDBACK_AREAS.slice(0, 4), FEEDBACK_AREAS.slice(4)];
const FEATURE_ROWS = [RATED_FEATURES.slice(0, 3), RATED_FEATURES.slice(3, 6), RATED_FEATURES.slice(6)];

/** Masukan: laporan masalah, saran, atau nilai satu fitur. Tombol kirim langsung ke KAWAL; aplikasi lain ada di menu titik tiga. */
export default function FeedbackScreen() {
  const styles = useThemedStyles(createStyles);
  const { colors, feedback: sizes } = useTheme().theme.kawal;
  const router = useRouter();
  const { t } = useTranslation();
  const params = useLocalSearchParams<{ kind?: string }>();
  const [kind, setKind] = useState<FeedbackKind>(FEEDBACK_KINDS.find((item) => item === params.kind) ?? 'bug');
  const [area, setArea] = useState<FeedbackArea | null>(null);
  const [feature, setFeature] = useState<RatedFeature | null>(null);
  const [satisfaction, setSatisfaction] = useState<number | null>(null);
  const [comfort, setComfort] = useState<number | null>(null);
  const [main, setMain] = useState('');
  const [detail, setDetail] = useState('');
  const [invalid, setInvalid] = useState<'feature' | 'main' | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState(false);
  // Kalau layarnya sudah ditutup selagi mengirim, jangan mundur dua kali.
  const open = useRef(true);
  useEffect(() => {
    open.current = true;
    return () => {
      open.current = false;
    };
  }, []);

  // Saat mengetik, kolomnya digeser ke atas dan tombol kirim menepi, supaya tulisannya tetap terlihat.
  useBlurOnKeyboardHide();
  const scrollRef = useRef<ScrollView>(null);
  const paperTop = useRef(0);
  const mainTop = useRef(0);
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
    scrollRef.current?.scrollTo({
      y: paperTop.current + (field.current === 'detail' ? detailTop.current : mainTop.current),
    });
  useEffect(() => {
    if (!typing) return undefined;
    const id = setTimeout(reveal, KEYBOARD_SETTLE_MS);
    return () => clearTimeout(id);
  }, [typing]);
  const focusOn = (name: 'main' | 'detail') => () => {
    field.current = name;
    if (typing) reveal();
  };

  const heading = () => {
    const part =
      kind === 'rate' ? feature && t(`feedback.rate.features.${feature}`) : area && t(`feedback.areas.${area}`);
    return [t(`feedback.${kind}.title`), part].filter(Boolean).join(' · ');
  };

  const written = () =>
    kind === 'rate'
      ? [{ label: t('feedback.rate.main'), text: main }]
      : [
          { label: t(`feedback.${kind}.main`), text: main },
          { label: t(`feedback.${kind}.detail`), text: detail },
        ];

  const message = () => {
    const score = (value: number | null) => (value === null ? '' : `${value}/5`);
    const scores =
      kind === 'rate'
        ? [
            { label: t('feedback.rate.puas'), text: score(satisfaction) },
            { label: t('feedback.rate.nyaman'), text: score(comfort) },
          ]
        : [];
    return buildFeedback(heading(), [...scores, ...written()], APP_LINE);
  };

  const answers = (): FeedbackAnswers => {
    if (kind !== 'rate') return reportAnswers(kind, buildFeedback('', written(), ''), heading());
    return feature ? { [feature]: { puas: satisfaction, nyaman: comfort, teks: main.trim() } } : {};
  };

  const isFilled = () => {
    const empty = main.trim() === '';
    let missing: 'feature' | 'main' | null = null;
    if (kind !== 'rate') missing = empty ? 'main' : null;
    else if (!feature) missing = 'feature';
    else if (empty && satisfaction === null && comfort === null) missing = 'main';
    setInvalid(missing);
    return missing === null;
  };

  const send = async () => {
    if (sending || !isFilled()) return;
    setSending(true);
    const sent = await sendToServer(SERVER_VERSION, answers());
    setSending(false);
    if (!sent) {
      setFailed(true);
      return;
    }
    if (open.current) router.back();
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
          setInvalid(null);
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

  const renderTile = (key: string, Icon: LucideIcon, label: string, selected: boolean, onPress: () => void) => (
    <Pressable
      key={key}
      style={styles.area}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
    >
      <View style={[styles.areaTile, selected && styles.tileSelected]}>
        <Icon size={sizes.icon} strokeWidth={2} color={selected ? colors.onPrimary : colors.textMuted} />
      </View>
      <Text style={[styles.areaLabel, selected && styles.areaLabelSelected]} numberOfLines={1}>{label}</Text>
    </Pressable>
  );

  const renderArea = (item: FeedbackArea) =>
    renderTile(item, AREA_ICONS[item], t(`feedback.areas.${item}`), area === item, () =>
      setArea(area === item ? null : item)
    );

  const renderFeature = (item: RatedFeature) =>
    renderTile(item, FEATURE_ICONS[item], t(`feedback.rate.features.${item}`), feature === item, () => {
      setFeature(item);
      setInvalid(null);
    });

  const renderScale = (name: 'puas' | 'nyaman', value: number | null, onChange: (value: number | null) => void) => (
    <RatingScale
      label={t(`feedback.rate.${name}`)}
      low={t(`feedback.rate.${name}Low`)}
      high={t(`feedback.rate.${name}High`)}
      note={t('feedback.optional')}
      value={value}
      onChange={(next) => {
        onChange(next);
        setInvalid(null);
      }}
    />
  );

  return (
    <SafeAreaView style={styles.safe}>
      <AppKeyboardView style={styles.safe}>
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

          {kind === 'rate' ? (
            <AppFieldGroup label={t('feedback.rate.feature')}>
              <View style={[styles.grid, invalid === 'feature' && styles.gridError]}>
                {FEATURE_ROWS.map((row) => (
                  <View key={row[0]} style={styles.gridRow}>{row.map(renderFeature)}</View>
                ))}
              </View>
              {invalid === 'feature' && <Text style={styles.error}>{t('feedback.rate.featureError')}</Text>}
            </AppFieldGroup>
          ) : (
            <AppFieldGroup label={t('feedback.area')} optional={t('feedback.optional')}>
              <View style={styles.grid}>
                {AREA_ROWS.map((row) => (
                  <View key={row[0]} style={styles.gridRow}>{row.map(renderArea)}</View>
                ))}
              </View>
            </AppFieldGroup>
          )}

          <View
            style={[styles.paper, invalid === 'main' && styles.paperInvalid]}
            onLayout={(e) => (paperTop.current = e.nativeEvent.layout.y)}
          >
            {kind === 'rate' && (
              <>
                {renderScale('puas', satisfaction, setSatisfaction)}
                <View style={styles.divider} />
                {renderScale('nyaman', comfort, setComfort)}
                <View style={styles.divider} />
              </>
            )}
            <View style={styles.entry} onLayout={(e) => (mainTop.current = e.nativeEvent.layout.y)}>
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
                  setInvalid(null);
                }}
                placeholder={t(`feedback.${kind}.mainHint`)}
                placeholderTextColor={colors.textMuted}
                maxLength={FEEDBACK_MAX_LENGTH}
                accessibilityLabel={t(`feedback.${kind}.main`)}
                multiline
              />
              {invalid === 'main' && <Text style={styles.error}>{t(`feedback.${kind}.mainError`)}</Text>}
            </View>
            {kind !== 'rate' && (
              <>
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
              </>
            )}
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
      </AppKeyboardView>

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
        visible={failed}
        onClose={() => setFailed(false)}
        closeLabel={t('actions.understood')}
        title={t('feedback.failedTitle')}
        message={t('feedback.failedBody')}
      >
        <AppButton title={t('actions.understood')} size="md" onPress={() => setFailed(false)} />
      </AppDialog>
    </SafeAreaView>
  );
}
