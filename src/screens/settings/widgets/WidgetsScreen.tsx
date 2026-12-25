import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { AppTopBar } from '../../../components/ui/kawal/AppTopBar.tsx';
import { FadeScrollView } from '../../../components/ui/kawal/FadeScrollView.tsx';
import { WIDGET_SECTIONS, type WidgetKind, type WidgetSectionId } from '../../../domain/widget.ts';
import { showToast } from '../../../features/feedback/toast.ts';
import { syncWidgets } from '../../../features/widget/useWidgetSync.ts';
import { canPinWidget, pinWidget, placedWidgets, widgetPreview } from '../../../services/nativeWidget.ts';
import { useTheme, useThemedStyles } from '../../../theme/ThemeProvider.tsx';
import { SectionPicker } from './components/SectionPicker.tsx';
import { WidgetCard } from './components/WidgetCard.tsx';
import { createStyles } from './widgets.styles.ts';

const ALL_KINDS: WidgetKind[] = WIDGET_SECTIONS.flatMap((section) => [...section.kinds]);

/** Galeri widget layar utama: contohnya digambar dari data pengguna sendiri. */
export default function WidgetsScreen() {
  const styles = useThemedStyles(createStyles);
  const { isDark } = useTheme().theme;
  const router = useRouter();
  const { t } = useTranslation();
  const [filter, setFilter] = useState<WidgetSectionId | null>(null);
  const [previews, setPreviews] = useState<Partial<Record<WidgetKind, string>>>({});
  const [placed, setPlaced] = useState<string[]>([]);
  const [canPin, setCanPin] = useState(true);

  useEffect(() => {
    let alive = true;
    void (async () => {
      await syncWidgets();
      for (const kind of ALL_KINDS) {
        const uri = await widgetPreview(kind, isDark);
        if (!alive) return;
        if (uri) setPreviews((shown) => ({ ...shown, [kind]: uri }));
      }
    })().catch((err: unknown) => console.error('Failed to draw widget previews:', err));
    return () => {
      alive = false;
    };
  }, [isDark]);

  const refresh = useCallback(() => {
    void placedWidgets().then(setPlaced);
    void canPinWidget().then(setCanPin);
  }, []);
  // Dialog pasang milik HP menutupi app sebentar; tandanya diperbarui begitu kembali.
  useEffect(() => {
    refresh();
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  const pin = async (kind: WidgetKind) => {
    if (!(await pinWidget(kind))) showToast(t('widget.pinFailed'), 'alert');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <FadeScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <AppTopBar title={t('widget.title')} onBack={() => router.back()} backLabel={t('settings.back')} />
        <Text style={styles.intro}>{t(canPin ? 'widget.intro' : 'widget.manual')}</Text>
        <SectionPicker selected={filter} onSelect={setFilter} />
        {WIDGET_SECTIONS.filter(({ id }) => filter === null || filter === id).map(({ id, kinds }) => (
          <View key={id} style={styles.section}>
            <Text style={styles.sectionLabel} accessibilityRole="header">{t(`widget.section.${id}`)}</Text>
            {kinds.map((kind) => (
              <WidgetCard
                key={kind}
                kind={kind}
                preview={previews[kind]}
                placed={placed.includes(kind)}
                onAdd={canPin ? () => void pin(kind) : undefined}
              />
            ))}
          </View>
        ))}
      </FadeScrollView>
    </SafeAreaView>
  );
}
